import {
  CLOUD_GRAPH_STORAGE_KEY,
  GRAPH_SEED_KEY,
  GRAPH_STORAGE_KEY,
  LOCAL_GRAPH_STORAGE_KEY,
  createSampleGraph,
  normalizeGraph,
  parseGraphFile,
  slugify,
  uniqueSlug,
} from '~/utils/graph'
import type { Graph } from '~/utils/graph'
import { useAuth } from '~/composables/useAuth'
import { usePocketBase } from '~/composables/usePocketBase'

const STORAGE_VERSION = 1
const TOMBSTONE_STORAGE_KEY = 'fleuris.graphs.deleted.v1'
const PUSH_DELAY = 900
const MAX_TOMBSTONES = 200

let pushTimer: ReturnType<typeof setTimeout> | null = null
const pendingSlugs = new Set<string>()
let syncPromise: Promise<void> | null = null
let syncUserId: string | null = null

// PocketBase record ids keyed by graph slug, rebuilt on every pull. Lets
// pushes update in place instead of querying for the record first.
let recordIds = new Map<string, string>()

// The active browser cache. Cloud caches are keyed by user id so one account
// can never inherit another account's (or a local account's) graphs.
let activeStorageKey: string | null = null
let activeTombstoneKey: string | null = null

function cloudStorageKey(userId: string): string {
  return `${CLOUD_GRAPH_STORAGE_KEY}:${userId}`
}

function cloudTombstoneKey(userId: string): string {
  return `${TOMBSTONE_STORAGE_KEY}:${userId}`
}

function graphToRecord(graph: Graph, userId: string): {
  user: string
  slug: string
  title: string
  description: string
  nodes: Graph['nodes']
  connections: Graph['connections']
  view: Graph['view']
} {
  return {
    user: userId,
    slug: graph.slug,
    title: graph.title,
    description: graph.description ?? '',
    nodes: graph.nodes ?? [],
    connections: graph.connections ?? [],
    view: graph.view ?? null,
  }
}

function recordToGraph(record: {
  slug: string
  title: string
  description?: string
  nodes?: unknown
  connections?: unknown
  view?: unknown
  created?: string
  updated?: string
}): Graph {
  return normalizeGraph(
    {
      slug: record.slug,
      title: record.title,
      description: record.description,
      nodes: record.nodes,
      connections: record.connections,
      view: record.view,
      createdAt: record.created,
      updatedAt: record.updated,
    },
    { slug: record.slug },
  )
}

function timeOf(value: unknown): number {
  const time = new Date(value as string).getTime()
  return Number.isFinite(time) ? time : 0
}

function parseGraphList(raw: unknown): Graph[] {
  const parsed = JSON.parse(String(raw))
  const source = Array.isArray(parsed) ? parsed : (parsed as { graphs?: unknown })?.graphs
  if (!Array.isArray(source)) return []

  const usedSlugs: string[] = []
  const result: Graph[] = []

  for (const rawGraph of source) {
    try {
      const graph = normalizeGraph(rawGraph, { slug: (rawGraph as { slug?: string })?.slug })
      graph.slug = uniqueSlug(graph.slug, usedSlugs)
      usedSlugs.push(graph.slug)
      result.push(graph)
    } catch {
      // Skip one corrupt graph instead of discarding the whole library.
    }
  }

  return result
}

