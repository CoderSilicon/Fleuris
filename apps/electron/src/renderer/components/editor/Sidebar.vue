<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ChevronRight, PanelLeftClose, Search } from '@lucide/vue'
import { useGraphEditorContext } from '~/composables/useEditor'

const editor = useGraphEditorContext()

// Outline-only collapse state: hiding a branch here never touches the canvas.
const outlineCollapsed = ref(new Set())
const searchInput = ref(null)
const sidebarMenu = reactive({ open: false, x: 0, y: 0 })
const searchFocused = ref(false)

const DEPTH_STEP = 12
const MAX_DEPTH = 7

const saveLabel = computed(() => {
  if (editor.saveState === 'saving') return 'Saving…'
  if (editor.isCloud && editor.cloudStatus === 'error') return 'Sync paused'
  if (editor.isCloud && editor.cloudStatus === 'synced') return 'Saved & synced'
  return 'Saved locally'
})

const saveDotClass = computed(() => {
  if (editor.saveState === 'saving') return 'bg-[#A8B9FF] animate-pulse'
  if (editor.isCloud && editor.cloudStatus === 'error') return 'bg-[#F5A623]'
  if (editor.isCloud && editor.cloudStatus === 'synced') return 'bg-[#34D399]'
  return 'bg-white/30'
})

