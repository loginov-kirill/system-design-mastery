import { resolveSemanticPalette } from '../../lib/themePalette';
import { getComponentVisualMeta } from './whiteboardCatalog';

export const GRID_SIZE = 16;

export function snapPoint({ x, y }, grid = GRID_SIZE) {
  return {
    x: Math.round(x / grid) * grid,
    y: Math.round(y / grid) * grid,
  };
}

export function getNodeDimensions(node) {
  if (!node) return { width: 156, height: 96 };
  if (node.type === 'boundary') {
    return {
      width: Number(node.data?.width) || 480,
      height: Number(node.data?.height) || 340,
    };
  }
  if (node.type === 'note') {
    return {
      width: Number(node.data?.width) || 200,
      height: Number(node.data?.height) || 96,
    };
  }
  if (node.type === 'proxy') {
    const dim = Number(node.data?.size) || 96;
    return { width: dim, height: dim };
  }
  return {
    width: Number(node.width) || 156,
    height: Number(node.height) || 96,
  };
}

export function findCollisionFreePosition(
  nodes = [],
  preferredPos = { x: 240, y: 180 },
  newNodeType = 'server',
  newNodeData = {},
  snap = true
) {
  const basePos = snap ? snapPoint(preferredPos) : preferredPos;
  if (newNodeType === 'boundary') {
    return basePos;
  }

  const probeNode = { type: newNodeType, data: newNodeData, position: basePos };
  const targetDim = getNodeDimensions(probeNode);
  const foreground = nodes.filter((n) => n.type !== 'boundary');
  if (foreground.length === 0) return basePos;

  const pad = 20;
  const collidesAt = (cand) => {
    const ax1 = cand.x - pad;
    const ay1 = cand.y - pad;
    const ax2 = cand.x + targetDim.width + pad;
    const ay2 = cand.y + targetDim.height + pad;
    return foreground.some((other) => {
      const oDim = getNodeDimensions(other);
      const bx1 = other.position.x;
      const by1 = other.position.y;
      const bx2 = bx1 + oDim.width;
      const by2 = by1 + oDim.height;
      return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
    });
  };

  if (!collidesAt(basePos)) return basePos;

  const stepX = 208;
  const stepY = 144;
  const offsets = [
    [1, 0],
    [0, 1],
    [0, -1],
    [-1, 0],
    [1, 1],
    [1, -1],
    [2, 0],
    [0, 2],
    [-1, 1],
    [2, 1],
    [2, -1],
    [0, -2],
    [3, 0],
    [1, 2],
  ];

  for (const [ox, oy] of offsets) {
    const cand = snap
      ? snapPoint({ x: basePos.x + ox * stepX, y: basePos.y + oy * stepY })
      : { x: basePos.x + ox * stepX, y: basePos.y + oy * stepY };
    if (!collidesAt(cand)) return cand;
  }

  return snap
    ? snapPoint({ x: basePos.x + 48, y: basePos.y + 48 })
    : { x: basePos.x + 48, y: basePos.y + 48 };
}

export function findNextChainPosition(
  sourceNode,
  nodes = [],
  newNodeType = 'server',
  newNodeData = {},
  snap = true
) {
  if (!sourceNode) {
    return findCollisionFreePosition(nodes, { x: 240, y: 180 }, newNodeType, newNodeData, snap);
  }
  const sDim = getNodeDimensions(sourceNode);
  const basePos = {
    x: sourceNode.position.x + sDim.width + 116,
    y: sourceNode.position.y,
  };
  const snappedBase = snap ? snapPoint(basePos) : basePos;
  const probeNode = { type: newNodeType, data: newNodeData, position: snappedBase };
  const targetDim = getNodeDimensions(probeNode);
  const foreground = nodes.filter((n) => n.type !== 'boundary');
  const pad = 20;

  const collidesAt = (cand) => {
    const ax1 = cand.x - pad;
    const ay1 = cand.y - pad;
    const ax2 = cand.x + targetDim.width + pad;
    const ay2 = cand.y + targetDim.height + pad;
    return foreground.some((other) => {
      const oDim = getNodeDimensions(other);
      const bx1 = other.position.x;
      const by1 = other.position.y;
      const bx2 = bx1 + oDim.width;
      const by2 = by1 + oDim.height;
      return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
    });
  };

  // Prioritize stacking cleanly in the same downstream tier column (fan-out) before pushing further right
  const tierCandidates = [
    [0, 0],
    [0, 144],
    [0, -144],
    [0, 288],
    [0, -288],
    [224, 0],
    [224, 144],
    [224, -144],
  ];

  for (const [dx, dy] of tierCandidates) {
    const cand = snap
      ? snapPoint({ x: snappedBase.x + dx, y: snappedBase.y + dy })
      : { x: snappedBase.x + dx, y: snappedBase.y + dy };
    if (!collidesAt(cand)) return cand;
  }

  return findCollisionFreePosition(nodes, snappedBase, newNodeType, newNodeData, snap);
}

