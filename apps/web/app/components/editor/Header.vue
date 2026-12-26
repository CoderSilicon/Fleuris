<script setup>
import { Check, ChevronDown, PanelLeft, Redo2, Undo2, X } from '@lucide/vue'
import { useGraphEditorContext } from '~/composables/useEditor'
import { menuItemClass, menuItemIdleClass } from '~/utils/editorUi'

const editor = useGraphEditorContext()

const shortcutRows = [
    { label: 'New node', keys: 'N' },
    { label: 'Connect selected / two selected', keys: 'C' },
    { label: 'Edit selected node', keys: 'Enter' },
    { label: 'Expand node full-screen', keys: 'E' },
    { label: 'Collapse / expand branch', keys: '[' },
    { label: 'Focus on this branch', keys: 'I' },
    { label: 'Show full mind map', keys: 'U' },
    { label: 'Choose layout', keys: 'L' },
    { label: 'Delete selected nodes', keys: 'Del' },
    { label: 'Duplicate selected', keys: 'Cmd / Ctrl + D' },
    { label: 'Undo / Redo', keys: 'Cmd / Ctrl + Z / ⇧Z' },
    { label: 'Fit to view', keys: 'F' },
    { label: 'Auto arrange', keys: 'A' },
    { label: 'Toggle sidebar', keys: '\\' },
    { label: 'Save now', keys: 'Cmd / Ctrl + S' },
]
</script>

