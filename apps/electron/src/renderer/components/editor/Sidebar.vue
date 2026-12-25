<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue'
import { ChevronRight, PanelLeftClose, PanelLeftOpen, Search } from '@lucide/vue'
import { useGraphEditorContext } from '~/composables/useEditor'

const editor = useGraphEditorContext()

// Outline-only collapse state: hiding a branch here never touches the canvas.
const outlineCollapsed = ref(new Set())
const searchInput = ref(null)
const sidebarMenu = reactive({ open: false, x: 0, y: 0 })

const DEPTH_STEP = 15
const MAX_DEPTH = 7

function toggleOutline(nodeId) {
    const next = new Set(outlineCollapsed.value)
    if (next.has(nodeId)) next.delete(nodeId)
    else next.add(nodeId)
    outlineCollapsed.value = next
}

function focusSearch() {
    editor.sidebarCollapsed = false
    nextTick(() => searchInput.value?.focus())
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
    const filteredIds = new Set(editor.filteredNodes.map((node) => node.id))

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

    for (const node of editor.filteredNodes) {
        const parent = editor.getMainTopic(node.id)
        if (!parent || !filteredIds.has(parent.node.id)) walk(node, 0)
    }

    // Cycle safety net: anything unreachable from a root still gets a row.
    for (const node of editor.filteredNodes) {
        if (!visited.has(node.id)) walk(node, 0)
    }

    return rows
})
</script>

