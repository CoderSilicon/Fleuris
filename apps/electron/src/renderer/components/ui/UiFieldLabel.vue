<script setup lang="ts">
defineProps({
  for: { type: String, default: undefined },
  variant: { type: String, default: 'auth' },
})

const variants = {
  auth: 'mb-1.5 block text-[9.5px] font-medium uppercase tracking-[0.14em] text-white/35',
  editor: 'mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-white/40',
  form: 'mb-1 block text-[11px] font-medium text-white/60',
}
</script>

<template>
  <label :for="$props.for" :class="variants[variant] || variants.auth">
    <slot />
  </label>
</template>
