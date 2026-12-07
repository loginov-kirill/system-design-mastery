import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import LabControlPanel from '../components/LabControlPanel';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Globe, Zap, Cpu, Sliders, RefreshCw, Trash2, ArrowRight } from 'lucide-react';

export default function CdnLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario: 'NO_CDN' | 'WITH_CDN'
  const [scenario, setScenario] = useState('WITH_CDN');
  const [isSending, setIsSending] = useState(false);

  // Cache state for each Edge PoP
  const [edgeCache, setEdgeCache] = useState({
    edge_us: null, // null means empty (Miss)
    edge_eu: null,
    edge_as: null,
  });

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'CDN simulation initialized. Active anycast routing configured.',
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

  // Push packets onto canvas edges
  const pushPacket = useCallback(
    (edgeId, color, reverse = false, onComplete = null, label = '', speed = 0.02) => {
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

  // Animation loop for packets
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.02;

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

  // Synchronize React Flow nodes with state
  useEffect(() => {
    const isNoCdn = scenario === 'NO_CDN';

    const layoutNodes = [
      // Clients
      {
        id: 'client_us',
        type: 'client',
        data: {
          label: 'Client (USA West)',
          subLabel: isNoCdn ? 'Origin Dist: 1,500 miles' : 'US Edge Dist: 80 miles',
          color: '#0ea5e9',
          isInteractive: true,
        },
        position: { x: 50, y: 80 },
      },
      {
        id: 'client_eu',
        type: 'client',
        data: {
          label: 'Client (Europe)',
          subLabel: isNoCdn ? 'Origin Dist: 5,400 miles' : 'EU Edge Dist: 45 miles',
          color: '#0ea5e9',
          isInteractive: true,
        },
        position: { x: 50, y: 220 },
      },
      {
        id: 'client_as',
        type: 'client',
        data: {
          label: 'Client (Japan)',
          subLabel: isNoCdn ? 'Origin Dist: 6,800 miles' : 'Asia Edge Dist: 30 miles',
          color: '#0ea5e9',
          isInteractive: true,
        },
        position: { x: 50, y: 360 },
      },

      // Origin
      {
        id: 'origin_server',
        type: 'server',
        data: {
          label: 'Origin (USA East)',
          subLabel: 'Host of "hero.png" (Origin File)',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 620, y: 220 },
      },
    ];

    if (!isNoCdn) {
      // Add Edge PoP nodes
      layoutNodes.push(
        {
          id: 'edge_us',
          type: 'cache',
          data: {
            label: 'Edge PoP (Seattle)',
            subLabel:
              edgeCache.edge_us === null ? 'Cache: EMPTY (Miss)' : `Cached: "hero.png" (Hit)`,
            color: '#ec4899',
            isInteractive: true,
          },
          position: { x: 340, y: 80 },
        },
        {
          id: 'edge_eu',
          type: 'cache',
          data: {
            label: 'Edge PoP (London)',
            subLabel:
              edgeCache.edge_eu === null ? 'Cache: EMPTY (Miss)' : `Cached: "hero.png" (Hit)`,
            color: '#ec4899',
            isInteractive: true,
          },
          position: { x: 340, y: 220 },
        },
        {
          id: 'edge_as',
          type: 'cache',
          data: {
            label: 'Edge PoP (Tokyo)',
            subLabel:
              edgeCache.edge_as === null ? 'Cache: EMPTY (Miss)' : `Cached: "hero.png" (Hit)`,
            color: '#ec4899',
            isInteractive: true,
          },
          position: { x: 340, y: 360 },
        }
      );
    }

    setNodes(layoutNodes);
  }, [scenario, edgeCache, setNodes]);

  // Synchronize React Flow edges
  useEffect(() => {
    if (scenario === 'NO_CDN') {
      // Clients connect DIRECTLY to the far-away Origin Server! (Slow!)
      setEdges([
        {
          id: 'e-cus-origin',
          source: 'client_us',
          target: 'origin_server',
          type: 'packetEdge',
          data: { color: '#0ea5e9', packets: [] },
        },
        {
          id: 'e-ceu-origin',
          source: 'client_eu',
          target: 'origin_server',
          type: 'packetEdge',
          data: { color: '#0ea5e9', packets: [] },
        },
        {
          id: 'e-cas-origin',
          source: 'client_as',
          target: 'origin_server',
          type: 'packetEdge',
          data: { color: '#0ea5e9', packets: [] },
        },
      ]);
    } else {
      // Clients connect to their local nearest Edge, which connects to Origin!
      setEdges([
        // Client -> Local Edge
        {
          id: 'e-cus-edgeus',
          source: 'client_us',
          target: 'edge_us',
          type: 'packetEdge',
          data: { color: '#0ea5e9', packets: [] },
        },
        {
          id: 'e-ceu-edgeeu',
          source: 'client_eu',
          target: 'edge_eu',
          type: 'packetEdge',
          data: { color: '#0ea5e9', packets: [] },
        },
        {
          id: 'e-cas-edgeas',
          source: 'client_as',
          target: 'edge_as',
          type: 'packetEdge',
          data: { color: '#0ea5e9', packets: [] },
        },

        // Edge -> Origin (synchronous transit trunk line)
        {
          id: 'e-edgeus-origin',
          source: 'edge_us',
          target: 'origin_server',
          type: 'packetEdge',
          data: { color: '#ec4899', packets: [] },
        },
        {
          id: 'e-edgeeu-origin',
          source: 'edge_eu',
          target: 'origin_server',
          type: 'packetEdge',
          data: { color: '#ec4899', packets: [] },
        },
        {
          id: 'e-edgeas-origin',
          source: 'edge_as',
          target: 'origin_server',
          type: 'packetEdge',
          data: { color: '#ec4899', packets: [] },
        },
      ]);
    }
  }, [scenario, setEdges]);

  // Simulate Requesting Asset from a specific region
  const handleRequestAsset = (region) => {
    if (isSending) return;
    setIsSending(true);

    const clientNodeId = `client_${region}`;
    const regionName = region === 'us' ? 'USA West Coast' : region === 'eu' ? 'Europe' : 'Japan';

    if (scenario === 'NO_CDN') {
      // DIRECT ROUTE (NO CDN)
      // Speed scales down with distance to simulate geographic latency
      const speed = region === 'us' ? 0.015 : region === 'eu' ? 0.006 : 0.004; // Japan is incredibly slow direct
      const latencyMs = region === 'us' ? '120ms' : region === 'eu' ? '380ms' : '490ms';

      addLog(
        `[Direct] Client in ${regionName} querying far-away Origin directly (Estimated Latency: ${latencyMs}).`,
        'write'
      );

      pushPacket(
        `e-${clientNodeId}-origin`,
        '#0ea5e9',
        false,
        () => {
          addLog(
            `[Origin] Processing request. Streaming "hero.png" back across oceans...`,
            'replicate'
          );

          pushPacket(
            `e-${clientNodeId}-origin`,
            '#eab308',
            true,
            () => {
              addLog(
                `✅ SUCCESS! Client in ${regionName} received "hero.png" in ${latencyMs}. (High network stress)`,
                'success'
              );
              setIsSending(false);
            },
            'hero.png (120KB)',
            speed
          );
        },
        'GET /hero.png',
        speed
      );
    } else {
      // CDN ACTIVE ROUTE (Using Anycast to local PoPs!)
      const edgeNodeId = `edge_${region}`;
      const edgeLabel =
        region === 'us'
          ? 'US Edge (Seattle)'
          : region === 'eu'
            ? 'EU Edge (London)'
            : 'Asia Edge (Tokyo)';

      addLog(
        `[Anycast] Router automatically mapped Client in ${regionName} to closest Edge PoP: ${edgeLabel}.`,
        'system'
      );

      // 1. Client -> Local Edge (Extremely fast, near-zero distance!)
      pushPacket(
        `e-${clientNodeId}-${edgeNodeId}`,
        '#0ea5e9',
        false,
        () => {
          if (edgeCache[edgeNodeId] !== null) {
            // CDN CACHE HIT! Near-instant response
            addLog(
              `[${edgeLabel}] ⚡ CACHE HIT! Found "hero.png" cached in Edge memory. Returning immediately.`,
              'success'
            );

            pushPacket(
              `e-${clientNodeId}-${edgeNodeId}`,
              '#10b981',
              true,
              () => {
                addLog(
                  `✅ SUCCESS! Client in ${regionName} received "hero.png" in 15ms (Cache Hit).`,
                  'success'
                );
                setIsSending(false);
              },
              'hero.png',
              0.04
            ); // high speed hit
          } else {
            // CDN CACHE MISS! Needs Origin fetch
            addLog(
              `[${edgeLabel}] ❌ CACHE MISS! "hero.png" not found. Requesting from USA Origin Server...`,
              'error'
            );

            // Edge -> Origin (transit backhaul)
            // Speed depends on Edge's distance to Origin
            const originSpeed = region === 'us' ? 0.015 : region === 'eu' ? 0.008 : 0.005;
            pushPacket(
              `e-${edgeNodeId}-origin`,
              '#ec4899',
              false,
              () => {
                addLog(`[Origin] Streaming "hero.png" back to ${edgeLabel}...`, 'replicate');

                pushPacket(
                  `e-${edgeNodeId}-origin`,
                  '#eab308',
                  true,
                  () => {
                    // Cache locally on Edge!
                    setEdgeCache((prev) => ({
                      ...prev,
                      [edgeNodeId]: 'hero.png',
                    }));
                    addLog(
                      `[${edgeLabel}] Buffered and cached "hero.png" for future requests.`,
                      'replicate'
                    );

                    // Edge -> Client (fast delivery)
                    pushPacket(
                      `e-${clientNodeId}-${edgeNodeId}`,
                      '#10b981',
                      true,
                      () => {
                        const totalLatency =
                          region === 'us' ? '140ms' : region === 'eu' ? '400ms' : '510ms';
                        addLog(
                          `✅ SUCCESS! Client in ${regionName} received "hero.png" in ${totalLatency} (Cache Miss resolved).`,
                          'success'
                        );
                        setIsSending(false);
                      },
                      'hero.png',
                      0.04
                    );
                  },
                  'hero.png',
                  originSpeed
                );
              },
              'GET /hero.png',
              originSpeed
            );
          }
        },
        'GET /hero.png',
        0.04
      ); // Client to local Edge is extremely fast
    }
  };

  // Purge CDN Cache
  const handlePurgeCache = () => {
    if (isSending) return;
    setEdgeCache({
      edge_us: null,
      edge_eu: null,
      edge_as: null,
    });
    addLog('🗑️ CDN Cache invalidated (Purged). All Edge PoP memories are cleared.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      {/* 1. Canvas Area */}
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
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>

        {/* Latency Legend Overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-pink-500/20 rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-pink-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            CDN Anycast Mapping
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--sb-accent)] inline-block" />
            <span>
              USA Client <ArrowRight size={10} className="inline mx-1" /> Seattle Edge
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--sb-accent)] inline-block" />
            <span>
              EU Client <ArrowRight size={10} className="inline mx-1" /> London Edge
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--sb-accent)] inline-block" />
            <span>
              Japan Client <ArrowRight size={10} className="inline mx-1" /> Tokyo Edge
            </span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Globe className="text-[var(--sb-accent-ink)]" size={24} /> Content Delivery Network
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: GLOBAL ASSET DISTRIBUTION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          A Content Delivery Network (CDN) is a globally distributed network of proxy servers (Edge
          PoPs) that cache static assets closer to users, slashing geographic round-trip latency.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          {/* Scenario selector */}
          <div className="space-y-1">
            <span className="text-slate-500 font-bold text-xs uppercase tracking-wider block font-mono">
              Toggle Global Network Route
            </span>
            <ClientTabs
              tabs={[
                { id: 'WITH_CDN', label: 'CDN Active (PoPs)' },
                { id: 'NO_CDN', label: 'No CDN (Direct)' },
              ]}
              activeTab={scenario}
              onTabChange={(tabId) => {
                if (!isSending) {
                  setScenario(tabId);
                  addLog(
                    `Switched network layout: ${tabId === 'WITH_CDN' ? 'CDN Anycast Active' : 'Direct Origin Fetch'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {/* Educational description */}
          <div className="bg-slate-900/40 p-3 rounded border border-slate-800 text-[10px] text-slate-400 leading-relaxed font-mono">
            {scenario === 'NO_CDN' ? (
              <span>
                ⚠️ <b>No CDN:</b> Every global request must travel across oceans to the physical
                Origin Server (USA East). RTT (Round Trip Time) spikes dramatically for
                international clients (Japan/Europe), resulting in slow, sluggish load times.
              </span>
            ) : (
              <span>
                ⚡ <b>With CDN:</b> <b>Anycast Routing</b> automatically directs users to their
                nearest physical Edge node (Seattle, London, Tokyo). The first request incurs a{' '}
                <b>Cache Miss</b>, but subsequent requests trigger a sub-20ms <b>Cache Hit</b>!
              </span>
            )}
          </div>

          {/* Simulate Client Requests */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="text-[var(--sb-accent-ink)] font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Globe size={14} /> Request Static Asset (/hero.png)
            </div>

            <p className="text-[10px] text-slate-400 leading-normal">
              Click a client region to fetch "hero.png" and observe the network path and cache
              status.
            </p>

            <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
              <button
                onClick={() => handleRequestAsset('us')}
                disabled={isSending}
                className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 py-2 rounded transition-all text-center cursor-pointer"
              >
                USA West
              </button>
              <button
                onClick={() => handleRequestAsset('eu')}
                disabled={isSending}
                className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 py-2 rounded transition-all text-center cursor-pointer"
              >
                Europe
              </button>
              <button
                onClick={() => handleRequestAsset('as')}
                disabled={isSending}
                className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 py-2 rounded transition-all text-center cursor-pointer"
              >
                Japan
              </button>
            </div>
          </div>

          {/* CDN Cache States inspector */}
          {scenario === 'WITH_CDN' && (
            <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-2.5">
              <div className="text-pink-400 font-bold text-xs uppercase tracking-wider flex items-center justify-between font-mono">
                <span className="flex items-center gap-1">
                  <Cpu size={14} /> Edge PoP Cache States
                </span>
                <button
                  onClick={handlePurgeCache}
                  disabled={isSending}
                  className="text-rose-400 hover:text-rose-300 font-bold text-[9px] uppercase hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={10} /> Purge CDN
                </button>
              </div>

              <div className="text-[10px] font-mono border border-slate-800 rounded divide-y divide-slate-800 bg-[var(--sb-surface-subtle)]">
                <div className="flex justify-between p-2">
                  <span className="text-purple-400 font-bold">US Edge (Seattle):</span>
                  <span
                    className={edgeCache.edge_us ? 'text-emerald-400 font-bold' : 'text-slate-500'}
                  >
                    {edgeCache.edge_us ? 'HIT (Cached)' : 'MISS (Empty)'}
                  </span>
                </div>
                <div className="flex justify-between p-2">
                  <span className="text-blue-400 font-bold">EU Edge (London):</span>
                  <span
                    className={edgeCache.edge_eu ? 'text-emerald-400 font-bold' : 'text-slate-500'}
                  >
                    {edgeCache.edge_eu ? 'HIT (Cached)' : 'MISS (Empty)'}
                  </span>
                </div>
                <div className="flex justify-between p-2">
                  <span className="text-orange-400 font-bold">Asia Edge (Tokyo):</span>
                  <span
                    className={edgeCache.edge_as ? 'text-emerald-400 font-bold' : 'text-slate-500'}
                  >
                    {edgeCache.edge_as ? 'HIT (Cached)' : 'MISS (Empty)'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Real-time System Event Terminal */}
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />

          <button
            onClick={() => {
              handlePurgeCache();
              addLog('Simulation full environment reset.', 'system');
            }}
            disabled={isSending}
            className="w-full py-2 border border-slate-700 text-slate-400 text-[10px] font-mono rounded hover:bg-slate-850 hover:text-[var(--sb-ink)] transition-colors cursor-pointer"
          >
            Reset Lab Simulation
          </button>
        </div>
      </div>
    </div>
  );
}
