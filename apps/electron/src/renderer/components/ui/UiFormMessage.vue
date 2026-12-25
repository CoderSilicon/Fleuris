<script setup lang="ts">
defineProps({
  variant: { type: String, default: 'error' },
})

const variants = {
  error: 'border-red-400/20 bg-red-400/[0.06] text-red-300/80',
  warning: 'border-[#F5A623]/25 bg-[#F5A623]/[0.06] text-[#F5C877]',
  success: 'border-[#34D399]/25 bg-[#34D399]/10 text-[#34D399]',
  info: 'border-white/[0.08] bg-white/[0.02] text-white/65',
}
</script>

<template>
  <div
    class="rounded-lg border px-3.5 py-3 text-[11.5px] leading-relaxed"
    :class="variants[variant] || variants.error"
    role="alert"
  >
    <slot />
  </div>
</template>
