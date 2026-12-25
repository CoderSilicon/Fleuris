import { parse as parsePion, serialize as serializePion } from '~/utils/pion'

export type NodeType = 'Concept' | 'Resource' | 'Question' | 'Task'
export type EdgeKind = 'topic' | 'related'

export interface GraphNode {
  id: number
  key: string
  title: string
  description: string
  type: NodeType
  color: string | null
  x: number
  y: number
}

export interface GraphConnection {
  id: number
  from: number
  to: number
  kind: EdgeKind
  label: string | null
}

export interface GraphView {
  x: number
  y: number
  zoom: number
}

export interface Graph {
  slug: string
  title: string
  description: string
  nodes: GraphNode[]
  connections: GraphConnection[]
  view: GraphView | null
  createdAt: string
  updatedAt: string
}

export interface RawGraphNode {
  id?: unknown
  key?: string
  title?: string
  name?: string
  description?: string
  body?: string
  type?: string
  color?: string
  x?: unknown
  y?: unknown
}

export interface RawGraphConnection {
  from?: unknown
  to?: unknown
  source?: unknown
  target?: unknown
  fromId?: unknown
  toId?: unknown
  kind?: string
  type?: string
  label?: string
}

export interface RawGraph {
  format?: unknown
  version?: unknown
  nodes?: unknown
  connections?: unknown
  edges?: unknown
  title?: unknown
  name?: unknown
  slug?: unknown
  description?: unknown
  view?: unknown
  createdAt?: unknown
  updatedAt?: unknown
  created?: unknown
  updated?: unknown
}

export const NODE_TYPES: NodeType[] = ['Concept', 'Resource', 'Question', 'Task']

export const NODE_TYPE_META: Record<NodeType, { color: string; soft: string }> = {
  Concept: { color: '#A8B9FF', soft: 'rgba(168, 185, 255, 0.16)' },
  Resource: { color: '#FFC04D', soft: 'rgba(255, 192, 77, 0.16)' },
  Question: { color: '#D6A0FF', soft: 'rgba(214, 160, 255, 0.16)' },
  Task: { color: '#5FE3AC', soft: 'rgba(95, 227, 172, 0.16)' },
}

export const EDGE_KINDS: EdgeKind[] = ['topic', 'related']

// Semantic labels for non-hierarchical connections. `topic` edges keep the
// hierarchy; `related` edges carry one of these labels (or none).
export const EDGE_LABELS: string[] = [
  'Defines',
  'Causes',
  'Supports',
  'Contradicts',
  'Prerequisite',
  'Example',
  'Evidence',
]

export const EDGE_LABEL_STYLE: Record<string, { color: string; dash: string | null; directed: boolean }> = {
  Defines: { color: '#A8B9FF', dash: null, directed: false },
  Causes: { color: '#FF9F6E', dash: null, directed: true },
  Supports: { color: '#5FE3AC', dash: null, directed: true },
  Contradicts: { color: '#FF7C96', dash: '4 4', directed: false },
  Prerequisite: { color: '#FFC04D', dash: null, directed: true },
  Example: { color: '#7ED8F8', dash: '2 5', directed: true },
  Evidence: { color: '#D6A0FF', dash: '6 4', directed: true },
}

export const GRAPH_FILE_FORMAT = 'fleuris.graph'
export const GRAPH_FILE_VERSION = 1
export const GRAPH_FILE_EXTENSION = '.fl'
export const GRAPH_STORAGE_KEY = 'fleuris.graphs.v1'

// Account-scoped copies. The generic key above remains for backwards
// compatibility; these keep local and cloud libraries separate.
export const LOCAL_GRAPH_STORAGE_KEY = 'fleuris.graphs.local.v1'
export const CLOUD_GRAPH_STORAGE_KEY = 'fleuris.graphs.cloud.v1'

export const GRAPH_SEED_KEY = 'fleuris.graphs.seeded'

const MAX_NODE_COORDINATE = 1_000_000

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function asString(value: unknown, fallback = ''): string {
  if (value == null) return fallback
  return String(value)
}

