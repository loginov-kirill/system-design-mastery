import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import ReactFlow, {
  Background,
  Controls,
  Panel,
  useNodesState,
  useEdgesState,
  addEdge,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes } from './flow/SharedNodes';
import { SharedEdgeTypes } from './flow/SharedEdges';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Network,
  Database,
  Server,
  ArrowRightLeft,
  Blocks,
  MousePointerClick,
  Plus,
} from 'lucide-react';
import { SiGooglecloud, SiMongodb, SiRedis, SiPostgresql } from 'react-icons/si';
import { useAppContext } from '../context/AppContext';
import { trackLabEvent } from '../lib/analytics';

const TOOL_CONFIG = {
  loadBalancer: { label: 'Load Balancer', icon: <Network size={16} />, nodeType: 'loadBalancer' },
  cache: { label: 'Cache', icon: <Database size={16} />, nodeType: 'cache' },
  database: { label: 'Database', icon: <Database size={16} />, nodeType: 'database' },
  server: { label: 'Server', icon: <Server size={16} />, nodeType: 'server' },
  proxy: { label: 'Proxy', icon: <ArrowRightLeft size={16} />, nodeType: 'proxy' },
  service: { label: 'Service', icon: <Blocks size={16} />, nodeType: 'service' },

  aws_ec2: {
    label: 'EC2',
    icon: <Server size={16} color="#FF9900" />,
    nodeType: 'companyNode',
    nodeData: {
      companyName: 'AWS',
      serviceType: 'EC2 Instance',
      iconName: 'Server',
      color: '#FF9900',
    },
  },
  aws_rds: {
    label: 'RDS',
    icon: <Database size={16} color="#336699" />,
    nodeType: 'companyNode',
    nodeData: {
      companyName: 'AWS',
      serviceType: 'RDS Database',
      iconName: 'Database',
      color: '#336699',
    },
  },
  aws_s3: {
    label: 'S3',
    icon: <Database size={16} color="#569A31" />,
    nodeType: 'companyNode',
    nodeData: {
      companyName: 'AWS',
      serviceType: 'S3 Bucket',
      iconName: 'Database',
      color: '#569A31',
    },
  },
  aws_elb: {
    label: 'ELB',
    icon: <Network size={16} color="#8C4FFF" />,
    nodeType: 'companyNode',
    nodeData: {
      companyName: 'AWS',
      serviceType: 'Load Balancer',
      iconName: 'Network',
      color: '#8C4FFF',
    },
  },
  aws_elasticache: {
    label: 'ElastiCache',
    icon: <Database size={16} color="#C925D1" />,
    nodeType: 'companyNode',
    nodeData: {
      companyName: 'AWS',
      serviceType: 'ElastiCache',
      iconName: 'Database',
      color: '#C925D1',
    },
  },

  azure_vm: {
    label: 'Virtual Machine',
    icon: <Server size={16} color="#0089D6" />,
    nodeType: 'companyNode',
    nodeData: {
      companyName: 'Azure',
      serviceType: 'Virtual Machine',
      iconName: 'Server',
      color: '#0089D6',
    },
  },
  azure_sql: {
    label: 'Azure SQL',
    icon: <Database size={16} color="#0089D6" />,
    nodeType: 'companyNode',
    nodeData: {
      companyName: 'Azure',
      serviceType: 'SQL Database',
      iconName: 'Database',
      color: '#0089D6',
    },
  },

  gcp_compute: {
    label: 'Compute Engine',
    icon: <SiGooglecloud size={16} color="#4285F4" />,
    nodeType: 'companyNode',
    nodeData: {
      companyName: 'GCP',
      serviceType: 'Compute Engine',
      iconName: 'SiGooglecloud',
      color: '#4285F4',
    },
  },
  gcp_sql: {
    label: 'Cloud SQL',
    icon: <SiGooglecloud size={16} color="#4285F4" />,
    nodeType: 'companyNode',
    nodeData: {
      companyName: 'GCP',
      serviceType: 'Cloud SQL',
      iconName: 'SiGooglecloudspanner',
      color: '#4285F4',
    },
  },

  mongodb: {
    label: 'MongoDB',
    icon: <SiMongodb size={16} color="#47A248" />,
    nodeType: 'companyNode',
    nodeData: {
      companyName: 'MongoDB',
      serviceType: 'NoSQL Database',
      iconName: 'SiMongodb',
      color: '#47A248',
    },
  },
  redis: {
    label: 'Redis',
    icon: <SiRedis size={16} color="#DC382D" />,
    nodeType: 'companyNode',
    nodeData: { companyName: 'Redis', serviceType: 'Cache', iconName: 'SiRedis', color: '#DC382D' },
  },
  postgresql: {
    label: 'PostgreSQL',
    icon: <SiPostgresql size={16} color="#4169E1" />,
    nodeType: 'companyNode',
    nodeData: {
      companyName: 'PostgreSQL',
      serviceType: 'Relational DB',
      iconName: 'SiPostgresql',
      color: '#4169E1',
    },
  },
};

