import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState, Handle, Position } from 'reactflow';
import { LayoutTemplate, Play, RotateCcw } from 'lucide-react';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';

// --- Custom Node for Monolith ONLY ---
// Since Monolith is highly specific to this lab with its internal blocks
const MonolithNode = ({ data }) => {
  const isOverloaded = data.load > 80;
  return (
    <div
      style={{
        background: 'var(--sb-node-bg)',
        color: 'var(--sb-ink)',
        border: `1px solid ${isOverloaded ? '#ef4444' : 'var(--sb-border-strong)'}`,
        borderTop: `2.5px solid ${isOverloaded ? '#ef4444' : '#f59e0b'}`,
        borderRadius: '10px',
        padding: '14px',
        width: 180,
        fontSize: '12px',
        boxShadow: 'var(--sb-node-shadow)',
        fontFamily: 'var(--font-sans)',
        textAlign: 'center',
        animation: isOverloaded ? 'shake 0.35s cubic-bezier(.36,.07,.19,.97) infinite' : 'none',
        transition: 'border-color 0.2s, box-shadow 0.2s',
      }}
    >
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
      <div className="flex justify-center mb-2 text-amber-500">
        <LayoutTemplate size={22} />
      </div>
      <div className="font-semibold text-[var(--sb-ink)] mb-2.5 text-xs tracking-tight">
        Monolith App
      </div>

      <div className="flex flex-col gap-1 mb-2.5 font-mono">
        <div className="bg-[var(--sb-node-sub)] border border-[var(--sb-border)] p-1 text-[10px] rounded text-[var(--sb-ink-secondary)]">
          Auth Module
        </div>
        <div className="bg-[var(--sb-node-sub)] border border-[var(--sb-border)] p-1 text-[10px] rounded text-[var(--sb-ink-secondary)]">
          Billing Module
        </div>
        <div className="bg-[var(--sb-node-sub)] border border-[var(--sb-border)] p-1 text-[10px] rounded text-[var(--sb-ink-secondary)]">
          Order Module
        </div>
      </div>

      {/* Load Bar */}
      <div className="w-full h-[4px] bg-slate-800 rounded overflow-hidden mt-2">
        <div
          style={{
            height: '4px',
            width: `${data.load || 0}%`,
            background: isOverloaded ? '#ef4444' : '#eab308',
            transition: 'width 0.2s',
          }}
        />
      </div>

      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
    </div>
  );
};

const nodeTypes = {
  ...SharedNodeTypes,
  monolith: MonolithNode,
};

// Initial State (Monolith)
const monolithNodes = [
  { id: 'client', type: 'client', data: { status: 'Idle' }, position: { x: 50, y: 250 } },
  { id: 'monolith', type: 'monolith', data: { load: 0 }, position: { x: 300, y: 190 } },
  {
    id: 'db-main',
    type: 'db',
    data: { label: 'Giant DB', color: '#eab308' },
    position: { x: 580, y: 240 },
  },
];
const monolithEdges = [
  {
    id: 'e-c-m',
    source: 'client',
    target: 'monolith',
    type: 'packetEdge',
    data: { color: '#0ea5e9', packets: [] },
  },
  {
    id: 'e-m-d',
    source: 'monolith',
    target: 'db-main',
    type: 'packetEdge',
    data: { color: '#eab308', packets: [] },
  },
];

