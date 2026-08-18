import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Play,
  RefreshCw,
  Send,
  Sliders,
  Database,
  Server,
  Cpu,
  Layers,
  Timer,
  ShieldCheck,
  HelpCircle,
  Activity,
  Trash,
} from 'lucide-react';

export default function CacheAsideLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'CACHE_READ_PATH' | 'CACHE_INVALIDATE' | 'STALE_HAZARD'
  const [scenario, setScenario] = useState('CACHE_READ_PATH');
  const [isRunning, setIsRunning] = useState(false);

  // Storage States
  const [dbProfile, setDbProfile] = useState({ name: 'Alice', phone: '555-0100' });
  const [cacheProfile, setCacheProfile] = useState(null); // null represents empty/miss

  // Metrics
  const [totalQueries, setTotalQueries] = useState(0);
  const [cacheHits, setCacheHits] = useState(0);
  const [cacheMisses, setCacheMisses] = useState(0);
  const [queryLatency, setQueryLatency] = useState(0); // ms

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Cache-Aside lazy loader active. Redis cache currently empty (Warm-up pending).',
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
          subLabel: 'Dashboard user profile',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Application Service Core
      {
        id: 'app_service',
        type: 'server',
        data: {
          label: 'Application Server',
          subLabel: isRunning ? '⚡ Processing...' : 'Status: Standing by 💤',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Redis Cache Node (Top)
      {
        id: 'redis_cache',
        type: 'cache',
        data: {
          label: 'Redis Cache',
          subLabel: cacheProfile
            ? `Key: alice • Val: "${cacheProfile.phone}"`
            : 'Empty (No Cache Key)',
          color: cacheProfile ? '#ec4899' : '#64748b',
        },
        position: { x: 550, y: 50 },
      },
      // PostgreSQL database Node (Bottom)
      {
        id: 'database_server',
        type: 'db',
        data: {
          label: 'PostgreSQL DB',
          subLabel: `Alice profile: "${dbProfile.phone}"`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 550, y: 310 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-app',
        source: 'client_app',
        target: 'app_service',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-app-cache',
        source: 'app_service',
        target: 'redis_cache',
        type: 'packetEdge',
        style: { stroke: '#ec4899' },
        data: { color: '#ec4899', packets: [] },
      },
      {
        id: 'e-app-db',
        source: 'app_service',
        target: 'database_server',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, dbProfile, cacheProfile, isRunning, setNodes, setEdges]);

  // Execute Cache-Aside Read flow
  const handleQueryProfile = () => {
    if (isRunning) return;
    setIsRunning(true);
    setTotalQueries((prev) => prev + 1);

    addLog('[Client] Initiating GET /profile/alice query...', 'read');
    updateNodeData('client_app', { subLabel: 'Querying App...' });

    // Client -> App
    pushPacket('e-client-app', '#22d3ee', false, () => {
      addLog("[Application Server] Cache check: Querying Redis for key 'alice'...", 'system');
      updateNodeData('app_service', { subLabel: 'Checking Redis...' });

      // App -> Redis Cache (Check Cache)
      pushPacket(
        'e-app-cache',
        '#ec4899',
        false,
        () => {
          const isCacheHit = cacheProfile !== null;

          if (isCacheHit) {
            // CACHE HIT! Return cached values instantly
            setCacheHits((prev) => prev + 1);
            setQueryLatency(1); // 1ms
            addLog(
              "🟢 [Redis Cache] CACHE HIT! Key 'alice' found in memory. Returning profile instantly.",
              'success'
            );
            updateNodeData('app_service', { subLabel: 'Cache Hit! 🟢' });

            // Return to App
            pushPacket('e-app-cache', '#ec4899', true, () => {
              // Return to Client
              pushPacket(
                'e-client-app',
                '#10b981',
                true,
                () => {
                  addLog(
                    `✅ Query succeeded in 1ms (Bypassed PostgreSQL database completely).`,
                    'success'
                  );
                  updateNodeData('client_app', { subLabel: 'Query Client App' });
                  updateNodeData('app_service', { subLabel: 'Status: Standing by 💤' });
                  setIsRunning(false);
                },
                `Alice: ${cacheProfile.phone}`
              );
            });
          } else {
            // CACHE MISS! Retrieve from Postgres and lazy-populate cache
            setCacheMisses((prev) => prev + 1);
            setQueryLatency(100); // 100ms
            addLog(
              "❌ [Redis Cache] CACHE MISS! Key 'alice' not found in memory. Redirecting to PostgreSQL...",
              'error'
            );
            updateNodeData('app_service', { subLabel: 'Cache Miss! ❌ Querying Postgres...' });

            pushPacket('e-app-cache', '#f43f5e', true, () => {
              // App -> Postgres (Slow DB Query)
              pushPacket(
                'e-app-db',
                '#eab308',
                false,
                () => {
                  addLog('[PostgreSQL DB] Read disk block. Returned Alice row profile.', 'system');

                  pushPacket('e-app-db', '#eab308', true, () => {
                    addLog(
                      '[Application Server] Lazy Loading: Populating Redis with retrieved DB row.',
                      'system'
                    );
                    updateNodeData('app_service', { subLabel: 'Lazy Loading Redis Cache...' });

                    // App -> Redis (Write Key)
                    pushPacket(
                      'e-app-cache',
                      '#ec4899',
                      false,
                      () => {
                        setCacheProfile(dbProfile);
                        addLog(`[Redis Cache] Written key 'alice' with TTL = 3600s.`, 'success');

                        pushPacket('e-app-cache', '#ec4899', true, () => {
                          // Return result to client
                          pushPacket(
                            'e-client-app',
                            '#10b981',
                            true,
                            () => {
                              addLog(
                                `✅ Query succeeded in 100ms (Database read + Redis cache warming completed).`,
                                'success'
                              );
                              updateNodeData('client_app', { subLabel: 'Query Client App' });
                              updateNodeData('app_service', { subLabel: 'Status: Standing by 💤' });
                              setIsRunning(false);
                            },
                            `Alice: ${dbProfile.phone}`
                          );
                        });
                      },
                      'CACHE_SET'
                    );
                  });
                },
                'SELECT * FROM users'
              );
            });
          }
        },
        'GET_KEY'
      );
    });
  };

  // Update Alice profile (Commit DB and Invalidate/Delete cache key)
  const handleUpdateProfile = () => {
    if (isRunning) return;
    setIsRunning(true);

    const randomSuffix = Math.floor(Math.random() * 9000 + 1000);
    const nextPhone = `555-${randomSuffix}`;

    addLog(`[Client] Update request: SET phone = "${nextPhone}" for 'alice'`, 'read');
    updateNodeData('client_app', { subLabel: 'Sending update request...' });

    // Client -> App
    pushPacket('e-client-app', '#22d3ee', false, () => {
      addLog('[Application Server] Committing database write...', 'system');
      updateNodeData('app_service', { subLabel: 'Writing to DB...' });

      // App -> Postgres
      pushPacket(
        'e-app-db',
        '#eab308',
        false,
        () => {
          setDbProfile((prev) => ({ ...prev, phone: nextPhone }));
          addLog(
            `[PostgreSQL DB] Committed SQL update statement: set phone = "${nextPhone}".`,
            'success'
          );

          pushPacket('e-app-db', '#eab308', true, () => {
            if (scenario === 'STALE_HAZARD') {
              // Stale Hazard Mode: Bypasses cache invalidation on write!
              addLog(
                '⚠️ [Stale Cache Hazard] Bypassing Cache Invalidation! Redis cache key left untouched.',
                'error'
              );
              updateNodeData('app_service', { subLabel: 'Bypassing Invalidation!' });

              pushPacket('e-client-app', '#10b981', true, () => {
                addLog('✅ Update completed. WARNING: Cache is now stale!', 'error');
                updateNodeData('client_app', { subLabel: 'Query Client App' });
                updateNodeData('app_service', { subLabel: 'Status: Standing by 💤' });
                setIsRunning(false);
              });
              return;
            }

            // Cache-Aside Standard Mode: Invalidate/Delete Key in Redis
            addLog(
              "[Application Server] Cache Invalidation: Purging key 'alice' from Redis cache.",
              'system'
            );
            updateNodeData('app_service', { subLabel: 'Invalidating Cache Key...' });

            // App -> Redis (Delete Key)
            pushPacket(
              'e-app-cache',
              '#ec4899',
              false,
              () => {
                setCacheProfile(null); // clear cache
                addLog("[Redis Cache] Key 'alice' purged successfully. Cache cleared.", 'success');

                pushPacket('e-app-cache', '#ec4899', true, () => {
                  pushPacket('e-client-app', '#10b981', true, () => {
                    addLog(
                      '✅ Update completed. Cache key successfully evicted to guarantee eventual consistency.',
                      'success'
                    );
                    updateNodeData('client_app', { subLabel: 'Query Client App' });
                    updateNodeData('app_service', { subLabel: 'Status: Standing by 💤' });
                    setIsRunning(false);
                  });
                });
              },
              'DEL_KEY'
            );
          });
        },
        'UPDATE_ROW'
      );
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setDbProfile({ name: 'Alice', phone: '555-0100' });
    setCacheProfile(null);
    setTotalQueries(0);
    setCacheHits(0);
    setCacheMisses(0);
    setQueryLatency(0);
    setIsRunning(false);
    addLog('Cache-Aside lazy loader reset.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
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
          className="bg-[#050510]"
          nodesDraggable={true}
          zoomOnScroll={true}
          panOnDrag={true}
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 bg-[#0a0f1e]/90 border border-cyan-500/20 rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-pink-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            Cache-Aside Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#ec4899] rounded-full inline-block" />
            <span className="text-slate-300">Redis Cache Storage (RAM, fast)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block animate-pulse" />
            <span className="text-yellow-400 font-bold">Primary Database (Disk, slow)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Cache-Aside
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: LAZY LOADING & KEY EVICTION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Database disk queries are slow and thread-heavy. The{' '}
          <strong>Cache-Aside Pattern (Lazy Loading)</strong> is the most standard caching pattern.
          The app checks <strong>Redis Cache</strong> first. On a <strong>Cache Hit</strong>, it
          returns results instantly (~1ms). On a <strong>Cache Miss</strong>, it reads from the DB
          (~100ms) and lazy-populates the cache. Updates commit to the DB first, and immediately{' '}
          <strong>evict/delete</strong> the cache key to prevent stale reads.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Cache Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'CACHE_READ_PATH', label: 'Read Hit/Miss' },
                { id: 'CACHE_INVALIDATE', label: 'Cache Eviction' },
                { id: 'STALE_HAZARD', label: 'Stale Cache Hazard' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'CACHE_READ_PATH' ? 'Read Cache Hit or Miss Path' : tab === 'CACHE_INVALIDATE' ? 'Write Invalidation & Eviction' : 'Stale Cache Invalidation Bypassed Hazard'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'CACHE_READ_PATH' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Read Path Diagnostics
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal">
                Click Query. First run triggers a Cache Miss (query PostgreSQL, lazy-load Redis).
                Subsequent runs trigger Cache Hits (pull directly from RAM in 1ms!).
              </p>

              <button
                onClick={handleQueryProfile}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> GET /profile/alice (Query)
              </button>
            </div>
          )}

          {scenario === 'CACHE_INVALIDATE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Cache Eviction on Write
              </h4>
              <p className="text-[11px] text-slate-400">
                Warm up the cache by reading first. Then trigger an update. Observe how the app
                writes to PostgreSQL, and immediately evicts/deletes the key inside Redis to
                guarantee eventual consistency!
              </p>

              <div className="flex gap-2">
                <button
                  onClick={handleQueryProfile}
                  disabled={isRunning}
                  className="flex-1 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-mono py-1.5 rounded text-xs cursor-pointer disabled:opacity-30"
                >
                  Read Cache (Warm Up)
                </button>
                <button
                  onClick={handleUpdateProfile}
                  disabled={isRunning}
                  className="flex-grow bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer"
                >
                  Update Alice Phone (Evict)
                </button>
              </div>
            </div>
          )}

          {scenario === 'STALE_HAZARD' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide">
                Bypassed Eviction Hazard
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed mb-2">
                Warm up the cache. Trigger an update in this scenario: the app writes the update to
                Postgres but fails to evict the Redis key. Future reads pull old, stale cached data
                from Redis!
              </p>

              <div className="flex gap-2">
                <button
                  onClick={handleQueryProfile}
                  disabled={isRunning}
                  className="flex-1 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-mono py-1.5 rounded text-xs cursor-pointer disabled:opacity-30"
                >
                  Read Profile
                </button>
                <button
                  onClick={handleUpdateProfile}
                  disabled={isRunning}
                  className="flex-grow bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer"
                >
                  Update Alice Phone (Stale)
                </button>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              Cache Statistics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Cache Hits:</span>
                <span className="text-emerald-400 font-bold">{cacheHits} hits (~1ms)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cache Misses:</span>
                <span className="text-rose-400 font-bold">{cacheMisses} misses (~100ms)</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                <span className="text-slate-500">Query Latency:</span>
                <span
                  className={`font-bold ${queryLatency > 50 ? 'text-yellow-400 animate-pulse' : 'text-emerald-400'}`}
                >
                  {queryLatency ? `${queryLatency} ms` : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Cache State
            </button>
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
