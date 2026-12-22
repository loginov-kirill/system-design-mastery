import React, { useCallback, useState, useRef, useEffect, useMemo } from 'react';
import ReactFlow, {
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  updateEdge,
  Controls,
  MiniMap,
  Panel,
  MarkerType,
  ConnectionMode,
  SelectionMode,
  PanOnScrollMode,
} from 'reactflow';
import 'reactflow/dist/style.css';
import {
  Blocks,
  Sliders,
  Layers,
  Activity,
  Plus,
  Play,
  Pause,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { WHITEBOARD_TEMPLATES, cloneTemplate } from '../components/whiteboard/whiteboardTemplates';
import {
  WHITEBOARD_NODE_TYPES,
  WHITEBOARD_EDGE_TYPES,
} from '../components/whiteboard/whiteboardFlowTypes';
import { WhiteboardActionsContext } from '../components/whiteboard/WhiteboardContext';
import {
  getComponentVisualMeta,
  inferSmartEdgeDefaults,
  FLAT_CATALOG_ITEMS,
} from '../components/whiteboard/whiteboardCatalog';
import WhiteboardToolbox from '../components/whiteboard/WhiteboardToolbox';
import WhiteboardInspector from '../components/whiteboard/WhiteboardInspector';
import WhiteboardTopBar from '../components/whiteboard/WhiteboardTopBar';
import WhiteboardBottomDock from '../components/whiteboard/WhiteboardBottomDock';
import WhiteboardQuickConnect from '../components/whiteboard/WhiteboardQuickConnect';
import WhiteboardContextMenu from '../components/whiteboard/WhiteboardContextMenu';
import { useWhiteboardSimulation } from '../components/whiteboard/useWhiteboardSimulation';
import {
  GRID_SIZE,
  snapPoint,
  pickClosestHandles,
  reorientEdgesForNodes,
  normalizeHandleId,
  normalizeBoardState,
  stripTransientForStorage,
  tidyGraphLayout,
  alignSelectedNodes,
  distributeSelectedNodes,
  wrapSelectionInBoundary,
  findCollisionFreePosition,
  findNextChainPosition,
  findBoundaryEnclosedNodeIds,
  fitBoundaryToEnclosedNodes,
  computeAlignmentGuides,
  encodeBoardToHash,
  decodeBoardFromHash,
  generateBoardSvg,
  downloadTextFile,
  exportBoardPng,
} from '../components/whiteboard/whiteboardLayoutAndExport';

const STORAGE_KEY = 'sys_whiteboard';
const WORKSPACES_KEY = 'sys_whiteboard_workspaces';
const TRACKPAD_PREF_KEY = 'sys_whiteboard_trackpad';

function loadSavedWorkspaces() {
  try {
    const raw = localStorage.getItem(WORKSPACES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialTrackpadPref() {
  try {
    return localStorage.getItem(TRACKPAD_PREF_KEY) === '1';
  } catch {
    return false;
  }
}

function loadInitialWhiteboard() {
  // 1. Check shareable URL hash (#board=...)
  if (typeof window !== 'undefined' && window.location.hash.includes('board=')) {
    const shared = decodeBoardFromHash(window.location.hash);
    if (shared) {
      return {
        name: shared.name,
        nodes: shared.nodes,
        edges: shared.edges,
        template: shared.nodes.length === 0 && shared.edges.length === 0 ? 'blank' : 'custom',
      };
    }
  }

  // 2. Load active board from localStorage
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed?.nodes) && Array.isArray(parsed?.edges)) {
        const normalized = normalizeBoardState(parsed.nodes, parsed.edges);
        const inferredTemplate =
          parsed.template ||
          (normalized.nodes.length === 0 && normalized.edges.length === 0 ? 'blank' : 'custom');
        return {
          name:
            parsed.name || WHITEBOARD_TEMPLATES[inferredTemplate]?.name || 'Custom Architecture',
          nodes: normalized.nodes,
          edges: normalized.edges,
          template: inferredTemplate,
        };
      }
    }
  } catch (err) {
    console.error('Error loading saved whiteboard', err);
  }

  // 3. Default to Three-Tier Architecture
  const basic = cloneTemplate('basic');
  const normalized = normalizeBoardState(basic.nodes, basic.edges);
  return {
    name: WHITEBOARD_TEMPLATES.basic.name,
    nodes: normalized.nodes,
    edges: normalized.edges,
    template: 'basic',
  };
}

