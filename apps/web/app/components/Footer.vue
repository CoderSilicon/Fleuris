<script setup lang="ts">
const links = [
  { label: 'Products', to: '/products' },
  { label: 'Contact', to: '/contact' },
  { label: 'Docs', to: '/documentation' },
]
</script>

<template>
  <footer class="px-6 pb-10 md:px-12">
    <div class="mx-auto w-full max-w-7xl">
      <!-- Thread: two lines meeting at a single node -->
      <div class="flex items-center" aria-hidden="true">
        <span class="h-px flex-1 bg-[#A8B9FF]/25"></span>
        <span class="mx-3 grid h-5 w-5 place-items-center rounded-full border border-[#A8B9FF]/35">
          <span class="h-2 w-2 rounded-full bg-[#A8B9FF]"></span>
        </span>
        <span class="h-px flex-1 bg-[#A8B9FF]/25"></span>
      </div>

      <div class="flex flex-col items-center gap-8 pt-10 text-center md:flex-row md:justify-between md:text-left">
        <div class="flex flex-col items-center gap-3 md:items-start">
          <NuxtLink to="/" class="inline-flex transition-opacity hover:opacity-80" aria-label="Fleuris home">
            <img src="/logo.svg" alt="Fleuris" class="h-9 w-auto shrink-0" />
          </NuxtLink>
        </div>

        <nav aria-label="Footer" class="flex flex-wrap justify-center gap-x-9 gap-y-3 text-sm">
          <NuxtLink v-for="link in links" :key="link.to" :to="link.to"
            class="group relative py-2 text-white/50 transition-colors hover:text-white focus-visible:text-white">
            {{ link.label }}
            <span
              class="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 scale-0 rounded-full bg-[#A8B9FF] transition-transform group-hover:scale-100 group-focus-visible:scale-100"
              aria-hidden="true"></span>
          </NuxtLink>
        </nav>
      </div>

      <p class="mt-10 text-center text-xs text-white/35">Copyright © 2026 CS. All rights reserved.</p>
    </div>
  </footer>
</template>