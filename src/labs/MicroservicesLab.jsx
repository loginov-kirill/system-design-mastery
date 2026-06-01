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
import { MonitorSmartphone, Database, Server, LayoutTemplate, Blocks, ArrowRightLeft } from 'lucide-react';

// --- Custom Nodes ---
const ClientNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: `2px solid #0ff`,
    borderRadius: '8px', padding: '12px', fontSize: '12px',
    boxShadow: `0 0 15px rgba(0, 255, 255, 0.2)`,
    fontFamily: 'monospace', textAlign: 'center', width: 120,
    transition: 'all 0.3s'
  }}>
    <div className="flex justify-center mb-1 text-cyan-400">
        <MonitorSmartphone size={20} />
    </div>
    <div className="font-bold text-cyan-400 mb-1">Client</div>
    <div className="text-[9px] text-slate-400 bg-black/50 p-1 rounded truncate">
      {data.status || 'Idle'}
    </div>
    <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
  </div>
);

const MonolithNode = ({ data }) => {
  const isOverloaded = data.load > 80;
  return (
    <div style={{
      background: '#0a0f1e', color: '#fff', 
      border: `2px solid ${isOverloaded ? '#ff0055' : '#eab308'}`,
      borderRadius: '12px', padding: '16px', width: 180, fontSize: '12px',
      boxShadow: `0 0 20px ${isOverloaded ? 'rgba(255, 0, 85, 0.4)' : 'rgba(234, 179, 8, 0.2)'}`,
      fontFamily: 'monospace', textAlign: 'center',
      transform: isOverloaded ? `translate(${Math.random()*4-2}px, ${Math.random()*4-2}px)` : 'none',
      transition: 'border-color 0.3s, box-shadow 0.3s'
    }}>
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
      <div className="flex justify-center mb-2 text-yellow-400">
          <LayoutTemplate size={28} />
      </div>
      <div className="font-bold text-yellow-400 mb-3 text-sm">Monolith App</div>
      
      <div className="flex flex-col gap-1 mb-3">
          <div className="bg-slate-800/50 border border-slate-700 p-1 text-[10px] rounded">Auth Module</div>
          <div className="bg-slate-800/50 border border-slate-700 p-1 text-[10px] rounded">Billing Module</div>
          <div className="bg-slate-800/50 border border-slate-700 p-1 text-[10px] rounded">Order Module</div>
      </div>

      {/* Load Bar */}
      <div className="w-full height-[4px] bg-slate-800 rounded overflow-hidden mt-2">
         <div style={{ height: '4px', width: `${data.load || 0}%`, background: isOverloaded ? '#ff0055' : '#eab308', transition: 'width 0.2s' }} />
      </div>

      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
    </div>
  );
};

const GatewayNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: `2px solid #a855f7`,
    borderRadius: '8px', padding: '12px', width: 130, fontSize: '12px',
    boxShadow: `0 0 15px rgba(168, 85, 247, 0.3)`,
    fontFamily: 'monospace', textAlign: 'center'
  }}>
    <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
    <div className="flex justify-center mb-1 text-purple-400">
        <ArrowRightLeft size={20} />
    </div>
    <div className="font-bold text-purple-400 text-xs">API Gateway</div>
    <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
  </div>
);

const ServiceNode = ({ data }) => {
  const isOverloaded = data.load > 80;
  return (
    <div style={{
      background: '#0a0f1e', color: '#fff', 
      border: `2px solid ${isOverloaded ? '#ff0055' : data.color || '#3b82f6'}`,
      borderRadius: '8px', padding: '10px', width: 130, fontSize: '12px',
      boxShadow: `0 0 15px ${isOverloaded ? 'rgba(255,0,85,0.4)' : (data.color || '#3b82f6') + '40'}`,
      fontFamily: 'monospace', textAlign: 'center',
      transform: isOverloaded ? `translate(${Math.random()*2-1}px, ${Math.random()*2-1}px)` : 'none',
      transition: 'all 0.3s'
    }}>
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
      <div className="flex justify-center mb-1" style={{ color: data.color || '#3b82f6' }}>
          <Blocks size={18} />
      </div>
      <div className="font-bold mb-1 text-[11px]" style={{ color: data.color || '#3b82f6' }}>{data.label}</div>
      <div className="w-full height-[3px] bg-slate-800 rounded overflow-hidden mt-1">
         <div style={{ height: '3px', width: `${data.load || 0}%`, background: isOverloaded ? '#ff0055' : data.color || '#3b82f6', transition: 'width 0.2s' }} />
      </div>
      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
    </div>
  );
};

const DbNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: `2px solid ${data.color || '#10b981'}`,
    borderRadius: '8px', padding: '10px', width: 90, fontSize: '10px',
    boxShadow: `0 0 15px ${data.color || 'rgba(16, 185, 129, 0.2)'}`,
    fontFamily: 'monospace', textAlign: 'center'
  }}>
    <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
    <div className="flex justify-center mb-1" style={{ color: data.color || '#10b981' }}>
        <Database size={16} />
    </div>
    <div className="font-bold" style={{ color: data.color || '#10b981' }}>{data.label}</div>
  </div>
);

const nodeTypes = {
  client: ClientNode,
  monolith: MonolithNode,
  gateway: GatewayNode,
  service: ServiceNode,
  db: DbNode
};

// --- Custom Edge ---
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
        style={{ ...style, strokeWidth: 2, stroke: data.color || '#475569', opacity: 0.3 }}
      />
      
      {data?.packets?.map((packet) => {
         const currentX = sourceX + (targetX - sourceX) * packet.progress;
         const currentY = sourceY + (targetY - sourceY) * packet.progress;
         
         return (
            <g key={packet.id} style={{ transition: 'none' }}>
                <circle
                    cx={currentX} cy={currentY} r={4} fill="#fff"
                    style={{ filter: `drop-shadow(0px 0px 8px ${packet.color || '#0ff'})` }}
                />
            </g>
         );
      })}
    </>
  );
};

const edgeTypes = {
  packetEdge: PacketEdge,
};

// Initial State (Monolith)
const monolithNodes = [
  { id: 'client', type: 'client', data: { status: 'Idle' }, position: { x: 50, y: 250 } },
  { id: 'monolith', type: 'monolith', data: { load: 0 }, position: { x: 300, y: 190 } },
  { id: 'db-main', type: 'db', data: { label: 'Giant DB', color: '#eab308' }, position: { x: 580, y: 240 } },
];
const monolithEdges = [
  { id: 'e-c-m', source: 'client', target: 'monolith', type: 'packetEdge', data: { color: '#0ff', packets: [] } },
  { id: 'e-m-d', source: 'monolith', target: 'db-main', type: 'packetEdge', data: { color: '#eab308', packets: [] } },
];