export function findBoundaryEnclosedNodeIds(boundaryNode, nodes = []) {
  if (!boundaryNode || boundaryNode.type !== 'boundary') return [];
  const bDim = getNodeDimensions(boundaryNode);
  const bx1 = boundaryNode.position.x;
  const by1 = boundaryNode.position.y;
  const bx2 = bx1 + bDim.width;
  const by2 = by1 + bDim.height;

  return nodes
    .filter((n) => {
      if (n.id === boundaryNode.id || n.type === 'boundary') return false;
      const nDim = getNodeDimensions(n);
      const cx = n.position.x + nDim.width / 2;
      const cy = n.position.y + nDim.height / 2;
      return cx >= bx1 && cx <= bx2 && cy >= by1 && cy <= by2;
    })
    .map((n) => n.id);
}

export function fitBoundaryToEnclosedNodes(boundaryId, nodes = []) {
  const boundary = nodes.find((n) => n.id === boundaryId && n.type === 'boundary');
  if (!boundary) return { nodes, fittedCount: 0 };

  const bDim = getNodeDimensions(boundary);
  const expandMargin = 48;
  const bx1 = boundary.position.x - expandMargin;
  const by1 = boundary.position.y - expandMargin;
  const bx2 = boundary.position.x + bDim.width + expandMargin;
  const by2 = boundary.position.y + bDim.height + expandMargin;

  const members = nodes.filter((n) => {
    if (n.id === boundary.id || n.type === 'boundary') return false;
    const nDim = getNodeDimensions(n);
    const cx = n.position.x + nDim.width / 2;
    const cy = n.position.y + nDim.height / 2;
    return cx >= bx1 && cx <= bx2 && cy >= by1 && cy <= by2;
  });

  if (members.length === 0) return { nodes, fittedCount: 0 };

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  members.forEach((m) => {
    const dim = getNodeDimensions(m);
    minX = Math.min(minX, m.position.x);
    minY = Math.min(minY, m.position.y);
    maxX = Math.max(maxX, m.position.x + dim.width);
    maxY = Math.max(maxY, m.position.y + dim.height);
  });

  const padX = 36;
  const padTop = 56;
  const padBottom = 32;
  const nextPos = snapPoint({ x: minX - padX, y: minY - padTop });
  const nextWidth = Math.max(240, Math.round((maxX - minX + padX * 2) / GRID_SIZE) * GRID_SIZE);
  const nextHeight = Math.max(
    180,
    Math.round((maxY - minY + padTop + padBottom) / GRID_SIZE) * GRID_SIZE
  );

  const nextNodes = nodes.map((n) =>
    n.id === boundaryId
      ? {
          ...n,
          position: nextPos,
          data: {
            ...n.data,
            width: nextWidth,
            height: nextHeight,
          },
        }
      : n
  );

  return { nodes: nextNodes, fittedCount: members.length };
}

export function computeAlignmentGuides(draggedNode, allNodes = [], threshold = 6) {
  if (!draggedNode || draggedNode.type === 'boundary') {
    return { x: null, y: null, snapX: null, snapY: null };
  }

  const dDim = getNodeDimensions(draggedNode);
  const dLeft = draggedNode.position.x;
  const dCx = dLeft + dDim.width / 2;
  const dRight = dLeft + dDim.width;

  const dTop = draggedNode.position.y;
  const dCy = dTop + dDim.height / 2;
  const dBottom = dTop + dDim.height;

  let bestDx = threshold + 1;
  let guideX = null;
  let snapX = null;

  let bestDy = threshold + 1;
  let guideY = null;
  let snapY = null;

  for (const other of allNodes) {
    if (other.id === draggedNode.id || other.type === 'boundary' || other.selected) continue;
    const oDim = getNodeDimensions(other);
    const oLeft = other.position.x;
    const oCx = oLeft + oDim.width / 2;
    const oRight = oLeft + oDim.width;

    const oTop = other.position.y;
    const oCy = oTop + oDim.height / 2;
    const oBottom = oTop + oDim.height;

    const xPairs = [
      [dCx, oCx, oCx - dDim.width / 2],
      [dLeft, oLeft, oLeft],
      [dRight, oRight, oRight - dDim.width],
    ];
    for (const [a, b, targetLeft] of xPairs) {
      const diff = Math.abs(a - b);
      if (diff <= threshold && diff < bestDx) {
        bestDx = diff;
        guideX = b;
        snapX = targetLeft;
      }
    }

    const yPairs = [
      [dCy, oCy, oCy - dDim.height / 2],
      [dTop, oTop, oTop],
      [dBottom, oBottom, oBottom - dDim.height],
    ];
    for (const [a, b, targetTop] of yPairs) {
      const diff = Math.abs(a - b);
      if (diff <= threshold && diff < bestDy) {
        bestDy = diff;
        guideY = b;
        snapY = targetTop;
      }
    }
  }

  return { x: guideX, y: guideY, snapX, snapY };
}

