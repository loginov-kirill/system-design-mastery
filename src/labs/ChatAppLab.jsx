import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';

const initialNodes = [
  { id: 'alice', type: 'client', data: { label: 'Alice', subLabel: 'User A', color: '#0ff' }, position: { x: 50, y: 100 } },
  { id: 'bob', type: 'client', data: { label: 'Bob', subLabel: 'User B', color: '#a855f7' }, position: { x: 50, y: 300 } },
  
  { id: 'ws1', type: 'service', data: { label: 'WS Server 1', maxLoad: 100, load: 0, color: '#3b82f6' }, position: { x: 300, y: 100 } },
  { id: 'ws2', type: 'service', data: { label: 'WS Server 2', maxLoad: 100, load: 0, color: '#3b82f6' }, position: { x: 300, y: 300 } },
  
  { id: 'redis', type: 'db', data: { label: 'Redis Pub/Sub', subLabel: 'Message Bus', color: '#ef4444' }, position: { x: 550, y: 200 } },
  { id: 'db', type: 'db', data: { label: 'Database', subLabel: 'Chat History', color: '#eab308' }, position: { x: 550, y: 400 } },
];

const initialEdges = [
  // Alice to WS1 (Two way)
  { id: 'e-alice-ws1', source: 'alice', target: 'ws1', type: 'packetEdge', data: { color: '#0ff', packets: [] }, animated: true },
  { id: 'e-ws1-alice', source: 'ws1', target: 'alice', type: 'packetEdge', data: { color: '#0ff', packets: [] } },
  
  // Bob to WS2 (Two way)
  { id: 'e-bob-ws2', source: 'bob', target: 'ws2', type: 'packetEdge', data: { color: '#a855f7', packets: [] }, animated: true },
  { id: 'e-ws2-bob', source: 'ws2', target: 'bob', type: 'packetEdge', data: { color: '#a855f7', packets: [] } },
  
  // WS Servers to Redis
  { id: 'e-ws1-redis', source: 'ws1', target: 'redis', type: 'packetEdge', data: { color: '#ef4444', packets: [] } },
  { id: 'e-ws2-redis', source: 'ws2', target: 'redis', type: 'packetEdge', data: { color: '#ef4444', packets: [] } },
  { id: 'e-redis-ws1', source: 'redis', target: 'ws1', type: 'packetEdge', data: { color: '#ef4444', packets: [] } },
  { id: 'e-redis-ws2', source: 'redis', target: 'ws2', type: 'packetEdge', data: { color: '#ef4444', packets: [] } },
  
  // WS Servers to DB
  { id: 'e-ws1-db', source: 'ws1', target: 'db', type: 'packetEdge', data: { color: '#eab308', packets: [] } },
  { id: 'e-ws2-db', source: 'ws2', target: 'db', type: 'packetEdge', data: { color: '#eab308', packets: [] } },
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
        setEdges(eds => 
            eds.map(edge => {
                const edgePackets = activePackets.filter(p => p.edgeId === edge.id);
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

  const pushPacket = (source, target, edgeId, color, onComplete) => {
    packetsRef.current.push({
      id: packetIdCounter.current++,
      source,
      target,
      edgeId,
      progress: 0,
      color,
      onComplete
    });
  };

  const simulateAliceToBob = () => {
    setActiveStep(1);
    
    // 1. Alice -> WS1
    pushPacket('alice', 'ws1', 'e-alice-ws1', '#0ff', () => {
      // 2. WS1 -> DB (Save Message)
      pushPacket('ws1', 'db', 'e-ws1-db', '#eab308');
      
      // 3. WS1 -> Redis (Publish)
      pushPacket('ws1', 'redis', 'e-ws1-redis', '#ef4444', () => {
        // 4. Redis -> WS2 (Subscribe / Route)
        pushPacket('redis', 'ws2', 'e-redis-ws2', '#ef4444', () => {
           // 5. WS2 -> Bob
           pushPacket('ws2', 'bob', 'e-ws2-bob', '#a855f7', () => {
               setActiveStep(0);
           });
        });
      });
    });
  };

  const simulateBobToAlice = () => {
    setActiveStep(2);
    
    // 1. Bob -> WS2
    pushPacket('bob', 'ws2', 'e-bob-ws2', '#a855f7', () => {
      // 2. WS2 -> DB (Save Message)
      pushPacket('ws2', 'db', 'e-ws2-db', '#eab308');
      
      // 3. WS2 -> Redis (Publish)
      pushPacket('ws2', 'redis', 'e-ws2-redis', '#ef4444', () => {
        // 4. Redis -> WS1 (Subscribe / Route)
        pushPacket('redis', 'ws1', 'e-redis-ws1', '#ef4444', () => {
           // 5. WS1 -> Alice
           pushPacket('ws1', 'alice', 'e-ws1-alice', '#0ff', () => {
               setActiveStep(0);
           });
        });
      });
    });
  };

  return (
    <div className="w-full h-full bg-[#050510] text-white font-sans overflow-hidden flex flex-col md:flex-row">
      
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
          className="bg-[#050510]"
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>
      </div>

      {/* Control Panel */}
      <div className="w-full md:w-80 bg-[#0a0f1e] border-l border-slate-800 flex flex-col z-20">
          <div className="p-6 border-b border-slate-800 bg-[#0a0f1e]">
            <h2 className="text-xl font-black text-white tracking-tight mb-2">Chat Application</h2>
            <p className="text-sm text-slate-400">
              Real-time messaging architecture using WebSockets, Redis Pub/Sub for cross-server routing, and a Database for history.
            </p>
          </div>

          <div className="p-6 flex-1 overflow-y-auto space-y-6">
              
              {/* Alice -> Bob */}
              <div className={`p-4 rounded-xl border transition-all ${activeStep === 1 ? 'border-cyan-500 bg-cyan-500/10' : 'border-slate-800 bg-[#0f172a]'}`}>
                  <h4 className="font-bold text-white mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 text-xs flex items-center justify-center">A</span>
                        Alice sends msg
                      </span>
                  </h4>
                  <p className="text-xs text-slate-400">Message goes to WS1. WS1 saves to DB and publishes to Redis. Redis routes it to WS2. WS2 pushes to Bob.</p>
                  <button
                    onClick={simulateAliceToBob}
                    disabled={activeStep !== 0}
                    className="mt-3 w-full bg-cyan-500/20 text-cyan-400 font-bold py-2 rounded border border-cyan-500/30 hover:bg-cyan-500/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Send from Alice
                  </button>
              </div>

              {/* Bob -> Alice */}
              <div className={`p-4 rounded-xl border transition-all ${activeStep === 2 ? 'border-purple-500 bg-purple-500/10' : 'border-slate-800 bg-[#0f172a]'}`}>
                  <h4 className="font-bold text-white mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-400 text-xs flex items-center justify-center">B</span>
                        Bob replies
                      </span>
                  </h4>
                  <p className="text-xs text-slate-400">Message goes to WS2. WS2 saves to DB and publishes to Redis. Redis routes it to WS1. WS1 pushes to Alice.</p>
                  <button
                    onClick={simulateBobToAlice}
                    disabled={activeStep !== 0}
                    className="mt-3 w-full bg-purple-500/20 text-purple-400 font-bold py-2 rounded border border-purple-500/30 hover:bg-purple-500/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Reply from Bob
                  </button>
              </div>

          </div>

      </div>

    </div>
  );
}
