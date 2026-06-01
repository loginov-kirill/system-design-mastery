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

// --- Custom Nodes (Made slightly more compact for mobile) ---
const ClientNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: '2px solid #0ff',
    borderRadius: '20px', padding: '8px 16px', fontSize: '12px',
    boxShadow: '0 0 15px rgba(0, 255, 255, 0.4)',
    fontFamily: 'monospace', textAlign: 'center'
  }}>
    {data.label}
    <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
  </div>
);

const ProxyNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: '2px solid #0ff',
    borderRadius: '50%', width: 70, height: 70, fontSize: '12px',
    display: 'flex', justifyContent: 'center', alignItems: 'center',
    boxShadow: '0 0 15px rgba(0, 255, 255, 0.4)',
    fontFamily: 'monospace', textAlign: 'center'
  }}>
    <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
    {data.label}
    <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
  </div>
);

const ServerNode = ({ data }) => {
  const isOverloaded = data.load >= data.maxLoad;
  const loadPercentage = Math.min((data.load / data.maxLoad) * 100, 100);
  
  let borderColor = '#0ff';
  if (loadPercentage > 60) borderColor = '#ffaa00';
  if (isOverloaded) borderColor = '#ff0055';

  return (
    <div style={{
      background: '#0a0f1e', color: '#fff', 
      border: `2px solid ${borderColor}`,
      borderRadius: '5px', padding: '12px', width: 110, fontSize: '12px',
      boxShadow: `0 0 15px ${borderColor}80`,
      fontFamily: 'monospace', textAlign: 'center',
      position: 'relative',
      transform: isOverloaded ? `translate(${Math.random()*4-2}px, ${Math.random()*4-2}px)` : 'none',
      transition: 'border-color 0.3s, box-shadow 0.3s'
    }}>
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
      <div className="truncate">{data.label}</div>
      
      {/* Load Bar */}
      <div style={{ marginTop: '8px', width: '100%', height: '5px', background: '#222', borderRadius: '3px', overflow: 'hidden' }}>
         <div style={{ 
            height: '100%', 
            width: `${loadPercentage}%`, 
            background: borderColor,
            transition: 'width 0.2s'
         }} />
      </div>
      <div style={{ fontSize: '9px', marginTop: '4px', color: '#888' }}>
        LOAD: {Math.floor(data.load)} / {data.maxLoad}
      </div>
    </div>
  );
};

const nodeTypes = {
  client: ClientNode,
  proxy: ProxyNode,
  server: ServerNode,
};

// --- Custom Edge with Flying Packet ---
const PacketEdge = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  style = {},
  data
}) => {
  const [edgePath] = getStraightPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
  });
  
  return (
    <>
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        style={{ ...style, strokeWidth: 2, stroke: '#0ff', opacity: 0.3 }}
      />
      
      {/* Render flying packets */}
      {data?.packets?.map((packet) => {
         const currentX = sourceX + (targetX - sourceX) * packet.progress;
         const currentY = sourceY + (targetY - sourceY) * packet.progress;
         
         const packetColor = packet.isError ? '#ff0055' : '#ffffff';
         const glowColor = packet.isError ? 'rgba(255, 0, 85, 0.8)' : 'rgba(0, 255, 255, 0.8)';

         return (
             <circle
                key={packet.id}
                cx={currentX}
                cy={currentY}
                r={4}
                fill={packetColor}
                style={{ 
                    filter: `drop-shadow(0px 0px 6px ${glowColor})`,
                }}
             />
         );
      })}
    </>
  );
};

const edgeTypes = {
  packetEdge: PacketEdge,
};

// Coordinates brought much closer together to fit perfectly on mobile screens
const initialNodes = [
  { id: 'client', type: 'client', data: { label: 'INTERNET' }, position: { x: 0, y: 150 } },
  { id: 'server-1', type: 'server', data: { label: 'NODE-01', load: 0, maxLoad: 10 }, position: { x: 220, y: 150 } },
];

const initialEdges = [
  { id: 'e-c-s1', source: 'client', target: 'server-1', type: 'packetEdge', data: { packets: [] } },
];

