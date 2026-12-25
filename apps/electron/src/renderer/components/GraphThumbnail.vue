<script setup lang="ts">
import { computed, type PropType } from 'vue'
import { NODE_TYPE_META } from '~/utils/graph'

interface ThumbNode {
  id?: string | number
  x?: number | string
  y?: number | string
  type?: string
  color?: string
}

interface ThumbConnection {
  from?: string
  to?: string
  kind?: string
  label?: string
}

const WIDTH = 320
const HEIGHT = 150
const PADDING = 26

const ACCENT = '#A8B9FF'
const CORE = '#F6F5F0'

const props = defineProps({
  nodes: { type: Array as PropType<ThumbNode[]>, default: () => [] },
  connections: { type: Array as PropType<ThumbConnection[]>, default: () => [] },
})

function nodeColor(node?: ThumbNode) {
  return node?.color || NODE_TYPE_META[node?.type as keyof typeof NODE_TYPE_META]?.color || ACCENT
}

function nodeRadius(node?: ThumbNode) {
  return node?.type === 'Concept' ? 4.5 : 3.5
}

const layout = computed(() => {
  if (!props.nodes.length) return null

  const xs = props.nodes.map(node => Number(node.x) || 0)
  const ys = props.nodes.map(node => Number(node.y) || 0)

  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)

  // Fit the graph to the card while keeping small graphs readable.
  const scale = Math.min(
    (WIDTH - PADDING * 2) / Math.max(maxX - minX, 1),
    (HEIGHT - PADDING * 2) / Math.max(maxY - minY, 1),
    1.6,
  )

  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2

  const points = props.nodes.map((node, index) => ({
    key: node.id ?? index,
    node,
    x: WIDTH / 2 + ((Number(node.x) || 0) - centerX) * scale,
    y: HEIGHT / 2 + ((Number(node.y) || 0) - centerY) * scale,
  }))

  const positions = new Map(props.nodes.map((node, index) => [node.id, points[index]] as const))

  const edges = props.connections.map((connection, index) => {
    const from = positions.get(connection.from)
    const to = positions.get(connection.to)
    if (!from || !to) return null

    return {
      key: `${connection.from}-${connection.to}-${index}`,
      related: connection.kind === 'related',
      color: nodeColor(from.node),
      x1: from.x,
      y1: from.y,
      x2: to.x,
      y2: to.y,
    }
  }).filter(Boolean)

  return { points, edges }
})
</script>

<template>
  <svg
    :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
    class="h-full w-full"
    aria-hidden="true"
  >
    <g v-if="layout">
      <!-- Solid, crisp connections: node dots sit on top of the line ends. -->
      <line
        v-for="edge in layout.edges"
        :key="edge.key"
        :x1="edge.x1"
        :y1="edge.y1"
        :x2="edge.x2"
        :y2="edge.y2"
        :stroke="edge.related ? ACCENT : edge.color"
        :stroke-opacity="edge.related ? 0.5 : 0.85"
        :stroke-width="edge.related ? 1.1 : 1.6"
        stroke-linecap="round"
      />

      <!-- Bright rim + solid core, no glow or gradient. -->
      <g
        v-for="point in layout.points"
        :key="point.key"
        :transform="`translate(${point.x} ${point.y})`"
      >
        <circle :r="nodeRadius(point.node) + 1.8" :fill="CORE" />
        <circle :r="nodeRadius(point.node)" :fill="nodeColor(point.node)" />
      </g>
    </g>

    <!-- Empty state: a clean miniature of the brand mark. -->
    <g v-else>
      <g fill="none" :stroke="ACCENT" stroke-width="1.2" stroke-linejoin="round">
        <path d="M160 38 L206 64 L206 122 L160 148 L114 122 L114 64 Z" />
        <path
          d="M160 38 L160 93 M160 93 L114 64 M160 93 L206 64 M160 93 L114 122 M160 93 L206 122 M160 93 L160 148"
          stroke-opacity="0.45"
        />
      </g>
      <g :fill="ACCENT">
        <circle cx="160" cy="38" r="3.2" />
        <circle cx="206" cy="64" r="3.2" />
        <circle cx="206" cy="122" r="3.2" />
        <circle cx="160" cy="148" r="3.2" />
        <circle cx="114" cy="122" r="3.2" />
        <circle cx="114" cy="64" r="3.2" />
      </g>
      <circle cx="160" cy="93" r="6" :fill="CORE" />
      <circle cx="160" cy="93" r="3.4" :fill="ACCENT" />
    </g>
  </svg>
</template>
