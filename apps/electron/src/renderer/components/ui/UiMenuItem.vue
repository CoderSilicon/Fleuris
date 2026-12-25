<script setup lang="ts">
defineProps({
  variant: { type: String, default: 'default' },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['click'])

const variants = {
  default: 'text-white/55 hover:bg-white/[0.055] hover:text-white',
  danger: '!text-red-400/80 hover:!bg-red-500/[0.1] hover:!text-red-400',
}
</script>

<template>
  <button
    type="button"
    class="group flex w-full items-center gap-2.5 rounded-md px-2.5 py-[8px] text-left text-[11.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-40"
    :class="variants[variant] || variants.default"
    :disabled="disabled"
    @click="emit('click', $event)"
  >
    <slot />
  </button>
</template>
