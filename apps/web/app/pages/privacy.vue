<script setup>
import { ArrowRight } from '@lucide/vue'

const principles = [
  {
    title: 'Local by default',
    detail: 'A local account is all you need. Your name and graphs stay in this browser, and your thinking space feels personal and close at hand.',
  },
  {
    title: 'Cloud only when you choose',
    detail: 'Choosing a cloud account adds an optional synced copy through PocketBase. Signing out returns you to the sign-in page to choose again.',
  },
  {
    title: 'Yours to take with you',
    detail: 'You can export your graphs as a file whenever you want — for backup, moving to another place, or sharing with someone you trust.',
  },
]

const controls = [
  { title: 'Create and change', detail: 'Add, edit, organize, duplicate, and remove your graphs whenever you like.' },
  { title: 'Keep a file copy', detail: 'Export a graph as a file so you have a backup you control.' },
  { title: 'Bring work back', detail: 'Import a saved graph file to continue where you left off.' },
  { title: 'Sign out anytime', detail: 'End the current account and return to the sign-in page. Your browser copy stays in place.' },
]

const accountData = [
  {
    title: 'Account details',
    detail: 'With a local account, only a display name is stored in this browser. With a cloud account, your email address and optional display name are used; passwords are handled by PocketBase and never visible inside fleuris.',
  },
  {
    title: 'Graph content',
    detail: 'Titles, descriptions, nodes, connections, and canvas positions for graphs you create or open while signed in.',
  },
  {
    title: 'Where it lives',
    detail: 'In your PocketBase server. Collection rules restrict every record to the account that owns it.',
  },
  {
    title: 'What fleuris does not do',
    detail: 'No advertising, no third-party analytics, no selling your data, and no tracking scripts beyond what the app needs to work.',
  },
]

const reminders = [
  'With a local account, everything stays in this browser. Clearing saved site data or using a private window removes the local account and its graphs, so keep a file copy of important work.',
  'Local and cloud graph libraries are kept separate. Signing into a cloud account never uploads this browser’s local graphs. On a shared device, sign out when you are finished.',
  'If you clear browser data while signed in, your synced copy remains in your account and can be restored by signing in again.',
  'Deleting a graph while signed in removes it from this browser and from your account. Export a copy first if you want to keep it.',
  'PocketBase provides the account and database infrastructure. Like any hosted service, it may keep standard technical logs such as request times and IP addresses.',
]
</script>

<template>
  <div class="mx-auto w-full max-w-7xl px-6 py-12 md:px-12 md:py-16">
    <header class="rounded-3xl border border-white/[0.07] px-6 py-8 md:px-10 md:py-12">
      <h1 class="mt-4 text-4xl geist-500 tracking-tight text-[#F5F4EF] md:text-6xl">Your work, your control</h1>
      <p class="mt-5 max-w-4xl text-base leading-relaxed text-white/55 geist-400 md:text-lg">
        fleuris is built to feel safe and personal. It helps you keep your ideas connected without asking you to hand them over. This page explains how your work is treated, what changes when you sign in, and what you can do to look after it.
      </p>
      <p class="mt-6 max-w-3xl text-sm leading-relaxed text-white/60 geist-400 md:text-base">
        <span class="geist-500 text-[#F5F4EF]">To get started:</span> create a local account with just a name. Your graphs stay in this browser, and you can save your own file copies anytime.
        <span class="geist-500 text-[#C4D0FF]">A cloud account is optional</span> and only adds cloud sync between devices.
      </p>
    </header>

    <div class="mt-12 space-y-14">
      <section>
        <h2 class="text-2xl geist-500 tracking-tight text-[#F5F4EF]">What fleuris aims to do for you</h2>
        <div class="mt-5 grid gap-4 lg:grid-cols-3">
          <article v-for="item in principles" :key="item.title" class="rounded-2xl border border-white/[0.07] p-5 transition-colors hover:border-white/[0.14]">
            <h3 class="text-base geist-500 tracking-tight text-[#F5F4EF]">{{ item.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-white/55 geist-400 md:text-base">{{ item.detail }}</p>
          </article>
        </div>
      </section>

      <section class="pt-10">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <h2 class="text-2xl geist-500 tracking-tight text-[#F5F4EF]">If you sign in</h2>
          <NuxtLink to="/documentation#accounts"
            class="inline-flex items-center gap-1.5 text-xs geist-500 text-[#A8B9FF] transition-colors hover:text-white">
            How accounts and sync work
            <ArrowRight class="h-3 w-3" :stroke-width="1.8" />
          </NuxtLink>
        </div>
        <p class="mt-4 max-w-4xl text-sm leading-relaxed text-white/55 geist-400 md:text-base">
          An account exists to sync graphs, nothing more. This is the information involved when you choose to use one.
        </p>
        <div class="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <article v-for="item in accountData" :key="item.title" class="rounded-2xl border border-white/[0.07] p-5 transition-colors hover:border-white/[0.14]">
            <h3 class="text-xs uppercase tracking-[0.16em] geist-500 text-white/70">{{ item.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-white/55 geist-400">{{ item.detail }}</p>
          </article>
        </div>
      </section>

      <section class="pt-10">
        <h2 class="text-2xl geist-500 tracking-tight text-[#F5F4EF]">What you’re in control of</h2>
        <div class="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <article v-for="item in controls" :key="item.title" class="rounded-2xl border border-white/[0.07] p-5 transition-colors hover:border-white/[0.14]">
            <h3 class="text-xs uppercase tracking-[0.16em] geist-500 text-white/70">{{ item.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-white/55 geist-400">{{ item.detail }}</p>
          </article>
        </div>
      </section>

      <section class="pt-10">
        <h2 class="text-2xl geist-500 tracking-tight text-[#F5F4EF]">Good to keep in mind</h2>
        <ul class="mt-6 grid gap-x-10 gap-y-5 md:grid-cols-2">
          <li v-for="item in reminders" :key="item" class="flex gap-4">
            <span class="mt-2 h-1 w-1 shrink-0 rounded-full bg-white/25" aria-hidden="true" />
            <p class="text-sm leading-relaxed text-white/55 geist-400 md:text-base">{{ item }}</p>
          </li>
        </ul>
      </section>

      <section class="pt-10">
        <h2 class="text-2xl geist-500 tracking-tight text-[#F5F4EF]">A simple promise</h2>
        <p class="mt-4 max-w-4xl text-sm leading-relaxed text-white/55 geist-400 md:text-base">
          fleuris is meant to help you think clearly, not to make things complicated. The goal stays the same: keep your ideas connected, keep your experience simple, and be clear and respectful about how your work is handled.
        </p>
      </section>
    </div>
  </div>
</template>
