<script setup lang="ts">
import { useGraphEditorContext } from '~/composables/useEditor'
import { menuIconClass, menuItemClass, menuItemIdleClass } from '~/utils/editorUi'

const editor = useGraphEditorContext()

const relationColor = (item) => {
    if (!item) return '#4A5468'
    if (item.edge.kind === 'topic') return editor.nodeAccent(item.from)
    return editor.edgeLabelStyle[item.edge.label]?.color || '#4A5468'
}

const relationLabel = (item) => {
    if (!item) return ''
    if (item.edge.kind === 'topic') return 'Main topic → subtopic'
    return item.edge.label || 'Related'
}
</script>

<template>
    <UiMenu :open="editor.edgeMenu.open && !!editor.edgeMenuEdge" :x="editor.edgeMenu.x"
        :y="editor.edgeMenu.y" width="w-[250px]" @close="editor.closeEdgeMenu">
        <template v-if="editor.edgeMenuEdge">
            <!-- Connection identity -->
            <div class="flex items-center gap-2.5 px-2.5 py-2.5">
                <span class="h-2 w-2 shrink-0 rounded-full"
                    :style="{ backgroundColor: relationColor(editor.edgeMenuEdge) }"></span>

                <div class="min-w-0 flex-1">
                    <p class="truncate text-[12px] font-medium text-white/90">
                        {{ editor.edgeMenuEdge.from.title }}
                        <span class="mx-0.5 text-white/30">→</span>
                        {{ editor.edgeMenuEdge.to.title }}
                    </p>
                    <p class="text-[10px] text-white/40">
                        {{ relationLabel(editor.edgeMenuEdge) }}
                    </p>
                </div>

                <span class="rounded bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-white/30">ESC</span>
            </div>

            <div class="my-1 h-px bg-white/[0.06]"></div>

            <!-- Semantic relation picker (related edges only) -->
            <div v-if="editor.edgeMenuEdge.edge.kind === 'related'" class="px-2.5 pb-2">
                <p class="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/40">
                    Relation
                </p>
                <select :value="editor.edgeMenuEdge.edge.label || ''"
                    @change="editor.setConnectionLabel(editor.edgeMenuEdge.edge.id, ($event.target as HTMLSelectElement).value)"
                    class="w-full rounded-lg border border-white/[0.08] bg-[#0B0C10] px-2 py-1.5 text-[11px] text-white/80 outline-none focus:border-[#A8B9FF]/50">
                    <option value="">Related</option>
                    <option v-for="label in editor.edgeLabels" :key="label" :value="label">{{ label }}</option>
                </select>
            </div>

            <!-- Endpoint shortcuts -->
            <div class="space-y-0.5 px-1.5 pb-1">
                <button :class="[menuItemClass, menuItemIdleClass]"
                    @click="editor.openDetails(editor.edgeMenuEdge.from); editor.closeEdgeMenu()">
                    <svg :class="menuIconClass" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    Open “{{ editor.truncate(editor.edgeMenuEdge.from.title, 18) }}”
                </button>
                <button :class="[menuItemClass, menuItemIdleClass]"
                    @click="editor.openDetails(editor.edgeMenuEdge.to); editor.closeEdgeMenu()">
                    <svg :class="menuIconClass" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    Open “{{ editor.truncate(editor.edgeMenuEdge.to.title, 18) }}”
                </button>
            </div>

            <div class="my-1.5 h-px bg-white/[0.06]"></div>

            <!-- Destructive Action -->
            <button :class="[menuItemClass, '!text-red-400/80 hover:!bg-red-500/[0.1] hover:!text-red-400']"
                @click="editor.removeConnection(editor.edgeMenuEdge.edge.id); editor.closeEdgeMenu()">
                <svg class="h-3.5 w-3.5 shrink-0 text-red-400/60 transition-colors group-hover:text-red-400"
                    fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"
                        d="M13.828 10.172a4 4 0 00-5.656 0l-2.343 2.343a4 4 0 105.657 5.657l1.414-1.415m-1.415-8.485l1.415-1.414a4 4 0 115.657 5.657l-2.343 2.343a4 4 0 01-5.657 0" />
                </svg>
                Remove connection
            </button>
        </template>
    </UiMenu>
</template>
