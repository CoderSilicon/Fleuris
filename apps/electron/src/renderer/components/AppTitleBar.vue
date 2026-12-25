<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useGraphs } from '~/composables/useGraphs'

const route = useRoute()
const { getGraph } = useGraphs()

const platform = typeof window === 'undefined' ? '' : window.fleurisDesktop?.platform || ''
const isLinux = platform === 'linux'
const logoUrl = 'logo.svg'

const slug = computed(() => String(route.params.slug || ''))

const fileName = computed(() => {
  if (route.path === '/login') return 'Sign in'
  if (route.path === '/dashboard') return 'Graphs'
  if (slug.value) return getGraph(slug.value)?.title || slug.value
  return 'fleuris'
})
</script>

<template>
  <header v-if="!isLinux" class="titlebar relative z-40 shrink-0 select-none">
    <div class="flex min-w-0 items-center gap-2 pl-3">
      <img :src="logoUrl" alt="Fleuris" class="h-5 w-5 shrink-0 object-contain">
    </div>

    <div class="pointer-events-none absolute left-1/2 hidden max-w-[42vw] -translate-x-1/2 truncate px-4 text-[11.5px] font-medium text-white/45 md:block">
      {{ fileName }}
    </div>
  </header>
</template>