export function useGraphs() {
  const graphs = useState<Graph[]>('fleuris:graphs', () => [])
  const ready = useState('fleuris:graphs-ready', () => false)
  const storageError = useState('fleuris:graphs-error', () => '')

  const tombstones = useState<{ slug: string; at: string }[]>('fleuris:graph-tombstones', () => [])
  const cloudStatus = useState<'local' | 'syncing' | 'synced' | 'error'>('fleuris:cloud-status', () => 'local')
  const cloudError = useState('fleuris:cloud-error', () => '')
  const lastSyncedAt = useState('fleuris:cloud-synced-at', () => null)

  const { user, isLocal } = useAuth()
  const { pb, configured } = usePocketBase()

  function desiredStorageKey(): string | null {
    const id = user.value?.id
    if (!id) return null

    return isLocal.value ? LOCAL_GRAPH_STORAGE_KEY : cloudStorageKey(id)
  }

  function desiredTombstoneKey(): string | null {
    const id = user.value?.id
    if (!id || isLocal.value) return null

    return cloudTombstoneKey(id)
  }

  function isCloudReady(): boolean {
    return Boolean(
      configured
      && pb
      && user.value?.id
      && !isLocal.value
      && activeStorageKey === cloudStorageKey(user.value.id),
    )
  }

  function cancelPush(): void {
    clearTimeout(pushTimer)
    pushTimer = null
    pendingSlugs.clear()
  }

  function persistTo(key: string, list: Graph[] = graphs.value): void {
    if (!import.meta.client || !key) return

    try {
      const payload = JSON.stringify({ version: STORAGE_VERSION, graphs: list })
      localStorage.setItem(key, payload)

      // Keep the original identifier working as the local account's mirror.
      // Cloud accounts never write here, so their graphs cannot leak locally.
      if (key === LOCAL_GRAPH_STORAGE_KEY) {
        localStorage.setItem(GRAPH_STORAGE_KEY, payload)
      }

      storageError.value = ''
    } catch {
      storageError.value = 'Your browser could not save this graph. Storage may be full or blocked.'
    }
  }

  function persist(): void {
    persistTo(activeStorageKey as string)
  }

  function persistTombstones(): void {
    if (!import.meta.client || !activeTombstoneKey) return

    try {
      localStorage.setItem(activeTombstoneKey, JSON.stringify(tombstones.value))
    } catch {
      // Deletion still happens locally even when the browser cannot store the tombstone.
    }
  }

  function loadTombstones(): void {
    tombstones.value = []
    if (!import.meta.client || !activeTombstoneKey) return

    try {
      const raw = JSON.parse(localStorage.getItem(activeTombstoneKey) || '[]')
      if (Array.isArray(raw)) {
        tombstones.value = raw.filter((item) => (
          item
          && typeof item.slug === 'string'
          && typeof item.at === 'string'
        ))
      }
    } catch {
      // Ignore a corrupt tombstone list; cloud sync will rebuild it as needed.
    }
  }

  function addTombstone(slug: string): void {
    if (!activeTombstoneKey) return

    const next = tombstones.value.filter((item) => item.slug !== slug)
    next.push({ slug, at: new Date().toISOString() })

    tombstones.value = next.slice(-MAX_TOMBSTONES)
    persistTombstones()
  }

  function removeTombstone(slug: string): void {
    const next = tombstones.value.filter((item) => item.slug !== slug)
    if (next.length === tombstones.value.length) return

    tombstones.value = next
    persistTombstones()
  }

  /**
   * Load the graph library that belongs to the current account. Local accounts
   * use the local library; cloud accounts use their own user-keyed cache until
   * the first successful pull replaces it with remote rows.
   */
  function loadScope(): void {
    if (!import.meta.client) return

    const nextKey = desiredStorageKey()
    const nextTombstoneKey = desiredTombstoneKey()

    try {
      if (!nextKey) {
        if (activeStorageKey) persistTo(activeStorageKey)
        cancelPush()
        activeStorageKey = null
        activeTombstoneKey = null
        graphs.value = []
        tombstones.value = []
        cloudStatus.value = 'local'
        cloudError.value = ''
        lastSyncedAt.value = null
        ready.value = true
        return
      }

      if (nextKey === activeStorageKey && ready.value) return

      if (activeStorageKey && activeStorageKey !== nextKey) {
        persistTo(activeStorageKey)
      }

      cancelPush()
      activeStorageKey = nextKey
      activeTombstoneKey = nextTombstoneKey
      recordIds = new Map()
      loadTombstones()

      let loaded: Graph[] | null = null
      try {
        const raw = localStorage.getItem(nextKey)
        loaded = raw ? parseGraphList(raw) : null
      } catch {
        loaded = null
        storageError.value = 'Saved graphs could not be read. Starting with a fresh library.'
      }

      // One-time migration: the original generic key always held local graphs.
      // It is never consulted for a cloud account.
      if (loaded === null && nextKey === LOCAL_GRAPH_STORAGE_KEY) {
        try {
          const legacy = localStorage.getItem(GRAPH_STORAGE_KEY)
          loaded = legacy ? parseGraphList(legacy) : []
        } catch {
          loaded = []
        }
        persistTo(LOCAL_GRAPH_STORAGE_KEY, loaded)
      }

      graphs.value = loaded || []

      if (
        nextKey === LOCAL_GRAPH_STORAGE_KEY
        && !graphs.value.length
        && !localStorage.getItem(GRAPH_SEED_KEY)
      ) {
        graphs.value = [createSampleGraph()]
        localStorage.setItem(GRAPH_SEED_KEY, '1')
        persistTo(LOCAL_GRAPH_STORAGE_KEY, graphs.value)
      }

      cloudStatus.value = 'local'
      cloudError.value = ''
      lastSyncedAt.value = null
    } finally {
      ready.value = true
    }
  }

  if (import.meta.client) loadScope()

  function getGraph(slug: string): Graph | null {
    if (!slug) return null
    return graphs.value.find((graph) => graph.slug === slug) || null
  }

  function setCloudError(message: string): void {
    cloudStatus.value = 'error'
    cloudError.value = message
  }

  function markSynced(): void {
    cloudStatus.value = 'synced'
    cloudError.value = ''
    lastSyncedAt.value = new Date().toISOString()
  }

  async function pushRows(payloads: { slug: string }[]): Promise<boolean> {
    if (!payloads.length || !pb) return true

    for (const payload of payloads) {
      const recordId = recordIds.get(payload.slug)

      try {
        if (recordId) {
          await pb.collection('graphs').update(recordId, payload)
        } else {
          const record = await pb.collection('graphs').create(payload)
          recordIds.set(payload.slug, record.id)
        }
      } catch (error) {
        setCloudError(error instanceof Error ? error.message : 'Cloud sync is unavailable right now.')
        return false
      }
    }

    return true
  }

  async function flushPush(): Promise<boolean> {
    const slugs = [...pendingSlugs]
    pendingSlugs.clear()

    if (!slugs.length || !isCloudReady()) return true

    const rows = slugs
      .map((slug) => getGraph(slug))
      .filter(Boolean)
      .map((graph) => graphToRecord(graph, user.value!.id))

    if (!rows.length) return true

    cloudStatus.value = 'syncing'
    const pushed = await pushRows(rows)
    if (pushed) markSynced()
    return pushed
  }

  function schedulePush(slug: string): void {
    if (!isCloudReady()) return

    pendingSlugs.add(slug)
    clearTimeout(pushTimer)
    pushTimer = setTimeout(() => {
      pushTimer = null
      void flushPush()
    }, PUSH_DELAY)
  }

  /**
   * Push queued edits immediately, e.g. when the tab is hidden or the browser
   * regains a connection. Returns a promise so callers can await it.
   */
  function flushPending(): Promise<boolean> {
    clearTimeout(pushTimer)
    pushTimer = null
    return flushPush()
  }

  async function deleteRemote(slug: string): Promise<void> {
    if (!isCloudReady()) return

    cloudStatus.value = 'syncing'

    try {
      let recordId = recordIds.get(slug)

      if (!recordId) {
        const record = await pb
          .collection('graphs')
          .getFirstListItem(`slug = ${JSON.stringify(slug)}`)
        recordId = record.id
      }

      await pb.collection('graphs').delete(recordId)
      recordIds.delete(slug)
    } catch (error) {
      // A 404 just means the record was already gone — nothing to sync.
      if ((error as { status?: number })?.status !== 404) {
        setCloudError(error instanceof Error ? error.message : 'Cloud sync is unavailable right now.')
        return
      }
    }

    removeTombstone(slug)
    markSynced()
  }

  /**
   * Cloud is authoritative for a signed-in account: flush local edits, pull
   * that user's rows, then show exactly those rows. Local graphs are never
   * merged into a cloud library.
   */
  async function syncCloud(): Promise<void> {
    if (!import.meta.client) return

    if (!isCloudReady()) {
      resetCloud()
      return
    }

    const userId = user.value!.id
    const scopeKey = cloudStorageKey(userId)

    // Reuse only a sync for this same account; a stale sync must not block the
    // newly selected account from loading its own rows.
    if (syncPromise && syncUserId === userId) return syncPromise

    const currentSync = (async () => {
      cloudStatus.value = 'syncing'
      cloudError.value = ''

      try {
        const pushed = await flushPush()
        if (!pushed) return

        // The account may have changed while the push was in flight.
        if (user.value?.id !== userId || activeStorageKey !== scopeKey) return

        const records = await pb.collection('graphs').getFullList()

        if (user.value?.id !== userId || activeStorageKey !== scopeKey) return

        recordIds = new Map(records.map((record) => [record.slug, record.id]))

        const remoteGraphs: Graph[] = []
        const recordsToDelete: { id: string; slug: string }[] = []

        for (const record of Array.isArray(records) ? records : []) {
          let remote: Graph | undefined

          try {
            remote = recordToGraph(record)
          } catch {
            continue
          }

          const tombstone = tombstones.value.find((item) => item.slug === remote.slug)

          if (tombstone && timeOf(remote.updatedAt) <= timeOf(tombstone.at)) {
            recordsToDelete.push({ id: record.id, slug: remote.slug })
            recordIds.delete(remote.slug)
            continue
          }

          if (tombstone) removeTombstone(remote.slug)
          remoteGraphs.push(remote)
        }

        remoteGraphs.sort((a, b) => timeOf(b.updatedAt) - timeOf(a.updatedAt))
        graphs.value = remoteGraphs
        persist()

        for (const item of recordsToDelete) {
          await pb.collection('graphs').delete(item.id)
          removeTombstone(item.slug)
        }

        if (user.value?.id !== userId || activeStorageKey !== scopeKey) return
        markSynced()
      } catch (error) {
        setCloudError(error instanceof Error ? error.message : 'Cloud sync is unavailable right now.')
      } finally {
        if (syncPromise === currentSync) {
          syncPromise = null
          syncUserId = null
        }
      }
    })()

    syncPromise = currentSync
    syncUserId = userId
    return currentSync
  }

  function resetCloud(): void {
    cancelPush()
    cloudStatus.value = 'local'
    cloudError.value = ''
    lastSyncedAt.value = null
  }

  function switchAccount(): void {
    loadScope()
  }

  function createGraph({
    title,
    slug,
    description = '',
  }: {
    title?: string
    slug?: string
    description?: string
  } = {}): Graph {
    const cleanTitle = String(title || '').trim() || 'Untitled graph'
    const now = new Date().toISOString()

    const graph: Graph = {
      slug: uniqueSlug(slug || cleanTitle, graphs.value.map((item) => item.slug)),
      title: cleanTitle,
      description: String(description || '').trim(),
      nodes: [],
      connections: [],
      view: null,
      createdAt: now,
      updatedAt: now,
    }

    graphs.value.unshift(graph)
    persist()
    schedulePush(graph.slug)
    return graph
  }

  function saveGraph(slug: string, patch: Partial<Pick<Graph, 'title' | 'description' | 'nodes' | 'connections' | 'view'>> = {}): Graph | null {
    const graph = getGraph(slug)
    if (!graph) return null

    const before = JSON.stringify({
      title: graph.title,
      description: graph.description,
      nodes: graph.nodes,
      connections: graph.connections,
      view: graph.view,
    })

    if (patch.title != null) {
      graph.title = String(patch.title).trim() || 'Untitled graph'
    }
    if (patch.description != null) {
      graph.description = String(patch.description)
    }
    if (Array.isArray(patch.nodes)) {
      graph.nodes = patch.nodes
    }
    if (Array.isArray(patch.connections)) {
      graph.connections = patch.connections
    }
    if (patch.view !== undefined) {
      graph.view = patch.view
    }

    const after = JSON.stringify({
      title: graph.title,
      description: graph.description,
      nodes: graph.nodes,
      connections: graph.connections,
      view: graph.view,
    })

    if (before !== after) {
      graph.updatedAt = new Date().toISOString()
      persist()
      schedulePush(graph.slug)
    }
    return graph
  }

  function deleteGraph(slug: string): boolean {
    const index = graphs.value.findIndex((graph) => graph.slug === slug)
    if (index === -1) return false

    graphs.value.splice(index, 1)
    addTombstone(slug)
    persist()
    void deleteRemote(slug)
    return true
  }

  function duplicateGraph(slug: string): Graph | null {
    const source = getGraph(slug)
    if (!source) return null

    const now = new Date().toISOString()
    const copy = normalizeGraph({
      ...source,
      slug: undefined,
      title: `${source.title} copy`,
    })

    copy.slug = uniqueSlug(`${source.slug}-copy`, graphs.value.map((graph) => graph.slug))
    copy.createdAt = now
    copy.updatedAt = now

    graphs.value.unshift(copy)
    persist()
    schedulePush(copy.slug)
    return copy
  }

  function importGraph(input: string | { slug?: string; title?: string; description?: string; nodes?: unknown; connections?: unknown; view?: unknown; createdAt?: string; updatedAt?: string }): Graph {
    const draft = typeof input === 'string' ? parseGraphFile(input) : normalizeGraph(input)
    const now = new Date().toISOString()

    draft.slug = uniqueSlug(draft.slug || draft.title, graphs.value.map((graph) => graph.slug))
    draft.createdAt = now
    draft.updatedAt = now

    graphs.value.unshift(draft)
    persist()
    schedulePush(draft.slug)
    return draft
  }

  return {
    graphs,
    ready,
    storageError,
    cloudStatus,
    cloudError,
    getGraph,
    createGraph,
    saveGraph,
    deleteGraph,
    duplicateGraph,
    importGraph,
    switchAccount,
    flushPending,
    syncNow: syncCloud,
    resetCloud,
    slugify,
  }
}
