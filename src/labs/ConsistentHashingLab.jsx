import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import LabControlPanel from '../components/LabControlPanel';
import { Hash } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client', color: '#0ea5e9' },
    position: { x: 50, y: 250 },
  },
  {
    id: 'router',
    type: 'proxy',
    data: { label: 'Hash Ring', subLabel: 'Router', color: '#10b981', size: 100 },
    position: { x: 250, y: 235 },
  },

  {
    id: 's1',
    type: 'server',
    data: { label: 'Cache A', subLabel: 'Ring: 90°', color: '#3b82f6', isCrashed: false },
    position: { x: 550, y: 50 },
  },
  {
    id: 's2',
    type: 'server',
    data: { label: 'Cache B', subLabel: 'Ring: 180°', color: '#a855f7', isCrashed: false },
    position: { x: 550, y: 180 },
  },
  {
    id: 's3',
    type: 'server',
    data: { label: 'Cache C', subLabel: 'Ring: 270°', color: '#eab308', isCrashed: false },
    position: { x: 550, y: 310 },
  },
  {
    id: 's4',
    type: 'server',
    data: { label: 'Cache D', subLabel: 'Ring: 360°', color: '#f97316', isCrashed: false },
    position: { x: 550, y: 440 },
  },
];

const initialEdges = [
  // 1 edge per connection (bidirectional flow handled by `reverse` prop on packets)
  {
    id: 'e-client-router',
    source: 'client',
    target: 'router',
    type: 'packetEdge',
    data: { color: '#0ea5e9', packets: [] },
  },
  {
    id: 'e-router-s1',
    source: 'router',
    target: 's1',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-router-s2',
    source: 'router',
    target: 's2',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-router-s3',
    source: 'router',
    target: 's3',
    type: 'packetEdge',
    data: { color: '#eab308', packets: [] },
  },
  {
    id: 'e-router-s4',
    source: 'router',
    target: 's4',
    type: 'packetEdge',
    data: { color: '#f97316', packets: [] },
  },
];

export default function ConsistentHashingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [nodesStatus, setNodesStatus] = useState({ s1: true, s2: true, s3: true, s4: true });
  const [isSending, setIsSending] = useState(false);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();

  // Animation Loop
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += 0.015; // Animation speed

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

  const pushPacket = (edgeId, color, reverse = false, onComplete = null, label = '') => {
    packetsRef.current.push({
      id: packetIdCounter.current++,
      edgeId,
      progress: 0,
      color,
      reverse,
      onComplete,
      label,
    });
  };

  const getTargetNode = (hashValue) => {
    const ring = [
      { id: 's1', pos: 90 },
      { id: 's2', pos: 180 },
      { id: 's3', pos: 270 },
      { id: 's4', pos: 360 },
    ];

    // Filter out crashed nodes
    const active = ring.filter((n) => nodesStatus[n.id]);
    if (active.length === 0) return null; // All servers down

    // Find first server with position >= hashValue
    for (let node of active) {
      if (node.pos >= hashValue) {
        return node.id;
      }
    }
    // Wrap around to first active server
    return active[0].id;
  };

  const sendRequest = (keyName, hashValue, color) => {
    if (isSending) return;
    setIsSending(true);

    const targetId = getTargetNode(hashValue);
    if (!targetId) {
      setIsSending(false);
      return; // All servers down
    }

    // 1. Client -> Router
    pushPacket(
      'e-client-router',
      color,
      false,
      () => {
        // 2. Router -> Target Cache
        pushPacket(
          `e-router-${targetId}`,
          color,
          false,
          () => {
            // 3. Target Cache -> Router (REVERSE)
            pushPacket(
              `e-router-${targetId}`,
              color,
              true,
              () => {
                // 4. Router -> Client (REVERSE)
                pushPacket(
                  'e-client-router',
                  color,
                  true,
                  () => {
                    setIsSending(false);
                  },
                  keyName
                );
              },
              keyName
            );
          },
          keyName
        );
      },
      keyName
    );
  };

  const toggleServer = (serverId) => {
    setNodesStatus((prev) => {
      const next = { ...prev, [serverId]: !prev[serverId] };

      // Update React Flow node visually
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === serverId) {
            return { ...n, data: { ...n.data, isCrashed: !next[serverId] } };
          }
          return n;
        })
      );

      return next;
    });
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden flex flex-col md:flex-row">
      {/* Simulation Area */}
      <div className="flex-1 relative">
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
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>
      </div>

      {/* Control Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Hash className="text-emerald-400" size={24} /> Consistent Hashing
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-emerald-500/70 uppercase font-semibold mb-4">
          CONCEPT: DATA PARTITIONING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          When a node fails in standard modulo hashing, almost all keys are remapped. In{' '}
          <b>Consistent Hashing</b>, keys and nodes sit on a ring (0-360°). If a node fails, only
          its specific keys move to the next available neighbor!
        </p>

        <div className="space-y-4 flex-1">
          <div className="mb-4">
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">
              Fetch Data
            </h4>

            <div className="space-y-2">
              <button
                onClick={() => sendRequest('Key1', 45, '#3b82f6')}
                disabled={isSending}
                className="w-full flex items-center justify-between bg-[#3b82f6]/10 border border-[#3b82f6]/30 hover:bg-[#3b82f6]/20 text-[#3b82f6] px-4 py-2 rounded text-sm font-bold transition-all disabled:opacity-50 cursor-pointer"
              >
                <span>Fetch Key 1</span>
                <span className="text-xs font-normal opacity-70">Hash: 45</span>
              </button>

              <button
                onClick={() => sendRequest('Key2', 135, '#a855f7')}
                disabled={isSending}
                className="w-full flex items-center justify-between bg-[#a855f7]/10 border border-[#a855f7]/30 hover:bg-[#a855f7]/20 text-[#a855f7] px-4 py-2 rounded text-sm font-bold transition-all disabled:opacity-50 cursor-pointer"
              >
                <span>Fetch Key 2</span>
                <span className="text-xs font-normal opacity-70">Hash: 135</span>
              </button>

              <button
                onClick={() => sendRequest('Key3', 225, '#eab308')}
                disabled={isSending}
                className="w-full flex items-center justify-between bg-[#eab308]/10 border border-[#eab308]/30 hover:bg-[#eab308]/20 text-[#eab308] px-4 py-2 rounded text-sm font-bold transition-all disabled:opacity-50 cursor-pointer"
              >
                <span>Fetch Key 3</span>
                <span className="text-xs font-normal opacity-70">Hash: 225</span>
              </button>

              <button
                onClick={() => sendRequest('Key4', 315, '#f97316')}
                disabled={isSending}
                className="w-full flex items-center justify-between bg-[#f97316]/10 border border-[#f97316]/30 hover:bg-[#f97316]/20 text-[#f97316] px-4 py-2 rounded text-sm font-bold transition-all disabled:opacity-50 cursor-pointer"
              >
                <span>Fetch Key 4</span>
                <span className="text-xs font-normal opacity-70">Hash: 315</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800">
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">
              Simulate Outage
            </h4>
            <p className="text-[11px] text-slate-400 mb-3">
              Crash Cache C and fetch Key 3 again to see it intelligently route to Cache D!
            </p>

            <button
              onClick={() => toggleServer('s3')}
              className={`w-full py-2 rounded text-sm font-bold transition-all border cursor-pointer ${nodesStatus.s3 ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'}`}
            >
              {nodesStatus.s3 ? 'Crash Cache C' : 'Restore Cache C'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
