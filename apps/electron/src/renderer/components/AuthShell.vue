<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  EyeOff,
  FingerprintPattern,
  Ghost,
  KeyRound,
  UserPlus,
} from '@lucide/vue'
import GraphMark from '~/components/Graphmark.vue'
import { useGsap } from '~/composables/useGsap'

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  eyebrow: { type: String, default: 'FLEURIS / ACCESS' },
  variant: {
    type: String,
    default: 'signin',
    validator: (value: unknown) => ['signin', 'create', 'guest'].includes(value as string),
  },
})

const root = ref(null)
let mm
let ctx

function drawGraph(gsap, reverse = false) {
  const paths = gsap.utils.toArray('[data-graph-path]', root.value)
  paths.forEach((path) => {
    const length = path.getTotalLength()
    gsap.set(path, { strokeDasharray: length, strokeDashoffset: length })
  })
  gsap.to(paths, {
    strokeDashoffset: 0,
    duration: 1.35,
    stagger: reverse ? { each: 0.045, from: 'end' } : 0.045,
    ease: 'power2.inOut',
  })
  gsap.from('[data-graph-node]', {
    scale: 0,
    transformOrigin: '50% 50%',
    duration: 0.65,
    stagger: 0.03,
    delay: 0.35,
    ease: 'back.out(2.2)',
  })
}

async function animate() {
  const { gsap } = await useGsap()

  mm?.revert()
  ctx?.revert()
  mm = gsap.matchMedia()

  ctx = gsap.context(() => {
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      if (props.variant === 'signin') {
        gsap.from('[data-auth-title]', {
          y: 22,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
        })
        gsap.from('[data-auth-line]', {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 0.7,
          stagger: 0.1,
          delay: 0.1,
          ease: 'power2.out',
        })
        gsap.from('[data-auth-ring]', {
          scale: 0.65,
          opacity: 0,
          duration: 0.85,
          stagger: 0.14,
          ease: 'power2.out',
        })
        gsap.from('[data-auth-badge]', {
          scale: 0.5,
          rotate: -30,
          opacity: 0,
          duration: 0.7,
          delay: 0.25,
          ease: 'back.out(2.4)',
        })
        drawGraph(gsap)
      } else if (props.variant === 'create') {
        gsap.from('[data-auth-title]', {
          y: -20,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
        })
        gsap.from('[data-auth-icon]', {
          scale: 0,
          rotate: 90,
          opacity: 0,
          duration: 0.75,
          stagger: 0.12,
          ease: 'back.out(2.6)',
        })
        gsap.from('[data-auth-orbit]', {
          scale: 0.7,
          opacity: 0,
          duration: 0.9,
          ease: 'power2.out',
        })
        gsap.to('[data-auth-orbit]', {
          rotate: 360,
          transformOrigin: '50% 50%',
          duration: 26,
          repeat: -1,
          ease: 'none',
        })
        gsap.from('[data-auth-badge]', {
          y: 16,
          opacity: 0,
          duration: 0.7,
          delay: 0.2,
          ease: 'power3.out',
        })
        drawGraph(gsap, true)
      } else {
        gsap.from('[data-auth-title]', {
          y: 18,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
        })
        gsap.from('[data-auth-line]', {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 0.8,
          stagger: 0.12,
          ease: 'power2.out',
        })
        gsap.from('[data-auth-icon]', {
          y: 14,
          scale: 0.6,
          opacity: 0,
          duration: 0.7,
          stagger: 0.14,
          ease: 'back.out(2.3)',
        })
        gsap.to('[data-auth-icon]', {
          y: -6,
          duration: 2.4,
          repeat: -1,
          yoyo: true,
          stagger: 0.25,
          delay: 1,
          ease: 'sine.inOut',
        })
        drawGraph(gsap)
      }
    })
  }, root.value)
}

onMounted(animate)
watch(() => props.variant, () => nextTick(animate))
onBeforeUnmount(() => {
  mm?.revert()
  ctx?.revert()
})
</script>

