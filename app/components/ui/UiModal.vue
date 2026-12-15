<script setup>
defineProps({
  open: { type: Boolean, default: false },
  maxWidth: { type: String, default: 'max-w-[420px]' },
  panelClass: { type: String, default: '' },
  backdropClass: { type: String, default: 'bg-black/75 backdrop-blur-xs' },
  zIndex: { type: String, default: 'z-[70]' },
  transition: { type: String, default: 'scale' },
  surface: { type: String, default: 'default' },
})

const emit = defineEmits(['close'])

const transitions = {
  scale: {
    enterActive: 'transition duration-150 ease-out',
    enterFrom: 'scale-[0.98] opacity-0',
    leaveActive: 'transition duration-100 ease-in',
    leaveTo: 'scale-[0.98] opacity-0',
  },
  slideUp: {
    enterActive: 'transition duration-150 ease-out',
    enterFrom: 'translate-y-1.5 opacity-0',
    leaveActive: 'transition duration-100 ease-in',
    leaveTo: 'translate-y-1.5 opacity-0',
  },
}

const surfaces = {
  default: 'bg-[#111113]',
  editor: 'bg-[#111319]',
}
</script>

<template>
  <Teleport to="body">
    <transition
      :enter-active-class="(transitions[transition] || transitions.scale).enterActive"
      :enter-from-class="(transitions[transition] || transitions.scale).enterFrom"
      :leave-active-class="(transitions[transition] || transitions.scale).leaveActive"
      :leave-to-class="(transitions[transition] || transitions.scale).leaveTo"
    >
      <div v-if="open" class="fixed inset-0 flex items-center justify-center p-4" :class="zIndex">
        <div class="absolute inset-0" :class="backdropClass" @pointerdown="emit('close')"></div>
        <div
          class="relative w-full overflow-hidden rounded-2xl border border-white/[0.08] shadow-2xl"
          :class="[surfaces[surface] || surfaces.default, maxWidth, panelClass]"
          @pointerdown.stop
        >
          <slot />
        </div>
      </div>
    </transition>
  </Teleport>
</template>