export default function MicroservicesLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(monolithNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(monolithEdges);
  
  const [isMicroservices, setIsMicroservices] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  
  const packetsRef = useRef([]); 
  const requestRef = useRef();
  const packetIdCounter = useRef(0);

  // System tick to drain load
  useEffect(() => {
    const drainInterval = setInterval(() => {
        setNodes((nds) => 
           nds.map(node => {
               if ((node.type === 'monolith' || node.type === 'service') && node.data.load > 0) {
                   return { ...node, data: { ...node.data, load: Math.max(0, node.data.load - 2) } };
               }
               return node;
           })
        );
    }, 100);
    return () => clearInterval(drainInterval);
  }, [setNodes]);

  // Animation Loop
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
        const p = packetsRef.current[i];
        p.progress += p.speed || 0.02; 
        
        if (p.progress >= 1) {
            stateChanged = true;
            if (p.onComplete) p.onComplete();
            
            // Add load to target
            setNodes(nds => nds.map(n => {
                if (n.id === p.target && (n.type === 'monolith' || n.type === 'service')) {
                    return { ...n, data: { ...n.data, load: Math.min(100, (n.data.load || 0) + 15) } };
                }
                return n;
            }));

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

  const migrateToMicroservices = () => {
      setIsMicroservices(true);
      packetsRef.current = [];
      
      const msNodes = [
          { id: 'client', type: 'client', data: { status: 'Idle' }, position: { x: 20, y: 250 } },
          { id: 'gateway', type: 'gateway', data: {}, position: { x: 200, y: 250 } },
          
          { id: 'auth-svc', type: 'service', data: { label: 'Auth Service', color: '#f43f5e', load: 0 }, position: { x: 400, y: 80 } },
          { id: 'order-svc', type: 'service', data: { label: 'Order Service', color: '#3b82f6', load: 0 }, position: { x: 400, y: 250 } },
          { id: 'bill-svc', type: 'service', data: { label: 'Billing Service', color: '#10b981', load: 0 }, position: { x: 400, y: 420 } },
          
          { id: 'db-auth', type: 'db', data: { label: 'Auth DB', color: '#f43f5e' }, position: { x: 600, y: 85 } },
          { id: 'db-order', type: 'db', data: { label: 'Order DB', color: '#3b82f6' }, position: { x: 600, y: 255 } },
          { id: 'db-bill', type: 'db', data: { label: 'Billing DB', color: '#10b981' }, position: { x: 600, y: 425 } },
      ];

      const msEdges = [
          { id: 'e-c-gw', source: 'client', target: 'gateway', type: 'packetEdge', data: { color: '#a855f7', packets: [] } },
          
          { id: 'e-gw-auth', source: 'gateway', target: 'auth-svc', type: 'packetEdge', data: { color: '#f43f5e', packets: [] } },
          { id: 'e-gw-order', source: 'gateway', target: 'order-svc', type: 'packetEdge', data: { color: '#3b82f6', packets: [] } },
          { id: 'e-gw-bill', source: 'gateway', target: 'bill-svc', type: 'packetEdge', data: { color: '#10b981', packets: [] } },
          
          { id: 'e-auth-db', source: 'auth-svc', target: 'db-auth', type: 'packetEdge', data: { color: '#f43f5e', packets: [] } },
          { id: 'e-order-db', source: 'order-svc', target: 'db-order', type: 'packetEdge', data: { color: '#3b82f6', packets: [] } },
          { id: 'e-bill-db', source: 'bill-svc', target: 'db-bill', type: 'packetEdge', data: { color: '#10b981', packets: [] } },
      ];
      
      setNodes(msNodes);
      setEdges(msEdges);
  };

  const resetToMonolith = () => {
      setIsMicroservices(false);
      packetsRef.current = [];
      setNodes(monolithNodes);
      setEdges(monolithEdges);
  };

  const firePacket = (type, targetNode, targetDb, color, edge1, edge2, edge3) => {
      // client -> monolith / gateway
      packetsRef.current.push({
          id: packetIdCounter.current++, edgeId: edge1, progress: 0, color, target: isMicroservices ? 'gateway' : 'monolith',
          onComplete: () => {
              // gateway -> service (or monolith -> db)
              packetsRef.current.push({
                  id: packetIdCounter.current++, edgeId: edge2, progress: 0, color, target: targetNode,
                  onComplete: () => {
                      if (edge3) {
                          // service -> db
                          packetsRef.current.push({
                              id: packetIdCounter.current++, edgeId: edge3, progress: 0, color, target: targetDb
                          });
                      }
                  }
              });
          }
      });
  };

  const simulateTraffic = (type) => {
      setNodes(nds => nds.map(n => n.id === 'client' ? { ...n, data: { ...n.data, status: `Sending ${type} req...` } } : n));
      
      if (!isMicroservices) {
          let color = type === 'Auth' ? '#f43f5e' : type === 'Order' ? '#3b82f6' : '#10b981';
          firePacket(type, 'monolith', 'db-main', color, 'e-c-m', 'e-m-d', null);
      } else {
          let svc = type === 'Auth' ? 'auth-svc' : type === 'Order' ? 'order-svc' : 'bill-svc';
          let db = type === 'Auth' ? 'db-auth' : type === 'Order' ? 'db-order' : 'db-bill';
          let color = type === 'Auth' ? '#f43f5e' : type === 'Order' ? '#3b82f6' : '#10b981';
          let edge2 = `e-gw-${svc.replace('-svc', '')}`;
          let edge3 = `e-${svc.replace('-svc', '')}-db`;
          
          firePacket(type, svc, db, color, 'e-c-gw', edge2, edge3);
      }
      
      setTimeout(() => {
          setNodes(nds => nds.map(n => n.id === 'client' ? { ...n, data: { ...n.data, status: 'Idle' } } : n));
      }, 500);
  };

  const simulateBurst = () => {
      let count = 0;
      const interval = setInterval(() => {
          const types = ['Auth', 'Order', 'Billing'];
          const randType = types[Math.floor(Math.random() * types.length)];
          simulateTraffic(randType);
          count++;
          if (count > 20) clearInterval(interval);
      }, 150);
  };

  return (
    <div className="w-full h-full bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
      
      {/* Interactive Canvas Area */}
      <div className="flex-1 relative order-2 md:order-1 h-[50vh] md:h-full">
          <ReactFlow
            nodes={nodes} edges={edges}
            nodeTypes={nodeTypes} edgeTypes={edgeTypes}
            onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
            fitView fitViewOptions={{ padding: 0.15 }}
            className="bg-[#050510]"
            nodesDraggable={false} panOnDrag={true} zoomOnScroll={true}
          >
            <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
          </ReactFlow>
      </div>

      {/* Educational Info Panel */}
      <div className="w-full md:w-[400px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 shrink-0 md:h-full overflow-y-auto custom-scrollbar">
          <h2 className="text-2xl font-black text-white tracking-tight mb-2">Monolith to Microservices</h2>
          <p className="text-[13px] text-slate-400 mb-6 leading-relaxed">
              Explore the evolution of backend architecture. A <strong>Monolith</strong> bundles all logic into one deployable unit. <strong>Microservices</strong> split logic into small, independent services.
          </p>
          
          <div className="space-y-3 mb-6 flex-1">
              
              <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => simulateTraffic('Auth')} className="bg-rose-500/20 hover:bg-rose-500/40 text-rose-400 border border-rose-500/30 py-2 rounded text-[11px] font-bold transition-colors">
                      Send Auth
                  </button>
                  <button onClick={() => simulateTraffic('Order')} className="bg-blue-500/20 hover:bg-blue-500/40 text-blue-400 border border-blue-500/30 py-2 rounded text-[11px] font-bold transition-colors">
                      Send Order
                  </button>
                  <button onClick={() => simulateTraffic('Billing')} className="bg-emerald-500/20 hover:bg-emerald-500/40 text-emerald-400 border border-emerald-500/30 py-2 rounded text-[11px] font-bold transition-colors">
                      Send Billing
                  </button>
              </div>

              <button onClick={simulateBurst} className="w-full bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 py-3 rounded-lg text-sm font-bold transition-colors mb-4">
                  🔥 Simulate Traffic Burst
              </button>

              {!isMicroservices ? (
                <div className="p-4 rounded-xl border border-yellow-500/30 bg-yellow-500/5 mt-4">
                    <h4 className="font-bold text-sm text-yellow-400 mb-2">The Monolith Problem</h4>
                    <p className="text-xs text-slate-300 mb-3">Notice how <em>all</em> traffic hits the exact same node and database. If the Billing module crashes or spikes in traffic, the entire Auth and Order systems go down with it.</p>
                    <button
                        onClick={migrateToMicroservices}
                        className="w-full bg-cyan-500 text-black font-bold py-2 rounded shadow-[0_0_15px_rgba(0,255,255,0.3)] hover:shadow-[0_0_25px_rgba(0,255,255,0.5)] transition-all"
                    >
                        Deconstruct to Microservices
                    </button>
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-cyan-500/30 bg-cyan-500/5 mt-4">
                    <h4 className="font-bold text-sm text-cyan-400 mb-2">The Microservices Solution</h4>
                    <p className="text-xs text-slate-300 mb-3">An <strong>API Gateway</strong> now routes traffic to isolated services. Each service scales independently and manages its own database schema. If Billing goes down, Auth still works!</p>
                    <button
                        onClick={resetToMonolith}
                        className="w-full bg-transparent text-slate-400 border border-slate-700 font-bold py-2 rounded hover:bg-slate-800 hover:text-white transition-all"
                    >
                        Revert to Monolith
                    </button>
                </div>
              )}
          </div>

      </div>

    </div>
  );
}
