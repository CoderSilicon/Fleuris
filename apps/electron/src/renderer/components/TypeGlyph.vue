<script setup lang="ts">
// Shape-based node type indicator. Type is communicated by silhouette,
// not by color, so it stays distinguishable for any accent color.
//
// Concept  -> circle
// Resource -> rounded square
// Question -> triangle
// Task     -> hexagon
const props = defineProps({
  type: { type: String, default: 'Concept' },
  color: { type: String, default: 'currentColor' },
  size: { type: Number, default: 10 },
})
</script>

<template>
  <svg :width="props.size" :height="props.size" viewBox="0 0 10 10" fill="none" aria-hidden="true"
    class="shrink-0">
    <circle v-if="props.type === 'Concept'" cx="5" cy="5" r="3.7" :fill="props.color" />
    <rect v-else-if="props.type === 'Resource'" x="1.5" y="1.5" width="7" height="7" rx="1.8"
      :fill="props.color" />
    <path v-else-if="props.type === 'Question'" d="M5 1.6 L8.8 8.4 L1.2 8.4 Z" :fill="props.color" />
    <path v-else d="M5 1.1 L8.5 3.3 L8.5 6.7 L5 8.9 L1.5 6.7 L1.5 3.3 Z" :fill="props.color" />
  </svg>
</template>
