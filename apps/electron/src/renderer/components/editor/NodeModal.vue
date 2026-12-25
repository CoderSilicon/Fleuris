<script setup lang="ts">
import { Focus, Minimize2, Scissors } from '@lucide/vue'
import { useGraphEditorContext } from '~/composables/useEditor'

const editor = useGraphEditorContext()
</script>

<template>
    <!-- Full-screen node expansion -->
    <UiModal :open="!!editor.expandedNode" max-width="max-w-[75rem]" surface="editor" z-index="z-[88]"
        backdrop-class="bg-[#050608]/90 backdrop-blur-sm" panel-class="flex h-[90vh] flex-col"
        @close="editor.closeExpandedNode">
        <template v-if="editor.expandedNode">
            <div class="flex shrink-0 items-center justify-between border-b border-white/[0.07] px-8 py-4">
                <div class="flex min-w-0 items-center gap-3 text-[11px] text-white/40">
                    <span class="h-1 w-1 rounded-full bg-white/20"></span>
                    <span class="truncate">{{ editor.graphTitle }}</span>
                    <template v-if="editor.getMainTopic(editor.expandedNode.id)">
                        <span class="h-1 w-1 rounded-full bg-white/20"></span>
                        <button @click="editor.closeExpandedNode(); editor.openDetails(editor.getMainTopic(editor.expandedNode.id).node)"
                            class="truncate transition-colors hover:text-white">
                            ↳ {{ editor.getMainTopic(editor.expandedNode.id).node.title }}
                        </button>
                    </template>
                </div>
                <div class="flex shrink-0 items-center gap-2">
                    <button @click="editor.focusBranch(editor.expandedNode.id); editor.closeExpandedNode()"
                        class="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] px-3 py-1.5 text-[11.5px] font-medium text-white/60 transition-colors hover:border-[#A8B9FF]/40 hover:text-white">
                        <Focus class="h-3.5 w-3.5" :stroke-width="1.8" />
                        Focus branch
                    </button>
                    <button @click="editor.closeExpandedNode(); editor.openDetails(editor.expandedNode)"
                        class="rounded-lg border border-white/[0.09] px-3 py-1.5 text-[11.5px] font-medium text-white/60 transition-colors hover:text-white">
                        Edit
                    </button>
                    <button @click="editor.closeExpandedNode" title="Back to canvas (Esc)"
                        class="inline-flex items-center gap-1.5 rounded-lg bg-[#A8B9FF] px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#C4D0FF]">
                        <Minimize2 class="h-3.5 w-3.5" :stroke-width="1.8" />
                        Back to canvas
                    </button>
                </div>
            </div>

            <div class="app-scroll flex-1 overflow-y-auto px-8 py-10">
                <div class="mx-auto max-w-[760px]">
                    <h2
                        class="break-words text-[36px] font-semibold leading-[1.15] tracking-[-0.03em] text-white sm:text-[44px]">
                        {{ editor.expandedNode.title }}
                    </h2>
                    <div class="mt-4 flex flex-wrap items-center gap-3 text-[11.5px] text-white/35">
                        <span class="font-mono text-white/45">{{ editor.expandedNode.key || editor.nodeLinkToken(editor.expandedNode)
                            }}</span>
                        <span class="h-1 w-1 rounded-full bg-white/15"></span>
                        <button type="button"
                            class="font-medium text-[#A8B9FF] transition-colors hover:text-white"
                            @click="editor.copyNodeLink(editor.expandedNode)">Copy node link</button>
                        <span class="h-1 w-1 rounded-full bg-white/15"></span>
                        <span>{{ editor.degree(editor.expandedNode.id) }} connections</span>
                    </div>
                    <div class="mt-8 border-t border-white/[0.07] pt-8">
                        <div v-if="editor.expandedNode.description"
                            v-html="editor.renderMarkdown(editor.expandedNode.description, { nodes: editor.nodes })"
                            class="md-body text-[18px] leading-[1.9] text-slate-100/90"
                            @click="editor.handleDescriptionClick">
                        </div>
                        <button v-else
                            @click="editor.closeExpandedNode(); editor.openDetails(editor.expandedNode); editor.beginEdit()"
                            class="cursor-pointer text-[16px] italic text-white/35 transition-colors hover:text-white/70">
                            Click to add notes for this node…
                        </button>
                    </div>
                </div>
            </div>

            <div
                class="flex shrink-0 items-center justify-between border-t border-white/[0.07] bg-[#0D0F14] px-8 py-3.5">
                <span class="text-[11px] text-white/25">Press <span class="text-white/50">Esc</span> to return
                    to the mind
                    map</span>
                <button @click="editor.openDisintegrate(editor.expandedNode); editor.closeExpandedNode()"
                    class="inline-flex items-center gap-1.5 rounded-lg bg-[#A8B9FF]/[0.08] px-3 py-1.5 text-[11.5px] font-medium text-[#A8B9FF] transition-colors hover:bg-[#A8B9FF]/[0.14] hover:text-white">
                    <Scissors class="h-3.5 w-3.5" :stroke-width="1.8" />
                    Disintegrate branch
                </button>
            </div>
        </template>
    </UiModal>
</template>
