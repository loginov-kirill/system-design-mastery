import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';

const initialNodes = [
  { id: 'client', type: 'client', data: { status: 'USER' }, position: { x: 50, y: 150 } },
  { id: 'lb', type: 'proxy', data: { label: 'LOAD BALANCER', color: '#10b981' }, position: { x: 250, y: 150 } },
  { id: 'app-1', type: 'server', data: { label: 'API-NODE-1', load: 0, maxLoad: 10, color: '#3b82f6' }, position: { x: 450, y: 50 } },
  { id: 'app-2', type: 'server', data: { label: 'API-NODE-2', load: 0, maxLoad: 10, color: '#3b82f6' }, position: { x: 450, y: 250 } },
  { id: 'cache', type: 'db', data: { label: 'REDIS CACHE', color: '#f59e0b' }, position: { x: 700, y: 50 } },
  { id: 'db', type: 'db', data: { label: 'DB (POSTGRES)', color: '#a855f7' }, position: { x: 700, y: 250 } },
];

const initialEdges = [
  { id: 'e-c-lb', source: 'client', target: 'lb', type: 'packetEdge', data: { packets: [] } },
  { id: 'e-lb-a1', source: 'lb', target: 'app-1', type: 'packetEdge', data: { packets: [] } },
  { id: 'e-lb-a2', source: 'lb', target: 'app-2', type: 'packetEdge', data: { packets: [] } },
  { id: 'e-a1-cache', source: 'app-1', target: 'cache', type: 'packetEdge', data: { packets: [] } },
  { id: 'e-a2-cache', source: 'app-2', target: 'cache', type: 'packetEdge', data: { packets: [] } },
  { id: 'e-a1-db', source: 'app-1', target: 'db', type: 'packetEdge', data: { packets: [] } },
  { id: 'e-a2-db', source: 'app-2', target: 'db', type: 'packetEdge', data: { packets: [] } },
];

