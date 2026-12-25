<script setup lang="ts">
import { ArrowDownLeft, ArrowDownRight, ArrowLeftRight } from '@lucide/vue'
import { useGraphEditorContext } from '~/composables/useEditor'
import { relationIconClass, relationOptionClass } from '~/utils/editorUi'

const editor = useGraphEditorContext()
</script>

<template>
    <!-- Relationship chooser -->
    <UiModal :open="!!editor.pendingNodes" max-width="max-w-[460px]" surface="editor" z-index="z-[75]"
        backdrop-class="bg-[#050608]/80" panel-class="p-6" @close="editor.cancelPendingConnection">
        <div class="relative">
            <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/40">
                Connect nodes
            </p>
            <h3 class="mt-1 text-[20px] font-semibold tracking-[-0.02em] text-white">
                How are these related?
            </h3>

            <!-- Node Source/Target Comparison Box -->
            <div class="mt-4 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0B0C10] p-3">
                <div class="min-w-0 flex-1">
                    <p class="text-[9px] uppercase tracking-[0.12em] text-white/30">First</p>
                    <p class="mt-0.5 truncate text-[12.5px] font-medium text-white/80">
                        {{ editor.pendingNodes.from.title }}
                    </p>
                </div>

                <span
                    class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.02] text-white/50">
                    <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                            d="M13.828 10.172a4 4 0 00-5.656 0l-2.343 2.343a4 4 0 105.657 5.657l1.414-1.415m-1.415-8.485l1.415-1.414a4 4 0 115.657 5.657l-2.343 2.343a4 4 0 01-5.657 0" />
                    </svg>
                </span>

                <div class="min-w-0 flex-1 text-right">
                    <p class="text-[9px] uppercase tracking-[0.12em] text-white/30">Second</p>
                    <p class="mt-0.5 truncate text-[12.5px] font-medium text-white/80">
                        {{ editor.pendingNodes.to.title }}
                    </p>
                </div>
            </div>

            <!-- Relationship Option Buttons (Using your defined classes) -->
            <div class="mt-4 space-y-2">
                <button @click="editor.completeConnection('related')" :class="relationOptionClass">
                    <span :class="relationIconClass">
                        <ArrowLeftRight class="h-3.5 w-3.5" :stroke-width="1.8" />
                    </span>
                    <span class="min-w-0 flex-1">
                        <span class="block text-[12.5px] font-medium text-white/85">Related
                            attachments</span>
                        <span class="mt-0.5 block text-[11px] leading-relaxed text-white/35">
                            Link both ways without creating a strict hierarchy.
                        </span>
                    </span>
                </button>

                <button @click="editor.completeConnection('from-subtopic')" :class="relationOptionClass">
                    <span :class="relationIconClass">
                        <ArrowDownRight class="h-3.5 w-3.5" :stroke-width="1.8" />
                    </span>
                    <span class="min-w-0 flex-1">
                        <span class="block text-[12.5px] font-medium text-white/85">
                            “{{ editor.truncate(editor.pendingNodes.from.title, 22) }}” is a subtopic of “{{
                                editor.truncate(editor.pendingNodes.to.title, 22) }}”
                        </span>
                        <span class="mt-0.5 block text-[11px] leading-relaxed text-white/35">
                            Sets “{{ editor.truncate(editor.pendingNodes.to.title, 24) }}” as its main topic.
                        </span>
                    </span>
                </button>

                <button @click="editor.completeConnection('to-subtopic')" :class="relationOptionClass">
                    <span :class="relationIconClass">
                        <ArrowDownLeft class="h-3.5 w-3.5" :stroke-width="1.8" />
                    </span>
                    <span class="min-w-0 flex-1">
                        <span class="block text-[12.5px] font-medium text-white/85">
                            “{{ editor.truncate(editor.pendingNodes.to.title, 22) }}” is a subtopic of “{{
                                editor.truncate(editor.pendingNodes.from.title, 22) }}”
                        </span>
                        <span class="mt-0.5 block text-[11px] leading-relaxed text-white/35">
                            Sets “{{ editor.truncate(editor.pendingNodes.from.title, 24) }}” as its main topic.
                        </span>
                    </span>
                </button>
            </div>

            <!-- Semantic relation labels -->
            <div class="mt-4 border-t border-white/[0.06] pt-4">
                <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/40">
                    Or label the relationship
                </p>
                <div class="mt-2.5 flex flex-wrap gap-1.5">
                    <button v-for="label in editor.edgeLabels" :key="label"
                        @click="editor.completeConnection('related', label)"
                        class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors hover:bg-white/[0.06]"
                        :style="{
                            color: editor.edgeLabelStyle[label].color,
                            borderColor: `${editor.edgeLabelStyle[label].color}44`,
                            backgroundColor: `${editor.edgeLabelStyle[label].color}10`
                        }">
                        <span class="h-1.5 w-1.5 rounded-full"
                            :style="{ backgroundColor: editor.edgeLabelStyle[label].color }"></span>
                        {{ label }}
                    </button>
                </div>
            </div>

            <!-- Footer Action -->
            <div class="mt-5 flex justify-end">
                <button @click="editor.cancelPendingConnection"
                    class="rounded-lg px-3.5 py-1.5 text-[11.5px] font-medium text-white/50 transition-colors hover:bg-white/[0.04] hover:text-white">
                    Cancel
                </button>
            </div>
        </div>
    </UiModal>
</template>
