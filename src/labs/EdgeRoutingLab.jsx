import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Globe, Play, RefreshCw, Send, Database, Server, Cpu, Layers } from 'lucide-react';

export default function EdgeRoutingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'EDGE_CACHE_HIT' | 'DYNAMIC_ROUTE'
  const [scenario, setScenario] = useState('EDGE_CACHE_HIT');
  const [isRunning, setIsRunning] = useState(false);

  // Configuration States
  const [userLocation, setUserLocation] = useState('US'); // 'US' | 'EU'
  const [requestType, setRequestType] = useState('STATIC'); // 'STATIC' | 'DYNAMIC'

  // Analytics Metrics
  const [queryLatency, setQueryLatency] = useState(0); // ms
  const [originRequests, setOriginRequests] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Edge CDN Routing Engine online. Edge PoPs listening on global DNS zones.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();

  // Helper to append logs
  const addLog = useCallback((text, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs((prev) =>
      [{ id: Date.now() + Math.random().toString(), text, type, timestamp }, ...prev].slice(0, 50)
    );
  }, []);

  // Set packet state and update canvas
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.025;

      if (p.progress >= 1) {
        stateChanged = true;
        if (p.onComplete) {
          try {
            p.onComplete();
          } catch (e) {
            console.error(e);
          }
        }
      } else {
        activePackets.push(p);
      }
    }

    packetsRef.current = activePackets;

    if (activePackets.length > 0 || stateChanged) {
      setEdges((eds) =>
        eds.map((edge) => {
          const edgePackets = activePackets.filter((p) => p.edgeId === edge.id);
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

  const pushPacket = useCallback(
    (edgeId, color, reverse = false, onComplete = null, label = '', speed = 0.025) => {
      packetsRef.current.push({
        id: packetIdCounter.current++,
        edgeId,
        progress: 0,
        color,
        reverse,
        onComplete,
        label,
        speed,
      });
    },
    []
  );

  const updateNodeData = (nodeId, newData) => {
    setNodes((nds) =>
      nds.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...newData } } : n))
    );
  };

  // Synchronize React Flow nodes & edges
  useEffect(() => {
    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: `Client (${userLocation})`,
          subLabel: 'Requesting asset...',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Edge PoP
      {
        id: 'edge_node',
        type: 'proxy',
        data: {
          label: 'Edge Worker (PoP)',
          subLabel: isRunning ? '⚡ Routing request...' : 'Status: Standing by 💤',
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Edge cache
      {
        id: 'edge_cache',
        type: 'cache',
        data: { label: 'Edge Cache (CDN)', subLabel: 'Static asset mirror', color: '#6366f1' },
        position: { x: 260, y: 50 },
      },
      // Core origins
      {
        id: 'origin_us',
        type: 'server',
        data: {
          label: 'Core US-East',
          subLabel: 'US Transaction Origin',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 80 },
      },
      {
        id: 'origin_eu',
        type: 'server',
        data: {
          label: 'Core EU-West',
          subLabel: 'EU Transaction Origin',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 550, y: 300 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-edge',
        source: 'client_app',
        target: 'edge_node',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-edge-cache',
        source: 'edge_node',
        target: 'edge_cache',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },

      {
        id: 'e-edge-us',
        source: 'edge_node',
        target: 'origin_us',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-edge-eu',
        source: 'edge_node',
        target: 'origin_eu',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, userLocation, requestType, isRunning, setNodes, setEdges]);

  // Synchronize scenario configuration
  useEffect(() => {
    if (scenario === 'EDGE_CACHE_HIT') {
      setRequestType('STATIC');
    } else {
      setRequestType('DYNAMIC');
    }
  }, [scenario]);

  // Execute Edge routing flow
  const handleExecuteEdgeRouting = () => {
    if (isRunning) return;
    setIsRunning(true);

    const isStatic = requestType === 'STATIC';
    addLog(
      `[Client] Dispatching ${isStatic ? 'Static Asset (hero.png)' : 'Dynamic Data'} request from origin ${userLocation}...`,
      'read'
    );
    updateNodeData('client_app', { subLabel: 'Requesting...' });

    // Client -> Edge PoP
    pushPacket(
      'e-client-edge',
      '#22d3ee',
      false,
      () => {
        addLog('[Edge Worker] Intercepted request. Analyzing route targets...', 'system');
        updateNodeData('edge_node', { subLabel: 'Analyzing request headers...' });

        if (isStatic) {
          // Edge Cache Hit! Bypasses Core completely (5ms)
          setQueryLatency(5);
          updateNodeData('edge_node', { subLabel: 'Cache Hit!' });

          pushPacket('e-edge-cache', '#6366f1', false, () => {
            addLog(
              "🟢 [Edge Cache] CACHE HIT! Retrieved 'hero.png' from Edge SSD cache.",
              'success'
            );

            pushPacket('e-edge-cache', '#6366f1', true, () => {
              pushPacket(
                'e-client-edge',
                '#10b981',
                true,
                () => {
                  addLog(
                    '✅ Request completed in 5ms. (Core Origin datacenter completely bypassed).',
                    'success'
                  );
                  updateNodeData('client_app', { subLabel: 'Client App Core' });
                  updateNodeData('edge_node', { subLabel: 'Status: Standing by 💤' });
                  setIsRunning(false);
                },
                'hero.png (5ms)'
              );
            });
          });
        } else {
          // Dynamic route optimization: proxies to closest core active region US/EU (120ms)
          setQueryLatency(120);
          setOriginRequests((r) => r + 1);

          const isTargetUs = userLocation === 'US';
          const targetEdge = isTargetUs ? 'e-edge-us' : 'e-edge-eu';
          const targetRegionName = isTargetUs ? 'US-East Core' : 'EU-West Core';

          addLog(
            `[Edge Worker] Dynamic Route Optimized: proxying transaction cross-WAN to closest core active datacenter (${targetRegionName})...`,
            'replicate'
          );
          updateNodeData('edge_node', { subLabel: `Routing to ${isTargetUs ? 'US' : 'EU'}...` });

          pushPacket(
            targetEdge,
            isTargetUs ? '#3b82f6' : '#a855f7',
            false,
            () => {
              addLog(`[${targetRegionName}] Processing transaction write local...`, 'system');

              setTimeout(() => {
                pushPacket(targetEdge, isTargetUs ? '#3b82f6' : '#a855f7', true, () => {
                  pushPacket(
                    'e-client-edge',
                    '#10b981',
                    true,
                    () => {
                      addLog(
                        `✅ Request complete. Dynamically routed and saved in ${targetRegionName} database in 120ms.`,
                        'success'
                      );
                      updateNodeData('client_app', { subLabel: 'Client App Core' });
                      updateNodeData('edge_node', { subLabel: 'Status: Standing by 💤' });
                      setIsRunning(false);
                    },
                    '200 OK (120ms)'
                  );
                });
              }, 1000);
            },
            'ROUTE_PROXY'
          );
        }
      },
      isStatic ? 'GET /hero.png' : 'POST /transaction'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setUserLocation('US');
    setRequestType('STATIC');
    setQueryLatency(0);
    setOriginRequests(0);
    setIsRunning(false);
    addLog('Edge Routing simulator reset.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      <div className="relative order-2 md:order-1 h-[40vh] shrink-0 md:flex-1 md:h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={SharedNodeTypes}
          edgeTypes={SharedEdgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          className="sb-canvas"
          nodesDraggable
          zoomOnScroll
          panOnDrag
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>
      </div>

      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Globe className="text-[var(--sb-accent-ink)]" size={24} /> Edge Routing
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: EDGE COMPUTING ROUTE OPTIMIZATION
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Centralized origins introduce latency for foreign clients. <strong>Edge Computing</strong>{' '}
          resolves this by offloading routing and caching scripts close to the user at geographic
          Edge PoPs (Cloudflare Workers). If queries target static resources, they are served
          instantly from <strong>Edge Cache</strong> (~5ms). If dynamic, Worker scripts optimize the
          routing paths, proxying traffic to the closest active core origin datacenter.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Request Type
            </h4>
            <ClientTabs
              tabs={[
                { id: 'EDGE_CACHE_HIT', label: 'Static Asset Cache' },
                { id: 'DYNAMIC_ROUTE', label: 'Dynamic Optimization' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
          </div>

          {scenario === 'DYNAMIC_ROUTE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                User Origin Geolocation
              </h4>
              <ClientTabs
                tabs={[
                  { id: 'US', label: 'Client located in US' },
                  { id: 'EU', label: 'Client located in London' },
                ]}
                activeTab={userLocation}
                onTabChange={(loc) => !isRunning && setUserLocation(loc)}
              />
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Traffic Simulation Controls
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Query Latency:</span>
                <span
                  className={`font-bold ${queryLatency > 50 ? 'text-yellow-400' : 'text-emerald-400 animate-pulse'}`}
                >
                  {queryLatency ? `${queryLatency} ms` : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1 mt-1">
                <span className="text-slate-500">Core Origin Requests:</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">
                  {originRequests} WAN queries
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleExecuteEdgeRouting}
                disabled={isRunning}
                className="flex-grow sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Dispatch Request (HTTP GET)
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-2 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-all cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-44" />
        </div>
      </div>
    </div>
  );
}
