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

// --- Custom Nodes ---
const ClientNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: '2px solid #0ff',
    borderRadius: '8px', padding: '16px', fontSize: '12px',
    boxShadow: '0 0 15px rgba(0, 255, 255, 0.2)',
    fontFamily: 'monospace', textAlign: 'center', width: 140
  }}>
    <div className="font-bold text-cyan-400 mb-2">Browser</div>
    <div className="text-[10px] text-slate-400 bg-black/50 p-1 rounded truncate">
      {data.urlBar || 'Waiting...'}
    </div>
    <div className="text-[10px] text-emerald-400 mt-1">
      {data.resolvedIp ? `IP: ${data.resolvedIp}` : 'No IP yet'}
    </div>
    <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
  </div>
);

const DnsNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: '2px solid #a855f7',
    borderRadius: '50%', width: 110, height: 110, fontSize: '12px',
    display: 'flex', flexDirection: 'col', justifyContent: 'center', alignItems: 'center',
    boxShadow: '0 0 15px rgba(168, 85, 247, 0.2)',
    fontFamily: 'monospace', textAlign: 'center'
  }}>
    <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
    <div>
        <div className="font-bold text-purple-400 mb-1">DNS</div>
        <div className="text-[9px] text-slate-400">8.8.8.8</div>
    </div>
    <Handle type="source" position={Position.Left} style={{ opacity: 0 }} />
  </div>
);

const ServerNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', 
    border: `2px solid #3b82f6`,
    borderRadius: '8px', padding: '16px', width: 140, fontSize: '12px',
    boxShadow: `0 0 15px rgba(59, 130, 246, 0.2)`,
    fontFamily: 'monospace', textAlign: 'center'
  }}>
    <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
    <div className="font-bold text-blue-400 mb-1">Web Server</div>
    <div className="text-[10px] text-slate-400 bg-black/50 p-1 rounded">104.21.5.12</div>
    <div className="text-[10px] text-blue-300 mt-1">example.com</div>
    <Handle type="source" position={Position.Left} style={{ opacity: 0 }} />
  </div>
);

const nodeTypes = {
  client: ClientNode,
  dns: DnsNode,
  server: ServerNode,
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
  { id: 'client', type: 'client', data: { urlBar: 'http://', resolvedIp: null }, position: { x: 50, y: 200 } },
  { id: 'dns', type: 'dns', data: {}, position: { x: 350, y: 50 } },
  { id: 'server', type: 'server', data: {}, position: { x: 350, y: 320 } },
];

const initialEdges = [
  { id: 'e-c-d', source: 'client', target: 'dns', type: 'packetEdge', data: { color: '#a855f7', packets: [] } },
  { id: 'e-d-c', source: 'dns', target: 'client', type: 'packetEdge', data: { color: '#a855f7', packets: [] } },
  { id: 'e-c-s', source: 'client', target: 'server', type: 'packetEdge', data: { color: '#3b82f6', packets: [] } },
  { id: 'e-s-c', source: 'server', target: 'client', type: 'packetEdge', data: { color: '#10b981', packets: [] } },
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
      updateClientData({ urlBar: 'example.com', resolvedIp: null });
      setSimulationState('dns-req');
      packetsRef.current = [];

      // 1. DNS Request
      packetsRef.current.push({
          id: 'p1', edgeId: 'e-c-d', progress: 0, label: 'Where is example.com?',
          onComplete: () => {
              setSimulationState('dns-res');
              // 2. DNS Response
              setTimeout(() => {
                packetsRef.current.push({
                    id: 'p2', edgeId: 'e-d-c', progress: 0, label: '104.21.5.12',
                    onComplete: () => {
                        updateClientData({ resolvedIp: '104.21.5.12' });
                        setSimulationState('http-req');
                        
                        // 3. HTTP Request
                        setTimeout(() => {
                            packetsRef.current.push({
                                id: 'p3', edgeId: 'e-c-s', progress: 0, label: 'GET / HTTP/1.1',
                                onComplete: () => {
                                    setSimulationState('http-res');
                                    
                                    // 4. HTTP Response
                                    setTimeout(() => {
                                        packetsRef.current.push({
                                            id: 'p4', edgeId: 'e-s-c', progress: 0, label: '200 OK (HTML)',
                                            onComplete: () => {
                                                setSimulationState('done');
                                                updateClientData({ urlBar: '✅ Website Loaded!' });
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
      updateClientData({ urlBar: 'http://', resolvedIp: null });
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
      <div className="w-full md:w-96 bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 shrink-0 md:h-full overflow-y-auto">
          <h2 className="text-2xl font-black text-white tracking-tight mb-2">DNS & Networking</h2>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
              Before a browser can connect to a server, it needs an IP address. The Domain Name System (DNS) translates human-readable domains into machine IP addresses.
          </p>
          
          <div className="space-y-4 mb-8">
              <div className={`p-4 rounded-xl border ${simulationState === 'dns-req' || simulationState === 'dns-res' ? 'border-purple-500 bg-purple-500/10' : 'border-slate-800 bg-slate-900/50'} transition-colors`}>
                  <h4 className="font-bold text-sm text-white mb-1 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-800 text-xs flex items-center justify-center">1</span>
                      DNS Resolution
                  </h4>
                  <p className="text-xs text-slate-400">The browser asks a DNS server (like Google's 8.8.8.8) "What is the IP for example.com?"</p>
              </div>

              <div className={`p-4 rounded-xl border ${simulationState === 'http-req' || simulationState === 'http-res' ? 'border-blue-500 bg-blue-500/10' : 'border-slate-800 bg-slate-900/50'} transition-colors`}>
                  <h4 className="font-bold text-sm text-white mb-1 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-800 text-xs flex items-center justify-center">2</span>
                      HTTP Request
                  </h4>
                  <p className="text-xs text-slate-400">Armed with the IP (104.21.5.12), the browser connects to the Web Server and requests the webpage.</p>
              </div>
          </div>

          <div className="mt-auto space-y-3 pt-4 border-t border-slate-800">
              <button
                onClick={startSimulation}
                disabled={simulationState !== 'idle' && simulationState !== 'done'}
                className="w-full bg-cyan-500 text-black font-bold py-3 rounded-lg hover:bg-cyan-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {simulationState === 'idle' ? 'Visit example.com' : simulationState === 'done' ? 'Replay Animation' : 'Simulating...'}
              </button>
              
              {simulationState === 'done' && (
                  <button
                    onClick={resetSimulation}
                    className="w-full bg-transparent border border-slate-700 text-slate-300 font-bold py-3 rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    Reset
                  </button>
              )}
          </div>
      </div>

    </div>
  );
}
