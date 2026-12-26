<script setup lang="ts">
import { computed, type PropType } from 'vue'

const props = defineProps({
  variant: { type: String, default: 'primary' },
  size: { type: String, default: 'md' },
  to: { type: [String, Object], default: null },
  href: { type: String, default: null },
  type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  block: { type: Boolean, default: false },
  pill: { type: Boolean, default: false },
})

const base = 'inline-flex items-center justify-center gap-2 font-medium transition-[color,background-color,border-color,box-shadow,opacity,transform] duration-[130ms] ease-[cubic-bezier(0.22,1,0.36,1)] disabled:cursor-not-allowed disabled:opacity-40'

const variants = {
  primary: 'bg-[#A8B9FF] text-[#0c0c0d] hover:bg-[#C4D0FF]',
  'primary-editor': 'bg-[#A8B9FF] text-[#0c0c0d] hover:bg-[#C4D0FF]',
  secondary: 'border border-white/[0.08] bg-white/[0.025] text-white/65 hover:border-white/[0.16] hover:bg-white/[0.05] hover:text-white',
  outline: 'border border-white/[0.08] text-white/55 hover:bg-white/[0.04] hover:text-white',
  ghost: 'text-white/55 hover:bg-white/[0.05] hover:text-white',
  'ghost-muted': 'text-white/45 hover:text-white',
  danger: 'bg-red-500/85 text-white hover:bg-red-500',
  'danger-ghost': 'text-red-400/80 hover:bg-red-500/[0.1] hover:text-red-400',
  link: 'text-[#A8B9FF] hover:text-white underline-offset-2',
}

const sizes = {
  xs: 'px-2.5 py-1 text-[10px]',
  sm: 'px-3 py-1.5 text-[11.5px]',
  md: 'px-3.5 py-2 text-[12px]',
  form: 'px-4 py-3 text-[12.5px] font-semibold',
  lg: 'px-5 py-2.5 text-[12px]',
  cta: 'px-8 py-5 text-sm',
}

const classes = computed(() => [
  base,
  variants[props.variant] || variants.primary,
  sizes[props.size] || sizes.md,
  props.pill ? 'rounded-full' : 'rounded-lg',
  props.block ? 'w-full' : '',
])

const isDisabled = computed(() => props.disabled || props.loading)
</script>

<template>
  <NuxtLink v-if="to" :to="to" :class="classes">
    <UiSpinner v-if="loading" :light="variant !== 'primary' && variant !== 'primary-editor'" />
    <slot />
  </NuxtLink>
  <a v-else-if="href" :href="href" :class="classes">
    <UiSpinner v-if="loading" :light="variant !== 'primary' && variant !== 'primary-editor'" />
    <slot />
  </a>
  <button v-else :type="type" :disabled="isDisabled" :class="classes">
    <UiSpinner v-if="loading" :light="variant !== 'primary' && variant !== 'primary-editor'" />
    <slot />
  </button>
</template>
