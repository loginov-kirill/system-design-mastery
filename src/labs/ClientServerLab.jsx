import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { Server, Play, RotateCcw } from 'lucide-react';

const initialNodes = [
  { id: 'client', type: 'client', data: { status: 'Idle', color: '#0ff' }, position: { x: 50, y: 150 } },
  { id: 'backend', type: 'server', data: { label: 'Backend Server', subLabel: 'Listening on port 80...', color: '#3b82f6', showSpecs: false }, position: { x: 450, y: 150 } },
];

const initialEdges = [
  { id: 'req', source: 'client', target: 'backend', type: 'packetEdge', data: { color: '#0ff', packets: [] } },
];

export default function ClientServerLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  const [activeStep, setActiveStep] = useState(0); // 0 = idle
  const [isRunning, setIsRunning] = useState(false);
  
  const packetsRef = useRef([]); 
  const requestRef = useRef();

  // Animation Loop
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
        const p = packetsRef.current[i];
        p.progress += p.speed || 0.012; // slightly slower than DNS
        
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

  const updateNodeData = (nodeId, newData) => {
      setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, ...newData } } : n));
  };

  const simulateLogin = () => {
      if (isRunning) return;
      setIsRunning(true);
      setActiveStep(1);
      
      updateNodeData('client', { status: 'User typed credentials...', color: '#a855f7' });
      updateNodeData('backend', { subLabel: 'Idle', color: '#3b82f6' });

      // Step 1: Request
      setTimeout(() => {
          updateNodeData('client', { status: 'Sending POST /login' });
          packetsRef.current.push({
              id: 'req1', edgeId: 'req', progress: 0, reverse: false, label: 'JSON: {user, pass}',
              onComplete: () => {
                  setActiveStep(2);
                  updateNodeData('client', { status: 'Waiting for response...', color: '#0ff' });
                  updateNodeData('backend', { subLabel: 'Validating hash in DB...', color: '#a855f7' });
                  
                  // Step 2: Processing & Response
                  setTimeout(() => {
                      updateNodeData('backend', { subLabel: 'Creating Session Token', color: '#10b981' });
                      
                      setTimeout(() => {
                          updateNodeData('backend', { subLabel: 'Sending 200 OK' });
                          packetsRef.current.push({
                              id: 'res1', edgeId: 'req', progress: 0, reverse: true, color: '#10b981', label: 'JSON: {token}',
                              onComplete: () => {
                                  setActiveStep(3);
                                  updateNodeData('backend', { subLabel: 'Idle', color: '#3b82f6' });
                                  updateNodeData('client', { status: 'Saving Token. Logged In!', color: '#10b981' });
                                  setIsRunning(false);
                              }
                          });
                      }, 500);
                  }, 800);
              }
          });
      }, 500);
  };

  const simulateDataFetch = () => {
      if (isRunning) return;
      setIsRunning(true);
      setActiveStep(4);
      
      updateNodeData('client', { status: 'Sending GET /dashboard', color: '#0ff' });
      updateNodeData('backend', { subLabel: 'Idle', color: '#3b82f6' });

      // Step 4: Authenticated Request
      setTimeout(() => {
          packetsRef.current.push({
              id: 'req2', edgeId: 'req', progress: 0, reverse: false, label: 'GET + Token Header',
              onComplete: () => {
                  setActiveStep(5);
                  updateNodeData('client', { status: 'Waiting for data...' });
                  updateNodeData('backend', { subLabel: 'Verifying Token...', color: '#f59e0b' });
                  
                  // Step 5: Processing & Response
                  setTimeout(() => {
                      updateNodeData('backend', { subLabel: 'Fetching DB...', color: '#a855f7' });
                      
                      setTimeout(() => {
                          updateNodeData('backend', { subLabel: 'Sending JSON Data' });
                          packetsRef.current.push({
                              id: 'res2', edgeId: 'req', progress: 0, reverse: true, color: '#10b981', label: 'JSON: {stats}',
                              onComplete: () => {
                                  setActiveStep(6);
                                  updateNodeData('backend', { subLabel: 'Idle', color: '#3b82f6' });
                                  updateNodeData('client', { status: 'Rendering Dashboard UI', color: '#10b981' });
                                  setIsRunning(false);
                              }
                          });
                      }, 500);
                  }, 600);
              }
          });
      }, 300);
  };

  const resetSimulation = () => {
      setActiveStep(0);
      updateNodeData('client', { status: 'Idle', color: '#0ff' });
      updateNodeData('backend', { subLabel: 'Listening on port 80...', color: '#3b82f6' });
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
              <Server className="text-blue-400" size={24} /> Client-Server Model
          </h2>
          <p className="text-[10px] font-mono tracking-widest text-blue-500/70 uppercase font-black mb-4">
              CONCEPT: REQUEST AND RESPONSE
          </p>

          <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
              The foundational architecture of the web. Clients (browsers, mobile apps) request resources or data, and Servers (backend systems) process logic and return responses.
          </p>

          <div className="space-y-4 mb-6 flex-1">
              <div className={`p-4 rounded-xl border ${activeStep === 1 || activeStep === 2 || activeStep === 3 ? 'border-cyan-500 bg-cyan-500/10' : 'border-slate-800 bg-slate-900/50'} transition-colors`}>
                  <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full bg-slate-800 text-[10px] flex items-center justify-center font-bold">A</span>
                        Authentication Flow
                      </span>
                      {activeStep === 3 && <span className="text-emerald-400 text-[10px] font-bold">DONE</span>}
                  </h4>
                  <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">The client sends credentials. The server verifies them securely and returns a Session Token.</p>
                  <button
                    onClick={simulateLogin}
                    disabled={isRunning || activeStep >= 3}
                    className="w-full border border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-400 py-2.5 rounded text-xs font-bold transition-colors cursor-pointer flex justify-center items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Play fill="currentColor" size={12} /> Simulate POST /login
                  </button>
              </div>

              <div className={`p-4 rounded-xl border ${activeStep === 4 || activeStep === 5 || activeStep === 6 ? 'border-purple-500 bg-purple-500/10' : 'border-slate-800 bg-slate-900/50'} transition-colors ${activeStep < 3 ? 'opacity-50' : ''}`}>
                  <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full bg-slate-800 text-[10px] flex items-center justify-center font-bold">B</span>
                        Authorized Request
                      </span>
                      {activeStep === 6 && <span className="text-emerald-400 text-[10px] font-bold">DONE</span>}
                  </h4>
                  <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">The client uses the stored token to request private data. The server verifies the token before responding.</p>
                  <button
                    onClick={simulateDataFetch}
                    disabled={isRunning || activeStep < 3 || activeStep === 6}
                    className="w-full border border-purple-500/30 hover:bg-purple-500/20 text-purple-400 py-2.5 rounded text-xs font-bold transition-colors cursor-pointer flex justify-center items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Play fill="currentColor" size={12} /> Simulate GET /data
                  </button>
              </div>
          </div>

          <div className="mt-auto pt-4 border-t border-slate-800 space-y-2">
            <button
              onClick={resetSimulation}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 text-xs font-bold py-2.5 rounded-lg transition-colors cursor-pointer flex justify-center items-center gap-1.5"
            >
              <RotateCcw size={12} /> Reset Environment
            </button>
          </div>
      </div>

    </div>
  );
}
