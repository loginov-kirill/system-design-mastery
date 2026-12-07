import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { Network, Play, Zap } from 'lucide-react';

const initialNodes = [
  { id: 'client', type: 'client', data: { status: 'INTERNET' }, position: { x: 50, y: 250 } },
  {
    id: 'server-1',
    type: 'server',
    data: { label: 'NODE-01', load: 0, maxLoad: 10, color: '#0ea5e9' },
    position: { x: 600, y: 250 },
  },
];

const initialEdges = [
  { id: 'e-c-s1', source: 'client', target: 'server-1', type: 'packetEdge', data: { packets: [] } },
];

const LoadBalancerLab = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [isEvolved, setIsEvolved] = useState(false);
  const [errorCount, setErrorCount] = useState(0);

  const packetsRef = useRef([]);
  const requestRef = useRef();
  const lbIndexRef = useRef(0);
  const packetIdCounter = useRef(0);
  const loadsRef = useRef({ 'server-1': 0, 'server-2': 0, 'server-3': 0 });
  const burstTimerRef = useRef(null);

  useEffect(() => {
    const drainInterval = setInterval(() => {
      let anyChanged = false;
      Object.keys(loadsRef.current).forEach((k) => {
        if (loadsRef.current[k] > 0) {
          loadsRef.current[k] = Math.max(0, loadsRef.current[k] - 0.5);
          anyChanged = true;
        }
      });
      if (anyChanged) {
        setNodes((nds) =>
          nds.map((node) =>
            node.type === 'server'
              ? { ...node, data: { ...node.data, load: loadsRef.current[node.id] || 0 } }
              : node
          )
        );
      }
    }, 200);
    return () => {
      clearInterval(drainInterval);
      if (burstTimerRef.current) clearInterval(burstTimerRef.current);
    };
  }, [setNodes]);

  const animate = useCallback(() => {
    let stateChanged = false;
    let newErrors = 0;

    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += 0.03;

      if (p.progress >= 1) {
        stateChanged = true;

        if (p.target === 'proxy') {
          const activeServers = ['server-1', 'server-2', 'server-3'];
          const targetServer = activeServers[lbIndexRef.current];
          lbIndexRef.current = (lbIndexRef.current + 1) % 3;

          activePackets.push({
            id: packetIdCounter.current++,
            source: 'proxy',
            target: targetServer,
            edgeId: `e-p-${targetServer}`,
            progress: 0,
            isError: false,
          });
        } else {
          const curLoad = loadsRef.current[p.target] || 0;
          if (curLoad >= 10) {
            newErrors++;
          } else {
            loadsRef.current[p.target] = Math.min(10, curLoad + 2);
            const updatedLoad = loadsRef.current[p.target];
            setNodes((nds) =>
              nds.map((n) =>
                n.id === p.target ? { ...n, data: { ...n.data, load: updatedLoad } } : n
              )
            );
          }
        }
      } else {
        activePackets.push(p);
      }
    }

    packetsRef.current = activePackets;

    if (newErrors > 0) {
      setErrorCount((prev) => prev + newErrors);
    }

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

  const evolveArchitecture = () => {
    setIsEvolved(true);
    loadsRef.current = { 'server-1': 0, 'server-2': 0, 'server-3': 0 };

    const newNodes = [
      { id: 'client', type: 'client', data: { status: 'INTERNET' }, position: { x: 40, y: 185 } },
      { id: 'proxy', type: 'proxy', data: { label: 'PROXY' }, position: { x: 250, y: 185 } },
      {
        id: 'server-1',
        type: 'server',
        data: { label: 'NODE-01', load: 0, maxLoad: 10, color: '#0ea5e9' },
        position: { x: 470, y: 40 },
      },
      {
        id: 'server-2',
        type: 'server',
        data: { label: 'NODE-02', load: 0, maxLoad: 10, color: '#0ea5e9' },
        position: { x: 470, y: 185 },
      },
      {
        id: 'server-3',
        type: 'server',
        data: { label: 'NODE-03', load: 0, maxLoad: 10, color: '#0ea5e9' },
        position: { x: 470, y: 330 },
      },
    ];

    const newEdges = [
      { id: 'e-c-p', source: 'client', target: 'proxy', type: 'packetEdge', data: { packets: [] } },
      {
        id: 'e-p-server-1',
        source: 'proxy',
        target: 'server-1',
        type: 'packetEdge',
        data: { packets: [] },
      },
      {
        id: 'e-p-server-2',
        source: 'proxy',
        target: 'server-2',
        type: 'packetEdge',
        data: { packets: [] },
      },
      {
        id: 'e-p-server-3',
        source: 'proxy',
        target: 'server-3',
        type: 'packetEdge',
        data: { packets: [] },
      },
    ];

    setNodes(newNodes);
    setEdges(newEdges);
    packetsRef.current = [];
  };

  const spawnPacket = () => {
    const edgeId = isEvolved ? 'e-c-p' : 'e-c-s1';
    const target = isEvolved ? 'proxy' : 'server-1';

    packetsRef.current.push({
      id: packetIdCounter.current++,
      source: 'client',
      target: target,
      edgeId: edgeId,
      progress: 0,
      isError: false,
    });
  };

  const simulateTraffic = (amount) => {
    if (burstTimerRef.current) clearInterval(burstTimerRef.current);
    let count = 0;
    burstTimerRef.current = setInterval(() => {
      spawnPacket();
      count++;
      if (count >= amount) {
        clearInterval(burstTimerRef.current);
        burstTimerRef.current = null;
      }
    }, 100);
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      {/* Interactive Canvas Area */}
      <div className="relative order-2 md:order-1 h-[40vh] shrink-0 md:flex-1 md:h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={SharedNodeTypes}
          edgeTypes={SharedEdgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={{ padding: 0.3 }}
          className="sb-canvas"
          nodesDraggable={true}
          zoomOnScroll={true}
          zoomOnPinch={true}
          panOnDrag={true}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>
      </div>

      {/* Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Network className="text-[var(--sb-accent-ink)]" size={24} /> Load Balancing
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: TRAFFIC DISTRIBUTION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          A <strong>Load Balancer</strong> sits in front of your web servers. It intercepts all
          incoming requests from the internet and distributes them across multiple backend nodes to
          prevent any single server from overheating.
        </p>

        {/* Packet Loss Counter */}
        <div className="flex items-center justify-between bg-[var(--sb-surface-subtle)] px-4 py-3 rounded-lg border border-slate-800 mb-6">
          <div className="text-xs text-slate-500 uppercase tracking-widest font-bold">
            Packet Loss
          </div>
          <div className="text-2xl font-mono text-red-500 font-semibold leading-none">
            {errorCount}
          </div>
        </div>

        <div className="space-y-4 mb-6 flex-1">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex flex-col gap-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              Traffic Controls
            </h4>
            <button
              onClick={() => simulateTraffic(1)}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-300 py-2.5 rounded text-xs font-bold transition-colors cursor-pointer flex justify-center items-center gap-1.5"
            >
              <Play fill="currentColor" size={12} /> <span>Send Data</span>
            </button>
            <button
              onClick={() => simulateTraffic(25)}
              className="w-full bg-red-600 hover:bg-red-500 text-white py-2.5 rounded text-xs font-semibold transition-colors cursor-pointer flex justify-center items-center gap-1.5"
            >
              <Zap fill="currentColor" size={12} /> <span>DDOS Spike</span>
            </button>
          </div>

          {!isEvolved && (
            <div className="text-xs text-slate-500 text-center italic my-2">
              The single server will quickly become a bottleneck.
            </div>
          )}

          {isEvolved && (
            <div className="p-4 rounded-xl border border-[var(--sb-border-strong)] bg-[var(--sb-surface)]">
              <h4 className="font-bold text-xs text-[var(--sb-accent-ink)] mb-2 uppercase tracking-wide">
                Load Balancer Deployed
              </h4>
              <p className="text-[11px] text-slate-300 mb-2">
                Traffic is now evenly distributed using Round Robin.
              </p>
              <ul className="text-[11px] text-slate-400 space-y-1 list-disc pl-4">
                <li>
                  <span className="text-emerald-400 font-bold">Pro:</span> Prevents single server
                  overheating.
                </li>
                <li>
                  <span className="text-emerald-400 font-bold">Pro:</span> Handles much higher
                  traffic volumes.
                </li>
              </ul>
            </div>
          )}
        </div>

        <div className="mt-auto pt-4 border-t border-slate-800 space-y-2">
          {!isEvolved ? (
            <button
              onClick={evolveArchitecture}
              className="w-full sb-btn-primary py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              Deploy Load Balancer
            </button>
          ) : (
            <button
              onClick={() => {
                if (burstTimerRef.current) clearInterval(burstTimerRef.current);
                loadsRef.current = { 'server-1': 0, 'server-2': 0, 'server-3': 0 };
                setIsEvolved(false);
                setErrorCount(0);
                packetsRef.current = [];
                setNodes(initialNodes);
                setEdges(initialEdges);
              }}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 text-xs font-bold py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              Reset Environment
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoadBalancerLab;
