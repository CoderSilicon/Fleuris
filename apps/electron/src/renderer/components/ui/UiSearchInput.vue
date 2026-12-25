<script setup lang="ts">
defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: 'Search…' },
  variant: { type: String, default: 'default' },
})

const emit = defineEmits(['update:modelValue'])

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}

const variants = {
  default: 'border-white/[0.07] bg-white/[0.02] focus-within:border-[#A8B9FF]/60',
  editor: 'border-transparent bg-transparent focus-within:border-transparent',
}
</script>

<template>
  <div class="relative" :class="$attrs.class">
    <svg
      class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/30"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
        d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
    </svg>
    <input
      :value="modelValue"
      type="search"
      :placeholder="placeholder"
      class="w-full rounded-lg border py-1.5 pl-8 pr-3 text-[12px] text-white/85 outline-none transition-colors placeholder:text-white/25"
      :class="variants[variant] || variants.default"
      @input="onInput"
    />
  </div>
</template>
