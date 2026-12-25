<script setup>
import { ArrowUpRight, Mail, MessageCircle } from '@lucide/vue'
</script>

<template>
  <div class="mx-auto w-full max-w-7xl px-6 py-12 md:px-12 md:py-16">
    <header class="rounded-3xl border border-white/[0.07] px-6 py-8 md:px-10 md:py-12">
      <h1 class="mt-4 text-4xl geist-500 tracking-tight text-[#F5F4EF] md:text-6xl">Get in touch.</h1>
      <p class="mt-5 max-w-4xl text-base leading-relaxed text-white/55 geist-400 md:text-lg">
        Questions, bug reports, or anything else — this is simply a way to reach the project. It is not a roadmap, a feature list, or another form to fill in.
      </p>
    </header>

    <div class="mt-12 grid gap-4 lg:grid-cols-2">
      <section class="rounded-2xl border border-white/[0.07] p-6 transition-colors hover:border-white/[0.14] md:p-8">
        <div class="flex items-center gap-3 text-white/70">
          <Mail class="h-5 w-5" :stroke-width="1.6" />
          <h2 class="text-xs uppercase tracking-[0.18em] geist-500">Email</h2>
        </div>
        <p class="mt-5 text-2xl geist-500 tracking-tight text-[#F5F4EF] md:text-3xl">
          hello@fleuris.app
        </p>
        <p class="mt-3 text-sm leading-relaxed text-white/55 geist-400">
          Write directly when something needs a human reply.
        </p>
        <a
          href="mailto:hello@fleuris.app"
          class="mt-6 inline-flex items-center gap-2 rounded-xl border border-white/[0.10] px-4 py-2.5 text-[12px] geist-500 text-[#A8B9FF] transition-colors hover:border-white/[0.22] hover:text-white"
        >
          Send a message
          <ArrowUpRight class="h-3.5 w-3.5" :stroke-width="1.8" />
        </a>
      </section>

      <section class="rounded-2xl border border-white/[0.07] p-6 transition-colors hover:border-white/[0.14] md:p-8">
        <div class="flex items-center gap-3 text-white/70">
          <MessageCircle class="h-5 w-5" :stroke-width="1.6" />
          <h2 class="text-xs uppercase tracking-[0.18em] geist-500">What belongs here</h2>
        </div>
        <div class="mt-5 space-y-4 text-sm leading-relaxed text-white/55 geist-400 md:text-base">
          <p>Correction, questions, and bug reports are welcome.</p>
          <p>This page will not turn into a feature request board or a sign-up flow.</p>
          <p>
            For how the app works, the
            <NuxtLink to="/documentation" class="border-b border-[#A8B9FF]/45 pb-0.5 text-[#A8B9FF] transition-colors hover:text-white">documentation</NuxtLink>
            already covers it.
          </p>
        </div>
      </section>
    </div>
  </div>
</template>
