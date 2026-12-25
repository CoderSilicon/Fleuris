import {
  ref,
  reactive,
  computed,
  onMounted,
  onUnmounted,
  nextTick,
  watch,
} from "vue";
import { useRoute, useRouter } from "#imports";
import {
  buildDisintegrationGraph,
  buildNodeLink,
  downloadGraphFile,
  EDGE_LABELS,
  EDGE_LABEL_STYLE,
  NODE_TYPE_META as TYPE_META,
  nodeLinkToken,
  normalizeNodeKey,
  resolveNodeRef,
  slugify,
  uniqueNodeKey,
  uniqueSlug,
  wouldCreateTopicCycle,
} from "~/utils/graph";
import type { Graph, GraphNode, GraphConnection } from "~/utils/graph";
import {
  bezierAt,
  clamp,
  curveBetween,
  expandButtonPos,
  facingSide,
  nodeBoxPath,
  nodeLabelGeom,
  rectanglePort,
} from "~/utils/canvasGeometry";
import { arrangeGraph } from "~/utils/graphLayout";
import { renderMarkdown } from "~/utils/markdown";
import { useGraphs } from "~/composables/useGraphs";
import { useAuth } from "~/composables/useAuth";
import type { LocalUser } from "~/utils/auth";

export function useGraphEditor() {
  const route = useRoute();
  const router = useRouter();
  const { graphs, getGraph, importGraph, saveGraph, cloudStatus } = useGraphs();
  const { isCloud } = useAuth();

  const slug = computed(() => String(route.params.slug || ""));
  const graph = computed(() => getGraph(slug.value));
  const awaitingCloud = computed(
    () =>
      !graph.value &&
      isCloud.value &&
      cloudStatus.value !== "synced" &&
      cloudStatus.value !== "error",
  );

  const NODE_W = 192;
  const NODE_H = 66;

  // --- Graph data ---------------------------------------------------------
  const nodes = computed({
    get: () => graph.value?.nodes ?? [],
    set: (value: GraphNode[]) => {
      if (graph.value) graph.value.nodes = value;
    },
  });

  const connections = computed({
    get: () => graph.value?.connections ?? [],
    set: (value: GraphConnection[]) => {
      if (graph.value) graph.value.connections = value;
    },
  });

  const graphTitle = computed(() => graph.value?.title || "Untitled graph");
  const graphDescription = computed(() => graph.value?.description || "");
  const saveState = ref("saved");
  let saveTimer: ReturnType<typeof setTimeout> | null = null;

  // --- UI state -----------------------------------------------------------
  const selectedNodeId = ref<number | null>(null);
  const selectedNodeIds = ref<number[]>([]);
  const detailsNodeId = ref<number | null>(null);
  const isEditingDetails = ref(false);
  const editDraft = reactive({
    title: "",
    description: "",
    type: "Concept" as const,
    color: "",
  });

  // Click-vs-drag threshold; a completed drag suppresses the following dblclick.
  const CLICK_THRESHOLD = 4; // pixels
  let suppressDblClick = false;

  const searchQuery = ref("");
  const canvasRef = ref<HTMLElement | null>(null);

  const transform = reactive({ x: 0, y: 0, zoom: 1 });
  const isPanning = ref(false);
  const panStart = reactive({ x: 0, y: 0 });
  const dragState = ref<{
    node: GraphNode;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    clientX: number;
    clientY: number;
    moved: boolean;
    historyCaptured: boolean;
  } | null>(null);

  const connecting = reactive<{ active: boolean; sourceId: number | null }>({ active: false, sourceId: null });
  const pendingConnection = ref<{ fromId: number; toId: number } | null>(null);
  const pointerGraph = reactive({ x: 0, y: 0, visible: false });

  const contextMenu = reactive<{ open: boolean; nodeId: number | null; x: number; y: number }>({ open: false, nodeId: null, x: 0, y: 0 });
  const canvasMenu = reactive<{ open: boolean; x: number; y: number }>({ open: false, x: 0, y: 0 });
  const edgeMenu = reactive<{ open: boolean; edgeId: number | null; x: number; y: number }>({ open: false, edgeId: null, x: 0, y: 0 });
  const selectedEdgeId = ref<number | null>(null);
  const hoveredEdgeId = ref<number | null>(null);
  const shortcutsOpen = ref(false);
  const layoutMenuOpen = ref(false);


  // Canvas-only branch exploration state (independent of the outline sidebar).
  const collapsedNodeIds = ref<number[]>([]);
  const focusedBranchId = ref<number | null>(null);
  const expandedNodeId = ref<number | null>(null);
  const layoutMode = ref<"radial" | "balanced" | "layered">("radial");
  const showEdgeLabels = ref(true);

  // Per-graph editing history (undo / redo).
  const undoStack = ref<string[]>([]);
  const redoStack = ref<string[]>([]);
  const MAX_HISTORY = 60;

  const SIDEBAR_STORAGE_KEY = "fleuris.workspace.sidebar-collapsed.v1";
  const sidebarCollapsed = ref(false);

  const disintegrateTarget = ref<GraphNode | null>(null);
  const disintegrating = ref(false);
  const disintegrateError = ref("");
  const disintegrateTitleRef = ref<HTMLElement | null>(null);
  const disintegrateForm = reactive({
    title: "",
    slug: "",
    description: "",
    includeDescendants: true,
    includeRelated: true,
    removeFromSource: false,
    downloadFile: true,
    openAfter: true,
  });

  const toast = ref("");
  let toastTimer: ReturnType<typeof setTimeout> | null = null;

  const isEditingGraphTitle = ref(false);
  const graphTitleDraft = ref("");
  const titleInputRef = ref<HTMLElement | null>(null);
  const editTitleRef = ref<HTMLElement | null>(null);

  // --- Lookups ------------------------------------------------------------
  const nodeById = computed(
    () => new Map(nodes.value.map((node) => [node.id, node])),
  );

  const degreeMap = computed(() => {
    const counts = new Map<number, number>();

    for (const connection of connections.value) {
      counts.set(connection.from, (counts.get(connection.from) || 0) + 1);
      counts.set(connection.to, (counts.get(connection.to) || 0) + 1);
    }

    return counts;
  });

  const parentTopicEdgeByChild = computed(() => {
    const parents = new Map<number, GraphConnection>();

    for (const connection of connections.value) {
      if (connection.kind !== "topic") continue;
      if (!parents.has(connection.to)) parents.set(connection.to, connection);
    }

    return parents;
  });

  const topicSets = computed(() => {
    const hasParent = new Set<number>();
    const hasChild = new Set<number>();

    for (const connection of connections.value) {
      if (connection.kind !== "topic") continue;
      hasChild.add(connection.from);
      hasParent.add(connection.to);
    }

    return { hasParent, hasChild };
  });

  function getNodeById(id: number): GraphNode | null {
    return nodeById.value.get(id) || null;
  }

  /**
   * `selectedNodeId` is the primary node (details, delete shortcut, etc.).
   * `selectedNodeIds` keeps the shift-clicked set so two nodes can be connected
   * without entering connect mode first.
   */
  function setSelection(ids: number[] = []): void {
    const validIds = [...new Set(ids.filter((id) => getNodeById(id)))];

    selectedNodeIds.value = validIds;
    selectedNodeId.value = validIds.length
      ? validIds[validIds.length - 1]
      : null;
    selectedEdgeId.value = null;
  }

  function selectNodeViaClick(node: GraphNode): void {
    if (!node) return;
    // Single click only selects the node; it never opens it.
    setSelection([node.id]);
  }

  function toggleShiftSelection(node: GraphNode): void {
    const ids = [...selectedNodeIds.value];
    const index = ids.indexOf(node.id);

    if (index === -1) ids.push(node.id);
    else ids.splice(index, 1);

    setSelection(ids);
    closeDetails();

    if (ids.length >= 2)
      showToast(`${ids.length} nodes selected — press C to connect`);
    else if (ids.length === 1)
      showToast("1 node selected — shift-click another");
    else showToast("Selection cleared");
  }

  function nextNodeId(): number {
    return (
      nodes.value.reduce(
        (max, node) => Math.max(max, Number(node.id) || 0),
        0,
      ) + 1
    );
  }

  function nextEdgeId(): number {
    return (
      connections.value.reduce(
        (max, edge) => Math.max(max, Number(edge.id) || 0),
        0,
      ) + 1
    );
  }

  function typeColor(type: string): string {
    return (TYPE_META as Record<string, { color: string }>)[type]?.color || TYPE_META.Concept.color;
  }

  // A node's accent: the user's custom hex color, or the type's default.
  function nodeAccent(node: GraphNode | null | undefined): string {
    return node?.color || typeColor(node?.type);
  }

  function truncate(text: string | null | undefined, max = 20): string {
    if (!text) return "";
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
  }

  function degree(nodeId: number): number {
    return degreeMap.value.get(nodeId) || 0;
  }

  function isTopLevelTopic(node: GraphNode): boolean {
    const { hasParent, hasChild } = topicSets.value;
    return !hasParent.has(node.id) && hasChild.has(node.id);
  }

  function getMainTopic(nodeId: number): { edge: GraphConnection; node: GraphNode } | null {
    const edge = parentTopicEdgeByChild.value.get(nodeId);
    if (!edge) return null;
    const node = getNodeById(edge.from);
    return node ? { edge, node } : null;
  }

  function getAttachments(nodeId: number): {
    edgeId: number;
    node: GraphNode;
    relation: string;
    kind: string;
  }[] {
    const mainEdge = parentTopicEdgeByChild.value.get(nodeId);
    return connections.value
      .filter((c) => c !== mainEdge && (c.from === nodeId || c.to === nodeId))
      .map((c) => {
        const otherId = c.from === nodeId ? c.to : c.from;
        const node = getNodeById(otherId);
        if (!node) return null;

        let relation = "Related";
        if (c.kind === "topic")
          relation = c.from === nodeId ? "Subtopic" : "Main topic";

        return { edgeId: c.id, node, relation, kind: c.kind };
      })
      .filter(Boolean) as {
    edgeId: number;
    node: GraphNode;
    relation: string;
    kind: string;
  }[];
  }

  // --- Derived state ------------------------------------------------------
  const selectedNode = computed(() => getNodeById(selectedNodeId.value ?? 0));
  const detailsNode = computed(() => getNodeById(detailsNodeId.value ?? 0));
  const detailsMainTopic = computed(() =>
    detailsNode.value ? getMainTopic(detailsNode.value.id) : null,
  );
  const detailsAttachments = computed(() =>
    detailsNode.value ? getAttachments(detailsNode.value.id) : [],
  );
  const detailsConnectionCount = computed(
    () => detailsAttachments.value.length + (detailsMainTopic.value ? 1 : 0),
  );

  const contextNode = computed(() => getNodeById(contextMenu.nodeId ?? 0));
  const contextConnections = computed(() =>
    contextNode.value ? getAttachments(contextNode.value.id) : [],
  );
  const connectSourceNode = computed(() => getNodeById(connecting.sourceId ?? 0));
  const pendingNodes = computed(() => {
    if (!pendingConnection.value) return null;
    const from = getNodeById(pendingConnection.value.fromId);
    const to = getNodeById(pendingConnection.value.toId);
    return from && to ? { from, to } : null;
  });

  const edgeMenuEdge = computed(() => {
    const edge = connections.value.find((c) => c.id === edgeMenu.edgeId);
    if (!edge) return null;
    const from = getNodeById(edge.from);
    const to = getNodeById(edge.to);
    return from && to ? { edge, from, to } : null;
  });

  const focusNodeId = computed(() => {
    if (contextMenu.open) return contextMenu.nodeId;
    if (detailsNodeId.value != null) return detailsNodeId.value;
    if (connecting.sourceId != null) return connecting.sourceId;
    return selectedNodeId.value;
  });

  const filteredNodes = computed(() => {
    const query = searchQuery.value.trim().toLowerCase();
    if (!query) return nodes.value;
    return nodes.value.filter((n) =>
      `${n.title} ${n.description} ${n.type}`.toLowerCase().includes(query),
    );
  });

  const disintegrateSlugPreview = computed(() => {
    const base =
      slugify(disintegrateForm.slug || disintegrateForm.title) || "new-graph";
    return uniqueSlug(
      base,
      graphs.value.map((item) => item.slug),
    );
  });

  const disintegratePreview = computed(() => {
    if (!disintegrateTarget.value || !graph.value) return null;

    try {
      return buildDisintegrationGraph(
        graph.value,
        disintegrateTarget.value.id,
        {
          title: disintegrateForm.title,
          slug: disintegrateSlugPreview.value,
          description: disintegrateForm.description,
          includeDescendants: disintegrateForm.includeDescendants,
          includeRelated: disintegrateForm.includeRelated,
        },
      );
    } catch {
      return null;
    }
  });

  // --- Branch exploration ---------------------------------------------------
  const topicChildren = computed(() => {
    const map = new Map<number, number[]>();
    for (const edge of connections.value) {
      if (edge.kind !== "topic") continue;
      if (!map.has(edge.from)) map.set(edge.from, []);
      map.get(edge.from)!.push(edge.to);
    }
    return map;
  });

  function getDescendantIds(rootId: number, { includeRoot = false } = {}): Set<number> {
    const result = includeRoot ? new Set([rootId]) : new Set();
    const queue = [...(topicChildren.value.get(rootId) || [])];
    while (queue.length) {
      const id = queue.shift()!;
      if (result.has(id)) continue;
      result.add(id);
      for (const child of topicChildren.value.get(id) || []) queue.push(child);
    }
    return result;
  }

  const collapsedSet = computed(() => new Set(collapsedNodeIds.value));

  const visibleNodeIds = computed(() => {
    const allIds = nodes.value.map((node) => node.id);
    if (focusedBranchId.value != null && getNodeById(focusedBranchId.value)) {
      return getDescendantIds(focusedBranchId.value, { includeRoot: true });
    }

    const hidden = new Set<number>();
    for (const id of collapsedNodeIds.value) {
      for (const childId of getDescendantIds(id)) hidden.add(childId);
    }
    return new Set(allIds.filter((id) => !hidden.has(id)));
  });

  const visibleNodes = computed(() =>
    nodes.value.filter((node) => visibleNodeIds.value.has(node.id)),
  );

  const visibleConnections = computed(() =>
    connections.value.filter(
      (edge) =>
        visibleNodeIds.value.has(edge.from) && visibleNodeIds.value.has(edge.to),
    ),
  );

  const expandedNode = computed(() => getNodeById(expandedNodeId.value ?? 0));
  const focusedBranchNode = computed(() => getNodeById(focusedBranchId.value ?? 0));
  const canUndo = computed(() => undoStack.value.length > 0);
  const canRedo = computed(() => redoStack.value.length > 0);

  function isCollapsed(nodeId: number): boolean {
    return collapsedSet.value.has(nodeId);
  }

  function topicChildCount(nodeId: number): number {
    return (topicChildren.value.get(nodeId) || []).length;
  }

  function toggleCollapse(nodeId: number): void {
    if (collapsedSet.value.has(nodeId)) {
      collapsedNodeIds.value = collapsedNodeIds.value.filter(
        (id) => id !== nodeId,
      );
    } else {
      if (!(topicChildren.value.get(nodeId) || []).length) return;
      collapsedNodeIds.value = [...collapsedNodeIds.value, nodeId];
      if (focusedBranchId.value != null && focusedBranchId.value !== nodeId) {
        const descendants = getDescendantIds(nodeId);
        if (descendants.has(focusedBranchId.value)) focusedBranchId.value = null;
      }
    }
    closeMenus();
  }

  function focusBranch(nodeId: number): void {
    if (!getNodeById(nodeId)) return;
    focusedBranchId.value = nodeId;
    const included = getDescendantIds(nodeId, { includeRoot: true });
    collapsedNodeIds.value = collapsedNodeIds.value.filter(
      (id) => !included.has(id),
    );
    closeMenus();
    nextTick(fitView);
    showToast(`Focused on “${truncate(getNodeById(nodeId)?.title, 22)}”`);
  }

  function clearBranchFocus(): void {
    if (focusedBranchId.value == null) return;
    focusedBranchId.value = null;
    nextTick(fitView);
    showToast("Showing the full mind map");
  }

  function openExpandedNode(node: GraphNode | null): void {
    if (!node) return;
    setSelection([node.id]);
    expandedNodeId.value = node.id;
    closeMenus();
  }

  function closeExpandedNode(): void {
    expandedNodeId.value = null;
  }

  // --- Undo / redo --------------------------------------------------------
  function historyState(): string | null {
    const source = graph.value;
    if (!source) return null;
    return JSON.stringify({
      title: source.title,
      description: source.description,
      nodes: source.nodes,
      connections: source.connections,
    });
  }

  function captureHistory(): void {
    const state = historyState();
    if (!state) return;
    undoStack.value = [...undoStack.value.slice(-(MAX_HISTORY - 1)), state];
    redoStack.value = [];
  }

  function applyHistoryState(state: string): void {
    if (!graph.value || !state) return;
    const parsed = JSON.parse(state);
    graph.value.title = parsed.title;
    graph.value.description = parsed.description;
    graph.value.nodes = parsed.nodes;
    graph.value.connections = parsed.connections;

    const validIds = new Set(parsed.nodes.map((node: { id: number }) => node.id));
    setSelection(selectedNodeIds.value.filter((id) => validIds.has(id)));
    if (detailsNodeId.value != null && !validIds.has(detailsNodeId.value))
      closeDetails();
    if (expandedNodeId.value != null && !validIds.has(expandedNodeId.value))
      closeExpandedNode();
    if (focusedBranchId.value != null && !validIds.has(focusedBranchId.value))
      focusedBranchId.value = null;
    collapsedNodeIds.value = collapsedNodeIds.value.filter((id) =>
      validIds.has(id),
    );
    scheduleSave();
  }

  function undo(): void {
    if (!undoStack.value.length) return;
    const current = historyState();
    const previous = undoStack.value[undoStack.value.length - 1];
    undoStack.value = undoStack.value.slice(0, -1);
    if (current) redoStack.value = [...redoStack.value.slice(-(MAX_HISTORY - 1)), current];
    applyHistoryState(previous);
    showToast("Undone");
  }

  function redo(): void {
    if (!redoStack.value.length) return;
    const current = historyState();
    const next = redoStack.value[redoStack.value.length - 1];
    redoStack.value = redoStack.value.slice(0, -1);
    if (current) undoStack.value = [...undoStack.value.slice(-(MAX_HISTORY - 1)), current];
    applyHistoryState(next);
    showToast("Redone");
  }

  // --- Graph geometry -----------------------------------------------------
  function connectionPairKey(edge: GraphConnection): string {
    return edge.from <= edge.to
      ? `${edge.from}:${edge.to}`
      : `${edge.to}:${edge.from}`;
  }

  // Edges that share a pair of nodes (for example a topic edge plus a related
  // edge) are shifted sideways so they remain individually readable.
  const parallelOffsets = computed(() => {
    const groups = new Map<string, GraphConnection[]>();

    for (const edge of visibleConnections.value) {
      const key = connectionPairKey(edge);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(edge);
    }

    const offsets = new Map<number, number>();

    for (const group of groups.values()) {
      group.sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === "topic" ? -1 : 1;
        return (Number(a.id) || 0) - (Number(b.id) || 0);
      });

      const spacing = 24;
      group.forEach((edge, index) => {
        offsets.set(edge.id, (index - (group.length - 1) / 2) * spacing);
      });
    }

    return offsets;
  });

  function edgeActive(edge: GraphConnection): boolean {
    return (
      focusNodeId.value != null &&
      (edge.from === focusNodeId.value || edge.to === focusNodeId.value)
    );
  }

  const renderedConnections = computed(() => {
    const offsets = parallelOffsets.value;

    return visibleConnections.value
      .map((edge) => {
        const from = getNodeById(edge.from);
        const to = getNodeById(edge.to);
        if (!from || !to) return null;

        const curve = curveBetween(from, to, offsets.get(edge.id) || 0);
        const active = edgeActive(edge);
        const highlighted =
          hoveredEdgeId.value === edge.id || selectedEdgeId.value === edge.id;

        // Every connector is the same quiet stroke — hierarchy comes from
        // the tree layout and labels, not from per-edge colors or arrows.
        const baseOpacity = active
          ? 0.9
          : focusNodeId.value != null
            ? 0.18
            : edge.kind === "topic"
              ? 0.4
              : 0.26;
        const opacity = highlighted ? Math.min(0.95, baseOpacity + 0.4) : baseOpacity;

        const labelPos = edge.label && (showEdgeLabels.value || highlighted)
          ? bezierAt(curve, 0.5)
          : null;

        return {
          id: edge.id,
          label: edge.label || null,
          path: curve.path,
          labelPos,
          labelWidth: edge.label ? edge.label.length * 5.6 + 16 : 0,
          color: "#A8B9FF",
          width: highlighted ? 2 : 1.3,
          opacity,
          highlighted,
        };
      })
      .filter(Boolean);
  });

  const connectPreview = computed(() => {
    if (
      !connecting.active ||
      connecting.sourceId == null ||
      !pointerGraph.visible
    )
      return null;

    const source = getNodeById(connecting.sourceId);
    if (!source) return null;

    const target = { x: pointerGraph.x, y: pointerGraph.y };
    const start = rectanglePort(source, facingSide(source, target), 0);
    const dx = target.x - start.x;
    const dy = target.y - start.y;
    const distance = Math.hypot(dx, dy) || 1;
    const spread = clamp(distance * 0.42, 20, 140);
    const ux = dx / distance;
    const uy = dy / distance;
    const c1 = {
      x: start.x + start.nx * spread,
      y: start.y + start.ny * spread,
    };
    const c2 = { x: target.x - ux * spread, y: target.y - uy * spread };

    return {
      path: `M ${start.x} ${start.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${target.x} ${target.y}`,
      x: target.x,
      y: target.y,
    };
  });

  function isNodeSelected(node: GraphNode): boolean {
    return selectedNodeIds.value.includes(node.id);
  }

  function isPrimaryNode(node: GraphNode): boolean {
    return (
      selectedNodeId.value === node.id ||
      detailsNodeId.value === node.id ||
      connecting.sourceId === node.id ||
      (contextMenu.open && contextMenu.nodeId === node.id)
    );
  }

  function isNodeEmphasized(node: GraphNode): boolean {
    return isNodeSelected(node) || isPrimaryNode(node);
  }

  // --- Canvas transform ---------------------------------------------------

  function canvasRect(): DOMRect | null {
    return canvasRef.value ? canvasRef.value.getBoundingClientRect() : null;
  }

  function graphPoint(clientX: number, clientY: number): { x: number; y: number } {
    const rect = canvasRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - transform.x) / transform.zoom,
      y: (clientY - rect.top - transform.y) / transform.zoom,
    };
  }

  function canvasCenterPoint(): { x: number; y: number } {
    const rect = canvasRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (rect.width / 2 - transform.x) / transform.zoom,
      y: (rect.height / 2 - transform.y) / transform.zoom,
    };
  }

  function applyZoom(nextZoom: number, pivotX: number, pivotY: number): void {
    const newZoom = clamp(nextZoom, 0.3, 2.2);
    transform.x = pivotX - (pivotX - transform.x) * (newZoom / transform.zoom);
    transform.y = pivotY - (pivotY - transform.y) * (newZoom / transform.zoom);
    transform.zoom = newZoom;
  }

  function handleWheel(event: WheelEvent): void {
    const rect = canvasRect();
    if (!rect) return;
    const factor = event.deltaY < 0 ? 1.08 : 0.92;
    applyZoom(
      transform.zoom * factor,
      event.clientX - rect.left,
      event.clientY - rect.top,
    );
  }

  function zoomBy(amount: number): void {
    const rect = canvasRect();
    if (!rect) return;
    applyZoom(transform.zoom + amount, rect.width / 2, rect.height / 2);
  }

  function fitView(): void {
    const rect = canvasRect();
    const shown = visibleNodes.value;
    if (!rect || !shown.length) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const node of shown) {
      const box = nodeLabelGeom(node).box;
      minX = Math.min(minX, node.x + box.x);
      maxX = Math.max(maxX, node.x + box.x + box.width);
      minY = Math.min(minY, node.y + box.y);
      maxY = Math.max(maxY, node.y + box.y + box.height);
    }

    const pad = 120;
    const availableW = Math.max(rect.width - pad * 2, 100);
    const availableH = Math.max(rect.height - pad * 2, 100);
    const graphW = Math.max(maxX - minX, NODE_W);
    const graphH = Math.max(maxY - minY, NODE_H);
    const zoom = clamp(
      Math.min(availableW / graphW, availableH / graphH),
      0.35,
      1.35,
    );

    transform.zoom = zoom;
    transform.x = rect.width / 2 - ((minX + maxX) / 2) * zoom;
    transform.y = rect.height / 2 - ((minY + maxY) / 2) * zoom;
  }

  // --- Pan & node drag ----------------------------------------------------
  function onCanvasPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    if (event.target?.closest?.("[data-node]")) return;
    // Click on empty space — deselect any selected node
    setSelection([]);
    closeMenus();
    isPanning.value = true;
    panStart.x = event.clientX - transform.x;
    panStart.y = event.clientY - transform.y;
    window.addEventListener("pointermove", onPanMove);
    window.addEventListener("pointerup", stopPan);
    window.addEventListener("pointercancel", stopPan);
  }

  function onPanMove(event: PointerEvent): void {
    if (!isPanning.value) return;
    transform.x = event.clientX - panStart.x;
    transform.y = event.clientY - panStart.y;
  }

  function stopPan(): void {
    isPanning.value = false;
    window.removeEventListener("pointermove", onPanMove);
    window.removeEventListener("pointerup", stopPan);
    window.removeEventListener("pointercancel", stopPan);
  }

  function onCanvasPointerMove(event: PointerEvent): void {
    if (!connecting.active || connecting.sourceId == null) return;

    const point = graphPoint(event.clientX, event.clientY);
    pointerGraph.x = point.x;
    pointerGraph.y = point.y;
    pointerGraph.visible = true;
  }
  function startNodeDrag(node: GraphNode, event: PointerEvent): void {
    if (event.button !== 0) return;
    event.stopPropagation();
    closeMenus();

    if (event.shiftKey) {
      if (connecting.active) cancelConnect();
      toggleShiftSelection(node);
      return;
    }

    const point = graphPoint(event.clientX, event.clientY);
    dragState.value = {
      node,
      startX: point.x,
      startY: point.y,
      originX: node.x,
      originY: node.y,
      clientX: event.clientX,
      clientY: event.clientY,
      moved: false,
      historyCaptured: false,
    };

    window.addEventListener("pointermove", onNodeDragMove);
    window.addEventListener("pointerup", stopNodeDrag);
    window.addEventListener("pointercancel", stopNodeDrag);
  }

  function onNodeDragMove(event: PointerEvent): void {
    const state = dragState.value;
    if (!state) return;

    if (!state.moved) {
      if (
        Math.hypot(
          event.clientX - state.clientX,
          event.clientY - state.clientY,
        ) <= CLICK_THRESHOLD
      )
        return;
      state.moved = true;
      if (!state.historyCaptured) {
        captureHistory();
        state.historyCaptured = true;
      }
    }

    const point = graphPoint(event.clientX, event.clientY);
    state.node.x = state.originX + (point.x - state.startX);
    state.node.y = state.originY + (point.y - state.startY);
  }

  function stopNodeDrag(): void {
    const state = dragState.value;
    dragState.value = null;
    window.removeEventListener("pointermove", onNodeDragMove);
    window.removeEventListener("pointerup", stopNodeDrag);
    window.removeEventListener("pointercancel", stopNodeDrag);

    suppressDblClick = !!state?.moved;
    if (state?.moved) scheduleSave();
    if (!state || state.moved) return;

    const node = getNodeById(state.node.id);
    if (!node) return;

    if (connecting.active) activateNode(node);
    else selectNodeViaClick(node);
  }

  function onNodeDoubleClick(node: GraphNode): void {
    if (suppressDblClick || connecting.active || pendingConnection.value)
      return;
    openDetails(node);
  }

  // --- Selecting, popup & editing -----------------------------------------
  function openDetails(node: GraphNode): void {
    if (!node) return;
    if (connecting.active || connecting.sourceId != null) cancelConnect();
    setSelection([node.id]);
    detailsNodeId.value = node.id;
    isEditingDetails.value = false;
    closeMenus();
  }

  function closeDetails(): void {
    detailsNodeId.value = null;
    isEditingDetails.value = false;
  }

  function openNodeRef(ref: string): void {
    const node = resolveNodeRef(nodes.value, ref);
    if (!node) {
      showToast(`Missing node link: ${String(ref || "").trim() || "unknown"}`);
      return;
    }
    openDetails(node);
  }

  function handleDescriptionClick(event: MouseEvent): void {
    const anchor = event?.target?.closest?.("a[data-node-link]");
    if (!anchor) return;
    event.preventDefault();
    const ref = anchor.getAttribute("data-node-link");
    if (ref) openNodeRef(ref);
  }

  async function copyNodeLink(node = detailsNode.value): Promise<void> {
    const target = node || detailsNode.value;
    if (!target) return;
    const token = nodeLinkToken(target);
    const text = buildNodeLink(target);
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(`Copied link ${text}`);
        return;
      }
    } catch {
      // fall through to visible fallback
    }
    showToast(`Link: ${text}`);
  }

  function beginEdit(options: { skipHistory?: boolean } = {}): void {
    const node = detailsNode.value;
    if (!node) return;
    if (!options.skipHistory) captureHistory();
    editDraft.title = node.title;
    editDraft.description = node.description;
    editDraft.type = node.type;
    editDraft.color = node.color || "";
    isEditingDetails.value = true;
    nextTick(() => {
      editTitleRef.value?.focus();
      editTitleRef.value?.select();
    });
  }

  function cancelEdit(): void {
    isEditingDetails.value = false;
  }

  function saveEdit(): void {
    const node = detailsNode.value;
    if (!node) return;
    const color = normalizeHexColor(editDraft.color);
    if (editDraft.color.trim() && !color) {
      showToast("Invalid color — use a hex value like #A8B9FF");
      return;
    }
    node.title = editDraft.title.trim() || "Untitled node";
    node.description = editDraft.description.trim();
    node.type = editDraft.type;
    node.color = color;
    isEditingDetails.value = false;
    scheduleSave();
    showToast("Node updated");
  }

  // --- Node creation & deletion -------------------------------------------
  function nextNodeKey(base: string): string {
    return uniqueNodeKey(base, nodes.value.map((n) => n.key), `node-${nextNodeId()}`)
  }

  function createNodeAt(point: { x: number; y: number }): void {
    const node = {
      id: nextNodeId(),
      key: nextNodeKey("untitled-node"),
      title: "Untitled node",
      description: "",
      type: "Concept",
      color: null,
      x: point.x,
      y: point.y,
    };
    captureHistory();
    nodes.value.push(node);
    scheduleSave();
    openDetails(node);
    beginEdit({ skipHistory: true });
    showToast("Node added");
  }

  function addNodeAtCenter(): void {
    const center = canvasCenterPoint();
    const offset = (nodes.value.length % 4) * 18;
    createNodeAt({ x: center.x + offset, y: center.y + offset });
  }

  function addNodeAt(clientX: number, clientY: number): void {
    createNodeAt(graphPoint(clientX, clientY));
    closeMenus();
  }

  function deleteNode(nodeId: number, options: { skipHistory?: boolean; silent?: boolean } = {}): void {
    const node = getNodeById(nodeId);
    if (!node) return;

    if (!options.skipHistory) captureHistory();
    nodes.value = nodes.value.filter((n) => n.id !== nodeId);
    connections.value = connections.value.filter(
      (c) => c.from !== nodeId && c.to !== nodeId,
    );

    if (
      selectedNodeId.value === nodeId ||
      selectedNodeIds.value.includes(nodeId)
    ) {
      setSelection(selectedNodeIds.value.filter((id) => id !== nodeId));
    }
    if (detailsNodeId.value === nodeId) closeDetails();
    if (contextMenu.nodeId === nodeId) closeMenus();
    if (connecting.sourceId === nodeId) connecting.sourceId = null;
    if (
      pendingConnection.value &&
      (pendingConnection.value.fromId === nodeId ||
        pendingConnection.value.toId === nodeId)
    ) {
      pendingConnection.value = null;
      cancelConnect();
    }

    scheduleSave();
    if (!options.silent) showToast(`Deleted “${truncate(node.title, 22)}”`);
  }

  function deleteSelectedNodes(): void {
    const ids = [
      ...new Set([
        ...selectedNodeIds.value,
        ...(selectedNodeId.value != null ? [selectedNodeId.value] : []),
      ]),
    ].filter((id) => getNodeById(id));

    if (!ids.length) return;

    captureHistory();
    ids.forEach((id) => deleteNode(id, { silent: true, skipHistory: true }));
    showToast(`Deleted ${ids.length} node${ids.length === 1 ? "" : "s"}`);
  }

  function duplicateNode(node: GraphNode, options: { offset?: number; silent?: boolean; skipHistory?: boolean } = {}): GraphNode | null {
    if (!node) return null;
    if (!options.skipHistory) captureHistory();
    const offset = options.offset || 1;
    const title = `${node.title} copy`;
    const copy = {
      ...node,
      id: nextNodeId(),
      key: nextNodeKey(title),
      title,
      x: node.x + 48 * offset,
      y: node.y + 48 * offset,
    };
    nodes.value.push(copy);

    const parent = getMainTopic(node.id);
    if (parent) {
      connections.value.push({
        id: nextEdgeId(),
        from: parent.node.id,
        to: copy.id,
        kind: "topic",
      });
    }

    scheduleSave();
    setSelection([copy.id]);
    closeMenus();
    if (!options.silent) showToast("Node duplicated");
    return copy;
  }

  function duplicateSelectedNodes(): void {
    const ids = selectedNodeIds.value.length
      ? [...selectedNodeIds.value]
      : selectedNodeId.value != null
        ? [selectedNodeId.value]
        : [];

    const originals = ids.map((id) => getNodeById(id)).filter(Boolean);
    if (!originals.length) return;

    captureHistory();
    const copies = originals.map((node, index) =>
      duplicateNode(node!, {
        silent: true,
        skipHistory: true,
        offset: index + 1,
      }),
    );

    setSelection(copies.map((copy) => copy!.id));
    showToast(
      copies.length === 1
        ? "Node duplicated"
        : `${copies.length} nodes duplicated`,
    );
  }

  function setNodeType(node: GraphNode, type: string): void {
    if (!node) return;
    captureHistory();
    node.type = type;
    scheduleSave();
    closeMenus();
    showToast(`Type set to ${type}`);
  }

  function detachMainTopic(nodeId: number): void {
    const main = getMainTopic(nodeId);
    if (!main) return;
    captureHistory();
    connections.value = connections.value.filter((c) => c.id !== main.edge.id);
    scheduleSave();
    closeMenus();
    showToast("Detached from main topic");
  }

  // --- Connections --------------------------------------------------------
  function pairConnection(a: number, b: number): GraphConnection | undefined {
    return connections.value.find(
      (c) => (c.from === a && c.to === b) || (c.from === b && c.to === a),
    );
  }

  function startConnect(sourceId: number | null = null): void {
    closeDetails();
    closeMenus();
    pendingConnection.value = null;
    connecting.active = true;
    connecting.sourceId = sourceId;
    pointerGraph.visible = false;
  }

  function cancelConnect(): void {
    connecting.active = false;
    connecting.sourceId = null;
    pendingConnection.value = null;
    pointerGraph.visible = false;
  }

  function toggleConnect(): void {
    if (pendingConnection.value) return;

    if (connecting.active) {
      cancelConnect();
      return;
    }

    const selected = selectedNodeIds.value.filter((id) => getNodeById(id));

    if (selected.length >= 2) {
      pendingConnection.value = { fromId: selected[0], toId: selected[1] };
      connecting.active = false;
      connecting.sourceId = null;
      pointerGraph.visible = false;
      closeDetails();
      closeMenus();
      return;
    }

    if (selected.length === 1) {
      startConnect(selected[0]);
      showToast("Now click another node to connect");
      return;
    }

    startConnect();
  }

  function activateNode(node: GraphNode): void {
    if (connecting.active) {
      if (connecting.sourceId == null) {
        connecting.sourceId = node.id;
        return;
      }
      if (connecting.sourceId === node.id) return;

      pendingConnection.value = { fromId: connecting.sourceId, toId: node.id };
      connecting.active = false;
      connecting.sourceId = null;
      pointerGraph.visible = false;
      return;
    }

    openDetails(node);
  }

  function setSubtopic(childId: number, parentId: number): void {
    const child = getNodeById(childId);
    const parent = getNodeById(parentId);
    if (!child || !parent || childId === parentId) return;

    // Ignore the pair being reassigned; every other topic edge still matters.
    const withoutPair = connections.value.filter(
      (c) =>
        !(
          c.kind === "topic" &&
          ((c.from === childId && c.to === parentId) ||
            (c.from === parentId && c.to === childId))
        ),
    );

    if (wouldCreateTopicCycle(withoutPair, parentId, childId)) {
      showToast(
        `That would create a loop — “${truncate(parent.title, 18)}” is already inside “${truncate(child.title, 18)}”`,
      );
      return;
    }

    const existingTopic = connections.value.find(
      (c) =>
        c.kind === "topic" &&
        ((c.from === parentId && c.to === childId) ||
          (c.from === childId && c.to === parentId)),
    );

    captureHistory();
    let keepId = existingTopic?.id;

    if (existingTopic) {
      existingTopic.from = parentId;
      existingTopic.to = childId;
    } else {
      keepId = nextEdgeId();
      connections.value.push({
        id: keepId,
        from: parentId,
        to: childId,
        kind: "topic",
      });
    }

    connections.value = connections.value.filter(
      (c) => c.id === keepId || !(c.kind === "topic" && c.to === childId),
    );
    scheduleSave();

    showToast(
      `“${truncate(child.title, 18)}” is now under “${truncate(parent.title, 18)}”`,
    );
  }

  function completeConnection(mode: string, label: string | null = null): void {
    const pending = pendingConnection.value;
    if (!pending) return;

    const from = getNodeById(pending.fromId);
    const to = getNodeById(pending.toId);
    if (!from || !to) {
      cancelConnect();
      return;
    }

    if (mode === "related") {
      if (pairConnection(from.id, to.id)) {
        showToast("Those nodes are already connected");
      } else {
        captureHistory();
        connections.value.push({
          id: nextEdgeId(),
          from: from.id,
          to: to.id,
          kind: "related",
          label: EDGE_LABELS.includes(label) ? label : null,
        });
        scheduleSave();
        showToast(label ? `Connected as “${label}”` : "Nodes connected as related attachments");
      }
    } else if (mode === "from-subtopic") {
      setSubtopic(from.id, to.id);
    } else if (mode === "to-subtopic") {
      setSubtopic(to.id, from.id);
    }

    pendingConnection.value = null;
    connecting.active = false;
    connecting.sourceId = null;
    pointerGraph.visible = false;
    setSelection([]);
  }

  function cancelPendingConnection(): void {
    pendingConnection.value = null;
    cancelConnect();
  }

  function setConnectionLabel(edgeId: number, label: string | null): void {
    const edge = connections.value.find((c) => c.id === edgeId);
    if (!edge || edge.kind !== "related") return;
    captureHistory();
    edge.label = EDGE_LABELS.includes(label) ? label : null;
    scheduleSave();
    closeMenus();
    showToast(edge.label ? `Relation set to “${edge.label}”` : "Relation label cleared");
  }

  function removeConnection(edgeId: number): void {
    captureHistory();
    connections.value = connections.value.filter((c) => c.id !== edgeId);
    if (selectedEdgeId.value === edgeId) selectedEdgeId.value = null;
    if (edgeMenu.edgeId === edgeId) edgeMenu.open = false;
    scheduleSave();
    showToast("Connection removed");
  }

  // --- Edge selection & menu ------------------------------------------------
  function selectEdge(edgeId: number): void {
    if (!connections.value.some((edge) => edge.id === edgeId)) return;
    selectedEdgeId.value = edgeId;
    // An edge is the single focus — drop any node selection so Delete and
    // Escape behave predictably.
    selectedNodeIds.value = [];
    selectedNodeId.value = null;
  }

  function openEdgeMenu(edgeId: number, event: MouseEvent): void {
    if (!connections.value.some((edge) => edge.id === edgeId)) return;
    event.preventDefault();
    event.stopPropagation();

    selectEdge(edgeId);
    edgeMenu.edgeId = edgeId;
    edgeMenu.x = Math.max(
      12,
      Math.min(event.clientX, window.innerWidth - 252),
    );
    edgeMenu.y = Math.max(
      12,
      Math.min(event.clientY, window.innerHeight - 240),
    );
    edgeMenu.open = true;
    contextMenu.open = false;
    canvasMenu.open = false;
  }

  function closeEdgeMenu(): void {
    edgeMenu.open = false;
    edgeMenu.edgeId = null;
  }

  // --- Context menus ------------------------------------------------------
  function openNodeMenu(node: GraphNode, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();

    setSelection([node.id]);
    contextMenu.nodeId = node.id;
    contextMenu.x = Math.max(
      12,
      Math.min(event.clientX, window.innerWidth - 292),
    );
    contextMenu.y = Math.max(
      12,
      Math.min(event.clientY, window.innerHeight - 560),
    );
    contextMenu.open = true;
    canvasMenu.open = false;
  }

  function openCanvasMenu(event: MouseEvent): void {
    if (event.target?.closest?.("[data-node]")) return;
    canvasMenu.x = Math.max(
      12,
      Math.min(event.clientX, window.innerWidth - 236),
    );
    canvasMenu.y = Math.max(
      12,
      Math.min(event.clientY, window.innerHeight - 190),
    );
    canvasMenu.open = true;
    contextMenu.open = false;
  }

  function closeMenus(): void {
    contextMenu.open = false;
    canvasMenu.open = false;
    edgeMenu.open = false;
    shortcutsOpen.value = false;
    layoutMenuOpen.value = false;
  }

  // --- Sidebar -------------------------------------------------------------
  function toggleSidebar(): void {
    sidebarCollapsed.value = !sidebarCollapsed.value;
  }

  // --- Disintegration ------------------------------------------------------
  function openDisintegrate(node: GraphNode): void {
    if (!node || !graph.value) return;

    disintegrateTarget.value = node;
    disintegrateError.value = "";
    disintegrateForm.title = node.title;
    disintegrateForm.slug = slugify(node.title);
    disintegrateForm.description = `Part of “${graph.value.title}”.`;
    disintegrateForm.includeDescendants = true;
    disintegrateForm.includeRelated = true;
    disintegrateForm.removeFromSource = false;
    disintegrateForm.downloadFile = true;
    disintegrateForm.openAfter = true;

    closeMenus();
    if (detailsNodeId.value === node.id) closeDetails();
    nextTick(() => disintegrateTitleRef.value?.focus());
  }

  function closeDisintegrate(): void {
    disintegrateTarget.value = null;
    disintegrateError.value = "";
  }

  function confirmDisintegrate(): void {
    if (disintegrating.value || !disintegrateTarget.value || !graph.value)
      return;

    let payload: (Graph & { sourceNodeIds: number[] }) | undefined;
    try {
      payload = buildDisintegrationGraph(
        graph.value,
        disintegrateTarget.value.id,
        {
          title: disintegrateForm.title,
          slug: disintegrateSlugPreview.value,
          description: disintegrateForm.description,
          includeDescendants: disintegrateForm.includeDescendants,
          includeRelated: disintegrateForm.includeRelated,
        },
      );
    } catch (error) {
      disintegrateError.value =
        error instanceof Error
          ? error.message
          : "That branch could not be split.";
      return;
    }

    disintegrating.value = true;
    try {
      const created = importGraph(payload!);
      const removed = new Set(payload!.sourceNodeIds.map((id) => String(id)));

      if (disintegrateForm.removeFromSource) {
        captureHistory();
        nodes.value = nodes.value.filter(
          (node) => !removed.has(String(node.id)),
        );
        connections.value = connections.value.filter(
          (edge) =>
            !removed.has(String(edge.from)) && !removed.has(String(edge.to)),
        );
        setSelection(
          selectedNodeIds.value.filter((id) => !removed.has(String(id))),
        );
        if (
          detailsNodeId.value != null &&
          removed.has(String(detailsNodeId.value))
        )
          closeDetails();
        persistGraph();
      }

      if (disintegrateForm.downloadFile) downloadGraphFile(created);

      const suffix = disintegrateForm.removeFromSource
        ? " and removed from this graph"
        : "";
      showToast(`Disintegrated “${truncate(created.title, 22)}”${suffix}`);
      closeDisintegrate();

      if (disintegrateForm.openAfter) router.push(`/dashboard/${created.slug}`);
    } finally {
      disintegrating.value = false;
    }
  }

  function deleteFromContext(): void {
    const nodeId = contextMenu.nodeId;
    closeMenus();
    if (nodeId != null) deleteNode(nodeId);
  }

  // --- Layout -------------------------------------------------------------
  function setLayoutMode(mode: string): void {
    if (!["radial", "balanced", "layered"].includes(mode)) return;
    layoutMode.value = mode as "radial" | "balanced" | "layered";
    layoutMenuOpen.value = false;
    autoArrange(mode);
  }

  function autoArrange(mode: string = layoutMode.value): void {
    if (!nodes.value.length) return;
    captureHistory();

    arrangeGraph(nodes.value, connections.value, mode);

    scheduleSave();
    nextTick(fitView);
    closeMenus();
    const names = { radial: "Radial", balanced: "Balanced left-right", layered: "Layered" };
    showToast(`${names[mode as keyof typeof names] || "Mind map"} layout applied`);
  }

  // --- Persistence --------------------------------------------------------
  function persistGraph(targetSlug: string = slug.value, target: Graph | null = graph.value): void {
    if (!target) return;
    clearTimeout(saveTimer);
    saveGraph(targetSlug, {
      title: target.title,
      description: target.description,
      nodes: target.nodes,
      connections: target.connections,
      view: { x: transform.x, y: transform.y, zoom: transform.zoom },
    });
    saveState.value = "saved";
  }

  function scheduleSave(): void {
    if (!graph.value) return;
    saveState.value = "saving";
    clearTimeout(saveTimer);
    const s = slug.value;
    const g = graph.value;
    saveTimer = setTimeout(() => persistGraph(s, g), 350);
  }

  // Listeners must not pass the Event in as `targetSlug`
  const flushSave = (): void => persistGraph();

  function onVisibilityChange(): void {
    if (document.visibilityState === "hidden") persistGraph();
  }

  // --- Initial view & route changes ---------------------------------------
  function applyInitialView(): void {
    if (!graph.value || !canvasRef.value) return;
    if (graph.value.view) Object.assign(transform, graph.value.view);
    else fitView();
  }

  watch(
    () => !!(graph.value && canvasRef.value),
    (ready: boolean) => {
      if (ready) applyInitialView();
    },
    { flush: "post", immediate: true },
  );

  // Auto-save content changes (excluding view pan/zoom, persisted on unload).
  watch(
    () => [
      graph.value?.title,
      graph.value?.description,
      graph.value?.nodes,
      graph.value?.connections,
    ],
    () => scheduleSave(),
    { deep: true },
  );

  watch(slug, (_next: string, prev: string) => {
    const previous = getGraph(prev);
    if (previous) persistGraph(prev, previous);
    clearTimeout(saveTimer);
    setSelection([]);
    closeDetails();
    cancelConnect();
    closeMenus();
    collapsedNodeIds.value = [];
    focusedBranchId.value = null;
    expandedNodeId.value = null;
    undoStack.value = [];
    redoStack.value = [];
    nextTick(applyInitialView);
  });

  // --- Graph metadata -----------------------------------------------------
  function beginTitleEdit(): void {
    if (!graph.value) return;
    graphTitleDraft.value = graph.value.title;
    isEditingGraphTitle.value = true;
    nextTick(() => {
      titleInputRef.value?.focus();
      titleInputRef.value?.select();
    });
  }

  function saveTitle(): void {
    if (!graph.value) return;
    captureHistory();
    graph.value.title = graphTitleDraft.value.trim() || "Untitled graph";
    isEditingGraphTitle.value = false;
    persistGraph();
    showToast("Graph renamed");
  }

  function cancelTitleEdit(): void {
    isEditingGraphTitle.value = false;
  }

  function exportFlowchart(): void {
    if (!graph.value) return;
    persistGraph();
    downloadGraphFile(graph.value);
    showToast("Graph exported as a .fl file");
  }

  // --- Helpers ------------------------------------------------------------
  function showToast(message: string): void {
    toast.value = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.value = "";
    }, 2400);
  }

  function isTypingTarget(target: EventTarget | null): boolean {
    const tag = (target as HTMLElement | null)?.tagName?.toLowerCase();
    return (
      tag === "input" ||
      tag === "textarea" ||
      tag === "select" ||
      (target as HTMLElement | null)?.isContentEditable
    );
  }

  function editSelectedNode(): void {
    const node = selectedNode.value;
    if (!node) return;
    if (detailsNodeId.value !== node.id) openDetails(node);
    beginEdit();
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      if (expandedNodeId.value != null) {
        closeExpandedNode();
      } else if (layoutMenuOpen.value) {
        layoutMenuOpen.value = false;
      } else if (disintegrateTarget.value) {
        closeDisintegrate();
      } else if (shortcutsOpen.value) {
        shortcutsOpen.value = false;
      } else if (contextMenu.open || canvasMenu.open || edgeMenu.open) {
        closeMenus();
      } else if (pendingConnection.value) {
        cancelPendingConnection();
      } else if (connecting.active) {
        cancelConnect();
      } else if (isEditingGraphTitle.value) {
        cancelTitleEdit();
      } else if (detailsNodeId.value != null) {
        if (isEditingDetails.value) cancelEdit();
        else closeDetails();
      } else if (selectedEdgeId.value != null) {
        selectedEdgeId.value = null;
      } else if (selectedNodeId.value != null || selectedNodeIds.value.length) {
        setSelection([]);
      }
      return;
    }

    if (event.repeat) return;

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      if (graph.value) {
        persistGraph();
        showToast("Graph saved");
      }
      return;
    }

    if (isTypingTarget(event.target)) return;

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
      event.preventDefault();
      redo();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
      if (pendingConnection.value || shortcutsOpen.value) return;
      event.preventDefault();
      duplicateSelectedNodes();
      return;
    }

    // Plain shortcuts should not fire while a modal or popover owns the screen.
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
      return;
    if (
      pendingConnection.value ||
      shortcutsOpen.value ||
      disintegrateTarget.value ||
      edgeMenu.open
    )
      return;

    switch (event.key.toLowerCase()) {
      case "n":
        event.preventDefault();
        addNodeAtCenter();
        break;
      case "c":
        event.preventDefault();
        toggleConnect();
        break;
      case "f":
        event.preventDefault();
        fitView();
        break;
      case "a":
        event.preventDefault();
        autoArrange();
        break;
      case "l":
        event.preventDefault();
        layoutMenuOpen.value = !layoutMenuOpen.value;
        break;
      case "e":
        if (selectedNode.value) {
          event.preventDefault();
          openExpandedNode(selectedNode.value);
        }
        break;
      case "i":
        if (selectedNode.value) {
          event.preventDefault();
          focusBranch(selectedNode.value.id);
        }
        break;
      case "u":
        event.preventDefault();
        clearBranchFocus();
        break;
      case "[":
        if (selectedNode.value) {
          event.preventDefault();
          toggleCollapse(selectedNode.value.id);
        }
        break;
      case "\\":
        event.preventDefault();
        toggleSidebar();
        break;
      case "enter":
        // Let a focused button/link handle its own activation.
        if (event.target?.closest?.("button, a")) break;
        if (selectedNode.value) {
          event.preventDefault();
          editSelectedNode();
        }
        break;
      case "delete":
      case "backspace":
        if (selectedEdgeId.value != null) {
          event.preventDefault();
          removeConnection(selectedEdgeId.value);
        } else if (selectedNodeId.value != null || selectedNodeIds.value.length) {
          event.preventDefault();
          deleteSelectedNodes();
        }
        break;
    }
  }

  // --- Lifecycle ----------------------------------------------------------
  watch(sidebarCollapsed, (collapsed: boolean) => {
    if (!import.meta.client) return;
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
    } catch {
      // A blocked storage API should never break the editor.
    }
  });

  onMounted(() => {
    try {
      sidebarCollapsed.value =
        localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
    } catch {
      sidebarCollapsed.value = false;
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("beforeunload", flushSave);
    document.addEventListener("visibilitychange", onVisibilityChange);
  });

  onUnmounted(() => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("beforeunload", flushSave);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    stopPan();
    stopNodeDrag(null);
    clearTimeout(toastTimer);
    clearTimeout(saveTimer);
    persistGraph();
  });

  return {
    slug,
    graph,
    awaitingCloud,
    cloudStatus,
    isCloud,
    nodes,
    connections,
    graphTitle,
    graphDescription,
    saveState,
    selectedNodeId,
    selectedNodeIds,
    detailsNodeId,
    isEditingDetails,
    editDraft,
    searchQuery,
    canvasRef,
    transform,
    isPanning,
    connecting,
    contextMenu,
    canvasMenu,
    edgeMenu,
    edgeMenuEdge,
    selectedEdgeId,
    hoveredEdgeId,
    shortcutsOpen,
    sidebarCollapsed,
    layoutMenuOpen,
    collapsedNodeIds,
    focusedBranchId,
    expandedNodeId,
    layoutMode,
    showEdgeLabels,
    canUndo,
    canRedo,
    edgeLabels: EDGE_LABELS,
    edgeLabelStyle: EDGE_LABEL_STYLE,
    disintegrateTarget,
    disintegrating,
    disintegrateError,
    disintegrateTitleRef,
    disintegrateForm,
    toast,
    isEditingGraphTitle,
    graphTitleDraft,
    titleInputRef,
    editTitleRef,
    getNodeById,
    selectedNode,
    detailsNode,
    detailsMainTopic,
    detailsAttachments,
    contextNode,
    contextConnections,
    connectSourceNode,
    visibleNodes,
    visibleConnections,
    expandedNode,
    focusedBranchNode,
    isCollapsed,
    topicChildCount,
    topicChildren,
    pendingNodes,
    filteredNodes,
    disintegrateSlugPreview,
    disintegratePreview,
    typeColor,
    nodeAccent,
    truncate,
    degree,
    isTopLevelTopic,
    getMainTopic,
    nodeLabelGeom,
    nodeBoxPath,
    renderedConnections,
    connectPreview,
    isNodeSelected,
    isPrimaryNode,
    isNodeEmphasized,
    handleWheel,
    zoomBy,
    fitView,
    onCanvasPointerDown,
    onCanvasPointerMove,
    startNodeDrag,
    onNodeDoubleClick,
    openDetails,
    closeDetails,
    beginEdit,
    cancelEdit,
    saveEdit,
    addNodeAtCenter,
    addNodeAt,
    deleteNode,
    duplicateNode,
    setNodeType,
    detachMainTopic,
    startConnect,
    cancelConnect,
    toggleConnect,
    completeConnection,
    cancelPendingConnection,
    removeConnection,
    setConnectionLabel,
    openNodeMenu,
    openCanvasMenu,
    selectEdge,
    openEdgeMenu,
    closeEdgeMenu,
    closeMenus,
    toggleSidebar,
    toggleCollapse,
    focusBranch,
    clearBranchFocus,
    openExpandedNode,
    closeExpandedNode,
    undo,
    redo,
    openDisintegrate,
    closeDisintegrate,
    confirmDisintegrate,
    deleteFromContext,
    autoArrange,
    setLayoutMode,
    expandButtonPos,
    beginTitleEdit,
    saveTitle,
    cancelTitleEdit,
    exportFlowchart,
    renderMarkdown,
    openNodeRef,
    handleDescriptionClick,
    copyNodeLink,
    nodeLinkToken,
    buildNodeLink,
  };
}