function asNumber(value: unknown, fallback = 0): number {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function asCoordinate(value: unknown, fallback: number): number {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.max(-MAX_NODE_COORDINATE, Math.min(MAX_NODE_COORDINATE, number))
}

function asDate(value: unknown, fallback: string): string {
  const date = new Date(value as string)
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString()
}

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/

/**
 * Normalize a user-supplied hex color (#RGB, #RGBA, #RRGGBB, #RRGGBBAA).
 * Returns a lowercase hex string, or null when the value is not a valid color.
 */
export function normalizeHexColor(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!HEX_COLOR_RE.test(trimmed)) return null
  return trimmed.toLowerCase()
}

function newId(value: unknown): string | null {
  return value == null ? null : `id:${value}`
}

export function slugify(value = ''): string {
  return asString(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
}

export function uniqueSlug(base: string, usedSlugs: string[] = []): string {
  const taken = new Set(usedSlugs)
  const candidate = slugify(base) || 'graph'

  if (!taken.has(candidate)) return candidate

  let suffix = 2
  while (taken.has(`${candidate}-${suffix}`)) suffix += 1
  return `${candidate}-${suffix}`
}

/**
 * Node keys are the human-readable IDs used for internal links ([[key]]).
 * They are short, memorable slugs that stay stable when a node is moved/edited.
 */
export function normalizeNodeKey(value = ''): string {
  return slugify(value).slice(0, 48)
}

export function uniqueNodeKey(base: string, usedKeys: string[] = [], fallback = 'node'): string {
  const taken = new Set((usedKeys || []).filter(Boolean))
  const candidate = normalizeNodeKey(base) || normalizeNodeKey(fallback) || 'node'

  if (!taken.has(candidate)) return candidate

  let suffix = 2
  while (taken.has(`${candidate}-${suffix}`)) suffix += 1
  return `${candidate}-${suffix}`
}

export function ensureUniqueNodeKeys(nodes: GraphNode[] = []): GraphNode[] {
  const used: string[] = []
  return nodes.map((node, index) => {
    const key = uniqueNodeKey(node?.key || node?.title || `node-${index + 1}`, used, `node-${index + 1}`)
    used.push(key)
    return { ...node, key }
  })
}

/**
 * Resolve an internal link reference to a node.
 * Accepts a node key, numeric/string node id, or a title/slug match.
 */
export function resolveNodeRef(nodes: GraphNode[] = [], ref = ''): GraphNode | null {
  const raw = asString(ref).trim()
  if (!raw) return null

  const list = Array.isArray(nodes) ? nodes : []
  const normalized = normalizeNodeKey(raw)
  const lower = raw.toLowerCase()

  // 1) Exact key match (preferred, stable)
  if (normalized) {
    const byKey = list.find((node) => node?.key === normalized)
    if (byKey) return byKey
  }

  // 2) Explicit numeric id (legacy/internal)
  const idMatch = raw.match(/^id:(\d+)$|^#?(\d+)$/)
  if (idMatch) {
    const id = Number(idMatch[1] || idMatch[2])
    const byId = list.find((node) => Number(node?.id) === id)
    if (byId) return byId
  }

  // 3) Exact title match (case-insensitive)
  const byTitle = list.find((node) => asString(node?.title).trim().toLowerCase() === lower)
  if (byTitle) return byTitle

  // 4) Slugified title match (lets [[Cell Biology]] resolve even if key differs)
  if (normalized) {
    const byTitleSlug = list.find((node) => normalizeNodeKey(node?.title) === normalized)
    if (byTitleSlug) return byTitleSlug
  }

  return null
}

export function nodeLinkToken(node: GraphNode | null | undefined): string {
  return node?.key || normalizeNodeKey(node?.title) || String(node?.id || '')
}

export function buildNodeLink(node: GraphNode | null | undefined, { label }: { label?: string } = {}): string {
  const token = nodeLinkToken(node)
  const safeLabel = asString(label).trim()
  if (!token) return ''
  if (safeLabel && safeLabel !== token) return `[[${token}|${safeLabel}]]`
  return `[[${token}]]`
}

export function normalizeView(rawView: unknown): GraphView | null {
  const view = isObject((rawView as { view?: unknown })?.view)
    ? (rawView as { view?: unknown }).view
    : isObject((rawView as { transform?: unknown })?.transform)
      ? (rawView as { transform?: unknown }).transform
      : rawView
  if (!isObject(view)) return null

  const x = Number((view as { x?: unknown }).x)
  const y = Number((view as { y?: unknown }).y)
  const zoom = Number((view as { zoom?: unknown }).zoom)

  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(zoom)) return null

  return {
    x: Math.max(-100_000, Math.min(100_000, x)),
    y: Math.max(-100_000, Math.min(100_000, y)),
    zoom: Math.max(0.2, Math.min(3, zoom)),
  }
}

/**
 * Build an adjacency list for topic edges: parent -> [children].
 * Used for hierarchy checks and topological ordering.
 */
export function topicAdjacency(connections: GraphConnection[] = []): Map<number, number[]> {
  const adjacency = new Map<number, number[]>()

  for (const edge of connections) {
    if (edge?.kind !== 'topic') continue
    if (!adjacency.has(edge.from)) adjacency.set(edge.from, [])
    adjacency.get(edge.from)!.push(edge.to)
  }

  return adjacency
}

/**
 * Depth-first search over topic edges.
 * Answers: can we travel from `fromId` to `toId` by following parent -> child links?
 */
export function hasTopicPath(connections: GraphConnection[] = [], fromId: number, toId: number): boolean {
  if (fromId == null || toId == null) return false
  if (fromId === toId) return true

  const adjacency = topicAdjacency(connections)
  const stack: number[] = [fromId]
  const visited = new Set<number>()

  while (stack.length) {
    const current = stack.pop()!
    if (visited.has(current)) continue
    visited.add(current)

    for (const next of adjacency.get(current) || []) {
      if (next === toId) return true
      if (!visited.has(next)) stack.push(next)
    }
  }

  return false
}

/**
 * Adding parent -> child would create a cycle if child can already reach parent.
 */
export function wouldCreateTopicCycle(connections: GraphConnection[] = [], parentId: number, childId: number): boolean {
  return hasTopicPath(connections, childId, parentId)
}

/**
 * Keeps topic hierarchy valid for documents coming from older/edited files:
 * - one main topic per node
 * - no cycles in the topic tree/forest
 */
export function normalizeTopicHierarchy(connections: GraphConnection[] = []): GraphConnection[] {
  const topicEdges = connections.filter(edge => edge?.kind === 'topic')
  const otherEdges = connections.filter(edge => edge?.kind !== 'topic')

  const accepted: GraphConnection[] = []
  const assignedParent = new Set<number>()

  // Incremental adjacency list of the edges accepted so far.
  const children = new Map<number, number[]>()

  // Iterative DFS: can we already travel from `fromId` down to `toId`?
  function canReach(fromId: number, toId: number): boolean {
    if (fromId === toId) return true

    const stack: number[] = [fromId]
    const visited = new Set<number>()

    while (stack.length) {
      const current = stack.pop()!
      if (visited.has(current)) continue
      visited.add(current)

      for (const next of children.get(current) || []) {
        if (next === toId) return true
        if (!visited.has(next)) stack.push(next)
      }
    }

    return false
  }

  for (const edge of topicEdges) {
    if (edge.from === edge.to) continue
    if (assignedParent.has(edge.to)) continue
    if (canReach(edge.to, edge.from)) continue

    assignedParent.add(edge.to)
    accepted.push(edge)

    if (!children.has(edge.from)) children.set(edge.from, [])
    children.get(edge.from)!.push(edge.to)
  }

  return [...accepted, ...otherEdges]
    .sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0))
    .map((edge, index) => ({ ...edge, id: index + 1 }))
}