export function pickClosestHandles(sourceNode, targetNode) {
  if (!sourceNode || !targetNode) {
    return { sourceHandle: 'right', targetHandle: 'left' };
  }
  const sDim = getNodeDimensions(sourceNode);
  const tDim = getNodeDimensions(targetNode);
  const sx = sourceNode.position.x + sDim.width / 2;
  const sy = sourceNode.position.y + sDim.height / 2;
  const tx = targetNode.position.x + tDim.width / 2;
  const ty = targetNode.position.y + tDim.height / 2;

  const dx = tx - sx;
  const dy = ty - sy;

  if (Math.abs(dx) >= Math.abs(dy) * 0.85) {
    return dx >= 0
      ? { sourceHandle: 'right', targetHandle: 'left' }
      : { sourceHandle: 'left', targetHandle: 'right' };
  }
  return dy >= 0
    ? { sourceHandle: 'bottom', targetHandle: 'top' }
    : { sourceHandle: 'top', targetHandle: 'bottom' };
}

export function reorientEdgesForNodes(nodes = [], edges = [], movedNodeIds = null) {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const movedSet = movedNodeIds ? new Set(movedNodeIds) : null;
  let changed = false;

  const nextEdges = edges.map((e) => {
    if (e.data?.pinHandles) return e;
    if (movedSet && !movedSet.has(e.source) && !movedSet.has(e.target)) return e;
    const sNode = nodeMap.get(e.source);
    const tNode = nodeMap.get(e.target);
    if (!sNode || !tNode) return e;
    const best = pickClosestHandles(sNode, tNode);
    if (e.sourceHandle === best.sourceHandle && e.targetHandle === best.targetHandle) {
      return e;
    }
    changed = true;
    return {
      ...e,
      sourceHandle: best.sourceHandle,
      targetHandle: best.targetHandle,
    };
  });

  return changed ? nextEdges : edges;
}

const LEGACY_HANDLE_MAP = {
  'source-right': 'right',
  'target-right': 'right',
  'source-left': 'left',
  'target-left': 'left',
  'source-top': 'top',
  'target-top': 'top',
  'source-bottom': 'bottom',
  'target-bottom': 'bottom',
  right: 'right',
  left: 'left',
  top: 'top',
  bottom: 'bottom',
};

export function normalizeHandleId(handleId, fallback) {
  if (!handleId) return fallback;
  return LEGACY_HANDLE_MAP[handleId] || fallback;
}

export function normalizeBoardState(rawNodes = [], rawEdges = []) {
  const cleanNodes = rawNodes.map((n) => {
    const isBoundary = n.type === 'boundary';
    const { simLoad: _simLoad, activePulse: _activePulse, ...cleanData } = n.data || {};
    return {
      ...n,
      zIndex: isBoundary ? -10 : 1,
      data: {
        ...cleanData,
        isInteractive: true,
      },
    };
  });

  // Always order boundaries before regular nodes so React Flow layers them behind
  cleanNodes.sort((a, b) => {
    const aB = a.type === 'boundary' ? 0 : 1;
    const bB = b.type === 'boundary' ? 0 : 1;
    return aB - bB;
  });

  const nodeMap = new Map(cleanNodes.map((n) => [n.id, n]));

  const cleanEdges = rawEdges
    .filter((e) => nodeMap.has(e.source) && nodeMap.has(e.target))
    .map((e) => {
      const sNode = nodeMap.get(e.source);
      const tNode = nodeMap.get(e.target);
      const auto = pickClosestHandles(sNode, tNode);
      return {
        ...e,
        type: 'packetEdge',
        sourceHandle: normalizeHandleId(e.sourceHandle, auto.sourceHandle),
        targetHandle: normalizeHandleId(e.targetHandle, auto.targetHandle),
        data: {
          isAnimated: true,
          pathType: 'bezier',
          lineStyle: 'solid',
          ...(e.data || {}),
          packets: [],
        },
      };
    });

  return { nodes: cleanNodes, edges: cleanEdges };
}

