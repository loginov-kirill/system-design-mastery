import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, {
  Background,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  getStraightPath
} from 'reactflow';
import 'reactflow/dist/style.css';
import { MonitorSmartphone, Server } from 'lucide-react';

// --- Custom Nodes ---
const ClientNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: `2px solid ${data.color || '#0ff'}`,
    borderRadius: '8px', padding: '16px', fontSize: '12px',
    boxShadow: `0 0 15px ${data.color || 'rgba(0, 255, 255, 0.2)'}`,
    fontFamily: 'monospace', textAlign: 'center', width: 150,
    transition: 'all 0.3s'
  }}>
    <div className="flex justify-center mb-2 text-cyan-400">
        <MonitorSmartphone size={24} />
    </div>
    <div className="font-bold text-cyan-400 mb-2">Frontend Client</div>
    <div className="text-[10px] text-slate-400 bg-black/50 p-1 rounded min-h[20px]">
      {data.stateText || 'Waiting for action...'}
    </div>
    <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
  </div>
);

const BackendNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', 
    border: `2px solid ${data.color || '#3b82f6'}`,
    borderRadius: '8px', padding: '16px', width: 160, fontSize: '12px',
    boxShadow: `0 0 15px ${data.color || 'rgba(59, 130, 246, 0.2)'}`,
    fontFamily: 'monospace', textAlign: 'center',
    transition: 'all 0.3s'
  }}>
    <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
    <div className="flex justify-center mb-2 text-blue-400">
        <Server size={24} />
    </div>
    <div className="font-bold text-blue-400 mb-1">Backend Server</div>
    <div className="text-[10px] text-slate-400 bg-black/50 p-1 rounded min-h[20px]">
        {data.stateText || 'Listening on port 80...'}
    </div>
    <Handle type="source" position={Position.Left} style={{ opacity: 0 }} />
  </div>
);

const nodeTypes = {
  client: ClientNode,
  backend: BackendNode,
};

// --- Custom Edge with Flying Packet & Label ---
const PacketEdge = ({
  id, sourceX, sourceY, targetX, targetY, style = {}, data
}) => {
  const [edgePath] = getStraightPath({ sourceX, sourceY, targetX, targetY });
  
  return (
    <>
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        style={{ ...style, strokeWidth: 2, stroke: data.color || '#0ff', opacity: 0.2 }}
      />
      
      {data?.packets?.map((packet) => {
         const currentX = sourceX + (targetX - sourceX) * packet.progress;
         const currentY = sourceY + (targetY - sourceY) * packet.progress;
         
         return (
            <g key={packet.id} style={{ transition: 'none' }}>
                <circle
                    cx={currentX} cy={currentY} r={6} fill="#fff"
                    style={{ filter: `drop-shadow(0px 0px 8px ${data.color || '#0ff'})` }}
                />
                {packet.label && (
                    <text
                        x={currentX} y={currentY - 15}
                        fill="#fff" fontSize="10px" fontFamily="monospace"
                        textAnchor="middle"
                        style={{ filter: 'drop-shadow(0px 2px 2px rgba(0,0,0,0.8))' }}
                    >
                        {packet.label}
                    </text>
                )}
            </g>
         );
      })}
    </>
  );
};

const edgeTypes = {
  packetEdge: PacketEdge,
};

const initialNodes = [
  { id: 'client', type: 'client', data: { stateText: 'Idle', color: '#0ff' }, position: { x: 50, y: 150 } },
  { id: 'backend', type: 'backend', data: { stateText: 'Idle', color: '#3b82f6' }, position: { x: 450, y: 150 } },
];

