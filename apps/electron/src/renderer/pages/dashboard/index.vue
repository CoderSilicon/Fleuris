<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { downloadGraphFile } from '~/utils/graph'
import { userDisplayName } from '~/utils/auth'
import { useAuth } from '~/composables/useAuth'
import { useGraphs } from '~/composables/useGraphs'

const router = useRouter()
const { user, isAuthenticated, isLocal, isCloud } = useAuth()
const {
  graphs,
  ready,
  storageError,
  cloudStatus,
  cloudError,
  createGraph,
  deleteGraph,
  duplicateGraph,
  importGraph,
  syncNow,
  slugify,
} = useGraphs()

const displayName = computed(() => userDisplayName(user.value))
const greeting = computed(() => (displayName.value ? `Hi, ${displayName.value}.` : 'Your graphs.'))
const signedInEmail = computed(() => user.value?.email || '')

const syncLabel = computed(() => {
  if (!isAuthenticated.value) return 'Local only'
  if (isLocal.value) return 'Local account'
  if (cloudStatus.value === 'syncing') return 'Syncing…'
  if (cloudStatus.value === 'error') return 'Sync paused'
  if (cloudStatus.value === 'synced') return 'Synced'
  return 'Cloud ready'
})

const syncTone = computed(() => {
  if (cloudStatus.value === 'error') return 'bg-[#F5A623]'
  if (cloudStatus.value === 'synced') return 'bg-[#34D399]'
  if (cloudStatus.value === 'syncing') return 'bg-[#A8B9FF] animate-pulse'
  return 'bg-white/25'
})

const searchQuery = ref('')
const createOpen = ref(false)
const deleteTarget = ref(null)
const titleInput = ref(null)
const fileInput = ref(null)
const creating = ref(false)
const importing = ref(false)

const form = reactive({
  title: '',
  slug: '',
  description: '',
  slugTouched: false,
})

const formError = ref('')
const toast = ref('')
let toastTimer = null
const workspaceMenu = reactive({ open: false, x: 0, y: 0 })
const graphMenu = reactive({ open: false, x: 0, y: 0, graph: null })

const QUOTES = [
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { text: 'Talk is cheap. Show me the nodes.', author: 'Fleuris' },
  { text: 'A map is not the territory, but it helps you walk it.', author: 'Fleuris' },
  { text: 'Start with one idea. The rest will find their edges.', author: 'Fleuris' },
  { text: 'Clarity comes from connection, not categorization.', author: 'Fleuris' },
  { text: 'Your thoughts deserve a better home than a scroll.', author: 'Fleuris' },
]

const inspirationalQuote = QUOTES[new Date().getDate() % QUOTES.length]

const filteredGraphs = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  const sorted = [...graphs.value].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )

  if (!query) return sorted

  return sorted.filter((graph) =>
    `${graph.title} ${graph.slug} ${graph.description}`.toLowerCase().includes(query),
  )
})

const slugPreview = computed(() => slugify(form.slug || form.title) || 'your-graph')

const canCreate = computed(() => form.title.trim().length > 0)

watch(
  () => form.title,
  (title) => {
    if (!form.slugTouched) form.slug = slugify(title)
  },
)

watch(createOpen, (open) => {
  if (open) nextTick(() => titleInput.value?.focus())
})