<template>
  <div ref="root" class="flex h-full min-h-0 flex-col bg-[#0c0c0d] text-[#F5F4EF] geist-400">

    <!-- 01 — Sign in: brand first, form second. -->
    <div v-if="variant === 'signin'" class="grid min-h-0 flex-1 lg:grid-cols-[1.05fr_0.95fr]">
      <section
        class="relative hidden flex-col justify-between gap-8 overflow-hidden border-b border-white/[0.08] px-8 py-10 lg:flex xl:px-14">

        <div class="relative mx-auto flex aspect-square w-full max-w-[440px] items-center justify-center">
          <span data-auth-ring class="absolute inset-0 rounded-full border border-white/[0.07]" aria-hidden="true" />
          <span data-auth-ring class="absolute inset-[12%] rounded-full border border-white/[0.05]"
            aria-hidden="true" />
          <div class="absolute inset-[22%] ]">
            <GraphMark class="h-full w-full" />
          </div>
          <span data-auth-badge
            class="absolute bottom-2 right-2 flex h-12 w-12 items-center justify-center  bg-[#0c0c0d] text-[#A8B9FF]">
            <KeyRound class="h-5 w-5" :stroke-width="1.6" />
          </span>
        </div>

        <div>
          <div data-auth-title>
            <h1 class="max-w-xl text-[clamp(2.4rem,4.4vw,4.25rem)] geist-500 leading-[0.98] tracking-[-0.06em]">
              {{ title }}
            </h1>
            <p v-if="subtitle" class="mt-5 max-w-md text-[14px] leading-relaxed text-white/60 geist-400">
              {{ subtitle }}
            </p>
          </div>
        </div>
      </section>

      <section class="flex min-h-0 items-center justify-center overflow-y-auto px-5 py-10 app-scroll md:px-10">
        <div class="w-full max-w-[420px]">
          <div class="mb-9 lg:hidden">
            <p class="text-[10px] uppercase tracking-[0.22em] text-[#A8B9FF]">{{ eyebrow }}</p>
            <h2 class="mt-3 text-[clamp(2rem,8vw,3rem)] geist-500 leading-[1.02] tracking-[-0.05em]">{{ title }}</h2>
            <p v-if="subtitle" class="mt-3 text-[13px] leading-relaxed text-white/55">{{ subtitle }}</p>
          </div>
          <slot />
        </div>
      </section>
    </div>

    <!-- 02 — Create: form first, brand second, reversed details. -->
    <div v-else-if="variant === 'create'" class="grid min-h-0 flex-1 lg:grid-cols-[0.95fr_1.05fr]">
      <section class="flex min-h-0 items-center justify-center overflow-y-auto px-5 py-10 app-scroll md:px-10">
        <div class="w-full max-w-[420px]">
          <div class="mb-9 lg:hidden">
            <p class="text-[10px] uppercase tracking-[0.22em] text-[#A8B9FF]">{{ eyebrow }}</p>
            <h2 class="mt-3 text-[clamp(2rem,8vw,3rem)] geist-500 leading-[1.02] tracking-[-0.05em]">{{ title }}</h2>
            <p v-if="subtitle" class="mt-3 text-[13px] leading-relaxed text-white/55">{{ subtitle }}</p>
          </div>
          <slot />
        </div>
      </section>

      <section class="relative hidden min-h-0 flex-col justify-between gap-8 overflow-hidden px-8 py-10 lg:flex xl:px-14">
        <div data-auth-title>
          <h1 class="max-w-xl text-[clamp(2.4rem,4.4vw,4.25rem)] geist-500 leading-[0.98] tracking-[-0.06em]">
            {{ title }}
          </h1>
          <p v-if="subtitle" class="mt-5 max-w-md text-[14px] leading-relaxed text-white/60 geist-400">
            {{ subtitle }}
          </p>
        </div>

        <div class="relative mx-auto flex aspect-square w-full max-w-[440px] items-center justify-center">
          <span data-auth-orbit class="absolute inset-[6%] rounded-full border border-dashed border-white/[0.09]"
            aria-hidden="true" />
          <span data-auth-ring class="absolute inset-[18%] rounded-full border border-white/[0.06]"
            aria-hidden="true" />
          <div class="absolute inset-[25%] ">
            <GraphMark class="h-full w-full" />
          </div>
          <span data-auth-badge
            class="absolute -bottom-1 left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center  bg-[#0c0c0d] text-[#A8B9FF]">
            <UserPlus class="h-[18px] w-[18px]" :stroke-width="1.7" />
          </span>
        </div>

      </section>
    </div>

    <!-- 03 — Guest: stacked void band, bordered form below. -->
    <div v-else class="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-5 py-10 app-scroll md:px-10 md:py-14">
      <div class="w-full max-w-5xl">
        <div class="relative border border-dashed border-white/[0.12] px-6 py-10 md:px-12 md:py-12">

          <div class="flex flex-col items-center text-center">
            <div class="flex items-center gap-3 md:gap-5">
              <span data-auth-badge class="flex h-11 w-11 items-center justify-center  text-[#A8B9FF] md:h-12 md:w-12">
                <Ghost data-auth-icon class="h-5 w-5" :stroke-width="1.6" />
              </span>
              <span data-auth-badge class="flex h-11 w-11 items-center justify-center text-[#A8B9FF] md:h-12 md:w-12">
                <EyeOff data-auth-icon class="h-5 w-5" :stroke-width="1.6" />
              </span>
              <span data-auth-badge class="flex h-11 w-11 items-center justify-center  text-[#A8B9FF] md:h-12 md:w-12">
                <FingerprintPattern data-auth-icon class="h-5 w-5" :stroke-width="1.6" />
              </span>
            </div>

            <div data-auth-title class="mt-7">
              <h1 class="text-[clamp(2.2rem,6vw,4rem)] geist-500 leading-[0.98] tracking-[-0.06em]">
                {{ title }}
              </h1>
              <p v-if="subtitle"
                class="mx-auto mt-4 max-w-lg text-[13px] leading-relaxed text-white/60 geist-400 md:text-[14px]">
                {{ subtitle }}
              </p>
            </div>
          </div>

          <span data-auth-line class="absolute bottom-4 right-4 h-px w-16 bg-[#A8B9FF]/60" aria-hidden="true" />
        </div>

        <div class="mx-auto mt-8 w-full max-w-[420px]  px-6 py-8 md:px-8">
          <slot />
        </div>

      </div>
    </div>

  </div>
</template>
