<script setup>
import { ref } from 'vue'
import { useCloudHealth } from '~/composables/usePocketBase'

const emit = defineEmits(['select-local'])

const { status, check } = useCloudHealth()
const checking = ref(false)

async function retry() {
    if (checking.value) return
    checking.value = true
    try {
        await check()
    } finally {
        checking.value = false
    }
}
</script>

<template>
    <!-- Mirrors app/error.vue: oversized status numeral, headline, actions -->
    <div class="py-6 text-center">
        <div
            class="inline-flex items-center gap-2 geist-400 text-7xl tracking-wider text-[#A8B9FF] backdrop-blur-md">
            503
        </div>

        <h2 class="mt-5 text-[24px] font-semibold tracking-[-0.03em] text-white">
            Under maintenance.
        </h2>

        <p class="mx-auto mt-2.5 max-w-[320px] text-[12.5px] leading-relaxed text-white/40">
            Cloud sign-in and sign-up are temporarily unavailable. The service will resume soon —
            in the meantime, a local account keeps working in this browser.
        </p>

        <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
            <UiButton variant="primary-editor"
                class="!rounded-xl !px-5 !py-2.5 !text-[12px] active:scale-[0.98]"
                :loading="checking" @click="retry">
                {{ checking ? 'Checking…' : 'Try again' }}
            </UiButton>
            <UiButton variant="secondary" size="sm" @click="emit('select-local')">
                Continue locally
            </UiButton>
        </div>
    </div>
</template>
