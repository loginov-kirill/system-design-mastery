import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Layers,
  Play,
  RefreshCw,
  Send,
  Sliders,
  Server,
  Cpu,
  Database,
  HelpCircle,
  Activity,
} from 'lucide-react';

export default function FallbackLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'GRACEFUL_DEGRADATION' | 'BACKUP_RECOVERY' | 'STATIC_STUB'
  const [scenario, setScenario] = useState('GRACEFUL_DEGRADATION');
  const [isRunning, setIsRunning] = useState(false);

  // Fallback states
  const [fallbackStrategy, setFallbackStrategy] = useState('CACHE'); // 'STATIC' | 'CACHE' | 'BACKUP'
  const [isPrimaryOffline, setIsPrimaryOffline] = useState(true);

  // Counters
  const [totalRequests, setTotalRequests] = useState(0);
  const [fallbackCount, setFallbackCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Fallback & Graceful Degradation controller online. Primary microservice currently offline.',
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
          label: 'Query Client App',
          subLabel: 'Dashboard metrics',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Fallback Controller Broker
      {
        id: 'gateway_node',
        type: 'proxy',
        data: {
          label: 'Fallback Gateway',
          subLabel: isRunning ? '⚡ Processing...' : 'Status: Standing by 💤',
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Primary personalizer database
      {
        id: 'primary_service',
        type: 'db',
        data: {
          label: 'Primary Service',
          subLabel: isPrimaryOffline ? 'CRASHED (Offline) ❌' : 'Status: ONLINE (Healthy)',
          color: isPrimaryOffline ? '#f43f5e' : '#3b82f6',
          isCrashed: isPrimaryOffline,
          isInteractive: true,
        },
        position: { x: 550, y: 50 },
      },
      // Local stale data cache
      {
        id: 'redis_cache',
        type: 'db',
        data: {
          label: 'Stale Cache (RAM)',
          subLabel: 'Backup State: $1,250 (v1.0.3)',
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 550, y: 190 },
      },
      // Backup service replica
      {
        id: 'backup_service',
        type: 'server',
        data: {
          label: 'Backup Provider',
          subLabel: 'Status: Standby Replica',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 550, y: 330 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-gw',
        source: 'client_app',
        target: 'gateway_node',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-gw-primary',
        source: 'gateway_node',
        target: 'primary_service',
        type: 'packetEdge',
        style: {
          stroke: isPrimaryOffline ? '#f43f5e' : '#3b82f6',
          strokeDasharray: isPrimaryOffline ? '2 2' : 'none',
        },
        data: { color: isPrimaryOffline ? '#f43f5e' : '#3b82f6', packets: [] },
      },
      {
        id: 'e-gw-cache',
        source: 'gateway_node',
        target: 'redis_cache',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },
      {
        id: 'e-gw-backup',
        source: 'gateway_node',
        target: 'backup_service',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, isPrimaryOffline, isRunning, setNodes, setEdges]);

  // Execute Fallback Transaction Ingest
  const handleTriggerQuery = () => {
    if (isRunning) return;
    setIsRunning(true);
    setTotalRequests((prev) => prev + 1);

    addLog('[Client] Fire API query GET /dashboard/personalization', 'read');
    updateNodeData('client_app', { subLabel: 'Loading page...' });

    // Client -> Gateway
    pushPacket('e-client-gw', '#22d3ee', false, () => {
      addLog(
        '[Fallback Gateway] Attempting to invoke primary personalization service...',
        'system'
      );
      updateNodeData('gateway_node', { subLabel: 'Calling Primary...' });

      // Gateway -> Primary Service
      pushPacket('e-gw-primary', isPrimaryOffline ? '#f43f5e' : '#3b82f6', false, () => {
        if (isPrimaryOffline) {
          // Connection timeout/refused on Primary!
          setFallbackCount((prev) => prev + 1);
          addLog('❌ [Primary Service] HTTP 503 Connection Timeout. Service is dead.', 'error');

          // Red failure packet returning to gateway
          pushPacket('e-gw-primary', '#f43f5e', true, () => {
            updateNodeData('gateway_node', { subLabel: 'Exception caught! Swapping...' });

            if (scenario === 'STATIC_STUB' || fallbackStrategy === 'STATIC') {
              // Static hardcoded stub fallback
              addLog(
                '[Fallback Gateway] CatchException: Swapping to Static Stub Fallback. Returning static template JSON.',
                'replicate'
              );

              setTimeout(() => {
                pushPacket(
                  'e-client-gw',
                  '#10b981',
                  true,
                  () => {
                    addLog(
                      "✅ Fallback response delivered: ['Standard Recommendation List']. Bypassed server crash.",
                      'success'
                    );
                    updateNodeData('client_app', { subLabel: 'Assembled (Static Fallback)' });
                    updateNodeData('gateway_node', { subLabel: 'Status: Standing by 💤' });
                    setIsRunning(false);
                  },
                  'STATIC_MOCK'
                );
              }, 1000);
            } else if (fallbackStrategy === 'CACHE') {
              // Cache-Aside fallback
              addLog(
                '[Fallback Gateway] CatchException: Swapping to Cache Fallback. Querying local Stale RAM Cache...',
                'replicate'
              );
              updateNodeData('gateway_node', { subLabel: 'Querying Redis cache...' });

              pushPacket(
                'e-gw-cache',
                '#6366f1',
                false,
                () => {
                  addLog(
                    '[Redis Cache] Cache Hit: Retrieved stale pre-calculated state balance: $1,250 (v1.0.3).',
                    'success'
                  );

                  pushPacket('e-gw-cache', '#6366f1', true, () => {
                    pushPacket(
                      'e-client-gw',
                      '#6366f1',
                      true,
                      () => {
                        addLog(
                          '✅ Fallback response delivered: Stale RAM cache values rendered.',
                          'success'
                        );
                        updateNodeData('client_app', { subLabel: 'Assembled (Stale Cache)' });
                        updateNodeData('gateway_node', { subLabel: 'Status: Standing by 💤' });
                        setIsRunning(false);
                      },
                      'STALE_CACHE_OK'
                    );
                  });
                },
                'FETCH_CACHE'
              );
            } else if (fallbackStrategy === 'BACKUP') {
              // Backup Service swapping
              addLog(
                '[Fallback Gateway] CatchException: Swapping to Backup Service. Re-routing request to secondary provider...',
                'replicate'
              );
              updateNodeData('gateway_node', { subLabel: 'Routing to Backup...' });

              pushPacket(
                'e-gw-backup',
                '#a855f7',
                false,
                () => {
                  addLog(
                    '[Backup Provider] Executing standby database aggregate calculations...',
                    'system'
                  );

                  pushPacket('e-gw-backup', '#a855f7', true, () => {
                    pushPacket(
                      'e-client-gw',
                      '#10b981',
                      true,
                      () => {
                        addLog(
                          '✅ Backup response delivered successfully. High availability backup secured transaction.',
                          'success'
                        );
                        updateNodeData('client_app', { subLabel: 'Assembled (Backup Sync)' });
                        updateNodeData('gateway_node', { subLabel: 'Status: Standing by 💤' });
                        setIsRunning(false);
                      },
                      'BACKUP_SYNC_OK'
                    );
                  });
                },
                'FETCH_REPLICA'
              );
            }
          });
        } else {
          // Primary is online and healthy
          addLog(
            '[Primary Service] Calculated personalization model successfully in 35ms.',
            'success'
          );

          pushPacket('e-gw-primary', '#3b82f6', true, () => {
            pushPacket(
              'e-client-gw',
              '#10b981',
              true,
              () => {
                addLog('🎉 Success! Client received dynamic personalization model.', 'success');
                updateNodeData('client_app', { subLabel: 'Query Client App' });
                updateNodeData('gateway_node', { subLabel: 'Status: Standing by 💤' });
                setIsRunning(false);
              },
              '200 OK'
            );
          });
        }
      });
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setIsPrimaryOffline(true);
    setFallbackStrategy('CACHE');
    setTotalRequests(0);
    setFallbackCount(0);
    setIsRunning(false);
    addLog('Fallback & Graceful Degradation simulator states reset.', 'system');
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
          nodesDraggable={true}
          zoomOnScroll={true}
          panOnDrag={true}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            Fallback Pipeline
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block animate-pulse" />
            <span className="text-rose-400">Primary Service (CRASHED / Downstream Exception)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#6366f1] rounded-full inline-block" />
            <span className="text-pink-400">Redis Stale Cache Fallback path</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-purple-400">Backup Server Swapping path</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Graceful Fallback
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: GRACEFUL DEGRADATION ENGINE
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          When primary downstream databases or third-party providers crash, returning a raw HTTP 500
          error to users ruins the checkout experience. The{' '}
          <strong>Fallback & Graceful Degradation Engine</strong> catches these network exceptions
          and swaps to alternative strategies: returning pre-warmed cached stale data, static stub
          mock payloads, or swapping routes to a backup replica service on the fly.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Fallback Strategy
            </h4>
            <ClientTabs
              tabs={[
                { id: 'GRACEFUL_DEGRADATION', label: 'Degradation Swap' },
                { id: 'STATIC_STUB', label: 'Static Stub Mock' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'GRACEFUL_DEGRADATION' ? 'Dynamic Graceful Degradation Swapping' : 'Static Stub Fallback'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'GRACEFUL_DEGRADATION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Degradation Swapping Configuration
              </h4>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Active Swapping Target
                </label>
                <ClientTabs
                  tabs={[
                    { id: 'CACHE', label: 'Stale RAM Cache' },
                    { id: 'BACKUP', label: 'Backup Server' },
                  ]}
                  activeTab={fallbackStrategy}
                  onTabChange={(st) => !isRunning && setFallbackStrategy(st)}
                />
              </div>

              <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
                <span className="text-[11px] text-slate-400">Primary Database State:</span>
                <button
                  onClick={() => setIsPrimaryOffline((prev) => !prev)}
                  className={`font-mono text-[10px] px-2.5 py-1 rounded cursor-pointer border transition-colors ${
                    isPrimaryOffline
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {isPrimaryOffline ? 'Heal Primary Service' : 'Crash Primary Service'}
                </button>
              </div>
            </div>
          )}

          {scenario === 'STATIC_STUB' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-1">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Static Stub Mocking
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                If no cache systems or backup providers are reachable, returning a static default
                template (e.g. popular trending items) is the safest fallback to secure gateway
                durability.
              </p>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Traffic Simulation Controls
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Total Requests:</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">
                  {totalRequests} queries
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                <span className="text-rose-500 font-bold">Fallbacks Served:</span>
                <span className="text-rose-400 font-semibold">
                  {fallbackCount} degraded responses
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleTriggerQuery}
                disabled={isRunning}
                className="flex-grow sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Trigger Request (HTTP GET)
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

        {/* Live Event Logging */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-44" />
        </div>
      </div>
    </div>
  );
}
