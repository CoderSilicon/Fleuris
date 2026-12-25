<script setup>
import GraphMark from '../components/Graphmark.vue'
import Cta from '../components/Cta.vue'

const steps = [
  {
    num: '01',
    title: 'Capture',
    desc: 'Drop in a half-formed thought, quote, or question. No title, folder, or tidy phrasing required.',
  },
  {
    num: '02',
    title: 'Connect',
    desc: 'Link any idea to another. Related notes surface as patterns form across topics.',
  },
  {
    num: '03',
    title: 'See the bigger picture',
    desc: 'Zoom out to the bridges between thoughts, and turn scattered notes into a point of view.',
  },
]

const page = ref(null)
let mm
let ctx

onMounted(async () => {
  const { gsap } = await useGsap()

  mm = gsap.matchMedia()
  ctx = gsap.context(() => {
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('[data-hero-line]', {
        yPercent: 112,
        duration: 1.05,
        stagger: 0.12,
        delay: 0.1,
        ease: 'power4.out',
      })

      gsap.from('[data-hero-fade]', {
        y: 24,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
        delay: 0.42,
        ease: 'power3.out',
      })

      const allPaths = gsap.utils.toArray('[data-graph-path]', page.value)
      const flowPaths = gsap.utils.toArray('[data-graph-flow]', page.value)
      const drawPaths = allPaths.filter((path) => !flowPaths.includes(path))

      drawPaths.forEach((path) => {
        const length = path.getTotalLength()
        gsap.set(path, { strokeDasharray: length, strokeDashoffset: length })
      })

      const layerOrder = ['spoke', 'inner', 'outer', 'branch', 'micro']
      layerOrder.forEach((layer, index) => {
        const paths = drawPaths.filter(
          (path) => path.closest('[data-graph-layer]')?.dataset.graphLayer === layer,
        )
        gsap.to(paths, {
          strokeDashoffset: 0,
          duration: 1.15,
          stagger: 0.045,
          delay: 0.15 + index * 0.17,
          ease: 'power2.inOut',
        })
      })

      gsap.from(flowPaths, {
        opacity: 0,
        duration: 0.8,
        stagger: 0.12,
        delay: 0.75,
        ease: 'power2.out',
      })
      gsap.to(flowPaths, {
        strokeDashoffset: -14,
        duration: 1.2,
        repeat: -1,
        ease: 'none',
        delay: 1.3,
      })

      const distanceFromHub = (element) =>
        Math.hypot(Number(element.getAttribute('cx')) - 210, Number(element.getAttribute('cy')) - 210)

      const nodes = gsap.utils
        .toArray('[data-graph-node]', page.value)
        .sort((a, b) => distanceFromHub(a) - distanceFromHub(b))
      const rings = gsap.utils
        .toArray('[data-graph-ring]', page.value)
        .sort((a, b) => distanceFromHub(a) - distanceFromHub(b))

      gsap.from(nodes, {
        scale: 0,
        opacity: 0,
        transformOrigin: '50% 50%',
        duration: 0.65,
        stagger: 0.035,
        delay: 0.35,
        ease: 'back.out(2.4)',
      })

      gsap.from(rings, {
        scale: 0.5,
        opacity: 0,
        transformOrigin: '50% 50%',
        duration: 0.85,
        stagger: 0.08,
        delay: 0.55,
        ease: 'back.out(1.9)',
      })

      gsap.to(rings, {
        scale: 1.08,
        transformOrigin: '50% 50%',
        duration: 2.1,
        stagger: { each: 0.12, from: 'center' },
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 1.6,
      })

      gsap.fromTo(
        '[data-graph-pulse]',
        { scale: 0.6, opacity: 0.6, transformOrigin: '50% 50%' },
        {
          scale: 2.2,
          opacity: 0,
          duration: 2.8,
          stagger: 0.95,
          delay: 1.1,
          repeat: -1,
          ease: 'power1.out',
        },
      )

      gsap.from('[data-graph-orbit-dot]', {
        scale: 0,
        opacity: 0,
        transformOrigin: '50% 50%',
        duration: 0.7,
        stagger: 0.2,
        delay: 0.9,
        ease: 'back.out(3)',
      })
      gsap.to('[data-graph-orbit]', {
        rotation: 360,
        svgOrigin: '210 210',
        duration: 18,
        repeat: -1,
        ease: 'none',
      })

      gsap.to('[data-graph-core]', {
        scale: 1.35,
        transformOrigin: '50% 50%',
        duration: 1.2,
        stagger: 0.12,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 1.2,
      })

      gsap.to('[data-graph-svg]', {
        y: -8,
        duration: 3.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      })

      gsap.from('[data-how-line]', {
        yPercent: 112,
        duration: 1,
        stagger: 0.1,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: '[data-how]',
          start: 'top 72%',
          once: true,
        },
      })
    })
  }, page.value)
})

