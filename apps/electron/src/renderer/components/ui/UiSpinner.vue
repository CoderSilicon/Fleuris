<script setup lang="ts">
defineProps({
  size: { type: String, default: 'sm' },
  light: { type: Boolean, default: true },
})

const sizes = {
  xs: 'h-3 w-3 border-[1.5px]',
  sm: 'h-3.5 w-3.5 border-2',
  md: 'h-6 w-6 border-2',
}
</script>

<template>
  <span
    class="inline-block animate-spin rounded-full"
    :class="[
      sizes[size] || sizes.sm,
      light ? 'border-white/30 border-t-white' : 'border-[#0c0c0d]/25 border-t-[#0c0c0d]',
    ]"
    aria-hidden="true"
  />
</template>
