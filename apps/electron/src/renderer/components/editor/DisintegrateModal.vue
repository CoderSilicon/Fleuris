<script setup lang="ts">
import { ArrowRight, Check, FileDown, GitFork, Info, X } from '@lucide/vue'
import { useGraphEditorContext } from '~/composables/useEditor'
import { fieldClass, fieldLabelClass } from '~/utils/editorUi'

const editor = useGraphEditorContext()
</script>

<template>
    <!-- Disintegrate a node into its own graph -->
    <UiModal :open="!!editor.disintegrateTarget" max-width="max-w-[520px]" surface="editor"
        z-index="z-[85]" backdrop-class="bg-[#050608]/80 backdrop-blur-sm"
        panel-class="flex max-h-[90vh] flex-col" @close="editor.closeDisintegrate">
        <div class="flex items-start gap-3 border-b border-white/[0.06] px-6 py-5">
            <div class="min-w-0 flex-1">
                <h2 class="mt-1 truncate text-[17px] font-semibold tracking-[-0.02em] text-white">
                    Split “{{ editor.truncate(editor.disintegrateTarget.title, 32) }}”
                </h2>
                <p class="mt-1 text-[11.5px] leading-relaxed text-white/40">
                    This node will conjugate to a top-level topic of a new graph.
                </p>
            </div>
            <button @click="editor.closeDisintegrate" title="Close (Esc)"
                class="shrink-0 rounded-lg p-1.5 text-white/35 transition-colors hover:bg-white/[0.05] hover:text-white">
                <X class="h-4 w-4" :stroke-width="1.8" />
            </button>
        </div>

        <div class="app-scroll flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div>
                <label :class="fieldLabelClass">Graph name</label>
                <input :ref="(el) => (editor.disintegrateTitleRef = el)" v-model="editor.disintegrateForm.title"
                    maxlength="80" :class="fieldClass" placeholder="e.g. Cell biology" />
            </div>

            <div>
                <label :class="fieldLabelClass">Slug</label>
                <div
                    class="flex items-stretch overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0C10] transition-colors focus-within:border-[#A8B9FF]/60">
                    <span
                        class="flex shrink-0 items-center border-r border-white/[0.06] px-3 font-mono text-[11px] text-white/35">/dashboard/</span>
                    <input v-model="editor.disintegrateForm.slug" maxlength="64" placeholder="cell-biology"
                        class="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-mono text-[12px] text-white outline-none placeholder:text-white/20" />
                </div>
                <p class="mt-1.5 truncate text-[10.5px] text-white/40">
                    Opens at <span class="font-mono text-white/70">/dashboard/{{
                        editor.disintegrateSlugPreview
                    }}</span>
                </p>
            </div>

            <div>
                <label :class="fieldLabelClass">
                    Description <span
                        class="font-normal normal-case tracking-normal text-white/30">(optional)</span>
                </label>
                <textarea v-model="editor.disintegrateForm.description" rows="2" maxlength="240"
                    :class="[fieldClass, 'resize-none leading-relaxed']"
                    placeholder="What will this graph cover?"></textarea>
            </div>

            <div class="rounded-xl border border-white/[0.07] bg-[#0B0C10]/70 p-3.5">
                <div class="flex items-center gap-2 text-[11px] font-medium text-white/70">
                    <GitFork class="h-3.5 w-3.5 text-[#A8B9FF]" :stroke-width="1.8" />
                    Branch preview
                </div>
                <div class="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-white/45">
                    <span><b class="font-mono text-white/80">{{ editor.disintegratePreview?.nodes.length ??
                        0 }}</b>
                        nodes</span>
                    <ArrowRight class="h-3 w-3 text-white/25" :stroke-width="1.8" />
                    <span><b class="font-mono text-white/80">{{
                        editor.disintegratePreview?.connections.length ?? 0
                    }}</b> links</span>
                </div>
                <p class="mt-2 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-white/30">
                    <Info class="mt-0.5 h-3 w-3 shrink-0" :stroke-width="1.8" />
                    Links that leave this branch are dropped so the new file stays self-contained.
                </p>
                <p v-if="!editor.disintegratePreview" class="mt-2 text-[11px] text-red-400">
                    This branch can no longer be split.
                </p>
            </div>

            <div class="space-y-2.5 border-t border-white/[0.06] pt-4">
                <label class="flex cursor-pointer items-start gap-3 rounded-lg px-1 py-1">
                    <input v-model="editor.disintegrateForm.includeDescendants" type="checkbox"
                        class="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#A8B9FF]" />
                    <span class="text-[11.5px] leading-relaxed text-white/60">
                        <span class="font-medium text-white/80">Take subtopics with it</span>
                        <span class="mt-0.5 block text-white/35">Include every node below this one
                            in the topic
                            tree.</span>
                    </span>
                </label>

                <label class="flex cursor-pointer items-start gap-3 rounded-lg px-1 py-1">
                    <input v-model="editor.disintegrateForm.includeRelated" type="checkbox"
                        class="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#A8B9FF]" />
                    <span class="text-[11.5px] leading-relaxed text-white/60">
                        <span class="font-medium text-white/80">Keep related links inside the
                            branch</span>
                        <span class="mt-0.5 block text-white/35">Related nodes are kept only when
                            they are
                            already part of the split.</span>
                    </span>
                </label>

                <label class="flex cursor-pointer items-start gap-3 rounded-lg px-1 py-1">
                    <input v-model="editor.disintegrateForm.removeFromSource" type="checkbox"
                        class="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#F5A623]" />
                    <span class="text-[11.5px] leading-relaxed text-white/60">
                        <span class="font-medium text-[#F5C877]">Remove the branch from this
                            graph</span>
                        <span class="mt-0.5 block text-white/35">Off by default — your original copy
                            stays
                            untouched.</span>
                    </span>
                </label>

                <label class="flex cursor-pointer items-start gap-3 rounded-lg px-1 py-1">
                    <input v-model="editor.disintegrateForm.downloadFile" type="checkbox"
                        class="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#A8B9FF]" />
                    <span class="flex items-start gap-2 text-[11.5px] text-white/60">
                        <FileDown class="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/35" :stroke-width="1.8" />
                        <span class="font-medium text-white/80">Download a .fl copy</span>
                    </span>
                </label>

                <label class="flex cursor-pointer items-start gap-3 rounded-lg px-1 py-1">
                    <input v-model="editor.disintegrateForm.openAfter" type="checkbox"
                        class="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#A8B9FF]" />
                    <span class="text-[11.5px] text-white/60">
                        <span class="font-medium text-white/80">Open the new graph when done</span>
                    </span>
                </label>
            </div>

            <p v-if="editor.disintegrateError" class="text-[11.5px] text-red-400">{{ editor.disintegrateError }}
            </p>
        </div>

        <div
            class="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] bg-[#0D0F14] px-6 py-4">
            <span class="flex items-center gap-1.5 text-[10.5px] text-white/30">
                <Check class="h-3 w-3 text-[#34D399]" :stroke-width="2" />
                Saved to your graph library
            </span>
            <div class="flex items-center gap-2">
                <button @click="editor.closeDisintegrate"
                    class="rounded-lg border border-white/[0.08] px-3.5 py-1.5 text-[11.5px] font-medium text-white/50 transition-colors hover:bg-white/[0.04] hover:text-white">
                    Cancel
                </button>
                <button @click="editor.confirmDisintegrate"
                    :disabled="!editor.disintegratePreview || editor.disintegrating"
                    class="inline-flex items-center gap-1.5 rounded-lg bg-[#A8B9FF] px-4 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#C4D0FF] disabled:cursor-not-allowed disabled:opacity-40">
                    {{ editor.disintegrating ? 'Disintegrating…' : 'Disintegrate' }}
                </button>
            </div>
        </div>
    </UiModal>
</template>
