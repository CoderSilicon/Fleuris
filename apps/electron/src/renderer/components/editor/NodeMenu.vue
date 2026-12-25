<script setup lang="ts">
import { Focus, Maximize2, Scissors } from '@lucide/vue'
import { NODE_TYPES } from '~/utils/graph'
import { useGraphEditorContext } from '~/composables/useEditor'
import { menuIconClass, menuItemClass, menuItemIdleClass } from '~/utils/editorUi'

const editor = useGraphEditorContext()
const nodeTypes = NODE_TYPES
</script>

<template>
    <!-- Node right-click menu -->
    <UiMenu :open="editor.contextMenu.open && !!editor.contextNode" :x="editor.contextMenu.x"
        :y="editor.contextMenu.y" width="w-[260px]" @close="editor.closeMenus">
        <!-- Node Identity Header -->
        <div class="flex items-center gap-2.5 px-2.5 py-2.5">
            <TypeGlyph :type="editor.contextNode.type" :color="editor.nodeAccent(editor.contextNode)"
                class="h-2.5 w-2.5" />

            <div class="min-w-0 flex-1">
                <p class="truncate text-[12px] font-medium text-white/90">
                    {{ editor.contextNode.title }}
                </p>
                <p class="text-[10px] text-white/40">
                    {{ editor.contextNode.type }}
                    <span class="mx-1 h-0.5 w-0.5 shrink-0 rounded-full bg-white/25"></span>
                    {{ editor.contextConnections.length }} {{ editor.contextConnections.length === 1 ? 'link' :
                        'links' }}
                </p>
            </div>

            <span class="rounded bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-white/30">ESC</span>
        </div>

        <div class="my-1 h-px bg-white/[0.06]"></div>

        <!-- Primary Actions -->
        <div class="space-y-0.5">
            <button :class="[menuItemClass, menuItemIdleClass]" @click="editor.openDetails(editor.contextNode)">
                <svg :class="menuIconClass" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                Open details
            </button>

            <button :class="[menuItemClass, menuItemIdleClass]" @click="editor.openExpandedNode(editor.contextNode)">
                <Maximize2 :class="menuIconClass" :stroke-width="1.75" />
                Expand full-screen
            </button>

            <button :class="[menuItemClass, menuItemIdleClass]"
                @click="editor.focusBranch(editor.contextNode.id)">
                <Focus :class="menuIconClass" :stroke-width="1.75" />
                Focus on this branch
            </button>

            <button v-if="editor.topicChildCount(editor.contextNode.id)" :class="[menuItemClass, menuItemIdleClass]"
                @click="editor.toggleCollapse(editor.contextNode.id)">
                <svg :class="menuIconClass" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                        d="M12 5v14M5 12h14" />
                </svg>
                {{ editor.isCollapsed(editor.contextNode.id) ? 'Expand branch' : 'Collapse branch' }}
            </button>

            <button :class="[menuItemClass, menuItemIdleClass]" @click="editor.startConnect(editor.contextNode.id)">
                <svg :class="menuIconClass" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                        d="M10 13a5 5 0 007.07 0l3-3a5 5 0 00-7.07-7.07l-1.72 1.72 M14 11a5 5 0 00-7.07 0l-3 3A5 5 0 0011 21.07l1.72-1.72" />
                </svg>
                Connect to another node
            </button>

            <button :class="[menuItemClass, menuItemIdleClass]" @click="editor.duplicateNode(editor.contextNode)">
                <svg :class="menuIconClass" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <rect x="8" y="8" width="13" height="13" rx="2" stroke-width="1.75" />
                    <path stroke-linecap="round" stroke-width="1.75"
                        d="M16 8V5a2 2 0 00-2-2H5a2 2 0 00-2 2v9a2 2 0 002 2h3" />
                </svg>
                Duplicate
            </button>

            <button :class="[menuItemClass, menuItemIdleClass]"
                @click="editor.copyNodeLink(editor.contextNode); editor.closeMenus()">
                <svg :class="menuIconClass" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                        d="M10 13a5 5 0 0 0 7.07 0l3.54-3.54a5 5 0 0 0-7.07-7.07l-2.03 2.03" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                        d="M14 11a5 5 0 0 0-7.07 0l-3.54 3.54a5 5 0 1 0 7.07 7.07l2.03-2.03" />
                </svg>
                Copy node link
            </button>

            <button :class="[menuItemClass, menuItemIdleClass]" @click="editor.openDisintegrate(editor.contextNode)">
                <Scissors :class="menuIconClass" :stroke-width="1.75" />
                Disintegrate into new graph
            </button>
        </div>

        <div class="my-1.5 h-px bg-white/[0.06]"></div>

        <!-- Node Type Selector -->
        <div class="px-2 py-1.5">
            <p class="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/40">
                Node Type
            </p>

            <div class="grid grid-cols-2 gap-1.5">
                <button v-for="type in nodeTypes" :key="type" @click="editor.setNodeType(editor.contextNode, type)"
                    class="flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[10px] font-medium transition-colors"
                    :class="editor.contextNode.type === type
                        ? 'border-white/25 bg-white/[0.08] text-white'
                        : 'border-white/[0.06] bg-[#0B0C10] text-white/40 hover:border-white/[0.12] hover:text-white/70'">
                    <TypeGlyph :type="type" class="h-2.5 w-2.5" />
                    {{ type }}
                </button>
            </div>
        </div>

        <!-- Relationships & Connections -->
        <template v-if="editor.getMainTopic(editor.contextNode.id) || editor.contextConnections.length">
            <div class="my-1.5 h-px bg-white/[0.06]"></div>

            <template v-if="editor.getMainTopic(editor.contextNode.id)">
                <button :class="[menuItemClass, menuItemIdleClass]"
                    @click="editor.detachMainTopic(editor.contextNode.id)">
                    <svg :class="menuIconClass" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                            d="M5 12h14m-6-6l6 6-6 6" />
                    </svg>
                    Detach from main topic
                </button>
            </template>

            <template v-if="editor.contextConnections.length">
                <div class="px-2.5 pt-2 pb-1">
                    <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/40">
                        Connections
                        <span class="ml-1 text-white/25">{{ editor.contextConnections.length }}</span>
                    </p>
                </div>

                <div class="app-scroll max-h-44 space-y-1 overflow-y-auto px-1.5">
                    <div v-for="item in editor.contextConnections" :key="item.edgeId"
                        class="group flex items-center gap-2 rounded-md px-1.5 py-1.5 text-[11px] text-white/55 transition-colors hover:bg-white/[0.05]">
                        <span class="h-1.5 w-1.5 shrink-0 rounded-full"
                            :style="{ backgroundColor: item.kind === 'topic' ? editor.nodeAccent(item.node) : (editor.edgeLabelStyle[item.label]?.color || '#4A5468') }"></span>
                        <span class="min-w-0 flex-1 truncate">{{ item.node.title }}</span>
                        <select v-if="item.kind === 'related'" :value="item.label || ''"
                            @change="editor.setConnectionLabel(item.edgeId, ($event.target as HTMLSelectElement).value)"
                            title="Semantic relation"
                            class="max-w-[96px] rounded border border-white/[0.08] bg-[#0B0C10] px-1 py-0.5 text-[10px] text-white/70 outline-none focus:border-[#A8B9FF]/50">
                            <option value="">Related</option>
                            <option v-for="label in editor.edgeLabels" :key="label" :value="label">{{ label }}</option>
                        </select>
                        <button @click="editor.removeConnection(item.edgeId)" title="Remove connection"
                            class="shrink-0 rounded px-1 text-[9px] text-white/25 transition-colors hover:text-red-400">
                            ✕
                        </button>
                    </div>
                </div>
            </template>
        </template>

        <div class="my-1.5 h-px bg-white/[0.06]"></div>

        <!-- Destructive Action -->
        <button :class="[menuItemClass, '!text-red-400/80 hover:!bg-red-500/[0.1] hover:!text-red-400']"
            @click="editor.deleteFromContext">
            <svg class="h-3.5 w-3.5 shrink-0 text-red-400/60 transition-colors group-hover:text-red-400"
                fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                    d="M4 7h16 M10 11v6m4-6v6 M5 7l1 13h12l1-13 M9 7V4h6v3" />
            </svg>
            Delete node
        </button>
    </UiMenu>
</template>