<template>
    <aside
        class="relative z-20 hidden shrink-0 flex-col border-l border-[#25252c] bg-[#0c0c0d]/75 backdrop-blur-xl transition-[width] duration-200 ease-out lg:flex"
        :class="editor.sidebarCollapsed ? 'w-[52px]' : 'w-[256px]'"
        @contextmenu.prevent="openSidebarMenu">

        <!-- ==================== COLLAPSED RAIL ==================== -->
        <template v-if="editor.sidebarCollapsed">
            <!-- Top Rail Actions: Expand & Quick Search -->
            <div class="flex shrink-0 flex-col items-center gap-1.5 border-b border-white/[0.06] py-2.5">
                <button @click="editor.toggleSidebar" aria-label="Expand outline"
                    class="group relative flex h-8 w-8 items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-white/[0.07] hover:text-white">
                    <PanelLeftOpen class="h-4 w-4" :stroke-width="1.8" />
                    <span
                        class="pointer-events-none absolute left-full z-50 ml-2.5 whitespace-nowrap rounded-md border border-white/10 bg-[#1A1A1E] px-2 py-1 text-[11px] font-medium text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                        Expand outline <span class="ml-1 text-white/40">\</span>
                    </span>
                </button>

                <button @click="focusSearch" aria-label="Search nodes"
                    class="group relative flex h-8 w-8 items-center justify-center rounded-lg text-white/40 transition-colors hover:bg-white/[0.07] hover:text-white">
                    <Search class="h-3.5 w-3.5" :stroke-width="2" />
                    <span
                        class="pointer-events-none absolute left-full z-50 ml-2.5 whitespace-nowrap rounded-md border border-white/10 bg-[#1A1A1E] px-2 py-1 text-[11px] font-medium text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                        Find node
                    </span>
                </button>
            </div>

            <!-- Meaningful Node Monogram Rail -->
            <div class="app-scroll sidebar-scroll flex-1 space-y-1 overflow-y-auto overflow-x-visible px-1.5 py-2"
                @wheel.stop>
                <button v-for="node in editor.filteredNodes" :key="node.id" @click.stop="editor.openDetails(node)"
                    @contextmenu.prevent.stop="editor.openNodeMenu(node, $event)"
                    :aria-label="node.title"
                    class="group relative flex h-9 w-full items-center justify-center rounded-lg transition-colors"
                    :class="editor.selectedNodeId === node.id ? 'bg-white/[0.09]' : 'hover:bg-white/[0.05]'">

                    <!-- Tinted Monogram Pill (Distinguishes nodes instead of identical dots) -->
                    <span
                        class="flex h-6 w-6 items-center justify-center rounded-md border text-[10px] font-semibold uppercase tracking-tight transition-transform group-hover:scale-105"
                        :style="{
                            color: editor.nodeAccent(node),
                            borderColor: editor.selectedNodeId === node.id ? editor.nodeAccent(node) : 'rgba(255,255,255,0.08)',
                            backgroundColor: 'rgba(255,255,255,0.02)'
                        }">
                        {{ (node.title || '?').trim().slice(0, 2) }}
                    </span>

                    <!-- Root Topic Indicator Dot -->
                    <span v-if="!editor.getMainTopic(node.id)"
                        class="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-white/40" />

                    <!-- Rich Hover Flyout Card -->
                    <div
                        class="pointer-events-none absolute left-full top-1/2 z-50 ml-2.5 hidden w-48 -translate-y-1/2 rounded-lg border border-white/10 bg-[#18181C] px-2.5 py-2 text-left group-hover:block">
                        <div class="flex items-center gap-1.5">
                            <TypeGlyph :type="node.type" :color="editor.nodeAccent(node)" class="h-2 w-2" />
                            <p class="truncate text-[11.5px] font-medium text-white">{{ node.title }}</p>
                        </div>
                        <p class="mt-0.5 truncate text-[10px] text-white/45">
                            {{ editor.getMainTopic(node.id) ? `↳ ${editor.getMainTopic(node.id).node.title}` : 'Top-level topic' }}
                            · {{ editor.degree(node.id) }} links
                        </p>
                    </div>
                </button>

                <p v-if="!editor.filteredNodes.length" class="py-6 text-center text-[10px] text-white/25">—</p>
            </div>

            <!-- Bottom Node Count -->
            <div class="shrink-0 border-t border-white/[0.06] py-2 text-center font-mono text-[10px] text-white/30"
                title="Total nodes">
                {{ editor.filteredNodes.length }}
            </div>
        </template>

        <!-- ==================== EXPANDED OUTLINE ==================== -->
        <template v-else>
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
                    <input ref="searchInput" v-model="editor.searchQuery" type="search"
                        placeholder="Filter nodes…"
                        class="w-full rounded-lg border border-white/[0.07] bg-white/[0.02] py-1.5 pl-8 pr-2.5 text-[12px] text-white/85 outline-none transition-colors placeholder:text-white/25 focus:border-[#A8B9FF]/50 focus:bg-white/[0.04]" />
                </div>
            </div>

            <!-- Hierarchical Node Outline -->
            <div class="app-scroll sidebar-scroll flex-1 overflow-y-auto p-2" @wheel.stop>
                <div class="flex items-center justify-between px-2 pb-1.5 pt-0.5">
                    <span
                        class="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35">Outline</span>
                    <span class="rounded bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-white/40">
                        {{ editor.filteredNodes.length }}
                    </span>
                </div>

                <div class="space-y-0.5">
                    <div v-for="row in outlineRows" :key="row.node.id" class="relative">
                        <!-- Ancestor guide lines (chevron column is 20px wide) -->
                        <span v-for="level in row.depth" :key="level"
                            class="pointer-events-none absolute bottom-0 top-0 w-px bg-white/[0.05]"
                            :style="{ left: `${20 + (level - 0.5) * DEPTH_STEP}px` }"></span>

                        <div class="group flex items-stretch rounded-lg transition-colors"
                            :class="editor.selectedNodeId === row.node.id ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'"
                            @contextmenu.prevent.stop="editor.openNodeMenu(row.node, $event)">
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
                                :style="{ paddingLeft: `${row.depth * DEPTH_STEP}px` }">
                                <TypeGlyph :type="row.node.type" :color="editor.nodeAccent(row.node)"
                                    class="h-2.5 w-2.5 shrink-0" />

                                <span class="min-w-0 flex-1">
                                    <span
                                        class="block truncate text-[12px] font-medium transition-colors group-hover:text-white"
                                        :class="editor.selectedNodeId === row.node.id ? 'text-white' : 'text-white/70'">
                                        {{ row.node.title }}
                                    </span>
                                    <span v-if="row.depth === 0" class="block truncate text-[10px] text-white/35">
                                        <template v-if="editor.getMainTopic(row.node.id)">
                                            {{ editor.getMainTopic(row.node.id).node.title }}
                                        </template>
                                        <template v-else>Root topic</template>
                                    </span>
                                    <span v-else-if="row.childCount"
                                        class="block text-[10px] text-white/30">
                                        {{ row.childCount }} {{ row.childCount === 1 ? 'subtopic' : 'subtopics' }}
                                    </span>
                                </span>

                                <span v-if="editor.degree(row.node.id) > 0"
                                    class="shrink-0 font-mono text-[10px] text-white/25 group-hover:text-white/45"
                                    title="Connections">
                                    {{ editor.degree(row.node.id) }}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>

                <p v-if="!editor.filteredNodes.length" class="px-3 py-10 text-center text-[11.5px] text-white/30">
                    No matching nodes.
                </p>
            </div>
        </template>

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
                <component :is="editor.sidebarCollapsed ? PanelLeftOpen : PanelLeftClose" class="h-3.5 w-3.5 text-white/40" :stroke-width="1.8" />
                {{ editor.sidebarCollapsed ? 'Expand outline' : 'Collapse outline' }}
            </button>
        </UiMenu>
    </aside>
</template>
