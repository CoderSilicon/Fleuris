<script setup>
import { ArrowRight, Download } from '@lucide/vue'

const platforms = [
  {
    name: 'Windows',
    icon: 'windows',
    status: 'available',
    description: 'Full desktop app with native titlebar, window controls, and file associations (.fl).',
    downloadLabel: 'Download for Windows',
    downloadUrl: 'https://github.com/CoderSilicon/Fleuris/releases/latest',
    githubUrl: 'https://github.com/CoderSilicon/Fleuris/releases',
  },
  {
    name: 'macOS',
    icon: 'apple',
    status: 'coming-soon',
    description: 'Native macOS app with traffic-light integration. Currently in development.',
  },
  {
    name: 'Linux',
    icon: 'linux',
    status: 'coming-soon',
    description: 'AppImage and deb packages. Currently in development.',
  },
]

const features = [
  {
    title: 'Native desktop experience',
    detail: 'Custom titlebar, keyboard shortcuts, window controls, and file associations for .fl graph files.',
  },
  {
    title: 'Local-first, cloud-optional',
    detail: 'Work offline with a local account, or sync across devices via PocketBase.',
  },
  {
    title: 'Fast, private, yours',
    detail: 'No ads, no tracking, no third-party analytics. Your graphs stay where you put them.',
  },
]
</script>

<template>
  <div class="mx-auto w-full max-w-7xl px-6 py-12 md:px-12 md:py-16">
    <header class="rounded-3xl border border-white/[0.07] px-6 py-8 md:px-10 md:py-12">
      <h1 class="mt-4 text-4xl geist-500 tracking-tight text-[#F5F4EF] md:text-6xl">Download Fleuris</h1>
      <p class="mt-5 max-w-4xl text-base leading-relaxed text-white/55 geist-400 md:text-lg">
        A desktop version of the software you use. Now, mind-map and knowledge graph app, Fleuris; built Think, connect, and organize your ideas in a clean, distraction-free environment — fully offline, with optional cloud sync.
      </p>
      <p class="mt-6 max-w-3xl text-sm leading-relaxed text-white/60 geist-400 md:text-base">
        <span class="geist-500 text-[#F5F4EF]">Available now for Windows.</span>
        <span class="geist-500 text-white/60"> macOS and Linux versions are in development.</span>
      </p>
    </header>

    <div class="mt-12 space-y-14">
      <section>
        <h2 class="text-2xl geist-500 tracking-tight text-[#F5F4EF]">Choose your platform</h2>
        <div class="mt-5 grid gap-6 md:grid-cols-3">
          <article
            v-for="platform in platforms"
            :key="platform.name"
            class="relative rounded-2xl border border-white/[0.07] p-6 transition-colors hover:border-white/[0.14]"
            :class="platform.status === 'coming-soon' ? 'opacity-60' : ''"
          >
            <div class="flex items-center justify-between">
              <h3 class="text-xl geist-500 tracking-tight text-[#F5F4EF]">{{ platform.name }}</h3>
              <span
                v-if="platform.status === 'coming-soon'"
                class="rounded-full border border-white/[0.12] bg-white/[0.04] px-2.5 py-1 text-xs geist-500 text-white/50"
              >
                Coming soon
              </span>
            </div>
            <p class="mt-3 text-sm leading-relaxed text-white/55 geist-400 md:text-base">
              {{ platform.description }}
            </p>
            <div v-if="platform.status === 'available'" class="mt-5 flex flex-col gap-2">
              <a
                :href="platform.downloadUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A8B9FF] px-4 py-2.5 text-sm geist-500 font-semibold text-white transition-colors hover:bg-[#C4D0FF]"
              >
                <Download class="h-4 w-4" :stroke-width="1.8" />
                {{ platform.downloadLabel }}
              </a>
              <a
                :href="platform.githubUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.02] px-4 py-2.5 text-sm geist-500 text-white/70 transition-colors hover:bg-white/[0.05] hover:text-white"
              >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.3.8-.6v-2.2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.6-1.3-1.6-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.9 4.7 19 5 19 5c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.5-2.7 5.5-5.3 5.8.4.3.8 1 .8 2v3c0 .3.2.7.8.6 4.6-1.5 7.9-5.8 7.9-10.9C23.5 5.7 18.3.5 12 .5Z"/></svg>
                View on GitHub
              </a>
            </div>
          </article>
        </div>
      </section>

      <section class="pt-10">
        <h2 class="text-2xl geist-500 tracking-tight text-[#F5F4EF]">What you get</h2>
        <div class="mt-5 grid gap-4 lg:grid-cols-3">
          <article v-for="item in features" :key="item.title" class="rounded-2xl border border-white/[0.07] p-5 transition-colors hover:border-white/[0.14]">
            <h3 class="text-base geist-500 tracking-tight text-[#F5F4EF]">{{ item.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-white/55 geist-400 md:text-base">{{ item.detail }}</p>
          </article>
        </div>
      </section>

      <section class="pt-10">
        <h2 class="text-2xl geist-500 tracking-tight text-[#F5F4EF]">Looking for the web version?</h2>
        <p class="mt-4 max-w-4xl text-sm leading-relaxed text-white/55 geist-400 md:text-base">
          Then look closely. You're already in the web version. :D <br/>The web app runs in your browser with the same core editor and graph engine. It's great for quick access on any device without installing anything. Just sign in (or create a local account) and start building.
        </p>
      </section>
    </div>
  </div>
</template>
