<script setup lang="ts">
import { useGraphEditor } from '~/composables/useGraphEditor'
import { provideGraphEditor } from '~/composables/useEditor'
import { useHead } from '~/composables/useHead'

const editor = useGraphEditor()
provideGraphEditor(editor)

const { slug, graph, awaitingCloud, toast } = editor

useHead(() => ({
    title: graph.value?.title ? `${graph.value.title}` : 'Graph',
}))
</script>

<template>
    <ClientOnly>
        <div v-if="!graph && awaitingCloud"
            class="h-full flex flex-col items-center justify-center gap-5 bg-[#0E1117] px-6 geist-400 text-[#F5F4EF]">
            <span class="h-6 w-6 animate-spin rounded-full border-2 border-[#A8B9FF]/25 border-t-[#A8B9FF]"></span>
            <div class="max-w-sm text-center">
                <h1 class="text-lg font-semibold tracking-tight text-white">Looking for your graph…</h1>
                <p class="mt-2 text-[12px] leading-relaxed text-white/40">
                    Checking your account for <span class="text-white/65">/dashboard/{{ slug }}</span>.
                </p>
            </div>
        </div>

        <div v-else-if="!graph"
            class="h-full flex flex-col items-center justify-center gap-6 bg-[#0E1117] px-6 geist-400 text-[#F5F4EF]">
            <div
                class="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.025]">
                <svg class="h-6 w-6 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                        d="M12 9v6m0 3h.01M10.3 3.6 2.5 17a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0Z" />
                </svg>
            </div>
            <div class="max-w-sm text-center">
                <h1 class="text-xl font-semibold tracking-tight text-white">Graph not found</h1>
                <p class="mt-2 text-[12.5px] leading-relaxed text-white/40">
                    There is no graph saved at <span class="text-white/65">/dashboard/{{ slug }}</span>.
                </p>
            </div>
            <NuxtLink to="/dashboard"
                class="rounded-xl bg-[#A8B9FF] px-4 py-2.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#C4D0FF]">
                Back to dashboard
            </NuxtLink>
        </div>

        <section v-else
            class="h-full relative flex select-none flex-col overflow-hidden bg-[#0c0c0d] geist-400 text-[#F5F4EF]">
            <EditorHeader />

            <div class="flex min-h-0 flex-1">
                <EditorSidebar />
                <EditorCanvas />
            </div>

            <EditorNodeModal />
            <EditorNodeDetails />
            <EditorConnectModal />
            <EditorDisintegrateModal />

            <!-- Toast -->
            <UiToast :message="toast" variant="editor" shape="card">
                <template #icon>
                    <svg class="h-3.5 w-3.5 text-[#A8B9FF]" fill="none" stroke="currentColor"
                        viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                    </svg>
                </template>
            </UiToast>

            <EditorNodeMenu />
            <EditorCanvasMenu />
            <EditorEdgeMenu />
        </section>
    </ClientOnly>
</template>
