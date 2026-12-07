import React, { useCallback, useState, useRef, useEffect, useMemo } from 'react';
import ReactFlow, {
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Controls,
  MiniMap,
  Panel,
  MarkerType,
  ConnectionMode,
  SelectionMode,
} from 'reactflow';
import 'reactflow/dist/style.css';
import {
  Blocks,
  Sliders,
  Zap,
  Info,
  Layers,
  Undo2,
  Redo2,
  PanelLeftClose,
  PanelLeft,
  PanelRightClose,
  PanelRight,
  Play,
  Pause,
  LayoutGrid,
  Share2,
  Download,
  MousePointer2,
  Hand,
  Maximize2,
  Map as MapIcon,
  Grid3x3,
  FolderPlus,
  Trash2,
  ChevronDown,
  Activity,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { WHITEBOARD_TEMPLATES, cloneTemplate } from '../components/whiteboard/whiteboardTemplates';
import {
  WHITEBOARD_NODE_TYPES,
  WHITEBOARD_EDGE_TYPES,
} from '../components/whiteboard/whiteboardFlowTypes';
import { WhiteboardActionsContext } from '../components/whiteboard/WhiteboardContext';
import WhiteboardToolbox from '../components/whiteboard/WhiteboardToolbox';
import WhiteboardInspector from '../components/whiteboard/WhiteboardInspector';
import { useWhiteboardSimulation } from '../components/whiteboard/useWhiteboardSimulation';
import {
  GRID_SIZE,
  snapPoint,
  pickClosestHandles,
  normalizeHandleId,
  normalizeBoardState,
  stripTransientForStorage,
  tidyGraphLayout,
  alignSelectedNodes,
  distributeSelectedNodes,
  wrapSelectionInBoundary,
  encodeBoardToHash,
  decodeBoardFromHash,
  generateBoardSvg,
  downloadTextFile,
} from '../components/whiteboard/whiteboardLayoutAndExport';

const STORAGE_KEY = 'sys_whiteboard';
const WORKSPACES_KEY = 'sys_whiteboard_workspaces';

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
  const [toolMode, setToolMode] = useState('select'); // 'select' | 'pan'
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showMiniMap, setShowMiniMap] = useState(false);
  const [workspacesOpen, setWorkspacesOpen] = useState(false);
  const [savedWorkspaces, setSavedWorkspaces] = useState(loadSavedWorkspaces);

  // Refs
  const reactFlowWrapper = useRef(null);
  const fileInputRef = useRef(null);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const spawnCascadeRef = useRef(0);
  const pasteCascadeRef = useRef(1);
  const inspectorHistoryRecordedRef = useRef(false);
  const preDragSnapshotRef = useRef(null);

  // Undo / Redo & Clipboard
  const [history, setHistory] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const clipboardRef = useRef({ nodes: [], edges: [] });
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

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

  // Derive active selected node / edge directly from live state (zero stale copies!)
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
    showToast('Undo');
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
    showToast('Redo');
  }, [redoStack, nodes, edges, setNodes, setEdges, saveToLocalStorage, showToast]);

  const onNodeDragStart = useCallback(
    (_event, node) => {
      preDragSnapshotRef.current = {
        nodeId: node.id,
        x: node.position.x,
        y: node.position.y,
        snapshot: stripTransientForStorage(nodes, edges),
      };
    },
    [nodes, edges]
  );

  const onNodeDragStop = useCallback((_event, node) => {
    const pre = preDragSnapshotRef.current;
    preDragSnapshotRef.current = null;
    if (!pre || !node) return;
    if (Math.abs(node.position.x - pre.x) > 1 || Math.abs(node.position.y - pre.y) > 1) {
      setHistory((prev) => [...prev.slice(-49), pre.snapshot]);
      setRedoStack([]);
    }
  }, []);

  // Apply Template (non-destructive via Undo history!)
  const applyTemplate = useCallback(
    (key) => {
      const tpl = WHITEBOARD_TEMPLATES[key];
      if (!tpl) return;
      pushStateToHistory(nodes, edges);
      stopAndClearPackets();

      const cloned = cloneTemplate(key);
      const normalized = normalizeBoardState(cloned.nodes, cloned.edges);
      setNodes(normalized.nodes);
      setEdges(normalized.edges);
      setBoardName(tpl.name);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setActiveTemplate(key);
      saveToLocalStorage(normalized.nodes, normalized.edges, key, tpl.name);
      setMobileTab('canvas');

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
    ]
  );

  // Smart Viewport-Centered Node Spawning
  const addComponent = useCallback(
    (type, details) => {
      pushStateToHistory(nodes, edges);
      const id = `${type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const cascadeOffset = (spawnCascadeRef.current % 6) * 24;
      spawnCascadeRef.current += 1;

      let basePos = { x: 240 + cascadeOffset, y: 180 + cascadeOffset };
      if (reactFlowWrapper.current && reactFlowInstance?.screenToFlowPosition) {
        const rect = reactFlowWrapper.current.getBoundingClientRect();
        const centerFlow = reactFlowInstance.screenToFlowPosition({
          x: rect.left + rect.width * 0.45,
          y: rect.top + rect.height * 0.42,
        });
        basePos = {
          x: centerFlow.x - (type === 'boundary' ? 220 : 76) + cascadeOffset,
          y: centerFlow.y - (type === 'boundary' ? 160 : 46) + cascadeOffset,
        };
      }

      const position = snapToGrid ? snapPoint(basePos) : basePos;
      const isBoundary = type === 'boundary';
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

      setNodes(nextNodes);
      setEdges((eds) => eds.map((e) => ({ ...e, selected: false })));
      setSelectedNodeId(id);
      setSelectedEdgeId(null);
      setActiveTemplate('custom');
      saveToLocalStorage(nextNodes, edges, 'custom');
      setMobileTab('canvas');
    },
    [
      nodes,
      edges,
      snapToGrid,
      reactFlowInstance,
      pushStateToHistory,
      setNodes,
      setEdges,
      saveToLocalStorage,
    ]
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
    },
    [nodes, edges, pushStateToHistory, setNodes, setEdges, saveToLocalStorage]
  );

  const deleteEdge = useCallback(
    (edgeId) => {
      pushStateToHistory(nodes, edges);
      const nextEdges = edges.filter((e) => e.id !== edgeId);
      setEdges(nextEdges);
      setSelectedEdgeId(null);
      setActiveTemplate('custom');
      saveToLocalStorage(nodes, nextEdges, 'custom');
    },
    [nodes, edges, pushStateToHistory, setEdges, saveToLocalStorage]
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
  }, [nodes, edges, pushStateToHistory, setNodes, setEdges, saveToLocalStorage]);

  // Duplicate Subgraph (Nodes + Internal Edges!)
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
    pushStateToHistory(nodes, edges);
    const { nodes: nextNodes, boundaryNode } = wrapSelectionInBoundary(nodes);
    if (boundaryNode) {
      setNodes(nextNodes);
      setSelectedNodeId(boundaryNode.id);
      setActiveTemplate('custom');
      showToast('Wrapped selection in VPC boundary');
    }
  }, [nodes, edges, pushStateToHistory, setNodes, showToast]);

  const handleTidyLayout = useCallback(() => {
    if (nodes.length === 0) return;
    pushStateToHistory(nodes, edges);
    const tidied = tidyGraphLayout(nodes, edges);
    setNodes(tidied.nodes);
    setEdges(tidied.edges);
    setActiveTemplate('custom');
    showToast('Auto-arranged topology tiers');
    if (reactFlowInstance?.fitView) {
      setTimeout(() => reactFlowInstance.fitView({ padding: 0.16, duration: 240 }), 30);
    }
  }, [nodes, edges, pushStateToHistory, setNodes, setEdges, showToast, reactFlowInstance]);

  // Clear Canvas
  const clearBoard = useCallback(() => {
    if (window.confirm('Clear your custom system design?')) {
      pushStateToHistory(nodes, edges);
      stopAndClearPackets();
      setNodes([]);
      setEdges([]);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setActiveTemplate('blank');
      setBoardName('Blank Slate');
      saveToLocalStorage([], [], 'blank', 'Blank Slate');
    }
  }, [
    nodes,
    edges,
    pushStateToHistory,
    stopAndClearPackets,
    setNodes,
    setEdges,
    saveToLocalStorage,
  ]);

  // Shareable URL, SVG Export, JSON Export/Import & Multi-Workspace Persistence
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
          showToast(`Imported "${nextName}"`);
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
    showToast(`Saved "${snapshot.name}" to My Boards`);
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
      showToast(`Loaded "${ws.name}"`);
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

      const position = snapToGrid ? snapPoint(rawPos) : rawPos;
      pushStateToHistory(nodes, edges);

      const isBoundary = type === 'boundary';
      const id = `${type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const newNode = {
        id,
        type,
        zIndex: isBoundary ? -10 : 1,
        selected: true,
        position,
        data: {
          ...parsedData,
          isInteractive: true,
        },
      };

      const deselected = nodes.map((n) => ({ ...n, selected: false }));
      const nextNodes = isBoundary ? [newNode, ...deselected] : [...deselected, newNode];

      setNodes(nextNodes);
      setSelectedNodeId(id);
      setSelectedEdgeId(null);
      setActiveTemplate('custom');
      showToast(`Added ${parsedData.label || type}`);
    },
    [reactFlowInstance, snapToGrid, nodes, edges, pushStateToHistory, setNodes, showToast]
  );

  // Connection Creation (Supports Loose 4-Side Ports + Drop-Anywhere-on-Node Auto-Side Snapping!)
  const onConnect = useCallback(
    (connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) {
        return;
      }
      pushStateToHistory(nodes, edges);

      const sNode = nodes.find((n) => n.id === connection.source);
      const tNode = nodes.find((n) => n.id === connection.target);
      const autoHandles = pickClosestHandles(sNode, tNode);

      const sourceHandle = normalizeHandleId(connection.sourceHandle, autoHandles.sourceHandle);
      const targetHandle = normalizeHandleId(connection.targetHandle, autoHandles.targetHandle);
      const edgeColor = sNode?.data?.color || '#3b82f6';

      const newEdge = {
        source: connection.source,
        target: connection.target,
        sourceHandle,
        targetHandle,
        id: `e-${connection.source}-${connection.target}-${Date.now()}`,
        type: 'packetEdge',
        style: { stroke: edgeColor, strokeWidth: 1.75 },
        markerEnd: {
          type: MarkerType?.ArrowClosed || 'arrowclosed',
          width: 14,
          height: 14,
          color: edgeColor,
        },
        data: {
          isAnimated: true,
          color: edgeColor,
          label: '',
          pathType: 'bezier',
          lineStyle: 'solid',
          packets: [],
        },
      };

      const nextEdges = addEdge(newEdge, edges);
      setEdges(nextEdges);
      setSelectedEdgeId(newEdge.id);
      setSelectedNodeId(null);
      setActiveTemplate('custom');
      saveToLocalStorage(nodes, nextEdges, 'custom');
    },
    [nodes, edges, pushStateToHistory, setEdges, saveToLocalStorage]
  );

  const onConnectEnd = useCallback(
    (event, connectionState) => {
      if (!connectionState?.isValid && connectionState?.fromNodeId) {
        const clientX = 'changedTouches' in event ? event.changedTouches[0].clientX : event.clientX;
        const clientY = 'changedTouches' in event ? event.changedTouches[0].clientY : event.clientY;
        const target = document.elementFromPoint(clientX, clientY);
        const nodeElement = target?.closest('.react-flow__node');

        if (nodeElement) {
          const toNodeId = nodeElement.getAttribute('data-id');
          if (toNodeId && toNodeId !== connectionState.fromNodeId) {
            const fromNode = nodes.find((n) => n.id === connectionState.fromNodeId);
            const toNode = nodes.find((n) => n.id === toNodeId);
            if (toNode && toNode.type !== 'boundary') {
              const autoHandles = pickClosestHandles(fromNode, toNode);
              onConnect({
                source: connectionState.fromNodeId,
                sourceHandle: connectionState.fromHandleId || autoHandles.sourceHandle,
                target: toNodeId,
                targetHandle: autoHandles.targetHandle,
              });
            }
          }
        }
      }
    },
    [nodes, onConnect]
  );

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

      // Tool Mode Switches (V = Select, H = Pan)
      if (!cmdOrCtrl && !e.altKey && lowerKey === 'v') {
        setToolMode('select');
        return;
      }
      if (!cmdOrCtrl && !e.altKey && lowerKey === 'h') {
        setToolMode('pan');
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

      // 2. Undo / Redo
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

      // 3. Duplicate (Ctrl+D)
      if (cmdOrCtrl && lowerKey === 'd') {
        const targets =
          selectedNodesList.length > 0 ? selectedNodesList : selectedNode ? [selectedNode] : [];
        if (targets.length > 0) {
          e.preventDefault();
          duplicateSubgraph(targets, 32);
        }
        return;
      }

      // 4. Copy Subgraph (Ctrl+C)
      if (cmdOrCtrl && lowerKey === 'c') {
        const targets =
          selectedNodesList.length > 0 ? selectedNodesList : selectedNode ? [selectedNode] : [];
        if (targets.length > 0) {
          e.preventDefault();
          const idSet = new Set(targets.map((n) => n.id));
          const internalEdges = edges.filter((ed) => idSet.has(ed.source) && idSet.has(ed.target));
          clipboardRef.current = {
            nodes: JSON.parse(JSON.stringify(targets)),
            edges: JSON.parse(JSON.stringify(internalEdges)),
          };
          pasteCascadeRef.current = 1;
          showToast(`Copied ${targets.length} component${targets.length > 1 ? 's' : ''}`);
        }
        return;
      }

      // 5. Paste Subgraph (Ctrl+V)
      if (cmdOrCtrl && lowerKey === 'v') {
        const clip = clipboardRef.current;
        if (clip.nodes && clip.nodes.length > 0) {
          e.preventDefault();
          const stepOffset = 32 * pasteCascadeRef.current;
          pasteCascadeRef.current += 1;

          pushStateToHistory(nodes, edges);
          const idMap = new Map();
          const pastedNodes = clip.nodes.map((copied, idx) => {
            const newId = `${copied.type}-${Date.now()}-${idx}-${Math.floor(Math.random() * 1000)}`;
            idMap.set(copied.id, newId);
            const pos = {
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
        }
        return;
      }

      // 6. Manual Save (Ctrl+S)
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
    selectedNodesList,
    snapToGrid,
    deleteNode,
    deleteEdge,
    handleUndo,
    handleRedo,
    duplicateSubgraph,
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
  }, []);

  const onEdgeClick = useCallback((_event, edge) => {
    setSelectedEdgeId(edge.id);
    setSelectedNodeId(null);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setWorkspacesOpen(false);
  }, []);

  // Context actions passed to WhiteboardNodes without polluting node.data JSON
  const nodeActionsContextValue = useMemo(
    () => ({
      selectedCount: selectedNodesList.length,
      onInlineUpdate: handleInlineNodeUpdate,
      onToggleCrash: handleToggleNodeCrash,
      onDuplicateNode: duplicateSingleNode,
      onDeleteNode: deleteNode,
      onInjectFromNode: (nodeId) => {
        const ok = injectFromNode(nodeId);
        if (!ok) {
          showToast('Connect outgoing edges from this node to trace requests');
        }
      },
    }),
    [
      selectedNodesList.length,
      handleInlineNodeUpdate,
      handleToggleNodeCrash,
      duplicateSingleNode,
      deleteNode,
      injectFromNode,
      showToast,
    ]
  );

  return (
    <WhiteboardActionsContext.Provider value={nodeActionsContextValue}>
      <div className="h-full w-full sb-canvas text-[var(--sb-ink)] flex flex-col md:flex-row overflow-hidden relative select-none">
        {/* Hidden JSON file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportJsonFile}
          className="hidden"
        />

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-16 md:bottom-14 left-1/2 -translate-x-1/2 z-50 sb-hud-overlay text-[var(--sb-ink)] text-xs font-medium px-3.5 py-2 rounded-lg flex items-center gap-2 pointer-events-none">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--sb-accent)] shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* 1. LEFT COMPONENT TOOLBOX */}
        <WhiteboardToolbox
          mobileTab={mobileTab}
          showLeftSidebar={showLeftSidebar}
          onDragStart={onDragStart}
          onAddComponent={addComponent}
          onClearBoard={clearBoard}
          onImportJsonClick={() => fileInputRef.current?.click()}
        />

        {/* 2. CENTER CANVAS STUDIO */}
        <div
          className={`${
            mobileTab === 'canvas' ? 'flex flex-1 h-full' : 'hidden'
          } md:flex md:flex-1 min-w-0 relative h-full w-full overflow-hidden flex-col`}
        >
          {/* Studio Top Control Bar */}
          <header className="h-12 bg-[var(--sb-panel)] border-b border-[var(--sb-border)] flex items-center justify-between px-3 md:px-4 z-20 shrink-0 gap-2">
            {/* Left Cluster: Sidebar Toggle, Board Name / Workspaces, Template Select, Undo/Redo */}
            <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setShowLeftSidebar(!showLeftSidebar)}
                className="hidden md:flex text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors p-1.5 rounded-md hover:bg-[var(--sb-surface-elevated)] cursor-pointer shrink-0"
                title="Toggle Component Toolbox"
              >
                {showLeftSidebar ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeft className="w-4 h-4" />
                )}
              </button>

              {/* Editable Board Title + Saved Boards Dropdown */}
              <div className="relative hidden lg:flex items-center">
                <input
                  type="text"
                  value={boardName}
                  onChange={(e) => setBoardName(e.target.value)}
                  aria-label="Architecture board title"
                  className="hidden 2xl:block bg-transparent hover:bg-[var(--sb-surface-subtle)] focus:bg-[var(--sb-surface-subtle)] border border-transparent focus:border-[var(--sb-border-strong)] rounded-md px-2 py-1 text-xs font-semibold text-[var(--sb-ink)] focus:outline-none w-36 truncate transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setWorkspacesOpen((prev) => !prev)}
                  title="Saved boards"
                  className="flex items-center gap-1 px-2 py-1.5 rounded-md bg-[var(--sb-surface-subtle)] 2xl:bg-transparent border border-[var(--sb-border)] 2xl:border-transparent text-xs text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5 2xl:hidden" />
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>

                {workspacesOpen && (
                  <div
                    style={{ boxShadow: 'var(--sb-dialog-shadow)' }}
                    className="absolute top-full left-0 mt-1.5 w-68 rounded-xl bg-[var(--sb-surface)] border border-[var(--sb-border-strong)] p-2.5 z-50"
                  >
                    <div className="mb-2 2xl:hidden">
                      <input
                        type="text"
                        value={boardName}
                        onChange={(e) => setBoardName(e.target.value)}
                        placeholder="Board title..."
                        aria-label="Board name"
                        className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] rounded-lg px-2.5 py-1 text-xs font-medium text-[var(--sb-ink)] focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between px-1.5 py-1 mb-1">
                      <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[var(--sb-ink-muted)]">
                        Saved Boards
                      </span>
                      <button
                        type="button"
                        onClick={handleSaveWorkspaceSnapshot}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sb-accent-ink)] hover:underline cursor-pointer"
                      >
                        <FolderPlus className="w-3 h-3" />
                        <span>Save Current</span>
                      </button>
                    </div>
                    {savedWorkspaces.length > 0 ? (
                      <div className="max-h-52 overflow-y-auto custom-scrollbar space-y-0.5">
                        {savedWorkspaces.map((ws) => (
                          <div
                            key={ws.id}
                            className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg hover:bg-[var(--sb-surface-elevated)] text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => handleLoadWorkspaceSnapshot(ws)}
                              className="flex-1 text-left truncate font-medium text-[var(--sb-ink)] cursor-pointer"
                            >
                              <span>{ws.name}</span>
                              <span className="block text-[10px] font-mono text-[var(--sb-ink-muted)]">
                                {ws.nodes?.length || 0} nodes · {ws.edges?.length || 0} links
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteWorkspaceSnapshot(ws.id)}
                              aria-label={`Delete saved board ${ws.name}`}
                              className="p-1 rounded text-[var(--sb-ink-muted)] hover:text-red-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="px-2 py-3 text-[11px] text-[var(--sb-ink-muted)] text-center">
                        Click &quot;Save Current&quot; to bookmark multiple custom architectures.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Template Selector */}
              <div className="flex items-center gap-1.5 bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] rounded-lg px-2 py-1 text-xs shrink-0">
                <span className="text-[var(--sb-ink-muted)] hidden xl:inline text-[11px]">
                  Template:
                </span>
                <select
                  aria-label="Architecture template"
                  value={activeTemplate}
                  onChange={(e) => applyTemplate(e.target.value)}
                  className="bg-transparent text-[var(--sb-ink)] focus:outline-none cursor-pointer pr-1 font-medium text-xs max-w-[116px] sm:max-w-[162px]"
                >
                  <option value="blank">Blank Slate</option>
                  <option value="basic">Three-Tier Architecture</option>
                  <option value="highAvailability">High Availability Setup</option>
                  <option value="microservices">Microservices &amp; Cache</option>
                  <option value="aiPipeline">RAG AI Pipeline</option>
                  <option value="eventDriven">Event-Driven Kafka Outbox</option>
                  <option value="agentSwarm">Multi-Agent Swarm</option>
                  <option value="custom" disabled>
                    Custom Architecture
                  </option>
                </select>
              </div>

              {/* Undo / Redo */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  title="Undo (Ctrl+Z)"
                  className="p-1.5 rounded-md bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] disabled:opacity-35 cursor-pointer transition-colors"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={redoStack.length === 0}
                  title="Redo (Ctrl+Y)"
                  className="p-1.5 rounded-md bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] disabled:opacity-35 cursor-pointer transition-colors"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Right Cluster: Share/Export, Simulation Controls, Inspector Toggle */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleShareLink}
                title="Copy shareable URL with embedded architecture"
                className="hidden sm:inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] hover:bg-[var(--sb-surface-elevated)] text-xs font-medium text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden 2xl:inline">Share</span>
              </button>

              <button
                type="button"
                onClick={handleExportSvg}
                disabled={nodes.length === 0}
                title="Export clean vector SVG diagram"
                className="hidden md:inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] hover:bg-[var(--sb-surface-elevated)] text-xs font-medium text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden 2xl:inline">SVG</span>
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                disabled={nodes.length === 0}
                title="Export diagram JSON"
                className="hidden 2xl:inline-flex items-center px-2 py-1.5 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] hover:bg-[var(--sb-surface-elevated)] text-[11px] font-mono text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <span>JSON</span>
              </button>

              <span
                className="hidden lg:block h-4 w-px bg-[var(--sb-border)] mx-0.5"
                aria-hidden="true"
              />

              {/* Continuous Live Stream Toggle */}
              <div className="hidden lg:flex items-center rounded-lg border border-[var(--sb-border-strong)] bg-[var(--sb-surface)] overflow-hidden">
                <button
                  type="button"
                  onClick={toggleLiveStream}
                  disabled={edges.length === 0}
                  title={
                    isLiveRunning
                      ? 'Pause continuous live traffic'
                      : 'Start continuous live traffic stream'
                  }
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 ${
                    isLiveRunning
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
                  }`}
                >
                  {isLiveRunning ? (
                    <Pause className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Play className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{isLiveRunning ? 'Live' : 'Stream'}</span>
                </button>
                <select
                  aria-label="Traffic rate"
                  value={trafficRate}
                  onChange={(e) => setTrafficRate(Number(e.target.value))}
                  className="border-l border-[var(--sb-border)] bg-[var(--sb-surface-subtle)] text-[10.5px] font-mono text-[var(--sb-ink-secondary)] px-1.5 py-1.5 focus:outline-none cursor-pointer"
                >
                  <option value={1}>1x</option>
                  <option value={2}>2x</option>
                  <option value={4}>4x</option>
                </select>
              </div>

              {/* Single Burst / Simulate Requests CTA */}
              <button
                type="button"
                onClick={triggerBurst}
                disabled={edges.length === 0}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  isSimulating && !isLiveRunning
                    ? 'bg-amber-600 text-white border border-amber-500'
                    : 'sb-btn-primary'
                }`}
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {isSimulating ? 'SIMULATING...' : 'SIMULATE REQUESTS'}
                </span>
                <span className="sm:hidden">{isSimulating ? 'SIM...' : 'RUN'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowRightSidebar(!showRightSidebar)}
                className="hidden md:flex text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors p-1.5 rounded-md hover:bg-[var(--sb-surface-elevated)] cursor-pointer shrink-0"
                title="Toggle Property Inspector"
              >
                {showRightSidebar ? (
                  <PanelRightClose className="w-4 h-4" />
                ) : (
                  <PanelRight className="w-4 h-4" />
                )}
              </button>
            </div>
          </header>

          {/* React Flow Canvas */}
          <div
            className="flex-1 w-full h-full relative"
            ref={reactFlowWrapper}
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
          >
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={WHITEBOARD_NODE_TYPES}
              edgeTypes={WHITEBOARD_EDGE_TYPES}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onConnectEnd={onConnectEnd}
              onNodeClick={onNodeClick}
              onEdgeClick={onEdgeClick}
              onPaneClick={onPaneClick}
              onNodeDragStart={onNodeDragStart}
              onNodeDragStop={onNodeDragStop}
              onInit={setReactFlowInstance}
              connectionMode={ConnectionMode?.Loose || 'loose'}
              selectionMode={SelectionMode?.Partial || 'partial'}
              panOnDrag={toolMode === 'pan' ? true : [1, 2]}
              selectionOnDrag={toolMode === 'select'}
              panActivationKeyCode="Space"
              snapToGrid={snapToGrid}
              snapGrid={[GRID_SIZE, GRID_SIZE]}
              deleteKeyCode={null}
              connectionRadius={42}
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

              {/* Live Traffic Telemetry Pill (Top Right) */}
              {(isSimulating || metrics.delivered > 0 || metrics.errors > 0) && (
                <Panel
                  position="top-right"
                  className="sb-hud-overlay rounded-xl px-3 py-2 flex items-center gap-3 text-[11px] font-mono select-none"
                >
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
                    onClick={stopAndClearPackets}
                    title="Stop simulation and reset telemetry"
                    className="ml-1 px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] hover:bg-[var(--sb-surface-elevated)] border border-[var(--sb-border)] text-[10px] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] cursor-pointer"
                  >
                    <span>Reset</span>
                  </button>
                </Panel>
              )}

              {/* Floating Studio Tool Dock (Bottom Center) */}
              <Panel
                position="bottom-center"
                className="sb-hud-overlay rounded-xl px-1.5 py-1 flex items-center gap-1 mb-1 select-none"
              >
                <button
                  type="button"
                  onClick={() => setToolMode('select')}
                  title="Select & Box-Select Tool (V)"
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                    toolMode === 'select'
                      ? 'bg-[var(--sb-primary-bg)] text-[var(--sb-primary-fg)]'
                      : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
                  }`}
                >
                  <MousePointer2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Select</span>
                </button>

                <button
                  type="button"
                  onClick={() => setToolMode('pan')}
                  title="Hand / Pan Canvas Tool (H or hold Space)"
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                    toolMode === 'pan'
                      ? 'bg-[var(--sb-primary-bg)] text-[var(--sb-primary-fg)]'
                      : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Pan</span>
                </button>

                <span className="h-4 w-px bg-[var(--sb-border)] mx-0.5" />

                <button
                  type="button"
                  onClick={() => setSnapToGrid((prev) => !prev)}
                  title="Toggle 16px Snap-to-Grid"
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                    snapToGrid
                      ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)] border border-[var(--sb-border-strong)]'
                      : 'text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)] border border-transparent'
                  }`}
                >
                  <Grid3x3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Snap</span>
                </button>

                <button
                  type="button"
                  onClick={handleTidyLayout}
                  disabled={nodes.length < 2}
                  title="Auto-arrange diagram layout"
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] disabled:opacity-35 transition-colors cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tidy</span>
                </button>

                <button
                  type="button"
                  onClick={() => reactFlowInstance?.fitView?.({ padding: 0.16, duration: 220 })}
                  disabled={nodes.length === 0}
                  title="Fit diagram to viewport"
                  className="p-1.5 rounded-lg text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] disabled:opacity-35 transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowMiniMap((prev) => !prev)}
                  title="Toggle MiniMap"
                  className={`hidden sm:flex p-1.5 rounded-lg transition-colors cursor-pointer ${
                    showMiniMap
                      ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)]'
                      : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                </button>
              </Panel>

              {/* Empty Canvas Onboarding Card */}
              {nodes.length === 0 && (
                <Panel
                  position="top-center"
                  className="sb-hud-overlay border-dashed rounded-xl p-5 max-w-md text-center select-none mt-14"
                >
                  <Info className="w-6 h-6 text-[var(--sb-ink-secondary)] mx-auto mb-2" />
                  <h4 className="text-[var(--sb-ink)] text-xs font-semibold uppercase tracking-wider mb-1.5 font-mono">
                    Empty Canvas
                  </h4>
                  <p className="text-[var(--sb-ink-secondary)] text-xs leading-relaxed mb-4">
                    Drag or click blocks from the left{' '}
                    <strong className="text-[var(--sb-ink)]">Components</strong> library, or jump
                    straight into a reference architecture:
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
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
            className={`flex-1 flex flex-col items-center justify-center gap-1 font-semibold transition-colors cursor-pointer ${
              mobileTab === 'inspector'
                ? 'text-[var(--sb-ink)] bg-[var(--sb-surface-elevated)] border-t-2 border-[var(--sb-accent)]'
                : 'text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)]'
            }`}
          >
            <Sliders className="w-5 h-5" />
            <span>Inspector</span>
          </button>
        </div>
      </div>
    </WhiteboardActionsContext.Provider>
  );
}
