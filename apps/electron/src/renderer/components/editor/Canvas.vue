<script setup lang="ts">
import { Focus } from '@lucide/vue'
import { useGraphEditorContext } from '~/composables/useEditor'
import { controlClass } from '~/utils/editorUi'

const editor = useGraphEditorContext()
</script>

<template>
    <main :ref="(el) => (editor.canvasRef = el)"
        class="relative min-w-0 flex-1 touch-none overflow-hidden"
        :class="editor.isPanning ? 'cursor-grabbing' : 'cursor-grab'" @pointerdown="editor.onCanvasPointerDown"
        @pointermove="editor.onCanvasPointerMove" @wheel.prevent="editor.handleWheel"
        @contextmenu.prevent="editor.openCanvasMenu">
        <div class="pointer-events-none absolute inset-0"></div>

        <svg class="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            <g :transform="`translate(${editor.transform.x} ${editor.transform.y}) scale(${editor.transform.zoom})`">
                <!-- Semantic connections: one quiet stroke for every edge -->
                <g fill="none">
                    <path v-for="item in editor.renderedConnections" :key="item.id" :d="item.path"
                        :stroke="item.color" :stroke-width="item.width" :stroke-opacity="item.opacity"
                        stroke-linecap="round" stroke-linejoin="round"
                        class="transition-all duration-150" />
                </g>

                <!-- Edge hit areas: wide invisible strokes make connectors
                     hoverable, clickable and reachable via right-click. -->
                <g fill="none">
                    <path v-for="item in editor.renderedConnections" :key="`hit-${item.id}`" :d="item.path"
                        stroke="#ffffff" stroke-opacity="0" stroke-width="16" stroke-linecap="round"
                        pointer-events="stroke" class="cursor-pointer"
                        @pointerdown.stop @click.stop="editor.selectEdge(item.id)"
                        @pointerenter="editor.hoveredEdgeId = item.id"
                        @pointerleave="editor.hoveredEdgeId === item.id && (editor.hoveredEdgeId = null)"
                        @contextmenu.prevent.stop="editor.openEdgeMenu(item.id, $event)" />
                </g>

                <!-- Semantic relation labels -->
                <g v-for="item in editor.renderedConnections" :key="`label-${item.id}`">
                    <g v-if="item.labelPos" :transform="`translate(${item.labelPos.x} ${item.labelPos.y})`">
                        <rect :x="-item.labelWidth / 2" y="-9" :width="item.labelWidth" height="18" rx="9"
                            fill="#111319" :stroke="item.color" stroke-opacity="0.45" stroke-width="0.9" />
                        <text x="0" y="0" text-anchor="middle" dominant-baseline="central" font-size="9.5"
                            font-weight="600" :fill="item.color" style="letter-spacing: 0.02em"
                            class="pointer-events-none">
                            {{ item.label }}
                        </text>
                    </g>
                </g>

                <!-- Live connector preview while choosing a target -->
                <g v-if="editor.connectPreview">
                    <path :d="editor.connectPreview.path" fill="none" stroke="#A8B9FF" stroke-width="1.4"
                        stroke-dasharray="3 5" stroke-opacity="0.85" stroke-linecap="round" />
                    <circle :cx="editor.connectPreview.x" :cy="editor.connectPreview.y" r="4" fill="#141A2B"
                        stroke="#A8B9FF" stroke-width="1.6" />
                </g>

                <!-- Nodes: silhouette + glyph + color encode type -->
                <g v-for="node in editor.visibleNodes" :key="node.id" data-node
                    class="group pointer-events-auto cursor-pointer"
                    :transform="`translate(${node.x} ${node.y})`" @pointerdown="editor.startNodeDrag(node, $event)"
                    @dblclick.stop="editor.onNodeDoubleClick(node)"
                    @contextmenu.prevent.stop="editor.openNodeMenu(node, $event)">
                    <title>{{ node.title }} · {{ node.type }} · {{ editor.degree(node.id) }} {{
                        editor.degree(node.id) === 1 ? 'link' :
                            'links' }}</title>


                    <!-- Node card: the silhouette itself encodes the type. -->
                    <path :d="editor.nodeBoxPath(node)" fill="#000000" fill-opacity="0.90" />
                    <path :d="editor.nodeBoxPath(node)" :fill="editor.nodeAccent(node)"
                        :fill-opacity="editor.isNodeSelected(node) ? 0.14 : (editor.isTopLevelTopic(node) ? 0.09 : 0.05)"
                        :stroke="editor.nodeAccent(node)" :stroke-width="editor.isNodeSelected(node) ? 1.6 : 1"
                        :stroke-opacity="editor.isNodeSelected(node) ? 0.30 : 0.9"
                        class="transition-all duration-150 group-hover:[stroke-opacity:0.90] group-hover:[fill-opacity:0.11]" />

                    <!-- Accent underline: always for top-level topics, or when selected -->
                    <rect v-if="editor.isTopLevelTopic(node) || editor.isNodeSelected(node)"
                        :x="editor.nodeLabelGeom(node).lineX" :y="editor.nodeLabelGeom(node).lineY"
                        :width="editor.nodeLabelGeom(node).lineW" height="2" rx="1"
                        :fill="editor.nodeAccent(node)" />

                    <!-- Title, vertically centered -->
                    <text :x="editor.nodeLabelGeom(node).textX" y="0" dominant-baseline="central"
                        :fill="editor.isNodeSelected(node) ? '#FFFFFF' : '#F3F4F8'"
                        :font-size="editor.isTopLevelTopic(node) ? 15 : 14"
                        :font-weight="editor.isTopLevelTopic(node) ? 700 : 600"
                        style="letter-spacing: -0.01em" class="pointer-events-none">
                        {{ editor.truncate(node.title, 22) }}
                    </text>

                    <!-- Expand button: always visible, ergonomic top-right corner -->
                    <g :transform="`translate(${editor.expandButtonPos(node).x} ${editor.expandButtonPos(node).y})`"
                        class="cursor-pointer opacity-80 transition-opacity hover:opacity-100"
                        @pointerdown.stop @click.stop="editor.openExpandedNode(node)">
                        <circle r="9" fill="#181B24" :stroke="editor.nodeAccent(node)" stroke-opacity="0.5"
                            stroke-width="0.9" />
                        <path d="
                            M-3 -1 V-3 H-1
                            M1 -3 H3 V-1
                            M3 1 V3 H1
                            M-1 3 H-3 V1
                        " fill="none" :stroke="editor.nodeAccent(node)" stroke-width="1.2"
                            stroke-linecap="round" stroke-linejoin="round" />
                        <title>Expand (E)</title>
                    </g>

                    <!-- Collapse / expand subtree button (bottom-right) -->
                    <g v-if="editor.topicChildCount(node.id)"
                        :transform="`translate(${editor.nodeLabelGeom(node).box.x + editor.nodeLabelGeom(node).box.width - 2} ${editor.nodeLabelGeom(node).box.y + editor.nodeLabelGeom(node).box.height - 2})`"
                        class="cursor-pointer opacity-80 transition-opacity hover:opacity-100"
                        @pointerdown.stop @click.stop="editor.toggleCollapse(node.id)">
                        <circle r="9" fill="#181B24" :stroke="editor.nodeAccent(node)" stroke-opacity="0.5"
                            stroke-width="0.9" />
                        <path v-if="editor.isCollapsed(node.id)" d="M-2.5 0 H2.5 M0 -2.5 V2.5" fill="none"
                            :stroke="editor.nodeAccent(node)" stroke-width="1.3" stroke-linecap="round" />
                        <path v-else d="M-2.5 0 H2.5" fill="none" :stroke="editor.nodeAccent(node)"
                            stroke-width="1.3" stroke-linecap="round" />
                        <title>{{ editor.isCollapsed(node.id) ? 'Expand branch' : 'Collapse branch' }}</title>
                    </g>

                    <!-- Amber outline while this node is the connect source -->
                    <path v-if="editor.connecting.sourceId === node.id" :d="editor.nodeBoxPath(node)" fill="none"
                        stroke="#F5A623" stroke-width="1.4" />
                </g>
            </g>
        </svg>

        <!-- Empty graph -->
        <div v-if="!editor.nodes.length"
            class="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6">
            <div
                class="pointer-events-auto max-w-sm rounded-2xl border border-dashed border-white/[0.12] bg-[#141821]/80 px-8 py-8 text-center backdrop-blur-xl">
                <span
                    class="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#A8B9FF]/30 bg-[#A8B9FF]/10 text-[#A8B9FF]">
                    <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"
                            d="M12 5v14m-7-7h14" />
                    </svg>
                </span>
                <h2 class="mt-4 text-[15px] font-semibold text-white/85">This graph is empty</h2>
                <p class="mt-1.5 text-[11.5px] leading-relaxed text-white/35">
                    Add your first node or press <span class="text-white/55">N</span>. Then drag it
                    around the canvas and press <span class="text-white/55">C</span> to connect it.
                </p>
                <button @click="editor.addNodeAtCenter"
                    class="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#A8B9FF] px-3.5 py-2 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#C4D0FF]">
                    <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                            d="M12 5v14m-7-7h14" />
                    </svg>
                    Add first node
                </button>
            </div>
        </div>

        <!-- Branch focus banner -->
        <transition enter-active-class="transition duration-[190ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            enter-from-class="-translate-y-2 opacity-0" leave-active-class="transition duration-[130ms] ease-in"
            leave-to-class="-translate-y-2 opacity-0">
            <div v-if="editor.focusedBranchNode"
                class="absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-[#A8B9FF]/35 bg-[#141A2B]/95 px-4 py-2.5 backdrop-blur-xl"
                @pointerdown.stop>
                <Focus class="h-3.5 w-3.5 text-[#A8B9FF]" :stroke-width="1.8" />
                <p class="text-[11px] text-white/65">
                    Focused on <span class="font-semibold text-white">{{ editor.focusedBranchNode.title }}</span>
                    <span class="ml-1 text-white/35">· {{ editor.visibleNodes.length }} of {{ editor.nodes.length }}
                        nodes</span>
                </p>
                <button @click="editor.clearBranchFocus"
                    class="rounded-lg border border-white/10 px-2 py-1 text-[10px] font-medium text-white/55 transition-colors hover:bg-white/5 hover:text-white">
                    Show full map <span class="ml-1 text-white/30">U</span>
                </button>
            </div>
        </transition>

        <!-- Connect mode hint -->
        <transition enter-active-class="transition duration-[190ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            enter-from-class="-translate-y-2 opacity-0" leave-active-class="transition duration-[130ms] ease-in"
            leave-to-class="-translate-y-2 opacity-0">
            <div v-if="editor.connecting.active"
                class="absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-[#A8B9FF]/40 bg-[#141A2B]/95 px-4 py-2.5 backdrop-blur-xl"
                @pointerdown.stop>
                <span class="relative flex h-2 w-2">
                    <span
                        class="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#A8B9FF] opacity-60"></span>
                    <span class="relative inline-flex h-2 w-2 rounded-full bg-[#A8B9FF]"></span>
                </span>
                <p class="text-[11px] text-white/65">
                    <template v-if="!editor.connectSourceNode">
                        Click the <span class="font-semibold text-white">first node</span> to connect, or
                        <span class="font-semibold text-white">shift-click two nodes</span> and press
                        <kbd class="rounded border border-white/10 px-1 font-mono text-[10px]">C</kbd>.
                    </template>
                    <template v-else>
                        From <span class="font-semibold text-[#A8B9FF]">{{ editor.truncate(editor.connectSourceNode.title,
                            20)
                        }}</span> — now click the second node.
                    </template>
                </p>
                <button @click="editor.cancelConnect"
                    class="ml-1 rounded-lg border border-white/10 px-2 py-1 text-[10px] font-medium text-white/45 transition-colors hover:bg-white/5 hover:text-white">
                    Cancel
                </button>
            </div>
        </transition>

        <!-- Zoom controls -->
        <div class="absolute bottom-5 left-5 z-20 flex items-center gap-1 rounded-lg border border-white/[0.06] bg-[#111319]/80 p-1 backdrop-blur-md"
            @pointerdown.stop>
            <button @click="editor.zoomBy(-0.15)" title="Zoom out" :class="controlClass">
                <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M20 12H4" />
                </svg>
            </button>

            <span class="min-w-[42px] text-center font-mono text-[10.5px] text-white/50">
                {{ Math.round(editor.transform.zoom * 100) }}%
            </span>

            <button @click="editor.zoomBy(0.15)" title="Zoom in" :class="controlClass">
                <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                        d="M12 4v16m8-8H4" />
                </svg>
            </button>

            <div class="mx-0.5 h-3.5 w-px bg-white/[0.06]"></div>

            <button @click="editor.fitView" title="Fit to view" :class="controlClass">
                <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                        d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
            </button>
        </div>
        <!-- Graph stats -->
        <div
            class="absolute bottom-5 right-5 z-20 flex items-center gap-2.5 rounded-lg border border-white/[0.06] bg-[#111319]/80 px-3 py-1.5 text-[10.5px] text-white/40 backdrop-blur-md">
            <span class="flex items-center gap-1.5 font-medium text-white/55">
                {{ editor.visibleNodes.length }}<template v-if="editor.visibleNodes.length !== editor.nodes.length"> /
                    {{
                        editor.nodes.length }}</template> nodes
            </span>
            <span class="h-2.5 w-px bg-white/[0.06]"></span>
            <span class="text-white/40">{{ editor.visibleConnections.length }} links</span>
        </div>

    </main>
</template>
