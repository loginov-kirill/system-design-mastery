import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { Database, Play, Server, Layers } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client App', color: '#0ea5e9' },
    position: { x: 50, y: 250 },
  },
  {
    id: 'api',
    type: 'server',
    data: { label: 'API Server', subLabel: 'Node.js', color: '#3b82f6' },
    position: { x: 350, y: 250 },
  },
  {
    id: 'sql',
    type: 'db',
    data: {
      label: 'SQL DB (PostgreSQL)',
      subLabel: 'Relational | 4 Cores, 8GB RAM',
      color: '#eab308',
    },
    position: { x: 700, y: 120 },
  },
  {
    id: 'nosql',
    type: 'db',
    data: {
      label: 'NoSQL DB (MongoDB)',
      subLabel: 'Document | Shard 1',
      color: '#a855f7',
    },
    position: { x: 700, y: 380 },
  },
];

const initialEdges = [
  {
    id: 'client-api',
    source: 'client',
    target: 'api',
    type: 'packetEdge',
    data: { color: '#0ea5e9', packets: [] },
  },
  {
    id: 'api-sql',
    source: 'api',
    target: 'sql',
    type: 'packetEdge',
    data: { color: '#eab308', packets: [] },
  },
  {
    id: 'api-nosql',
    source: 'api',
    target: 'nosql',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
];

export default function SqlVsNoSqlLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [activeStep, setActiveStep] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [sqlScaled, setSqlScaled] = useState(false);
  const [nosqlScaled, setNosqlScaled] = useState(false);

  const packetsRef = useRef([]);
  const requestRef = useRef();

  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.012;

      if (p.progress >= 1) {
        stateChanged = true;
        if (p.onComplete) p.onComplete();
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
    requestRef.current = requestAnimationFrame(animate);
  }, [setEdges]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [animate]);

  const addPacket = (
    edgeId,
    reverse = false,
    onComplete = null,
    color = null,
    speed = 0.015,
    size = 5
  ) => {
    packetsRef.current.push({
      id: Math.random().toString(36).substring(7),
      edgeId,
      progress: 0,
      reverse,
      onComplete,
      color,
      speed,
      size,
    });
  };

  const simulateSqlJoin = () => {
    if (isRunning) return;
    setIsRunning(true);
    setActiveStep(1);

    // 1. Client -> API
    addPacket(
      'client-api',
      false,
      () => {
        // 2. API -> SQL (Multiple queries/joins simulated by multiple packets)
        let completed = 0;
        for (let i = 0; i < 3; i++) {
          setTimeout(() => {
            addPacket(
              'api-sql',
              false,
              () => {
                // 3. SQL -> API (Results returning)
                addPacket(
                  'api-sql',
                  true,
                  () => {
                    completed++;
                    if (completed === 3) {
                      // 4. API -> Client (Final formatted response)
                      addPacket(
                        'client-api',
                        true,
                        () => {
                          setIsRunning(false);
                        },
                        '#eab308'
                      );
                    }
                  },
                  '#eab308'
                );
              },
              '#eab308'
            );
          }, i * 300);
        }
      },
      '#eab308'
    );
  };

  const simulateNoSqlFetch = () => {
    if (isRunning) return;
    setIsRunning(true);
    setActiveStep(2);

    // 1. Client -> API
    addPacket(
      'client-api',
      false,
      () => {
        // 2. API -> NoSQL (Single Document read)
        addPacket(
          'api-nosql',
          false,
          () => {
            // 3. NoSQL -> API (Return big JSON)
            addPacket(
              'api-nosql',
              true,
              () => {
                // 4. API -> Client (Return to user)
                addPacket(
                  'client-api',
                  true,
                  () => {
                    setIsRunning(false);
                  },
                  '#a855f7'
                );
              },
              '#a855f7',
              0.015,
              8
            ); // larger packet for whole document
          },
          '#a855f7'
        );
      },
      '#a855f7'
    );
  };

  const scaleSqlVertical = () => {
    if (isRunning || sqlScaled) return;
    setSqlScaled(true);
    setActiveStep(3);

    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === 'sql') {
          return {
            ...n,
            data: {
              ...n.data,
              subLabel: 'Relational | 32 Cores, 128GB RAM',
              color: '#facc15', // brighter yellow
              scale: 1.2,
            },
          };
        }
        return n;
      })
    );
  };

  const scaleNoSqlHorizontal = () => {
    if (isRunning || nosqlScaled) return;
    setNosqlScaled(true);
    setActiveStep(4);

    const newNodes = [
      ...nodes,
      {
        id: 'nosql-2',
        type: 'db',
        data: { label: 'NoSQL DB', subLabel: 'Document | Shard 2', color: '#c084fc' },
        position: { x: 850, y: 380 },
      },
      {
        id: 'nosql-3',
        type: 'db',
        data: { label: 'NoSQL DB', subLabel: 'Document | Shard 3', color: '#c084fc' },
        position: { x: 1000, y: 380 },
      },
    ];

    const newEdges = [
      ...edges,
      {
        id: 'api-nosql-2',
        source: 'api',
        target: 'nosql-2',
        type: 'packetEdge',
        data: { color: '#c084fc', packets: [] },
      },
      {
        id: 'api-nosql-3',
        source: 'api',
        target: 'nosql-3',
        type: 'packetEdge',
        data: { color: '#c084fc', packets: [] },
      },
    ];

    setNodes(newNodes);
    setEdges(newEdges);
  };

  const resetEnvironment = () => {
    setIsRunning(false);
    setActiveStep(0);
    setSqlScaled(false);
    setNosqlScaled(false);
    setNodes(initialNodes);
    setEdges(initialEdges);
    packetsRef.current = [];
    setEdges((eds) => eds.map((e) => ({ ...e, data: { ...e.data, packets: [] } })));
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      <div className="relative order-2 md:order-1 h-[40vh] shrink-0 md:flex-1 md:h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={SharedNodeTypes}
          edgeTypes={SharedEdgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          className="sb-canvas"
          nodesDraggable={true}
          panOnDrag={true}
          zoomOnScroll={true}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>
      </div>

      {/* Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Database className="text-yellow-400" size={24} /> SQL vs NoSQL
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: DATABASE ARCHITECTURES
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Explore the structural and scaling differences between Relational (SQL) and Document
          (NoSQL) databases.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          <div
            className={`p-4 rounded-xl border ${activeStep === 1 ? 'border-yellow-500 bg-yellow-500/10' : 'border-slate-800 bg-slate-900/50'} transition-colors`}
          >
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-yellow-500" /> Relational Query (SQL)
            </h4>
            <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
              Data is stored in normalized tables. Retrieving complex data often requires JOIN
              operations across multiple tables (e.g., Users + Orders + Products).
            </p>
            <button
              onClick={simulateSqlJoin}
              disabled={isRunning}
              className="w-full border border-yellow-500/30 hover:bg-yellow-500/20 text-yellow-400 py-2.5 rounded text-xs font-bold transition-colors cursor-pointer flex justify-center items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play fill="currentColor" size={12} /> Simulate JOIN Query
            </button>
          </div>

          <div
            className={`p-4 rounded-xl border ${activeStep === 2 ? 'border-purple-500 bg-purple-500/10' : 'border-slate-800 bg-slate-900/50'} transition-colors`}
          >
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-purple-500" /> Document Fetch (NoSQL)
            </h4>
            <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
              Data is denormalized and stored in JSON-like documents. A single read can fetch an
              entire user profile along with embedded orders.
            </p>
            <button
              onClick={simulateNoSqlFetch}
              disabled={isRunning}
              className="w-full border border-purple-500/30 hover:bg-purple-500/20 text-purple-400 py-2.5 rounded text-xs font-bold transition-colors cursor-pointer flex justify-center items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play fill="currentColor" size={12} /> Simulate Document Read
            </button>
          </div>

          <div
            className={`p-4 rounded-xl border ${activeStep === 3 ? 'border-yellow-500 bg-yellow-500/10' : 'border-slate-800 bg-slate-900/50'} transition-colors`}
          >
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide flex items-center gap-2">
              <Server className="w-3.5 h-3.5 text-yellow-500" /> Scale SQL: Vertical Scaling
            </h4>
            <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
              Relational DBs typically scale <strong>vertically</strong> (scaling up) by adding more
              CPU, RAM, or SSDs to a single server to handle heavier JOINs and ACIDs.
            </p>
            <button
              onClick={scaleSqlVertical}
              disabled={isRunning || sqlScaled}
              className="w-full border border-yellow-500/30 hover:bg-yellow-500/20 text-yellow-400 py-2.5 rounded text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sqlScaled ? 'Scaled Up!' : 'Add Resources to SQL Server'}
            </button>
          </div>

          <div
            className={`p-4 rounded-xl border ${activeStep === 4 ? 'border-purple-500 bg-purple-500/10' : 'border-slate-800 bg-slate-900/50'} transition-colors`}
          >
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide flex items-center gap-2">
              <Layers className="w-3.5 h-3.5 text-purple-500" /> Scale NoSQL: Horizontal Scaling
            </h4>
            <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
              NoSQL DBs easily scale <strong>horizontally</strong> (scaling out) by adding more
              commodity servers (sharding) to distribute the data workload.
            </p>
            <button
              onClick={scaleNoSqlHorizontal}
              disabled={isRunning || nosqlScaled}
              className="w-full border border-purple-500/30 hover:bg-purple-500/20 text-purple-400 py-2.5 rounded text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {nosqlScaled ? 'Sharded!' : 'Add NoSQL Shards'}
            </button>
          </div>
        </div>

        <div className="mt-auto pt-4 border-t border-slate-800 space-y-2">
          <button
            onClick={resetEnvironment}
            className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 text-xs font-bold py-2.5 rounded-lg transition-colors cursor-pointer"
          >
            Reset Environment
          </button>
        </div>
      </div>
    </div>
  );
}
