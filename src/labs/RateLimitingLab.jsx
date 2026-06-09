import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';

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
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative">
      <div className="absolute top-0 left-0 w-full h-full z-10 p-3 lg:p-6 pointer-events-none flex flex-col justify-between">
        
        <header className="bg-[#0a0f1e]/85 backdrop-blur-md border-b border-cyan-500/20 rounded-xl p-4 lg:p-6 flex flex-col md:flex-row justify-between items-center shadow-[0_0_30px_rgba(0,255,255,0.05)] pointer-events-auto gap-4 md:gap-0">
          <div className="text-center md:text-left w-full md:w-auto">
            <h1 className="text-xl md:text-3xl font-black tracking-tighter">
              SYS<span className="text-cyan-400 drop-shadow-[0_0_10px_rgba(0,255,255,0.8)]">.ADV</span>
            </h1>
            <p className="text-[10px] md:text-xs tracking-widest text-cyan-500/70 mt-1 uppercase font-bold">
              CONCEPT: RATE LIMITING (TOKEN BUCKET)
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3 md:gap-6 w-full md:w-auto justify-center md:justify-end">
            <div className="flex gap-2 text-[10px] md:text-xs font-mono bg-black/40 px-3 py-1.5 md:px-4 md:py-2 rounded-lg border border-slate-800">
                <div className="text-center px-2 border-r border-slate-700">
                    <div className="text-slate-500">TOKENS</div>
                    <div className="text-cyan-400 font-bold text-sm md:text-lg">{metrics.tokens}/{MAX_TOKENS}</div>
                </div>
                <div className="text-center px-2 border-r border-slate-700">
                    <div className="text-slate-500">ALLOWED</div>
                    <div className="text-emerald-400 font-bold text-sm md:text-lg">{metrics.allowed}</div>
                </div>
                <div className="text-center px-2">
                    <div className="text-slate-500">DROPPED</div>
                    <div className="text-rose-400 font-bold text-sm md:text-lg">{metrics.dropped}</div>
                </div>
            </div>
            
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={() => sendRequest(1)}
                className="bg-gradient-to-br from-[#0a0f1e] to-[#002233] border border-cyan-400 text-cyan-400 shadow-[0_0_10px_rgba(0,255,255,0.3)] hover:bg-cyan-400 hover:text-black transition-all px-3 py-2 md:px-5 md:py-2.5 rounded text-[10px] md:text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                1 Request
              </button>
              <button
                onClick={() => sendRequest(5)}
                className="bg-gradient-to-br from-[#0a0f1e] to-[#332200] border border-[#f59e0b] text-[#f59e0b] shadow-[0_0_10px_rgba(245,158,11,0.3)] hover:bg-[#f59e0b] hover:text-black transition-all px-3 py-2 md:px-5 md:py-2.5 rounded text-[10px] md:text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Burst (5 Req)
              </button>
              <button
                onClick={() => sendRequest(15)}
                className="bg-gradient-to-br from-[#0a0f1e] to-[#330011] border border-[#ff0055] text-[#ff0055] shadow-[0_0_10px_rgba(255,0,85,0.3)] hover:bg-[#ff0055] hover:text-white transition-all px-3 py-2 md:px-5 md:py-2.5 rounded text-[10px] md:text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Flood (15 Req)
              </button>
            </div>
          </div>
        </header>
        
        <div className="mt-auto mb-2 md:mb-6 md:ml-auto md:mr-0 bg-[#0a0f1e]/85 backdrop-blur-md border border-cyan-500/20 w-full md:w-96 rounded-xl p-4 md:p-6 shadow-[0_0_30px_rgba(0,255,255,0.05)] pointer-events-auto">
            <h3 className="text-cyan-400 font-black tracking-widest text-xs md:text-sm mb-2">TOKEN BUCKET ALGORITHM</h3>
            <p className="text-[10px] md:text-sm text-slate-300 leading-relaxed mb-2 md:mb-3">
                Rate limiting controls the rate of traffic sent or received by a network. It protects the backend from being overwhelmed.
            </p>
            <ul className="text-[9px] md:text-xs text-slate-400 space-y-1 md:space-y-2 list-disc pl-4 marker:text-cyan-500">
                <li><strong className="text-white">Bucket Capacity:</strong> Maximum burst allowed (5 tokens).</li>
                <li><strong className="text-white">Refill Rate:</strong> Adds 1 token per second.</li>
                <li><strong className="text-white">Condition:</strong> If bucket is empty, requests are dropped (HTTP 429 Too Many Requests).</li>
            </ul>
        </div>
      </div>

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
  );
};

export default RateLimitingLab;