export function stripTransientForStorage(nodes = [], edges = []) {
  const storedNodes = nodes.map((n) => {
    const { simLoad: _s, activePulse: _a, ...restData } = n.data || {};
    return {
      id: n.id,
      type: n.type,
      position: {
        x: Math.round(n.position.x),
        y: Math.round(n.position.y),
      },
      zIndex: n.type === 'boundary' ? -10 : 1,
      data: restData,
    };
  });

  const storedEdges = edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle || 'right',
    targetHandle: e.targetHandle || 'left',
    type: 'packetEdge',
    style: e.style,
    markerEnd: e.markerEnd,
    markerStart: e.markerStart,
    data: {
      ...(e.data || {}),
      packets: [],
    },
  }));

  return { nodes: storedNodes, edges: storedEdges };
}

/**
 * Deterministic Left-to-Right topological layered layout (zero external heavy deps).
 */
export function tidyGraphLayout(nodes, edges) {
  const boundaries = nodes.filter((n) => n.type === 'boundary');
  const notes = nodes.filter((n) => n.type === 'note');
  const regular = nodes.filter((n) => n.type !== 'boundary' && n.type !== 'note');

  if (regular.length === 0) return { nodes, edges };

  // Record which regular nodes started inside each boundary so we can refit boundaries cleanly
  const boundaryMembership = new Map();
  boundaries.forEach((b) => {
    const bDim = getNodeDimensions(b);
    const bx2 = b.position.x + bDim.width;
    const by2 = b.position.y + bDim.height;
    const members = regular
      .filter((r) => {
        const rDim = getNodeDimensions(r);
        const cx = r.position.x + rDim.width / 2;
        const cy = r.position.y + rDim.height / 2;
        return cx >= b.position.x && cx <= bx2 && cy >= b.position.y && cy <= by2;
      })
      .map((r) => r.id);
    boundaryMembership.set(b.id, members);
  });

  const regIds = new Set(regular.map((n) => n.id));
  const outgoing = new Map();
  const incoming = new Map();
  regular.forEach((n) => {
    outgoing.set(n.id, []);
    incoming.set(n.id, []);
  });

  edges.forEach((e) => {
    if (regIds.has(e.source) && regIds.has(e.target) && e.source !== e.target) {
      outgoing.get(e.source).push(e.target);
      incoming.get(e.target).push(e.source);
    }
  });

  // Assign layers via cycle-safe longest-path BFS/DFS
  const layerOf = new Map();
  const roots = regular.filter((n) => n.type === 'client' || incoming.get(n.id).length === 0);
  const startSet = roots.length > 0 ? roots : [regular[0]];

  const queue = [];
  startSet.forEach((n) => {
    layerOf.set(n.id, 0);
    queue.push(n.id);
  });

  const maxLayerCap = Math.max(regular.length, 1);
  while (queue.length > 0) {
    const cur = queue.shift();
    const curLayer = layerOf.get(cur) || 0;
    for (const nxt of outgoing.get(cur) || []) {
      const candidate = curLayer + 1;
      if (candidate < maxLayerCap && (!layerOf.has(nxt) || layerOf.get(nxt) < candidate)) {
        layerOf.set(nxt, candidate);
        queue.push(nxt);
      }
    }
  }

  regular.forEach((n) => {
    if (!layerOf.has(n.id)) layerOf.set(n.id, 0);
  });

  // Group into columns
  const maxLayer = Math.max(...Array.from(layerOf.values()), 0);
  const columns = Array.from({ length: maxLayer + 1 }, () => []);
  regular.forEach((n) => {
    columns[layerOf.get(n.id)].push(n);
  });

  // Initial vertical sort by existing Y position
  columns.forEach((col) => col.sort((a, b) => a.position.y - b.position.y));

  // Two-pass barycenter crossing minimization
  const rankMap = new Map();
  const refreshRanks = () => {
    columns.forEach((col) => col.forEach((n, idx) => rankMap.set(n.id, idx)));
  };
  refreshRanks();

  for (let pass = 0; pass < 2; pass++) {
    for (let c = 1; c < columns.length; c++) {
      columns[c].sort((a, b) => {
        const aPreds = incoming.get(a.id) || [];
        const bPreds = incoming.get(b.id) || [];
        const aAvg =
          aPreds.length > 0
            ? aPreds.reduce((sum, id) => sum + (rankMap.get(id) ?? 0), 0) / aPreds.length
            : (rankMap.get(a.id) ?? 0);
        const bAvg =
          bPreds.length > 0
            ? bPreds.reduce((sum, id) => sum + (rankMap.get(id) ?? 0), 0) / bPreds.length
            : (rankMap.get(b.id) ?? 0);
        return aAvg - bAvg;
      });
      refreshRanks();
    }
  }

  const COL_GAP = 256;
  const ROW_GAP = 144;
  const CENTER_Y = 256;
  const nextPosMap = new Map();

  columns.forEach((col, colIdx) => {
    const totalHeight = (col.length - 1) * ROW_GAP;
    const startY = CENTER_Y - totalHeight / 2;
    col.forEach((node, rowIdx) => {
      nextPosMap.set(
        node.id,
        snapPoint({
          x: 64 + colIdx * COL_GAP,
          y: Math.max(64, startY + rowIdx * ROW_GAP),
        })
      );
    });
  });

  const updatedRegular = regular.map((n) => ({
    ...n,
    position: nextPosMap.get(n.id) || n.position,
  }));
  const regById = new Map(updatedRegular.map((n) => [n.id, n]));

  const updatedBoundaries = boundaries.map((b) => {
    const members = (boundaryMembership.get(b.id) || [])
      .map((id) => regById.get(id))
      .filter(Boolean);
    if (members.length === 0) return b;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    members.forEach((m) => {
      const dim = getNodeDimensions(m);
      minX = Math.min(minX, m.position.x);
      minY = Math.min(minY, m.position.y);
      maxX = Math.max(maxX, m.position.x + dim.width);
      maxY = Math.max(maxY, m.position.y + dim.height);
    });

    const padX = 36;
    const padTop = 56;
    const padBottom = 32;
    return {
      ...b,
      position: snapPoint({ x: minX - padX, y: minY - padTop }),
      data: {
        ...b.data,
        width: Math.max(260, Math.round((maxX - minX + padX * 2) / GRID_SIZE) * GRID_SIZE),
        height: Math.max(
          180,
          Math.round((maxY - minY + padTop + padBottom) / GRID_SIZE) * GRID_SIZE
        ),
      },
    };
  });

  const updatedNotes = notes.map((note, idx) => ({
    ...note,
    position: snapPoint({
      x: 64 + idx * 240,
      y: CENTER_Y + Math.ceil(regular.length / 2) * 96 + 96,
    }),
  }));

  const nextNodes = [...updatedBoundaries, ...updatedRegular, ...updatedNotes];
  const nodeLookup = new Map(nextNodes.map((n) => [n.id, n]));

  const nextEdges = edges.map((e) => {
    const s = nodeLookup.get(e.source);
    const t = nodeLookup.get(e.target);
    const handles = pickClosestHandles(s, t);
    return {
      ...e,
      sourceHandle: handles.sourceHandle,
      targetHandle: handles.targetHandle,
    };
  });

  return { nodes: nextNodes, edges: nextEdges };
}

