<script setup lang="ts">
defineProps({
  open: { type: Boolean, default: false },
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 },
  width: { type: String, default: 'w-[260px]' },
  panelClass: { type: String, default: '' },
  appearance: { type: String, default: 'default' },
})

const emit = defineEmits(['close'])

const appearances = {
  default: 'rounded-xl border border-white/[0.08] bg-[#111319] p-1.5',
  canvas: 'rounded-2xl border border-white/[0.09] bg-[#171B24] p-1.5 backdrop-blur-xl',
}
</script>

<template>
  <Teleport to="body">
    <transition
      enter-active-class="transition duration-[140ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
      enter-from-class="-translate-y-0.5 scale-[0.98] opacity-0"
      leave-active-class="transition duration-[100ms] ease-in"
      leave-to-class="scale-[0.99] opacity-0"
    >
      <div v-if="open" class="fixed inset-0 z-[80]" @pointerdown="emit('close')" @contextmenu.prevent>
        <div
          class="fixed app-scroll max-h-[calc(100vh-24px)] overflow-y-auto"
          :class="[appearances[appearance] || appearances.default, width, panelClass]"
          :style="{ left: `${x}px`, top: `${y}px` }"
          @pointerdown.stop
        >
          <slot />
        </div>
      </div>
    </transition>
  </Teleport>
</template>