function buildStyledEdge({
  source,
  target,
  sourceHandle = 'right',
  targetHandle = 'left',
  color = '#3b82f6',
  label = '',
  lineStyle = 'solid',
  pathType = 'bezier',
}) {
  return {
    id: `e-${source}-${target}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    source,
    target,
    sourceHandle,
    targetHandle,
    type: 'packetEdge',
    style: { stroke: color, strokeWidth: 1.75 },
    markerEnd: {
      type: MarkerType?.ArrowClosed || 'arrowclosed',
      width: 14,
      height: 14,
      color,
    },
    data: {
      isAnimated: true,
      color,
      label,
      pathType,
      lineStyle,
      packets: [],
    },
  };
}

export default function Whiteboard() {
  const appCtx = useAppContext();
  const theme = appCtx?.theme || 'dark';

  const [initialBoard] = useState(loadInitialWhiteboard);
  const [boardName, setBoardName] = useState(initialBoard.name);
  const [nodes, setNodes, onNodesChange] = useNodesState(initialBoard.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialBoard.edges);

  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState(null);
  const [activeTemplate, setActiveTemplate] = useState(initialBoard.template);
  const [mobileTab, setMobileTab] = useState('canvas'); // 'toolbox' | 'canvas' | 'inspector'

  // Studio UI toggles
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  // Default 'pointer' pans on empty canvas drag AND moves nodes on node drag (Shift+drag box-selects!)
  const [toolMode, setToolMode] = useState('pointer'); // 'pointer' | 'box' | 'pan'
  const [panOnScroll, setPanOnScroll] = useState(loadInitialTrackpadPref);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showMiniMap, setShowMiniMap] = useState(false);
  const [workspacesOpen, setWorkspacesOpen] = useState(false);
  const [savedWorkspaces, setSavedWorkspaces] = useState(loadSavedWorkspaces);

  // Interactive Canvas Overlays (Quick-Connect / Quick-Add, Context Menu, Wire Connect State, Alignment Guides)
  const [quickPicker, setQuickPicker] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);
  const [isConnectingWire, setIsConnectingWire] = useState(false);
  const [alignmentGuides, setAlignmentGuides] = useState({ x: null, y: null, vp: null });

  // Refs
  const reactFlowWrapper = useRef(null);
  const fileInputRef = useRef(null);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const pasteCascadeRef = useRef(1);
  const inspectorHistoryRecordedRef = useRef(false);
  const preDragSnapshotRef = useRef(null);
  const boundaryDragRef = useRef(null);
  const connectStartRef = useRef(null);
  const edgeUpdateSuccessfulRef = useRef(true);

  // Undo / Redo & Clipboard
  const [history, setHistory] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const clipboardRef = useRef({ nodes: [], edges: [] });
  const [hasClipboard, setHasClipboard] = useState(false);
  const [toastState, setToastState] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg, opts = {}) => {
    setToastState({ text: msg, showUndo: Boolean(opts.showUndo) });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastState(null), opts.showUndo ? 4200 : 2500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleTogglePanOnScroll = useCallback(() => {
    setPanOnScroll((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(TRACKPAD_PREF_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage error
      }
      showToast(
        next
          ? 'Trackpad mode: 2-finger scroll pans, pinch/Ctrl+scroll zooms'
          : 'Mouse wheel mode: scroll zooms, drag canvas pans'
      );
      return next;
    });
  }, [showToast]);

  // Simulation engine
  const {
    isLiveRunning,
    isSimulating,
    trafficRate,
    setTrafficRate,
    metrics,
    triggerBurst,
    toggleLiveStream,
    injectFromNode,
    stopAndClearPackets,
  } = useWhiteboardSimulation({
    nodes,
    edges,
    setNodes,
    setEdges,
  });

  // Derive active selected node / edge directly from live state
  const selectedNodesList = useMemo(() => nodes.filter((n) => n.selected), [nodes]);
  const selectedNode = useMemo(() => {
    if (selectedNodeId) {
      const found = nodes.find((n) => n.id === selectedNodeId);
      if (found) return found;
    }
    return selectedNodesList.length === 1 ? selectedNodesList[0] : null;
  }, [nodes, selectedNodeId, selectedNodesList]);

  const selectedEdge = useMemo(() => {
    if (selectedEdgeId) {
      const found = edges.find((e) => e.id === selectedEdgeId);
      if (found) return found;
    }
    const sel = edges.filter((e) => e.selected);
    return sel.length === 1 ? sel[0] : null;
  }, [edges, selectedEdgeId]);

  const canChainFromSelection = Boolean(
    selectedNode &&
    selectedNodesList.length <= 1 &&
    selectedNode.type !== 'boundary' &&
    selectedNode.type !== 'note'
  );

  // Reset per-selection inspector focus history guard whenever selection changes
  useEffect(() => {
    inspectorHistoryRecordedRef.current = false;
  }, [selectedNode?.id, selectedEdge?.id]);

  // Persist structural board state cleanly to localStorage
  const saveToLocalStorage = useCallback(
    (currentNodes, currentEdges, templateOverride, nameOverride) => {
      try {
        const clean = stripTransientForStorage(currentNodes, currentEdges);
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            name: nameOverride ?? boardName,
            nodes: clean.nodes,
            edges: clean.edges,
            template: templateOverride ?? activeTemplate,
          })
        );
      } catch {
        // Ignore storage quota errors
      }
    },
    [activeTemplate, boardName]
  );

  // Sync structural updates when no transient packet frames are mutating edges
  useEffect(() => {
    if (!isSimulating && metrics.inFlight === 0) {
      saveToLocalStorage(nodes, edges, activeTemplate, boardName);
    }
  }, [nodes, edges, activeTemplate, boardName, isSimulating, metrics.inFlight, saveToLocalStorage]);

  // Undo / Redo Snapshot Helpers
  const pushStateToHistory = useCallback((currentNodes, currentEdges) => {
    const clean = stripTransientForStorage(currentNodes, currentEdges);
    setHistory((prev) => [...prev.slice(-49), clean]);
    setRedoStack([]);
  }, []);

  const recordInspectorHistoryOnce = useCallback(() => {
    if (!inspectorHistoryRecordedRef.current) {
      pushStateToHistory(nodes, edges);
      inspectorHistoryRecordedRef.current = true;
    }
  }, [nodes, edges, pushStateToHistory]);

  const handleUndo = useCallback(() => {
    if (history.length === 0) {
      showToast('Nothing to undo');
      return;
    }
    const previous = history[history.length - 1];
    const remaining = history.slice(0, -1);
    const currentClean = stripTransientForStorage(nodes, edges);

    setRedoStack((prev) => [...prev, currentClean]);
    setHistory(remaining);

    const normalized = normalizeBoardState(previous.nodes, previous.edges);
    setNodes(normalized.nodes);
    setEdges(normalized.edges);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    saveToLocalStorage(normalized.nodes, normalized.edges);
    showToast('Undid last change');
  }, [history, nodes, edges, setNodes, setEdges, saveToLocalStorage, showToast]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) {
      showToast('Nothing to redo');
      return;
    }
    const next = redoStack[redoStack.length - 1];
    const remaining = redoStack.slice(0, -1);
    const currentClean = stripTransientForStorage(nodes, edges);

    setHistory((prev) => [...prev, currentClean]);
    setRedoStack(remaining);

    const normalized = normalizeBoardState(next.nodes, next.edges);
    setNodes(normalized.nodes);
    setEdges(normalized.edges);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    saveToLocalStorage(normalized.nodes, normalized.edges);
    showToast('Redid change');
  }, [redoStack, nodes, edges, setNodes, setEdges, saveToLocalStorage, showToast]);

  // VPC Boundary Group Drag + Live Alignment Guides
  const onNodeDragStart = useCallback(
    (event, node) => {
      preDragSnapshotRef.current = {
        nodeId: node.id,
        x: node.position.x,
        y: node.position.y,
        snapshot: stripTransientForStorage(nodes, edges),
      };

      if (node.type === 'boundary' && !event?.altKey) {
        const enclosedIds = findBoundaryEnclosedNodeIds(node, nodes);
        const childPositions = new Map();
        nodes.forEach((n) => {
          if (enclosedIds.includes(n.id) && !n.selected) {
            childPositions.set(n.id, { x: n.position.x, y: n.position.y });
          }
        });
        boundaryDragRef.current =
          childPositions.size > 0
            ? {
                boundaryId: node.id,
                startX: node.position.x,
                startY: node.position.y,
                childPositions,
              }
            : null;
      } else {
        boundaryDragRef.current = null;
      }
    },
    [nodes, edges]
  );

  const onNodeDrag = useCallback(
    (_event, node) => {
      const bDrag = boundaryDragRef.current;
      if (bDrag && bDrag.boundaryId === node.id) {
        const dx = node.position.x - bDrag.startX;
        const dy = node.position.y - bDrag.startY;
        setNodes((nds) =>
          nds.map((n) => {
            const startPos = bDrag.childPositions.get(n.id);
            if (!startPos) return n;
            return {
              ...n,
              position: {
                x: startPos.x + dx,
                y: startPos.y + dy,
              },
            };
          })
        );
        return;
      }

      if (node.type !== 'boundary' && selectedNodesList.length <= 1) {
        const guides = computeAlignmentGuides(node, nodes, 6);
        const vp = reactFlowInstance?.getViewport?.() || { x: 0, y: 0, zoom: 1 };
        setAlignmentGuides((prev) => {
          if (prev.x === guides.x && prev.y === guides.y) return prev;
          return { x: guides.x, y: guides.y, vp };
        });
      }
    },
    [nodes, selectedNodesList.length, reactFlowInstance, setNodes]
  );

  const onNodeDragStop = useCallback(
    (_event, node) => {
      const bDrag = boundaryDragRef.current;
      boundaryDragRef.current = null;
      setAlignmentGuides((prev) =>
        prev.x !== null || prev.y !== null ? { x: null, y: null, vp: null } : prev
      );
      const pre = preDragSnapshotRef.current;
      preDragSnapshotRef.current = null;
      if (!pre || !node) return;
      if (Math.abs(node.position.x - pre.x) > 1 || Math.abs(node.position.y - pre.y) > 1) {
        setHistory((prev) => [...prev.slice(-49), pre.snapshot]);
        setRedoStack([]);

        // Keep connected wires untangled by snapping ports to closest facing sides
        const movedIds = [
          node.id,
          ...nodes.filter((n) => n.selected).map((n) => n.id),
          ...(bDrag ? Array.from(bDrag.childPositions.keys()) : []),
        ];
        const updatedNodes = nodes.map((n) => (n.id === node.id ? node : n));
        setEdges((eds) => reorientEdgesForNodes(updatedNodes, eds, movedIds));
      }
    },
    [nodes, setEdges]
  );

  // Apply Template (non-destructive via Undo history + Undo toast!)
  const applyTemplate = useCallback(
    (key) => {
      const tpl = WHITEBOARD_TEMPLATES[key];
      if (!tpl) return;
      const hadExistingNodes = nodes.length > 0;
      pushStateToHistory(nodes, edges);
      stopAndClearPackets();

      const cloned = cloneTemplate(key);
      const normalized = normalizeBoardState(cloned.nodes, cloned.edges);
      setNodes(normalized.nodes);
      setEdges(normalized.edges);
      setBoardName(tpl.name);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setQuickPicker(null);
      setContextMenu(null);
      setActiveTemplate(key);
      saveToLocalStorage(normalized.nodes, normalized.edges, key, tpl.name);
      setMobileTab('canvas');

      if (hadExistingNodes) {
        showToast(`Loaded "${tpl.name}"`, { showUndo: true });
      }

      if (normalized.nodes.length > 0 && reactFlowInstance?.fitView) {
        setTimeout(() => reactFlowInstance.fitView({ padding: 0.16, duration: 220 }), 30);
      }
    },
    [
      nodes,
      edges,
      pushStateToHistory,
      stopAndClearPackets,
      setNodes,
      setEdges,
      saveToLocalStorage,
      reactFlowInstance,
      showToast,
    ]
  );

  const getViewportCenterFlowPos = useCallback(
    (type = 'server') => {
      if (reactFlowWrapper.current && reactFlowInstance?.screenToFlowPosition) {
        const rect = reactFlowWrapper.current.getBoundingClientRect();
        const centerFlow = reactFlowInstance.screenToFlowPosition({
          x: rect.left + rect.width * 0.46,
          y: rect.top + rect.height * 0.44,
        });
        return {
          x: centerFlow.x - (type === 'boundary' ? 220 : 78),
          y: centerFlow.y - (type === 'boundary' ? 160 : 46),
        };
      }
      return { x: 240, y: 180 };
    },
    [reactFlowInstance]
  );

  // Smart Collision-Free Node Spawning (optionally auto-wired from sourceNode!)
  const spawnComponent = useCallback(
    (type, details, opts = {}) => {
      pushStateToHistory(nodes, edges);
      const id = `${type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const isBoundary = type === 'boundary';
      const sourceNode = opts.sourceNodeId ? nodes.find((n) => n.id === opts.sourceNodeId) : null;

      let position;
      if (opts.explicitFlowPos) {
        const centered = {
          x: opts.explicitFlowPos.x - (isBoundary ? 220 : 78),
          y: opts.explicitFlowPos.y - (isBoundary ? 60 : 46),
        };
        position = snapToGrid ? snapPoint(centered) : centered;
      } else if (sourceNode && !isBoundary) {
        position = findNextChainPosition(sourceNode, nodes, type, details, snapToGrid);
      } else if (canChainFromSelection && selectedNode && !isBoundary) {
        // Place neatly to the right of the currently selected node without overlapping
        position = findNextChainPosition(selectedNode, nodes, type, details, snapToGrid);
      } else {
        const preferred = getViewportCenterFlowPos(type);
        position = findCollisionFreePosition(nodes, preferred, type, details, snapToGrid);
      }

      const newNode = {
        id,
        type,
        zIndex: isBoundary ? -10 : 1,
        selected: true,
        position,
        data: {
          ...details,
          isInteractive: true,
        },
      };

      const deselected = nodes.map((n) => ({ ...n, selected: false }));
      const nextNodes = isBoundary ? [newNode, ...deselected] : [...deselected, newNode];

      let nextEdges = edges.map((e) => ({ ...e, selected: false }));
      if (sourceNode && !isBoundary) {
        const autoHandles = pickClosestHandles(sourceNode, newNode);
        const smartEdge = inferSmartEdgeDefaults(sourceNode, type, details);
        const createdEdge = buildStyledEdge({
          source: sourceNode.id,
          target: id,
          sourceHandle: normalizeHandleId(opts.sourceHandle, autoHandles.sourceHandle),
          targetHandle: autoHandles.targetHandle,
          color: smartEdge.color,
          label: smartEdge.label,
          lineStyle: smartEdge.lineStyle,
        });
        nextEdges = [...nextEdges, createdEdge];
      }

      setNodes(nextNodes);
      setEdges(nextEdges);
      setSelectedNodeId(id);
      setSelectedEdgeId(null);
      setActiveTemplate('custom');
      saveToLocalStorage(nextNodes, nextEdges, 'custom');
      setMobileTab('canvas');

      // Gently pan viewport if newly spawned component falls outside visible canvas bounds
      if (
        !opts.explicitFlowPos &&
        reactFlowWrapper.current &&
        reactFlowInstance?.flowToScreenPosition &&
        reactFlowInstance?.getViewport &&
        reactFlowInstance?.setViewport
      ) {
        const rect = reactFlowWrapper.current.getBoundingClientRect();
        const screenPt = reactFlowInstance.flowToScreenPosition({
          x: position.x + 78,
          y: position.y + 48,
        });
        const margin = 72;
        const outOfBounds =
          screenPt.x < rect.left + margin ||
          screenPt.x > rect.right - margin ||
          screenPt.y < rect.top + margin ||
          screenPt.y > rect.bottom - margin;
        if (outOfBounds) {
          const vp = reactFlowInstance.getViewport();
          const targetScreenX = rect.left + rect.width * 0.62;
          const targetScreenY = rect.top + rect.height * 0.5;
          reactFlowInstance.setViewport(
            {
              x: vp.x + (targetScreenX - screenPt.x),
              y: vp.y + (targetScreenY - screenPt.y),
              zoom: vp.zoom,
            },
            { duration: 200 }
          );
        }
      }

      return id;
    },
    [
      nodes,
      edges,
      snapToGrid,
      canChainFromSelection,
      selectedNode,
      reactFlowInstance,
      getViewportCenterFlowPos,
      pushStateToHistory,
      setNodes,
      setEdges,
      saveToLocalStorage,
    ]
  );

  const addComponent = useCallback(
    (type, details) => {
      spawnComponent(type, details);
    },
    [spawnComponent]
  );

  const chainComponentFromSelection = useCallback(
    (type, details) => {
      if (selectedNode && selectedNode.type !== 'boundary' && selectedNode.type !== 'note') {
        spawnComponent(type, details, { sourceNodeId: selectedNode.id });
        showToast(`Connected ${details.label || type}`);
      } else {
        spawnComponent(type, details);
      }
    },
    [selectedNode, spawnComponent, showToast]
  );

  // Pure Node Data Updater
  const updateNodeData = useCallback(
    (nodeId, updatedFields) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                data: {
                  ...n.data,
                  ...updatedFields,
                },
              }
            : n
        )
      );
      setActiveTemplate('custom');
    },
    [setNodes]
  );

  const handleInlineNodeUpdate = useCallback(
    (nodeId, updatedFields) => {
      pushStateToHistory(nodes, edges);
      updateNodeData(nodeId, updatedFields);
    },
    [nodes, edges, pushStateToHistory, updateNodeData]
  );

  const handleToggleNodeCrash = useCallback(
    (nodeId) => {
      const target = nodes.find((n) => n.id === nodeId);
      if (!target) return;
      pushStateToHistory(nodes, edges);
      const nextCrash = !target.data?.isCrashed;
      updateNodeData(nodeId, { isCrashed: nextCrash });
      showToast(
        nextCrash
          ? `${target.data?.label || 'Node'} crashed (OFFLINE)`
          : `${target.data?.label || 'Node'} restored online`
      );
    },
    [nodes, edges, pushStateToHistory, updateNodeData, showToast]
  );

  const handleRestoreAllNodes = useCallback(() => {
    const hasOffline = nodes.some((n) => n.data?.isCrashed);
    if (!hasOffline) return;
    pushStateToHistory(nodes, edges);
    setNodes((nds) =>
      nds.map((n) => (n.data?.isCrashed ? { ...n, data: { ...n.data, isCrashed: false } } : n))
    );
    showToast('Restored all nodes online');
  }, [nodes, edges, pushStateToHistory, setNodes, showToast]);

  const handleFitBoundary = useCallback(
    (boundaryId) => {
      const { nodes: nextNodes, fittedCount } = fitBoundaryToEnclosedNodes(boundaryId, nodes);
      if (fittedCount === 0) {
        showToast('Place or drag components inside the VPC zone first');
        return;
      }
      pushStateToHistory(nodes, edges);
      setNodes(nextNodes);
      setActiveTemplate('custom');
      showToast(`Fitted VPC around ${fittedCount} component${fittedCount > 1 ? 's' : ''}`);
    },
    [nodes, edges, pushStateToHistory, setNodes, showToast]
  );

  // Pure Edge Property Updater
  const updateEdgeProps = useCallback(
    (edgeId, patch) => {
      setEdges((eds) =>
        eds.map((e) => {
          if (e.id !== edgeId) return e;
          const nextColor = patch.color ?? e.data?.color ?? e.style?.stroke ?? '#3b82f6';
          const nextData = {
            ...e.data,
            ...patch,
            color: nextColor,
          };
          const marker = {
            type: MarkerType?.ArrowClosed || 'arrowclosed',
            width: 14,
            height: 14,
            color: nextColor,
          };
          return {
            ...e,
            style: { ...e.style, stroke: nextColor },
            markerEnd: marker,
            markerStart: nextData.bidirectional ? marker : undefined,
            data: nextData,
          };
        })
      );
      setActiveTemplate('custom');
    },
    [setEdges]
  );

  const handleInlineEdgeUpdate = useCallback(
    (edgeId, patch) => {
      pushStateToHistory(nodes, edges);
      updateEdgeProps(edgeId, patch);
    },
    [nodes, edges, pushStateToHistory, updateEdgeProps]
  );

  const handleCycleEdgeCurve = useCallback(
    (edgeId) => {
      const target = edges.find((e) => e.id === edgeId);
      if (!target) return;
      const order = ['bezier', 'smoothstep', 'straight'];
      const cur = target.data?.pathType || 'bezier';
      const nextCurve = order[(order.indexOf(cur) + 1) % order.length];
      pushStateToHistory(nodes, edges);
      updateEdgeProps(edgeId, { pathType: nextCurve });
      const labelMap = {
        bezier: 'Bezier curve',
        smoothstep: 'Orthogonal step',
        straight: 'Straight line',
      };
      showToast(`Wire curve: ${labelMap[nextCurve]}`);
    },
    [edges, nodes, pushStateToHistory, updateEdgeProps, showToast]
  );

  const reverseEdgeDirection = useCallback(
    (edgeId) => {
      pushStateToHistory(nodes, edges);
      const nodeMap = new Map(nodes.map((n) => [n.id, n]));
      setEdges((eds) =>
        eds.map((e) => {
          if (e.id !== edgeId) return e;
          const newSource = e.target;
          const newTarget = e.source;
          const auto = pickClosestHandles(nodeMap.get(newSource), nodeMap.get(newTarget));
          return {
            ...e,
            source: newSource,
            target: newTarget,
            sourceHandle: auto.sourceHandle,
            targetHandle: auto.targetHandle,
          };
        })
      );
      setActiveTemplate('custom');
      showToast('Reversed connection direction');
    },
    [nodes, edges, pushStateToHistory, setEdges, showToast]
  );

  // Drag-to-Reconnect Existing Edges
  const onEdgeUpdateStart = useCallback(() => {
    edgeUpdateSuccessfulRef.current = false;
  }, []);

  const onEdgeUpdate = useCallback(
    (oldEdge, newConnection) => {
      if (
        !newConnection?.source ||
        !newConnection?.target ||
        newConnection.source === newConnection.target
      ) {
        return;
      }
      edgeUpdateSuccessfulRef.current = true;
      pushStateToHistory(nodes, edges);
      const sNode = nodes.find((n) => n.id === newConnection.source);
      const tNode = nodes.find((n) => n.id === newConnection.target);
      const auto = pickClosestHandles(sNode, tNode);
      const normalizedConn = {
        ...newConnection,
        sourceHandle: normalizeHandleId(newConnection.sourceHandle, auto.sourceHandle),
        targetHandle: normalizeHandleId(newConnection.targetHandle, auto.targetHandle),
      };
      const isPinned =
        normalizedConn.sourceHandle !== auto.sourceHandle ||
        normalizedConn.targetHandle !== auto.targetHandle;
      setEdges((els) =>
        updateEdge(oldEdge, normalizedConn, els).map((e) =>
          e.id === oldEdge.id ? { ...e, data: { ...e.data, pinHandles: isPinned } } : e
        )
      );
      setActiveTemplate('custom');
      showToast('Reconnected wire');
    },
    [nodes, edges, pushStateToHistory, setEdges, showToast]
  );

  const onEdgeUpdateEnd = useCallback(() => {
    edgeUpdateSuccessfulRef.current = true;
  }, []);

  // Delete Helpers
  const deleteNode = useCallback(
    (nodeId) => {
      pushStateToHistory(nodes, edges);
      const nextNodes = nodes.filter((n) => n.id !== nodeId);
      const nextEdges = edges.filter((e) => e.source !== nodeId && e.target !== nodeId);
      setNodes(nextNodes);
      setEdges(nextEdges);
      setSelectedNodeId(null);
      setActiveTemplate('custom');
      saveToLocalStorage(nextNodes, nextEdges, 'custom');
      showToast('Deleted component', { showUndo: true });
    },
    [nodes, edges, pushStateToHistory, setNodes, setEdges, saveToLocalStorage, showToast]
  );

  const deleteEdge = useCallback(
    (edgeId) => {
      pushStateToHistory(nodes, edges);
      const nextEdges = edges.filter((e) => e.id !== edgeId);
      setEdges(nextEdges);
      setSelectedEdgeId(null);
      setActiveTemplate('custom');
      saveToLocalStorage(nodes, nextEdges, 'custom');
      showToast('Deleted connection', { showUndo: true });
    },
    [nodes, edges, pushStateToHistory, setEdges, saveToLocalStorage, showToast]
  );

  const deleteSelectedNodes = useCallback(() => {
    const selectedIds = new Set(nodes.filter((n) => n.selected).map((n) => n.id));
    if (selectedIds.size === 0) return;
    pushStateToHistory(nodes, edges);
    const nextNodes = nodes.filter((n) => !selectedIds.has(n.id));
    const nextEdges = edges.filter((e) => !selectedIds.has(e.source) && !selectedIds.has(e.target));
    setNodes(nextNodes);
    setEdges(nextEdges);
    setSelectedNodeId(null);
    setActiveTemplate('custom');
    saveToLocalStorage(nextNodes, nextEdges, 'custom');
    showToast(`Deleted ${selectedIds.size} components`, { showUndo: true });
  }, [nodes, edges, pushStateToHistory, setNodes, setEdges, saveToLocalStorage, showToast]);

  // Duplicate Subgraph (Nodes + Internal Edges)
  const duplicateSubgraph = useCallback(
    (sourceNodesList, offsetPx = 32) => {
      if (!sourceNodesList || sourceNodesList.length === 0) return;
      pushStateToHistory(nodes, edges);

      const idMap = new Map();
      const clonedNodes = sourceNodesList.map((orig, idx) => {
        const newId = `${orig.type}-${Date.now()}-${idx}-${Math.floor(Math.random() * 1000)}`;
        idMap.set(orig.id, newId);
        const pos = {
          x: orig.position.x + offsetPx,
          y: orig.position.y + offsetPx,
        };
        const { simLoad: _s, activePulse: _a, ...cleanData } = orig.data || {};
        return {
          ...JSON.parse(JSON.stringify(orig)),
          id: newId,
          selected: true,
          zIndex: orig.type === 'boundary' ? -10 : 1,
          position: snapToGrid ? snapPoint(pos) : pos,
          data: cleanData,
        };
      });

      const sourceIdSet = new Set(sourceNodesList.map((n) => n.id));
      const internalEdges = edges.filter(
        (e) => sourceIdSet.has(e.source) && sourceIdSet.has(e.target)
      );
      const clonedEdges = internalEdges.map((e, idx) => ({
        ...JSON.parse(JSON.stringify(e)),
        id: `e-${idMap.get(e.source)}-${idMap.get(e.target)}-${Date.now()}-${idx}`,
        source: idMap.get(e.source),
        target: idMap.get(e.target),
        selected: false,
        data: { ...(e.data || {}), packets: [] },
      }));

      const deselected = nodes.map((n) => ({ ...n, selected: false }));
      const boundaries = [...deselected, ...clonedNodes].filter((n) => n.type === 'boundary');
      const others = [...deselected, ...clonedNodes].filter((n) => n.type !== 'boundary');
      const nextNodes = [...boundaries, ...others];
      const nextEdges = [...edges.map((e) => ({ ...e, selected: false })), ...clonedEdges];

      setNodes(nextNodes);
      setEdges(nextEdges);
      setSelectedNodeId(clonedNodes.length === 1 ? clonedNodes[0].id : null);
      setSelectedEdgeId(null);
      setActiveTemplate('custom');
      saveToLocalStorage(nextNodes, nextEdges, 'custom');
      showToast(`Duplicated ${clonedNodes.length} component${clonedNodes.length > 1 ? 's' : ''}`);
    },
    [
      nodes,
      edges,
      snapToGrid,
      pushStateToHistory,
      setNodes,
      setEdges,
      saveToLocalStorage,
      showToast,
    ]
  );

  const duplicateSingleNode = useCallback(
    (nodeId) => {
      const target = nodes.find((n) => n.id === nodeId);
      if (target) duplicateSubgraph([target], 32);
    },
    [nodes, duplicateSubgraph]
  );

  const copyCurrentSelection = useCallback(() => {
    const targets =
      selectedNodesList.length > 0 ? selectedNodesList : selectedNode ? [selectedNode] : [];
    if (targets.length === 0) return;
    const idSet = new Set(targets.map((n) => n.id));
    const internalEdges = edges.filter((ed) => idSet.has(ed.source) && idSet.has(ed.target));
    clipboardRef.current = {
      nodes: JSON.parse(JSON.stringify(targets)),
      edges: JSON.parse(JSON.stringify(internalEdges)),
    };
    setHasClipboard(true);
    pasteCascadeRef.current = 1;
    showToast(`Copied ${targets.length} component${targets.length > 1 ? 's' : ''}`);
  }, [selectedNodesList, selectedNode, edges, showToast]);

  const pasteFromClipboard = useCallback(
    (targetFlowPos = null) => {
      const clip = clipboardRef.current;
      if (!clip.nodes || clip.nodes.length === 0) return;

      pushStateToHistory(nodes, edges);
      const minX = Math.min(...clip.nodes.map((n) => n.position.x));
      const minY = Math.min(...clip.nodes.map((n) => n.position.y));
      const stepOffset = 32 * pasteCascadeRef.current;
      pasteCascadeRef.current += 1;

      const idMap = new Map();
      const pastedNodes = clip.nodes.map((copied, idx) => {
        const newId = `${copied.type}-${Date.now()}-${idx}-${Math.floor(Math.random() * 1000)}`;
        idMap.set(copied.id, newId);
        const pos = targetFlowPos
          ? {
              x: targetFlowPos.x + (copied.position.x - minX),
              y: targetFlowPos.y + (copied.position.y - minY),
            }
          : {
              x: copied.position.x + stepOffset,
              y: copied.position.y + stepOffset,
            };
        const { simLoad: _s, activePulse: _a, ...cleanData } = copied.data || {};
        return {
          ...copied,
          id: newId,
          selected: true,
          zIndex: copied.type === 'boundary' ? -10 : 1,
          position: snapToGrid ? snapPoint(pos) : pos,
          data: cleanData,
        };
      });

      const pastedEdges = (clip.edges || [])
        .filter((ce) => idMap.has(ce.source) && idMap.has(ce.target))
        .map((ce, idx) => ({
          ...ce,
          id: `e-${idMap.get(ce.source)}-${idMap.get(ce.target)}-${Date.now()}-${idx}`,
          source: idMap.get(ce.source),
          target: idMap.get(ce.target),
          selected: false,
          data: { ...(ce.data || {}), packets: [] },
        }));

      const deselected = nodes.map((n) => ({ ...n, selected: false }));
      const allNodes = [...deselected, ...pastedNodes];
      const nextNodes = [
        ...allNodes.filter((n) => n.type === 'boundary'),
        ...allNodes.filter((n) => n.type !== 'boundary'),
      ];
      const nextEdges = [...edges.map((ed) => ({ ...ed, selected: false })), ...pastedEdges];

      setNodes(nextNodes);
      setEdges(nextEdges);
      setSelectedNodeId(pastedNodes.length === 1 ? pastedNodes[0].id : null);
      setSelectedEdgeId(null);
      setActiveTemplate('custom');
      showToast(`Pasted ${pastedNodes.length} component${pastedNodes.length > 1 ? 's' : ''}`);
    },
    [nodes, edges, snapToGrid, pushStateToHistory, setNodes, setEdges, showToast]
  );

  const selectAllCanvas = useCallback(() => {
    if (nodes.length === 0) return;
    setNodes((nds) => nds.map((n) => ({ ...n, selected: n.type !== 'boundary' })));
    setEdges((eds) => eds.map((e) => ({ ...e, selected: true })));
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  }, [nodes.length, setNodes, setEdges]);

  // Multi-Select Layout Helpers
  const handleAlignSelected = useCallback(
    (mode) => {
      pushStateToHistory(nodes, edges);
      const nextNodes = alignSelectedNodes(nodes, mode);
      setNodes(nextNodes);
      setActiveTemplate('custom');
    },
    [nodes, edges, pushStateToHistory, setNodes]
  );

  const handleDistributeSelected = useCallback(
    (axis) => {
      pushStateToHistory(nodes, edges);
      const nextNodes = distributeSelectedNodes(nodes, axis);
      setNodes(nextNodes);
      setActiveTemplate('custom');
    },
    [nodes, edges, pushStateToHistory, setNodes]
  );

  const handleWrapInBoundary = useCallback(() => {
    let workingNodes = nodes;
    if (!nodes.some((n) => n.selected && n.type !== 'boundary') && selectedNode) {
      workingNodes = nodes.map((n) => (n.id === selectedNode.id ? { ...n, selected: true } : n));
    }
    pushStateToHistory(nodes, edges);
    const { nodes: nextNodes, boundaryNode } = wrapSelectionInBoundary(workingNodes);
    if (boundaryNode) {
      setNodes(nextNodes);
      setSelectedNodeId(boundaryNode.id);
      setActiveTemplate('custom');
      showToast('Wrapped selection in VPC boundary');
    }
  }, [nodes, edges, selectedNode, pushStateToHistory, setNodes, showToast]);

  const handleTidyLayout = useCallback(() => {
    if (nodes.length < 2) return;
    pushStateToHistory(nodes, edges);
    const tidied = tidyGraphLayout(nodes, edges);
    setNodes(tidied.nodes);
    setEdges(tidied.edges);
    setActiveTemplate('custom');
    showToast('Auto-arranged topology tiers', { showUndo: true });
    if (reactFlowInstance?.fitView) {
      setTimeout(() => reactFlowInstance.fitView({ padding: 0.16, duration: 240 }), 30);
    }
  }, [nodes, edges, pushStateToHistory, setNodes, setEdges, showToast, reactFlowInstance]);

  const handleFitView = useCallback(() => {
    reactFlowInstance?.fitView?.({ padding: 0.16, duration: 220 });
  }, [reactFlowInstance]);

  // Clear Canvas
  const clearBoard = useCallback(() => {
    if (window.confirm('Clear your custom system design?')) {
      pushStateToHistory(nodes, edges);
      stopAndClearPackets();
      setNodes([]);
      setEdges([]);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setQuickPicker(null);
      setContextMenu(null);
      setActiveTemplate('blank');
      setBoardName('Blank Slate');
      saveToLocalStorage([], [], 'blank', 'Blank Slate');
      showToast('Cleared canvas', { showUndo: true });
    }
  }, [
    nodes,
    edges,
    pushStateToHistory,
    stopAndClearPackets,
    setNodes,
    setEdges,
    saveToLocalStorage,
    showToast,
  ]);

  // Shareable URL, SVG/PNG/JSON Export & Import, Multi-Workspace Persistence
  const handleShareLink = useCallback(async () => {
    const hash = encodeBoardToHash({ name: boardName, nodes, edges });
    const url = `${window.location.origin}${window.location.pathname}#${hash}`;
    window.history.replaceState(null, '', `#${hash}`);
    try {
      await navigator.clipboard.writeText(url);
      showToast('Shareable diagram link copied!');
    } catch {
      showToast('Updated URL with shareable diagram hash');
    }
  }, [boardName, nodes, edges, showToast]);

  const handleExportSvg = useCallback(() => {
    if (nodes.length === 0) {
      showToast('Add components before exporting SVG');
      return;
    }
    const svg = generateBoardSvg(nodes, edges, theme, boardName);
    const slug = (boardName || 'architecture')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    downloadTextFile(`${slug || 'systemblocks'}.svg`, svg, 'image/svg+xml;charset=utf-8');
    showToast('Exported vector SVG diagram');
  }, [nodes, edges, theme, boardName, showToast]);

  const handleExportPng = useCallback(async () => {
    if (nodes.length === 0) {
      showToast('Add components before exporting PNG');
      return;
    }
    const slug = (boardName || 'architecture')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    try {
      await exportBoardPng(nodes, edges, theme, boardName, `${slug || 'systemblocks'}.png`);
      showToast('Exported 2x high-DPI PNG image');
    } catch {
      showToast('Could not render PNG image');
    }
  }, [nodes, edges, theme, boardName, showToast]);

  const handleExportJson = useCallback(() => {
    const clean = stripTransientForStorage(nodes, edges);
    const slug = (boardName || 'architecture')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    downloadTextFile(
      `${slug || 'systemblocks'}.json`,
      JSON.stringify({ version: 1, name: boardName, ...clean }, null, 2),
      'application/json;charset=utf-8'
    );
    showToast('Exported diagram JSON');
  }, [boardName, nodes, edges, showToast]);

  const handleImportJsonFile = useCallback(
    (evt) => {
      const file = evt.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          if (!Array.isArray(parsed?.nodes) || !Array.isArray(parsed?.edges)) {
            showToast('Invalid diagram JSON file');
            return;
          }
          pushStateToHistory(nodes, edges);
          stopAndClearPackets();
          const normalized = normalizeBoardState(parsed.nodes, parsed.edges);
          const nextName = parsed.name || file.name.replace(/\.json$/i, '') || 'Imported Board';
          setNodes(normalized.nodes);
          setEdges(normalized.edges);
          setBoardName(nextName);
          setActiveTemplate('custom');
          setSelectedNodeId(null);
          setSelectedEdgeId(null);
          saveToLocalStorage(normalized.nodes, normalized.edges, 'custom', nextName);
          showToast(`Imported "${nextName}"`, { showUndo: true });
        } catch {
          showToast('Failed to parse JSON file');
        }
      };
      reader.readAsText(file);
      evt.target.value = '';
    },
    [
      nodes,
      edges,
      pushStateToHistory,
      stopAndClearPackets,
      setNodes,
      setEdges,
      saveToLocalStorage,
      showToast,
    ]
  );

  const handleSaveWorkspaceSnapshot = useCallback(() => {
    const clean = stripTransientForStorage(nodes, edges);
    const snapshot = {
      id: `ws-${Date.now()}`,
      name: boardName || `Architecture ${savedWorkspaces.length + 1}`,
      updatedAt: new Date().toISOString(),
      nodes: clean.nodes,
      edges: clean.edges,
    };
    const nextList = [snapshot, ...savedWorkspaces].slice(0, 12);
    setSavedWorkspaces(nextList);
    try {
      localStorage.setItem(WORKSPACES_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore quota errors
    }
    showToast(`Saved "${snapshot.name}"`);
  }, [nodes, edges, boardName, savedWorkspaces, showToast]);

  const handleLoadWorkspaceSnapshot = useCallback(
    (ws) => {
      pushStateToHistory(nodes, edges);
      stopAndClearPackets();
      const normalized = normalizeBoardState(ws.nodes, ws.edges);
      setNodes(normalized.nodes);
      setEdges(normalized.edges);
      setBoardName(ws.name);
      setActiveTemplate('custom');
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setWorkspacesOpen(false);
      saveToLocalStorage(normalized.nodes, normalized.edges, 'custom', ws.name);
      showToast(`Loaded "${ws.name}"`, { showUndo: true });
    },
    [
      nodes,
      edges,
      pushStateToHistory,
      stopAndClearPackets,
      setNodes,
      setEdges,
      saveToLocalStorage,
      showToast,
    ]
  );

  const handleDeleteWorkspaceSnapshot = useCallback(
    (wsId) => {
      const nextList = savedWorkspaces.filter((w) => w.id !== wsId);
      setSavedWorkspaces(nextList);
      try {
        localStorage.setItem(WORKSPACES_KEY, JSON.stringify(nextList));
      } catch {
        // Ignore
      }
    },
    [savedWorkspaces]
  );

  // Drag & Drop from Toolbox onto Canvas
  const onDragStart = useCallback((event, nodeType, defaultData) => {
    event.dataTransfer.setData('application/reactflow/type', nodeType);
    event.dataTransfer.setData('application/reactflow/data', JSON.stringify(defaultData));
    event.dataTransfer.effectAllowed = 'move';
  }, []);

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();
      if (!reactFlowWrapper.current || !reactFlowInstance) return;

      const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
      const type = event.dataTransfer.getData('application/reactflow/type');
      const rawData = event.dataTransfer.getData('application/reactflow/data');
      if (!type) return;

      const parsedData = rawData ? JSON.parse(rawData) : {};
      const rawPos = reactFlowInstance.screenToFlowPosition
        ? reactFlowInstance.screenToFlowPosition({
            x: event.clientX,
            y: event.clientY,
          })
        : reactFlowInstance.project({
            x: event.clientX - reactFlowBounds.left,
            y: event.clientY - reactFlowBounds.top,
          });

      spawnComponent(type, parsedData, { explicitFlowPos: rawPos });
      showToast(`Added ${parsedData.label || type}`);
    },
    [reactFlowInstance, spawnComponent, showToast]
  );

  // Connection Creation + Drag-to-Empty-Space Quick-Connect Picker!
  const onConnectStart = useCallback((event, params) => {
    const clientX =
      event && 'touches' in event ? event.touches[0]?.clientX || 0 : event?.clientX || 0;
    const clientY =
      event && 'touches' in event ? event.touches[0]?.clientY || 0 : event?.clientY || 0;
    connectStartRef.current = {
      nodeId: params?.nodeId || null,
      handleId: params?.handleId || null,
      startX: clientX,
      startY: clientY,
    };
    setIsConnectingWire(true);
    setContextMenu(null);
  }, []);

  const onConnect = useCallback(
    (connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) {
        return;
      }
      connectStartRef.current = null;
      setIsConnectingWire(false);
      pushStateToHistory(nodes, edges);

      const sNode = nodes.find((n) => n.id === connection.source);
      const tNode = nodes.find((n) => n.id === connection.target);
      const autoHandles = pickClosestHandles(sNode, tNode);

      const sourceHandle = normalizeHandleId(connection.sourceHandle, autoHandles.sourceHandle);
      const targetHandle = normalizeHandleId(connection.targetHandle, autoHandles.targetHandle);
      const smartDefaults = inferSmartEdgeDefaults(sNode, tNode?.type, tNode?.data);

      const newEdge = buildStyledEdge({
        source: connection.source,
        target: connection.target,
        sourceHandle,
        targetHandle,
        color: smartDefaults.color,
        label: smartDefaults.label,
        lineStyle: smartDefaults.lineStyle,
      });

      const nextEdges = addEdge(
        { ...newEdge, selected: true },
        edges.map((e) => ({ ...e, selected: false }))
      );
      setNodes((nds) => nds.map((n) => ({ ...n, selected: false })));
      setEdges(nextEdges);
      setSelectedEdgeId(newEdge.id);
      setSelectedNodeId(null);
      setActiveTemplate('custom');
      saveToLocalStorage(nodes, nextEdges, 'custom');
    },
    [nodes, edges, pushStateToHistory, setNodes, setEdges, saveToLocalStorage]
  );

  const onConnectEnd = useCallback(
    (event, connectionState) => {
      setIsConnectingWire(false);
      const startInfo = connectStartRef.current;
      connectStartRef.current = null;

      const fromNodeId = connectionState?.fromNodeId || startInfo?.nodeId;
      const fromHandleId = connectionState?.fromHandleId || startInfo?.handleId;

      if (!connectionState?.isValid && fromNodeId) {
        const clientX =
          'changedTouches' in event ? event.changedTouches[0]?.clientX : event.clientX;
        const clientY =
          'changedTouches' in event ? event.changedTouches[0]?.clientY : event.clientY;
        if (typeof clientX !== 'number' || typeof clientY !== 'number') return;

        const target = document.elementFromPoint(clientX, clientY);
        const nodeElement = target?.closest?.('.react-flow__node');

        // 1. Dropped anywhere onto an existing component card -> auto-connect!
        if (nodeElement) {
          const toNodeId = nodeElement.getAttribute('data-id');
          if (toNodeId && toNodeId !== fromNodeId) {
            const fromNode = nodes.find((n) => n.id === fromNodeId);
            const toNode = nodes.find((n) => n.id === toNodeId);
            if (toNode && toNode.type !== 'boundary') {
              const autoHandles = pickClosestHandles(fromNode, toNode);
              onConnect({
                source: fromNodeId,
                sourceHandle: fromHandleId || autoHandles.sourceHandle,
                target: toNodeId,
                targetHandle: autoHandles.targetHandle,
              });
            }
          }
          return;
        }

        // 2. Dropped onto empty canvas pane -> open Quick-Connect Picker right at cursor!
        const paneEl = target?.closest?.('.react-flow__pane');
        const dist = startInfo
          ? Math.hypot(clientX - startInfo.startX, clientY - startInfo.startY)
          : 40;
        if (paneEl && dist >= 24 && reactFlowInstance?.screenToFlowPosition) {
          const flowPos = reactFlowInstance.screenToFlowPosition({ x: clientX, y: clientY });
          setQuickPicker({
            sourceNodeId: fromNodeId,
            sourceHandle: fromHandleId,
            screenX: clientX,
            screenY: clientY,
            flowPos,
          });
        }
      }
    },
    [nodes, onConnect, reactFlowInstance]
  );

  // Quick-Picker Openers
  const handleOpenQuickConnectFromNode = useCallback((nodeId, screenX, screenY) => {
    setContextMenu(null);
    setQuickPicker({
      sourceNodeId: nodeId,
      sourceHandle: null,
      screenX,
      screenY,
      flowPos: null,
    });
  }, []);

  const handleOpenQuickAddAt = useCallback((screenX, screenY, explicitFlowPos = null) => {
    setContextMenu(null);
    let sx = screenX;
    let sy = screenY;
    if (typeof sx !== 'number' || typeof sy !== 'number') {
      const rect = reactFlowWrapper.current?.getBoundingClientRect();
      sx = rect ? rect.left + rect.width / 2 - 148 : 480;
      sy = rect ? rect.top + 88 : 160;
    }
    setQuickPicker({
      sourceNodeId: null,
      sourceHandle: null,
      screenX: sx,
      screenY: sy,
      flowPos: explicitFlowPos,
    });
  }, []);

  const handleQuickPickerSelect = useCallback(
    (catalogItem) => {
      if (!catalogItem) return;
      const picker = quickPicker;
      setQuickPicker(null);
      spawnComponent(catalogItem.type, catalogItem.defaultData, {
        sourceNodeId: picker?.sourceNodeId || null,
        sourceHandle: picker?.sourceHandle || null,
        explicitFlowPos: picker?.flowPos || null,
      });
      showToast(
        picker?.sourceNodeId ? `Connected ${catalogItem.title}` : `Added ${catalogItem.title}`
      );
    },
    [quickPicker, spawnComponent, showToast]
  );

  // Double-click empty canvas pane to Quick-Add right at that coordinate
  const handleCanvasDoubleClick = useCallback(
    (event) => {
      if (!event.target?.classList?.contains('react-flow__pane')) return;
      if (!reactFlowInstance?.screenToFlowPosition) return;
      const flowPos = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      handleOpenQuickAddAt(event.clientX, event.clientY, flowPos);
    },
    [reactFlowInstance, handleOpenQuickAddAt]
  );

  // Right-Click Architectural Context Menus
  const onPaneContextMenu = useCallback(
    (event) => {
      event.preventDefault();
      setQuickPicker(null);
      const flowPos = reactFlowInstance?.screenToFlowPosition
        ? reactFlowInstance.screenToFlowPosition({ x: event.clientX, y: event.clientY })
        : null;
      setContextMenu({
        kind: 'pane',
        screenX: event.clientX,
        screenY: event.clientY,
        flowPos,
      });
    },
    [reactFlowInstance]
  );

  const onNodeContextMenu = useCallback(
    (event, node) => {
      event.preventDefault();
      setQuickPicker(null);
      if (selectedNodesList.length > 1 && node.selected) {
        setContextMenu({
          kind: 'multi',
          count: selectedNodesList.length,
          screenX: event.clientX,
          screenY: event.clientY,
        });
        return;
      }
      setSelectedNodeId(node.id);
      setSelectedEdgeId(null);
      const meta = getComponentVisualMeta(node.type, node.data);
      setContextMenu({
        kind: 'node',
        node,
        canCrash: Boolean(meta.canCrash),
        screenX: event.clientX,
        screenY: event.clientY,
      });
    },
    [selectedNodesList]
  );

  const onEdgeContextMenu = useCallback((event, edge) => {
    event.preventDefault();
    setQuickPicker(null);
    setSelectedEdgeId(edge.id);
    setSelectedNodeId(null);
    setContextMenu({
      kind: 'edge',
      edge,
      screenX: event.clientX,
      screenY: event.clientY,
    });
  }, []);

  // Friendly Feedback When Clicking Simulate Without Connections
  const handleSimulateBurstClick = useCallback(() => {
    if (edges.length === 0) {
      showToast(
        nodes.length < 2
          ? 'Add at least two blocks and connect them to simulate traffic'
          : 'Connect components first (click + Connect on any node or drag a side port)'
      );
      return;
    }
    triggerBurst();
  }, [edges.length, nodes.length, triggerBurst, showToast]);

  const handleToggleLiveClick = useCallback(() => {
    if (!isLiveRunning && edges.length === 0) {
      showToast('Connect at least two blocks with an arrow to stream live traffic');
      return;
    }
    toggleLiveStream();
  }, [isLiveRunning, edges.length, toggleLiveStream, showToast]);

  // Global Keyboard Hotkeys
  useEffect(() => {
    const handleKeyDown = (e) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' ||
          activeEl.isContentEditable)
      ) {
        return;
      }

      const cmdOrCtrl = e.metaKey || e.ctrlKey;
      const lowerKey = e.key.toLowerCase();

      // Escape: close popovers or deselect all
      if (e.key === 'Escape') {
        if (quickPicker || contextMenu || workspacesOpen) {
          setQuickPicker(null);
          setContextMenu(null);
          setWorkspacesOpen(false);
          return;
        }
        if (selectedNodeId || selectedEdgeId || selectedNodesList.length > 0) {
          setSelectedNodeId(null);
          setSelectedEdgeId(null);
          setNodes((nds) => nds.map((n) => (n.selected ? { ...n, selected: false } : n)));
          setEdges((eds) => eds.map((ed) => (ed.selected ? { ...ed, selected: false } : ed)));
        }
        return;
      }

      // Quick-Add Block Search ('/' or 'A' without modifiers)
      if (!cmdOrCtrl && !e.altKey && (e.key === '/' || lowerKey === 'a')) {
        e.preventDefault();
        handleOpenQuickAddAt();
        return;
      }

      // Drop Quick Note ('N')
      if (!cmdOrCtrl && !e.altKey && lowerKey === 'n') {
        e.preventDefault();
        const noteItem = FLAT_CATALOG_ITEMS.find((it) => it.id === 'note');
        if (noteItem) {
          spawnComponent('note', noteItem.defaultData);
          showToast('Added design note');
        }
        return;
      }

      // Tool Mode Switches (V = Pointer/Move, B = Box-Select, H = Hand/Pan)
      if (!cmdOrCtrl && !e.altKey && lowerKey === 'v') {
        setToolMode('pointer');
        return;
      }
      if (!cmdOrCtrl && !e.altKey && lowerKey === 'b') {
        setToolMode('box');
        return;
      }
      if (!cmdOrCtrl && !e.altKey && lowerKey === 'h') {
        setToolMode('pan');
        return;
      }

      // Fit View ('F' or Cmd/Ctrl + 0)
      if ((!cmdOrCtrl && !e.altKey && lowerKey === 'f') || (cmdOrCtrl && e.key === '0')) {
        e.preventDefault();
        handleFitView();
        return;
      }

      // Auto-Tidy ('Shift + T')
      if (!cmdOrCtrl && !e.altKey && e.shiftKey && lowerKey === 't') {
        e.preventDefault();
        handleTidyLayout();
        return;
      }

      // Sidebar Focus Toggles ('[' and ']')
      if (!cmdOrCtrl && !e.altKey && e.key === '[') {
        e.preventDefault();
        setShowLeftSidebar((prev) => !prev);
        return;
      }
      if (!cmdOrCtrl && !e.altKey && e.key === ']') {
        e.preventDefault();
        setShowRightSidebar((prev) => !prev);
        return;
      }

      // Arrow-Key Nudging of Selected Nodes
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const targets =
          selectedNodesList.length > 0 ? selectedNodesList : selectedNode ? [selectedNode] : [];
        if (targets.length > 0) {
          e.preventDefault();
          const step = e.shiftKey ? GRID_SIZE * 3 : e.altKey ? 4 : GRID_SIZE;
          const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
          const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
          const targetIds = new Set(targets.map((n) => n.id));
          pushStateToHistory(nodes, edges);
          setNodes((nds) =>
            nds.map((n) =>
              targetIds.has(n.id)
                ? { ...n, position: { x: n.position.x + dx, y: n.position.y + dy } }
                : n
            )
          );
          setActiveTemplate('custom');
        }
        return;
      }

      // 1. Delete / Backspace
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const selNodes = nodes.filter((n) => n.selected);
        const selEdges = edges.filter((ed) => ed.selected);

        if (selNodes.length > 0 || selEdges.length > 0) {
          e.preventDefault();
          pushStateToHistory(nodes, edges);
          const delNodeIds = new Set(selNodes.map((n) => n.id));
          const delEdgeIds = new Set(selEdges.map((ed) => ed.id));
          const nextNodes = nodes.filter((n) => !delNodeIds.has(n.id));
          const nextEdges = edges.filter(
            (ed) =>
              !delEdgeIds.has(ed.id) && !delNodeIds.has(ed.source) && !delNodeIds.has(ed.target)
          );
          setNodes(nextNodes);
          setEdges(nextEdges);
          setSelectedNodeId(null);
          setSelectedEdgeId(null);
          setActiveTemplate('custom');
        } else if (selectedNode) {
          e.preventDefault();
          deleteNode(selectedNode.id);
        } else if (selectedEdge) {
          e.preventDefault();
          deleteEdge(selectedEdge.id);
        }
        return;
      }

      // 2. Select All (Ctrl+A)
      if (cmdOrCtrl && lowerKey === 'a') {
        e.preventDefault();
        selectAllCanvas();
        return;
      }

      // 3. Undo / Redo
      if (cmdOrCtrl && lowerKey === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (cmdOrCtrl && lowerKey === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      // 4. Duplicate (Ctrl+D)
      if (cmdOrCtrl && lowerKey === 'd') {
        const targets =
          selectedNodesList.length > 0 ? selectedNodesList : selectedNode ? [selectedNode] : [];
        if (targets.length > 0) {
          e.preventDefault();
          duplicateSubgraph(targets, 32);
        }
        return;
      }

      // 5. Copy Subgraph (Ctrl+C)
      if (cmdOrCtrl && lowerKey === 'c') {
        e.preventDefault();
        copyCurrentSelection();
        return;
      }

      // 6. Paste Subgraph (Ctrl+V)
      if (cmdOrCtrl && lowerKey === 'v') {
        if (clipboardRef.current.nodes?.length > 0) {
          e.preventDefault();
          pasteFromClipboard();
        }
        return;
      }

      // 7. Manual Save (Ctrl+S)
      if (cmdOrCtrl && lowerKey === 's') {
        e.preventDefault();
        saveToLocalStorage(nodes, edges);
        showToast('Architecture saved');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    nodes,
    edges,
    selectedNode,
    selectedEdge,
    selectedNodeId,
    selectedEdgeId,
    selectedNodesList,
    quickPicker,
    contextMenu,
    workspacesOpen,
    deleteNode,
    deleteEdge,
    handleUndo,
    handleRedo,
    duplicateSubgraph,
    copyCurrentSelection,
    pasteFromClipboard,
    selectAllCanvas,
    handleOpenQuickAddAt,
    spawnComponent,
    handleFitView,
    handleTidyLayout,
    pushStateToHistory,
    saveToLocalStorage,
    setNodes,
    setEdges,
    showToast,
  ]);

  // Selection Click Handlers
  const onNodeClick = useCallback((_event, node) => {
    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
    setContextMenu(null);
  }, []);

  const onEdgeClick = useCallback((_event, edge) => {
    setSelectedEdgeId(edge.id);
    setSelectedNodeId(null);
    setContextMenu(null);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setWorkspacesOpen(false);
    setContextMenu(null);
  }, []);

  const pickerSourceId = quickPicker?.sourceNodeId || null;
  const pickerSourceNode = useMemo(() => {
    if (!pickerSourceId) return null;
    return nodes.find((n) => n.id === pickerSourceId) || null;
  }, [pickerSourceId, nodes]);

  // Context actions passed to WhiteboardNodes & WhiteboardEdge without polluting JSON data
  const nodeActionsContextValue = useMemo(
    () => ({
      selectedCount: selectedNodesList.length,
      onInlineUpdate: handleInlineNodeUpdate,
      onInlineEdgeUpdate: handleInlineEdgeUpdate,
      onCycleEdgeCurve: handleCycleEdgeCurve,
      onReverseEdge: reverseEdgeDirection,
      onDeleteEdge: deleteEdge,
      onSelectEdge: (edgeId) => {
        setSelectedEdgeId(edgeId);
        setSelectedNodeId(null);
      },
      onToggleCrash: handleToggleNodeCrash,
      onDuplicateNode: duplicateSingleNode,
      onDeleteNode: deleteNode,
      onFitBoundary: handleFitBoundary,
      onOpenQuickConnectFromNode: handleOpenQuickConnectFromNode,
      onInjectFromNode: (nodeId) => {
        const ok = injectFromNode(nodeId);
        if (!ok) {
          showToast('Connect an outgoing arrow from this node first to trace requests');
        }
      },
    }),
    [
      selectedNodesList.length,
      handleInlineNodeUpdate,
      handleInlineEdgeUpdate,
      handleCycleEdgeCurve,
      reverseEdgeDirection,
      deleteEdge,
      handleToggleNodeCrash,
      duplicateSingleNode,
      deleteNode,
      handleFitBoundary,
      handleOpenQuickConnectFromNode,
      injectFromNode,
      showToast,
    ]
  );

  const hasActiveSelection = Boolean(selectedNode || selectedEdge || selectedNodesList.length > 1);

  return (
    <WhiteboardActionsContext.Provider value={nodeActionsContextValue}>
      <div className="h-full w-full sb-canvas text-[var(--sb-ink)] flex flex-col md:flex-row overflow-hidden relative select-none">
        {/* The studio has no visible title, so screen readers and crawlers get the page heading here */}
        <h1 className="sr-only">System Design Whiteboard Sandbox</h1>
        {/* Hidden JSON file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportJsonFile}
          className="hidden"
        />

        {/* Actionable Toast Notification */}
        {toastState && (
          <div className="fixed bottom-[112px] md:bottom-16 left-1/2 -translate-x-1/2 z-50 sb-hud-overlay text-[var(--sb-ink)] text-xs font-medium px-3.5 py-2 rounded-lg flex items-center gap-2.5 shadow-md">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--sb-accent)] shrink-0" />
            <span>{toastState.text}</span>
            {toastState.showUndo && history.length > 0 && (
              <button
                type="button"
                onClick={handleUndo}
                className="ml-1 px-2 py-0.5 rounded bg-[var(--sb-surface-subtle)] hover:bg-[var(--sb-surface-elevated)] border border-[var(--sb-border-strong)] text-[11px] font-semibold text-[var(--sb-accent-ink)] cursor-pointer"
              >
                <span>Undo</span>
              </button>
            )}
          </div>
        )}

        {/* Quick-Connect / Quick-Add Popover */}
        <WhiteboardQuickConnect
          pickerState={quickPicker}
          sourceNode={pickerSourceNode}
          onSelectComponent={handleQuickPickerSelect}
          onClose={() => setQuickPicker(null)}
        />

        {/* Right-Click Context Menu */}
        <WhiteboardContextMenu
          menu={contextMenu}
          hasClipboard={hasClipboard}
          onClose={() => setContextMenu(null)}
          onOpenQuickAddAt={handleOpenQuickAddAt}
          onOpenQuickConnectFrom={handleOpenQuickConnectFromNode}
          onAddNoteAt={(flowPos) => {
            const noteItem = FLAT_CATALOG_ITEMS.find((it) => it.id === 'note');
            if (noteItem)
              spawnComponent('note', noteItem.defaultData, { explicitFlowPos: flowPos });
          }}
          onAddBoundaryAt={(flowPos) => {
            const vpcItem = FLAT_CATALOG_ITEMS.find((it) => it.id === 'boundary-vpc');
            if (vpcItem)
              spawnComponent('boundary', vpcItem.defaultData, { explicitFlowPos: flowPos });
          }}
          onPasteAt={pasteFromClipboard}
          onTidyLayout={handleTidyLayout}
          onFitView={handleFitView}
          onSelectAll={selectAllCanvas}
          onInjectFromNode={(nodeId) => {
            const ok = injectFromNode(nodeId);
            if (!ok) showToast('Connect an outgoing arrow from this node first');
          }}
          onToggleCrash={handleToggleNodeCrash}
          onFitBoundary={handleFitBoundary}
          onWrapInBoundary={handleWrapInBoundary}
          onDuplicateNode={duplicateSingleNode}
          onCopySelection={copyCurrentSelection}
          onDeleteNode={deleteNode}
          onAlignSelected={handleAlignSelected}
          onDuplicateSelected={() => duplicateSubgraph(selectedNodesList, 32)}
          onDeleteSelectedNodes={deleteSelectedNodes}
          onReverseEdge={reverseEdgeDirection}
          onToggleEdgeAsync={(edgeId) => {
            const target = edges.find((e) => e.id === edgeId);
            if (!target) return;
            handleInlineEdgeUpdate(edgeId, {
              lineStyle: target.data?.lineStyle === 'dashed' ? 'solid' : 'dashed',
            });
          }}
          onCycleEdgeCurve={handleCycleEdgeCurve}
          onDeleteEdge={deleteEdge}
        />

        {/* 1. LEFT COMPONENT TOOLBOX */}
        <WhiteboardToolbox
          mobileTab={mobileTab}
          showLeftSidebar={showLeftSidebar}
          canChainFromSelection={canChainFromSelection}
          selectedNodeLabel={selectedNode?.data?.label || ''}
          onDragStart={onDragStart}
          onAddComponent={addComponent}
          onChainComponent={chainComponentFromSelection}
          onClearBoard={clearBoard}
          onImportJsonClick={() => fileInputRef.current?.click()}
        />

        {/* 2. CENTER CANVAS STUDIO (Always mounted so React Flow never loses container dimensions on mobile) */}
        <div className="flex flex-1 min-w-0 relative h-full w-full overflow-hidden flex-col">
          <WhiteboardTopBar
            boardName={boardName}
            onBoardNameChange={setBoardName}
            activeTemplate={activeTemplate}
            onApplyTemplate={applyTemplate}
            showLeftSidebar={showLeftSidebar}
            onToggleLeftSidebar={() => setShowLeftSidebar((prev) => !prev)}
            showRightSidebar={showRightSidebar}
            onToggleRightSidebar={() => setShowRightSidebar((prev) => !prev)}
            canUndo={history.length > 0}
            canRedo={redoStack.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            workspacesOpen={workspacesOpen}
            onToggleWorkspaces={setWorkspacesOpen}
            savedWorkspaces={savedWorkspaces}
            onSaveWorkspace={handleSaveWorkspaceSnapshot}
            onLoadWorkspace={handleLoadWorkspaceSnapshot}
            onDeleteWorkspace={handleDeleteWorkspaceSnapshot}
            hasNodes={nodes.length > 0}
            hasEdges={edges.length > 0}
            onShareLink={handleShareLink}
            onExportSvg={handleExportSvg}
            onExportPng={handleExportPng}
            onExportJson={handleExportJson}
            onImportJsonClick={() => fileInputRef.current?.click()}
            isLiveRunning={isLiveRunning}
            isSimulating={isSimulating}
            trafficRate={trafficRate}
            onTrafficRateChange={setTrafficRate}
            onToggleLiveStream={handleToggleLiveClick}
            onSimulateBurst={handleSimulateBurstClick}
          />

          {/* React Flow Canvas */}
          <div
            className={`flex-1 w-full h-full relative ${isConnectingWire ? 'wb-connecting' : ''}`}
            ref={reactFlowWrapper}
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
            onDoubleClick={handleCanvasDoubleClick}
          >
            {/* Live Smart Alignment Guides */}
            {alignmentGuides.vp && (alignmentGuides.x !== null || alignmentGuides.y !== null) && (
              <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
                {alignmentGuides.x !== null && (
                  <div
                    style={{
                      left: alignmentGuides.x * alignmentGuides.vp.zoom + alignmentGuides.vp.x,
                    }}
                    className="absolute top-0 bottom-0 border-l border-dashed border-[var(--sb-accent)] opacity-65"
                  />
                )}
                {alignmentGuides.y !== null && (
                  <div
                    style={{
                      top: alignmentGuides.y * alignmentGuides.vp.zoom + alignmentGuides.vp.y,
                    }}
                    className="absolute left-0 right-0 border-t border-dashed border-[var(--sb-accent)] opacity-65"
                  />
                )}
              </div>
            )}

            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={WHITEBOARD_NODE_TYPES}
              edgeTypes={WHITEBOARD_EDGE_TYPES}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnectStart={onConnectStart}
              onConnect={onConnect}
              onConnectEnd={onConnectEnd}
              onEdgeUpdateStart={onEdgeUpdateStart}
              onEdgeUpdate={onEdgeUpdate}
              onEdgeUpdateEnd={onEdgeUpdateEnd}
              onNodeClick={onNodeClick}
              onEdgeClick={onEdgeClick}
              onPaneClick={onPaneClick}
              onPaneContextMenu={onPaneContextMenu}
              onNodeContextMenu={onNodeContextMenu}
              onEdgeContextMenu={onEdgeContextMenu}
              onNodeDragStart={onNodeDragStart}
              onNodeDrag={onNodeDrag}
              onNodeDragStop={onNodeDragStop}
              onInit={setReactFlowInstance}
              connectionMode={ConnectionMode?.Loose || 'loose'}
              selectionMode={SelectionMode?.Partial || 'partial'}
              panOnDrag={toolMode === 'box' ? [1, 2] : true}
              selectionOnDrag={toolMode === 'box'}
              selectionKeyCode="Shift"
              multiSelectionKeyCode={['Meta', 'Control', 'Shift']}
              panActivationKeyCode="Space"
              panOnScroll={panOnScroll}
              panOnScrollMode={PanOnScrollMode?.Free || 'free'}
              nodesDraggable={toolMode !== 'pan'}
              nodesConnectable={toolMode !== 'pan'}
              elementsSelectable={toolMode !== 'pan'}
              zoomOnDoubleClick={false}
              snapToGrid={snapToGrid}
              snapGrid={[GRID_SIZE, GRID_SIZE]}
              deleteKeyCode={null}
              connectionRadius={44}
              edgeUpdaterRadius={14}
              fitView
              fitViewOptions={{ padding: 0.16 }}
              className="sb-canvas"
            >
              <Background gap={GRID_SIZE} size={1.2} color="var(--sb-grid-dot)" />
              <Controls showInteractive={false} />

              {showMiniMap && (
                <MiniMap
                  pannable
                  zoomable
                  maskColor={
                    theme === 'light' ? 'rgba(241, 242, 244, 0.72)' : 'rgba(13, 14, 17, 0.72)'
                  }
                  nodeColor={(n) =>
                    n.data?.isCrashed
                      ? '#ef4444'
                      : n.type === 'boundary'
                        ? 'transparent'
                        : n.data?.color || '#3b82f6'
                  }
                />
              )}

              {/* Live Traffic Telemetry & Incident HUD (Top Right) */}
              {(isSimulating || metrics.delivered > 0 || metrics.errors > 0) && (
                <Panel
                  position="top-right"
                  className="sb-hud-overlay rounded-xl px-3 py-2 flex flex-col items-end gap-1.5 text-[11px] font-mono select-none max-w-[92vw]"
                >
                  <div className="flex items-center gap-2.5 flex-wrap justify-end">
                    <div className="flex items-center gap-1.5">
                      <Activity
                        className={`w-3.5 h-3.5 ${
                          isSimulating ? 'text-emerald-500' : 'text-[var(--sb-ink-muted)]'
                        }`}
                      />
                      <span className="text-[var(--sb-ink)] font-semibold">
                        {metrics.reqPerSec} req/s
                      </span>
                    </div>
                    <span className="h-3 w-px bg-[var(--sb-border-strong)]" />
                    <span className="text-[var(--sb-ink-secondary)]">
                      {metrics.avgLatencyMs > 0 ? `${metrics.avgLatencyMs}ms` : '--'}
                    </span>
                    <span className="h-3 w-px bg-[var(--sb-border-strong)]" />
                    <span className="text-emerald-500">{metrics.delivered} ok</span>
                    {metrics.errors > 0 && (
                      <>
                        <span className="h-3 w-px bg-[var(--sb-border-strong)]" />
                        <span className="text-red-500 font-semibold">{metrics.errors} err</span>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={handleToggleLiveClick}
                      title={isLiveRunning ? 'Pause live stream' : 'Start continuous live stream'}
                      className="sm:hidden p-1 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink-secondary)] cursor-pointer"
                    >
                      {isLiveRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={stopAndClearPackets}
                      title="Stop simulation and reset telemetry"
                      className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] hover:bg-[var(--sb-surface-elevated)] border border-[var(--sb-border)] text-[10px] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] cursor-pointer"
                    >
                      <span>Reset</span>
                    </button>
                  </div>

                  {/* Clickable Failover or Bottleneck Diagnosis */}
                  {metrics.failoverActive && metrics.errors === 0 && (
                    <div className="flex items-center gap-1.5 text-[10px] text-emerald-500 font-sans font-medium">
                      <ShieldCheck className="w-3 h-3 shrink-0" />
                      <span>HA Load Balancer routing around offline node</span>
                    </div>
                  )}

                  {metrics.lastIncident && metrics.errors > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNodeId(metrics.lastIncident.nodeId);
                        setSelectedEdgeId(null);
                      }}
                      title="Click to inspect failing component"
                      className="flex items-center gap-1.5 text-[10px] text-red-500 hover:underline font-sans font-medium cursor-pointer"
                    >
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>
                        {metrics.lastIncident.code} at {metrics.lastIncident.label}
                      </span>
                    </button>
                  )}
                </Panel>
              )}

              {/* Floating Studio Tool Dock (Bottom Center) */}
              <WhiteboardBottomDock
                toolMode={toolMode}
                onToolModeChange={setToolMode}
                panOnScroll={panOnScroll}
                onTogglePanOnScroll={handleTogglePanOnScroll}
                snapToGrid={snapToGrid}
                onToggleSnapToGrid={() => setSnapToGrid((prev) => !prev)}
                nodeCount={nodes.length}
                onTidyLayout={handleTidyLayout}
                onFitView={handleFitView}
                showMiniMap={showMiniMap}
                onToggleMiniMap={() => setShowMiniMap((prev) => !prev)}
                onOpenQuickAdd={handleOpenQuickAddAt}
              />

              {/* Empty Canvas Quick-Start Studio Card */}
              {nodes.length === 0 && (
                <Panel
                  position="top-center"
                  className="sb-hud-overlay border-dashed rounded-xl p-5 max-w-md text-center select-none mt-10 mx-3"
                >
                  <h4 className="text-[var(--sb-ink)] text-xs font-semibold uppercase tracking-wider mb-1.5 font-mono">
                    Empty Canvas
                  </h4>
                  <p className="text-[var(--sb-ink-secondary)] text-xs leading-relaxed mb-3.5">
                    Double-click anywhere on the canvas (or press{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] font-mono text-[10px] text-[var(--sb-ink)]">
                      /
                    </kbd>
                    ) to drop your first block, or load a starter architecture:
                  </p>
                  <div className="mb-3">
                    <button
                      type="button"
                      onClick={() => handleOpenQuickAddAt()}
                      className="sb-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add First Component</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2.5 border-t border-[var(--sb-border)]">
                    <button
                      type="button"
                      onClick={() => applyTemplate('basic')}
                      className="sb-btn-secondary px-2.5 py-1 rounded-md text-[11px] cursor-pointer"
                    >
                      <span>Three-Tier API</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyTemplate('highAvailability')}
                      className="sb-btn-secondary px-2.5 py-1 rounded-md text-[11px] cursor-pointer"
                    >
                      <span>HA Failover</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyTemplate('aiPipeline')}
                      className="sb-btn-secondary px-2.5 py-1 rounded-md text-[11px] cursor-pointer"
                    >
                      <span>RAG Pipeline</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyTemplate('eventDriven')}
                      className="sb-btn-secondary px-2.5 py-1 rounded-md text-[11px] cursor-pointer"
                    >
                      <span>Kafka Outbox</span>
                    </button>
                  </div>
                </Panel>
              )}
            </ReactFlow>
          </div>
        </div>

        {/* 3. RIGHT PROPERTY INSPECTOR */}
        <WhiteboardInspector
          mobileTab={mobileTab}
          showRightSidebar={showRightSidebar}
          nodes={nodes}
          edges={edges}
          selectedNode={selectedNode}
          selectedEdge={selectedEdge}
          onRecordHistoryOnce={recordInspectorHistoryOnce}
          onUpdateNodeData={updateNodeData}
          onUpdateEdgeProps={updateEdgeProps}
          onReverseEdge={reverseEdgeDirection}
          onDeleteNode={deleteNode}
          onDeleteEdge={deleteEdge}
          onDeleteSelectedNodes={deleteSelectedNodes}
          onDuplicateNode={duplicateSingleNode}
          onDuplicateSelected={() => duplicateSubgraph(selectedNodesList, 32)}
          onInjectFromNode={(nodeId) => {
            const ok = injectFromNode(nodeId);
            if (!ok) showToast('Connect outgoing edges from this node first');
          }}
          onAlignSelected={handleAlignSelected}
          onDistributeSelected={handleDistributeSelected}
          onWrapInBoundary={handleWrapInBoundary}
          onFitBoundary={handleFitBoundary}
          onOpenQuickConnectFromNode={handleOpenQuickConnectFromNode}
          onRestoreAllNodes={handleRestoreAllNodes}
        />

        {/* Mobile Bottom Tab Bar */}
        <div className="md:hidden flex border-t border-[var(--sb-border)] bg-[var(--sb-panel)] text-xs h-14 shrink-0 z-40">
          <button
            type="button"
            onClick={() => setMobileTab('toolbox')}
            className={`flex-1 flex flex-col items-center justify-center gap-1 font-semibold transition-colors cursor-pointer ${
              mobileTab === 'toolbox'
                ? 'text-[var(--sb-ink)] bg-[var(--sb-surface-elevated)] border-t-2 border-[var(--sb-accent)]'
                : 'text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)]'
            }`}
          >
            <Blocks className="w-5 h-5" />
            <span>Toolbox</span>
          </button>

          <div className="w-[1px] bg-[var(--sb-border)] my-3" />

          <button
            type="button"
            onClick={() => setMobileTab('canvas')}
            className={`flex-1 flex flex-col items-center justify-center gap-1 font-semibold transition-colors cursor-pointer ${
              mobileTab === 'canvas'
                ? 'text-[var(--sb-ink)] bg-[var(--sb-surface-elevated)] border-t-2 border-[var(--sb-accent)]'
                : 'text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)]'
            }`}
          >
            <Layers className="w-5 h-5" />
            <span>Whiteboard</span>
          </button>

          <div className="w-[1px] bg-[var(--sb-border)] my-3" />

          <button
            type="button"
            onClick={() => setMobileTab('inspector')}
            className={`relative flex-1 flex flex-col items-center justify-center gap-1 font-semibold transition-colors cursor-pointer ${
              mobileTab === 'inspector'
                ? 'text-[var(--sb-ink)] bg-[var(--sb-surface-elevated)] border-t-2 border-[var(--sb-accent)]'
                : 'text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)]'
            }`}
          >
            <div className="relative">
              <Sliders className="w-5 h-5" />
              {hasActiveSelection && (
                <span className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-[var(--sb-accent)]" />
              )}
            </div>
            <span>Inspector</span>
          </button>
        </div>
      </div>
    </WhiteboardActionsContext.Provider>
  );
}