export default function MicroservicesLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(monolithNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(monolithEdges);

  const [isMicroservices, setIsMicroservices] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  const packetsRef = useRef([]);
  const requestRef = useRef();
  const packetIdCounter = useRef(0);

  // System tick to drain load
  useEffect(() => {
    const drainInterval = setInterval(() => {
      setNodes((nds) =>
        nds.map((node) => {
          if ((node.type === 'monolith' || node.type === 'service') && node.data.load > 0) {
            return { ...node, data: { ...node.data, load: Math.max(0, node.data.load - 2) } };
          }
          return node;
        })
      );
    }, 100);
    return () => clearInterval(drainInterval);
  }, [setNodes]);

  // Animation Loop
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.02;

      if (p.progress >= 1) {
        stateChanged = true;
        if (p.onComplete) p.onComplete();

        // Add load to target
        setNodes((nds) =>
          nds.map((n) => {
            if (n.id === p.target && (n.type === 'monolith' || n.type === 'service')) {
              return { ...n, data: { ...n.data, load: Math.min(100, (n.data.load || 0) + 15) } };
            }
            return n;
          })
        );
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
  }, [setNodes, setEdges]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [animate]);

  const migrateToMicroservices = () => {
    setIsMicroservices(true);
    packetsRef.current = [];

    const msNodes = [
      {
        id: 'client',
        type: 'client',
        data: { status: 'Idle', color: '#0ea5e9' },
        position: { x: 20, y: 250 },
      },
      {
        id: 'gateway',
        type: 'proxy',
        data: { label: 'API Gateway', color: '#a855f7' },
        position: { x: 200, y: 250 },
      },

      {
        id: 'auth-svc',
        type: 'service',
        data: { label: 'Auth Service', color: '#f43f5e', load: 0 },
        position: { x: 400, y: 80 },
      },
      {
        id: 'order-svc',
        type: 'service',
        data: { label: 'Order Service', color: '#3b82f6', load: 0 },
        position: { x: 400, y: 250 },
      },
      {
        id: 'bill-svc',
        type: 'service',
        data: { label: 'Billing Service', color: '#10b981', load: 0 },
        position: { x: 400, y: 420 },
      },

      {
        id: 'db-auth',
        type: 'db',
        data: { label: 'Auth DB', color: '#f43f5e' },
        position: { x: 600, y: 85 },
      },
      {
        id: 'db-order',
        type: 'db',
        data: { label: 'Order DB', color: '#3b82f6' },
        position: { x: 600, y: 255 },
      },
      {
        id: 'db-bill',
        type: 'db',
        data: { label: 'Billing DB', color: '#10b981' },
        position: { x: 600, y: 425 },
      },
    ];

    const msEdges = [
      {
        id: 'e-c-gw',
        source: 'client',
        target: 'gateway',
        type: 'packetEdge',
        data: { color: '#a855f7', packets: [] },
      },

      {
        id: 'e-gw-auth',
        source: 'gateway',
        target: 'auth-svc',
        type: 'packetEdge',
        data: { color: '#f43f5e', packets: [] },
      },
      {
        id: 'e-gw-order',
        source: 'gateway',
        target: 'order-svc',
        type: 'packetEdge',
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-gw-bill',
        source: 'gateway',
        target: 'bill-svc',
        type: 'packetEdge',
        data: { color: '#10b981', packets: [] },
      },

      {
        id: 'e-auth-db',
        source: 'auth-svc',
        target: 'db-auth',
        type: 'packetEdge',
        data: { color: '#f43f5e', packets: [] },
      },
      {
        id: 'e-order-db',
        source: 'order-svc',
        target: 'db-order',
        type: 'packetEdge',
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-bill-db',
        source: 'bill-svc',
        target: 'db-bill',
        type: 'packetEdge',
        data: { color: '#10b981', packets: [] },
      },
    ];

    setNodes(msNodes);
    setEdges(msEdges);
  };

  const resetToMonolith = () => {
    setIsMicroservices(false);
    packetsRef.current = [];
    setNodes(monolithNodes);
    setEdges(monolithEdges);
  };

  const firePacket = (type, targetNode, targetDb, color, edge1, edge2, edge3) => {
    // client -> monolith / gateway
    packetsRef.current.push({
      id: packetIdCounter.current++,
      edgeId: edge1,
      progress: 0,
      color,
      target: isMicroservices ? 'gateway' : 'monolith',
      onComplete: () => {
        // gateway -> service (or monolith -> db)
        packetsRef.current.push({
          id: packetIdCounter.current++,
          edgeId: edge2,
          progress: 0,
          color,
          target: targetNode,
          onComplete: () => {
            if (edge3) {
              // service -> db
              packetsRef.current.push({
                id: packetIdCounter.current++,
                edgeId: edge3,
                progress: 0,
                color,
                target: targetDb,
              });
            }
          },
        });
      },
    });
  };

  const simulateTraffic = (type) => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === 'client' ? { ...n, data: { ...n.data, status: `Sending ${type} req...` } } : n
      )
    );

    if (!isMicroservices) {
      let color = type === 'Auth' ? '#f43f5e' : type === 'Order' ? '#3b82f6' : '#10b981';
      firePacket(type, 'monolith', 'db-main', color, 'e-c-m', 'e-m-d', null);
    } else {
      let svc = type === 'Auth' ? 'auth-svc' : type === 'Order' ? 'order-svc' : 'bill-svc';
      let db = type === 'Auth' ? 'db-auth' : type === 'Order' ? 'db-order' : 'db-bill';
      let color = type === 'Auth' ? '#f43f5e' : type === 'Order' ? '#3b82f6' : '#10b981';
      let edge2 = `e-gw-${svc.replace('-svc', '')}`;
      let edge3 = `e-${svc.replace('-svc', '')}-db`;

      firePacket(type, svc, db, color, 'e-c-gw', edge2, edge3);
    }

    setTimeout(() => {
      setNodes((nds) =>
        nds.map((n) => (n.id === 'client' ? { ...n, data: { ...n.data, status: 'Idle' } } : n))
      );
    }, 500);
  };

  const simulateBurst = () => {
    let count = 0;
    const interval = setInterval(() => {
      const types = ['Auth', 'Order', 'Billing'];
      const randType = types[Math.floor(Math.random() * types.length)];
      simulateTraffic(randType);
      count++;
      if (count > 20) clearInterval(interval);
    }, 150);
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      {/* Interactive Canvas Area */}
      <div className="relative order-2 md:order-1 h-[40vh] shrink-0 md:flex-1 md:h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={SharedEdgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          className="sb-canvas"
          nodesDraggable={false}
          panOnDrag={true}
          zoomOnScroll={true}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>
      </div>

      {/* Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <LayoutTemplate className="text-pink-400" size={24} /> Microservices
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: ARCHITECTURE EVOLUTION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Explore the evolution of backend architecture. A <strong>Monolith</strong> bundles all
          logic into one deployable unit. <strong>Microservices</strong> split logic into small,
          independent services.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex flex-col gap-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              Traffic Simulator
            </h4>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => simulateTraffic('Auth')}
                className="border border-rose-500/30 hover:bg-rose-500/20 text-rose-400 py-2 rounded text-[11px] font-bold transition-colors cursor-pointer"
              >
                Auth Req
              </button>
              <button
                onClick={() => simulateTraffic('Order')}
                className="border border-blue-500/30 hover:bg-blue-500/20 text-blue-400 py-2 rounded text-[11px] font-bold transition-colors cursor-pointer"
              >
                Order Req
              </button>
              <button
                onClick={() => simulateTraffic('Billing')}
                className="border border-emerald-500/30 hover:bg-emerald-500/20 text-emerald-400 py-2 rounded text-[11px] font-bold transition-colors cursor-pointer"
              >
                Bill Req
              </button>
            </div>
          </div>

          {!isMicroservices ? (
            <div className="p-4 rounded-xl border border-slate-700 bg-slate-800/30">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
                The Monolith Problem
              </h4>
              <ul className="text-[11px] text-slate-400 space-y-2 list-disc pl-4 leading-relaxed">
                <li>All requests hit the same server and same database.</li>
                <li>
                  If one feature (like Orders) gets a massive traffic spike, it consumes resources,
                  potentially starving Auth and Products.
                </li>
                <li>A crash in one module can take down the entire system.</li>
              </ul>
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-[var(--sb-border-strong)] bg-[var(--sb-surface)]">
              <h4 className="font-bold text-xs text-[var(--sb-accent-ink)] mb-2 uppercase tracking-wide">
                The Microservice Advantage
              </h4>
              <ul className="text-[11px] text-slate-300 space-y-2 list-disc pl-4 leading-relaxed">
                <li>
                  <strong>Isolation:</strong> Each service handles its own logic and database.
                </li>
                <li>
                  <strong>Independent Scaling:</strong> If Orders gets busy, you only scale the
                  Orders service.
                </li>
                <li>
                  <strong>Fault Tolerance:</strong> If Auth crashes, people might not log in, but
                  browsing Products still works.
                </li>
              </ul>
            </div>
          )}
        </div>

        <div className="mt-auto pt-4 border-t border-slate-800 space-y-2">
          <button
            onClick={migrateToMicroservices}
            disabled={isMicroservices}
            className="w-full border border-[var(--sb-border-strong)] hover:bg-[var(--sb-accent-soft)] text-[var(--sb-accent-ink)] py-2.5 rounded-lg text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isMicroservices ? 'Architecture Evolved' : 'Split into Microservices'}
          </button>

          <button
            onClick={resetToMonolith}
            disabled={!isMicroservices}
            className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 text-xs font-bold py-2.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex justify-center items-center gap-1.5"
          >
            <RotateCcw size={12} /> Revert to Monolith
          </button>
        </div>
      </div>
    </div>
  );
}
