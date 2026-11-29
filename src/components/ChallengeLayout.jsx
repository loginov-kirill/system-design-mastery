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
  // Generic
  loadBalancer: { label: 'Load Balancer', icon: <Network size={16} />, nodeType: 'loadBalancer' },
  cache: { label: 'Cache', icon: <Database size={16} />, nodeType: 'cache' },
  database: { label: 'Database', icon: <Database size={16} />, nodeType: 'database' },
  server: { label: 'Server', icon: <Server size={16} />, nodeType: 'server' },
  proxy: { label: 'Proxy', icon: <ArrowRightLeft size={16} />, nodeType: 'proxy' },
  service: { label: 'Service', icon: <Blocks size={16} />, nodeType: 'service' },

  // Vendors / Companies (AWS)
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

  // Vendors / Companies (Azure)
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

  // Vendors / Companies (GCP)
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

  // Generic Tech Brands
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
      setEdges((eds) => addEdge({ ...params, animated: true, style: { stroke: '#94a3b8' } }, eds));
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
    <div className="flex flex-col md:flex-row h-full w-full bg-[#050510] text-white overflow-hidden">
      {/* Toolbox Sidebar */}
      <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-800 bg-[#0a0a16] p-4 flex flex-col gap-4 z-10 overflow-y-auto">
        <div>
          <h2 className="text-xl font-bold text-cyan-400">Toolbox</h2>
          <p className="text-xs text-slate-400 mt-1">
            Drag & drop or click a component to add it to the canvas.
          </p>
        </div>

        <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0">
          {availableTools.map((toolType) => {
            const config = TOOL_CONFIG[toolType];
            if (!config) return null;

            return (
              <button
                type="button"
                key={toolType}
                onClick={() => handleAddToolClick(toolType)}
                className="p-3 border border-slate-700 bg-slate-800/50 rounded-lg cursor-grab active:cursor-grabbing hover:border-cyan-500/50 hover:bg-slate-800 transition-colors flex items-center justify-between gap-3 shrink-0 text-left"
                onDragStart={(event) => onDragStart(event, toolType)}
                draggable
                aria-label={`Add ${config.label}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-slate-900 border border-slate-600 flex items-center justify-center text-cyan-400">
                    {config.icon}
                  </div>
                  <span className="text-sm font-bold text-slate-200">{config.label}</span>
                </div>
                <Plus size={14} className="text-slate-500 shrink-0" />
              </button>
            );
          })}
        </div>

        {/* Instructions */}
        <div className="mt-auto hidden md:block bg-slate-900/50 p-4 border border-slate-800 rounded-lg">
          <h4 className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-2">
            <MousePointerClick size={14} className="text-cyan-500" />
            Controls
          </h4>
          <ul className="text-[11px] text-slate-400 space-y-2 list-disc pl-4">
            <li>Drag from handles to connect nodes.</li>
            <li>
              Select an edge/node and press <strong>Backspace</strong> or <strong>Delete</strong> to
              remove it.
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
          className="bg-[#050510]"
        >
          <Background color="#1e293b" gap={16} />
          <Controls />

          <Panel
            position="top-center"
            className="bg-slate-900/80 p-4 border border-slate-700 rounded-lg backdrop-blur-sm shadow-xl w-[90vw] sm:w-auto sm:min-w-[300px] max-w-[500px] text-center"
          >
            <h3 className="font-bold text-lg mb-1">{title}</h3>
            <p className="text-sm text-slate-400 mb-4">{description}</p>
            <button
              onClick={handleValidate}
              className="w-full bg-cyan-600 hover:bg-cyan-500 text-white py-2 rounded font-bold transition-colors shadow-[0_0_15px_rgba(6,182,212,0.3)]"
            >
              Test Architecture
            </button>
          </Panel>
        </ReactFlow>

        {/* Validation Modal */}
        <AnimatePresence>
          {validationResult && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50 pointer-events-none w-[90%] md:w-auto"
            >
              <div
                className={`px-6 py-4 rounded-lg shadow-2xl border flex items-center gap-4 ${validationResult.success ? 'bg-emerald-900/80 border-emerald-500 text-emerald-100' : 'bg-rose-900/80 border-rose-500 text-rose-100'}`}
              >
                <div className="flex-1">
                  <h4 className="font-bold mb-1">
                    {validationResult.success ? 'Success!' : 'Architecture Failed'}
                  </h4>
                  <p className="text-sm opacity-90 leading-relaxed">{validationResult.message}</p>
                </div>
                <button
                  onClick={() => setValidationResult(null)}
                  className="pointer-events-auto p-2 hover:bg-black/20 rounded-full transition-colors flex shrink-0 items-center justify-center w-8 h-8"
                >
                  &#x2715;
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
