// Automatic layout algorithms for the mind-map canvas. Each mutates node.x/y
// in place; the caller owns history capture and persistence.

export interface LayoutNode {
  id: number
  x: number
  y: number
}

export interface LayoutConnection {
  from: number
  to: number
  kind: string
}

function topicEdges(connections: LayoutConnection[] = []) {
  return connections.filter((edge) => edge?.kind === 'topic')
}

function hierarchyMaps(nodes: LayoutNode[], connections: LayoutConnection[] = []) {
  const children = new Map<number, number[]>()
  const parentOf = new Map<number, number>()

  for (const edge of topicEdges(connections)) {
    if (edge.from === edge.to) continue
    if (!parentOf.has(edge.to)) parentOf.set(edge.to, edge.from)
    if (!children.has(edge.from)) children.set(edge.from, [])
    children.get(edge.from)!.push(edge.to)
  }

  return { children, parentOf }
}

function hierarchyChildren(nodes: LayoutNode[], connections: LayoutConnection[] = []) {
  return hierarchyMaps(nodes, connections).children
}

function hierarchyRoots(nodes: LayoutNode[], connections: LayoutConnection[] = []) {
  const { parentOf } = hierarchyMaps(nodes, connections)
  const roots = nodes
    .filter((node) => !parentOf.has(node.id))
    .map((node) => node.id)
  return roots.length ? roots : [nodes[0]?.id ?? 0]
}

function subtreeWeight(id: number, children: Map<number, number[]>, seen = new Set<number>()): number {
  if (seen.has(id)) return 1
  seen.add(id)
  const kids = children.get(id) || []
  if (!kids.length) return 1
  return Math.max(
    1,
    kids.reduce((total, childId) => total + subtreeWeight(childId, children, seen), 0),
  )
}

function arrangeRadial(nodes: LayoutNode[], connections: LayoutConnection[] = []) {
  const children = hierarchyChildren(nodes, connections)
  const roots = hierarchyRoots(nodes, connections)
  const center = roots[0]
  const byId = new Map(nodes.map((node) => [node.id, node]))

  for (const node of nodes) {
    node.x = 0
    node.y = 0
  }
  const root = byId.get(center)
  if (root) {
    root.x = 0
    root.y = 0
  }

  let maxDepth = 1
  function placeWedge(parentId: number, startAngle: number, span: number, depth: number, seen: Set<number>) {
    const kids = (children.get(parentId) || []).filter((id) => !seen.has(id))
    if (!kids.length) return
    maxDepth = Math.max(maxDepth, depth)

    const weights = kids.map((id) => subtreeWeight(id, children, new Set(seen)))
    const total = weights.reduce((sum, weight) => sum + weight, 0)
    const radius = depth * 255
    let cursor = startAngle

    kids.forEach((childId, index) => {
      const childSpan = (span * weights[index]) / total
      const angle = cursor + childSpan / 2
      cursor += childSpan

      const node = byId.get(childId)
      if (node) {
        node.x = Math.round(Math.cos(angle) * radius)
        node.y = Math.round(Math.sin(angle) * radius)
      }
      seen.add(childId)
      placeWedge(childId, cursor - childSpan, childSpan, depth + 1, seen)
    })
  }

  const seen = new Set([center])
  placeWedge(center, -Math.PI / 2, Math.PI * 2, 1, seen)

  // Extra roots and nodes connected only by related links form a calm outer
  // ring, so they stay legible without ever overlapping the central topic.
  const orphans = nodes.filter((node) => !seen.has(node.id))
  const orphanRadius = (maxDepth + 1) * 230
  orphans.forEach((node, index) => {
    const angle = ((index + 0.5) / Math.max(orphans.length, 1)) * Math.PI * 2 - Math.PI / 2
    node.x = Math.round(Math.cos(angle) * orphanRadius)
    node.y = Math.round(Math.sin(angle) * orphanRadius)
  })
}

function arrangeBalanced(nodes: LayoutNode[], connections: LayoutConnection[] = []) {
  const children = hierarchyChildren(nodes, connections)
  const roots = hierarchyRoots(nodes, connections)
  const primary = roots[0]
  const extraRoots = roots.slice(1)
  const byId = new Map(nodes.map((node) => [node.id, node]))

  for (const node of nodes) {
    node.x = 0
    node.y = 0
  }
  const mainNode = byId.get(primary)
  if (mainNode) {
    mainNode.x = 0
    mainNode.y = 0
  }

  const rootKids = (children.get(primary) || []).concat(extraRoots)
  const right: number[] = []
  const left: number[] = []
  let rightWeight = 0
  let leftWeight = 0

  for (const id of rootKids) {
    const weight = subtreeWeight(id, children)
    if (rightWeight <= leftWeight) {
      right.push(id)
      rightWeight += weight
    } else {
      left.push(id)
      leftWeight += weight
    }
  }

  function placeBranch(ids: number[], side: 1 | -1, startX: number, startY: number, seen: Set<number>) {
    if (!ids.length) return
    const weights = ids.map((id) => subtreeWeight(id, children, new Set(seen)))
    const total = weights.reduce((sum, weight) => sum + weight, 0)
    const rowHeight = 130
    const bandHeight = Math.max(ids.length * rowHeight, total * rowHeight * 0.65)
    let cursor = startY - bandHeight / 2

    ids.forEach((id, index) => {
      const height = (bandHeight * weights[index]) / total
      const y = cursor + height / 2
      cursor += height
      if (seen.has(id)) return

      const node = byId.get(id)
      if (node) {
        node.x = Math.round(startX + side * 260)
        node.y = Math.round(y)
      }
      seen.add(id)
      placeBranch(
        (children.get(id) || []).filter((childId) => !seen.has(childId)),
        side,
        startX + side * 260,
        y,
        seen,
      )
    })
  }

  const seen = new Set([primary])
  placeBranch(right, 1, 0, 0, seen)
  placeBranch(left, -1, 0, 0, seen)

  const orphans = nodes.filter((node) => !seen.has(node.id))
  orphans.forEach((node, index) => {
    node.x = Math.round((index % 2 ? -1 : 1) * 260)
    node.y = Math.round(Math.floor(index / 2) * 130 - 120)
  })
}

