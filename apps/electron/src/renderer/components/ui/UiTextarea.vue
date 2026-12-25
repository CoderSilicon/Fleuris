<script setup lang="ts">
defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  id: { type: String, default: undefined },
  rows: { type: [Number, String], default: 3 },
  maxlength: { type: [String, Number], default: undefined },
  disabled: { type: Boolean, default: false },
  variant: { type: String, default: 'default' },
  size: { type: String, default: 'md' },
})

const emit = defineEmits(['update:modelValue', 'input'])

function onInput(event: Event) {
  const target = event.target as HTMLTextAreaElement
  emit('update:modelValue', target.value)
  emit('input', event)
}

const variants = {
  default: 'border-white/[0.08] bg-white/[0.03] focus:border-[#A8B9FF]/60',
  editor: 'border-white/[0.08] bg-[#0B0C10] focus:border-[#A8B9FF]/60',
}

const sizes = {
  sm: 'px-3 py-2 text-[12px] rounded-lg',
  md: 'px-3.5 py-2.5 text-[13px] rounded-xl',
}
</script>

<template>
  <textarea
    :id="id"
    :value="modelValue"
    :rows="rows"
    :placeholder="placeholder"
    :maxlength="maxlength"
    :disabled="disabled"
    class="w-full resize-none border text-white outline-none transition-colors placeholder:text-white/20 disabled:cursor-not-allowed disabled:opacity-40"
    :class="[variants[variant] || variants.default, sizes[size] || sizes.md]"
    @input="onInput"
  />
</template>
