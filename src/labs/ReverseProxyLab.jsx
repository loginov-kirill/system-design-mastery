import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';

const initialNodes = [
  { id: 'client-1', type: 'client', data: { label: 'User 1', status: 'Idle', color: '#0ff' }, position: { x: 50, y: 150 } },
  { id: 'client-2', type: 'client', data: { label: 'User 2', status: 'Idle', color: '#a855f7' }, position: { x: 50, y: 300 } },
  { id: 'proxy', type: 'proxy', data: { label: 'Nginx / HAProxy', subLabel: 'Reverse Proxy', color: '#10b981', size: 100 }, position: { x: 300, y: 225 } },
  { id: 'server-1', type: 'server', data: { label: 'Web Server', subLabel: 'Port 3000 (Hidden)', load: 0, maxLoad: 50, showSpecs: false }, position: { x: 550, y: 225 } },
];

const initialEdges = [
  { id: 'e-c1-p', source: 'client-1', target: 'proxy', type: 'packetEdge', data: { color: '#0ff', packets: [] } },
  { id: 'e-c2-p', source: 'client-2', target: 'proxy', type: 'packetEdge', data: { color: '#a855f7', packets: [] } },
  { id: 'e-p-s', source: 'proxy', target: 'server-1', type: 'packetEdge', data: { color: '#10b981', packets: [] } },
];

