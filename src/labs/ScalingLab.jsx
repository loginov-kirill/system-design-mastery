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
import { MonitorSmartphone, Server, ArrowUpCircle, CopyPlus, Cpu, MemoryStick } from 'lucide-react';

// --- Custom Nodes ---
const ClientNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: `2px solid #0ff`,
    borderRadius: '8px', padding: '12px', fontSize: '12px',
    boxShadow: `0 0 15px rgba(0, 255, 255, 0.2)`,
    fontFamily: 'monospace', textAlign: 'center', width: 120
  }}>
    <div className="flex justify-center mb-1 text-cyan-400">
        <MonitorSmartphone size={20} />
    </div>
    <div className="font-bold text-cyan-400 mb-1">Users</div>
    <div className="text-[9px] text-slate-400 bg-black/50 p-1 rounded truncate">
      {data.status || 'Idle'}
    </div>
    <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
  </div>
);

const ScalableServerNode = ({ data }) => {
  const isOverloaded = data.load >= data.maxLoad;
  const loadPercentage = Math.min((data.load / data.maxLoad) * 100, 100);
  const isLarge = data.size === 'large';
  
  let borderColor = isLarge ? '#a855f7' : '#3b82f6'; // Purple for vertical, Blue for base/horizontal
  if (loadPercentage > 70) borderColor = '#eab308'; // Warning
  if (isOverloaded) borderColor = '#ff0055'; // Critical

  return (
    <div style={{
      background: '#0a0f1e', color: '#fff', 
      border: `2px solid ${borderColor}`,
      borderRadius: '8px', 
      padding: isLarge ? '20px' : '12px', 
      width: isLarge ? 180 : 130, 
      fontSize: '12px',
      boxShadow: `0 0 ${isLarge ? '25px' : '15px'} ${borderColor}40`,
      fontFamily: 'monospace', textAlign: 'center',
      transform: isOverloaded ? `translate(${Math.random()*4-2}px, ${Math.random()*4-2}px)` : 'none',
      transition: 'all 0.3s ease-in-out'
    }}>
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
      <div className="flex justify-center mb-2" style={{ color: borderColor }}>
          <Server size={isLarge ? 32 : 20} />
      </div>
      <div className="font-bold mb-2 text-xs" style={{ color: borderColor }}>{data.label}</div>
      
      <div className="flex justify-around mb-2 text-[10px] text-slate-400">
          <div className="flex flex-col items-center gap-1">
              <Cpu size={12} />
              <span>{isLarge ? '16 Cores' : '4 Cores'}</span>
          </div>
          <div className="flex flex-col items-center gap-1">
              <MemoryStick size={12} />
              <span>{isLarge ? '64GB RAM' : '8GB RAM'}</span>
          </div>
      </div>

      <div className="w-full height-[4px] bg-slate-800 rounded overflow-hidden mt-1">
         <div style={{ height: '4px', width: `${loadPercentage}%`, background: borderColor, transition: 'width 0.2s' }} />
      </div>
      <div className="text-[9px] mt-1 text-slate-500">LOAD: {Math.floor(data.load)}/{data.maxLoad}</div>
      
      {data.isCrashed && (
          <div className="absolute inset-0 bg-red-500/20 backdrop-blur-sm rounded-lg flex items-center justify-center font-bold text-red-500 text-lg border-2 border-red-500 z-10">
              OFFLINE
          </div>
      )}
      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
    </div>
  );
};

const LbNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: `2px solid #10b981`,
    borderRadius: '50%', width: 80, height: 80, fontSize: '11px',
    display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
    boxShadow: `0 0 15px rgba(16, 185, 129, 0.3)`,
    fontFamily: 'monospace', textAlign: 'center'
  }}>
    <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
    <div className="font-bold text-emerald-400 mb-1">LB</div>
    <div className="text-[8px] text-slate-400">Round Robin</div>
    <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
  </div>
);