export default function ChallengeLayout({
  title,
  description,
  initialNodes,
  initialEdges,
  availableTools = [],
  onValidate,
}) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [validationResult, setValidationResult] = useState(null);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const reactFlowWrapper = useRef(null);
  const isFirstRender = useRef(true);
  const location = useLocation();
  const { markLabCompleted } = useAppContext();

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setNodes(initialNodes);
    setEdges(initialEdges);
    setValidationResult(null);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const onConnect = useCallback(
    (params) => {
      setEdges((eds) =>
        addEdge({ ...params, animated: true, style: { stroke: 'var(--sb-edge-idle)' } }, eds)
      );
    },
    [setEdges]
  );

  const onEdgeDoubleClick = useCallback(
    (event, edge) => {
      event.stopPropagation();
      setEdges((eds) => eds.filter((e) => e.id !== edge.id));
    },
    [setEdges]
  );

  const onEdgesDelete = useCallback(
    (edgesToDelete) => {
      setEdges((eds) =>
        eds.filter((e) => !edgesToDelete.some((deletedEdge) => deletedEdge.id === e.id))
      );
    },
    [setEdges]
  );

  const onNodesDelete = useCallback(
    (nodesToDelete) => {
      const deletedIds = new Set(nodesToDelete.map((n) => n.id));
      setNodes((nds) => nds.filter((n) => !deletedIds.has(n.id)));
      setEdges((eds) => eds.filter((e) => !deletedIds.has(e.source) && !deletedIds.has(e.target)));
    },
    [setNodes, setEdges]
  );

  const onNodeDoubleClick = useCallback(
    (event, node) => {
      if (node.id.startsWith('dndnode_')) {
        setNodes((nds) => nds.filter((n) => n.id !== node.id));
        setEdges((eds) => eds.filter((e) => e.source !== node.id && e.target !== node.id));
      }
    },
    [setNodes, setEdges]
  );

  const onDragStart = (event, nodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const createToolNode = useCallback((type, position) => {
    const toolConfig = TOOL_CONFIG[type];
    const actualType = toolConfig?.nodeType || type;
    const extraData = toolConfig?.nodeData || {};

    return {
      id: `dndnode_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      type: actualType,
      position,
      data: {
        label: toolConfig?.label || `${type} node`,
        isInteractive: true,
        ...extraData,
      },
    };
  }, []);

  const handleAddToolClick = useCallback(
    (type) => {
      setNodes((nds) => {
        const existingAdded = nds.filter((n) => n.id.startsWith('dndnode_')).length;
        const position = {
          x: 260 + (existingAdded % 2) * 30,
          y: 110 + (existingAdded % 4) * 105,
        };
        const newNode = createToolNode(type, position);
        return nds.concat(newNode);
      });
    },
    [createToolNode, setNodes]
  );

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow');
      if (typeof type === 'undefined' || !type) {
        return;
      }

      let position;
      if (reactFlowInstance?.screenToFlowPosition) {
        position = reactFlowInstance.screenToFlowPosition({
          x: event.clientX,
          y: event.clientY,
        });
      } else {
        const reactFlowBounds = reactFlowWrapper.current?.getBoundingClientRect() || {
          left: 0,
          top: 0,
        };
        position = {
          x: event.clientX - reactFlowBounds.left - 50,
          y: event.clientY - reactFlowBounds.top - 50,
        };
      }

      const newNode = createToolNode(type, position);
      setNodes((nds) => nds.concat(newNode));
    },
    [createToolNode, reactFlowInstance, setNodes]
  );

  const handleValidate = () => {
    const result = onValidate(nodes, edges);
    setValidationResult(result);
    trackLabEvent(location.pathname, result.success ? 'challenge_passed' : 'challenge_failed');
    if (result.success) {
      markLabCompleted(location.pathname);
      if (result.edgesStyle) {
        setEdges((eds) => eds.map((e) => ({ ...e, style: { ...e.style, ...result.edgesStyle } })));
      }
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-full w-full sb-canvas overflow-hidden">
      {/* Toolbox Sidebar */}
      <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-[var(--sb-border)] bg-[var(--sb-panel)] p-4 flex flex-col gap-4 z-10 overflow-y-auto">
        <div>
          <h2 className="text-base font-semibold text-[var(--sb-ink)] tracking-tight">Toolbox</h2>
          <p className="text-xs text-[var(--sb-ink-secondary)] mt-1 leading-relaxed">
            Drag &amp; drop or click a component to place it on the canvas.
          </p>
        </div>

        <div className="flex md:flex-col gap-2.5 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0">
          {availableTools.map((toolType) => {
            const config = TOOL_CONFIG[toolType];
            if (!config) return null;

            return (
              <button
                type="button"
                key={toolType}
                onClick={() => handleAddToolClick(toolType)}
                className="p-2.5 border border-[var(--sb-border)] bg-[var(--sb-surface)] rounded-lg cursor-grab active:cursor-grabbing hover:border-[var(--sb-border-strong)] hover:bg-[var(--sb-surface-elevated)] transition-colors flex items-center justify-between gap-3 shrink-0 text-left"
                onDragStart={(event) => onDragStart(event, toolType)}
                draggable
                aria-label={`Add ${config.label}`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-md bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] flex items-center justify-center text-[var(--sb-ink-secondary)]">
                    {config.icon}
                  </div>
                  <span className="text-xs font-semibold text-[var(--sb-ink)]">{config.label}</span>
                </div>
                <Plus size={14} className="text-[var(--sb-ink-muted)] shrink-0" />
              </button>
            );
          })}
        </div>

        {/* Instructions */}
        <div className="mt-auto hidden md:block bg-[var(--sb-surface-subtle)] p-3.5 border border-[var(--sb-border)] rounded-lg">
          <h4 className="text-xs font-semibold text-[var(--sb-ink)] mb-2 flex items-center gap-1.5">
            <MousePointerClick size={13} className="text-[var(--sb-ink-muted)]" />
            <span>Controls</span>
          </h4>
          <ul className="text-[11px] text-[var(--sb-ink-secondary)] space-y-1.5 list-disc pl-4">
            <li>Drag from handles to connect nodes.</li>
            <li>
              Select an edge or node and press <strong>Backspace</strong> or <strong>Delete</strong>{' '}
              to remove it.
            </li>
            <li>
              Alternatively, <strong>double-click</strong> an edge or node to delete it.
            </li>
          </ul>
        </div>
      </div>

      {/* Main Flow Area */}
      <div className="flex-1 relative min-h-[400px]" ref={reactFlowWrapper}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onEdgesDelete={onEdgesDelete}
          onNodesDelete={onNodesDelete}
          onEdgeDoubleClick={onEdgeDoubleClick}
          onNodeDoubleClick={onNodeDoubleClick}
          onInit={setReactFlowInstance}
          onDrop={onDrop}
          onDragOver={onDragOver}
          nodeTypes={SharedNodeTypes}
          edgeTypes={SharedEdgeTypes}
          fitView
          className="sb-canvas"
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
          <Controls />

          <Panel
            position="top-center"
            className="sb-hud-overlay p-4 rounded-xl w-[90vw] sm:w-auto sm:min-w-[300px] max-w-[480px] text-center"
          >
            <h3 className="font-semibold text-base text-[var(--sb-ink)] tracking-tight mb-1">
              {title}
            </h3>
            <p className="text-xs text-[var(--sb-ink-secondary)] mb-3.5 leading-relaxed">
              {description}
            </p>
            <button
              type="button"
              onClick={handleValidate}
              className="w-full sb-btn-primary py-2 px-4 rounded-lg text-xs cursor-pointer"
            >
              <span>Test Architecture</span>
            </button>
          </Panel>
        </ReactFlow>

        {/* Validation Modal */}
        <AnimatePresence>
          {validationResult && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50 pointer-events-none w-[90%] md:w-auto"
            >
              <div
                style={{ boxShadow: 'var(--sb-dialog-shadow)' }}
                className={`px-5 py-3.5 rounded-xl border bg-[var(--sb-surface)] text-[var(--sb-ink)] flex items-center gap-4 ${
                  validationResult.success
                    ? 'border-emerald-500/50 border-l-4 border-l-emerald-500'
                    : 'border-red-500/50 border-l-4 border-l-red-500'
                }`}
              >
                <div className="flex-1">
                  <h4
                    className={`font-semibold text-sm mb-0.5 ${
                      validationResult.success ? 'text-emerald-500' : 'text-red-500'
                    }`}
                  >
                    {validationResult.success ? 'Success!' : 'Architecture Failed'}
                  </h4>
                  <p className="text-xs text-[var(--sb-ink-secondary)] leading-relaxed">
                    {validationResult.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setValidationResult(null)}
                  className="pointer-events-auto p-1.5 hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)] rounded-md transition-colors flex shrink-0 items-center justify-center w-7 h-7 cursor-pointer"
                >
                  <span>&#x2715;</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
