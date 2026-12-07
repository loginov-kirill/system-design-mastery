import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, {
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Position,
  Handle,
  Controls,
  Panel,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import {
  MonitorSmartphone,
  Server,
  Database,
  ArrowRightLeft,
  Cpu,
  Blocks,
  Network,
  Trash2,
  Plus,
  Save,
  RotateCcw,
  BookOpen,
  HelpCircle,
  Sliders,
  Zap,
  Eye,
  Info,
  Layers,
  Power,
  SlidersHorizontal,
  ChevronRight,
  Undo,
  Redo,
  Cloud,
  ShieldAlert,
  Globe,
  Mail,
  HardDrive,
  CreditCard,
  Box,
  Settings,
  ShieldCheck,
  PanelLeftClose,
  PanelLeft,
  PanelRightClose,
  PanelRight,
} from 'lucide-react';

// Custom local whiteboard node (Note)
const NoteNode = ({ data }) => {
  return (
    <div
      style={{
        background: 'var(--sb-node-bg)',
        color: 'var(--sb-ink)',
        border: '1px dashed var(--sb-border-strong)',
        borderRadius: '10px',
        padding: '11px 12px',
        fontSize: '11px',
        fontFamily: 'var(--font-sans)',
        width: 144,
        textAlign: 'center',
        boxShadow: 'var(--sb-card-shadow)',
        position: 'relative',
        transition: 'border-color 0.2s ease',
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 8,
          height: 8,
          background: 'var(--sb-node-bg)',
          border: '1.5px solid var(--sb-accent)',
        }}
      />
      <div className="font-semibold text-[var(--sb-ink)]">{data.label || 'Note'}</div>
      {data.subLabel && (
        <div className="text-[10px] text-[var(--sb-ink-muted)] mt-1">{data.subLabel}</div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 8,
          height: 8,
          background: 'var(--sb-node-bg)',
          border: '1.5px solid var(--sb-accent)',
        }}
      />
    </div>
  );
};

// Combine all custom nodes
const nodeTypes = {
  ...SharedNodeTypes,
  note: NoteNode,
};

// Standard templates definitions
const templates = {
  blank: { nodes: [], edges: [] },
  basic: {
    nodes: [
      {
        id: 'client-1',
        type: 'client',
        data: { label: 'Client App', color: '#0ea5e9', isInteractive: true },
        position: { x: 80, y: 220 },
      },
      {
        id: 'srv-1',
        type: 'server',
        data: {
          label: 'Node Server',
          subLabel: 'Node-01',
          load: 3,
          maxLoad: 10,
          color: '#3b82f6',
          isInteractive: true,
          showSpecs: false,
        },
        position: { x: 300, y: 220 },
      },
      {
        id: 'db-1',
        type: 'db',
        data: {
          label: 'Primary DB',
          subLabel: 'PostgreSQL',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 520, y: 220 },
      },
    ],
    edges: [
      {
        id: 'e-c-s',
        source: 'client-1',
        target: 'srv-1',
        type: 'packetEdge',
        style: { stroke: '#06b6d4', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#06b6d4' },
        data: { isAnimated: true, color: '#0ea5e9', packets: [] },
      },
      {
        id: 'e-s-d',
        source: 'srv-1',
        target: 'db-1',
        type: 'packetEdge',
        style: { stroke: '#eab308', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#eab308' },
        data: { isAnimated: true, color: '#eab308', packets: [] },
      },
    ],
  },
  highAvailability: {
    nodes: [
      {
        id: 'client-1',
        type: 'client',
        data: { label: 'Browser Client', color: '#0ea5e9', isInteractive: true },
        position: { x: 40, y: 220 },
      },
      {
        id: 'lb-1',
        type: 'loadBalancer',
        data: { label: 'Nginx LB', subLabel: 'Round-Robin', color: '#10b981', isInteractive: true },
        position: { x: 220, y: 220 },
      },
      {
        id: 'srv-1',
        type: 'server',
        data: {
          label: 'Web Srv 01',
          subLabel: 'v1.4.0',
          load: 1,
          maxLoad: 10,
          color: '#3b82f6',
          isInteractive: true,
          showSpecs: true,
        },
        position: { x: 420, y: 100 },
      },
      {
        id: 'srv-2',
        type: 'server',
        data: {
          label: 'Web Srv 02',
          subLabel: 'v1.4.0',
          load: 2,
          maxLoad: 10,
          color: '#3b82f6',
          isInteractive: true,
          showSpecs: true,
        },
        position: { x: 420, y: 340 },
      },
      {
        id: 'db-1',
        type: 'leaderDb',
        data: {
          label: 'Primary DB',
          subLabel: 'Active-Write',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 650, y: 100 },
      },
      {
        id: 'db-2',
        type: 'replicaDb',
        data: {
          label: 'Replica DB',
          subLabel: 'Read-Only',
          color: '#a855f7',
          isInteractive: true,
          lag: 1,
        },
        position: { x: 650, y: 340 },
      },
    ],
    edges: [
      {
        id: 'e-c-lb',
        source: 'client-1',
        target: 'lb-1',
        type: 'packetEdge',
        style: { stroke: '#0ea5e9', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#0ea5e9' },
        data: { isAnimated: true, color: '#0ea5e9', packets: [] },
      },
      {
        id: 'e-lb-s1',
        source: 'lb-1',
        target: 'srv-1',
        type: 'packetEdge',
        style: { stroke: '#10b981', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#10b981' },
        data: { isAnimated: true, color: '#10b981', packets: [] },
      },
      {
        id: 'e-lb-s2',
        source: 'lb-1',
        target: 'srv-2',
        type: 'packetEdge',
        style: { stroke: '#10b981', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#10b981' },
        data: { isAnimated: true, color: '#10b981', packets: [] },
      },
      {
        id: 'e-s1-db1',
        source: 'srv-1',
        target: 'db-1',
        type: 'packetEdge',
        style: { stroke: '#eab308', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#eab308' },
        data: { isAnimated: true, color: '#eab308', packets: [] },
      },
      {
        id: 'e-s2-db1',
        source: 'srv-2',
        target: 'db-1',
        type: 'packetEdge',
        style: { stroke: '#eab308', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#eab308' },
        data: { isAnimated: true, color: '#eab308', packets: [] },
      },
      {
        id: 'e-db1-db2',
        source: 'db-1',
        target: 'db-2',
        type: 'packetEdge',
        style: { stroke: '#a855f7', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#a855f7' },
        data: { isAnimated: true, color: '#a855f7', packets: [] },
      },
    ],
  },
  microservices: {
    nodes: [
      {
        id: 'c-1',
        type: 'client',
        data: { label: 'Mobile Client', color: '#0ea5e9', isInteractive: true },
        position: { x: 40, y: 220 },
      },
      {
        id: 'gw-1',
        type: 'proxy',
        data: {
          label: 'API Gateway',
          subLabel: 'Routing Middleware',
          color: '#10b981',
          size: 90,
          isInteractive: true,
        },
        position: { x: 200, y: 220 },
      },
      {
        id: 'svc-1',
        type: 'service',
        data: {
          label: 'Auth Service',
          load: 15,
          maxLoad: 100,
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 380, y: 80 },
      },
      {
        id: 'svc-2',
        type: 'service',
        data: {
          label: 'Order Service',
          load: 42,
          maxLoad: 100,
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 380, y: 220 },
      },
      {
        id: 'svc-3',
        type: 'service',
        data: {
          label: 'Payment API',
          load: 5,
          maxLoad: 100,
          color: '#f43f5e',
          isInteractive: true,
        },
        position: { x: 380, y: 360 },
      },
      {
        id: 'cache-1',
        type: 'cache',
        data: {
          label: 'Redis Cache',
          subLabel: 'Token Store',
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 580, y: 80 },
      },
      {
        id: 'db-1',
        type: 'db',
        data: { label: 'Orders Store', subLabel: 'MongoDB', color: '#eab308', isInteractive: true },
        position: { x: 580, y: 220 },
      },
    ],
    edges: [
      {
        id: 'e-c-gw',
        source: 'c-1',
        target: 'gw-1',
        type: 'packetEdge',
        style: { stroke: '#0ea5e9', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#0ea5e9' },
        data: { isAnimated: true, color: '#0ea5e9', packets: [] },
      },
      {
        id: 'e-gw-s1',
        source: 'gw-1',
        target: 'svc-1',
        type: 'packetEdge',
        style: { stroke: '#10b981', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#10b981' },
        data: { isAnimated: true, color: '#10b981', packets: [] },
      },
      {
        id: 'e-gw-s2',
        source: 'gw-1',
        target: 'svc-2',
        type: 'packetEdge',
        style: { stroke: '#10b981', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#10b981' },
        data: { isAnimated: true, color: '#10b981', packets: [] },
      },
      {
        id: 'e-gw-s3',
        source: 'gw-1',
        target: 'svc-3',
        type: 'packetEdge',
        style: { stroke: '#10b981', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#10b981' },
        data: { isAnimated: true, color: '#10b981', packets: [] },
      },
      {
        id: 'e-s1-c',
        source: 'svc-1',
        target: 'cache-1',
        type: 'packetEdge',
        style: { stroke: '#6366f1', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#6366f1' },
        data: { isAnimated: true, color: '#6366f1', packets: [] },
      },
      {
        id: 'e-s2-d',
        source: 'svc-2',
        target: 'db-1',
        type: 'packetEdge',
        style: { stroke: '#eab308', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#eab308' },
        data: { isAnimated: true, color: '#eab308', packets: [] },
      },
    ],
  },
  aiPipeline: {
    nodes: [
      {
        id: 'c-1',
        type: 'client',
        data: { label: 'User Chat Interface', color: '#0ea5e9', isInteractive: true },
        position: { x: 40, y: 220 },
      },
      {
        id: 'srv-1',
        type: 'server',
        data: {
          label: 'Orchestrator',
          subLabel: 'Agentic router',
          load: 1,
          maxLoad: 10,
          color: '#3b82f6',
          isInteractive: true,
          showSpecs: true,
        },
        position: { x: 260, y: 220 },
      },
      {
        id: 'db-1',
        type: 'db',
        data: {
          label: 'Vector Index',
          subLabel: 'Pinecone HNSW',
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 480, y: 120 },
      },
      {
        id: 'srv-2',
        type: 'server',
        data: {
          label: 'LLM Inference',
          subLabel: 'vLLM - Llama 3',
          load: 0,
          maxLoad: 20,
          color: '#a855f7',
          isInteractive: true,
          showSpecs: true,
        },
        position: { x: 480, y: 320 },
      },
    ],
    edges: [
      {
        id: 'e-c-orch',
        source: 'c-1',
        target: 'srv-1',
        type: 'packetEdge',
        style: { stroke: '#0ea5e9', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#0ea5e9' },
        data: { isAnimated: true, color: '#0ea5e9', packets: [] },
      },
      {
        id: 'e-orch-vec',
        source: 'srv-1',
        target: 'db-1',
        type: 'packetEdge',
        style: { stroke: '#6366f1', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#6366f1' },
        data: { isAnimated: true, color: '#6366f1', packets: [] },
      },
      {
        id: 'e-orch-llm',
        source: 'srv-1',
        target: 'srv-2',
        type: 'packetEdge',
        style: { stroke: '#a855f7', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', width: 14, height: 14, color: '#a855f7' },
        data: { isAnimated: true, color: '#a855f7', packets: [] },
      },
    ],
  },
};

function loadInitialWhiteboard() {
  try {
    const saved = localStorage.getItem('sys_whiteboard');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed?.nodes) && Array.isArray(parsed?.edges)) {
        const cleanEdges = parsed.edges.map((e) => ({
          ...e,
          data: { ...(e.data || {}), packets: [] },
        }));
        const inferredTemplate =
          parsed.template ||
          (parsed.nodes.length === 0 && cleanEdges.length === 0 ? 'blank' : 'custom');
        return { nodes: parsed.nodes, edges: cleanEdges, template: inferredTemplate };
      }
    }
  } catch (e) {
    console.error('Error loading saved whiteboard', e);
  }
  return {
    nodes: templates.basic.nodes.map((n) => JSON.parse(JSON.stringify(n))),
    edges: templates.basic.edges.map((e) => JSON.parse(JSON.stringify(e))),
    template: 'basic',
  };
}

export default function Whiteboard() {
  const [initialBoard] = useState(loadInitialWhiteboard);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialBoard.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialBoard.edges);

  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedEdge, setSelectedEdge] = useState(null);
  const [activeTemplate, setActiveTemplate] = useState(initialBoard.template);
  const [isSimulating, setIsSimulating] = useState(false);
  const [mobileTab, setMobileTab] = useState('canvas'); // 'toolbox' | 'canvas' | 'inspector'

  // Sidebar visibility states
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [showRightSidebar, setShowRightSidebar] = useState(true);

  // Drag and Drop canvas refs
  const reactFlowWrapper = useRef(null);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);

  // Undo/Redo & Hotkeys state
  const [history, setHistory] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const copiedNodeRef = useRef(null);
  const [toastMessage, setToastMessage] = useState('');

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const animationFrameRef = useRef();

  // Show disappearing notification toast
  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    const timer = setTimeout(() => setToastMessage(''), 2500);
    return () => clearTimeout(timer);
  }, []);

  // Save changes to local storage when state changes (stripping transient flying packets)
  const saveToLocalStorage = useCallback(
    (currentNodes, currentEdges, templateOverride) => {
      try {
        const cleanEdges = currentEdges.map((e) => ({
          ...e,
          data: { ...(e.data || {}), packets: [] },
        }));
        localStorage.setItem(
          'sys_whiteboard',
          JSON.stringify({
            nodes: currentNodes,
            edges: cleanEdges,
            template: templateOverride ?? activeTemplate,
          })
        );
      } catch {
        // ignore storage quota errors
      }
    },
    [activeTemplate]
  );

  // Undo/Redo tracking functions
  const pushStateToHistory = useCallback((currentNodes, currentEdges) => {
    setHistory((prev) => [
      ...prev.slice(-49), // Max 50 states
      {
        nodes: JSON.parse(JSON.stringify(currentNodes)),
        edges: JSON.parse(JSON.stringify(currentEdges)),
      },
    ]);
    setRedoStack([]);
  }, []);

  const handleUndo = useCallback(() => {
    if (history.length === 0) {
      showToast('Nothing to undo');
      return;
    }
    const previous = history[history.length - 1];
    const remaining = history.slice(0, -1);

    setRedoStack((prev) => [
      ...prev,
      {
        nodes: JSON.parse(JSON.stringify(nodes)),
        edges: JSON.parse(JSON.stringify(edges)),
      },
    ]);

    setHistory(remaining);
    setNodes(previous.nodes);
    setEdges(previous.edges);
    setSelectedNode(null);
    setSelectedEdge(null);
    saveToLocalStorage(previous.nodes, previous.edges);
    showToast('Undo performed');
  }, [history, nodes, edges, setNodes, setEdges, saveToLocalStorage, showToast]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) {
      showToast('Nothing to redo');
      return;
    }
    const next = redoStack[redoStack.length - 1];
    const remaining = redoStack.slice(0, -1);

    setHistory((prev) => [
      ...prev,
      {
        nodes: JSON.parse(JSON.stringify(nodes)),
        edges: JSON.parse(JSON.stringify(edges)),
      },
    ]);

    setRedoStack(remaining);
    setNodes(next.nodes);
    setEdges(next.edges);
    setSelectedNode(null);
    setSelectedEdge(null);
    saveToLocalStorage(next.nodes, next.edges);
    showToast('Redo performed');
  }, [redoStack, nodes, edges, setNodes, setEdges, saveToLocalStorage, showToast]);

  // Handle drag started to record pre-drag history
  const onNodeDragStart = useCallback(() => {
    pushStateToHistory(nodes, edges);
  }, [nodes, edges, pushStateToHistory]);

  // Apply Predefined Template
  const applyTemplate = useCallback(
    (key) => {
      const t = templates[key];
      if (t) {
        pushStateToHistory(nodes, edges);
        packetsRef.current = [];
        setNodes(t.nodes.map((n) => JSON.parse(JSON.stringify(n))));
        setEdges(t.edges.map((e) => JSON.parse(JSON.stringify(e))));
        setSelectedNode(null);
        setSelectedEdge(null);
        setActiveTemplate(key);
        saveToLocalStorage(t.nodes, t.edges);
        setMobileTab('canvas');
      }
    },
    [nodes, edges, pushStateToHistory, setNodes, setEdges, saveToLocalStorage]
  );

  // Create Node Helper
  const addComponent = useCallback(
    (type, details) => {
      pushStateToHistory(nodes, edges);
      const id = `${type}-${Date.now()}`;
      const newNode = {
        id,
        type,
        position: {
          x: 180 + Math.random() * 140,
          y: 120 + Math.random() * 140,
        },
        data: {
          ...details,
          isInteractive: true,
        },
      };

      setNodes((nds) => {
        const updated = [...nds, newNode];
        saveToLocalStorage(updated, edges);
        return updated;
      });
      setSelectedNode(newNode);
      setSelectedEdge(null);
      setActiveTemplate('custom');
      setMobileTab('canvas');
    },
    [nodes, edges, pushStateToHistory, setNodes, saveToLocalStorage]
  );

  // Node updates
  const updateNodeData = useCallback(
    (nodeId, updatedFields) => {
      setNodes((nds) => {
        const nextNodes = nds.map((n) => {
          if (n.id === nodeId) {
            return {
              ...n,
              data: {
                ...n.data,
                ...updatedFields,
              },
            };
          }
          return n;
        });
        const updatedNode = nextNodes.find((n) => n.id === nodeId);
        setSelectedNode(updatedNode);
        return nextNodes;
      });
    },
    [setNodes]
  );

  // Edge updates
  const updateEdgeData = useCallback(
    (edgeId, color, label, pathType) => {
      setEdges((eds) => {
        const nextEdges = eds.map((e) => {
          if (e.id === edgeId) {
            return {
              ...e,
              style: { ...e.style, stroke: color },
              markerEnd: {
                ...e.markerEnd,
                type: MarkerType.ArrowClosed,
                width: 14,
                height: 14,
                color: color,
              },
              data: { ...e.data, color, label, pathType },
            };
          }
          return e;
        });
        const updatedEdge = nextEdges.find((e) => e.id === edgeId);
        setSelectedEdge(updatedEdge);
        return nextEdges;
      });
    },
    [setEdges]
  );

  // Delete node
  const deleteNode = useCallback(
    (nodeId) => {
      pushStateToHistory(nodes, edges);
      setNodes((nds) => {
        const updated = nds.filter((n) => n.id !== nodeId);
        setSelectedNode(null);
        return updated;
      });
      setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
      setActiveTemplate('custom');
    },
    [nodes, edges, pushStateToHistory, setNodes, setEdges]
  );

  // Delete edge
  const deleteEdge = useCallback(
    (edgeId) => {
      pushStateToHistory(nodes, edges);
      setEdges((eds) => {
        const updated = eds.filter((e) => e.id !== edgeId);
        setSelectedEdge(null);
        return updated;
      });
      setActiveTemplate('custom');
    },
    [nodes, edges, pushStateToHistory, setEdges]
  );

  // Reset/Clear board
  const clearBoard = useCallback(() => {
    if (window.confirm('Clear your custom system design?')) {
      pushStateToHistory(nodes, edges);
      packetsRef.current = [];
      setNodes([]);
      setEdges([]);
      setSelectedNode(null);
      setSelectedEdge(null);
      setActiveTemplate('blank');
      localStorage.removeItem('sys_whiteboard');
    }
  }, [nodes, edges, pushStateToHistory, setNodes, setEdges]);

  // HTML5 Drag and Drop handlers
  const onDragStart = (event, nodeType, defaultData) => {
    event.dataTransfer.setData('application/reactflow/type', nodeType);
    event.dataTransfer.setData('application/reactflow/data', JSON.stringify(defaultData));
    event.dataTransfer.effectAllowed = 'move';
  };

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();

      if (!reactFlowWrapper.current || !reactFlowInstance) return;

      const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
      const type = event.dataTransfer.getData('application/reactflow/type');
      const rawData = event.dataTransfer.getData('application/reactflow/data');

      if (!type) return;

      const parsedData = rawData ? JSON.parse(rawData) : {};

      const position = reactFlowInstance.screenToFlowPosition
        ? reactFlowInstance.screenToFlowPosition({
            x: event.clientX,
            y: event.clientY,
          })
        : reactFlowInstance.project({
            x: event.clientX - reactFlowBounds.left,
            y: event.clientY - reactFlowBounds.top,
          });

      pushStateToHistory(nodes, edges);

      const id = `${type}-${Date.now()}`;
      const newNode = {
        id,
        type,
        position,
        data: {
          ...parsedData,
          isInteractive: true,
        },
      };

      setNodes((nds) => [...nds, newNode]);
      setSelectedNode(newNode);
      setSelectedEdge(null);
      setActiveTemplate('custom');
      showToast(`Dropped: ${parsedData.label || type}`);
    },
    [reactFlowInstance, nodes, edges, pushStateToHistory, showToast, setNodes]
  );

  // Keyboard Hotkeys Event Listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Avoid firing hotkeys when typing in forms/inputs
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.isContentEditable)
      ) {
        return;
      }

      const cmdOrCtrl = e.metaKey || e.ctrlKey;

      // 1. DELETE Component (Delete or Backspace)
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const selectedNodes = nodes.filter((n) => n.selected);
        const selectedEdges = edges.filter((e) => e.selected);

        if (selectedNodes.length > 0 || selectedEdges.length > 0) {
          pushStateToHistory(nodes, edges);

          if (selectedNodes.length > 0) {
            const deletedNodeIds = new Set(selectedNodes.map((n) => n.id));
            setNodes((nds) => nds.filter((n) => !deletedNodeIds.has(n.id)));
            setEdges((eds) =>
              eds.filter((e) => !deletedNodeIds.has(e.source) && !deletedNodeIds.has(e.target))
            );
          }
          if (selectedEdges.length > 0) {
            const deletedEdgeIds = new Set(selectedEdges.map((e) => e.id));
            setEdges((eds) => eds.filter((e) => !deletedEdgeIds.has(e.id)));
          }

          setSelectedNode(null);
          setSelectedEdge(null);
          setActiveTemplate('custom');
          e.preventDefault();
        } else if (selectedNode) {
          deleteNode(selectedNode.id);
          e.preventDefault();
        } else if (selectedEdge) {
          deleteEdge(selectedEdge.id);
          e.preventDefault();
        }
      }

      // 2. UNDO / REDO (Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z)
      if (cmdOrCtrl && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      }
      if (cmdOrCtrl && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }

      // 3. COPY / PASTE (Ctrl+C / Ctrl+V)
      if (cmdOrCtrl && e.key.toLowerCase() === 'c') {
        const selectedNodes = nodes.filter((n) => n.selected);
        if (selectedNodes.length > 0) {
          copiedNodeRef.current = JSON.parse(JSON.stringify(selectedNodes));
          showToast(`Copied ${selectedNodes.length} Components`);
          e.preventDefault();
        } else if (selectedNode) {
          copiedNodeRef.current = [JSON.parse(JSON.stringify(selectedNode))];
          showToast(`Copied: ${selectedNode.data.label || selectedNode.type}`);
          e.preventDefault();
        }
      }
      if (cmdOrCtrl && e.key.toLowerCase() === 'v') {
        if (copiedNodeRef.current && copiedNodeRef.current.length > 0) {
          e.preventDefault();
          pushStateToHistory(nodes, edges);

          const newNodes = copiedNodeRef.current.map((copied) => {
            const id = `${copied.type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
            return {
              ...copied,
              id,
              selected: true,
              position: {
                x: copied.position.x + 45,
                y: copied.position.y + 45,
              },
            };
          });

          setNodes((nds) => {
            const updated = nds.map((n) => ({ ...n, selected: false })).concat(newNodes);
            return updated;
          });

          if (newNodes.length === 1) {
            setSelectedNode(newNodes[0]);
          } else {
            setSelectedNode(null);
          }
          setSelectedEdge(null);
          showToast(`Pasted ${newNodes.length} Component(s)`);
        }
      }

      // 4. MANUAL SAVE (Ctrl+S)
      if (cmdOrCtrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveToLocalStorage(nodes, edges);
        showToast('Board saved successfully!');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedNode,
    selectedEdge,
    nodes,
    edges,
    deleteNode,
    deleteEdge,
    setNodes,
    setEdges,
    handleUndo,
    handleRedo,
    pushStateToHistory,
    saveToLocalStorage,
    showToast,
  ]);

  // Persist structural node/edge/template changes to localStorage (skipping transient packet frames)
  useEffect(() => {
    if (packetsRef.current.length === 0) {
      saveToLocalStorage(nodes, edges, activeTemplate);
    }
  }, [nodes, edges, activeTemplate, saveToLocalStorage]);

  // On-demand Request Simulation Loop (runs ONLY when packets are active)
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += 0.015; // Speed factor

      if (p.progress >= 1) {
        stateChanged = true;
      } else {
        activePackets.push(p);
      }
    }

    packetsRef.current = activePackets;

    if (activePackets.length > 0 || stateChanged) {
      setEdges((eds) =>
        eds.map((edge) => {
          const edgePackets = activePackets.filter((p) => p.edgeId === edge.id);
          return { ...edge, data: { ...edge.data, packets: edgePackets } };
        })
      );
    }

    if (packetsRef.current.length > 0) {
      animationFrameRef.current = requestAnimationFrame(animate);
    } else {
      animationFrameRef.current = null;
    }
  }, [setEdges]);

  useEffect(() => {
    return () => {
      if (animationFrameRef.current != null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Trigger custom packet flow
  const triggerSimulationFlow = () => {
    if (edges.length === 0) return;
    setIsSimulating(true);

    // Spawn packets on all edges sequentially
    edges.forEach((edge) => {
      packetsRef.current.push({
        id: packetIdCounter.current++,
        edgeId: edge.id,
        progress: 0,
        color: edge.data?.color || edge.style?.stroke || '#0ea5e9',
        label: edge.data?.label || '',
      });
    });

    if (animationFrameRef.current == null) {
      animationFrameRef.current = requestAnimationFrame(animate);
    }

    setTimeout(() => {
      setIsSimulating(false);
    }, 1500);
  };

  // Connection Handler
  const onConnect = useCallback(
    (connection) => {
      pushStateToHistory(nodes, edges);
      setEdges((eds) => {
        const newEdge = {
          ...connection,
          id: `e-${connection.source}-${connection.target}-${Date.now()}`,
          type: 'packetEdge',
          style: { stroke: '#06b6d4', strokeWidth: 2 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 14,
            height: 14,
            color: '#06b6d4',
          },
          data: { isAnimated: true, color: '#06b6d4', packets: [] },
        };
        const updated = addEdge(newEdge, eds);
        saveToLocalStorage(nodes, updated);
        return updated;
      });
    },
    [setEdges, nodes, saveToLocalStorage, pushStateToHistory]
  );

  // Handle dropping connection anywhere on a node
  const onConnectEnd = useCallback(
    (event, connectionState) => {
      // If the connection didn't land on a valid handle
      if (!connectionState.isValid && connectionState.fromNodeId) {
        // Find the element under the cursor
        const clientX = 'changedTouches' in event ? event.changedTouches[0].clientX : event.clientX;
        const clientY = 'changedTouches' in event ? event.changedTouches[0].clientY : event.clientY;
        const target = document.elementFromPoint(clientX, clientY);
        const nodeElement = target?.closest('.react-flow__node');

        if (nodeElement) {
          const toNodeId = nodeElement.getAttribute('data-id');
          // Don't connect a node to itself
          if (toNodeId && toNodeId !== connectionState.fromNodeId) {
            const toNode = nodes.find((n) => n.id === toNodeId);
            if (toNode) {
              let targetHandle = null;
              // Nodes with multiple target handles require specific IDs
              if (
                ['client', 'db', 'database', 'leaderDb', 'replicaDb', 'storage'].includes(
                  toNode.type
                )
              ) {
                targetHandle = 'target-left';
              }

              onConnect({
                source: connectionState.fromNodeId,
                sourceHandle: connectionState.fromHandleId,
                target: toNodeId,
                targetHandle: targetHandle,
              });
            }
          }
        }
      }
    },
    [nodes, onConnect]
  );

  // Click selectors
  const onNodeClick = useCallback((event, node) => {
    setSelectedNode(node);
    setSelectedEdge(null);
    setMobileTab('inspector');
  }, []);

  const onEdgeClick = useCallback((event, edge) => {
    setSelectedEdge(edge);
    setSelectedNode(null);
    setMobileTab('inspector');
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
    setSelectedEdge(null);
  }, []);

  return (
    <div className="h-full w-full sb-canvas text-[var(--sb-ink)] flex flex-col md:flex-row overflow-hidden relative select-none">
      {/* Toast Notification popup */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 sb-hud-overlay text-[var(--sb-ink)] font-mono text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2.5 transition-all duration-200">
          <Layers className="w-4 h-4 text-[var(--sb-accent-ink)]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. COMPONENT TOOLBOX (LEFT SIDEBAR) */}
      <aside
        className={`${mobileTab === 'toolbox' ? 'flex flex-1 h-full' : 'hidden'} ${showLeftSidebar ? 'md:flex md:w-64' : 'md:hidden'} border-b md:border-b-0 md:border-r border-[var(--sb-border)] bg-[var(--sb-panel)] flex-col shrink-0 overflow-y-auto custom-scrollbar relative z-20 `}
      >
        <div className="p-4 border-b border-[var(--sb-border)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--sb-accent-ink)]" />
            <h2 className="font-bold text-sm text-[var(--sb-ink)] tracking-widest uppercase font-mono">
              Toolbox
            </h2>
          </div>
          <span className="text-[10px] bg-[var(--sb-surface-subtle)] text-[var(--sb-ink)] border border-[var(--sb-border)] px-2 py-0.5 rounded font-mono">
            DRAG & CLICK
          </span>
        </div>

        {/* Nodes Grid */}
        <div className="p-4 space-y-5">
          <div>
            <h3 className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2.5 font-mono">
              Infrastructure & Boundaries
            </h3>
            <div className="grid grid-cols-1 gap-2">
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'boundary', {
                    label: 'VPC / Region',
                    color: '#38bdf8',
                    width: 450,
                    height: 350,
                  })
                }
                onClick={() =>
                  addComponent('boundary', {
                    label: 'VPC / Region',
                    color: '#38bdf8',
                    width: 450,
                    height: 350,
                  })
                }
                className="w-full flex items-center justify-start gap-3 px-4 py-2.5 bg-[var(--sb-surface)] border border-[var(--sb-border)] hover:border-[var(--sb-border)] hover:bg-[var(--sb-surface-elevated)] rounded-lg transition-all text-xs cursor-pointer group"
              >
                <Box className="w-5 h-5 text-[var(--sb-ink)] group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">Group / Boundary Box</span>
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2.5 font-mono">
              User & Entry Nodes
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'client', { label: 'Browser App', color: '#0ea5e9' })
                }
                onClick={() => addComponent('client', { label: 'Browser App', color: '#0ea5e9' })}
                className="flex flex-col items-center justify-center p-3 bg-[var(--sb-surface)] border border-[var(--sb-border)] hover:border-[var(--sb-border)] hover:bg-[var(--sb-surface-elevated)] rounded-lg transition-all text-xs cursor-pointer group"
              >
                <MonitorSmartphone className="w-5 h-5 text-[var(--sb-ink)] mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">Client</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'loadBalancer', {
                    label: 'Load Balancer',
                    subLabel: 'L7 Nginx',
                    color: '#10b981',
                  })
                }
                onClick={() =>
                  addComponent('loadBalancer', {
                    label: 'Load Balancer',
                    subLabel: 'L7 Nginx',
                    color: '#10b981',
                  })
                }
                className="flex flex-col items-center justify-center p-3 bg-[var(--sb-surface)] border border-emerald-500/10 hover:border-emerald-500/40 hover:bg-emerald-500/5 rounded-lg transition-all text-xs cursor-pointer group"
              >
                <Network className="w-5 h-5 text-emerald-400 mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">Balancer</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'proxy', {
                    label: 'API Gateway',
                    subLabel: 'OAuth Gate',
                    color: '#10b981',
                    size: 90,
                  })
                }
                onClick={() =>
                  addComponent('proxy', {
                    label: 'API Gateway',
                    subLabel: 'OAuth Gate',
                    color: '#10b981',
                    size: 90,
                  })
                }
                className="col-span-2 flex items-center justify-start gap-3 px-4 py-2.5 bg-[var(--sb-surface)] border border-emerald-500/10 hover:border-emerald-500/40 hover:bg-emerald-500/5 rounded-lg transition-all text-xs cursor-pointer group"
              >
                <ArrowRightLeft className="w-5 h-5 text-emerald-400 group-hover:rotate-180 transition-transform duration-500" />
                <span className="font-mono text-[10px]">API Gateway / Proxy</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'proxy', {
                    label: 'Cloud CDN',
                    subLabel: 'Edge Cache',
                    color: '#0ea5e9',
                    size: 90,
                  })
                }
                onClick={() =>
                  addComponent('proxy', {
                    label: 'Cloud CDN',
                    subLabel: 'Edge Cache',
                    color: '#0ea5e9',
                    size: 90,
                  })
                }
                className="flex flex-col items-center justify-center p-3 bg-[var(--sb-surface)] border border-[var(--sb-border)] hover:border-[var(--sb-border)] hover:bg-[var(--sb-surface-elevated)] rounded-lg transition-all text-xs cursor-pointer group"
              >
                <Cloud className="w-5 h-5 text-[var(--sb-ink)] mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">Cloud CDN</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'security', { label: 'WAF / Auth Gate', color: '#ef4444' })
                }
                onClick={() =>
                  addComponent('security', { label: 'WAF / Auth Gate', color: '#ef4444' })
                }
                className="flex flex-col items-center justify-center p-3 bg-[var(--sb-surface)] border border-red-500/10 hover:border-red-500/40 hover:bg-red-500/5 rounded-lg transition-all text-xs cursor-pointer group"
              >
                <ShieldCheck className="w-5 h-5 text-red-500 mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">Security Node</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'server', {
                    label: 'DNS Server',
                    subLabel: 'Anycast DNS',
                    color: '#3b82f6',
                  })
                }
                onClick={() =>
                  addComponent('server', {
                    label: 'DNS Server',
                    subLabel: 'Anycast DNS',
                    color: '#3b82f6',
                  })
                }
                className="col-span-2 flex items-center justify-start gap-3 px-4 py-2.5 bg-[var(--sb-surface)] border border-blue-500/10 hover:border-blue-500/40 hover:bg-blue-500/5 rounded-lg transition-all text-xs cursor-pointer group"
              >
                <Globe className="w-5 h-5 text-blue-400 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">DNS Resolver</span>
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2.5 font-mono">
              Compute & Logic
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'server', {
                    label: 'App Server',
                    subLabel: 'API Node',
                    load: 0,
                    maxLoad: 10,
                    color: '#3b82f6',
                    showSpecs: false,
                  })
                }
                onClick={() =>
                  addComponent('server', {
                    label: 'App Server',
                    subLabel: 'API Node',
                    load: 0,
                    maxLoad: 10,
                    color: '#3b82f6',
                    showSpecs: false,
                  })
                }
                className="flex flex-col items-center justify-center p-3 bg-[var(--sb-surface)] border border-blue-500/10 hover:border-blue-500/40 hover:bg-blue-500/5 rounded-lg transition-all text-xs cursor-pointer group"
              >
                <Server className="w-5 h-5 text-blue-400 mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">Web Server</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'service', {
                    label: 'Auth Service',
                    load: 0,
                    maxLoad: 100,
                    color: '#8b5cf6',
                  })
                }
                onClick={() =>
                  addComponent('service', {
                    label: 'Auth Service',
                    load: 0,
                    maxLoad: 100,
                    color: '#8b5cf6',
                  })
                }
                className="flex flex-col items-center justify-center p-3 bg-[var(--sb-surface)] border border-purple-500/10 hover:border-purple-500/40 hover:bg-purple-500/5 rounded-lg transition-all text-xs cursor-pointer group"
              >
                <Blocks className="w-5 h-5 text-purple-400 mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">Microservice</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'worker', {
                    label: 'Background Worker',
                    load: 0,
                    maxLoad: 100,
                    color: '#8b5cf6',
                  })
                }
                onClick={() =>
                  addComponent('worker', {
                    label: 'Background Worker',
                    load: 0,
                    maxLoad: 100,
                    color: '#8b5cf6',
                  })
                }
                className="flex flex-col items-center justify-center p-3 bg-[var(--sb-surface)] border border-purple-500/10 hover:border-purple-500/40 hover:bg-purple-500/5 rounded-lg transition-all text-xs cursor-pointer group"
              >
                <Settings className="w-5 h-5 text-purple-400 mb-1.5 group-hover:rotate-180 duration-700 transition-transform" />
                <span className="font-mono text-[10px]">Worker Node</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'service', {
                    label: 'Payment Gateway',
                    subLabel: 'Third-Party API',
                    load: 0,
                    maxLoad: 100,
                    color: '#a855f7',
                  })
                }
                onClick={() =>
                  addComponent('service', {
                    label: 'Payment Gateway',
                    subLabel: 'Third-Party API',
                    load: 0,
                    maxLoad: 100,
                    color: '#a855f7',
                  })
                }
                className="col-span-2 flex items-center justify-start gap-3 px-4 py-2.5 bg-[var(--sb-surface)] border border-purple-500/10 hover:border-purple-500/40 hover:bg-purple-500/5 rounded-lg transition-all text-xs cursor-pointer group"
              >
                <CreditCard className="w-5 h-5 text-purple-400 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">Third-Party API</span>
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2.5 font-mono">
              Data, Queue & Storage
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'db', {
                    label: 'Postgres DB',
                    subLabel: 'SQL Store',
                    color: '#eab308',
                  })
                }
                onClick={() =>
                  addComponent('db', {
                    label: 'Postgres DB',
                    subLabel: 'SQL Store',
                    color: '#eab308',
                  })
                }
                className="flex flex-col items-center justify-center p-3 bg-[var(--sb-surface)] border border-yellow-500/10 hover:border-yellow-500/40 hover:bg-yellow-500/5 rounded-lg transition-all text-xs cursor-pointer group"
              >
                <Database className="w-5 h-5 text-yellow-400 mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">Database</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'cache', {
                    label: 'Redis Cache',
                    subLabel: 'KV Cache',
                    color: '#6366f1',
                  })
                }
                onClick={() =>
                  addComponent('cache', {
                    label: 'Redis Cache',
                    subLabel: 'KV Cache',
                    color: '#6366f1',
                  })
                }
                className="flex flex-col items-center justify-center p-3 bg-[var(--sb-surface)] border border-pink-500/10 hover:border-pink-500/40 hover:bg-pink-500/5 rounded-lg transition-all text-xs cursor-pointer group"
              >
                <Database className="w-5 h-5 text-pink-400 mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">Cache</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'queue', {
                    label: 'Message Queue',
                    subLabel: 'Kafka / SQS',
                    color: '#10b981',
                  })
                }
                onClick={() =>
                  addComponent('queue', {
                    label: 'Message Queue',
                    subLabel: 'Kafka / SQS',
                    color: '#10b981',
                  })
                }
                className="flex flex-col items-center justify-center p-3 bg-[var(--sb-surface)] border border-emerald-500/10 hover:border-emerald-500/40 hover:bg-emerald-500/5 rounded-lg transition-all text-xs cursor-pointer group"
              >
                <Mail className="w-5 h-5 text-emerald-400 mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">Message Queue</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'storage', {
                    label: 'S3 Bucket',
                    subLabel: 'Object Storage',
                    color: '#eab308',
                  })
                }
                onClick={() =>
                  addComponent('storage', {
                    label: 'S3 Bucket',
                    subLabel: 'Object Storage',
                    color: '#eab308',
                  })
                }
                className="flex flex-col items-center justify-center p-3 bg-[var(--sb-surface)] border border-yellow-500/10 hover:border-yellow-500/40 hover:bg-yellow-500/5 rounded-lg transition-all text-xs cursor-pointer group"
              >
                <Cloud className="w-5 h-5 text-yellow-500 mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px]">Object Store</span>
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2.5 font-mono">
              Specialized nodes
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'leaderDb', {
                    label: 'Master DB',
                    subLabel: 'Write Node',
                    color: '#eab308',
                  })
                }
                onClick={() =>
                  addComponent('leaderDb', {
                    label: 'Master DB',
                    subLabel: 'Write Node',
                    color: '#eab308',
                  })
                }
                className="flex flex-col items-center justify-center p-3.5 bg-[var(--sb-surface)] border border-yellow-500/10 hover:border-yellow-500/40 hover:bg-yellow-500/5 rounded-lg transition-all text-[10px] cursor-pointer group text-center"
              >
                <Database className="w-5 h-5 text-yellow-400 mb-1.5" />
                <span className="font-mono leading-none">Leader DB</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'replicaDb', {
                    label: 'Replica DB',
                    subLabel: 'Read Replica',
                    color: '#a855f7',
                    lag: 0,
                  })
                }
                onClick={() =>
                  addComponent('replicaDb', {
                    label: 'Replica DB',
                    subLabel: 'Read Replica',
                    color: '#a855f7',
                    lag: 0,
                  })
                }
                className="flex flex-col items-center justify-center p-3.5 bg-[var(--sb-surface)] border border-purple-500/10 hover:border-purple-500/40 hover:bg-purple-500/5 rounded-lg transition-all text-[10px] cursor-pointer group text-center"
              >
                <Database className="w-5 h-5 text-purple-400 mb-1.5" />
                <span className="font-mono leading-none">Replica DB</span>
              </button>
              <button
                draggable
                onDragStart={(e) =>
                  onDragStart(e, 'note', {
                    label: 'Notes...',
                    subLabel: 'Architectural note',
                    color: '#94a3b8',
                  })
                }
                onClick={() =>
                  addComponent('note', {
                    label: 'Notes...',
                    subLabel: 'Architectural note',
                    color: '#94a3b8',
                  })
                }
                className="col-span-2 flex items-center justify-center gap-2 p-2 bg-[var(--sb-surface)] border border-dashed border-[var(--sb-border-strong)] hover:border-[var(--sb-accent)] hover:bg-[var(--sb-surface-elevated)] rounded-lg transition-colors text-xs cursor-pointer"
              >
                <span className="font-mono text-[11px] text-[var(--sb-ink-secondary)]">
                  Add Text Annotation
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Board actions */}
        <div className="p-4 mt-auto border-t border-[var(--sb-border)] space-y-2">
          <button
            onClick={clearBoard}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-mono font-semibold border border-red-500/25 text-red-500 bg-red-500/8 hover:bg-red-600 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear Canvas</span>
          </button>
        </div>
      </aside>

      {/* 2. MAIN CANVAS VIEWPORT (CENTER) */}
      <main
        className={`${mobileTab === 'canvas' ? 'flex flex-1 h-full' : 'hidden'} md:flex md:flex-1 relative h-full w-full overflow-hidden flex-col`}
      >
        {/* Top Control Bar */}
        <header className="h-14 bg-[var(--sb-panel)] border-b border-[var(--sb-border)] flex items-center justify-between px-3 md:px-6 z-10 shrink-0">
          <div className="flex items-center gap-2 md:gap-4">
            <div className="hidden md:flex items-center gap-2">
              <button
                onClick={() => setShowLeftSidebar(!showLeftSidebar)}
                className="text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors p-1.5 rounded hover:bg-[var(--sb-surface-elevated)] cursor-pointer"
                title="Toggle Toolbox"
              >
                {showLeftSidebar ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeft className="w-4 h-4" />
                )}
              </button>
              <h1 className="text-[var(--sb-ink)] font-semibold text-xs tracking-tight whitespace-nowrap flex items-center gap-1.5 ml-1">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
                <span>Whiteboard</span>
              </h1>
              <button
                onClick={() => setShowRightSidebar(!showRightSidebar)}
                className="text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors p-1.5 rounded hover:bg-[var(--sb-surface-elevated)] cursor-pointer"
                title="Toggle Inspector"
              >
                {showRightSidebar ? (
                  <PanelRightClose className="w-4 h-4" />
                ) : (
                  <PanelRight className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Template Selector dropdown */}
            <div className="flex items-center gap-2 bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] rounded-lg px-2 py-1 ml-0 md:ml-4 text-xs font-mono">
              <span className="text-[var(--sb-ink-muted)] hidden sm:inline">Template:</span>
              <select
                value={activeTemplate}
                onChange={(e) => applyTemplate(e.target.value)}
                className="bg-transparent text-[var(--sb-ink)] focus:outline-none cursor-pointer pr-1 font-semibold font-mono max-w-[100px] sm:max-w-none"
              >
                <option value="blank">Blank Slate</option>
                <option value="basic">Three-Tier Architecture</option>
                <option value="highAvailability">High Availability Setup</option>
                <option value="microservices">Microservices & Cache</option>
                <option value="aiPipeline">RAG AI Pipeline</option>
                <option value="custom" disabled>
                  Custom Drawing
                </option>
              </select>
            </div>

            {/* Undo/Redo Buttons */}
            <div className="flex items-center gap-1.5 ml-2">
              <button
                onClick={handleUndo}
                disabled={history.length === 0}
                title="Undo (Ctrl+Z)"
                className="p-1.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] disabled:opacity-35 cursor-pointer transition-colors"
              >
                <Undo className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                title="Redo (Ctrl+Y)"
                className="p-1.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] disabled:opacity-35 cursor-pointer transition-colors"
              >
                <Redo className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={triggerSimulationFlow}
              disabled={edges.length === 0}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                isSimulating ? 'bg-amber-600 text-white' : 'sb-btn-primary'
              }`}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {isSimulating ? 'SIMULATING...' : 'SIMULATE REQUESTS'}
              </span>
              <span className="sm:hidden">{isSimulating ? 'SIM...' : 'RUN'}</span>
            </button>
          </div>
        </header>

        {/* Interactive React Flow Area */}
        <div
          className="flex-1 w-full h-full relative"
          ref={reactFlowWrapper}
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={SharedEdgeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onConnectEnd={onConnectEnd}
            onNodeClick={onNodeClick}
            onEdgeClick={onEdgeClick}
            onPaneClick={onPaneClick}
            onNodeDragStart={onNodeDragStart}
            onInit={setReactFlowInstance}
            deleteKeyCode={null}
            connectionRadius={150}
            fitView
            fitViewOptions={{ padding: 0.15 }}
            className="sb-canvas"
          >
            <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
            <Controls />

            {/* Help/Instruction Panel Layer inside Canvas */}
            {nodes.length === 0 && (
              <Panel
                position="top-center"
                className="sb-hud-overlay border-dashed rounded-xl p-5 max-w-sm text-center select-none mt-12 pointer-events-none"
              >
                <Info className="w-6 h-6 text-[var(--sb-ink-secondary)] mx-auto mb-2" />
                <h4 className="text-[var(--sb-ink)] text-xs font-semibold uppercase tracking-widest mb-1.5 font-mono">
                  Empty Canvas
                </h4>
                <p className="text-[var(--sb-ink-secondary)] text-[11px] leading-relaxed">
                  Use the left <strong className="text-[var(--sb-ink)]">Toolbox</strong> to
                  instantiate components, or select a predefined template to jumpstart. Connect them
                  by dragging handles!
                </p>
              </Panel>
            )}
          </ReactFlow>
        </div>
      </main>

      {/* 3. INSPECTOR Drawer & Control Panel (RIGHT SIDEBAR) */}
      <aside
        className={`${mobileTab === 'inspector' ? 'flex flex-1 h-full' : 'hidden'} ${showRightSidebar ? 'md:flex md:w-80' : 'md:hidden'} border-t md:border-t-0 md:border-l border-[var(--sb-border)] bg-[var(--sb-panel)] flex-col shrink-0 overflow-y-auto custom-scrollbar relative z-20 `}
      >
        {/* Title bar */}
        <div className="p-4 border-b border-[var(--sb-border)] flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[var(--sb-ink-secondary)]" />
          <h2 className="font-bold text-sm text-[var(--sb-ink)] tracking-widest uppercase font-mono">
            Inspector
          </h2>
        </div>

        {/* Dynamic content rendering based on what is selected */}
        <div className="p-5 flex-1 flex flex-col gap-6">
          {nodes.filter((n) => n.selected).length > 1 ? (
            <div className="space-y-6 flex-1 flex flex-col justify-center">
              <div className="text-center p-4 bg-[var(--sb-surface)] border border-dashed border-[var(--sb-border-strong)] rounded-xl relative">
                <Layers className="w-8 h-8 text-[var(--sb-ink-secondary)] mx-auto mb-3" />
                <h4 className="text-[var(--sb-ink)] text-[11px] font-semibold uppercase tracking-widest mb-1 font-mono">
                  Multiple Nodes Selected
                </h4>
                <p className="text-[var(--sb-ink-secondary)] text-[10px] leading-relaxed max-w-[200px] mx-auto mb-4">
                  {nodes.filter((n) => n.selected).length} components selected. You can move, copy,
                  or delete them together.
                </p>
                <div className="border-t border-[var(--sb-border)] pt-4">
                  <button
                    onClick={() => {
                      pushStateToHistory(nodes, edges);
                      const selectedNodes = nodes.filter((n) => n.selected);
                      const deletedNodeIds = new Set(selectedNodes.map((n) => n.id));
                      setNodes((nds) => nds.filter((n) => !deletedNodeIds.has(n.id)));
                      setEdges((eds) =>
                        eds.filter(
                          (e) => !deletedNodeIds.has(e.source) && !deletedNodeIds.has(e.target)
                        )
                      );
                      setSelectedNode(null);
                      setActiveTemplate('custom');
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2 text-xs font-mono font-semibold bg-red-500/10 hover:bg-red-600 border border-red-500/25 text-red-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>DELETE {nodes.filter((n) => n.selected).length} COMPONENTS</span>
                  </button>
                </div>
              </div>
            </div>
          ) : selectedNode ? (
            <div className="space-y-6">
              {/* Header Details */}
              <div className="flex items-center gap-3 bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] p-3.5 rounded-lg">
                <div className="w-9 h-9 rounded bg-[var(--sb-surface)] border border-[var(--sb-border)] flex items-center justify-center text-[var(--sb-ink)]">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[9px] text-[var(--sb-ink-secondary)] font-mono font-bold uppercase tracking-widest">
                    NODE: {selectedNode.type.toUpperCase()}
                  </span>
                  <div className="text-[10px] text-[var(--sb-ink-muted)] font-mono truncate max-w-[150px]">
                    ID: {selectedNode.id}
                  </div>
                </div>
              </div>

              {/* Title / Label Input */}
              <div className="space-y-2">
                <label className="text-[10px] text-[var(--sb-ink-secondary)] font-bold uppercase tracking-widest font-mono block">
                  Node Title
                </label>
                <input
                  type="text"
                  value={selectedNode.data.label || ''}
                  onChange={(e) => updateNodeData(selectedNode.id, { label: e.target.value })}
                  placeholder="e.g. Orders Service"
                  className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] focus:border-[var(--sb-accent)] focus:outline-none px-3 py-2 text-sm text-[var(--sb-ink)] rounded-lg font-mono"
                />
              </div>

              {/* Subtitle / Spec Input */}
              <div className="space-y-2">
                <label className="text-[10px] text-[var(--sb-ink-secondary)] font-bold uppercase tracking-widest font-mono block">
                  Subtitle / Description
                </label>
                <input
                  type="text"
                  value={selectedNode.data.subLabel || ''}
                  onChange={(e) => updateNodeData(selectedNode.id, { subLabel: e.target.value })}
                  placeholder="e.g. v1.2.0, PostgreSQL"
                  className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] focus:border-[var(--sb-accent)] focus:outline-none px-3 py-2 text-sm text-[var(--sb-ink)] rounded-lg font-mono"
                />
              </div>

              {/* Node Custom Color Theme */}
              <div className="space-y-2.5">
                <label className="text-[10px] text-[var(--sb-ink-secondary)] font-bold uppercase tracking-widest font-mono block">
                  Accent Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { hex: '#0ea5e9', name: 'Sky' },
                    { hex: '#10b981', name: 'Emerald' },
                    { hex: '#3b82f6', name: 'Blue' },
                    { hex: '#8b5cf6', name: 'Violet' },
                    { hex: '#6366f1', name: 'Indigo' },
                    { hex: '#d97706', name: 'Amber' },
                    { hex: '#ef4444', name: 'Crimson' },
                    { hex: '#64748b', name: 'Slate' },
                  ].map((colorObj) => (
                    <button
                      key={colorObj.hex}
                      onClick={() => updateNodeData(selectedNode.id, { color: colorObj.hex })}
                      style={{
                        background: `${colorObj.hex}14`,
                        borderColor: colorObj.hex,
                        color: colorObj.hex,
                      }}
                      className={`px-2 py-1 border text-[9px] font-mono font-semibold uppercase rounded cursor-pointer transition-all ${
                        selectedNode.data.color === colorObj.hex
                          ? 'ring-2 ring-[var(--sb-ink)]/35'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      {colorObj.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive State toggles for Server / Service Nodes */}
              {(selectedNode.type === 'server' ||
                selectedNode.type === 'service' ||
                selectedNode.type === 'replicaDb') && (
                <div className="space-y-4 border-t border-[var(--sb-border)] pt-4">
                  {/* Load bar configuration */}
                  {selectedNode.data.maxLoad > 0 && (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-[10px] font-mono uppercase font-bold text-[var(--sb-ink-secondary)]">
                        <span>Simulated Server Load</span>
                        <span className="text-[var(--sb-ink)]">
                          {Math.floor(selectedNode.data.load || 0)} / {selectedNode.data.maxLoad}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max={selectedNode.data.maxLoad}
                        step="1"
                        value={selectedNode.data.load || 0}
                        onChange={(e) =>
                          updateNodeData(selectedNode.id, { load: Number(e.target.value) })
                        }
                        className="w-full accent-blue-500 cursor-pointer h-1.5 bg-[var(--sb-surface-subtle)] rounded"
                      />
                    </div>
                  )}

                  {/* Specification overlay toggling */}
                  {selectedNode.type === 'server' && (
                    <div className="flex items-center justify-between bg-[var(--sb-surface-subtle)] p-2.5 rounded-lg border border-[var(--sb-border)]">
                      <div className="flex items-center gap-1.5 text-xs text-[var(--sb-ink-secondary)] font-mono">
                        <Cpu className="w-3.5 h-3.5 text-[var(--sb-ink-muted)]" />
                        <span>Display Core Specs</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={!!selectedNode.data.showSpecs}
                        onChange={(e) =>
                          updateNodeData(selectedNode.id, { showSpecs: e.target.checked })
                        }
                        className="accent-blue-500 w-4 h-4 cursor-pointer"
                      />
                    </div>
                  )}

                  {/* Replication lag config for replica db */}
                  {selectedNode.type === 'replicaDb' && (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-[10px] font-mono uppercase font-bold text-[var(--sb-ink-secondary)]">
                        <span>Replication Lag</span>
                        <span className="text-purple-400">{selectedNode.data.lag || 0}s</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="10"
                        step="1"
                        value={selectedNode.data.lag || 0}
                        onChange={(e) =>
                          updateNodeData(selectedNode.id, { lag: Number(e.target.value) })
                        }
                        className="w-full accent-purple-500 cursor-pointer h-1.5 bg-[var(--sb-surface-subtle)] rounded"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Online/Offline Crash Sim for Crashable nodes */}
              {(selectedNode.type === 'server' ||
                selectedNode.type === 'leaderDb' ||
                selectedNode.type === 'replicaDb') && (
                <div className="border-t border-[var(--sb-border)] pt-4">
                  <button
                    onClick={() =>
                      updateNodeData(selectedNode.id, { isCrashed: !selectedNode.data.isCrashed })
                    }
                    className={`w-full flex items-center justify-center gap-2 py-2 text-xs font-mono font-semibold rounded-lg border transition-colors cursor-pointer ${
                      selectedNode.data.isCrashed
                        ? 'border-emerald-500/30 text-emerald-500 bg-emerald-500/10 hover:bg-emerald-600 hover:text-white'
                        : 'border-red-500/30 text-red-500 bg-red-500/10 hover:bg-red-600 hover:text-white'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>
                      {selectedNode.data.isCrashed ? 'POWER ON SERVER' : 'POWER DOWN / CRASH'}
                    </span>
                  </button>
                </div>
              )}

              {/* Remove Component action */}
              <div className="border-t border-[var(--sb-border)] pt-4">
                <button
                  onClick={() => deleteNode(selectedNode.id)}
                  className="w-full flex items-center justify-center gap-2 py-2 text-xs font-mono font-semibold bg-red-500/10 hover:bg-red-600 border border-red-500/25 text-red-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>DELETE COMPONENT</span>
                </button>
              </div>
            </div>
          ) : selectedEdge ? (
            <div className="space-y-6">
              {/* Connection Details */}
              <div className="flex items-center gap-3 bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] p-3.5 rounded-lg">
                <div className="w-9 h-9 rounded bg-[var(--sb-surface)] border border-[var(--sb-border)] flex items-center justify-center text-[var(--sb-ink)] font-mono font-semibold text-xs">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[9px] text-[var(--sb-ink-secondary)] font-mono font-bold uppercase tracking-widest block">
                    CONNECTION
                  </span>
                  <div className="text-[10px] text-[var(--sb-ink-muted)] font-mono truncate max-w-[150px]">
                    {selectedEdge.id}
                  </div>
                </div>
              </div>

              {/* Connection Label */}
              <div className="space-y-2">
                <label className="text-[10px] text-[var(--sb-ink-secondary)] font-bold uppercase tracking-widest font-mono block">
                  Request Label
                </label>
                <input
                  type="text"
                  value={selectedEdge.data?.label || ''}
                  onChange={(e) =>
                    updateEdgeData(
                      selectedEdge.id,
                      selectedEdge.data?.color,
                      e.target.value,
                      selectedEdge.data?.pathType
                    )
                  }
                  placeholder="e.g. GET /users, SQL Query"
                  className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] focus:border-[var(--sb-accent)] focus:outline-none px-3 py-2 text-sm text-[var(--sb-ink)] rounded-lg font-mono"
                />
              </div>

              {/* Route Geometry */}
              <div className="space-y-2">
                <label className="text-[10px] text-[var(--sb-ink-secondary)] font-bold uppercase tracking-widest font-mono block">
                  Route Geometry
                </label>
                <select
                  value={selectedEdge.data?.pathType || 'bezier'}
                  onChange={(e) =>
                    updateEdgeData(
                      selectedEdge.id,
                      selectedEdge.data?.color,
                      selectedEdge.data?.label,
                      e.target.value
                    )
                  }
                  className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] focus:border-[var(--sb-accent)] focus:outline-none px-3 py-2 text-sm text-[var(--sb-ink)] rounded-lg font-mono cursor-pointer"
                >
                  <option value="bezier">Bezier Curve (Avoids Blocks)</option>
                  <option value="smoothstep">Smooth Step (Orthogonal)</option>
                  <option value="straight">Straight Line</option>
                </select>
              </div>

              {/* Connection Color */}
              <div className="space-y-2">
                <label className="text-[10px] text-[var(--sb-ink-secondary)] font-bold uppercase tracking-widest font-mono block">
                  Line & Packet Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    '#0ea5e9',
                    '#10b981',
                    '#3b82f6',
                    '#8b5cf6',
                    '#6366f1',
                    '#f59e0b',
                    '#64748b',
                  ].map((colorHex) => (
                    <button
                      key={colorHex}
                      onClick={() =>
                        updateEdgeData(
                          selectedEdge.id,
                          colorHex,
                          selectedEdge.data?.label,
                          selectedEdge.data?.pathType
                        )
                      }
                      style={{ background: `${colorHex}18`, borderColor: colorHex }}
                      className={`w-6 h-6 border rounded-full cursor-pointer transition-all ${
                        (selectedEdge.data?.color || selectedEdge.style?.stroke) === colorHex
                          ? 'ring-2 ring-[var(--sb-ink)] scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Delete Connection */}
              <div className="border-t border-[var(--sb-border)] pt-4">
                <button
                  onClick={() => deleteEdge(selectedEdge.id)}
                  className="w-full flex items-center justify-center gap-2 py-2 text-xs font-mono font-semibold bg-red-500/10 hover:bg-red-600 border border-red-500/25 text-red-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>DELETE CONNECTION</span>
                </button>
              </div>
            </div>
          ) : (
            /* Standard Help guidelines if nothing is selected */
            <div className="space-y-6 flex-1 flex flex-col justify-center">
              <div className="text-center p-4 bg-[var(--sb-surface)] border border-dashed border-[var(--sb-border-strong)] rounded-xl relative">
                <HelpCircle className="w-8 h-8 text-[var(--sb-ink-muted)] mx-auto mb-3" />
                <h4 className="text-[var(--sb-ink)] text-[11px] font-semibold uppercase tracking-widest mb-1 font-mono">
                  No Selection
                </h4>
                <p className="text-[var(--sb-ink-secondary)] text-[10px] leading-relaxed max-w-[200px] mx-auto mb-4">
                  Select any component, server, or connection line to inspect and adjust properties
                  in real-time.
                </p>
                <div className="text-left space-y-2 border-t border-[var(--sb-border)] pt-4 text-[10px] font-mono text-[var(--sb-ink-secondary)]">
                  <div className="flex gap-2">
                    <span className="text-[var(--sb-ink)] font-bold">1.</span>
                    <span>Click components to rename or style them.</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-[var(--sb-ink)] font-bold">2.</span>
                    <span>Set load values, or turn servers offline.</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-[var(--sb-ink)] font-bold">3.</span>
                    <span>Connect nodes by pulling lines between handle circles.</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-[var(--sb-ink)] font-bold">4.</span>
                    <span>Simulate live request flow across connected nodes.</span>
                  </div>
                </div>

                {/* Hotkeys Legend panel */}
                <div className="border-t border-[var(--sb-border)] mt-5 pt-4 text-left">
                  <h5 className="text-[10px] text-[var(--sb-ink-secondary)] font-semibold uppercase tracking-wider mb-2.5 font-mono">
                    Whiteboard Hotkeys
                  </h5>
                  <div className="grid grid-cols-2 gap-y-2 text-[10px] font-mono text-[var(--sb-ink-secondary)]">
                    <div className="flex items-center gap-1">
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink)]">
                        Del
                      </kbd>{' '}
                      /{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink)]">
                        ⌫
                      </kbd>
                    </div>
                    <div className="flex items-center">Delete Selection</div>

                    <div className="flex items-center">
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink)]">
                        Ctrl
                      </kbd>{' '}
                      +{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink)]">
                        Z
                      </kbd>
                    </div>
                    <div className="flex items-center">Undo Action</div>

                    <div className="flex items-center">
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink)]">
                        Ctrl
                      </kbd>{' '}
                      +{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink)]">
                        Y
                      </kbd>
                    </div>
                    <div className="flex items-center">Redo Action</div>

                    <div className="flex items-center">
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink)]">
                        Ctrl
                      </kbd>{' '}
                      +{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink)]">
                        C
                      </kbd>
                    </div>
                    <div className="flex items-center">Copy Node</div>

                    <div className="flex items-center">
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink)]">
                        Ctrl
                      </kbd>{' '}
                      +{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink)]">
                        V
                      </kbd>
                    </div>
                    <div className="flex items-center">Paste Node</div>

                    <div className="flex items-center">
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink)]">
                        Ctrl
                      </kbd>{' '}
                      +{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink)]">
                        S
                      </kbd>
                    </div>
                    <div className="flex items-center">Save Board</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Sleek Mobile Bottom Tab Bar for Whiteboard */}
      <div className="md:hidden flex border-t border-[var(--sb-border)] bg-[var(--sb-panel)] text-xs h-14 shrink-0 z-40">
        <button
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
  );
}
