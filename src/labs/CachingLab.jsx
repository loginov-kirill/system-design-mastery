import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import LabControlPanel from '../components/LabControlPanel';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Database,
  Zap,
  Cpu,
  Sliders,
  RefreshCw,
  Search,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';

export default function CachingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active caching strategy: 'CACHE_ASIDE' | 'WRITE_THROUGH' | 'WRITE_BACK'
  const [strategy, setStrategy] = useState('CACHE_ASIDE');
  const [isSending, setIsSending] = useState(false);

  // Database and Cache state
  const [dbData, setDbValue] = useState('Active');
  const [cacheData, setCacheData] = useState(null); // null means key is absent (Cache Miss)
  const [isCacheCrashed, setIsCacheCrashed] = useState(false);

  // Background queue for Write-Back strategy
  const [writeBackQueue, setWriteBackQueue] = useState(null); // { value: 'X' } pending database write

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: "Caching lab initialized. Key 'status' exists in Database but is absent in Cache.",
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const isCacheCrashedRef = useRef(false);
  const writeBackQueueRef = useRef(null);
  const flushTimeoutRef = useRef(null);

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
    return () => {
      cancelAnimationFrame(requestRef.current);
      clearTimeout(flushTimeoutRef.current);
    };
  }, [animate]);

  // Synchronize React Flow nodes with state
  useEffect(() => {
    const layoutNodes = [
      {
        id: 'client',
        type: 'client',
        data: {
          label: 'Client App',
          subLabel: 'Status: Connected',
          color: '#0ff',
          isInteractive: true,
        },
        position: { x: 50, y: 220 },
      },
      {
        id: 'cache_node',
        type: 'cache',
        data: {
          label: 'Redis Cache',
          subLabel: isCacheCrashed
            ? 'CRASHED 🟥'
            : cacheData === null
              ? 'Key "status" is ABSENT (Miss)'
              : `Key "status" = "${cacheData}" (Hit)`,
          color: '#ec4899',
          isInteractive: true,
          isCrashed: isCacheCrashed,
        },
        position: { x: 420, y: 100 },
      },
      {
        id: 'db_node',
        type: 'database',
        data: {
          label: 'Main Database',
          subLabel: `Key "status" = "${dbData}"`,
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 420, y: 340 },
      },
    ];

    setNodes(layoutNodes);
  }, [dbData, cacheData, isCacheCrashed, setNodes]);

  // Synchronize React Flow edges
  useEffect(() => {
    setEdges([
      {
        id: 'e-client-cache',
        source: 'client',
        target: 'cache_node',
        type: 'packetEdge',
        data: { color: '#0ff', packets: [] },
      },
      {
        id: 'e-client-db',
        source: 'client',
        target: 'db_node',
        type: 'packetEdge',
        data: { color: '#0ff', packets: [] },
      },
      {
        id: 'e-cache-db',
        source: 'cache_node',
        target: 'db_node',
        type: 'packetEdge',
        data: { color: '#ec4899', packets: [] },
      },
    ]);
  }, [setEdges]);

  // Execute reading action
  const handleRead = () => {
    if (isSending) return;
    setIsSending(true);

    addLog(`Client sending Read request for key "status".`, 'read');

    // All reads first query the cache
    pushPacket(
      'e-client-cache',
      '#0ff',
      false,
      () => {
        if (isCacheCrashed) {
          // Cache is offline, fallback to direct DB read
          addLog(`⚠️ Cache is OFFLINE! Falling back directly to slow Database query...`, 'error');

          pushPacket('e-client-db', '#3b82f6', false, () => {
            addLog(`Database read complete: "status" = "${dbData}".`, 'read');

            pushPacket(
              'e-client-db',
              '#3b82f6',
              true,
              () => {
                addLog(
                  `✅ Read request completed (via database fallback). Value: "${dbData}"`,
                  'success'
                );
                setIsSending(false);
              },
              `Val: "${dbData}"`
            );
          });
          return;
        }

        if (cacheData !== null) {
          // CACHE HIT! Super fast!
          addLog(
            `⚡ CACHE HIT! Found key "status" in Redis: "${cacheData}". Returning immediately.`,
            'success'
          );

          pushPacket(
            'e-client-cache',
            '#10b981',
            true,
            () => {
              addLog(`✅ Read completed in 0.5ms (Cache Hit). Value: "${cacheData}"`, 'success');
              setIsSending(false);
            },
            `HIT: "${cacheData}"`
          );
        } else {
          // CACHE MISS! Slow lookup.
          addLog(
            `❌ CACHE MISS! Key "status" not found in Redis. Fetching from Database...`,
            'error'
          );

          pushPacket('e-client-db', '#3b82f6', false, () => {
            addLog(
              `Database read complete: "status" = "${dbData}". Writing value back to Redis...`,
              'read'
            );

            // Simultaneously write back to Cache and acknowledge Client
            setCacheData(dbData);

            pushPacket(
              'e-client-db',
              '#10b981',
              true,
              () => {
                pushPacket(
                  'e-client-cache',
                  '#ec4899',
                  false,
                  () => {
                    addLog(`Cache populated lazy: "status" = "${dbData}".`, 'replicate');
                  },
                  `SET "status" = "${dbData}"`
                );

                addLog(`✅ Read completed (Cache Miss resolved). Value: "${dbData}"`, 'success');
                setIsSending(false);
              },
              `Val: "${dbData}"`
            );
          });
        }
      },
      'GET "status"'
    );
  };

  // Execute writing/updating action
  const handleWrite = (val) => {
    if (!val.trim()) return;
    if (isSending) return;
    setIsSending(true);

    addLog(
      `Client sending Write request: SET "status" = "${val}" using [${strategy.replace('_', ' ')}]`,
      'write'
    );

    if (strategy === 'CACHE_ASIDE') {
      // WRITE CACHE-ASIDE: Write directly to DB, and Invalidate (evict) Cache
      addLog(`[Cache-Aside] Writing "${val}" directly to the Database...`, 'write');

      pushPacket(
        'e-client-db',
        '#3b82f6',
        false,
        () => {
          setDbValue(val);
          addLog(
            `[Cache-Aside] Database updated. Invalidating (deleting) cache key to prevent stale reads...`,
            'replicate'
          );

          // Evict/Invalidate key in Redis
          setCacheData(null);

          pushPacket(
            'e-client-cache',
            '#ff0055',
            false,
            () => {
              addLog(`[Cache-Aside] Cache key evicted successfully.`, 'replicate');
            },
            'EVICT KEY'
          );

          pushPacket(
            'e-client-db',
            '#10b981',
            true,
            () => {
              addLog(`🎉 Write Success! Database holds "${val}". Cache is empty.`, 'success');
              setIsSending(false);
            },
            'Success'
          );
        },
        `SET "${val}"`
      );
    } else if (strategy === 'WRITE_THROUGH') {
      // WRITE-THROUGH: Write to cache, which synchronously updates DB before acknowledging
      if (isCacheCrashed) {
        addLog(`❌ Write Failed! Write-Through requires active Cache node.`, 'error');
        setIsSending(false);
        return;
      }

      addLog(`[Write-Through] Writing "${val}" to Redis Cache...`, 'write');

      pushPacket(
        'e-client-cache',
        '#ec4899',
        false,
        () => {
          setCacheData(val);
          addLog(
            `[Write-Through] Cache updated. Synchronously writing "${val}" to Database...`,
            'replicate'
          );

          pushPacket(
            'e-cache-db',
            '#ec4899',
            false,
            () => {
              setDbValue(val);
              addLog(
                `[Write-Through] Database synchronously committed. Returning success to client.`,
                'success'
              );

              pushPacket(
                'e-cache-db',
                '#10b981',
                true,
                () => {
                  pushPacket(
                    'e-client-cache',
                    '#10b981',
                    true,
                    () => {
                      addLog(
                        `🎉 Write-Through Success! Cache and DB are fully synchronized to "${val}".`,
                        'success'
                      );
                      setIsSending(false);
                    },
                    'Success'
                  );
                },
                'ACK'
              );
            },
            `SYNC "${val}"`
          );
        },
        `SET "${val}"`
      );
    } else if (strategy === 'WRITE_BACK') {
      // WRITE-BACK: Write only to cache, immediately acknowledge. Flush asynchronously later!
      if (isCacheCrashed) {
        addLog(`❌ Write Failed! Write-Back requires active Cache node.`, 'error');
        setIsSending(false);
        return;
      }

      addLog(`[Write-Back] Writing "${val}" to Redis Cache only...`, 'write');

      pushPacket(
        'e-client-cache',
        '#ec4899',
        false,
        () => {
          setCacheData(val);

          // Stage in background write queue!
          writeBackQueueRef.current = { value: val };
          setWriteBackQueue({ value: val });
          addLog(
            `[Write-Back] Cache updated. Immediately returning SUCCESS response to client!`,
            'success'
          );

          pushPacket(
            'e-client-cache',
            '#10b981',
            true,
            () => {
              addLog(
                `🎉 Write-Back Success! Client write completed in 0.5ms. (Database write is pending in background)`,
                'success'
              );
              setIsSending(false);

              // Asynchronous background flush after 3 seconds!
              triggerAsyncFlush(val);
            },
            'Success'
          );
        },
        `SET "${val}"`
      );
    }
  };

  // Flush Write-Back queue asynchronously in background
  const triggerAsyncFlush = (val) => {
    addLog(
      `[Background] Asynchronous background timer scheduled to flush key to database.`,
      'system'
    );

    clearTimeout(flushTimeoutRef.current);
    flushTimeoutRef.current = setTimeout(() => {
      if (!writeBackQueueRef.current) return; // already handled or cancelled
      writeBackQueueRef.current = null;
      setWriteBackQueue(null);

      // Check live ref if cache has crashed in the meantime!
      if (isCacheCrashedRef.current) {
        addLog(
          `🟥 CRITICAL DATA LOSS! Cache crashed before background flush completed! The write "${val}" is lost forever.`,
          'error'
        );
        return;
      }

      // Cache is active, flush successfully to Database!
      addLog(`[Background] Flushing "${val}" from Cache buffer to Database...`, 'replicate');

      pushPacket(
        'e-cache-db',
        '#3b82f6',
        false,
        () => {
          setDbValue(val);
          addLog(
            `[Background] Asynchronous Database commit successful! Cache and DB are now synchronized.`,
            'success'
          );
        },
        `ASYNC FLUSH "${val}"`
      );
    }, 4500); // 4.5 seconds background lag
  };

  // Toggle Cache Online / Offline (Crash Node)
  const toggleCacheStatus = () => {
    const nextState = !isCacheCrashed;
    isCacheCrashedRef.current = nextState;
    setIsCacheCrashed(nextState);

    if (nextState) {
      addLog(`💥 Cache Server CRASHED! Redis is offline.`, 'error');
    } else {
      addLog(`🟢 Cache Server restored. Cache is empty (cold start).`, 'system');
      setCacheData(null); // cold start empty
    }
  };

  // Reset Lab
  const handleReset = () => {
    if (isSending) return;
    clearTimeout(flushTimeoutRef.current);
    packetsRef.current = [];
    isCacheCrashedRef.current = false;
    writeBackQueueRef.current = null;
    setDbValue('Active');
    setCacheData(null);
    setIsCacheCrashed(false);
    setWriteBackQueue(null);
    addLog("Lab reset. Database set to 'Active', Cache is empty.", 'system');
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
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>

        {/* Legend Overlay */}
        <div className="absolute top-4 left-4 bg-[#0a0f1e]/90 border border-pink-500/20 rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-pink-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            Caching Metrics
          </div>
          <div>
            💻 DB Value: <span className="text-blue-400 font-bold">"{dbData}"</span>
          </div>
          <div>
            ⚡ Cache Value:{' '}
            <span className="text-pink-400 font-bold">
              {cacheData === null ? 'null (Miss)' : `"${cacheData}"`}
            </span>
          </div>
          {writeBackQueue && (
            <div className="text-rose-400 font-bold animate-pulse">
              ⚠️ Pending Flush: "{writeBackQueue.value}"
            </div>
          )}
        </div>
      </div>

      {/* 2. Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Zap className="text-pink-400" size={24} /> Database Caching Strategies
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-pink-500/70 uppercase font-black mb-4">
          CONCEPT: DATA RETRIEVAL OPTIMIZATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Caching stores active data inside high-speed, volatile RAM memory (like Redis) to bypass
          heavy disk database reads, dramatically increasing read throughput and lowering latency.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          {/* Strategy tab selector */}
          <div className="space-y-1">
            <span className="text-slate-500 font-bold text-xs uppercase tracking-wider block font-mono">
              Select Caching Pattern
            </span>
            <ClientTabs
              tabs={[
                { id: 'CACHE_ASIDE', label: 'Cache-Aside' },
                { id: 'WRITE_THROUGH', label: 'Write-Through' },
                { id: 'WRITE_BACK', label: 'Write-Back' },
              ]}
              activeTab={strategy}
              onTabChange={(tabId) => {
                if (!isSending) {
                  setStrategy(tabId);
                  addLog(`Switched caching strategy to: ${tabId.replace('_', ' ')}.`, 'system');
                }
              }}
            />
          </div>

          {/* Strategy description box */}
          <div className="bg-slate-900/40 p-3 rounded border border-slate-800 text-[10px] text-slate-400 leading-relaxed font-mono">
            {strategy === 'CACHE_ASIDE' && (
              <span>
                <b>Cache-Aside (Lazy Loading):</b> App reads from cache first. If a <b>Miss</b>{' '}
                occurs, load row from DB, populate Cache, and return. Writes directly update DB and
                evict/invalidate the Cache.
                <b className="text-yellow-400"> Ideal for:</b> Read-heavy apps with resilient cache
                failovers.
              </span>
            )}
            {strategy === 'WRITE_THROUGH' && (
              <span>
                <b>Write-Through:</b> App writes directly to Cache. Cache then synchronously updates
                the DB before returning success.
                <b className="text-yellow-400"> Pros:</b> Cache is never stale.
                <b className="text-red-400"> Cons:</b> Higher write latency as we synchronously hit
                both cache and database.
              </span>
            )}
            {strategy === 'WRITE_BACK' && (
              <span>
                <b>Write-Back (Write-Behind):</b> App writes to Cache, which returns immediate
                success. Background workers asynchronously flush accumulated writes to DB.
                <b className="text-yellow-400"> Pros:</b> Ultra-fast writes!
                <b className="text-red-400"> Cons:</b> Crucial data loss risk if Cache crashes
                before flushing!
              </span>
            )}
          </div>

          {/* User actions */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="text-cyan-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Zap size={14} /> Client Database Operations
            </div>

            {/* Read action */}
            <button
              onClick={handleRead}
              disabled={isSending}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-mono py-2 rounded flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Search size={12} /> GET status (Read Key)
            </button>

            {/* Write actions */}
            <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => handleWrite('Premium')}
                  disabled={isSending}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-[10px] py-1.5 rounded transition-all cursor-pointer"
                >
                  SET status = "Premium"
                </button>
                <button
                  onClick={() => handleWrite('Inactive')}
                  disabled={isSending}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-[10px] py-1.5 rounded transition-all cursor-pointer"
                >
                  SET status = "Inactive"
                </button>
              </div>
            </div>
          </div>

          {/* Fault injection */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="text-rose-500 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <ShieldAlert size={14} /> Fault Injection Panel
            </div>

            <p className="text-[10px] text-slate-400 leading-normal">
              {strategy === 'WRITE_BACK' && writeBackQueue ? (
                <span className="text-yellow-400 font-semibold animate-pulse">
                  🔥 TRY THIS: Click "Kill Cache Server" now while the background write is pending
                  to simulate database write data loss!
                </span>
              ) : (
                <span>
                  Crash the Cache Server to verify fallback behavior in Cache-Aside or write
                  failures in Write-Through.
                </span>
              )}
            </p>

            <button
              onClick={toggleCacheStatus}
              className={`w-full py-2 rounded text-xs font-mono font-bold transition-all border cursor-pointer ${
                isCacheCrashed
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
              }`}
            >
              {isCacheCrashed ? '🟢 Restore Cache Server' : '💥 Kill Cache Server'}
            </button>
          </div>

          {/* Real-time System Event Terminal */}
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />

          <button
            onClick={handleReset}
            disabled={isSending}
            className="w-full py-2 border border-slate-700 text-slate-400 text-[10px] font-mono rounded hover:bg-slate-850 hover:text-white transition-colors cursor-pointer"
          >
            Reset Lab Simulation
          </button>
        </div>
      </div>
    </div>
  );
}