function showToast(message) {
  toast.value = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = ''
  }, 2800)
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown date'

  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSecs < 30) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ${diffMins % 60}m ago`
  if (diffDays < 7) return `${diffDays}d ${diffHours % 24}h ago`

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}
function openCreate() {
  form.title = ''
  form.slug = ''
  form.description = ''
  form.slugTouched = false
  formError.value = ''
  createOpen.value = true
}

function closeCreate() {
  createOpen.value = false
  formError.value = ''
}

function submitCreate() {
  if (creating.value) return

  const title = form.title.trim()
  if (!title) {
    formError.value = 'Give your graph a name before creating it.'
    titleInput.value?.focus()
    return
  }

  creating.value = true
  try {
    const graph = createGraph({
      title,
      slug: form.slug || title,
      description: form.description,
    })
    createOpen.value = false
    showToast(`Created “${graph.title}”`)
    router.push(`/dashboard/${graph.slug}`)
  } finally {
    creating.value = false
  }
}

function startImport() {
  if (fileInput.value) fileInput.value.value = ''
  fileInput.value?.click()
}

async function importFile(file) {
  if (!file || importing.value) return

  importing.value = true
  try {
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('That file is too large to be a graph.')
    }

    const graph = importGraph(await file.text())
    showToast(`Imported “${graph.title}”`)
    router.push(`/dashboard/${graph.slug}`)
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'That file could not be imported.')
  } finally {
    importing.value = false
  }
}

function onFileChange(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (file) importFile(file)
}

function onDrop(event) {
  const file = event.dataTransfer?.files?.[0]
  if (file) importFile(file)
}

function openWorkspaceMenu(event) {
  const menuWidth = 230
  const menuHeight = 180
  workspaceMenu.x = Math.max(8, Math.min(event.clientX, window.innerWidth - menuWidth - 8))
  workspaceMenu.y = Math.max(8, Math.min(event.clientY, window.innerHeight - menuHeight - 8))
  workspaceMenu.open = true
}

function closeWorkspaceMenu() {
  workspaceMenu.open = false
}

function openGraphMenu(graph, event) {
  const menuWidth = 230
  const menuHeight = 240
  graphMenu.graph = graph
  graphMenu.x = Math.max(8, Math.min(event.clientX, window.innerWidth - menuWidth - 8))
  graphMenu.y = Math.max(8, Math.min(event.clientY, window.innerHeight - menuHeight - 8))
  graphMenu.open = true
}

function closeGraphMenu() {
  graphMenu.open = false
}

function exportGraph(graph) {
  downloadGraphFile(graph)
  showToast(`Exported “${graph.title}” as ${graph.slug}.fl`)
}

function duplicate(graph) {
  const copy = duplicateGraph(graph.slug)
  if (copy) showToast(`Created “${copy.title}”`)
}

function confirmDelete() {
  if (!deleteTarget.value) return

  const title = deleteTarget.value.title
  deleteGraph(deleteTarget.value.slug)
  deleteTarget.value = null
  showToast(`Deleted “${title}”`)
}
</script>

<template>
 <ClientOnly>
  <section
    class="h-full overflow-y-auto bg-[#0c0c0d] geist-400 text-[#F5F4EF] app-scroll"
    @dragover.prevent
    @drop.prevent="onDrop"
    @contextmenu.prevent="openWorkspaceMenu"
  >
<main class="w-full max-w-none px-5 pb-20 pt-10 md:px-8 md:pt-12 xl:px-10 2xl:px-12">
  <input
    ref="fileInput"
    type="file"
    accept=".fl,.pion,.json,application/json,text/plain"
    class="hidden"
    @change="onFileChange"
  />

  <!-- 1. Hero Intro: Greeting -> Quote -> Account Status -->
  <header class="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
    <div class="max-w-3xl">
      <h1 class="text-3xl font-semibold leading-none tracking-[-0.03em] text-white sm:text-4xl">
        {{ greeting }}
      </h1>

      <p
        class="mt-3 min-h-6 text-[13px] italic leading-relaxed text-white/45"
      >
        “{{ inspirationalQuote.text }}”
        <span v-if="inspirationalQuote.author" class="not-italic text-white/30">
          — {{ inspirationalQuote.author }}
        </span>
      </p>

      <div class="mt-4 flex flex-wrap items-center gap-2.5 text-[11.5px] text-white/35">
        <button
          v-if="isCloud"
          type="button"
          :disabled="cloudStatus === 'syncing'"
          @click="syncNow"
          :title="cloudError || 'Sync now'"
          class="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.025] px-2.5 py-0.5 text-[10.5px] text-white/55 transition-colors hover:border-white/[0.16] hover:text-white disabled:cursor-wait disabled:opacity-60"
        >
          <span class="h-1.5 w-1.5 rounded-full" :class="syncTone"></span>
          {{ syncLabel }}
        </button>
      </div>
    </div>

    <AccountMenu class="shrink-0" />
  </header>

  <!-- 2. Workspace Toolbar: Search | Graph Count + Actions -->
  <div class="mt-9 flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
    <UiSearchInput
      v-model="searchQuery"
      placeholder="Search graphs…"
      class="w-full sm:max-w-sm md:max-w-md"
    />

    <div class="flex items-center justify-between gap-4 sm:justify-end">
      <span class="text-[12px] text-white/40 tabular-nums">
        <strong class="font-semibold text-white">{{ graphs.length }}</strong>
        {{ graphs.length === 1 ? 'graph' : 'graphs' }}
      </span>

      <div class="h-4 w-px bg-white/[0.07]"></div>

      <div class="flex items-center gap-2">
        <UiButton variant="secondary" size="sm" class="!text-[12px]" :disabled="importing" @click="startImport">
          <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 21V9m0 0 4 4m-4-4-4 4M4 7V5a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v2"
            />
          </svg>
          <span>{{ importing ? 'Importing…' : 'Import' }}</span>
        </UiButton>

        <UiButton size="sm" class="!px-3.5 !text-[12px]" @click="openCreate">
          <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v14m-7-7h14" />
          </svg>
          New graph
        </UiButton>
      </div>
    </div>
  </div>

  <!-- Alerts -->
  <UiFormMessage v-if="storageError" variant="error" class="mt-5 !rounded-xl !px-4 !py-2.5">
    {{ storageError }}
  </UiFormMessage>
  <UiFormMessage v-if="cloudError" variant="warning" class="mt-5 !rounded-xl !px-4 !py-2.5">
    {{ cloudError }}
  </UiFormMessage>

  <!-- 3. Graph Grid / Empty States -->
  <div
    v-if="!graphs.length"
    class="mt-10 rounded-2xl border border-dashed border-white/[0.1] px-6 py-16 text-center"
  >
    <h2 class="text-[16px] font-semibold text-white">No graphs yet</h2>
    <p class="mx-auto mt-1.5 max-w-sm text-[12px] text-white/40">
      Start a new canvas or drop a <span class="font-mono text-white/60">.fl</span> file anywhere to import.
    </p>
    <div class="mt-5 flex items-center justify-center gap-2">
      <button
        @click="openCreate"
        class="rounded-lg bg-[#A8B9FF] px-3.5 py-2 text-[12px] font-medium text-white transition-colors hover:bg-[#C4D0FF]"
      >
        New graph
      </button>
      <button
        @click="startImport"
        class="rounded-lg border border-white/[0.09] bg-white/[0.025] px-3.5 py-2 text-[12px] font-medium text-white/60 transition-colors hover:text-white"
      >
        Import .fl
      </button>
    </div>
  </div>

  <div
    v-else-if="!filteredGraphs.length"
    class="mt-10 rounded-2xl border border-dashed border-white/[0.08] px-6 py-14 text-center"
  >
    <p class="text-[12.5px] text-white/55">No graphs match “{{ searchQuery }}”.</p>
    <button @click="searchQuery = ''" class="mt-2 text-[11.5px] text-[#A8B9FF] hover:text-white">
      Clear search
    </button>
  </div>

  <div v-else class="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
    <article
      v-for="graph in filteredGraphs"
      :key="graph.slug"
      class="group relative overflow-hidden rounded-xl border border-white/[0.07] bg-[#111113] transition-[transform,border-color,box-shadow] duration-[190ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#A8B9FF]/40 hover:shadow-[0_10px_28px_rgba(0,0,0,0.28)]"
      @contextmenu.prevent.stop="openGraphMenu(graph, $event)"
    >
      <NuxtLink :to="`/dashboard/${graph.slug}`" class="block">
        <div class="h-[148px] border-b border-white/[0.06] bg-[#0b0b0c]">
          <GraphThumbnail :nodes="graph.nodes" :connections="graph.connections" />
        </div>

        <div class="p-3.5">
          <div class="flex items-center justify-between gap-2">
            <h2 class="truncate text-[13.5px] font-semibold text-white/90 group-hover:text-white">
              {{ graph.title }}
            </h2>
            <span class="shrink-0 font-mono text-[10px] text-white/35 tabular-nums">
              {{ graph.nodes.length }}n · {{ graph.connections.length }}l
            </span>
          </div>

          <p class="mt-1 line-clamp-1 text-[11.5px] text-white/40">
            {{ graph.description || 'No description' }}
          </p>

          <div class="mt-3 flex items-center justify-between text-[10.5px] text-white/30">
            <span class="truncate font-mono">/{{ graph.slug }}</span>
            <span class="shrink-0">{{ formatDate(graph.updatedAt) }}</span>
          </div>
        </div>
      </NuxtLink>

      <!-- Hover actions -->
      <div
        class="absolute right-2.5 top-2.5 z-10 flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#111113]/90 p-0.5 opacity-100 backdrop-blur-md transition-opacity focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100"
      >
        <button
          type="button"
          :aria-label="`Actions for ${graph.title}`"
          class="flex h-7 w-7 items-center justify-center rounded-md text-white/45 transition-colors hover:bg-white/[0.08] hover:text-white"
          @click.stop="openGraphMenu(graph, $event)"
        >
          <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01" />
          </svg>
        </button>
      </div>
    </article>
  </div>

  <p class="mt-8 text-[11px] text-white/25">
    Tip: Drag and drop a <span class="font-mono">.fl</span> file anywhere to import.
  </p>
</main>

    <!-- Create Graph Modal -->
    <UiModal :open="createOpen" max-width="max-w-[420px]" panel-class="p-5" @close="closeCreate">
      <h2 class="text-[16px] font-semibold text-white">New graph</h2>
      <p class="mt-0.5 text-[11.5px] text-white/40">Create a canvas and start adding nodes.</p>

      <form class="mt-4 space-y-3.5" @submit.prevent="submitCreate">
        <div>
          <UiFieldLabel variant="form">Name</UiFieldLabel>
          <input
            ref="titleInput"
            v-model="form.title"
            maxlength="80"
            placeholder="Systems thinking"
            class="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[12px] text-white outline-none transition-colors placeholder:text-white/20 focus:border-[#A8B9FF]/60"
          />
        </div>

        <div>
          <UiFieldLabel variant="form">Slug</UiFieldLabel>
          <div class="flex overflow-hidden rounded-lg border border-white/[0.08] bg-white/[0.03] focus-within:border-[#A8B9FF]/60">
            <span class="flex items-center border-r border-white/[0.06] px-2.5 font-mono text-[11px] text-white/30">
              /dashboard/
            </span>
            <input
              v-model="form.slug"
              maxlength="64"
              placeholder="systems-thinking"
              @input="form.slugTouched = true"
              class="min-w-0 flex-1 bg-transparent px-2.5 py-2 font-mono text-[12px] text-white outline-none placeholder:text-white/20"
            />
          </div>
          <p class="mt-1 truncate text-[10.5px] text-white/35">
            <span class="font-mono text-white/60">/dashboard/{{ slugPreview }}</span>
            <span v-if="graphs.some((graph) => graph.slug === slugPreview)" class="text-amber-400/80">
              · will auto-increment
            </span>
          </p>
        </div>

        <div>
          <UiFieldLabel variant="form">
            Description <span class="text-white/25">(optional)</span>
          </UiFieldLabel>
          <UiTextarea
            v-model="form.description"
            :rows="2"
            maxlength="240"
            placeholder="Short note about this map…"
            variant="default"
            size="sm"
          />
        </div>

        <p v-if="formError" class="text-[11.5px] text-red-400">{{ formError }}</p>

        <div class="flex justify-end gap-2 pt-2">
          <UiButton variant="outline" size="sm" @click="closeCreate">Cancel</UiButton>
          <UiButton type="submit" size="sm" class="!px-3.5" :disabled="!canCreate || creating" :loading="creating">
            {{ creating ? 'Creating…' : 'Create' }}
          </UiButton>
        </div>
      </form>
    </UiModal>

    <!-- Delete Graph Modal -->
    <UiModal :open="!!deleteTarget" max-width="max-w-[390px]" panel-class="p-5" z-index="z-[75]" @close="deleteTarget = null">
      <h2 class="text-[16px] font-semibold text-white">Delete graph?</h2>
      <p class="mt-1.5 text-[12px] leading-relaxed text-white/45">
        Remove <span class="font-medium text-white/80">“{{ deleteTarget?.title }}”</span> and all its nodes and links? This cannot be undone.
      </p>

      <div class="mt-5 flex justify-end gap-2">
        <UiButton variant="outline" size="sm" @click="deleteTarget = null">Cancel</UiButton>
        <UiButton variant="danger" size="sm" class="!px-3.5" @click="confirmDelete">Delete</UiButton>
      </div>
    </UiModal>

    <!-- Toast -->
    <UiToast :message="toast" />

    <!-- Workspace right-click menu -->
    <UiMenu :open="workspaceMenu.open" :x="workspaceMenu.x" :y="workspaceMenu.y" width="w-[230px]" @close="closeWorkspaceMenu">
      <button
        class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white"
        @click="closeWorkspaceMenu(); openCreate()"
      >
        <svg class="h-3.5 w-3.5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M12 5v14m-7-7h14" />
        </svg>
        New graph
      </button>

      <button
        class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white"
        :disabled="importing"
        @click="closeWorkspaceMenu(); startImport()"
      >
        <svg class="h-3.5 w-3.5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M12 21V9m0 0 4 4m-4-4-4 4M4 7V5a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v2" />
        </svg>
        Import .fl
      </button>

      <button
        v-if="isCloud"
        class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white disabled:cursor-wait disabled:opacity-40"
        :disabled="cloudStatus === 'syncing'"
        @click="closeWorkspaceMenu(); void syncNow()"
      >
        <svg class="h-3.5 w-3.5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6" />
        </svg>
        {{ cloudStatus === 'syncing' ? 'Syncing…' : 'Sync now' }}
      </button>
    </UiMenu>

    <!-- Graph right-click menu -->
    <UiMenu :open="graphMenu.open" :x="graphMenu.x" :y="graphMenu.y" width="w-[230px]" @close="closeGraphMenu">
      <div class="flex items-center gap-2.5 px-2.5 py-2">
        <div class="min-w-0 flex-1">
          <p class="truncate text-[12px] font-medium text-white/90">{{ graphMenu.graph?.title }}</p>
          <p class="truncate font-mono text-[10px] text-white/35">/{{ graphMenu.graph?.slug }}</p>
        </div>
        <span class="shrink-0 font-mono text-[10px] text-white/30 tabular-nums">
          {{ graphMenu.graph?.nodes.length }}n · {{ graphMenu.graph?.connections.length }}l
        </span>
      </div>

      <div class="my-1 h-px bg-white/[0.06]"></div>

      <button
        class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white"
        @click="closeGraphMenu(); router.push(`/dashboard/${graphMenu.graph.slug}`)"
      >
        <svg class="h-3.5 w-3.5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
        </svg>
        Open
      </button>

      <button
        class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white"
        @click="closeGraphMenu(); duplicate(graphMenu.graph)"
      >
        <svg class="h-3.5 w-3.5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="9" y="9" width="12" height="12" rx="2" stroke-width="1.75" />
          <path stroke-linecap="round" stroke-width="1.75" d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
        Duplicate
      </button>

      <button
        class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white"
        @click="closeGraphMenu(); exportGraph(graphMenu.graph)"
      >
        <svg class="h-3.5 w-3.5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
        Export .fl
      </button>

      <div class="my-1 h-px bg-white/[0.06]"></div>

      <button
        class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-red-400/80 transition-colors hover:bg-red-500/[0.1] hover:text-red-400"
        @click="closeGraphMenu(); deleteTarget = graphMenu.graph"
      >
        <svg class="h-3.5 w-3.5 text-red-400/60" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" />
        </svg>
        Delete
      </button>
    </UiMenu>
  </section>
</ClientOnly>
</template>
