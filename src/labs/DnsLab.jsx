import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { Globe, Play, RotateCcw } from 'lucide-react';

const initialNodes = [
  { id: 'client', type: 'client', data: { status: 'Waiting...', subLabel: 'No IP yet' }, position: { x: 50, y: 200 } },
  { id: 'dns', type: 'proxy', data: { label: 'DNS', subLabel: '8.8.8.8', color: '#a855f7', icon: <Globe size={20} /> }, position: { x: 350, y: 50 } },
  { id: 'server', type: 'server', data: { label: 'Web Server', subLabel: '104.21.5.12', color: '#3b82f6', showSpecs: false }, position: { x: 350, y: 320 } },
];

const initialEdges = [
  { id: 'e-c-d', source: 'client', target: 'dns', type: 'packetEdge', data: { color: '#a855f7', packets: [] } },
  { id: 'e-c-s', source: 'client', target: 'server', type: 'packetEdge', data: { color: '#3b82f6', packets: [] } },
];

export default function DnsLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  const [simulationState, setSimulationState] = useState('idle'); // idle, dns-req, dns-res, http-req, http-res, done
  
  const packetsRef = useRef([]); 
  const requestRef = useRef();

  // Animation Loop
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
        const p = packetsRef.current[i];
        p.progress += p.speed || 0.015;
        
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

  const updateClientData = (newData) => {
      setNodes(nds => nds.map(n => n.id === 'client' ? { ...n, data: { ...n.data, ...newData } } : n));
  };

  const startSimulation = () => {
      if (simulationState !== 'idle' && simulationState !== 'done') return;
      
      // Reset state
      updateClientData({ status: 'example.com', subLabel: 'No IP yet' });
      setSimulationState('dns-req');
      packetsRef.current = [];

      // 1. DNS Request
      packetsRef.current.push({
          id: 'p1', edgeId: 'e-c-d', progress: 0, reverse: false, label: 'Where is example.com?',
          onComplete: () => {
              setSimulationState('dns-res');
              // 2. DNS Response
              setTimeout(() => {
                packetsRef.current.push({
                    id: 'p2', edgeId: 'e-c-d', progress: 0, reverse: true, label: '104.21.5.12',
                    onComplete: () => {
                        updateClientData({ subLabel: 'IP: 104.21.5.12' });
                        setSimulationState('http-req');
                        
                        // 3. HTTP Request
                        setTimeout(() => {
                            packetsRef.current.push({
                                id: 'p3', edgeId: 'e-c-s', progress: 0, reverse: false, label: 'GET / HTTP/1.1',
                                onComplete: () => {
                                    setSimulationState('http-res');
                                    
                                    // 4. HTTP Response
                                    setTimeout(() => {
                                        packetsRef.current.push({
                                            id: 'p4', edgeId: 'e-c-s', progress: 0, reverse: true, color: '#10b981', label: '200 OK (HTML)',
                                            onComplete: () => {
                                                setSimulationState('done');
                                                updateClientData({ status: '✅ Website Loaded!' });
                                            }
                                        });
                                    }, 400);
                                }
                            });
                        }, 600);
                    }
                });
              }, 400);
          }
      });
  };

  const resetSimulation = () => {
      setSimulationState('idle');
      updateClientData({ status: 'http://', subLabel: 'No IP yet' });
      packetsRef.current = [];
      setEdges(eds => eds.map(e => ({ ...e, data: { ...e.data, packets: [] } })));
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
      
      {/* Interactive Canvas Area */}
      <div className="relative order-2 md:order-1 h-[40vh] shrink-0 md:flex-1 md:h-full">
          <ReactFlow
            nodes={nodes} edges={edges}
            nodeTypes={SharedNodeTypes} edgeTypes={SharedEdgeTypes}
            onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
            fitView fitViewOptions={{ padding: 0.2 }}
            className="bg-[#050510]"
            nodesDraggable={false} panOnDrag={false} zoomOnScroll={false}
          >
            <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
          </ReactFlow>
      </div>

      {/* Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
          <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
              <Globe className="text-purple-400" size={24} /> DNS & Networking
          </h2>
          <p className="text-[10px] font-mono tracking-widest text-purple-500/70 uppercase font-black mb-4">
              CONCEPT: DOMAIN NAME SYSTEM
          </p>

          <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
              Before a browser can connect to a server, it needs an IP address. The Domain Name System (DNS) translates human-readable domains into machine IP addresses.
          </p>

          <div className="space-y-4 mb-6 flex-1">
              <div className={`p-4 rounded-xl border ${simulationState === 'dns-req' || simulationState === 'dns-res' ? 'border-purple-500 bg-purple-500/10' : 'border-slate-800 bg-slate-900/50'} transition-colors`}>
                  <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-slate-800 text-[10px] flex items-center justify-center font-bold">1</span>
                      DNS Resolution
                  </h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">The browser asks a DNS server (like Google's 8.8.8.8) "What is the IP for example.com?"</p>
              </div>

              <div className={`p-4 rounded-xl border ${simulationState === 'http-req' || simulationState === 'http-res' ? 'border-blue-500 bg-blue-500/10' : 'border-slate-800 bg-slate-900/50'} transition-colors`}>
                  <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-slate-800 text-[10px] flex items-center justify-center font-bold">2</span>
                      HTTP Request
                  </h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">Armed with the IP (104.21.5.12), the browser connects to the Web Server and requests the webpage.</p>
              </div>
          </div>

          <div className="mt-auto pt-4 border-t border-slate-800 space-y-2">
            <button
              onClick={startSimulation}
              disabled={simulationState !== 'idle' && simulationState !== 'done'}
              className="w-full border border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-400 py-2.5 rounded text-xs font-bold transition-colors cursor-pointer flex justify-center items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play fill="currentColor" size={12} />
              {simulationState === 'idle' ? 'Visit example.com' : simulationState === 'done' ? 'Replay Animation' : 'Simulating...'}
            </button>
            
            {simulationState === 'done' && (
                <button
                  onClick={resetSimulation}
                  className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 text-xs font-bold py-2.5 rounded-lg transition-colors cursor-pointer flex justify-center items-center gap-1.5"
                >
                  <RotateCcw size={12} /> Reset Environment
                </button>
            )}
          </div>
      </div>

    </div>
  );
}
