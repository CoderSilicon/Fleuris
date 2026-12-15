<script setup>
import { ref } from 'vue'

defineProps({
  modelValue: { type: [String, Number], default: '' },
  type: { type: String, default: 'text' },
  placeholder: { type: String, default: '' },
  id: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  maxlength: { type: [String, Number], default: undefined },
  autocomplete: { type: String, default: undefined },
  inputmode: { type: String, default: undefined },
  spellcheck: { type: [Boolean, String], default: undefined },
  variant: { type: String, default: 'default' },
  size: { type: String, default: 'md' },
})

const emit = defineEmits(['update:modelValue', 'input', 'focus', 'blur', 'keydown'])

const inputEl = ref(null)
defineExpose({ el: inputEl, focus: () => inputEl.value?.focus?.() })

const variants = {
  default: 'border-white/[0.08] bg-white/[0.035] focus:border-[#3155D9]/70 focus:bg-[#3155D9]/[0.06]',
  editor: 'border-white/[0.08] bg-[#0B0C10] focus:border-[#4B6BFF]/60',
  subtle: 'border-white/[0.07] bg-white/[0.02] focus:border-[#6D86FF]/60',
}

const sizes = {
  sm: 'px-2.5 py-2 text-[12px] rounded-lg',
  md: 'px-3.5 py-3 text-[13px] rounded-lg',
  editor: 'px-3.5 py-2.5 text-[13px] rounded-xl',
}
</script>

<template>
  <input
    ref="inputEl"
    :id="id"
    :type="type"
    :value="modelValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :maxlength="maxlength"
    :autocomplete="autocomplete"
    :inputmode="inputmode"
    :spellcheck="spellcheck"
    class="w-full border text-white outline-none transition-colors placeholder:text-white/20 disabled:cursor-not-allowed disabled:opacity-40"
    :class="[variants[variant] || variants.default, sizes[size] || sizes.md]"
    @input="emit('update:modelValue', $event.target.value); emit('input', $event)"
    @focus="emit('focus', $event)"
    @blur="emit('blur', $event)"
    @keydown="emit('keydown', $event)"
  />
</template>