function arrangeLayered(nodes: LayoutNode[], connections: LayoutConnection[] = []) {
  const ids = nodes.map((node) => node.id)
  const idSet = new Set(ids)
  const children = new Map(ids.map((id) => [id, [] as number[]]))
  const parents = new Map(ids.map((id) => [id, [] as number[]]))
  const indegree = new Map(ids.map((id) => [id, 0]))
  const seenEdges = new Set<string>()

  // Build the topic forest. Duplicate topic edges are ignored.
  for (const edge of topicEdges(connections)) {
    if (!idSet.has(edge.from) || !idSet.has(edge.to) || edge.from === edge.to)
      continue

    const key = `${edge.from}:${edge.to}`
    if (seenEdges.has(key)) continue
    seenEdges.add(key)

    children.get(edge.from)!.push(edge.to)
    parents.get(edge.to)!.push(edge.from)
    indegree.set(edge.to, (indegree.get(edge.to) || 0) + 1)
  }

  // Kahn's topological sort, also tracking each node's longest-path layer:
  // every child sits one row below its deepest parent.
  const level = new Map(ids.map((id) => [id, 0]))
  const queue = ids.filter((id) => (indegree.get(id) || 0) === 0)
  const order: number[] = []
  let head = 0

  while (head < queue.length) {
    const id = queue[head]!
    head += 1
    order.push(id)

    for (const childId of children.get(id) || []) {
      level.set(
        childId,
        Math.max((level.get(childId) || 0), (level.get(id) || 0) + 1),
      )

      const remaining = (indegree.get(childId) || 0) - 1
      indegree.set(childId, remaining)
      if (remaining === 0) queue.push(childId)
    }
  }

  // Defensive fallback for legacy data that still contains a cycle.
  const settled = new Set(order)
  const leftovers = ids.filter((id) => !settled.has(id))
  const fallbackLevel =
    order.reduce((max, id) => Math.max(max, level.get(id) || 0), 0) + 1
  leftovers.forEach((id) => level.set(id, fallbackLevel))

  const layers: number[][] = []
  for (const id of ids) {
    const row = level.get(id) || 0
    if (!layers[row]) layers[row] = []
    layers[row]!.push(id)
  }
  for (let row = 0; row < layers.length; row += 1) {
    if (!layers[row]) layers[row] = []
  }

  // Seed every row from the current horizontal order, preserving as much of
  // the user's arrangement as possible before reducing crossings.
  const byId = new Map(nodes.map((node) => [node.id, node]))
  layers.forEach((layer) =>
    layer.sort((a, b) => {
      const nodeA = byId.get(a)
      const nodeB = byId.get(b)
      return ((nodeA?.x ?? 0) - (nodeB?.x ?? 0)) || a - b
    }),
  )

  const indexInLayer = new Map<number, number>()

  function refreshIndexes() {
    layers.forEach((layer) =>
      layer.forEach((id, index) => indexInLayer.set(id, index)),
    )
  }

  function barycenter(id: number, neighbours: Map<number, number[]>): number | null {
    const positions = (neighbours.get(id) || [])
      .map((neighbourId) => indexInLayer.get(neighbourId))
      .filter((position) => position != null)

    if (!positions.length) return null
    return (
      positions.reduce((total, position) => total + position, 0) /
      positions.length
    )
  }

  function orderLayer(row: number, neighbours: Map<number, number[]>) {
    const scored = layers[row].map((id, index) => ({
      id,
      index,
      score: barycenter(id, neighbours),
    }))

    scored.sort((a, b) => {
      if (a.score == null && b.score == null) return a.index - b.index
      if (a.score == null) return 1
      if (b.score == null) return -1
      return a.score - b.score || a.index - b.index
    })

    layers[row] = scored.map((item) => item.id)
    layers[row].forEach((id, index) => indexInLayer.set(id, index))
  }

  refreshIndexes()

  // Alternate downward/upward sweeps, ordering first by parents and then by
  // children. This is the classic barycenter crossing-reduction heuristic.
  for (let sweep = 0; sweep < 4; sweep += 1) {
    if (sweep % 2 === 0) {
      for (let row = 1; row < layers.length; row += 1) {
        orderLayer(row, parents)
      }
    } else {
      for (let row = layers.length - 2; row >= 0; row -= 1) {
        orderLayer(row, children)
      }
    }
  }

  const columnWidth = 235
  const rowHeight = 165

  layers.forEach((layer, row) => {
    layer.forEach((id, index) => {
      const node = byId.get(id)
      if (!node) return
      node.x = (index - (layer.length - 1) / 2) * columnWidth
      node.y = row * rowHeight
    })
  })
}

export function arrangeGraph(
  nodes: LayoutNode[],
  connections: LayoutConnection[],
  mode = 'radial',
) {
  if (mode === 'balanced') arrangeBalanced(nodes, connections)
  else if (mode === 'layered') arrangeLayered(nodes, connections)
  else arrangeRadial(nodes, connections)
}
