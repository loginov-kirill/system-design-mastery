import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { MessageSquare } from 'lucide-react';
const initialNodes = [
  {
    id: 'alice',
    type: 'client',
    data: { label: 'Alice', subLabel: 'User A', color: '#0ea5e9' },
    position: { x: 50, y: 100 },
  },
  {
    id: 'bob',
    type: 'client',
    data: { label: 'Bob', subLabel: 'User B', color: '#a855f7' },
    position: { x: 50, y: 300 },
  },

  {
    id: 'ws1',
    type: 'service',
    data: { label: 'WS Server 1', maxLoad: 100, load: 0, color: '#3b82f6' },
    position: { x: 300, y: 100 },
  },
  {
    id: 'ws2',
    type: 'service',
    data: { label: 'WS Server 2', maxLoad: 100, load: 0, color: '#3b82f6' },
    position: { x: 300, y: 300 },
  },

  {
    id: 'redis',
    type: 'db',
    data: { label: 'Redis Pub/Sub', subLabel: 'Message Bus', color: '#ef4444' },
    position: { x: 550, y: 200 },
  },
  {
    id: 'db',
    type: 'db',
    data: { label: 'Database', subLabel: 'Chat History', color: '#eab308' },
    position: { x: 550, y: 400 },
  },
];

const initialEdges = [
  // Alice <-> WS1
  {
    id: 'e-alice-ws1',
    source: 'alice',
    target: 'ws1',
    type: 'packetEdge',
    data: { color: '#0ea5e9', packets: [] },
  },

  // Bob <-> WS2
  {
    id: 'e-bob-ws2',
    source: 'bob',
    target: 'ws2',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },

  // WS Servers <-> Redis
  {
    id: 'e-ws1-redis',
    source: 'ws1',
    target: 'redis',
    type: 'packetEdge',
    data: { color: '#ef4444', packets: [] },
  },
  {
    id: 'e-ws2-redis',
    source: 'ws2',
    target: 'redis',
    type: 'packetEdge',
    data: { color: '#ef4444', packets: [] },
  },

  // WS Servers -> DB
  {
    id: 'e-ws1-db',
    source: 'ws1',
    target: 'db',
    type: 'packetEdge',
    data: { color: '#eab308', packets: [] },
  },
  {
    id: 'e-ws2-db',
    source: 'ws2',
    target: 'db',
    type: 'packetEdge',
    data: { color: '#eab308', packets: [] },
  },
];

export default function ChatAppLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [activeStep, setActiveStep] = useState(0);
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

  const pushPacket = (edgeId, color, reverse = false, onComplete = null) => {
    packetsRef.current.push({
      id: packetIdCounter.current++,
      edgeId,
      progress: 0,
      color,
      reverse,
      onComplete,
    });
  };

  const simulateAliceToBob = () => {
    setActiveStep(1);

    // 1. Alice -> WS1
    pushPacket('e-alice-ws1', '#0ea5e9', false, () => {
      // 2. WS1 -> DB (Save Message)
      pushPacket('e-ws1-db', '#eab308');

      // 3. WS1 -> Redis (Publish)
      pushPacket('e-ws1-redis', '#ef4444', false, () => {
        // 4. Redis -> WS2 (Subscribe / Route) - REVERSE
        pushPacket('e-ws2-redis', '#ef4444', true, () => {
          // 5. WS2 -> Bob - REVERSE
          pushPacket('e-bob-ws2', '#a855f7', true, () => {
            setActiveStep(0);
          });
        });
      });
    });
  };

  const simulateBobToAlice = () => {
    setActiveStep(2);

    // 1. Bob -> WS2
    pushPacket('e-bob-ws2', '#a855f7', false, () => {
      // 2. WS2 -> DB (Save Message)
      pushPacket('e-ws2-db', '#eab308');

      // 3. WS2 -> Redis (Publish)
      pushPacket('e-ws2-redis', '#ef4444', false, () => {
        // 4. Redis -> WS1 (Subscribe / Route) - REVERSE
        pushPacket('e-ws1-redis', '#ef4444', true, () => {
          // 5. WS1 -> Alice - REVERSE
          pushPacket('e-alice-ws1', '#0ea5e9', true, () => {
            setActiveStep(0);
          });
        });
      });
    });
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden flex flex-col md:flex-row">
      {/* Simulation Area */}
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
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>
      </div>

      {/* Control Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <MessageSquare className="text-purple-400" size={24} /> Chat Application
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: REAL-TIME MESSAGING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Real-time messaging architecture using WebSockets, Redis Pub/Sub for cross-server routing,
          and a Database for history.
        </p>

        <div className="space-y-6 flex-1">
          {/* Alice -> Bob */}
          <div
            className={`p-4 rounded-xl border transition-all ${activeStep === 1 ? 'border-[var(--sb-accent)] bg-[var(--sb-accent-soft)]' : 'border-[var(--sb-border)] bg-[var(--sb-surface)]'}`}
          >
            <h4 className="font-bold text-[var(--sb-ink)] mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[var(--sb-accent-soft)] text-[var(--sb-accent-ink)] text-xs flex items-center justify-center">
                  A
                </span>
                <span>Alice sends msg</span>
              </span>
            </h4>
            <p className="text-xs text-slate-400">
              Message goes to WS1. WS1 saves to DB and publishes to Redis. Redis routes it to WS2.
              WS2 pushes to Bob.
            </p>
            <button
              onClick={simulateAliceToBob}
              disabled={activeStep !== 0}
              className="mt-3 w-full sb-btn-primary py-2 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer text-xs"
            >
              <span>Send from Alice</span>
            </button>
          </div>

          {/* Bob -> Alice */}
          <div
            className={`p-4 rounded-xl border transition-all ${activeStep === 2 ? 'border-purple-500 bg-purple-500/10' : 'border-[var(--sb-border)] bg-[var(--sb-surface)]'}`}
          >
            <h4 className="font-bold text-[var(--sb-ink)] mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-400 text-xs flex items-center justify-center">
                  B
                </span>
                <span>Bob replies</span>
              </span>
            </h4>
            <p className="text-xs text-slate-400">
              Message goes to WS2. WS2 saves to DB and publishes to Redis. Redis routes it to WS1.
              WS1 pushes to Alice.
            </p>
            <button
              onClick={simulateBobToAlice}
              disabled={activeStep !== 0}
              className="mt-3 w-full bg-purple-500/15 text-purple-400 font-bold py-2 rounded border border-purple-500/30 hover:bg-purple-500/25 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer text-xs"
            >
              <span>Reply from Bob</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