const UrlShortenerLab = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  const [metrics, setMetrics] = useState({ urlsCreated: 0, cacheHits: 0, cacheMisses: 0 });
  const [infoText, setInfoText] = useState("Waiting for request...");
  
  const packetsRef = useRef([]); 
  const requestRef = useRef();
  const packetIdCounter = useRef(0);
  const roundRobinRef = useRef(0);

  // Drain load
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
    const newMetrics = { ...metrics };
    let metricsChanged = false;

    for (let i = 0; i < packetsRef.current.length; i++) {
        const p = packetsRef.current[i];
        p.progress += p.speed || 0.02; 
        
        if (p.progress >= 1) {
            stateChanged = true;
            
            if (p.step === 'to-lb') {
                const targetApp = roundRobinRef.current % 2 === 0 ? 'app-1' : 'app-2';
                roundRobinRef.current++;
                
                setNodes(nds => nds.map(n => n.id === targetApp ? { ...n, data: { ...n.data, load: n.data.load + 2 } } : n));
                
                activePackets.push({
                    ...p,
                    id: packetIdCounter.current++,
                    step: 'to-app',
                    targetApp: targetApp,
                    edgeId: `e-lb-${targetApp}`,
                    progress: 0,
                });
            } else if (p.step === 'to-app') {
                if (p.reqType === 'shorten') {
                    // Send directly to DB to save
                    activePackets.push({
                        ...p,
                        id: packetIdCounter.current++,
                        step: 'to-db',
                        edgeId: `e-${p.targetApp}-db`,
                        progress: 0,
                        label: 'Save URL'
                    });
                } else if (p.reqType === 'resolve') {
                    // Check cache first
                    activePackets.push({
                        ...p,
                        id: packetIdCounter.current++,
                        step: 'to-cache',
                        edgeId: `e-${p.targetApp}-cache`,
                        progress: 0,
                        label: 'Check Cache'
                    });
                }
            } else if (p.step === 'to-db') {
                 if (p.reqType === 'shorten') {
                     metricsChanged = true;
                     newMetrics.urlsCreated++;
                 } else if (p.reqType === 'resolve') {
                     // Was a cache miss, went to DB
                     metricsChanged = true;
                     newMetrics.cacheMisses++;
                 }
                 // Return packet logic could go here, but omitted for simplicity
            } else if (p.step === 'to-cache') {
                 const isHit = Math.random() > 0.5; // 50% chance hit
                 if (isHit) {
                     metricsChanged = true;
                     newMetrics.cacheHits++;
                 } else {
                     // Miss! Go to DB
                     activePackets.push({
                        ...p,
                        id: packetIdCounter.current++,
                        step: 'to-db',
                        edgeId: `e-${p.targetApp}-db`,
                        progress: 0,
                        label: 'Cache Miss -> DB'
                    });
                 }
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

  const triggerShorten = () => {
      setInfoText("Creating short URL. Hashing logic runs on API servers, data is saved to DB.");
      packetsRef.current.push({
          id: packetIdCounter.current++,
          reqType: 'shorten',
          step: 'to-lb',
          edgeId: 'e-c-lb',
          progress: 0,
          speed: 0.02,
          color: '#0ff',
          label: 'POST /api/v1/data/shorten'
      });
  };

  const triggerResolve = () => {
      setInfoText("Resolving short URL. Checking Cache first to avoid DB hit.");
      packetsRef.current.push({
          id: packetIdCounter.current++,
          reqType: 'resolve',
          step: 'to-lb',
          edgeId: 'e-c-lb',
          progress: 0,
          speed: 0.02,
          color: '#f59e0b',
          label: 'GET /ty3aX'
      });
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative">
      <div className="absolute top-0 left-0 w-full h-full z-10 p-3 lg:p-6 pointer-events-none flex flex-col justify-between">
        
        <header className="bg-[#0a0f1e]/85 backdrop-blur-md border-b border-cyan-500/20 rounded-xl p-4 lg:p-6 flex flex-col md:flex-row justify-between items-center shadow-[0_0_30px_rgba(0,255,255,0.05)] pointer-events-auto gap-4 md:gap-0">
          <div className="text-center md:text-left w-full md:w-auto">
            <h1 className="text-xl md:text-3xl font-black tracking-tighter">
              SYS<span className="text-cyan-400 drop-shadow-[0_0_10px_rgba(0,255,255,0.8)]">.CASE</span>
            </h1>
            <p className="text-[10px] md:text-xs tracking-widest text-cyan-500/70 mt-1 uppercase font-bold">
              SYSTEM: URL SHORTENER
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3 md:gap-6 w-full md:w-auto justify-center md:justify-end">
            <div className="flex gap-2 text-[10px] md:text-xs font-mono bg-black/40 px-3 py-1.5 md:px-4 md:py-2 rounded-lg border border-slate-800">
                <div className="text-center px-2 border-r border-slate-700">
                    <div className="text-slate-500">URLS CREATED</div>
                    <div className="text-cyan-400 font-bold text-sm md:text-lg">{metrics.urlsCreated}</div>
                </div>
                <div className="text-center px-2 border-r border-slate-700">
                    <div className="text-slate-500">CACHE HITS</div>
                    <div className="text-emerald-400 font-bold text-sm md:text-lg">{metrics.cacheHits}</div>
                </div>
                <div className="text-center px-2">
                    <div className="text-slate-500">CACHE MISSES</div>
                    <div className="text-rose-400 font-bold text-sm md:text-lg">{metrics.cacheMisses}</div>
                </div>
            </div>
            
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={triggerShorten}
                className="bg-gradient-to-br from-[#0a0f1e] to-[#002233] border border-cyan-400 text-cyan-400 shadow-[0_0_10px_rgba(0,255,255,0.3)] hover:bg-cyan-400 hover:text-black transition-all px-3 py-2 md:px-5 md:py-2.5 rounded text-[10px] md:text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Create Short URL
              </button>
              <button
                onClick={triggerResolve}
                className="bg-gradient-to-br from-[#0a0f1e] to-[#332200] border border-[#f59e0b] text-[#f59e0b] shadow-[0_0_10px_rgba(245,158,11,0.3)] hover:bg-[#f59e0b] hover:text-black transition-all px-3 py-2 md:px-5 md:py-2.5 rounded text-[10px] md:text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Resolve URL
              </button>
            </div>
          </div>
        </header>
        
        <div className="mt-auto mb-2 md:mb-6 md:ml-auto md:mr-0 bg-[#0a0f1e]/85 backdrop-blur-md border border-cyan-500/20 w-full md:w-96 rounded-xl p-4 md:p-6 shadow-[0_0_30px_rgba(0,255,255,0.05)] pointer-events-auto">
            <h3 className="text-cyan-400 font-black tracking-widest text-xs md:text-sm mb-2">SYSTEM BEHAVIOR</h3>
            <p className="text-[10px] md:text-sm text-slate-300 leading-relaxed mb-2 md:mb-3 font-mono">
                {infoText}
            </p>
            <ul className="text-[9px] md:text-xs text-slate-400 space-y-1 md:space-y-2 list-disc pl-4 marker:text-cyan-500">
                <li><strong className="text-white">Shortening:</strong> Base62 encoding is often used to map a unique ID to a short URL (e.g. ID 12345 = 'dNh').</li>
                <li><strong className="text-white">Redirecting:</strong> When users visit the short URL, the system looks up the long URL and responds with a 301/302 Redirect.</li>
                <li><strong className="text-white">Caching:</strong> Highly accessed URLs are cached in Redis to reduce DB load.</li>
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

export default UrlShortenerLab;