export function normalizeGraph(input: unknown, { slug: forcedSlug }: { slug?: string } = {}): Graph {
  const source = isObject((input as { graph?: unknown })?.graph)
    ? (input as { graph?: unknown }).graph
    : input

  if (!isObject(source)) {
    throw new Error('The file does not contain a graph.')
  }

  if ((source as { format?: unknown }).format != null && (source as { format?: unknown }).format !== GRAPH_FILE_FORMAT) {
    throw new Error('This is not a Fleuris .fl file.')
  }

  if (
    (source as { version?: unknown }).version != null &&
    Number((source as { version?: unknown }).version) > GRAPH_FILE_VERSION
  ) {
    throw new Error('This .fl file was created by a newer version of Fleuris.')
  }

  const rawNodes = Array.isArray((source as { nodes?: unknown }).nodes)
    ? (source as { nodes?: unknown }).nodes
    : null
  if (!rawNodes) {
    throw new Error('The file does not contain a node list.')
  }

  const nodes: GraphNode[] = []
  const rawIdToNodeId = new Map<string | null, number>()
  const usedNodeKeys: string[] = []

  rawNodes.forEach((rawNode, index) => {
    if (!isObject(rawNode)) return

    const id = nodes.length + 1
    const rawId = newId((rawNode as { id?: unknown }).id)
    if (rawId && !rawIdToNodeId.has(rawId)) rawIdToNodeId.set(rawId, id)

    const hasX = Number.isFinite(Number((rawNode as { x?: unknown }).x))
    const hasY = Number.isFinite(Number((rawNode as { y?: unknown }).y))
    const fallbackX = ((index % 4) - 1.5) * 260
    const fallbackY = Math.floor(index / 4) * 170
    const title = asString((rawNode as { title?: unknown }).title ?? (rawNode as { name?: unknown }).name, '').trim() || `Untitled node ${id}`
    const key = uniqueNodeKey(
      asString((rawNode as { key?: unknown }).key || title, ''),
      usedNodeKeys,
      `node-${id}`,
    )
    usedNodeKeys.push(key)

    nodes.push({
      id,
      key,
      title,
      description: asString(
        (rawNode as { description?: unknown }).description ?? (rawNode as { body?: unknown }).body ?? '',
      ),
      type: NODE_TYPES.includes((rawNode as { type?: unknown }).type as NodeType)
        ? ((rawNode as { type?: unknown }).type as NodeType)
        : 'Concept',
      color: normalizeHexColor((rawNode as { color?: unknown }).color),
      x: hasX ? asCoordinate((rawNode as { x?: unknown }).x, fallbackX) : fallbackX,
      y: hasY ? asCoordinate((rawNode as { y?: unknown }).y, fallbackY) : fallbackY,
    })
  })

  const rawConnections = Array.isArray((source as { connections?: unknown }).connections)
    ? (source as { connections?: unknown }).connections
    : Array.isArray((source as { edges?: unknown }).edges)
      ? (source as { edges?: unknown }).edges
      : []

  const connections: GraphConnection[] = []
  const seenConnections = new Set<string>()

  rawConnections.forEach((rawConnection) => {
    if (!isObject(rawConnection)) return

    const from = rawIdToNodeId.get(newId((rawConnection as { from?: unknown }).from ?? (rawConnection as { source?: unknown }).source ?? (rawConnection as { fromId?: unknown }).fromId))
    const to = rawIdToNodeId.get(newId((rawConnection as { to?: unknown }).to ?? (rawConnection as { target?: unknown }).target ?? (rawConnection as { toId?: unknown }).toId))

    if (!from || !to || from === to) return

    const kind =
      (rawConnection as { kind?: unknown }).kind === 'related' ||
      (rawConnection as { type?: unknown }).type === 'related'
        ? 'related'
        : 'topic'
    const label =
      kind === 'related' && EDGE_LABELS.includes(asString((rawConnection as { label?: unknown }).label))
        ? asString((rawConnection as { label?: unknown }).label)
        : null
    const key = `${from}:${to}:${kind}`
    if (seenConnections.has(key)) return
    seenConnections.add(key)

    connections.push({ id: connections.length + 1, from, to, kind, label })
  })

  const normalizedConnections = normalizeTopicHierarchy(connections)
  const now = new Date().toISOString()
  const title = asString((source as { title?: unknown }).title ?? (source as { name?: unknown }).name, '').trim() || 'Untitled graph'

  return {
    slug: slugify(asString(forcedSlug ?? (source as { slug?: unknown }).slug ?? title, '')) || 'graph',
    title,
    description: asString((source as { description?: unknown }).description, ''),
    nodes,
    connections: normalizedConnections,
    view: normalizeView(source),
    createdAt: asDate((source as { createdAt?: unknown }).createdAt ?? (source as { created?: unknown }).created, now),
    updatedAt: asDate((source as { updatedAt?: unknown }).updatedAt ?? (source as { updated?: unknown }).updated, now),
  }
}

