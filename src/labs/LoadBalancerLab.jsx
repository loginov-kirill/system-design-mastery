import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { Network, Play, Zap } from 'lucide-react';

const initialNodes = [
  { id: 'client', type: 'client', data: { status: 'INTERNET' }, position: { x: 50, y: 250 } },
  { id: 'server-1', type: 'server', data: { label: 'NODE-01', load: 0, maxLoad: 10, color: '#0ff' }, position: { x: 600, y: 250 } },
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
                    isError: false
                });
            } else {
                setNodes(nds => {
                    const server = nds.find(n => n.id === p.target);
                    if (server && server.data.load >= server.data.maxLoad) {
                        newErrors++;
                    } else if (server) {
                         server.data.load += 2; 
                    }
                    return nds.map(n => n.id === p.target ? { ...n, data: { ...n.data } } : n);
                });
            }
        } else {
            activePackets.push(p);
        }
    }

    packetsRef.current = activePackets;

    if (newErrors > 0) {
        setErrorCount(prev => prev + newErrors);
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
  }, [setNodes, setEdges]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [animate]);

  const evolveArchitecture = () => {
    setIsEvolved(true);

    const newNodes = [
      { id: 'client', type: 'client', data: { status: 'INTERNET' }, position: { x: 0, y: 150 } },
      { id: 'proxy', type: 'proxy', data: { label: 'PROXY' }, position: { x: 120, y: 150 } },
      { id: 'server-1', type: 'server', data: { label: 'NODE-01', load: 0, maxLoad: 10, color: '#0ff' }, position: { x: 250, y: 30 } },
      { id: 'server-2', type: 'server', data: { label: 'NODE-02', load: 0, maxLoad: 10, color: '#0ff' }, position: { x: 250, y: 150 } },
      { id: 'server-3', type: 'server', data: { label: 'NODE-03', load: 0, maxLoad: 10, color: '#0ff' }, position: { x: 250, y: 270 } },
    ];

    const newEdges = [
      { id: 'e-c-p', source: 'client', target: 'proxy', type: 'packetEdge', data: { packets: [] } },
      { id: 'e-p-server-1', source: 'proxy', target: 'server-1', type: 'packetEdge', data: { packets: [] } },
      { id: 'e-p-server-2', source: 'proxy', target: 'server-2', type: 'packetEdge', data: { packets: [] } },
      { id: 'e-p-server-3', source: 'proxy', target: 'server-3', type: 'packetEdge', data: { packets: [] } },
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
          isError: false
      });
  };

  const simulateTraffic = (amount) => {
     let count = 0;
     const interval = setInterval(() => {
         spawnPacket();
         count++;
         if (count >= amount) clearInterval(interval);
     }, 100);
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
      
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
            className="bg-[#050510]"
            nodesDraggable={true}
            zoomOnScroll={true}
            zoomOnPinch={true}
            panOnDrag={true}
          >
            <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.15 }} />
          </ReactFlow>
      </div>

      {/* Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
          <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
              <Network className="text-cyan-400" size={24} /> Load Balancing
          </h2>
          <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
              CONCEPT: TRAFFIC DISTRIBUTION
          </p>

          <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
              A <strong>Load Balancer</strong> sits in front of your web servers. It intercepts all incoming requests from the internet and distributes them across multiple backend nodes to prevent any single server from overheating.
          </p>
          
          {/* Packet Loss Counter */}
          <div className="flex items-center justify-between bg-black/40 px-4 py-3 rounded-lg border border-slate-800 mb-6">
              <div className="text-xs text-slate-500 uppercase tracking-widest font-bold">Packet Loss</div>
              <div className="text-2xl font-mono text-[#ff0055] drop-shadow-[0_0_10px_rgba(255,0,85,0.8)] font-black leading-none">
                  {errorCount}
              </div>
          </div>

          <div className="space-y-4 mb-6 flex-1">
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex flex-col gap-2">
                  <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">Traffic Controls</h4>
                  <button onClick={() => simulateTraffic(1)} className="w-full border border-slate-700 hover:bg-slate-800 text-slate-300 py-2.5 rounded text-xs font-bold transition-colors cursor-pointer flex justify-center items-center gap-1.5">
                      <Play fill="currentColor" size={12} /> Send Data
                  </button>
                  <button onClick={() => simulateTraffic(25)} className="w-full bg-[#ff0055]/20 hover:bg-[#ff0055]/40 text-[#ff0055] border border-[#ff0055]/30 py-2.5 rounded text-xs font-bold transition-colors cursor-pointer flex justify-center items-center gap-1.5">
                      <Zap fill="currentColor" size={12} /> DDOS Spike
                  </button>
              </div>

              {!isEvolved && (
                  <div className="text-xs text-slate-500 text-center italic my-2">The single server will quickly become a bottleneck.</div>
              )}

              {isEvolved && (
                  <div className="p-4 rounded-xl border border-cyan-500/30 bg-cyan-900/10">
                      <h4 className="font-bold text-xs text-cyan-400 mb-2 uppercase tracking-wide">Load Balancer Deployed</h4>
                      <p className="text-[11px] text-slate-300 mb-2">Traffic is now evenly distributed using Round Robin.</p>
                      <ul className="text-[11px] text-slate-400 space-y-1 list-disc pl-4">
                          <li><span className="text-emerald-400 font-bold">Pro:</span> Prevents single server overheating.</li>
                          <li><span className="text-emerald-400 font-bold">Pro:</span> Handles much higher traffic volumes.</li>
                      </ul>
                  </div>
              )}
          </div>

          <div className="mt-auto pt-4 border-t border-slate-800 space-y-2">
              {!isEvolved ? (
                  <button
                    onClick={evolveArchitecture}
                    className="w-full bg-cyan-600/30 text-cyan-400 font-bold py-2.5 rounded-lg border border-cyan-500/50 hover:bg-cyan-600/50 transition-colors cursor-pointer"
                  >
                    Deploy Load Balancer
                  </button>
              ) : (
                  <button
                    onClick={() => {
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