export function alignSelectedNodes(nodes, mode) {
  const targets = nodes.filter((n) => n.selected && n.type !== 'boundary');
  if (targets.length < 2) return nodes;

  const boxes = targets.map((n) => {
    const dim = getNodeDimensions(n);
    return {
      id: n.id,
      x: n.position.x,
      y: n.position.y,
      w: dim.width,
      h: dim.height,
      cx: n.position.x + dim.width / 2,
      cy: n.position.y + dim.height / 2,
    };
  });

  const minX = Math.min(...boxes.map((b) => b.x));
  const maxX = Math.max(...boxes.map((b) => b.x + b.w));
  const avgCx = boxes.reduce((s, b) => s + b.cx, 0) / boxes.length;
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxY = Math.max(...boxes.map((b) => b.y + b.h));
  const avgCy = boxes.reduce((s, b) => s + b.cy, 0) / boxes.length;

  const boxMap = new Map(boxes.map((b) => [b.id, b]));

  return nodes.map((n) => {
    const b = boxMap.get(n.id);
    if (!b) return n;
    let nextX = b.x;
    let nextY = b.y;
    if (mode === 'left') nextX = minX;
    if (mode === 'center-x') nextX = avgCx - b.w / 2;
    if (mode === 'right') nextX = maxX - b.w;
    if (mode === 'top') nextY = minY;
    if (mode === 'center-y') nextY = avgCy - b.h / 2;
    if (mode === 'bottom') nextY = maxY - b.h;
    return {
      ...n,
      position: snapPoint({ x: nextX, y: nextY }),
    };
  });
}