/**
 * Split a node ("sub-heading") and its topic branch into a standalone graph.
 *
 * The returned graph is already normalized and safe to hand to `importGraph`.
 * `sourceNodeIds` keeps the original ids so the caller can optionally remove
 * the branch from the source graph after the copy has been created.
 */
export function buildDisintegrationGraph(
  graph: Graph | null | undefined,
  rootId: number,
  options: {
    includeDescendants?: boolean
    includeRelated?: boolean
    title?: string
    slug?: string
    description?: string
  } = {},
): Graph & { sourceNodeIds: number[] } {
  const sourceNodes = Array.isArray(graph?.nodes) ? graph.nodes : []
  const sourceConnections = Array.isArray(graph?.connections) ? graph.connections : []
  const root = sourceNodes.find((node) => String(node.id) === String(rootId))
  if (!root) throw new Error('That node could not be found.')

  const includeDescendants = options.includeDescendants !== false
  const includeRelated = options.includeRelated !== false
  const keyOf = (id: number) => String(id)

  const includedIds = new Set([keyOf(root.id)])

  if (includeDescendants) {
    const queue: number[] = [keyOf(root.id)]

    while (queue.length) {
      const parentId = queue.shift()!

      for (const edge of sourceConnections) {
        if (edge?.kind !== 'topic' || keyOf(edge.from) !== parentId) continue

        const childId = keyOf(edge.to)
        if (includedIds.has(childId)) continue

        includedIds.add(childId)
        queue.push(childId)
      }
    }
  }

  const includedNodes = sourceNodes.filter((node) => includedIds.has(keyOf(node.id)))
  const idMap = new Map(includedNodes.map((node, index) => [keyOf(node.id), index + 1]))

  const includedConnections = sourceConnections
    .filter((edge) => {
      if (!idMap.has(keyOf(edge?.from)) || !idMap.has(keyOf(edge?.to))) return false
      return includeRelated || edge.kind === 'topic'
    })
    .map((edge, index) => ({
      id: index + 1,
      from: idMap.get(keyOf(edge.from))!,
      to: idMap.get(keyOf(edge.to))!,
      kind: edge.kind === 'related' ? 'related' : 'topic',
      label: edge.label ?? null,
    }))

  const now = new Date().toISOString()
  const title = String(options.title ?? root.title).trim() || root.title || 'Untitled graph'

  const draft = normalizeGraph({
    title,
    slug: options.slug || slugify(title),
    description: options.description ?? `Disintegrated from “${graph?.title || 'another graph'}”.`,
    nodes: includedNodes.map((node) => ({
      ...node,
      id: idMap.get(keyOf(node.id))!,
    })),
    connections: includedConnections,
    view: null,
    createdAt: now,
    updatedAt: now,
  })

  return {
    ...draft,
    sourceNodeIds: includedNodes.map((node) => node.id),
  }
}