export default function ReverseProxyLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  const [activeStep, setActiveStep] = useState(0); 
  const [isRunning, setIsRunning] = useState(false);
  
  const packetsRef = useRef([]); 
  const requestRef = useRef();
  const packetIdCounter = useRef(0);

  // System tick to drain load
  useEffect(() => {
    const drainInterval = setInterval(() => {
        setNodes((nds) => 
           nds.map(node => {
               if (node.type === 'server' && node.data.load > 0) {
                   return { ...node, data: { ...node.data, load: Math.max(0, node.data.load - 2) } };
               }
               return node;
           })
        );
    }, 150);
    return () => clearInterval(drainInterval);
  }, [setNodes]);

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
            
            // Add load
            if (p.target === 'server-1') {
                setNodes(nds => nds.map(n => n.id === 'server-1' ? { ...n, data: { ...n.data, load: Math.min(n.data.maxLoad * 1.2, (n.data.load || 0) + 10) } } : n));
            }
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
  }, [setNodes, setEdges]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [animate]);

  const updateNodeData = (nodeId, newData) => {
      setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, ...newData } } : n));
  };

  const simulateConcealment = () => {
      if (isRunning) return;
      setIsRunning(true);
      setActiveStep(1);
      
      updateNodeData('client-1', { status: 'GET example.com' });
      
      setTimeout(() => {
          packetsRef.current.push({
              id: packetIdCounter.current++, edgeId: 'e-c1-p', progress: 0, color: '#0ff', target: 'proxy', speed: 0.02,
              onComplete: () => {
                  setActiveStep(2);
                  updateNodeData('client-1', { status: 'Waiting...' });
                  updateNodeData('proxy', { subLabel: 'Intercepting Request', color: '#f59e0b' });
                  
                  setTimeout(() => {
                      updateNodeData('proxy', { subLabel: 'Forwarding to backend', color: '#10b981' });
                      
                      packetsRef.current.push({
                          id: packetIdCounter.current++, edgeId: 'e-p-s', progress: 0, color: '#0ff', target: 'server-1', speed: 0.02,
                          onComplete: () => {
                              setActiveStep(3);
                              updateNodeData('server-1', { subLabel: 'Processing (Hidden IP)' });
                              
                              setTimeout(() => {
                                  updateNodeData('server-1', { subLabel: 'Port 3000 (Hidden)' });
                                  setIsRunning(false);
                              }, 1500);
                          }
                      });
                  }, 800);
              }
          });
      }, 300);
  };

  const simulateCaching = () => {
      if (isRunning) return;
      setIsRunning(true);
      setActiveStep(4);
      
      updateNodeData('client-2', { status: 'GET static_image.png' });
      
      setTimeout(() => {
          packetsRef.current.push({
              id: packetIdCounter.current++, edgeId: 'e-c2-p', progress: 0, color: '#a855f7', target: 'proxy', speed: 0.02,
              onComplete: () => {
                  setActiveStep(5);
                  updateNodeData('client-2', { status: 'Waiting...' });
                  updateNodeData('proxy', { subLabel: 'Checking Cache...', color: '#a855f7' });
                  
                  setTimeout(() => {
                      setActiveStep(6);
                      updateNodeData('proxy', { subLabel: 'Cache HIT! Returning immediately.', color: '#3b82f6' });
                      
                      setTimeout(() => {
                          updateNodeData('proxy', { subLabel: 'Reverse Proxy', color: '#10b981' });
                          updateNodeData('client-2', { status: 'Image loaded!' });
                          setIsRunning(false);
                      }, 1500);
                  }, 800);
              }
          });
      }, 300);
  };


  const resetSimulation = () => {
      setActiveStep(0);
      updateNodeData('client-1', { status: 'Idle' });
      updateNodeData('client-2', { status: 'Idle' });
      updateNodeData('proxy', { subLabel: 'Reverse Proxy', color: '#10b981' });
      updateNodeData('server-1', { subLabel: 'Port 3000 (Hidden)' });
      packetsRef.current = [];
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
            nodesDraggable={false} panOnDrag={true} zoomOnScroll={true}
          >
            <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
          </ReactFlow>
      </div>

      {/* Educational Info Panel */}
      <div className="w-full md:w-[400px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
          <h2 className="text-2xl font-black text-white tracking-tight mb-2">Reverse Proxy</h2>
          <p className="text-[13px] text-slate-400 mb-6 leading-relaxed">
              Unlike a Forward Proxy (which hides client IPs from the internet), a <strong>Reverse Proxy</strong> sits in front of your servers and hides your backend architecture from clients.
          </p>
          
          <div className="space-y-4 mb-6 flex-1">
              
              <div className={`p-4 rounded-xl border ${activeStep >= 1 && activeStep <= 3 ? 'border-cyan-500 bg-cyan-500/10' : 'border-slate-800 bg-slate-900/50 hover:bg-slate-800'} transition-all`}>
                  <h4 className="font-bold text-sm text-white mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-800 text-xs flex items-center justify-center">1</span>
                        Security & Concealment
                      </span>
                  </h4>
                  <p className="text-xs text-slate-400 mb-3">Clients only see the Proxy's IP address. They cannot directly access or attack the internal Web Server running on Port 3000.</p>
                  <button
                    onClick={simulateConcealment}
                    disabled={isRunning}
                    className="w-full bg-cyan-500/20 text-cyan-400 font-bold py-2 rounded border border-cyan-500/30 hover:bg-cyan-500/40 transition-colors disabled:opacity-50"
                  >
                    Simulate Standard Request
                  </button>
              </div>

              <div className={`p-4 rounded-xl border ${activeStep >= 4 && activeStep <= 6 ? 'border-purple-500 bg-purple-500/10' : 'border-slate-800 bg-slate-900/50 hover:bg-slate-800'} transition-all`}>
                  <h4 className="font-bold text-sm text-white mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-800 text-xs flex items-center justify-center">2</span>
                        Static Caching
                      </span>
                  </h4>
                  <p className="text-xs text-slate-400 mb-3">Reverse proxies (like Nginx) can cache static assets (images, CSS). They serve these directly without ever bothering the backend server.</p>
                  <button
                    onClick={simulateCaching}
                    disabled={isRunning}
                    className="w-full bg-purple-500/20 text-purple-400 font-bold py-2 rounded border border-purple-500/30 hover:bg-purple-500/40 transition-colors disabled:opacity-50"
                  >
                    Simulate Static Asset Request
                  </button>
              </div>

          </div>

          <div className="mt-auto pt-4 border-t border-slate-800">
              <button
                onClick={resetSimulation}
                className="w-full bg-transparent border border-slate-700 text-slate-400 text-xs font-bold py-3 rounded-lg hover:bg-slate-800 hover:text-white transition-colors"
              >
                Reset Environment
              </button>
          </div>
      </div>

    </div>
  );
}