const initialEdges = [
  { id: 'req', source: 'client', target: 'backend', type: 'packetEdge', data: { color: '#0ff', packets: [] } },
  { id: 'res', source: 'backend', target: 'client', type: 'packetEdge', data: { color: '#10b981', packets: [] } },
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
      
      updateNodeData('client', { stateText: 'User typed credentials...', color: '#a855f7' });
      updateNodeData('backend', { stateText: 'Idle', color: '#3b82f6' });

      // Step 1: Request
      setTimeout(() => {
          updateNodeData('client', { stateText: 'Sending POST /login' });
          packetsRef.current.push({
              id: 'req1', edgeId: 'req', progress: 0, label: 'JSON: {user, pass}',
              onComplete: () => {
                  setActiveStep(2);
                  updateNodeData('client', { stateText: 'Waiting for response...', color: '#0ff' });
                  updateNodeData('backend', { stateText: 'Validating hash in DB...', color: '#a855f7' });
                  
                  // Step 2: Processing & Response
                  setTimeout(() => {
                      updateNodeData('backend', { stateText: 'Creating Session Token', color: '#10b981' });
                      
                      setTimeout(() => {
                          updateNodeData('backend', { stateText: 'Sending 200 OK' });
                          packetsRef.current.push({
                              id: 'res1', edgeId: 'res', progress: 0, label: 'JSON: {token}',
                              onComplete: () => {
                                  setActiveStep(3);
                                  updateNodeData('backend', { stateText: 'Idle', color: '#3b82f6' });
                                  updateNodeData('client', { stateText: 'Saving Token. Logged In!', color: '#10b981' });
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
      
      updateNodeData('client', { stateText: 'Sending GET /dashboard', color: '#0ff' });
      updateNodeData('backend', { stateText: 'Idle', color: '#3b82f6' });

      // Step 4: Authenticated Request
      setTimeout(() => {
          packetsRef.current.push({
              id: 'req2', edgeId: 'req', progress: 0, label: 'GET + Token Header',
              onComplete: () => {
                  setActiveStep(5);
                  updateNodeData('client', { stateText: 'Waiting for data...' });
                  updateNodeData('backend', { stateText: 'Verifying Token...', color: '#f59e0b' });
                  
                  // Step 5: Processing & Response
                  setTimeout(() => {
                      updateNodeData('backend', { stateText: 'Fetching DB...', color: '#a855f7' });
                      
                      setTimeout(() => {
                          updateNodeData('backend', { stateText: 'Sending JSON Data' });
                          packetsRef.current.push({
                              id: 'res2', edgeId: 'res', progress: 0, label: 'JSON: {stats}',
                              onComplete: () => {
                                  setActiveStep(6);
                                  updateNodeData('backend', { stateText: 'Idle', color: '#3b82f6' });
                                  updateNodeData('client', { stateText: 'Rendering Dashboard UI', color: '#10b981' });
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
      updateNodeData('client', { stateText: 'Idle', color: '#0ff' });
      updateNodeData('backend', { stateText: 'Listening on port 80...', color: '#3b82f6' });
      packetsRef.current = [];
      setEdges(eds => eds.map(e => ({ ...e, data: { ...e.data, packets: [] } })));
  };

  return (
    <div className="w-full h-full bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
      
      {/* Interactive Canvas Area */}
      <div className="flex-1 relative order-2 md:order-1 h-[50vh] md:h-full">
          <ReactFlow
            nodes={nodes} edges={edges}
            nodeTypes={nodeTypes} edgeTypes={edgeTypes}
            onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
            fitView fitViewOptions={{ padding: 0.2 }}
            className="bg-[#050510]"
            nodesDraggable={false} panOnDrag={false} zoomOnScroll={false}
          >
            <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
          </ReactFlow>
      </div>

      {/* Educational Info Panel */}
      <div className="w-full md:w-[400px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 shrink-0 md:h-full overflow-y-auto">
          <h2 className="text-2xl font-black text-white tracking-tight mb-2">Client-Server Model</h2>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
              The foundational architecture of the web. Clients (browsers, mobile apps) request resources or data, and Servers (backend systems) process logic and return responses.
          </p>
          
          <div className="space-y-3 mb-8 flex-1">
              
              <div className={`p-4 rounded-xl border ${activeStep === 1 || activeStep === 2 || activeStep === 3 ? 'border-cyan-500 bg-cyan-500/10' : 'border-slate-800 bg-slate-900/50'} transition-colors`}>
                  <h4 className="font-bold text-sm text-white mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-800 text-xs flex items-center justify-center">A</span>
                        Authentication Flow
                      </span>
                      {activeStep === 3 && <span className="text-emerald-400 text-xs font-bold">Done</span>}
                  </h4>
                  <p className="text-xs text-slate-400">The client sends credentials. The server verifies them securely and returns a Session Token.</p>
                  <button
                    onClick={simulateLogin}
                    disabled={isRunning || activeStep >= 3}
                    className="mt-3 w-full bg-cyan-500/20 text-cyan-400 font-bold py-2 rounded border border-cyan-500/30 hover:bg-cyan-500/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Simulate POST /login
                  </button>
              </div>

              <div className={`p-4 rounded-xl border ${activeStep === 4 || activeStep === 5 || activeStep === 6 ? 'border-purple-500 bg-purple-500/10' : 'border-slate-800 bg-slate-900/50'} transition-colors ${activeStep < 3 ? 'opacity-50' : ''}`}>
                  <h4 className="font-bold text-sm text-white mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-800 text-xs flex items-center justify-center">B</span>
                        Authorized Request
                      </span>
                      {activeStep === 6 && <span className="text-emerald-400 text-xs font-bold">Done</span>}
                  </h4>
                  <p className="text-xs text-slate-400">The client uses the stored token to request private data. The server verifies the token before responding.</p>
                  <button
                    onClick={simulateDataFetch}
                    disabled={isRunning || activeStep < 3 || activeStep === 6}
                    className="mt-3 w-full bg-purple-500/20 text-purple-400 font-bold py-2 rounded border border-purple-500/30 hover:bg-purple-500/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Simulate GET /data
                  </button>
              </div>

          </div>

          <div className="mt-auto pt-4 border-t border-slate-800">
              <button
                onClick={resetSimulation}
                className="w-full bg-transparent border border-slate-700 text-slate-300 font-bold py-3 rounded-lg hover:bg-slate-800 transition-colors"
              >
                Reset Environment
              </button>
          </div>
      </div>

    </div>
  );
}