export function distributeSelectedNodes(nodes, axis = 'horizontal') {
  const targets = nodes.filter((n) => n.selected && n.type !== 'boundary');
  if (targets.length < 3) return nodes;

  const sorted = [...targets].sort((a, b) =>
    axis === 'horizontal' ? a.position.x - b.position.x : a.position.y - b.position.y
  );

  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const start = axis === 'horizontal' ? first.position.x : first.position.y;
  const end = axis === 'horizontal' ? last.position.x : last.position.y;
  const step = (end - start) / (sorted.length - 1);

  const posMap = new Map();
  sorted.forEach((n, idx) => {
    posMap.set(
      n.id,
      snapPoint({
        x: axis === 'horizontal' ? start + step * idx : n.position.x,
        y: axis === 'vertical' ? start + step * idx : n.position.y,
      })
    );
  });

  return nodes.map((n) => (posMap.has(n.id) ? { ...n, position: posMap.get(n.id) } : n));
}

export function wrapSelectionInBoundary(nodes, label = 'Service Cluster · VPC') {
  const targets = nodes.filter((n) => n.selected && n.type !== 'boundary');
  if (targets.length === 0) return { nodes, boundaryNode: null };

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  targets.forEach((n) => {
    const dim = getNodeDimensions(n);
    minX = Math.min(minX, n.position.x);
    minY = Math.min(minY, n.position.y);
    maxX = Math.max(maxX, n.position.x + dim.width);
    maxY = Math.max(maxY, n.position.y + dim.height);
  });

  const padX = 36;
  const padTop = 56;
  const padBottom = 32;

  const boundaryNode = {
    id: `boundary-${Date.now()}`,
    type: 'boundary',
    zIndex: -10,
    selected: true,
    position: snapPoint({ x: minX - padX, y: minY - padTop }),
    data: {
      label,
      subLabel: `${targets.length} components`,
      color: '#3b82f6',
      width: Math.max(240, Math.round((maxX - minX + padX * 2) / GRID_SIZE) * GRID_SIZE),
      height: Math.max(180, Math.round((maxY - minY + padTop + padBottom) / GRID_SIZE) * GRID_SIZE),
      isInteractive: true,
    },
  };

  const deselected = nodes.map((n) => ({ ...n, selected: false }));
  return {
    nodes: [boundaryNode, ...deselected],
    boundaryNode,
  };
}

/**
 * URL-safe Base64 Share Codec (#board=...)
 */
export function encodeBoardToHash({ name = 'Architecture', nodes = [], edges = [] }) {
  const clean = stripTransientForStorage(nodes, edges);
  const payload = JSON.stringify({
    v: 1,
    n: name,
    nd: clean.nodes,
    ed: clean.edges,
  });
  const bytes = new TextEncoder().encode(payload);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `board=${b64}`;
}