const nodeTypes = {
  client: ClientNode,
  server: ScalableServerNode,
  lb: LbNode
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

// Initial States
const baseNodes = [
  { id: 'client', type: 'client', data: { status: 'Idle' }, position: { x: 50, y: 250 } },
  { id: 'server-1', type: 'server', data: { label: 'Web Server', size: 'small', load: 0, maxLoad: 20, isCrashed: false }, position: { x: 400, y: 230 } },
];
const baseEdges = [
  { id: 'e-c-s', source: 'client', target: 'server-1', type: 'packetEdge', data: { color: '#0ff', packets: [] } },
];

export default function ScalingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(baseNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(baseEdges);
  
  const [scalingMode, setScalingMode] = useState('base'); // base, vertical, horizontal
  const [crashed, setCrashed] = useState(false);
  
  const packetsRef = useRef([]); 
  const requestRef = useRef();
  const packetIdCounter = useRef(0);
  const lbIndexRef = useRef(0);

  // System tick to drain load
  useEffect(() => {
    const drainInterval = setInterval(() => {
        if (crashed) return; // don't drain if crashed
        setNodes((nds) => 
           nds.map(node => {
               if (node.type === 'server' && node.data.load > 0) {
                   return { ...node, data: { ...node.data, load: Math.max(0, node.data.load - 1) } };
               }
               return node;
           })
        );
    }, 150);
    return () => clearInterval(drainInterval);
  }, [setNodes, crashed]);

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
            
            // Add load to target if it's a server
            if (p.target.startsWith('server-') && !crashed) {
                setNodes(nds => nds.map(n => {
                    if (n.id === p.target) {
                        const newLoad = (n.data.load || 0) + 4;
                        if (scalingMode !== 'horizontal' && newLoad >= n.data.maxLoad * 1.5) {
                            // If base or vertical and way overloaded -> Crash!
                             // setCrashed(true); // Let's trigger this manually for better UX
                        }
                        return { ...n, data: { ...n.data, load: Math.min(n.data.maxLoad * 1.2, newLoad) } };
                    }
                    return n;
                }));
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
  }, [setNodes, setEdges, scalingMode, crashed]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [animate]);


  const setMode = (mode) => {
      setScalingMode(mode);
      setCrashed(false);
      packetsRef.current = [];
      
      if (mode === 'base') {
          setNodes(baseNodes);
          setEdges(baseEdges);
      } else if (mode === 'vertical') {
          setNodes([
              { id: 'client', type: 'client', data: { status: 'Idle' }, position: { x: 50, y: 250 } },
              { id: 'server-1', type: 'server', data: { label: 'Web Server (Upgraded)', size: 'large', load: 0, maxLoad: 80, isCrashed: false }, position: { x: 380, y: 210 } },
          ]);
          setEdges([
              { id: 'e-c-s', source: 'client', target: 'server-1', type: 'packetEdge', data: { color: '#a855f7', packets: [] } },
          ]);
      } else if (mode === 'horizontal') {
          setNodes([
              { id: 'client', type: 'client', data: { status: 'Idle' }, position: { x: 20, y: 250 } },
              { id: 'lb', type: 'lb', data: {}, position: { x: 200, y: 250 } },
              { id: 'server-1', type: 'server', data: { label: 'Node 1', size: 'small', load: 0, maxLoad: 20, isCrashed: false }, position: { x: 380, y: 100 } },
              { id: 'server-2', type: 'server', data: { label: 'Node 2', size: 'small', load: 0, maxLoad: 20, isCrashed: false }, position: { x: 380, y: 250 } },
              { id: 'server-3', type: 'server', data: { label: 'Node 3', size: 'small', load: 0, maxLoad: 20, isCrashed: false }, position: { x: 380, y: 400 } },
          ]);
          setEdges([
              { id: 'e-c-lb', source: 'client', target: 'lb', type: 'packetEdge', data: { color: '#0ff', packets: [] } },
              { id: 'e-lb-s1', source: 'lb', target: 'server-1', type: 'packetEdge', data: { color: '#10b981', packets: [] } },
              { id: 'e-lb-s2', source: 'lb', target: 'server-2', type: 'packetEdge', data: { color: '#10b981', packets: [] } },
              { id: 'e-lb-s3', source: 'lb', target: 'server-3', type: 'packetEdge', data: { color: '#10b981', packets: [] } },
          ]);
      }
  };

  const simulateCrash = () => {
      setCrashed(true);
      if (scalingMode === 'horizontal') {
          // Crash only server 1
          setNodes(nds => nds.map(n => n.id === 'server-1' ? { ...n, data: { ...n.data, isCrashed: true, load: 0 } } : n));
      } else {
          // Crash the only server
          setNodes(nds => nds.map(n => n.id === 'server-1' ? { ...n, data: { ...n.data, isCrashed: true, load: 0 } } : n));
      }
      packetsRef.current = []; // Drop active packets
  };

  const recoverCrash = () => {
      setCrashed(false);
      setNodes(nds => nds.map(n => n.type === 'server' ? { ...n, data: { ...n.data, isCrashed: false, load: 0 } } : n));
  };

  const firePacket = () => {
      let color = scalingMode === 'vertical' ? '#a855f7' : '#0ff';
      
      if (scalingMode === 'horizontal') {
          // Client -> LB -> Server
          packetsRef.current.push({
              id: packetIdCounter.current++, edgeId: 'e-c-lb', progress: 0, color, target: 'lb', speed: 0.03,
              onComplete: () => {
                  let targetSvc;
                  if (crashed) {
                      // Skip server 1 if crashed
                      lbIndexRef.current = (lbIndexRef.current % 2) + 2; // 2 or 3
                      targetSvc = `server-${lbIndexRef.current}`;
                      lbIndexRef.current = lbIndexRef.current === 2 ? 3 : 2;
                  } else {
                      targetSvc = `server-${(lbIndexRef.current % 3) + 1}`;
                      lbIndexRef.current++;
                  }

                  packetsRef.current.push({
                      id: packetIdCounter.current++, edgeId: `e-lb-${targetSvc.split('-')[1]}`, progress: 0, color: '#10b981', target: targetSvc, speed: 0.03
                  });
              }
          });
      } else {
          // Client -> Server
          if (crashed) return; // Don't send if totally crashed
          packetsRef.current.push({
              id: packetIdCounter.current++, edgeId: 'e-c-s', progress: 0, color, target: 'server-1', speed: 0.02
          });
      }
  };

  const simulateTraffic = (amount = 1) => {
      setNodes(nds => nds.map(n => n.id === 'client' ? { ...n, data: { ...n.data, status: `Sending traffic...` } } : n));
      
      let count = 0;
      const interval = setInterval(() => {
          firePacket();
          count++;
          if (count >= amount) clearInterval(interval);
      }, 100);
      
      setTimeout(() => {
          setNodes(nds => nds.map(n => n.id === 'client' ? { ...n, data: { ...n.data, status: 'Idle' } } : n));
      }, (amount * 100) + 300);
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
          <h2 className="text-2xl font-black text-white tracking-tight mb-2">Scaling Strategies</h2>
          <p className="text-[13px] text-slate-400 mb-6 leading-relaxed">
              When a single server gets overwhelmed by traffic, you have two choices: buy a bigger machine (<strong>Vertical</strong>), or buy more small machines (<strong>Horizontal</strong>).
          </p>
          
          <div className="space-y-4 mb-6 flex-1">
              
              <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-xl flex flex-col gap-2">
                  <button onClick={() => simulateTraffic(1)} className="bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 py-2 rounded text-[12px] font-bold transition-colors">
                      Send 1 Request
                  </button>
                  <button onClick={() => simulateTraffic(15)} className="bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-400 border border-cyan-500/30 py-2 rounded text-[12px] font-bold transition-colors">
                      🔥 Spike Traffic
                  </button>
              </div>

              {scalingMode !== 'vertical' && scalingMode !== 'horizontal' && (
                  <div className="text-xs text-slate-500 text-center italic my-2">Your app is struggling. Pick a strategy:</div>
              )}

              <div className="grid grid-cols-2 gap-3">
                  <button 
                      onClick={() => setMode('vertical')}
                      className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl border ${scalingMode === 'vertical' ? 'border-purple-500 bg-purple-500/10' : 'border-slate-800 bg-slate-900/50 hover:bg-slate-800'} transition-all`}
                  >
                      <ArrowUpCircle className={scalingMode === 'vertical' ? 'text-purple-400' : 'text-slate-500'} />
                      <span className={`font-bold text-xs ${scalingMode === 'vertical' ? 'text-purple-400' : 'text-slate-400'}`}>Scale Vertically<br/>(Scale Up)</span>
                  </button>

                  <button 
                      onClick={() => setMode('horizontal')}
                      className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl border ${scalingMode === 'horizontal' ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-800 bg-slate-900/50 hover:bg-slate-800'} transition-all`}
                  >
                      <CopyPlus className={scalingMode === 'horizontal' ? 'text-emerald-400' : 'text-slate-500'} />
                      <span className={`font-bold text-xs ${scalingMode === 'horizontal' ? 'text-emerald-400' : 'text-slate-400'}`}>Scale Horizontally<br/>(Scale Out)</span>
                  </button>
              </div>

              {scalingMode === 'vertical' && (
                  <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded text-xs text-purple-200">
                      <strong>Pros:</strong> No code changes, easy to implement.<br/>
                      <strong>Cons:</strong> Hardware limits, expensive, and still a Single Point of Failure (SPOF).
                  </div>
              )}

              {scalingMode === 'horizontal' && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded text-xs text-emerald-200">
                      <strong>Pros:</strong> Infinite scaling, redundancy, cheaper commodity hardware.<br/>
                      <strong>Cons:</strong> Requires load balancing, complex data consistency, distributed system issues.
                  </div>
              )}

              <div className="pt-4 border-t border-slate-800 mt-4">
                  <h4 className="font-bold text-xs text-white mb-2">High Availability Test</h4>
                  {crashed ? (
                      <button onClick={recoverCrash} className="w-full bg-emerald-500 text-black py-2 rounded text-xs font-bold hover:bg-emerald-400 transition-colors">
                          Restart Server
                      </button>
                  ) : (
                      <button onClick={simulateCrash} className="w-full bg-red-500/20 text-red-400 border border-red-500/50 py-2 rounded text-xs font-bold hover:bg-red-500/40 transition-colors">
                          Simulate Server Crash
                      </button>
                  )}
                  {crashed && scalingMode !== 'horizontal' && (
                      <p className="text-[10px] text-red-400 mt-2 text-center">System is completely offline. Single point of failure!</p>
                  )}
                  {crashed && scalingMode === 'horizontal' && (
                      <p className="text-[10px] text-emerald-400 mt-2 text-center">Node 1 died, but the LB routes around it. System stays online!</p>
                  )}
              </div>

          </div>

          <div className="mt-auto pt-4">
              <button
                onClick={() => setMode('base')}
                className="w-full bg-transparent border border-slate-700 text-slate-400 text-xs font-bold py-2 rounded-lg hover:bg-slate-800 hover:text-white transition-colors"
              >
                Reset to Base State
              </button>
          </div>
      </div>

    </div>
  );
}