const LoadBalancerDemo = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  const [isEvolved, setIsEvolved] = useState(false);
  const [errorCount, setErrorCount] = useState(0);
  
  const packetsRef = useRef([]); 
  const requestRef = useRef();
  const lbIndexRef = useRef(0);
  const packetIdCounter = useRef(0);

  // System tick to drain load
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

  // Main animation loop for packets
  const animate = useCallback(() => {
    let stateChanged = false;
    let newErrors = 0;

    const currentPackets = packetsRef.current;
    const activePackets = [];

    for (let i = 0; i < currentPackets.length; i++) {
        const p = currentPackets[i];
        p.progress += 0.02; // Packet Speed
        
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
      { id: 'client', type: 'client', data: { label: 'INTERNET' }, position: { x: 0, y: 150 } },
      { id: 'proxy', type: 'proxy', data: { label: 'PROXY' }, position: { x: 120, y: 150 } },
      { id: 'server-1', type: 'server', data: { label: 'NODE-01', load: 0, maxLoad: 10 }, position: { x: 250, y: 30 } },
      { id: 'server-2', type: 'server', data: { label: 'NODE-02', load: 0, maxLoad: 10 }, position: { x: 250, y: 150 } },
      { id: 'server-3', type: 'server', data: { label: 'NODE-03', load: 0, maxLoad: 10 }, position: { x: 250, y: 270 } },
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
    <div className="w-full h-full bg-[#050510] text-white font-sans overflow-hidden relative">
      
      {/* UI Overlay - Using Flex Column for Mobile, tracking height */}
      <div className="absolute top-0 left-0 w-full h-full z-10 p-3 lg:p-6 pointer-events-none flex flex-col justify-between">
        
        {/* Responsive Header */}
        <header className="bg-[#0a0f1e]/85 backdrop-blur-md border-b border-cyan-500/20 rounded-xl p-4 lg:p-6 flex flex-col md:flex-row justify-between items-center shadow-[0_0_30px_rgba(0,255,255,0.05)] pointer-events-auto gap-4 md:gap-0">
          
          <div className="text-center md:text-left w-full md:w-auto">
            <h1 className="text-xl md:text-3xl font-black tracking-tighter">
              SYS<span className="text-cyan-400 drop-shadow-[0_0_10px_rgba(0,255,255,0.8)]">.ARCH</span> <span className="text-sm md:text-xl font-normal text-slate-500">// v2.0</span>
            </h1>
            <p className="text-[10px] md:text-xs tracking-widest text-cyan-500/70 mt-1 uppercase font-bold">
              MODE: {isEvolved ? 'HORIZONTAL_SCALING' : 'BOTTLENECK'}
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3 md:gap-6 w-full md:w-auto justify-center md:justify-end">
            
            {/* Packet Loss Counter */}
            <div className="flex items-center bg-black/40 px-3 py-1.5 md:px-4 md:py-2 rounded-lg border border-slate-800">
              <div className="text-right">
                <div className="text-[8px] md:text-[10px] text-slate-500 uppercase tracking-widest">Packet Loss</div>
                <div className="text-lg md:text-3xl font-mono text-[#ff0055] drop-shadow-[0_0_10px_rgba(255,0,85,0.8)] font-black leading-none">
                  {errorCount}
                </div>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={() => simulateTraffic(1)}
                className="bg-gradient-to-br from-[#0a0f1e] to-[#002233] border border-cyan-400 text-cyan-400 shadow-[0_0_10px_rgba(0,255,255,0.3)] hover:bg-cyan-400 hover:text-black transition-all px-3 py-2 md:px-5 md:py-2.5 rounded text-[10px] md:text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Send Data
              </button>
              <button
                onClick={() => simulateTraffic(25)}
                className="bg-gradient-to-br from-[#0a0f1e] to-[#330011] border border-[#ff0055] text-[#ff0055] shadow-[0_0_10px_rgba(255,0,85,0.3)] hover:bg-[#ff0055] hover:text-white transition-all px-3 py-2 md:px-5 md:py-2.5 rounded text-[10px] md:text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                DDOS Spike
              </button>
              {!isEvolved && (
                <button
                  onClick={evolveArchitecture}
                  className="bg-cyan-400 text-black px-4 py-2 md:px-6 md:py-2.5 rounded text-[10px] md:text-xs font-black uppercase tracking-widest hover:bg-white hover:shadow-[0_0_20px_#fff] transition-all cursor-pointer"
                >
                  Deploy Proxy
                </button>
              )}
            </div>
            
          </div>
        </header>
        
        {/* Info Panel - repositioned to bottom for mobile */}
        <div className={`mt-auto mb-2 md:mb-6 md:ml-auto md:mr-0 bg-[#0a0f1e]/85 backdrop-blur-md border border-cyan-500/20 w-full md:w-96 rounded-xl p-4 md:p-6 shadow-[0_0_30px_rgba(0,255,255,0.05)] transition-opacity duration-1000 ${isEvolved ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
            <h3 className="text-cyan-400 font-black tracking-widest text-xs md:text-sm mb-2">REVERSE PROXY DEPLOYED</h3>
            <p className="text-[10px] md:text-sm text-slate-300 leading-relaxed mb-2 md:mb-3">
                A <strong>Reverse Proxy</strong> (Load Balancer) sits in front of your web servers. It intercepts all incoming requests from the internet before they reach your backend.
            </p>
            <ul className="text-[9px] md:text-xs text-slate-400 space-y-1 md:space-y-2 list-disc pl-4 marker:text-cyan-500">
                <li><strong className="text-white">Distribution:</strong> Prevents single server overheating by routing traffic using algorithms like Round Robin.</li>
            </ul>
        </div>
      </div>

      {/* React Flow Canvas */}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        fitViewOptions={{ padding: 0.3 }} // Ensures padding around the graph on small screens
        className="bg-[#050510]"
        nodesDraggable={true} // Enabled dragging so users can move nodes if they get hidden by UI
        zoomOnScroll={true}
        zoomOnPinch={true}
        panOnDrag={true}
      >
        <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.15 }} />
      </ReactFlow>
    </div>
  );
};

export default LoadBalancerDemo;
