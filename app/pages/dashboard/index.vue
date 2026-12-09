<script setup>
import { downloadGraphFile } from '~/utils/graph'
import { userDisplayName } from '~/utils/auth'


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
  if (cloudStatus.value === 'syncing') return 'bg-[#8CA4FF] animate-pulse'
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

const totals = computed(() => graphs.value.reduce((total, graph) => ({
  nodes: total.nodes + graph.nodes.length,
  links: total.links + graph.connections.length,
}), { nodes: 0, links: 0 }))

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
  const diffMs = now - date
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
    class="min-h-screen bg-[#0c0c0d] geist-400 text-[#F5F4EF]"
    @dragover.prevent
    @drop.prevent="onDrop"
  >
<main class="mx-auto w-full max-w-6xl px-5 pb-20 pt-10 md:px-8 md:pt-14">
  <input
    ref="fileInput"
    type="file"
    accept=".fl,.pion,.json,application/json,text/plain"
    class="hidden"
    @change="onFileChange"
  />

  <!-- 1. Hero Intro: Greeting -> Quote -> Account Status -->
  <header class="max-w-2xl">
    <h1 class="text-5xl font-semibold leading-none tracking-[-0.04em] text-white sm:text-6xl">
      {{ greeting }}
    </h1>

    <p class="mt-3.5 text-[15px] italic leading-relaxed text-white/50">
      “{{ quote || 'A thought mapped is a thought set free.' }}”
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
      <!-- <span
        v-else-if="isLocal"
        class="rounded-full border border-white/[0.07] bg-white/[0.02] px-2.5 py-0.5 text-[10.5px] text-white/45"
      >
        Local storage
      </span>
      <NuxtLink
        v-else
        to="/login?redirect=/dashboard"
        class="rounded-full border border-[#6D86FF]/25 bg-[#6D86FF]/10 px-2.5 py-0.5 text-[10.5px] text-[#8CA4FF] transition-colors hover:text-white"
      >
        Sign in to sync
      </NuxtLink>

      <span v-if="isCloud">· {{ signedInEmail }}</span> -->
    </div>
  </header>

  <!-- 2. Workspace Toolbar: Search | Graph Count + Actions -->
  <div class="mt-9 flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
    <div class="relative w-full sm:max-w-xs">
      <svg
        class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/30"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z"
        />
      </svg>
      <input
        v-model="searchQuery"
        type="search"
        placeholder="Search graphs…"
        class="w-full rounded-lg border border-white/[0.07] bg-white/[0.02] py-1.5 pl-8 pr-3 text-[12px] text-white/85 outline-none transition-colors placeholder:text-white/25 focus:border-[#6D86FF]/60"
      />
    </div>

    <div class="flex items-center justify-between gap-4 sm:justify-end">
      <span class="text-[12px] text-white/40 tabular-nums">
        <strong class="font-semibold text-white">{{ graphs.length }}</strong>
        {{ graphs.length === 1 ? 'graph' : 'graphs' }}
      </span>

      <div class="h-4 w-px bg-white/[0.07]"></div>

      <div class="flex items-center gap-2">
        <button
          @click="startImport"
          :disabled="importing"
          class="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-[12px] font-medium text-white/65 transition-colors hover:border-white/[0.16] hover:bg-white/[0.05] hover:text-white disabled:cursor-wait disabled:opacity-50"
        >
          <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 21V9m0 0 4 4m-4-4-4 4M4 7V5a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v2"
            />
          </svg>
          <span>{{ importing ? 'Importing…' : 'Import' }}</span>
        </button>

        <button
          @click="openCreate"
          class="inline-flex items-center gap-1.5 rounded-lg bg-[#3155D9] px-3.5 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#3E63E8]"
        >
          <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v14m-7-7h14" />
          </svg>
          New graph
        </button>
      </div>
    </div>
  </div>

  <!-- Alerts -->
  <p
    v-if="storageError"
    class="mt-5 rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 py-2.5 text-[11.5px] text-red-300/85"
  >
    {{ storageError }}
  </p>
  <p
    v-if="cloudError"
    class="mt-5 rounded-xl border border-[#F5A623]/25 bg-[#F5A623]/[0.06] px-4 py-2.5 text-[11.5px] text-[#F5C877]"
  >
    {{ cloudError }}
  </p>

  <!-- 3. Graph Grid / Empty States -->
  <div
    v-if="!graphs.length"
    class="mt-10 rounded-2xl border border-dashed border-white/[0.1] px-6 py-14 text-center"
  >
    <h2 class="text-[16px] font-semibold text-white">No graphs yet</h2>
    <p class="mx-auto mt-1.5 max-w-xs text-[12px] text-white/40">
      Start a new canvas or drop a <span class="font-mono text-white/60">.fl</span> file anywhere to import.
    </p>
    <div class="mt-5 flex items-center justify-center gap-2">
      <button
        @click="openCreate"
        class="rounded-lg bg-[#3155D9] px-3.5 py-2 text-[12px] font-medium text-white transition-colors hover:bg-[#3E63E8]"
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
    class="mt-10 rounded-2xl border border-dashed border-white/[0.08] px-6 py-12 text-center"
  >
    <p class="text-[12.5px] text-white/55">No graphs match “{{ searchQuery }}”.</p>
    <button @click="searchQuery = ''" class="mt-2 text-[11.5px] text-[#8CA4FF] hover:text-white">
      Clear search
    </button>
  </div>

  <div v-else class="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    <article
      v-for="graph in filteredGraphs"
      :key="graph.slug"
      class="group relative overflow-hidden rounded-xl border border-white/[0.07] bg-[#111113] transition-colors hover:border-[#6D86FF]/40"
    >
      <NuxtLink :to="`/dashboard/${graph.slug}`" class="block">
        <div class="h-[136px] border-b border-white/[0.06] bg-[#0b0b0c]">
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

      <!-- Hover Actions -->
      <div
        class="absolute right-2.5 top-2.5 z-10 flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#111113]/90 p-0.5 backdrop-blur-md transition-opacity focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100"
      >
        <button
          @click.stop="exportGraph(graph)"
          title="Export .fl"
          class="rounded-md p-1.5 text-white/45 transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.8"
              d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
            />
          </svg>
        </button>
        <button
          @click.stop="duplicate(graph)"
          title="Duplicate"
          class="rounded-md p-1.5 text-white/45 transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <rect x="8" y="8" width="12" height="12" rx="2" stroke-width="1.8" />
            <path stroke-linecap="round" stroke-width="1.8" d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
          </svg>
        </button>
        <button
          @click.stop="deleteTarget = graph"
          title="Delete"
          class="rounded-md p-1.5 text-white/45 transition-colors hover:bg-red-500/15 hover:text-red-400"
        >
          <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.8"
              d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3"
            />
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
    <Teleport to="body">
      <transition
        enter-active-class="transition duration-150 ease-out"
        enter-from-class="scale-[0.98] opacity-0"
        leave-active-class="transition duration-100 ease-in"
        leave-to-class="scale-[0.98] opacity-0"
      >
        <div v-if="createOpen" class="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-black/75 backdrop-blur-xs" @pointerdown="closeCreate"></div>

          <div
            class="relative w-full max-w-[420px] rounded-2xl border border-white/[0.08] bg-[#111113] p-5 shadow-2xl"
            @pointerdown.stop
          >
            <h2 class="text-[16px] font-semibold text-white">New graph</h2>
            <p class="mt-0.5 text-[11.5px] text-white/40">Create a canvas and start adding nodes.</p>

            <form class="mt-4 space-y-3.5" @submit.prevent="submitCreate">
              <div>
                <label class="mb-1 block text-[11px] font-medium text-white/60">Name</label>
                <input
                  ref="titleInput"
                  v-model="form.title"
                  maxlength="80"
                  placeholder="Systems thinking"
                  class="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[12px] text-white outline-none transition-colors placeholder:text-white/20 focus:border-[#6D86FF]/60"
                />
              </div>

              <div>
                <label class="mb-1 block text-[11px] font-medium text-white/60">Slug</label>
                <div class="flex overflow-hidden rounded-lg border border-white/[0.08] bg-white/[0.03] focus-within:border-[#6D86FF]/60">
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
                <label class="mb-1 block text-[11px] font-medium text-white/60">
                  Description <span class="text-white/25">(optional)</span>
                </label>
                <textarea
                  v-model="form.description"
                  rows="2"
                  maxlength="240"
                  placeholder="Short note about this map…"
                  class="w-full resize-none rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[12px] text-white outline-none transition-colors placeholder:text-white/20 focus:border-[#6D86FF]/60"
                ></textarea>
              </div>

              <p v-if="formError" class="text-[11.5px] text-red-400">{{ formError }}</p>

              <div class="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  @click="closeCreate"
                  class="rounded-lg border border-white/[0.08] px-3 py-1.5 text-[11.5px] text-white/55 transition-colors hover:bg-white/[0.04] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  :disabled="!canCreate || creating"
                  class="rounded-lg bg-[#3155D9] px-3.5 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:bg-[#3E63E8] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {{ creating ? 'Creating…' : 'Create' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </transition>
    </Teleport>

    <!-- Delete Graph Modal -->
    <Teleport to="body">
      <transition
        enter-active-class="transition duration-150 ease-out"
        enter-from-class="scale-[0.98] opacity-0"
        leave-active-class="transition duration-100 ease-in"
        leave-to-class="scale-[0.98] opacity-0"
      >
        <div v-if="deleteTarget" class="fixed inset-0 z-[75] flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-black/75 backdrop-blur-xs" @pointerdown="deleteTarget = null"></div>

          <div
            class="relative w-full max-w-[390px] rounded-2xl border border-white/[0.08] bg-[#111113] p-5 shadow-2xl"
            @pointerdown.stop
          >
            <h2 class="text-[16px] font-semibold text-white">Delete graph?</h2>
            <p class="mt-1.5 text-[12px] leading-relaxed text-white/45">
              Remove <span class="font-medium text-white/80">“{{ deleteTarget.title }}”</span> and all its nodes and links? This cannot be undone.
            </p>

            <div class="mt-5 flex justify-end gap-2">
              <button
                @click="deleteTarget = null"
                class="rounded-lg border border-white/[0.08] px-3 py-1.5 text-[11.5px] text-white/55 transition-colors hover:bg-white/[0.04] hover:text-white"
              >
                Cancel
              </button>
              <button
                @click="confirmDelete"
                class="rounded-lg bg-red-500/85 px-3.5 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:bg-red-500"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </transition>
    </Teleport>

    <!-- Toast -->
    <Teleport to="body">
      <transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="translate-y-2 opacity-0"
        leave-active-class="transition duration-150 ease-in"
        leave-to-class="translate-y-2 opacity-0"
      >
        <div
          v-if="toast"
          class="fixed bottom-6 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/[0.09] bg-[#18181C]/95 px-4 py-2 text-[11.5px] text-white/80 shadow-2xl backdrop-blur-xl"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-[#6D86FF]"></span>
          {{ toast }}
        </div>
      </transition>
    </Teleport>
  </section>
</ClientOnly>
</template>
