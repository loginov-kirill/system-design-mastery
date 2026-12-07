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
  Database,
  Server,
  Timer,
  ShieldAlert,
  Cpu,
} from 'lucide-react';

export default function CacheStampedeLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const [scenario, setScenario] = useState('STAMPEDE_HAZARD');
  const [isRunning, setIsRunning] = useState(false);

  // States
  const [cacheTTL, setCacheTTL] = useState(0); // Cache initially expired
  const [isLocked, setIsLocked] = useState(false); // Mutex lock state

  // Analytics
  const [dbQueriesCount, setDbQueriesCount] = useState(0);
  const [dbCpuLoad, setDbCpuLoad] = useState(5); // % CPU load on Database

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: "Cache Stampede Mitigation Lab initialized. Cache key 'hot_trending_news' is currently expired.",
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const isLockedRef = useRef(false);
  const cacheTTLRef = useRef(0);
  const dbCpuLoadRef = useRef(5);
  const timersRef = useRef(new Set());

  const scheduleTimer = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
    return id;
  }, []);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current.clear();
  }, []);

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
    return () => {
      cancelAnimationFrame(requestRef.current);
      clearAllTimers();
    };
  }, [animate, clearAllTimers]);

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

  useEffect(() => {
    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Web Clients',
          subLabel: 'Concurrent query flood',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      {
        id: 'app_service',
        type: 'server',
        data: {
          label: 'App Server',
          subLabel: isRunning ? '⚡ Processing...' : 'Status: Standing by',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      {
        id: 'redis_cache',
        type: 'cache',
        data: {
          label: 'Redis Cache',
          subLabel: isLocked
            ? '🔒 MUTEX: LOCKED'
            : cacheTTL <= 0
              ? 'EXPIRED'
              : `Val: HotNews • TTL: ${cacheTTL}s`,
          color: isLocked ? '#eab308' : cacheTTL <= 0 ? '#64748b' : '#6366f1',
        },
        position: { x: 550, y: 50 },
      },
      {
        id: 'db_node',
        type: 'db',
        data: {
          label: 'PostgreSQL DB',
          subLabel: `CPU Load: ${dbCpuLoad}% • Queries: ${dbQueriesCount}`,
          color: dbCpuLoad > 50 ? '#f43f5e' : '#eab308',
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
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },
      {
        id: 'e-app-db',
        source: 'app_service',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: dbCpuLoad > 50 ? '#f43f5e' : '#eab308' },
        data: { color: dbCpuLoad > 50 ? '#f43f5e' : '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [cacheTTL, isLocked, dbQueriesCount, dbCpuLoad, isRunning, setNodes, setEdges]);

  // Execute thread queries
  const handleQuery = (threadId = 'Thread #1', delay = 1500) => {
    pushPacket('e-client-app', '#22d3ee', false, () => {
      pushPacket('e-app-cache', '#6366f1', false, () => {
        const isHit = cacheTTLRef.current > 0;

        if (isHit) {
          addLog(`🟢 [Redis Cache] ${threadId} CACHE HIT! Bypassing database (1ms).`, 'success');
          pushPacket('e-app-cache', '#10b981', true, () => {
            pushPacket('e-client-app', '#10b981', true);
          });
          return;
        }

        // Cache Miss!
        addLog(`❌ [Redis Cache] ${threadId} CACHE MISS! Cache expired.`, 'error');

        if (scenario === 'MUTEX_LOCK') {
          addLog(
            `[App Server] ${threadId} attempting to acquire Mutex lock 'lock:hot_trending' in Redis...`,
            'system'
          );

          if (isLockedRef.current) {
            addLog(
              `🔒 [Mutex Blocked] ${threadId} lock acquisition failed (Lock already held). Polling-sleeping for cache warm-up...`,
              'error'
            );

            scheduleTimer(() => {
              addLog(`[App Server] ${threadId} waking up. Re-checking cache...`, 'system');
              if (cacheTTLRef.current > 0) {
                addLog(
                  `🟢 [Redis Cache] ${threadId} secondary query: CACHE HIT! Bypassed database successfully.`,
                  'success'
                );
                pushPacket('e-app-cache', '#10b981', true, () => {
                  pushPacket('e-client-app', '#10b981', true);
                });
              }
            }, 2000);
            return;
          }

          // Fresh Lock Acquired!
          isLockedRef.current = true;
          setIsLocked(true);
          addLog(
            `🔓 [Mutex Success] ${threadId} acquired lock! Permitted to query Database.`,
            'success'
          );

          dbCpuLoadRef.current = 30;
          setDbCpuLoad(30);
          setDbQueriesCount((q) => q + 1);

          pushPacket(
            'e-app-db',
            '#eab308',
            false,
            () => {
              addLog(`[PostgreSQL DB] ${threadId} processed SQL aggregate calculation.`, 'system');

              pushPacket('e-app-db', '#eab308', true, () => {
                cacheTTLRef.current = 15;
                setCacheTTL(15); // Warm Cache
                isLockedRef.current = false;
                setIsLocked(false); // release lock
                dbCpuLoadRef.current = 5;
                setDbCpuLoad(5);
                addLog(
                  `[Redis Cache] ${threadId} warmed cache key 'hot_trending_news' (TTL = 15s) and released lock.`,
                  'success'
                );

                pushPacket('e-app-cache', '#6366f1', true, () => {
                  pushPacket('e-client-app', '#10b981', true);
                });
              });
            },
            'SELECT_ROW'
          );
        } else {
          // Stampede Hazard: No Locks (all threads query database concurrently!)
          setDbQueriesCount((q) => q + 1);
          const nextLoad = Math.min(100, dbCpuLoadRef.current + 25);
          dbCpuLoadRef.current = nextLoad;
          setDbCpuLoad(nextLoad);
          if (nextLoad >= 85) {
            addLog(
              '💥 [Database Thrashing] CRITICAL OUTAGE: Concurrent Cache Misses saturated Database Thread Pool! Sockets exhausted.',
              'error'
            );
          }

          pushPacket(
            'e-app-db',
            '#f43f5e',
            false,
            () => {
              addLog(
                `[PostgreSQL DB] ${threadId} executed slow select query directly on transactional disk blocks.`,
                'system'
              );

              scheduleTimer(() => {
                cacheTTLRef.current = 15;
                setCacheTTL(15); // Warm cache eventually
                dbCpuLoadRef.current = 5;
                setDbCpuLoad(5);
                pushPacket('e-app-db', '#eab308', true, () => {
                  pushPacket('e-app-cache', '#6366f1', true, () => {
                    pushPacket('e-client-app', '#10b981', true);
                  });
                });
              }, delay);
            },
            'SELECT_HEAVY'
          );
        }
      });
    });
  };

  const handleTriggerStampedeSpike = () => {
    if (isRunning) return;
    setIsRunning(true);
    cacheTTLRef.current = 0;
    setCacheTTL(0); // enforce expiration
    isLockedRef.current = false;
    setIsLocked(false);
    dbCpuLoadRef.current = 5;
    setDbCpuLoad(5);

    addLog(
      '🚨 [Load Generator] Directing thundering herd: firing 4 concurrent user requests...',
      'write'
    );

    handleQuery('Thread #1', 2000);
    scheduleTimer(() => handleQuery('Thread #2', 2000), 100);
    scheduleTimer(() => handleQuery('Thread #3', 2000), 200);
    scheduleTimer(() => handleQuery('Thread #4', 2000), 300);

    scheduleTimer(() => {
      setIsRunning(false);
    }, 3800);
  };

  const handleReset = () => {
    clearAllTimers();
    packetsRef.current = [];
    cacheTTLRef.current = 0;
    isLockedRef.current = false;
    dbCpuLoadRef.current = 5;
    setCacheTTL(0);
    setIsLocked(false);
    setDbQueriesCount(0);
    setDbCpuLoad(5);
    setIsRunning(false);
    addLog('Cache Stampede simulator reset.', 'system');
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
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Stampede Mitigation
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: THUNDERING HERD MUTEX LOCKS
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          When a highly popular cached key expires, thousands of concurrent client requests
          encounter a Cache Miss at the same instant. Without safeguards, they all query the slow
          database concurrently, causing <strong>Cache Stampede (Thundering Herd)</strong> outages.
          Mitigation requires a distributed <strong>Mutex Lock</strong>, forcing subsequent requests
          to sleep-wait while only one thread queries the DB to warm the cache.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Mitigation Strategy
            </h4>
            <ClientTabs
              tabs={[
                { id: 'STAMPEDE_HAZARD', label: 'Bypass (Hazard)' },
                { id: 'MUTEX_LOCK', label: 'Mutex Lock ON' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
          </div>

          {scenario === 'STAMPEDE_HAZARD' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1.5">
                <ShieldAlert size={14} /> Database Thread Starvation
              </h4>
              <p className="text-[11px] text-slate-400">
                With Mutex locks OFF, fire a thundering herd spike. Observe how all concurrent
                queries bypass the expired cache, slamming the PostgreSQL DB simultaneously and
                driving CPU load to 100%!
              </p>
            </div>
          )}

          {scenario === 'MUTEX_LOCK' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide flex items-center gap-1.5">
                Single-Flight Execution
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal">
                With Mutex Locks ON, fire the spike. Thread #1 acquires the lock and queries the DB,
                while other concurrent threads sleep-wait. Once Thread #1 warms the cache and
                releases the lock, waiting threads read from memory cleanly!
              </p>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Simulation Controls
            </h4>
            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono bg-slate-950 p-2 rounded border border-slate-800 mb-2">
              <div className="flex justify-between col-span-2">
                <span className="text-slate-500">Database Queries:</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">
                  {dbQueriesCount} SQL Statements
                </span>
              </div>
              <div className="flex justify-between col-span-2 border-t border-slate-900 pt-1">
                <span className="text-rose-500 font-bold">Database CPU Load:</span>
                <span
                  className={`font-semibold ${dbCpuLoad > 50 ? 'text-red-500 animate-pulse' : 'text-slate-400'}`}
                >
                  {dbCpuLoad}% CPU
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleTriggerStampedeSpike}
                disabled={isRunning}
                className="flex-1 sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 font-mono"
              >
                <Cpu size={12} /> Trigger Thundering Herd (4x Calls)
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
