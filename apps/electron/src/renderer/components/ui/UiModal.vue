<script setup lang="ts">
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
    enterActive: 'transition duration-[190ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
    enterFrom: 'scale-[0.975] translate-y-1 opacity-0',
    leaveActive: 'transition duration-[130ms] ease-in',
    leaveTo: 'scale-[0.985] opacity-0',
  },
  slideUp: {
    enterActive: 'transition duration-[190ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
    enterFrom: 'translate-y-2 opacity-0',
    leaveActive: 'transition duration-[130ms] ease-in',
    leaveTo: 'translate-y-1 opacity-0',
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
          class="relative w-full overflow-hidden rounded-2xl border border-white/[0.08]"
          :class="[surfaces[surface] || surfaces.default, maxWidth, panelClass]"
          @pointerdown.stop
        >
          <slot />
        </div>
      </div>
    </transition>
  </Teleport>
</template>