export function decodeBoardFromHash(hashStr = '') {
  try {
    const cleanHash = String(hashStr).replace(/^#/, '');
    if (!cleanHash.startsWith('board=')) return null;
    const b64Url = cleanHash.slice('board='.length).trim();
    if (!b64Url) return null;

    let b64 = b64Url.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';

    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const jsonStr = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(jsonStr);
    if (!Array.isArray(parsed?.nd) || !Array.isArray(parsed?.ed)) return null;

    const normalized = normalizeBoardState(parsed.nd, parsed.ed);
    return {
      name: typeof parsed.n === 'string' && parsed.n.trim() ? parsed.n.trim() : 'Shared Diagram',
      nodes: normalized.nodes,
      edges: normalized.edges,
    };
  } catch {
    return null;
  }
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getHandleAnchor(node, side = 'right') {
  const dim = getNodeDimensions(node);
  const { x, y } = node.position;
  if (side === 'left') return { x, y: y + dim.height / 2 };
  if (side === 'top') return { x: x + dim.width / 2, y };
  if (side === 'bottom') return { x: x + dim.width / 2, y: y + dim.height };
  return { x: x + dim.width, y: y + dim.height / 2 };
}

/**
 * Generates a crisp standalone vector SVG diagram matching Graphite Dark or Daylight theme.
 */
export function generateBoardSvg(
  nodes = [],
  edges = [],
  theme = 'dark',
  boardTitle = 'SystemBlocks'
) {
  const isLight = theme === 'light';
  const canvasBg = isLight ? '#f7f7f5' : '#0f1115';
  const cardBg = isLight ? '#ffffff' : '#17191f';
  const subBg = isLight ? '#f4f5f7' : '#101216';
  const borderStroke = isLight ? '#d8dce5' : '#2a2e39';
  const ink = isLight ? '#111318' : '#f3f4f6';
  const inkMuted = isLight ? '#5d6576' : '#8b92a1';
  const dotColor = isLight ? 'rgba(17,19,24,0.12)' : 'rgba(255,255,255,0.09)';

  let minX = 0;
  let minY = 0;
  let maxX = 800;
  let maxY = 520;

  if (nodes.length > 0) {
    minX = Infinity;
    minY = Infinity;
    maxX = -Infinity;
    maxY = -Infinity;
    nodes.forEach((n) => {
      const dim = getNodeDimensions(n);
      minX = Math.min(minX, n.position.x);
      minY = Math.min(minY, n.position.y);
      maxX = Math.max(maxX, n.position.x + dim.width);
      maxY = Math.max(maxY, n.position.y + dim.height);
    });
  }

  const pad = 64;
  const vbX = Math.floor(minX - pad);
  const vbY = Math.floor(minY - pad);
  const vbW = Math.max(480, Math.ceil(maxX - minX + pad * 2));
  const vbH = Math.max(320, Math.ceil(maxY - minY + pad * 2));

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const boundaries = nodes.filter((n) => n.type === 'boundary');
  const foregroundNodes = nodes.filter((n) => n.type !== 'boundary');

  const boundaryMarkup = boundaries
    .map((b) => {
      const dim = getNodeDimensions(b);
      const pal = resolveSemanticPalette(b.data?.color, 'neutral', theme);
      return `
      <g transform="translate(${b.position.x}, ${b.position.y})">
        <rect width="${dim.width}" height="${dim.height}" rx="12" fill="${pal.tintBg}" stroke="${pal.stroke}" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="6 4" />
        <text x="16" y="24" fill="${ink}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600">${escapeXml(b.data?.label || 'Boundary')}</text>
        ${
          b.data?.subLabel
            ? `<text x="16" y="40" fill="${inkMuted}" font-family="JetBrains Mono, monospace" font-size="9.5">${escapeXml(b.data.subLabel)}</text>`
            : ''
        }
      </g>`;
    })
    .join('\n');

  const edgeMarkup = edges
    .map((e, idx) => {
      const sNode = nodeMap.get(e.source);
      const tNode = nodeMap.get(e.target);
      if (!sNode || !tNode) return '';

      const sSide = normalizeHandleId(e.sourceHandle, 'right');
      const tSide = normalizeHandleId(e.targetHandle, 'left');
      const sPt = getHandleAnchor(sNode, sSide);
      const tPt = getHandleAnchor(tNode, tSide);

      const pal = resolveSemanticPalette(e.data?.color || e.style?.stroke, 'blue', theme);
      const stroke = pal.stroke;
      const dash = e.data?.lineStyle === 'dashed' ? ' stroke-dasharray="6 4"' : '';

      let d = '';
      if (e.data?.pathType === 'straight') {
        d = `M ${sPt.x} ${sPt.y} L ${tPt.x} ${tPt.y}`;
      } else {
        const dx = Math.max(Math.abs(tPt.x - sPt.x) * 0.45, 36);
        const dy = Math.max(Math.abs(tPt.y - sPt.y) * 0.45, 36);
        const c1x = sSide === 'left' ? sPt.x - dx : sSide === 'right' ? sPt.x + dx : sPt.x;
        const c1y = sSide === 'top' ? sPt.y - dy : sSide === 'bottom' ? sPt.y + dy : sPt.y;
        const c2x = tSide === 'left' ? tPt.x - dx : tSide === 'right' ? tPt.x + dx : tPt.x;
        const c2y = tSide === 'top' ? tPt.y - dy : tSide === 'bottom' ? tPt.y + dy : tPt.y;
        d = `M ${sPt.x} ${sPt.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tPt.x} ${tPt.y}`;
      }

      const mx = (sPt.x + tPt.x) / 2;
      const my = (sPt.y + tPt.y) / 2 - 10;
      const label = e.data?.label ? String(e.data.label) : '';
      const lw = Math.max(label.length * 6.2 + 14, 34);

      return `
      <g>
        <defs>
          <marker id="arrow-${idx}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="${stroke}" />
          </marker>
        </defs>
        <path d="${d}" fill="none" stroke="${stroke}" stroke-width="1.75"${dash} marker-end="url(#arrow-${idx})" />
        ${
          label
            ? `<rect x="${mx - lw / 2}" y="${my - 9}" width="${lw}" height="18" rx="4" fill="${cardBg}" stroke="${stroke}" stroke-opacity="0.55" stroke-width="1" />
               <text x="${mx}" y="${my + 3}" text-anchor="middle" fill="${ink}" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="500">${escapeXml(label)}</text>`
            : ''
        }
      </g>`;
    })
    .join('\n');

  const nodeMarkup = foregroundNodes
    .map((n) => {
      const dim = getNodeDimensions(n);
      const meta = getComponentVisualMeta(n.type, n.data);
      const pal = resolveSemanticPalette(n.data?.color, meta.family, theme);
      const isNote = n.type === 'note';
      const title = n.data?.label || meta.roleLabel;
      const sub = n.data?.subLabel || '';

      return `
      <g transform="translate(${n.position.x}, ${n.position.y})">
        <rect width="${dim.width}" height="${dim.height}" rx="10" fill="${cardBg}" stroke="${
          n.data?.isCrashed ? '#ef4444' : borderStroke
        }" stroke-width="1" ${isNote ? 'stroke-dasharray="5 3"' : ''} />
        ${
          !isNote
            ? `<path d="M 8 1.25 L ${dim.width - 8} 1.25" stroke="${
                n.data?.isCrashed ? '#ef4444' : pal.stroke
              }" stroke-width="2.5" stroke-linecap="round" />`
            : ''
        }
        <text x="${dim.width / 2}" y="24" text-anchor="middle" fill="${pal.accent}" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="600">${escapeXml(
          n.data?.isCrashed ? 'OFFLINE' : meta.roleLabel
        )}</text>
        <text x="${dim.width / 2}" y="46" text-anchor="middle" fill="${ink}" font-family="Inter, -apple-system, sans-serif" font-size="12" font-weight="600">${escapeXml(title)}</text>
        ${
          sub
            ? `<rect x="10" y="56" width="${Math.max(dim.width - 20, 40)}" height="22" rx="5" fill="${subBg}" stroke="${borderStroke}" stroke-width="0.75" />
               <text x="${dim.width / 2}" y="70" text-anchor="middle" fill="${inkMuted}" font-family="JetBrains Mono, monospace" font-size="9.5">${escapeXml(sub.slice(0, 26))}</text>`
            : ''
        }
      </g>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" width="${vbW}" height="${vbH}">
  <defs>
    <pattern id="sb-grid" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.1" fill="${dotColor}" />
    </pattern>
  </defs>
  <rect x="${vbX}" y="${vbY}" width="${vbW}" height="${vbH}" fill="${canvasBg}" />
  <rect x="${vbX}" y="${vbY}" width="${vbW}" height="${vbH}" fill="url(#sb-grid)" />
  ${boundaryMarkup}
  ${edgeMarkup}
  ${nodeMarkup}
  <text x="${vbX + vbW - 18}" y="${vbY + vbH - 16}" text-anchor="end" fill="${inkMuted}" font-family="JetBrains Mono, monospace" font-size="10">${escapeXml(boardTitle)} · systemblocks.dev</text>
</svg>`;
}

export function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function exportBoardPng(
  nodes = [],
  edges = [],
  theme = 'dark',
  boardTitle = 'SystemBlocks',
  filename = 'systemblocks.png'
) {
  return new Promise((resolve, reject) => {
    try {
      const svgString = generateBoardSvg(nodes, edges, theme, boardTitle);
      const widthMatch = svgString.match(/width="(\d+)"/);
      const heightMatch = svgString.match(/height="(\d+)"/);
      const baseW = widthMatch ? Number(widthMatch[1]) : 960;
      const baseH = heightMatch ? Number(heightMatch[1]) : 640;
      const scale = 2;

      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = baseW * scale;
          canvas.height = baseH * scale;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(url);
            reject(new Error('Canvas context unavailable'));
            return;
          }
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0, baseW, baseH);
          URL.revokeObjectURL(url);

          canvas.toBlob((pngBlob) => {
            if (!pngBlob) {
              reject(new Error('PNG encoding failed'));
              return;
            }
            const pngUrl = URL.createObjectURL(pngBlob);
            const a = document.createElement('a');
            a.href = pngUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(pngUrl), 500);
            resolve(true);
          }, 'image/png');
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };

      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };

      img.src = url;
    } catch (err) {
      reject(err);
    }
  });
}
