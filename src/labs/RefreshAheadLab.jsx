import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Layers, Play, RefreshCw, Send, Database, Server, Timer } from 'lucide-react';

export default function RefreshAheadLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const [isRunning, setIsRunning] = useState(false);
  const [useRefreshAhead, setUseRefreshAhead] = useState(true);

  // States
  const [cacheVal, setCacheVal] = useState('Apple');
  const [cacheTTL, setCacheTTL] = useState(10); // starting TTL (seconds)
  const [queryLatency, setQueryLatency] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Refresh-Ahead Caching active. Preemptive background refreshes enabled.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const ttlTimerRef = useRef(null);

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

  useEffect(() => {
    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Web Client',
          subLabel: 'Querying hot data',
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
          subLabel: cacheTTL <= 0 ? 'EXPIRED (Empty)' : `Val: "${cacheVal}" • TTL: ${cacheTTL}s`,
          color: cacheTTL <= 0 ? '#64748b' : cacheTTL <= 3 ? '#eab308' : '#6366f1',
        },
        position: { x: 550, y: 50 },
      },
      {
        id: 'db_node',
        type: 'db',
        data: { label: 'Primary DB', subLabel: 'Item Val: "Apple"', color: '#eab308' },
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
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [cacheVal, cacheTTL, isRunning, setNodes, setEdges]);

  // TTL Countdown Loop
  useEffect(() => {
    ttlTimerRef.current = setInterval(() => {
      setCacheTTL((prev) => {
        if (prev <= 1) {
          return 0; // expired
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(ttlTimerRef.current);
  }, []);

  const handleQuery = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog('[Client] Initiating GET /inventory/item query...', 'read');

    pushPacket('e-client-app', '#22d3ee', false, () => {
      updateNodeData('app_service', { subLabel: 'Querying Cache...' });

      pushPacket('e-app-cache', '#6366f1', false, () => {
        const isHit = cacheTTL > 0;

        if (isHit) {
          setQueryLatency(1);
          addLog(
            '🟢 [Redis Cache] CACHE HIT! Returning value instantly from RAM (1ms).',
            'success'
          );

          // Check if TTL is close to expiration (e.g., <= 3 seconds remaining) for Refresh-Ahead
          const triggerRefresh = useRefreshAhead && cacheTTL <= 3;

          pushPacket('e-app-cache', '#6366f1', true, () => {
            pushPacket(
              'e-client-app',
              '#10b981',
              true,
              () => {
                setIsRunning(false);
              },
              `Val: "${cacheVal}"`
            );

            if (triggerRefresh) {
              // Asynchronous background pre-refresh trigger
              addLog(
                `⚠️ [Refresh-Ahead] Preemptive Trigger! TTL is low (${cacheTTL}s). Launching async task to reload from DB...`,
                'replicate'
              );

              pushPacket(
                'e-app-db',
                '#eab308',
                false,
                () => {
                  addLog(
                    "[Primary DB] Read disk block. Retrieved item state 'Apple' (100ms background latency).",
                    'system'
                  );

                  pushPacket('e-app-db', '#eab308', true, () => {
                    setCacheTTL(10); // reset TTL back to 10s
                    addLog(
                      '🎉 [Refresh-Ahead] Cache reloaded asynchronously in background! TTL reset to 10s. Future client lookups spared from Cache Miss.',
                      'success'
                    );
                  });
                },
                'BG_READ'
              );
            }
          });
        } else {
          // Cache Miss: read from Database (blocking 100ms)
          setQueryLatency(100);
          addLog(
            '❌ [Redis Cache] CACHE MISS! Key expired. Querying slow database disk...',
            'error'
          );
          updateNodeData('app_service', { subLabel: 'Cache Miss! Querying DB...' });

          pushPacket(
            'e-app-db',
            '#eab308',
            false,
            () => {
              addLog("[Primary DB] Read disk block. Returned item state 'Apple'.", 'system');

              pushPacket('e-app-db', '#eab308', true, () => {
                addLog('[App Server] Writing retrieved value to Redis to warm cache...', 'system');

                pushPacket(
                  'e-app-cache',
                  '#6366f1',
                  false,
                  () => {
                    setCacheVal('Apple');
                    setCacheTTL(10);
                    addLog("[Redis Cache] Cache warmed. Key 'item' set with TTL = 10s.", 'success');

                    pushPacket('e-app-cache', '#6366f1', true, () => {
                      pushPacket(
                        'e-client-app',
                        '#10b981',
                        true,
                        () => {
                          setIsRunning(false);
                        },
                        'Val: "Apple"'
                      );
                    });
                  },
                  'SET_CACHE'
                );
              });
            },
            'SELECT_ROW'
          );
        }
      });
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setCacheVal('Apple');
    setCacheTTL(10);
    setQueryLatency(0);
    setUseRefreshAhead(true);
    setIsRunning(false);
    addLog('Refresh-Ahead system reset.', 'system');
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
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Refresh-Ahead
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: PREEMPTIVE CACHE RELOADING
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          The <strong>Refresh-Ahead Caching</strong> pattern eliminates cache miss latencies on hot
          keys. When a hot key is read close to its expiration TTL, the engine returns the cached
          value instantly and asynchronously launches a background thread to reload the data from
          the database, extending the key's TTL in memory preemptively.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Configuration
            </h4>
            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1">
                Preemptive Refresh Strategy
              </label>
              <ClientTabs
                tabs={[
                  { id: true, label: 'Refresh-Ahead ON' },
                  { id: false, label: 'Standard TTL (Off)' },
                ]}
                activeTab={useRefreshAhead}
                onTabChange={(st) => !isRunning && setUseRefreshAhead(st)}
              />
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Simulation Controls
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1.5 mb-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Query Latency:</span>
                <span
                  className={`font-bold ${queryLatency > 10 ? 'text-yellow-400' : 'text-emerald-400'}`}
                >
                  {queryLatency ? `${queryLatency} ms` : 'N/A'}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleQuery}
                disabled={isRunning}
                className="flex-1 sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Query Hot Key
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-2 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-all cursor-pointer"
              >
                Reset
              </button>
            </div>
            <p className="text-[9px] text-slate-500 leading-normal italic">
              Tip: Wait until the TTL countdown drops to 3 seconds or below, then click "Query Hot
              Key" to watch the background pre-refresh trigger in real-time!
            </p>
          </div>
        </div>

        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-44" />
        </div>
      </div>
    </div>
  );
}
