import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { Shield, Zap, Activity, ShieldAlert } from 'lucide-react';

const initialNodes = [
  { id: 'client', type: 'client', data: { status: 'USER' }, position: { x: 50, y: 200 } },
  { id: 'gateway', type: 'proxy', data: { label: 'API GATEWAY', color: '#10b981', subLabel: 'Tokens: 5' }, position: { x: 350, y: 200 } },
  { id: 'server', type: 'server', data: { label: 'BACKEND', load: 0, maxLoad: 20, color: '#3b82f6' }, position: { x: 650, y: 200 } },
];

const initialEdges = [
  { id: 'e-c-g', source: 'client', target: 'gateway', type: 'packetEdge', data: { packets: [] } },
  { id: 'e-g-s', source: 'gateway', target: 'server', type: 'packetEdge', data: { packets: [] } },
];

const MAX_TOKENS = 5;

const RateLimitingLab = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  const [metrics, setMetrics] = useState({ allowed: 0, dropped: 0, tokens: MAX_TOKENS });
  
  const packetsRef = useRef([]); 
  const requestRef = useRef();
  const packetIdCounter = useRef(0);
  const tokensRef = useRef(MAX_TOKENS);

  // Refill tokens
  useEffect(() => {
     const refillInterval = setInterval(() => {
         if (tokensRef.current < MAX_TOKENS) {
             tokensRef.current++;
             setMetrics(m => ({ ...m, tokens: tokensRef.current }));
             
             // Update gateway node sublabel
             setNodes(nds => nds.map(n => 
                 n.id === 'gateway' ? { ...n, data: { ...n.data, subLabel: `Tokens: ${tokensRef.current}` } } : n
             ));
         }
     }, 1000); // 1 token per second
     return () => clearInterval(refillInterval);
  }, [setNodes]);

  // Drain server load
  useEffect(() => {
     const drainInterval = setInterval(() => {
         setNodes((nds) => 
            nds.map(node => {
                if (node.type === 'server' && node.data.load > 0) {
                    return { ...node, data: { ...node.data, load: Math.max(0, node.data.load - 0.5) } };
                }
                return node;
            })
         );
     }, 200);
     return () => clearInterval(drainInterval);
  }, [setNodes]);

  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];
    const newMetrics = { ...metrics, tokens: tokensRef.current };
    let metricsChanged = false;

    for (let i = 0; i < packetsRef.current.length; i++) {
        const p = packetsRef.current[i];
        p.progress += p.speed || 0.03; 
        
        if (p.progress >= 1) {
            stateChanged = true;
            
            if (p.step === 'to-gateway') {
                if (tokensRef.current > 0) {
                    // Allowed
                    tokensRef.current--;
                    metricsChanged = true;
                    newMetrics.tokens = tokensRef.current;
                    newMetrics.allowed++;
                    
                    setNodes(nds => nds.map(n => 
                        n.id === 'gateway' ? { ...n, data: { ...n.data, subLabel: `Tokens: ${tokensRef.current}` } } : n
                    ));
                    
                    activePackets.push({
                        ...p,
                        id: packetIdCounter.current++,
                        step: 'to-server',
                        edgeId: 'e-g-s',
                        progress: 0,
                        color: '#10b981',
                        label: '200 OK'
                    });
                } else {
                    // Dropped (Rate Limited)
                    metricsChanged = true;
                    newMetrics.dropped++;
                    
                    // Show a rejection packet going back or just end it?
                    // We can just add a dropped packet visual going nowhere or disappearing.
                }
            } else if (p.step === 'to-server') {
                 // Reached backend
                 setNodes(nds => nds.map(n => n.id === 'server' ? { ...n, data: { ...n.data, load: n.data.load + 2 } } : n));
            }
        } else {
            activePackets.push(p);
        }
    }

    packetsRef.current = activePackets;

    if (metricsChanged) {
        setMetrics(newMetrics);
    }

    if (activePackets.length > 0 || stateChanged) {
        setEdges(eds => 
            eds.map(edge => {
                const edgePackets = activePackets.filter(p => p.edgeId === edge.id);
                return { ...edge, data: { ...edge.data, packets: edgePackets } };
            })
        );
    }

    requestRef.current = requestAnimationFrame(animate);
  }, [setNodes, setEdges, metrics]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [animate]);

  const sendRequest = (count = 1) => {
      for(let i=0; i<count; i++) {
          setTimeout(() => {
              packetsRef.current.push({
                  id: packetIdCounter.current++,
                  step: 'to-gateway',
                  edgeId: 'e-c-g',
                  progress: 0,
                  speed: 0.03,
                  color: '#0ff',
                  label: 'REQ'
              });
          }, i * 100);
      }
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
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
          className="bg-[#050510]"
          nodesDraggable={true}
          zoomOnScroll={true}
          zoomOnPinch={true}
          panOnDrag={true}
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.15 }} />
        </ReactFlow>
      </div>

      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
          <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
              <ShieldAlert className="text-rose-500" size={24} /> Rate Limiting
          </h2>
          <p className="text-[10px] font-mono tracking-widest text-rose-500/70 uppercase font-black mb-4">
              CONCEPT: TOKEN BUCKET
          </p>

          <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
             Rate limiting controls the rate of traffic sent or received by a network. It protects the backend from being overwhelmed.
          </p>

        <div className="space-y-4 mb-6 flex-1">
          <div className="bg-slate-900/40 p-3 rounded border border-slate-800 text-[10px] text-slate-400 leading-relaxed font-mono">
            <span>
              💡 <b>Token Bucket Algorithm:</b>
              <ul className="list-disc pl-4 mt-2 space-y-1">
                 <li><strong className="text-white">Bucket Capacity:</strong> Maximum burst allowed (5 tokens).</li>
                 <li><strong className="text-white">Refill Rate:</strong> Adds 1 token per second.</li>
                 <li><strong className="text-white">Condition:</strong> If bucket is empty, requests are dropped (HTTP 429 Too Many Requests).</li>
              </ul>
            </span>
          </div>

          <div className="flex gap-2 text-[10px] font-mono bg-black/40 px-3 py-2 rounded-lg border border-slate-800 w-full justify-between">
              <div className="text-center px-2 flex-1 border-r border-slate-700">
                  <div className="text-slate-500">TOKENS</div>
                  <div className="text-cyan-400 font-bold text-lg">{metrics.tokens}/{MAX_TOKENS}</div>
              </div>
              <div className="text-center px-2 flex-1 border-r border-slate-700">
                  <div className="text-slate-500">ALLOWED</div>
                  <div className="text-emerald-400 font-bold text-lg">{metrics.allowed}</div>
              </div>
              <div className="text-center px-2 flex-1">
                  <div className="text-slate-500">DROPPED</div>
                  <div className="text-rose-400 font-bold text-lg">{metrics.dropped}</div>
              </div>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="text-cyan-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Zap size={14} /> Send Requests
            </div>

            <p className="text-[10px] text-slate-400 leading-normal">
              Simulate traffic to observe rate limiting in action.
            </p>

            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => sendRequest(1)}
                className="bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-cyan-500/20 py-2 rounded text-xs font-mono font-bold transition-all cursor-pointer"
              >
                1 Request
              </button>
              <button
                onClick={() => sendRequest(5)}
                className="bg-slate-800 hover:bg-slate-700 text-yellow-500 border border-yellow-500/20 py-2 rounded text-xs font-mono font-bold transition-all cursor-pointer"
              >
                Burst (5 Req)
              </button>
              <button
                onClick={() => sendRequest(15)}
                className="bg-rose-900/30 hover:bg-rose-900/50 text-rose-400 border border-rose-500/30 py-2 rounded text-xs font-mono font-bold transition-all cursor-pointer"
              >
                Flood (15 Req)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RateLimitingLab;