<script setup lang="ts">
import { CornerDownRight } from '@lucide/vue'
import { useGraphEditorContext } from '~/composables/useEditor'
import { fieldClass, fieldLabelClass } from '~/utils/editorUi'

const editor = useGraphEditorContext()
</script>

<template>
    <!-- Node details popup -->
    <UiModal :open="!!editor.detailsNode" max-width="max-w-[640px]" surface="editor"
        backdrop-class="bg-[#050608]/80" panel-class="flex max-h-[88vh] flex-col" @close="editor.closeDetails">

        <!-- Top bar: quiet. Only breadcrumb + close -->
        <div class="flex items-center justify-between px-7 pt-4">
            <div class="flex min-w-0 items-center gap-1.5 text-[11px] text-white/35">
                <template v-if="editor.detailsMainTopic">
                    <button @click="editor.openDetails(editor.detailsMainTopic.node)"
                        class="flex min-w-0 items-center gap-1 truncate transition-colors hover:text-white"
                        title="Go to parent topic">
                        <CornerDownRight class="h-3 w-3 shrink-0" :stroke-width="1.8" />
                        <span class="truncate">{{ editor.detailsMainTopic.node.title }}</span>
                    </button>
                </template>
                <span v-else>Top-level topic</span>
            </div>

            <button @click="editor.closeDetails" title="Close (Esc)"
                class="ml-3 shrink-0 rounded-lg p-1.5 text-white/35 transition-colors hover:bg-white/[0.05] hover:text-white">
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                        d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>

        <!-- Main Content Area -->
        <div class="flex-1 overflow-y-auto px-7 pb-7 pt-3">

            <!-- EDIT MODE: description first, then title, then type -->
            <div v-if="editor.isEditingDetails" class="space-y-6">
                <div>
                    <label :class="fieldLabelClass">Node Title</label>
                    <input :ref="(el) => (editor.editTitleRef = el)" v-model="editor.editDraft.title"
                        :class="fieldClass" placeholder="e.g., Cell membrane"
                        @keydown.enter.prevent="editor.saveEdit" />
                </div>

                <div>
                    <label :class="fieldLabelClass">Node ID (for internal links)</label>
                    <div
                        class="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0B0C10] px-3.5 py-2.5 text-[12px]">
                        <span class="min-w-0 flex-1 truncate font-mono text-white/70">{{ editor.detailsNode.key ||
                            editor.nodeLinkToken(editor.detailsNode) }}</span>
                        <button type="button"
                            class="shrink-0 rounded-md border border-white/[0.08] px-2 py-1 text-[10px] font-medium text-white/55 transition-colors hover:border-white/[0.16] hover:text-white"
                            @click="editor.copyNodeLink(editor.detailsNode)">
                            Copy link
                        </button>
                    </div>
                    <p class="mt-1.5 text-[10px] leading-relaxed text-white/30">
                        Stable ID used by links. Reference this node with <span class="font-mono text-white/45">[[{{
                            editor.detailsNode.key || editor.nodeLinkToken(editor.detailsNode) }}]]</span>.
                    </p>
                </div>

                <div>
                    <label :class="fieldLabelClass">Notes & Description</label>
                    <textarea v-model="editor.editDraft.description" rows="12"
                        :class="[fieldClass, 'resize-none text-[15px] leading-[1.75]']"
                        placeholder="Write notes, definitions, or context for this node..."></textarea>
                </div>

                <div>
                    <label :class="fieldLabelClass">Color</label>
                    <div class="flex items-center gap-2.5">
                        <input type="color" :value="editor.editDraft.color || editor.typeColor(editor.editDraft.type)"
                            @input="editor.editDraft.color = ($event.target as HTMLInputElement).value"
                            class="h-8 w-8 -p-3 rounded-full shrink-0 cursor-pointer " title="Pick a color" />
                        <input v-model="editor.editDraft.color" :class="fieldClass"
                            placeholder="Auto — e.g. #A8B9FF" spellcheck="false" />
                        <button v-if="editor.editDraft.color" type="button"
                            @click="editor.editDraft.color = ''"
                            class="shrink-0 rounded-lg border border-white/[0.08] px-2.5 py-2 text-[10px] font-medium text-white/40 transition-colors hover:border-white/[0.16] hover:text-white/70">
                            Auto
                        </button>
                    </div>
                    <p class="mt-1.5 text-[10px] leading-relaxed text-white/30">
                        Any hex color like #RGB, #RRGGBB, or #RRGGBBAA are completely allowed, and you could
                        also leave it
                        empty to
                        use the type's default color.
                    </p>
                </div>
            </div>

            <!-- VIEW MODE: decluttered - focus on heading + description -->
            <div v-else class="space-y-4 max-w-none">

                <!-- 1. HERO: Title with type badge -->
                <div class="flex items-start gap-2">
                    <div class="min-w-0 flex-1">
                        <h2 class="break-words text-[24px] font-semibold tracking-[-0.02em] text-white">
                            {{ editor.detailsNode.title }}
                        </h2>
                        <div class="mt-2 flex flex-wrap items-center gap-2 text-[10.5px] text-white/35">
                            <span class="font-mono text-white/45">ID: {{ editor.detailsNode.key ||
                                editor.nodeLinkToken(editor.detailsNode)
                                }}</span>
                            <span class="h-1 w-1 rounded-full bg-white/15"></span>
                            <button type="button"
                                class="font-medium text-[#A8B9FF] transition-colors hover:text-white"
                                @click="editor.copyNodeLink(editor.detailsNode)">
                                Copy node link
                            </button>
                        </div>
                    </div>

                    <!-- Node type badge -->
                    <TypeGlyph :type="editor.detailsNode.type" :color="editor.nodeAccent(editor.detailsNode)"
                        class="h-6 w-6 flex-shrink-0 shrink-0 text-white/40" />
                </div>

                <!-- 2. Description with Markdown support -->
                <div v-if="editor.detailsNode.description"
                    v-html="editor.renderMarkdown(editor.detailsNode.description, { nodes: editor.nodes })"
                    class="md-body mt-3 text-[16px] leading-[1.8] text-slate-100/90"
                    @click="editor.handleDescriptionClick">
                </div>
                <div v-else @click="editor.beginEdit"
                    class="mt-3 cursor-pointer text-sm italic text-white/40 transition-colors hover:text-white/60">
                    Click to add a description…
                </div>

            </div>
        </div>

        <!-- Minimal Footer -->
        <div class="flex items-center justify-between border-t border-white/[0.06] bg-[#0D0F14] px-7 py-3.5">
            <span class="text-[11px] text-white/20">
                {{ editor.isEditingDetails ? 'Editing node properties' : 'Right-click node on canvas for actions' }}
            </span>

            <div class="flex items-center gap-2">
                <template v-if="editor.isEditingDetails">
                    <button @click="editor.cancelEdit"
                        class="rounded-lg border border-white/[0.08] px-3 py-1.5 text-[11.5px] font-medium text-white/50 transition-colors hover:bg-white/[0.04] hover:text-white">
                        Cancel
                    </button>
                    <button @click="editor.saveEdit"
                        class="rounded-lg bg-[#A8B9FF] px-3.5 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:bg-[#C4D0FF]">
                        Save
                    </button>
                </template>
                <template v-else>
                    <button @click="editor.openExpandedNode(editor.detailsNode)"
                        title="Expand this node and its subtopics"
                        class="inline-flex items-center gap-1.5 rounded-lg bg-[#A8B9FF]/[0.08] px-3 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:border-[#A8B9FF]/50 hover:bg-[#A8B9FF]/[0.14] hover:text-white">
                        Focus
                    </button>
                    <button @click="editor.openDisintegrate(editor.detailsNode)"
                        title="Split this node and its subtopics into a new graph"
                        class="inline-flex items-center gap-1.5 rounded-lg  bg-[#A8B9FF]/[0.08] px-3 py-1.5 text-[11.5px] font-medium text-[#A8B9FF] transition-colors hover:border-[#A8B9FF]/50 hover:bg-[#A8B9FF]/[0.14] hover:text-white">
                        Disintegrate
                    </button>
                    <button @click="editor.beginEdit"
                        class="rounded-lg bg-white/[0.02] px-3.5 py-1.5 text-[11.5px] font-medium text-white/70 transition-colors hover:border-white/[0.16] hover:bg-white/[0.05] hover:text-white">
                        Edit
                    </button>
                </template>
            </div>
        </div>
    </UiModal>
</template>