function focusSearch() {
  editor.sidebarCollapsed = false
  nextTick(() => searchInput.value?.focus())
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return

  const target = event.target as HTMLElement | null
  const tag = target?.tagName?.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return

  event.preventDefault()
  focusSearch()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

function toggleOutline(nodeId) {
    const next = new Set(outlineCollapsed.value)
    if (next.has(nodeId)) next.delete(nodeId)
    else next.add(nodeId)
    outlineCollapsed.value = next
}

function openSidebarMenu(event) {
    const menuWidth = 220
    const menuHeight = 260
    sidebarMenu.x = Math.max(8, Math.min(event.clientX, window.innerWidth - menuWidth - 8))
    sidebarMenu.y = Math.max(8, Math.min(event.clientY, window.innerHeight - menuHeight - 8))
    sidebarMenu.open = true
}

function closeSidebarMenu() {
    sidebarMenu.open = false
}

// Flatten the topic hierarchy into indented rows. Searching keeps the same
// tree but re-roots any node whose parent was filtered out.
const outlineRows = computed(() => {
    const rows = []
    const visited = new Set()
    // Safety: if filteredNodes is empty but nodes exist, use nodes directly
    const nodeList = editor.filteredNodes.length ? editor.filteredNodes : editor.nodes
    const filteredIds = new Set(nodeList.map((node) => node.id))

    const childIdsOf = (id) =>
        (editor.topicChildren.get(id) || []).filter((childId) => filteredIds.has(childId))

    const walk = (node, depth) => {
        if (!node || visited.has(node.id)) return
        visited.add(node.id)

        const childIds = childIdsOf(node.id)
        const collapsed = outlineCollapsed.value.has(node.id)
        rows.push({
            node,
            depth: Math.min(depth, MAX_DEPTH),
            childCount: childIds.length,
            collapsed,
        })

        if (!collapsed) {
            for (const childId of childIds) walk(editor.getNodeById(childId), depth + 1)
        }
    }

    for (const node of nodeList) {
        const parent = editor.getMainTopic(node.id)
        if (!parent || !filteredIds.has(parent.node.id)) walk(node, 0)
    }

    // Cycle safety net: anything unreachable from a root still gets a row.
    for (const node of nodeList) {
        if (!visited.has(node.id)) walk(node, 0)
    }

    return rows
})
</script>

<template>
    <Transition name="sidebar">
        <aside
            v-if="!editor.sidebarCollapsed"
            class="relative z-20 hidden w-[256px] shrink-0 flex-col border-l border-[#25252c] bg-[#0c0c0d] transition-[width] duration-[190ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex"
            @contextmenu.prevent="openSidebarMenu">

            <!-- ==================== EXPANDED OUTLINE ==================== -->
            <div class="border-b border-white/[0.06] p-3.5">
                <div class="flex items-center justify-between gap-2">
                    <div class="min-w-0 flex-1">
                        <div v-if="editor.isEditingGraphTitle">
                            <input :ref="(el) => (editor.titleInputRef = el)" v-model="editor.graphTitleDraft"
                                maxlength="80"
                                class="w-full rounded-md border border-[#A8B9FF]/60 bg-[#0E1117] px-2 py-1 text-[13px] font-semibold text-white outline-none focus:ring-1 focus:ring-[#A8B9FF]/50"
                                @keydown.enter.prevent="editor.saveTitle" @keydown.esc.prevent="editor.cancelTitleEdit"
                                @blur="editor.isEditingGraphTitle && editor.saveTitle()" />
                        </div>

                        <button v-else @click="editor.beginTitleEdit" title="Click to rename"
                            class="group flex max-w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-left transition-colors hover:bg-white/[0.05]">
                            <h1 class="truncate text-[13px] font-semibold text-white/90">
                                {{ editor.graphTitle }}
                            </h1>
                            <svg class="h-3 w-3 shrink-0 text-white/25 opacity-0 transition-opacity group-hover:opacity-100"
                                fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                    d="m16.5 3.5 4 4L8 20H4v-4L16.5 3.5Z" />
                            </svg>
                        </button>
                    </div>

                    <button @click="editor.toggleSidebar" aria-label="Collapse outline"
                        class="group relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/45 transition-colors hover:bg-white/[0.07] hover:text-white">
                        <PanelLeftClose class="h-3.5 w-3.5" :stroke-width="1.8" />
                        <span
                            class="pointer-events-none absolute right-0 top-full z-50 mt-1.5 whitespace-nowrap rounded-md border border-white/10 bg-[#1A1A1E] px-2 py-1 text-[11px] font-medium text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                            Collapse <span class="ml-1 text-white/40">\</span>
                        </span>
                    </button>
                </div>

                <p v-if="editor.graphDescription"
                    class="mt-1.5 line-clamp-2 px-1 text-[11px] leading-relaxed text-white/35">
                    {{ editor.graphDescription }}
                </p>

                <!-- Compact Search Input -->
                <div class="relative mt-3">
                    <Search
                        class="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/30"
                        :stroke-width="2" />
                    <input
                        ref="searchInput"
                        v-model="editor.searchQuery"
                        type="search"
                        placeholder="Filter nodes…"
                        class="w-full rounded-lg border border-white/[0.07] bg-white/[0.02] py-1.5 pl-8 pr-7 text-[12px] text-white/85 outline-none transition-colors placeholder:text-white/25 focus:border-[#A8B9FF]/50 focus:bg-white/[0.04]"
                        @focus="searchFocused = true"
                        @blur="searchFocused = false"
                    />
                    <kbd
                        v-if="!searchFocused"
                        class="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-white/[0.07] bg-white/[0.03] px-1 font-mono text-[9px] text-white/25"
                        >/</kbd
                    >
                </div>
            </div>

            <!-- Hierarchical Node Outline -->
            <div class="app-scroll sidebar-scroll flex-1 overflow-y-auto p-2" @wheel.stop>
                <div class="space-y-0.5">
                    <div v-for="row in outlineRows" :key="row.node.id" class="relative">
                        <!-- Ancestor guide lines (chevron column is 20px wide) -->
                        <span v-for="level in row.depth" :key="level"
                            class="pointer-events-none absolute bottom-0 top-0 w-px bg-white/[0.05]"
                            :style="{ left: `${20 + (level - 0.5) * DEPTH_STEP}px` }"></span>

                        <div class="group flex items-stretch rounded-lg transition-colors"
                            :class="editor.selectedNodeId === row.node.id ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'"
                            @contextmenu.prevent.stop="editor.openNodeMenu(row.node, $event)">
                            <span v-if="editor.selectedNodeId === row.node.id"
                                class="pointer-events-none absolute bottom-1 left-0 top-1 w-0.5 rounded-full bg-[#A8B9FF]" />
                            <!-- Collapse toggle (reserves space so rows stay aligned) -->
                            <button v-if="row.childCount" @click.stop="toggleOutline(row.node.id)"
                                :aria-label="row.collapsed ? 'Expand branch in outline' : 'Collapse branch in outline'"
                                class="flex w-5 shrink-0 items-center justify-center text-white/30 transition-colors hover:text-white/70">
                                <ChevronRight class="h-3 w-3 transition-transform duration-150"
                                    :class="row.collapsed ? '' : 'rotate-90'" :stroke-width="2" />
                            </button>
                            <span v-else class="w-5 shrink-0"></span>

                            <button @click.stop="editor.openDetails(row.node)"
                                class="flex min-w-0 flex-1 items-center gap-2 py-1.5 pr-2 text-left"
                                :style="{ paddingLeft: `${row.depth * DEPTH_STEP}px` }"
                                :title="row.node.title">
                                <TypeGlyph :type="row.node.type" :color="editor.nodeAccent(row.node)"
                                    class="h-2.5 w-2.5 shrink-0" />

                                <span
                                    class="min-w-0 flex-1 truncate text-[12px] font-medium transition-colors group-hover:text-white"
                                    :class="editor.selectedNodeId === row.node.id ? 'text-white' : 'text-white/70'">
                                    {{ row.node.title }}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>

                <p v-if="!editor.filteredNodes.length" class="px-3 py-10 text-center text-[11.5px] text-white/30">
                    No matching nodes.
                </p>
            </div>

        <!-- ==================== STATUS FOOTER ==================== -->
        <div class="shrink-0 border-t border-white/[0.06] px-2.5 py-2">
            <div class="flex items-center gap-2">
                <span class="h-1.5 w-1.5 shrink-0 rounded-full" :class="saveDotClass" :title="saveLabel" />
                <span class="min-w-0 flex-1 truncate text-[10.5px] text-white/35">
                    {{ saveLabel }}
                </span>
                <span class="font-mono text-[10px] text-white/25">
                    {{ editor.filteredNodes.length }}n
                </span>
            </div>
        </div>

        <!-- Sidebar right-click menu (empty areas) -->
        <UiMenu :open="sidebarMenu.open" :x="sidebarMenu.x" :y="sidebarMenu.y" width="w-[220px]" @close="closeSidebarMenu">
            <button
                class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white"
                @click="closeSidebarMenu(); focusSearch()"
            >
                <Search class="h-3.5 w-3.5 text-white/40" :stroke-width="2" />
                Find node
            </button>

            <button
                class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white"
                @click="closeSidebarMenu(); editor.addNodeAtCenter()"
            >
                <svg class="h-3.5 w-3.5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M12 5v14m-7-7h14" />
                </svg>
                Add node
            </button>

            <button
                class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white"
                @click="closeSidebarMenu(); editor.autoArrange()"
            >
                <svg class="h-3.5 w-3.5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                Arrange ({{ editor.layoutMode }})
            </button>

            <button
                class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white"
                @click="closeSidebarMenu(); editor.fitView()"
            >
                <svg class="h-3.5 w-3.5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
                Fit to view
            </button>

            <button
                class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11.5px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white"
                @click="closeSidebarMenu(); editor.toggleSidebar()"
            >
                <PanelLeftClose class="h-3.5 w-3.5 text-white/40" :stroke-width="1.8" />
                Hide outline
            </button>
        </UiMenu>
        </aside>
    </Transition>
</template>