export function parseGraphFile(contents: unknown): Graph {
  const text = String(contents ?? '')
  const trimmed = text.trim()
  let raw: unknown

  // Legacy .fl files were JSON; current .fl files are PION.
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      raw = JSON.parse(text)
    } catch {
      throw new Error('This file is not valid JSON.')
    }
  } else {
    try {
      raw = parsePion(text)
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'This file is not valid PION.')
    }
  }

  return normalizeGraph(raw)
}

export function serializeGraph(graph: Graph): {
  format: string
  version: number
  exportedAt: string
  title: string
  slug: string
  description: string
  createdAt: string
  updatedAt: string
  view: GraphView | null
  nodes: Array<{
    id: number
    key: string | undefined
    title: string
    description: string
    type: NodeType
    color: string | undefined
    x: number
    y: number
  }>
  connections: Array<{
    id: number
    from: number
    to: number
    kind: EdgeKind
    label: string | undefined
  }>
} {
  return {
    format: GRAPH_FILE_FORMAT,
    version: GRAPH_FILE_VERSION,
    exportedAt: new Date().toISOString(),
    title: graph.title,
    slug: graph.slug,
    description: graph.description ?? '',
    createdAt: graph.createdAt,
    updatedAt: graph.updatedAt,
    view: normalizeView(graph.view),
    nodes: graph.nodes.map((node) => ({
      id: node.id,
      key: node.key || undefined,
      title: node.title,
      description: node.description ?? '',
      type: node.type,
      color: normalizeHexColor(node.color) ?? undefined,
      x: Math.round(node.x * 100) / 100,
      y: Math.round(node.y * 100) / 100,
    })),
    connections: graph.connections.map((connection) => ({
      id: connection.id,
      from: connection.from,
      to: connection.to,
      kind: connection.kind,
      label: connection.label || undefined,
    })),
  }
}

