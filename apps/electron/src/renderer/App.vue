<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { startGraphSync } from '~/composables/useGraphSync'
import { useHead } from '~/composables/useHead'

useHead({ title: 'Fleuris' })

onMounted(() => {
  startGraphSync()
})
</script>

<template>
  <div class="flex h-screen flex-col bg-[#0c0c0d] text-[#F5F4EF] geist-400">
    <AppTitleBar />
    <main class="min-h-0 flex-1 overflow-hidden">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>
  </div>
</template>