<template>
    <header
        class="relative z-30 h-14 shrink-0 border-b border-[#0c0c0d] bg-[#111113]/75 backdrop-blur-xl">
        <div class="flex h-full items-center justify-between px-3 md:px-4">

            <!-- Left: Brand, Back & Graph Title -->
            <div class="flex min-w-0 items-center gap-2">

                <NuxtLink to="/dashboard" aria-label="Back to dashboard"
                    class="group relative flex h-8 w-8 items-center justify-center rounded-lg text-white/45 transition-colors hover:bg-white/[0.06] hover:text-white">
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"
                            d="M15 19l-7-7 7-7" />
                    </svg>
                    <span
                        class="pointer-events-none absolute top-full mt-1.5 whitespace-nowrap rounded-md border border-white/10 bg-[#1A1A1E] px-2 py-1 text-[11px] font-medium text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                        All graphs
                    </span>
                </NuxtLink>

                <!-- Title + Minimal Sync Dot -->
                <div class="flex items-center gap-2 pl-1">
                    <span class="max-w-[140px] truncate text-[12px] font-medium text-white/50 sm:max-w-[220px]">
                        {{ editor.graphTitle }}
                    </span>

                    <!-- Subtle Sync/Save Status Dot -->
                    <span v-if="editor.saveState === 'saving' || (editor.isCloud && editor.cloudStatus === 'syncing')"
                        class="h-1.5 w-1.5 animate-pulse rounded-full bg-[#A8B9FF]" title="Syncing..."></span>
                    <span v-else-if="editor.isCloud && editor.cloudStatus === 'synced'"
                        class="h-1.5 w-1.5 rounded-full bg-white/20" title="Saved & Synced"></span>
                </div>
            </div>

            <!-- Right: Icon Toolbar & Selection Context -->
            <div class="flex items-center gap-1.5">

                <!-- Primary Canvas Tools -->
                <div class="flex items-center gap-0.5 p-0.5">

                    <!-- Sidebar toggle -->
                    <button @click="editor.toggleSidebar" :aria-label="editor.sidebarCollapsed ? 'Show outline' : 'Hide outline'"
                        :title="editor.sidebarCollapsed ? 'Show outline \\' : 'Hide outline \\'"
                        class="group relative flex h-8 w-8 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.07] hover:text-white">
                        <PanelLeft class="h-4 w-4" :stroke-width="1.8" />
                    </button>

                    <div class="mx-0.5 h-4 w-px bg-white/[0.06]"></div>

                    <!-- Add Node -->
                    <button @click="editor.addNodeAtCenter" aria-label="Add node"
                        class="group relative flex h-8 w-8 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.07] hover:text-white">
                        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"
                                d="M12 5v14m-7-7h14" />
                        </svg>
                        <span
                            class="pointer-events-none absolute top-full mt-2 whitespace-nowrap rounded-md border border-white/10 bg-[#1A1A1E] px-2 py-1 text-[11px] font-medium text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                            Add node <span class="ml-1 text-white/40">N</span>
                        </span>
                    </button>

                    <!-- Connect -->
                    <button @click="editor.toggleConnect" aria-label="Connect nodes" :class="[
                        'group relative flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
                        editor.connecting.active ? 'bg-[#A8B9FF]/20 text-[#A8B9FF]' : 'text-white/60 hover:bg-white/[0.07] hover:text-white'
                    ]">
                        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"
                                d="M13.828 10.172a4 4 0 00-5.656 0l-2.343 2.343a4 4 0 105.657 5.657l1.414-1.415m-1.415-8.485l1.415-1.414a4 4 0 115.657 5.657l-2.343 2.343a4 4 0 01-5.657 0" />
                        </svg>
                        <span
                            class="pointer-events-none absolute top-full mt-2 whitespace-nowrap rounded-md border border-white/10 bg-[#1A1A1E] px-2 py-1 text-[11px] font-medium text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                            {{ editor.connecting.active ? 'Cancel connect' : 'Connect' }} <span
                                class="ml-1 text-white/40">C</span>
                        </span>
                    </button>

                    <div class="mx-0.5 h-4 w-px bg-white/[0.06]"></div>

                    <!-- Layout chooser -->
                    <button @click="editor.layoutMenuOpen = !editor.layoutMenuOpen; editor.shortcutsOpen = false" :class="[
                        'group relative flex h-8 items-center gap-1 rounded-lg px-2 transition-colors',
                        editor.layoutMenuOpen ? 'bg-[#A8B9FF]/20 text-[#A8B9FF]' : 'text-white/60 hover:bg-white/[0.07] hover:text-white'
                    ]">
                        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"
                                d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                        <ChevronDown class="h-3 w-3 opacity-60" :stroke-width="2" />
                        <span
                            class="pointer-events-none absolute top-full mt-2 whitespace-nowrap rounded-md border border-white/10 bg-[#1A1A1E] px-2 py-1 text-[11px] font-medium text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                            Mind-map layout <span class="ml-1 text-white/40">L</span>
                        </span>
                    </button>

                    <!-- Undo / Redo -->
                    <div class="mx-0.5 h-4 w-px bg-white/[0.06]"></div>

                    <button @click="editor.undo" :disabled="!editor.canUndo" aria-label="Undo"
                        class="group relative flex h-8 w-8 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.07] hover:text-white disabled:cursor-not-allowed disabled:opacity-25">
                        <Undo2 class="h-4 w-4" :stroke-width="1.8" />
                        <span
                            class="pointer-events-none absolute top-full mt-2 whitespace-nowrap rounded-md border border-white/10 bg-[#1A1A1E] px-2 py-1 text-[11px] font-medium text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                            Undo <span class="ml-1 text-white/40">⌘Z</span>
                        </span>
                    </button>

                    <button @click="editor.redo" :disabled="!editor.canRedo" aria-label="Redo"
                        class="group relative flex h-8 w-8 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.07] hover:text-white disabled:cursor-not-allowed disabled:opacity-25">
                        <Redo2 class="h-4 w-4" :stroke-width="1.8" />
                        <span
                            class="pointer-events-none absolute top-full mt-2 whitespace-nowrap rounded-md border border-white/10 bg-[#1A1A1E] px-2 py-1 text-[11px] font-medium text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                            Redo <span class="ml-1 text-white/40">⇧⌘Z</span>
                        </span>
                    </button>

                    <!-- Fit View -->
                    <button @click="editor.fitView" aria-label="Fit to view"
                        class="group relative flex h-8 w-8 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.07] hover:text-white">
                        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"
                                d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                        </svg>
                        <span
                            class="pointer-events-none absolute top-full mt-2 whitespace-nowrap rounded-md border border-white/10 bg-[#1A1A1E] px-2 py-1 text-[11px] font-medium text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                            Fit to view
                        </span>
                    </button>

                    <div class="mx-0.5 h-4 w-px bg-white/[0.06]"></div>

                    <!-- Export -->
                    <button @click="editor.exportFlowchart" aria-label="Export graph file"
                        class="group relative flex h-8 w-8 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.07] hover:text-white">
                        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"
                                d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                        </svg>
                        <span
                            class="pointer-events-none absolute top-full mt-2 whitespace-nowrap rounded-md border border-white/10 bg-[#1A1A1E] px-2 py-1 text-[11px] font-medium text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                            Export .fl
                        </span>
                    </button>

                    <!-- Shortcuts -->
                    <button @click="editor.shortcutsOpen = !editor.shortcutsOpen" aria-label="Keyboard shortcuts" :class="[
                        'group relative flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
                        editor.shortcutsOpen ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/[0.07] hover:text-white'
                    ]">
                        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                                d="M5 8h14M5 12h14M5 16h14M8 5v14m8-14v14M5 5h14a1 1 0 011 1v12a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z" />
                        </svg>
                        <span
                            class="pointer-events-none absolute right-0 top-full mt-2 whitespace-nowrap rounded-md border border-white/10 bg-[#1A1A1E] px-2 py-1 text-[11px] font-medium text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                            Shortcuts
                        </span>
                    </button>
                </div>

                <!-- Contextual Selected Node Pill -->
                <transition enter-active-class="transition duration-[190ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                    enter-from-class="scale-95 opacity-0" leave-active-class="transition duration-[130ms] ease-in"
                    leave-to-class="scale-95 opacity-0">
                    <div v-if="editor.selectedNode"
                        class="flex h-9 items-center gap-3 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3">
                        <span
                            class="hidden shrink-0 rounded-md border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] sm:inline-block"
                            :style="{
                                color: editor.nodeAccent(editor.selectedNode),
                                borderColor: `${editor.nodeAccent(editor.selectedNode)}55`,
                                backgroundColor: `${editor.nodeAccent(editor.selectedNode)}14`
                            }">
                            {{ editor.selectedNode.type }}
                        </span>
                        <span
                            class="max-w-[110px] truncate text-[11.5px] font-medium text-white/90 sm:max-w-[160px]">
                            {{ editor.selectedNode.title }}
                        </span>
                    </div>
                </transition>

            </div>
        </div>
    </header>

    <!-- Inside Header: Keyboard Shortcuts -->
    <transition enter-active-class="transition duration-[190ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        enter-from-class="-translate-y-1 opacity-0" leave-active-class="transition duration-[130ms] ease-in"
        leave-to-class="-translate-y-1 opacity-0">
        <div v-if="editor.shortcutsOpen"
            class="absolute right-4 top-[68px] z-40 w-[292px] rounded-xl border border-white/[0.09] bg-[#12141A]/95 p-4 backdrop-blur-md"
            @pointerdown.stop>
            <div class="flex items-center justify-between">
                <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/35">
                    Keyboard shortcuts
                </p>
                <button @click="editor.shortcutsOpen = false" title="Close"
                    class="rounded-md p-1 text-white/30 transition-colors hover:bg-white/[0.05] hover:text-white">
                    <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                            d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            <div class="mt-3 space-y-2.5">
                <div v-for="shortcut in shortcutRows" :key="shortcut.keys"
                    class="flex items-center justify-between gap-4 text-[11.5px] text-white/50">
                    <span>{{ shortcut.label }}</span>
                    <kbd
                        class="shrink-0 rounded border border-white/[0.09] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-white/65">
                        {{ shortcut.keys }}
                    </kbd>
                </div>
            </div>

            <p class="mt-3 border-t border-white/[0.06] pt-3 text-[10.5px] leading-relaxed text-white/30">
                Shift-click two nodes, then press C to connect them.
            </p>
        </div>
    </transition>

    <!-- Inside Header: Layout chooser popover -->
    <transition enter-active-class="transition duration-[190ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        enter-from-class="-translate-y-1 opacity-0" leave-active-class="transition duration-[130ms] ease-in"
        leave-to-class="-translate-y-1 opacity-0">
        <div v-if="editor.layoutMenuOpen"
            class="absolute right-4 top-[68px] z-40 w-[248px] rounded-xl border border-white/[0.09] bg-[#12141A]/95 p-3 backdrop-blur-md"
            @pointerdown.stop>
            <div class="flex items-center justify-between px-1">
                <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/35">
                    Node layouts
                </p>
                <button @click="editor.layoutMenuOpen = false" title="Close"
                    class="rounded-md p-1 text-white/30 transition-colors hover:bg-white/[0.05] hover:text-white">
                    <X class="h-3.5 w-3.5" :stroke-width="1.8" />
                </button>
            </div>
            <div class="mt-2.5 space-y-1">
                <button v-for="option in [
                    { id: 'radial', label: 'Radial', hint: 'Branches radiate from the center' },
                    { id: 'balanced', label: 'Balanced left-right', hint: 'Classic two-sided mind map' },
                    { id: 'layered', label: 'Layered tree', hint: 'Top-down topic hierarchy' },
                ]" :key="option.id" @click="editor.setLayoutMode(option.id)"
                    :class="[menuItemClass, editor.layoutMode === option.id ? 'bg-[#A8B9FF]/12 text-white' : menuItemIdleClass]">
                    <span class="min-w-0 flex-1">
                        <span class="block text-[11.5px] font-medium">{{ option.label }}</span>
                        <span class="mt-0.5 block text-[10px] text-white/35">{{ option.hint }}</span>
                    </span>
                    <Check v-if="editor.layoutMode === option.id" class="h-3.5 w-3.5 shrink-0 text-[#A8B9FF]"
                        :stroke-width="2" />
                </button>
            </div>
            <label
                class="mt-2 flex cursor-pointer items-center gap-2 border-t border-white/[0.06] px-1 pt-2.5 text-[11px] text-white/55">
                <input v-model="editor.showEdgeLabels" type="checkbox"
                    class="h-3.5 w-3.5 accent-[#A8B9FF]" />
                Show relation labels on canvas
            </label>
        </div>
    </transition>
</template>
