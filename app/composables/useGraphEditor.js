import {
  ref,
  reactive,
  computed,
  onMounted,
  onUnmounted,
  nextTick,
  watch,
} from "vue";
import {
  buildDisintegrationGraph,
  buildNodeLink,
  downloadGraphFile,
  NODE_TYPE_META as TYPE_META,
  nodeLinkToken,
  normalizeHexColor,
  normalizeNodeKey,
  resolveNodeRef,
  slugify,
  uniqueNodeKey,
  uniqueSlug,
  wouldCreateTopicCycle,
} from "~/utils/graph";
import { useMarkdown } from "~/composables/useMarkdown";
import { useNodeGeometry } from "~/composables/useNodeGeometry";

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

  const { renderMarkdown } = useMarkdown();
  const {
    clamp,
    labelWidth,
    nodeLabelGeom,
    nodeBoxPath,
    facingSide,
    rectanglePort,
    curveBetween,
    arrowPoints,
  } = useNodeGeometry();

  // --- Graph data ---------------------------------------------------------
  const nodes = computed({
    get: () => graph.value?.nodes ?? [],
    set: (value) => {
      if (graph.value) graph.value.nodes = value;
    },
  });

  const connections = computed({
    get: () => graph.value?.connections ?? [],
    set: (value) => {
      if (graph.value) graph.value.connections = value;
    },
  });

  const graphTitle = computed(() => graph.value?.title || "Untitled graph");
  const graphDescription = computed(() => graph.value?.description || "");
  const saveState = ref("saved");
  let saveTimer = null;

  // --- UI state -----------------------------------------------------------
  const selectedNodeId = ref(null);
  const selectedNodeIds = ref([]);
  const detailsNodeId = ref(null);
  const isEditingDetails = ref(false);
  const editDraft = reactive({
    title: "",
    description: "",
    type: "Concept",
    color: "",
  });

  // Click-vs-drag threshold; a completed drag suppresses the following dblclick.
  const CLICK_THRESHOLD = 4; // pixels
  let suppressDblClick = false;

  const searchQuery = ref("");
  const canvasRef = ref(null);

  const transform = reactive({ x: 0, y: 0, zoom: 1 });
  const isPanning = ref(false);
  const panStart = reactive({ x: 0, y: 0 });
  const dragState = ref(null);

  const connecting = reactive({ active: false, sourceId: null });
  const pendingConnection = ref(null);
  const pointerGraph = reactive({ x: 0, y: 0, visible: false });

  const contextMenu = reactive({ open: false, nodeId: null, x: 0, y: 0 });
  const canvasMenu = reactive({ open: false, x: 0, y: 0 });
  const shortcutsOpen = ref(false);

  const SIDEBAR_STORAGE_KEY = "fleuris.workspace.sidebar-collapsed.v1";
  const sidebarCollapsed = ref(false);

  const disintegrateTarget = ref(null);
  const disintegrating = ref(false);
  const disintegrateError = ref("");
  const disintegrateTitleRef = ref(null);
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
  let toastTimer = null;

  const isEditingGraphTitle = ref(false);
  const graphTitleDraft = ref("");
  const titleInputRef = ref(null);
  const editTitleRef = ref(null);

  // --- Lookups ------------------------------------------------------------
  const nodeById = computed(
    () => new Map(nodes.value.map((node) => [node.id, node])),
  );

  const degreeMap = computed(() => {
    const counts = new Map();

    for (const connection of connections.value) {
      counts.set(connection.from, (counts.get(connection.from) || 0) + 1);
      counts.set(connection.to, (counts.get(connection.to) || 0) + 1);
    }

    return counts;
  });

  const parentTopicEdgeByChild = computed(() => {
    const parents = new Map();

    for (const connection of connections.value) {
      if (connection.kind !== "topic") continue;
      if (!parents.has(connection.to)) parents.set(connection.to, connection);
    }

    return parents;
  });

  const topicSets = computed(() => {
    const hasParent = new Set();
    const hasChild = new Set();

    for (const connection of connections.value) {
      if (connection.kind !== "topic") continue;
      hasChild.add(connection.from);
      hasParent.add(connection.to);
    }

    return { hasParent, hasChild };
  });

  function getNodeById(id) {
    return nodeById.value.get(id) || null;
  }

  /**
   * `selectedNodeId` is the primary node (details, delete shortcut, etc.).
   * `selectedNodeIds` keeps the shift-clicked set so two nodes can be connected
   * without entering connect mode first.
   */
  function setSelection(ids = []) {
    const validIds = [...new Set(ids.filter((id) => getNodeById(id)))];

    selectedNodeIds.value = validIds;
    selectedNodeId.value = validIds.length
      ? validIds[validIds.length - 1]
      : null;
  }

  function selectNodeViaClick(node) {
    if (!node) return;
    // Single click only selects the node; it never opens it.
    setSelection([node.id]);
  }

  function toggleShiftSelection(node) {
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

  function nextNodeId() {
    return (
      nodes.value.reduce(
        (max, node) => Math.max(max, Number(node.id) || 0),
        0,
      ) + 1
    );
  }

  function nextEdgeId() {
    return (
      connections.value.reduce(
        (max, edge) => Math.max(max, Number(edge.id) || 0),
        0,
      ) + 1
    );
  }

  function typeColor(type) {
    return TYPE_META[type]?.color || TYPE_META.Concept.color;
  }

  // A node's accent: the user's custom hex color, or the type's default.
  function nodeAccent(node) {
    return node?.color || typeColor(node?.type);
  }

  function truncate(text, max = 20) {
    if (!text) return "";
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
  }

  function degree(nodeId) {
    return degreeMap.value.get(nodeId) || 0;
  }

  function isTopLevelTopic(node) {
    const { hasParent, hasChild } = topicSets.value;
    return !hasParent.has(node.id) && hasChild.has(node.id);
  }

  function getMainTopic(nodeId) {
    const edge = parentTopicEdgeByChild.value.get(nodeId);
    if (!edge) return null;
    const node = getNodeById(edge.from);
    return node ? { edge, node } : null;
  }

  function getAttachments(nodeId) {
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
      .filter(Boolean);
  }

  // --- Derived state ------------------------------------------------------
  const selectedNode = computed(() => getNodeById(selectedNodeId.value));
  const detailsNode = computed(() => getNodeById(detailsNodeId.value));
  const detailsMainTopic = computed(() =>
    detailsNode.value ? getMainTopic(detailsNode.value.id) : null,
  );
  const detailsAttachments = computed(() =>
    detailsNode.value ? getAttachments(detailsNode.value.id) : [],
  );
  const detailsConnectionCount = computed(
    () => detailsAttachments.value.length + (detailsMainTopic.value ? 1 : 0),
  );

  const contextNode = computed(() => getNodeById(contextMenu.nodeId));
  const contextConnections = computed(() =>
    contextNode.value ? getAttachments(contextNode.value.id) : [],
  );

  const connectSourceNode = computed(() => getNodeById(connecting.sourceId));
  const pendingNodes = computed(() => {
    if (!pendingConnection.value) return null;
    const from = getNodeById(pendingConnection.value.fromId);
    const to = getNodeById(pendingConnection.value.toId);
    return from && to ? { from, to } : null;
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

  // --- Graph geometry -----------------------------------------------------
  // Connectors are modelled as leaving a node through the side that faces the
  // other node. Each cubic Bézier then starts and ends perpendicular to that
  // side, so the arrow always enters the target cleanly instead of cutting
  // across a corner at an odd angle.
  function connectionPairKey(edge) {
    return edge.from <= edge.to
      ? `${edge.from}:${edge.to}`
      : `${edge.to}:${edge.from}`;
  }

  // Edges that share a pair of nodes (for example a topic edge plus a related
  // edge) are shifted sideways so they remain individually readable.
  const parallelOffsets = computed(() => {
    const groups = new Map();

    for (const edge of connections.value) {
      const key = connectionPairKey(edge);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(edge);
    }

    const offsets = new Map();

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

  function edgeActive(edge) {
    return (
      focusNodeId.value != null &&
      (edge.from === focusNodeId.value || edge.to === focusNodeId.value)
    );
  }

  const renderedConnections = computed(() => {
    const offsets = parallelOffsets.value;

    return connections.value
      .map((edge) => {
        const from = getNodeById(edge.from);
        const to = getNodeById(edge.to);
        if (!from || !to) return null;

        const curve = curveBetween(from, to, offsets.get(edge.id) || 0);
        const active = edgeActive(edge);

        return {
          id: edge.id,
          path: curve.path,
          arrow:
            edge.kind === "topic" ? arrowPoints(curve.end, curve.c2) : null,
          // Topic edges inherit the source node's accent at low intensity;
          // related edges stay neutral and dashed. Focused edges pop.
          color: active
            ? "#6D86FF"
            : edge.kind === "topic"
              ? nodeAccent(from)
              : "#4A5468",
          width: active ? 2 : edge.kind === "topic" ? 1.4 : 1,
          opacity: active
            ? 0.95
            : focusNodeId.value != null
              ? 0.3
              : edge.kind === "topic"
                ? 0.38
                : 0.26,
          dashed: edge.kind === "related",
        };
      })
      .filter(Boolean);
  });

  const renderedArrows = computed(() =>
    renderedConnections.value.filter((item) => item.arrow),
  );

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

  function isNodeSelected(node) {
    return selectedNodeIds.value.includes(node.id);
  }

  function isPrimaryNode(node) {
    return (
      selectedNodeId.value === node.id ||
      detailsNodeId.value === node.id ||
      connecting.sourceId === node.id ||
      (contextMenu.open && contextMenu.nodeId === node.id)
    );
  }

  function isNodeEmphasized(node) {
    return isNodeSelected(node) || isPrimaryNode(node);
  }

  // --- Canvas transform ---------------------------------------------------

  function canvasRect() {
    return canvasRef.value ? canvasRef.value.getBoundingClientRect() : null;
  }

  function graphPoint(clientX, clientY) {
    const rect = canvasRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - transform.x) / transform.zoom,
      y: (clientY - rect.top - transform.y) / transform.zoom,
    };
  }

  function canvasCenterPoint() {
    const rect = canvasRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (rect.width / 2 - transform.x) / transform.zoom,
      y: (rect.height / 2 - transform.y) / transform.zoom,
    };
  }

  function applyZoom(nextZoom, pivotX, pivotY) {
    const newZoom = clamp(nextZoom, 0.3, 2.2);
    transform.x = pivotX - (pivotX - transform.x) * (newZoom / transform.zoom);
    transform.y = pivotY - (pivotY - transform.y) * (newZoom / transform.zoom);
    transform.zoom = newZoom;
  }

  function handleWheel(event) {
    const rect = canvasRect();
    if (!rect) return;
    const factor = event.deltaY < 0 ? 1.08 : 0.92;
    applyZoom(
      transform.zoom * factor,
      event.clientX - rect.left,
      event.clientY - rect.top,
    );
  }

  function zoomBy(amount) {
    const rect = canvasRect();
    if (!rect) return;
    applyZoom(transform.zoom + amount, rect.width / 2, rect.height / 2);
  }

  function fitView() {
    const rect = canvasRect();
    if (!rect || !nodes.value.length) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const node of nodes.value) {
      minX = Math.min(minX, node.x - NODE_W / 2);
      maxX = Math.max(maxX, node.x + NODE_W / 2);
      minY = Math.min(minY, node.y - NODE_H / 2);
      maxY = Math.max(maxY, node.y + NODE_H / 2);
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
  function onCanvasPointerDown(event) {
    if (event.button !== 0) return;
    if (event.target.closest?.("[data-node]")) return;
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

  function onPanMove(event) {
    if (!isPanning.value) return;
    transform.x = event.clientX - panStart.x;
    transform.y = event.clientY - panStart.y;
  }

  function stopPan() {
    isPanning.value = false;
    window.removeEventListener("pointermove", onPanMove);
    window.removeEventListener("pointerup", stopPan);
    window.removeEventListener("pointercancel", stopPan);
  }

  function onCanvasPointerMove(event) {
    if (!connecting.active || connecting.sourceId == null) return;

    const point = graphPoint(event.clientX, event.clientY);
    pointerGraph.x = point.x;
    pointerGraph.y = point.y;
    pointerGraph.visible = true;
  }
  function startNodeDrag(node, event) {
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
    };

    window.addEventListener("pointermove", onNodeDragMove);
    window.addEventListener("pointerup", stopNodeDrag);
    window.addEventListener("pointercancel", stopNodeDrag);
  }

  function onNodeDragMove(event) {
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
    }

    const point = graphPoint(event.clientX, event.clientY);
    state.node.x = state.originX + (point.x - state.startX);
    state.node.y = state.originY + (point.y - state.startY);
  }

  function stopNodeDrag() {
    const state = dragState.value;
    dragState.value = null;
    window.removeEventListener("pointermove", onNodeDragMove);
    window.removeEventListener("pointerup", stopNodeDrag);
    window.removeEventListener("pointercancel", stopNodeDrag);

    suppressDblClick = !!state?.moved;
    if (!state || state.moved) return;

    const node = getNodeById(state.node.id);
    if (!node) return;

    if (connecting.active) activateNode(node);
    else selectNodeViaClick(node);
  }

  function onNodeDoubleClick(node) {
    if (suppressDblClick || connecting.active || pendingConnection.value)
      return;
    openDetails(node);
  }

  // --- Selecting, popup & editing -----------------------------------------
  function openDetails(node) {
    if (!node) return;
    if (connecting.active || connecting.sourceId != null) cancelConnect();
    setSelection([node.id]);
    detailsNodeId.value = node.id;
    isEditingDetails.value = false;
    closeMenus();
  }

  function closeDetails() {
    detailsNodeId.value = null;
    isEditingDetails.value = false;
  }

  function openNodeRef(ref) {
    const node = resolveNodeRef(nodes.value, ref);
    if (!node) {
      showToast(`Missing node link: ${String(ref || "").trim() || "unknown"}`);
      return false;
    }
    openDetails(node);
    return true;
  }

  function handleDescriptionClick(event) {
    const anchor = event?.target?.closest?.("a[data-node-link]");
    if (!anchor) return;
    event.preventDefault();
    const ref = anchor.getAttribute("data-node-link");
    if (ref) openNodeRef(ref);
  }

  async function copyNodeLink(node = detailsNode.value) {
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

  function beginEdit() {
    const node = detailsNode.value;
    if (!node) return;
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

  function cancelEdit() {
    isEditingDetails.value = false;
  }

  function saveEdit() {
    const node = detailsNode.value;
    if (!node) return;
    const color = normalizeHexColor(editDraft.color);
    if (editDraft.color.trim() && !color) {
      showToast("Invalid color — use a hex value like #8CA4FF");
      return;
    }
    node.title = editDraft.title.trim() || "Untitled node";
    node.description = editDraft.description.trim();
    node.type = editDraft.type;
    node.color = color;
    isEditingDetails.value = false;
    showToast("Node updated");
  }

  // --- Node creation & deletion -------------------------------------------
  function nextNodeKey(base) {
    return uniqueNodeKey(base, nodes.value.map((n) => n.key), `node-${nextNodeId()}`)
  }

  function createNodeAt(point) {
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
    nodes.value.push(node);
    openDetails(node);
    beginEdit();
    showToast("Node added");
  }

  function addNodeAtCenter() {
    const center = canvasCenterPoint();
    const offset = (nodes.value.length % 4) * 18;
    createNodeAt({ x: center.x + offset, y: center.y + offset });
  }

  function addNodeAt(clientX, clientY) {
    createNodeAt(graphPoint(clientX, clientY));
    closeMenus();
  }

  function deleteNode(nodeId, options = {}) {
    const node = getNodeById(nodeId);
    if (!node) return;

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

    if (!options.silent) showToast(`Deleted “${truncate(node.title, 22)}”`);
  }

  function deleteSelectedNodes() {
    const ids = [
      ...new Set([
        ...selectedNodeIds.value,
        ...(selectedNodeId.value != null ? [selectedNodeId.value] : []),
      ]),
    ].filter((id) => getNodeById(id));

    if (!ids.length) return;

    ids.forEach((id) => deleteNode(id, { silent: true }));
    showToast(`Deleted ${ids.length} node${ids.length === 1 ? "" : "s"}`);
  }

  function duplicateNode(node, options = {}) {
    if (!node) return null;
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

    setSelection([copy.id]);
    closeMenus();
    if (!options.silent) showToast("Node duplicated");
    return copy;
  }

  function duplicateSelectedNodes() {
    const ids = selectedNodeIds.value.length
      ? [...selectedNodeIds.value]
      : selectedNodeId.value != null
        ? [selectedNodeId.value]
        : [];

    const originals = ids.map((id) => getNodeById(id)).filter(Boolean);
    if (!originals.length) return;

    const copies = originals.map((node, index) =>
      duplicateNode(node, {
        silent: true,
        offset: index + 1,
      }),
    );

    setSelection(copies.map((copy) => copy.id));
    showToast(
      copies.length === 1
        ? "Node duplicated"
        : `${copies.length} nodes duplicated`,
    );
  }

  function setNodeType(node, type) {
    if (!node) return;
    node.type = type;
    closeMenus();
    showToast(`Type set to ${type}`);
  }

  function detachMainTopic(nodeId) {
    const main = getMainTopic(nodeId);
    if (!main) return;
    connections.value = connections.value.filter((c) => c.id !== main.edge.id);
    closeMenus();
    showToast("Detached from main topic");
  }

  // --- Connections --------------------------------------------------------
  function pairConnection(a, b) {
    return connections.value.find(
      (c) => (c.from === a && c.to === b) || (c.from === b && c.to === a),
    );
  }

  function startConnect(sourceId = null) {
    closeDetails();
    closeMenus();
    pendingConnection.value = null;
    connecting.active = true;
    connecting.sourceId = sourceId;
    pointerGraph.visible = false;
  }

  function cancelConnect() {
    connecting.active = false;
    connecting.sourceId = null;
    pendingConnection.value = null;
    pointerGraph.visible = false;
  }

  function toggleConnect() {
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

  function activateNode(node) {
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

  function setSubtopic(childId, parentId) {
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

    showToast(
      `“${truncate(child.title, 18)}” is now under “${truncate(parent.title, 18)}”`,
    );
  }

  function completeConnection(mode) {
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
        connections.value.push({
          id: nextEdgeId(),
          from: from.id,
          to: to.id,
          kind: "related",
        });
        showToast("Nodes connected as related attachments");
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

  function cancelPendingConnection() {
    pendingConnection.value = null;
    cancelConnect();
  }

  function removeConnection(edgeId) {
    connections.value = connections.value.filter((c) => c.id !== edgeId);
    showToast("Connection removed");
  }

  // --- Context menus ------------------------------------------------------
  function openNodeMenu(node, event) {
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

  function openCanvasMenu(event) {
    if (event.target.closest?.("[data-node]")) return;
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

  function closeMenus() {
    contextMenu.open = false;
    canvasMenu.open = false;
    shortcutsOpen.value = false;
  }

  // --- Sidebar & disintegration -------------------------------------------
  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value;
  }

  function openDisintegrate(node) {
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

  function closeDisintegrate() {
    disintegrateTarget.value = null;
    disintegrateError.value = "";
  }

  function confirmDisintegrate() {
    if (disintegrating.value || !disintegrateTarget.value || !graph.value)
      return;

    let payload;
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
      const created = importGraph(payload);
      const removed = new Set(payload.sourceNodeIds.map((id) => String(id)));

      if (disintegrateForm.removeFromSource) {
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

  function deleteFromContext() {
    const nodeId = contextMenu.nodeId;
    closeMenus();
    if (nodeId != null) deleteNode(nodeId);
  }

  // --- Layout -------------------------------------------------------------
  function autoArrange() {
    if (!nodes.value.length) return;

    const ids = nodes.value.map((node) => node.id);
    const idSet = new Set(ids);
    const children = new Map(ids.map((id) => [id, []]));
    const parents = new Map(ids.map((id) => [id, []]));
    const indegree = new Map(ids.map((id) => [id, 0]));
    const seenEdges = new Set();

    // Build the topic forest. Duplicate topic edges are ignored.
    for (const edge of connections.value) {
      if (edge.kind !== "topic") continue;
      if (!idSet.has(edge.from) || !idSet.has(edge.to) || edge.from === edge.to)
        continue;

      const key = `${edge.from}:${edge.to}`;
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);

      children.get(edge.from).push(edge.to);
      parents.get(edge.to).push(edge.from);
      indegree.set(edge.to, indegree.get(edge.to) + 1);
    }

    // Kahn's topological sort, also tracking each node's longest-path layer:
    // every child sits one row below its deepest parent.
    const level = new Map(ids.map((id) => [id, 0]));
    const queue = ids.filter((id) => indegree.get(id) === 0);
    const order = [];
    let head = 0;

    while (head < queue.length) {
      const id = queue[head];
      head += 1;
      order.push(id);

      for (const childId of children.get(id) || []) {
        level.set(
          childId,
          Math.max(level.get(childId) || 0, (level.get(id) || 0) + 1),
        );

        const remaining = (indegree.get(childId) || 0) - 1;
        indegree.set(childId, remaining);
        if (remaining === 0) queue.push(childId);
      }
    }

    // Defensive fallback for legacy data that still contains a cycle.
    const settled = new Set(order);
    const leftovers = ids.filter((id) => !settled.has(id));
    const fallbackLevel =
      order.reduce((max, id) => Math.max(max, level.get(id) || 0), 0) + 1;
    leftovers.forEach((id) => level.set(id, fallbackLevel));

    const layers = [];
    for (const id of ids) {
      const row = level.get(id) || 0;
      if (!layers[row]) layers[row] = [];
      layers[row].push(id);
    }
    for (let row = 0; row < layers.length; row += 1) {
      if (!layers[row]) layers[row] = [];
    }

    // Seed every row from the current horizontal order, preserving as much of
    // the user's arrangement as possible before reducing crossings.
    layers.forEach((layer) =>
      layer.sort((a, b) => {
        const nodeA = getNodeById(a);
        const nodeB = getNodeById(b);
        return (nodeA?.x || 0) - (nodeB?.x || 0) || a - b;
      }),
    );

    const indexInLayer = new Map();

    function refreshIndexes() {
      layers.forEach((layer) =>
        layer.forEach((id, index) => indexInLayer.set(id, index)),
      );
    }

    function barycenter(id, neighbours) {
      const positions = (neighbours.get(id) || [])
        .map((neighbourId) => indexInLayer.get(neighbourId))
        .filter((position) => position != null);

      if (!positions.length) return null;
      return (
        positions.reduce((total, position) => total + position, 0) /
        positions.length
      );
    }

    function orderLayer(row, neighbours) {
      const scored = layers[row].map((id, index) => ({
        id,
        index,
        score: barycenter(id, neighbours),
      }));

      scored.sort((a, b) => {
        if (a.score == null && b.score == null) return a.index - b.index;
        if (a.score == null) return 1;
        if (b.score == null) return -1;
        return a.score - b.score || a.index - b.index;
      });

      layers[row] = scored.map((item) => item.id);
      layers[row].forEach((id, index) => indexInLayer.set(id, index));
    }

    refreshIndexes();

    // Alternate downward/upward sweeps, ordering first by parents and then by
    // children. This is the classic barycenter crossing-reduction heuristic.
    for (let sweep = 0; sweep < 4; sweep += 1) {
      if (sweep % 2 === 0) {
        for (let row = 1; row < layers.length; row += 1) {
          orderLayer(row, parents);
        }
      } else {
        for (let row = layers.length - 2; row >= 0; row -= 1) {
          orderLayer(row, children);
        }
      }
    }

    const columnWidth = 235;
    const rowHeight = 165;

    layers.forEach((layer, row) => {
      layer.forEach((id, index) => {
        const node = getNodeById(id);
        if (!node) return;
        node.x = (index - (layer.length - 1) / 2) * columnWidth;
        node.y = row * rowHeight;
      });
    });

    nextTick(fitView);
    closeMenus();
    showToast("Layout arranged");
  }

  // --- Persistence --------------------------------------------------------
  function persistGraph(targetSlug = slug.value, target = graph.value) {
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

  function scheduleSave() {
    if (!graph.value) return;
    saveState.value = "saving";
    clearTimeout(saveTimer);
    const s = slug.value;
    const g = graph.value;
    saveTimer = setTimeout(() => persistGraph(s, g), 350);
  }

  // Listeners must not pass the Event in as `targetSlug`
  const flushSave = () => persistGraph();

  function onVisibilityChange() {
    if (document.visibilityState === "hidden") persistGraph();
  }

  // --- Initial view & route changes ---------------------------------------
  function applyInitialView() {
    if (!graph.value || !canvasRef.value) return;
    if (graph.value.view) Object.assign(transform, graph.value.view);
    else fitView();
  }

  watch(
    () => !!(graph.value && canvasRef.value),
    (ready) => {
      if (ready) applyInitialView();
    },
    { flush: "post", immediate: true },
  );

  watch(slug, (_next, prev) => {
    const previous = getGraph(prev);
    if (previous) persistGraph(prev, previous);
    clearTimeout(saveTimer);
    setSelection([]);
    closeDetails();
    cancelConnect();
    closeMenus();
    nextTick(applyInitialView);
  });

  // --- Graph metadata -----------------------------------------------------
  function beginTitleEdit() {
    if (!graph.value) return;
    graphTitleDraft.value = graph.value.title;
    isEditingGraphTitle.value = true;
    nextTick(() => {
      titleInputRef.value?.focus();
      titleInputRef.value?.select();
    });
  }

  function saveTitle() {
    if (!graph.value) return;
    graph.value.title = graphTitleDraft.value.trim() || "Untitled graph";
    isEditingGraphTitle.value = false;
    persistGraph();
    showToast("Graph renamed");
  }

  function cancelTitleEdit() {
    isEditingGraphTitle.value = false;
  }

  function exportFlowchart() {
    if (!graph.value) return;
    persistGraph();
    downloadGraphFile(graph.value);
    showToast("Graph exported as a .fl file");
  }

  // --- Helpers ------------------------------------------------------------
  function showToast(message) {
    toast.value = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.value = "";
    }, 2400);
  }

  function isTypingTarget(target) {
    const tag = target?.tagName?.toLowerCase();
    return (
      tag === "input" ||
      tag === "textarea" ||
      tag === "select" ||
      target?.isContentEditable
    );
  }

  function editSelectedNode() {
    const node = selectedNode.value;
    if (!node) return;
    if (detailsNodeId.value !== node.id) openDetails(node);
    beginEdit();
  }

  function onKeyDown(event) {
    if (event.key === "Escape") {
      if (disintegrateTarget.value) {
        closeDisintegrate();
      } else if (shortcutsOpen.value) {
        shortcutsOpen.value = false;
      } else if (contextMenu.open || canvasMenu.open) {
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
      disintegrateTarget.value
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
        if (selectedNodeId.value != null || selectedNodeIds.value.length) {
          event.preventDefault();
          deleteSelectedNodes();
        }
        break;
    }
  }

  // --- Lifecycle ----------------------------------------------------------
  watch(sidebarCollapsed, (collapsed) => {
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
    shortcutsOpen,
    sidebarCollapsed,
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
    selectedNode,
    detailsNode,
    detailsMainTopic,
    detailsAttachments,
    contextNode,
    contextConnections,
    connectSourceNode,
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
    renderedArrows,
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
    openNodeMenu,
    openCanvasMenu,
    closeMenus,
    toggleSidebar,
    openDisintegrate,
    closeDisintegrate,
    confirmDisintegrate,
    deleteFromContext,
    autoArrange,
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