onBeforeUnmount(() => {
  mm?.revert()
  ctx?.revert()
})
</script>

<template>
  <div ref="page">
    <section class="mx-auto flex min-h-[calc(100svh-5rem)] w-full items-center px-6 py-14 md:px-12 md:py-20">
      <div class="mx-auto flex w-full max-w-7xl flex-col items-center">
        <h1 class="mt-8 grid w-full items-center gap-y-6 lg:mt-10 lg:grid-cols-[1fr_auto_1fr] lg:gap-x-10">
          <span class="order-2 block text-center lg:order-1 lg:text-right">
            <span class="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
              <span data-hero-line
                class="block text-[clamp(2.8rem,5.4vw,5.25rem)] geist-500 leading-[0.9] tracking-[-0.06em]">Connect
                a</span>
            </span>
          </span>

          <span data-hero-fade
            class="order-1 mx-auto block aspect-square w-full max-w-[260px] sm:max-w-[340px] lg:order-2 lg:max-w-[400px]">
            <GraphMark class="h-full w-full" />
          </span>

          <span class="order-3 block text-center lg:text-left">
            <span class="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
              <span data-hero-line
                class="block text-[clamp(2.8rem,5.4vw,5.25rem)] geist-500 leading-[0.9] tracking-[-0.06em]">point
                of</span>
            </span>
            <span class="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
              <span data-hero-line
                class="block text-[clamp(2.8rem,5.4vw,5.25rem)] geist-500 leading-[0.9] tracking-[-0.06em] text-[#A8B9FF]">view.</span>
            </span>
          </span>
        </h1>

        <div class="mt-10 flex max-w-xl flex-col items-center text-center">
          <p data-hero-fade class="text-base leading-relaxed text-white/70 geist-400 md:text-lg">
            Turn scattered notes into one perspective. Map how ideas relate, and see the whole picture.
          </p>

          <div data-hero-fade class="mt-7 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
            <NuxtLink to="/guest?redirect=/dashboard"
              class="inline-flex items-center justify-center rounded-full bg-[#A8B9FF] px-6 py-3.5 text-sm geist-500 text-[#0c0c0d] transition-colors hover:bg-[#C9D5FF]">
              Get started
            </NuxtLink>
            <a href="#how" class="text-sm geist-500 text-white/65 transition-colors hover:text-white">
              See how it works
            </a>
          </div>
        </div>
      </div>
    </section>

    <section id="how" data-how class="scroll-mt-24">
      <div class="mx-auto w-full max-w-7xl px-6 py-24 md:px-12 md:py-32">
        <div class="grid items-end gap-12 lg:grid-cols-2 lg:gap-20">
          <h2 class="text-[clamp(2.75rem,5.5vw,5rem)] geist-500 leading-[0.96] tracking-[-0.06em]">
            <span class="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
              <span data-how-line class="block">Isolated notes</span>
            </span>
            <span class="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
              <span data-how-line class="block">are just</span>
            </span>
            <span class="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
              <span data-how-line class="block text-[#A8B9FF]">noise.</span>
            </span>
          </h2>

          <p v-reveal class="max-w-md text-lg leading-relaxed text-white/65 geist-400 lg:pb-2">
            A single thought rarely tells the whole story. Link what you’re reading today to a question from months ago,
            and the fit becomes obvious.
          </p>
        </div>

        <ol class="mt-20 grid gap-12 md:grid-cols-3 md:gap-10">
          <li v-for="(step, index) in steps" :key="step.num" v-reveal="{ delay: index * 0.08 }"
            class="border-t border-white/15 pt-6">
            <span class="text-xs tracking-[0.22em] text-[#A8B9FF] geist-500">{{ step.num }}</span>
            <h3 class="mt-4 text-xl geist-500 tracking-tight">{{ step.title }}</h3>
            <p class="mt-3 max-w-xs text-sm leading-relaxed text-white/60 geist-400">{{ step.desc }}</p>
          </li>
        </ol>
      </div>
    </section>

    <Cta />
  </div>
</template>
