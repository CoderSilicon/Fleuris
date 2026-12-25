// Pure canvas geometry helpers for the mind-map editor: label metrics,
// per-type node silhouettes, and cubic-Bézier connectors between nodes.

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

export function facingSide(from, to) {
  const dx = to.x - from.x
  const dy = to.y - from.y

  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left'
  return dy >= 0 ? 'bottom' : 'top'
}

export function rectanglePort(node, side, slide = 0) {
  // Edges anchor just outside the visible card bounds.
  const geom = nodeLabelGeom(node)
  const halfW = geom.box.width / 2 + 4
  const halfH = geom.box.height / 2 + 4
  const inset = 4

  if (side === 'right') {
    return { x: node.x + halfW, y: node.y + clamp(slide, -halfH + inset, halfH - inset), nx: 1, ny: 0 }
  }
  if (side === 'left') {
    return { x: node.x - halfW, y: node.y + clamp(slide, -halfH + inset, halfH - inset), nx: -1, ny: 0 }
  }
  if (side === 'bottom') {
    return { x: node.x + clamp(slide, -halfW + inset, halfW - inset), y: node.y + halfH, nx: 0, ny: 1 }
  }
  return { x: node.x + clamp(slide, -halfW + inset, halfW - inset), y: node.y - halfH, nx: 0, ny: -1 }
}

export function curveBetween(from, to, slide = 0) {
  const start = rectanglePort(from, facingSide(from, to), slide)
  const end = rectanglePort(to, facingSide(to, from), slide)
  const distance = Math.hypot(end.x - start.x, end.y - start.y) || 1
  const spread = clamp(distance * 0.45, 36, 185)

  const c1 = { x: start.x + start.nx * spread, y: start.y + start.ny * spread }
  const c2 = { x: end.x + end.nx * spread, y: end.y + end.ny * spread }

  return {
    start,
    end,
    c1,
    c2,
    path: `M ${start.x} ${start.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${end.x} ${end.y}`,
  }
}

// Estimated rendered width of the node's title text. Used to size the
// hover pill, the topic underline, and to center the label on the node.
function labelWidth(node) {
  const length = Math.min(String(node.title || '').trim().length, 22)
  return Math.max(28, length * 7.4)
}

// Geometry for the node label: title centered on the node's origin.
// `pill` hugs the content; `box` is the visible card — the pill inflated by
// generous mind-map padding.
export function nodeLabelGeom(node) {
  const w = labelWidth(node)
  const blockW = 18 + w + 18
  const x = -blockW / 2
  const pill = { x, y: -16, width: blockW, height: 32, rx: 10 }
  return {
    pill,
    box: {
      x: pill.x - 12,
      y: pill.y - 8,
      width: pill.width + 24,
      height: pill.height + 16,
    },
    textX: x + 18,
    lineX: x + 18,
    lineY: 12,
    lineW: w,
  }
}

// The node's silhouette encodes its type — no icons or dots needed:
//   Concept  -> calm rounded rectangle
//   Resource -> chamfered corners (document/slab feel)
//   Question -> full pill / stadium
//   Task     -> tight corners with a clipped top-right (ticket feel)
export function nodeBoxPath(node) {
  const b = nodeLabelGeom(node).box
  const { x, y, width: w, height: h } = b
  const right = x + w
  const bottom = y + h

  const roundedRect = (r) => [
    `M ${x + r} ${y}`,
    `H ${right - r}`,
    `Q ${right} ${y} ${right} ${y + r}`,
    `V ${bottom - r}`,
    `Q ${right} ${bottom} ${right - r} ${bottom}`,
    `H ${x + r}`,
    `Q ${x} ${bottom} ${x} ${bottom - r}`,
    `V ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    'Z',
  ].join(' ')

  switch (node.type) {
    case 'Resource': {
      const c = 9
      return [
        `M ${x + c} ${y}`,
        `L ${right - c} ${y}`,
        `L ${right} ${y + c}`,
        `L ${right} ${bottom - c}`,
        `L ${right - c} ${bottom}`,
        `L ${x + c} ${bottom}`,
        `L ${x} ${bottom - c}`,
        `L ${x} ${y + c}`,
        'Z',
      ].join(' ')
    }
    case 'Question': {
      const r = h / 2
      return [
        `M ${x + r} ${y}`,
        `H ${right - r}`,
        `A ${r} ${r} 0 0 1 ${right - r} ${bottom}`,
        `H ${x + r}`,
        `A ${r} ${r} 0 0 1 ${x + r} ${y}`,
        'Z',
      ].join(' ')
    }
    case 'Task': {
      const r = 4
      const c = 10
      return [
        `M ${x + r} ${y}`,
        `H ${right - c}`,
        `L ${right} ${y + c}`,
        `V ${bottom - r}`,
        `Q ${right} ${bottom} ${right - r} ${bottom}`,
        `H ${x + r}`,
        `Q ${x} ${bottom} ${x} ${bottom - r}`,
        `V ${y + r}`,
        `Q ${x} ${y} ${x + r} ${y}`,
        'Z',
      ].join(' ')
    }
    default:
      return roundedRect(12)
  }
}

// Point on a cubic Bézier at parameter t (0..1), used to place semantic edge
// labels along the connector.
export function bezierAt(curve, t) {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return {
    x: a * curve.start.x + b * curve.c1.x + c * curve.c2.x + d * curve.end.x,
    y: a * curve.start.y + b * curve.c1.y + c * curve.c2.y + d * curve.end.y,
  }
}

// The expand affordance sits at the top-right corner of the node's silhouette.
export function expandButtonPos(node) {
  const box = nodeLabelGeom(node).box
  return { x: box.x + box.width - 2, y: box.y + 2 }
}
