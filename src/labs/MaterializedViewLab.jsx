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
  ShieldCheck,
  Activity,
} from 'lucide-react';

export default function MaterializedViewLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'VIEW_COMPARE' | 'MANUAL_REFRESH' | 'INCREMENTAL_SYNC'
  const [scenario, setScenario] = useState('VIEW_COMPARE');
  const [isRunning, setIsRunning] = useState(false);

  // Configuration States
  const [useMaterialized, setUseMaterialized] = useState(false); // standard view vs materialized view
  const [isIncrementalSync, setIsIncrementalSync] = useState(false);

  // Storage States
  const [baseSalesCount, setBaseSalesCount] = useState(10);
  const [baseSalesSum, setBaseSalesSum] = useState(1000);

  const [mvSalesCount, setMvSalesCount] = useState(10);
  const [mvSalesSum, setMvSalesSum] = useState(1000);

  // Stats Counters
  const [cpuLoad, setCpuLoad] = useState(5); // % CPU load on Database
  const [queryLatency, setQueryLatency] = useState(0); // ms

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Materialized View engine active. Transactional base tables ready.',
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
          subLabel: 'Dashboard stats querying',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Query Coordinator Broker
      {
        id: 'db_router',
        type: 'server',
        data: {
          label: 'Query Coordinator',
          subLabel: isRunning ? '⚡ Executing Query... ⚙️' : 'Status: Idle 💤',
          color: '#10b981',
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Transaction Base tables
      {
        id: 'base_tables',
        type: 'db',
        data: {
          label: 'Transactional Tables',
          subLabel: `Database: ${baseSalesCount} sales (Sum: $${baseSalesSum})`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 550, y: 60 },
      },
      // Materialized physical view table
      {
        id: 'materialized_view',
        type: 'db',
        data: {
          label: 'Materialized View',
          subLabel: `Physical Cache: $${mvSalesSum} (Count: ${mvSalesCount})`,
          color: '#ec4899',
          isInteractive: true,
        },
        position: { x: 550, y: 310 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-router',
        source: 'client_app',
        target: 'db_router',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-router-base',
        source: 'db_router',
        target: 'base_tables',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-router-view',
        source: 'db_router',
        target: 'materialized_view',
        type: 'packetEdge',
        style: { stroke: '#ec4899' },
        data: { color: '#ec4899', packets: [] },
      },

      // Async/Sync background refresh channel from base to materialized view
      {
        id: 'e-base-view-refresh',
        source: 'base_tables',
        target: 'materialized_view',
        type: 'packetEdge',
        style: { stroke: '#ec4899', strokeDasharray: '3 3' },
        data: { color: '#ec4899', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    baseSalesCount,
    baseSalesSum,
    mvSalesCount,
    mvSalesSum,
    isRunning,
    setNodes,
    setEdges,
  ]);

  // Execute base table write transactions
  const handleIngestWrite = (amount) => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`[Client] Write committed: Ingested sales invoice (+$${amount})`, 'read');
    updateNodeData('client_app', { subLabel: 'Triggering SQL write...' });

    // Client -> Coordinator -> Base Tables
    pushPacket('e-client-router', '#22d3ee', false, () => {
      pushPacket(
        'e-router-base',
        '#eab308',
        false,
        () => {
          const nextCount = baseSalesCount + 1;
          const nextSum = baseSalesSum + amount;

          setBaseSalesCount(nextCount);
          setBaseSalesSum(nextSum);
          addLog(
            `[PostgreSQL Base] Committed INSERT row to 'sales' table. Total is now $${nextSum}.`,
            'success'
          );

          if (isIncrementalSync) {
            // Real-time incremental trigger-sync view updates
            addLog(
              '[Postgres Trigger] Sync update: Incremental trigger triggered. Updating Materialized View.',
              'replicate'
            );
            updateNodeData('base_tables', { subLabel: 'Executing sync triggers...' });

            pushPacket('e-base-view-refresh', '#ec4899', false, () => {
              setMvSalesCount(nextCount);
              setMvSalesSum(nextSum);
              addLog(
                `[Materialized View] Incremental update successful: Cache updated synchronously in <2ms.`,
                'success'
              );

              pushPacket('e-base-view-refresh', '#ec4899', true, () => {
                updateNodeData('base_tables', { subLabel: `Database: ${nextCount} sales` });
                finishWrite();
              });
            });
            return;
          }

          // Standard manual/batch mode writes: do not update MV!
          addLog(
            '[PostgreSQL] Transaction complete. Materialized View table left stale until next refresh loop.',
            'system'
          );
          finishWrite();
        },
        'INSERT_INTO_SALES'
      );
    });

    const finishWrite = () => {
      pushPacket('e-client-router', '#22d3ee', true, () => {
        updateNodeData('client_app', { subLabel: 'Dashboard stats querying' });
        setIsRunning(false);
      });
    };
  };

  // Execute Dashboard Query simulation (Comparing standard vs materialized queries)
  const handleQueryStatistics = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog('[Client] Requesting metrics: GET /sales/aggregated-analytics', 'read');
    updateNodeData('client_app', { subLabel: 'Querying dashboard...' });

    // Client -> Coordinator
    pushPacket('e-client-router', '#22d3ee', false, () => {
      if (useMaterialized) {
        // Materialized View: reads directly from MV disk cache instantly
        addLog(
          "[Query Coordinator] Materialized View Mode: Querying 'sales_mv_summary' table directly. Bypassing heavy base tables.",
          'system'
        );
        setCpuLoad(2);
        setQueryLatency(1); // 1ms

        pushPacket(
          'e-router-view',
          '#ec4899',
          false,
          () => {
            const isStale = mvSalesSum < baseSalesSum;

            if (isStale) {
              addLog(
                `⚠️ [Materialized View Warning] STALE READ! Read value: $${mvSalesSum}, but latest base tables state is $${baseSalesSum}.`,
                'error'
              );
            } else {
              addLog(
                `[Materialized View] Cache Hit: Retrieved pre-aggregated analytics instantly: Sales: $${mvSalesSum}.`,
                'success'
              );
            }

            pushPacket('e-router-view', '#ec4899', true, () => {
              pushPacket(
                'e-client-router',
                '#22d3ee',
                true,
                () => {
                  addLog(
                    `✅ Query succeeded! Client retrieved balance aggregate: $${mvSalesSum} in 1ms.`,
                    isStale ? 'error' : 'success'
                  );
                  setCpuLoad(5);
                  updateNodeData('client_app', { subLabel: 'Dashboard stats querying' });
                  setIsRunning(false);
                },
                `$${mvSalesSum}`
              );
            });
          },
          'SELECT_ALL_FROM_MV'
        );
      } else {
        // Standard View: Executes heavy aggregate query on the fly on base tables (slow / heavy CPU)
        addLog(
          '[Query Coordinator] Standard View Mode: Executing heavy dynamic joins and aggregations on raw transactional rows: `SELECT SUM(amount) FROM sales JOIN ...`',
          'system'
        );
        setCpuLoad(85); // 85% cpu spike!
        setQueryLatency(150); // 150ms

        pushPacket(
          'e-router-base',
          '#eab308',
          false,
          () => {
            addLog(
              `[PostgreSQL base] CPU Spike (85%): Scanning ${baseSalesCount} raw sales database rows to compile average and sum results.`,
              'system'
            );

            setTimeout(() => {
              pushPacket('e-router-base', '#eab308', true, () => {
                pushPacket(
                  'e-client-router',
                  '#22d3ee',
                  true,
                  () => {
                    addLog(
                      `✅ Query succeeded! Client calculated fresh balance aggregate: $${baseSalesSum} in 150ms. (Heavy db lock overhead)`,
                      'success'
                    );
                    setCpuLoad(5);
                    updateNodeData('client_app', { subLabel: 'Dashboard stats querying' });
                    setIsRunning(false);
                  },
                  `$${baseSalesSum}`
                );
              });
            }, 1500); // 1.5s delay representing heavy aggregate query
          },
          'SELECT_SUM_JOIN_COMPLEX'
        );
      }
    });
  };

  // Execute full batch Materialized View refresh (equivalent to REFRESH MATERIALIZED VIEW in PostgreSQL)
  const handleRefreshMaterializedView = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(
      '[Cron Job] Triggered Manual Refresh: `REFRESH MATERIALIZED VIEW sales_mv_summary`',
      'write'
    );
    updateNodeData('materialized_view', { subLabel: 'Compiling batch view...' });

    // Base tables -> Materialized View
    pushPacket(
      'e-base-view-refresh',
      '#ec4899',
      false,
      () => {
        addLog(
          '[Postgres Engine] Processing aggregate query in background. Writing final results to physical view table on disk.',
          'system'
        );

        setTimeout(() => {
          setMvSalesCount(baseSalesCount);
          setMvSalesSum(baseSalesSum);
          addLog(
            `[Materialized View] Refresh Complete! Physical view table synchronized to latest base table offset: $${baseSalesSum}.`,
            'success'
          );

          pushPacket('e-base-view-refresh', '#ec4899', true, () => {
            updateNodeData('materialized_view', { subLabel: `Physical Cache: $${baseSalesSum}` });
            setIsRunning(false);
          });
        }, 1500);
      },
      'BATCH_COMPACTION_MV'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setBaseSalesCount(10);
    setBaseSalesSum(1000);
    setMvSalesCount(10);
    setMvSalesSum(1000);
    setUseMaterialized(false);
    setIsIncrementalSync(false);
    setCpuLoad(5);
    setQueryLatency(0);
    setIsRunning(false);
    addLog('Materialized View engine states reset.', 'system');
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
            Materialized View Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-slate-300">Base Tables (Normalized / Transactional)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#ec4899] rounded-full inline-block animate-pulse" />
            <span className="text-pink-400 font-bold">
              Materialized View (Physically Cached table)
            </span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Materialized View
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: PRE-COMPUTED QUERY OPTIMIZATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Executing heavy aggregate queries and complex joins on normalized tables on the fly slows
          down database performance as data grows. The <strong>Materialized View Pattern</strong>{' '}
          resolves this by pre-computing, pre-aggregating, and physically saving query results onto
          a dedicated cache table on disk. Queries fetch results instantly, though views require
          scheduled refreshes to avoid stale data.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Refresh Strategy Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'VIEW_COMPARE', label: 'Query Performance' },
                { id: 'MANUAL_REFRESH', label: 'Manual Refresh' },
                { id: 'INCREMENTAL_SYNC', label: 'Incremental Sync' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched Materialized scenario to: ${tab === 'VIEW_COMPARE' ? 'Query Performance (Standard vs Materialized)' : tab === 'MANUAL_REFRESH' ? 'Manual Batch view refreshes' : 'Real-time incremental trigger-sync updates'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'VIEW_COMPARE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Query Performance Comparison
              </h4>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Active Query Target
                </label>
                <ClientTabs
                  tabs={[
                    { id: false, label: 'Standard Dynamic View' },
                    { id: true, label: 'Materialized View Table' },
                  ]}
                  activeTab={useMaterialized}
                  onTabChange={(mv) => !isRunning && setUseMaterialized(mv)}
                />
              </div>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[11px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Database CPU Spike:</span>
                  <span
                    className={`font-bold ${cpuLoad > 50 ? 'text-red-500 animate-pulse' : 'text-emerald-400'}`}
                  >
                    {cpuLoad}% CPU
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                  <span className="text-slate-500">Query Latency:</span>
                  <span
                    className={`font-bold ${queryLatency > 50 ? 'text-yellow-400' : 'text-emerald-400'}`}
                  >
                    {queryLatency ? `${queryLatency} ms` : 'N/A'}
                  </span>
                </div>
              </div>

              <button
                onClick={handleQueryStatistics}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Activity size={12} /> Query Aggregated Statistics
              </button>
            </div>
          )}

          {scenario === 'MANUAL_REFRESH' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Batch View Refresh
              </h4>
              <p className="text-[11px] text-slate-400">
                Insert raw sales into base tables. The materialized cache stays stale until you
                execute a full batch refresh job to rebuild the disk tablespace.
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => handleIngestWrite(100)}
                  disabled={isRunning}
                  className="flex-1 border border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10 font-mono py-1.5 rounded text-xs cursor-pointer disabled:opacity-30"
                >
                  Write: +$100 Sales
                </button>
                <button
                  onClick={handleRefreshMaterializedView}
                  disabled={isRunning || baseSalesSum === mvSalesSum}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 font-mono"
                >
                  REFRESH VIEW
                </button>
              </div>
            </div>
          )}

          {scenario === 'INCREMENTAL_SYNC' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Incremental trigger Updates
              </h4>
              <p className="text-[11px] text-slate-400">
                Toggle Incremental Sync. With sync active, database triggers automatically propagate
                inserts directly to the materialized view synchronously on every commit.
              </p>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Incremental Trigger Status
                </label>
                <ClientTabs
                  tabs={[
                    { id: false, label: 'Manual Refresh (Batch)' },
                    { id: true, label: 'Trigger Sync (Real-time)' },
                  ]}
                  activeTab={isIncrementalSync}
                  onTabChange={(sync) => !isRunning && setIsIncrementalSync(sync)}
                />
              </div>

              <button
                onClick={() => handleIngestWrite(50)}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 mt-1"
              >
                Write: +$50 Sales (Incremental Trigger test)
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Protocol State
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