export function downloadGraphFile(graph: Graph): void {
  if (typeof document === 'undefined') return

  const contents = serializePion(serializeGraph(graph))
  const blob = new Blob([contents], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = `${graph.slug || slugify(graph.title) || 'graph'}${GRAPH_FILE_EXTENSION}`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function createSampleGraph(): Graph {
  const now = new Date().toISOString()

  return normalizeGraph({
    slug: 'biology-map',
    title: 'Biology map',
    description: 'A demo graph that gathers the branches, questions, and resources of biology.',
    createdAt: now,
    updatedAt: now,
    nodes: [
      {
        id: 1,
        title: 'Biology',
        description: 'The study of life: from single cells to whole ecosystems. This map gathers the branches, questions, and resources that belong to the topic.',
        type: 'Concept',
        x: 0,
        y: 0,
      },
      {
        id: 2,
        title: 'Cell biology',
        description: 'The basic unit of life and the machinery inside it. Covers membranes, organelles, and the processes that keep a cell alive.',
        type: 'Concept',
        x: -300,
        y: 170,
      },
      {
        id: 3,
        title: 'Genetics',
        description: 'Heredity, genes, and variation. How information is stored, copied, and passed between generations.',
        type: 'Concept',
        x: 0,
        y: 170,
      },
      {
        id: 4,
        title: 'Anatomy',
        description: 'Structure and organisation of organisms, from tissues to organ systems.',
        type: 'Concept',
        x: 300,
        y: 170,
      },
      {
        id: 5,
        title: 'Evolution',
        description: 'Change in populations over time through selection, drift, and mutation. Connects to genetics and the broader story of life.',
        type: 'Concept',
        x: 250,
        y: 345,
      },
      {
        id: 6,
        title: 'Cell membrane',
        description: 'A selective barrier around the cell that controls what enters and leaves. Kept as a resource under cell biology.',
        type: 'Resource',
        x: -420,
        y: 340,
      },
      {
        id: 7,
        title: 'Mitochondria',
        description: 'Organelles that convert energy into ATP. Often called the powerhouse of the cell.',
        type: 'Concept',
        x: -210,
        y: 340,
      },
      {
        id: 8,
        title: 'DNA',
        description: 'The double-helix molecule that carries genetic instructions. A subtopic of genetics and the starting point for most questions about heredity.',
        type: 'Resource',
        x: 0,
        y: 340,
      },
    ],
    connections: [
      { id: 1, from: 1, to: 2, kind: 'topic' },
      { id: 2, from: 1, to: 3, kind: 'topic' },
      { id: 3, from: 1, to: 4, kind: 'topic' },
      { id: 4, from: 2, to: 6, kind: 'topic' },
      { id: 5, from: 2, to: 7, kind: 'topic' },
      { id: 6, from: 3, to: 8, kind: 'topic' },
      { id: 7, from: 1, to: 5, kind: 'related' },
      { id: 8, from: 3, to: 5, kind: 'related' },
    ],
  })
}
