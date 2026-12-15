<script setup>
defineProps({
  message: { type: String, default: '' },
  variant: { type: String, default: 'default' },
  shape: { type: String, default: 'pill' },
})

const variants = {
  default: 'border-white/[0.09] bg-[#18181C]/95 text-white/80',
  editor: 'border-white/[0.08] bg-[#111319] text-white/85',
}

const shapes = {
  pill: 'rounded-full px-4 py-2',
  card: 'rounded-xl px-4 py-2.5 font-medium shadow-black/50',
}
</script>

<template>
  <Teleport to="body">
    <transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="translate-y-2 opacity-0"
    >
      <div
        v-if="message"
        class="fixed bottom-6 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 border text-[11.5px] shadow-2xl backdrop-blur-xl"
        :class="[variants[variant] || variants.default, shapes[shape] || shapes.pill]"
        role="status"
        aria-live="polite"
      >
        <slot name="icon">
          <span class="h-1.5 w-1.5 rounded-full" :class="variant === 'editor' ? 'bg-[#4B6BFF]' : 'bg-[#6D86FF]'"></span>
        </slot>
        <span class="min-w-0">{{ message }}</span>
        <slot name="trailing" />
      </div>
    </transition>
  </Teleport>
</template>
