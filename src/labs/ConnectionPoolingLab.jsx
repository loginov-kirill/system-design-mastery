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
} from 'lucide-react';

export default function ConnectionPoolingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'POOL_BORROW' | 'POOL_EXHAUSTION' | 'NO_POOL_OUTAGE'
  const [scenario, setScenario] = useState('POOL_BORROW');
  const [isRunning, setIsRunning] = useState(false);

  // Pool Configuration States
  const [poolSize, setPoolSize] = useState(3); // active sockets in pool (max 4)
  const [isQuerySlow, setIsQuerySlow] = useState(false); // simulates slow DB execution

  // Dynamic States of Connections: 'IDLE' | 'ACTIVE'
  const [connectionStates, setConnectionStates] = useState({
    conn_1: 'IDLE',
    conn_2: 'IDLE',
    conn_3: 'IDLE',
    conn_4: 'IDLE',
  });

  const [waitQueue, setWaitQueue] = useState([]);
  const [latencyResult, setLatencyResult] = useState(0);
  const [timeoutsCount, setTimeoutsCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Hikari Connection Pool manager active. Database pre-warmed sockets ready in memory.',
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
    const isNoPoolMode = scenario === 'NO_POOL_OUTAGE';

    const layoutNodes = [
      {
        id: 'client_threads',
        type: 'client',
        data: {
          label: 'Application Threads',
          subLabel: isNoPoolMode
            ? 'Opening fresh sockets'
            : `Queue Wait: ${waitQueue.length} threads`,
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 215 },
      },
      // Hikari Pool Manager
      {
        id: 'pool_manager',
        type: 'proxy',
        data: {
          label: isNoPoolMode ? 'Direct Connector' : 'HikariCP Pool',
          subLabel: isNoPoolMode ? 'No Caching Proxy' : `Warmed Sockets: ${poolSize}`,
          color: isNoPoolMode ? '#f43f5e' : '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 260, y: 215 },
      },
      // Database Connection sockets (Level 0)
      {
        id: 'conn_1',
        type: 'service',
        data: {
          label: 'Connection Socket 1',
          subLabel: isNoPoolMode ? 'TCP handshake needed' : `Status: [${connectionStates.conn_1}]`,
          color: isNoPoolMode
            ? '#64748b'
            : connectionStates.conn_1 === 'ACTIVE'
              ? '#a855f7'
              : '#10b981',
          isInteractive: true,
        },
        position: { x: 500, y: 20 },
      },
      {
        id: 'conn_2',
        type: 'service',
        data: {
          label: 'Connection Socket 2',
          subLabel: isNoPoolMode
            ? 'TCP handshake needed'
            : poolSize < 2
              ? 'OFFLINE (Closed)'
              : `Status: [${connectionStates.conn_2}]`,
          color: isNoPoolMode
            ? '#64748b'
            : poolSize < 2
              ? '#64748b'
              : connectionStates.conn_2 === 'ACTIVE'
                ? '#a855f7'
                : '#10b981',
          isCrashed: poolSize < 2,
          isInteractive: true,
        },
        position: { x: 500, y: 150 },
      },
      {
        id: 'conn_3',
        type: 'service',
        data: {
          label: 'Connection Socket 3',
          subLabel: isNoPoolMode
            ? 'TCP handshake needed'
            : poolSize < 3
              ? 'OFFLINE (Closed)'
              : `Status: [${connectionStates.conn_3}]`,
          color: isNoPoolMode
            ? '#64748b'
            : poolSize < 3
              ? '#64748b'
              : connectionStates.conn_3 === 'ACTIVE'
                ? '#a855f7'
                : '#10b981',
          isCrashed: poolSize < 3,
          isInteractive: true,
        },
        position: { x: 500, y: 280 },
      },
      {
        id: 'conn_4',
        type: 'service',
        data: {
          label: 'Connection Socket 4',
          subLabel: isNoPoolMode
            ? 'TCP handshake needed'
            : poolSize < 4
              ? 'OFFLINE (Closed)'
              : `Status: [${connectionStates.conn_4}]`,
          color: isNoPoolMode
            ? '#64748b'
            : poolSize < 4
              ? '#64748b'
              : connectionStates.conn_4 === 'ACTIVE'
                ? '#a855f7'
                : '#10b981',
          isCrashed: poolSize < 4,
          isInteractive: true,
        },
        position: { x: 500, y: 410 },
      },
      // PostgreSQL database
      {
        id: 'database_server',
        type: 'db',
        data: {
          label: 'PostgreSQL DB',
          subLabel: 'Sockets on disk',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 740, y: 215 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-pool',
        source: 'client_threads',
        target: 'pool_manager',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-pool-conn1',
        source: 'pool_manager',
        target: 'conn_1',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },
      {
        id: 'e-pool-conn2',
        source: 'pool_manager',
        target: 'conn_2',
        type: 'packetEdge',
        style: { stroke: '#10b981', opacity: poolSize >= 2 ? 1 : 0.15 },
        data: { color: '#10b981', packets: [] },
      },
      {
        id: 'e-pool-conn3',
        source: 'pool_manager',
        target: 'conn_3',
        type: 'packetEdge',
        style: { stroke: '#10b981', opacity: poolSize >= 3 ? 1 : 0.15 },
        data: { color: '#10b981', packets: [] },
      },
      {
        id: 'e-pool-conn4',
        source: 'pool_manager',
        target: 'conn_4',
        type: 'packetEdge',
        style: { stroke: '#10b981', opacity: poolSize >= 4 ? 1 : 0.15 },
        data: { color: '#10b981', packets: [] },
      },

      {
        id: 'e-conn1-db',
        source: 'conn_1',
        target: 'database_server',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-conn2-db',
        source: 'conn_2',
        target: 'database_server',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: poolSize >= 2 ? 1 : 0.15 },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-conn3-db',
        source: 'conn_3',
        target: 'database_server',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: poolSize >= 3 ? 1 : 0.15 },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-conn4-db',
        source: 'conn_4',
        target: 'database_server',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: poolSize >= 4 ? 1 : 0.15 },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, poolSize, connectionStates, waitQueue, setNodes, setEdges]);

  // Execute pool connection lease & SQL query
  const handleQueryInPool = (threadName = 'Thread #1') => {
    if (isRunning && scenario === 'POOL_BORROW') return;
    setIsRunning(true);

    const isNoPoolMode = scenario === 'NO_POOL_OUTAGE';

    addLog(`[App Thread] ${threadName} requesting Database transaction...`, 'read');
    updateNodeData('client_threads', { subLabel: 'Requesting socket...' });

    // Client -> Pool Manager
    pushPacket('e-client-pool', '#22d3ee', false, () => {
      if (isNoPoolMode) {
        // Direct Direct Socket Outage (slow handshake + db process block)
        addLog(
          `[App Thread] Bypassing Pool. Initializing fresh physical TCP + SSL handshake socket on DB port 5432...`,
          'error'
        );
        setLatencyResult(250); // 250ms handshake overhead

        // Animate slow handshakes to database
        pushPacket(
          'e-pool-conn1',
          '#f43f5e',
          false,
          () => {
            pushPacket(
              'e-conn1-db',
              '#f43f5e',
              false,
              () => {
                addLog(
                  '[PostgreSQL] Handshake success. Socket allocated. Executing SQL query...',
                  'system'
                );

                setTimeout(() => {
                  // Return results
                  pushPacket('e-conn1-db', '#f43f5e', true, () => {
                    pushPacket('e-pool-conn1', '#f43f5e', true, () => {
                      pushPacket(
                        'e-client-pool',
                        '#22d3ee',
                        true,
                        () => {
                          addLog(
                            `[PostgreSQL] Socket closed/reaped. Connection teardown complete.`,
                            'system'
                          );
                          addLog(
                            `❌ Direct Write finished. Total duration: 250ms (Handshake: 200ms, SQL: 50ms). Exhausts process limits!`,
                            'error'
                          );
                          updateNodeData('client_threads', { subLabel: 'Application Threads' });
                          setIsRunning(false);
                        },
                        '200 OK'
                      );
                    });
                  });
                }, 800);
              },
              'TCP_SYN_ACK'
            );
          },
          'TCP_SYN'
        );
        return;
      }

      // Hikari Pool Standard Path (Lend warm connection instantly!)
      addLog(
        '[HikariCP] Searching active pool directories for IDLE connection sockets...',
        'system'
      );

      // Find first available idle connection within limits of poolSize
      let targetConn = null;
      if (connectionStates.conn_1 === 'IDLE') targetConn = 'conn_1';
      else if (connectionStates.conn_2 === 'IDLE' && poolSize >= 2) targetConn = 'conn_2';
      else if (connectionStates.conn_3 === 'IDLE' && poolSize >= 3) targetConn = 'conn_3';
      else if (connectionStates.conn_4 === 'IDLE' && poolSize >= 4) targetConn = 'conn_4';

      if (!targetConn) {
        // Pool Exhaustion! Add to wait queue
        addLog(
          `⚠️ [HikariCP Warning] Pool exhausted! All ${poolSize} sockets are ACTIVE. Queuing ${threadName} (Timeout: 5s)...`,
          'error'
        );
        setWaitQueue((prev) => [...prev, threadName]);

        if (isQuerySlow) {
          // Slow query causes timeout exhaustion
          setTimeoutsCount((prev) => prev + 1);
          setTimeout(() => {
            setWaitQueue((prev) => prev.filter((t) => t !== threadName));
            addLog(
              `💥 [HikariCP Timeout] ${threadName} timed out waiting for socket! Threw SQLTransientConnectionException.`,
              'error'
            );

            pushPacket(
              'e-client-pool',
              '#f43f5e',
              true,
              () => {
                setIsRunning(false);
                updateNodeData('client_threads', { subLabel: 'Connection timeout! ❌' });
              },
              '500_TIMEOUT'
            );
          }, 4000); // Wait timeout
        } else {
          // Standard queue resolution
          setTimeout(() => {
            addLog(
              `[HikariCP Queue] Sockets released. Allocating Connection to queued ${threadName}.`,
              'replicate'
            );
            setWaitQueue((prev) => prev.filter((t) => t !== threadName));
            leaseWarmedConnection('conn_1', threadName);
          }, 1500);
        }
        return;
      }

      leaseWarmedConnection(targetConn, threadName);
    });

    const leaseWarmedConnection = (connId, tName) => {
      setConnectionStates((prev) => ({ ...prev, [connId]: 'ACTIVE' }));
      addLog(
        `[HikariCP] Connection socket leased in <0.2ms! Executing SQL via ${connId.toUpperCase()}...`,
        'success'
      );
      setLatencyResult(50); // only 50ms (no handshake overhead!)

      const connEdge = `e-pool-${connId === 'conn_1' ? 'conn1' : connId === 'conn_2' ? 'conn2' : connId === 'conn_3' ? 'conn3' : 'conn4'}`;
      const dbEdge = `e-${connId === 'conn_1' ? 'conn1' : connId === 'conn_2' ? 'conn2' : connId === 'conn_3' ? 'conn3' : 'conn4'}-db`;

      // Pool -> Connection -> Database
      pushPacket(connEdge, '#a855f7', false, () => {
        pushPacket(
          dbEdge,
          '#eab308',
          false,
          () => {
            addLog(
              `[PostgreSQL] Committed SQL select transaction. Returning records payload.`,
              'success'
            );

            setTimeout(
              () => {
                pushPacket(dbEdge, '#eab308', true, () => {
                  pushPacket(connEdge, '#a855f7', true, () => {
                    // Return connection back to IDLE
                    setConnectionStates((prev) => ({ ...prev, [connId]: 'IDLE' }));
                    addLog(
                      `[HikariCP] Returned socket ${connId.toUpperCase()} back to warm pool directory.`,
                      'success'
                    );

                    pushPacket(
                      'e-client-pool',
                      '#10b981',
                      true,
                      () => {
                        addLog(
                          `✅ Query complete! Leased socket in <1ms, Query took 50ms. Total: 51ms.`,
                          'success'
                        );
                        updateNodeData('client_threads', { subLabel: 'Application Threads' });
                        setIsRunning(false);
                      },
                      '200 OK'
                    );
                  });
                });
              },
              isQuerySlow ? 3000 : 800
            ); // 3 seconds query latency simulation
          },
          'SELECT * FROM users'
        );
      });
    };
  };

  // Simulate High Concurrency Thread Spike
  const handleSimulateThreadSpike = () => {
    if (isRunning) return;
    addLog(
      '🚨 [Load Generator] Triggering high-concurrency thread spike: firing 5 concurrent queries...',
      'write'
    );

    // Fire concurrent threads
    handleQueryInPool('Thread #1');
    setTimeout(() => handleQueryInPool('Thread #2'), 100);
    setTimeout(() => handleQueryInPool('Thread #3'), 200);
    setTimeout(() => handleQueryInPool('Thread #4'), 300);
    setTimeout(() => handleQueryInPool('Thread #5'), 400);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setPoolSize(3);
    setConnectionStates({
      conn_1: 'IDLE',
      conn_2: 'IDLE',
      conn_3: 'IDLE',
      conn_4: 'IDLE',
    });
    setWaitQueue([]);
    setLatencyResult(0);
    setTimeoutsCount(0);
    setIsQuerySlow(false);
    setIsRunning(false);
    addLog('Hikari Connection Pool manager state reset.', 'system');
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
            Pool Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block" />
            <span className="text-slate-300">Warmed Connection (Idle, ready)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-purple-400 font-bold">Leased Socket (Active Query)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block" />
            <span className="text-rose-400 font-bold">Unallocated / Offline / Outage</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Server className="text-[var(--sb-accent-ink)]" size={24} /> Pool Engine
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: DATABASE CONNECTION POOLING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Opening a physical database connection for every single transaction is extremely slow
          because it requires full TCP handshakes, SSL/TLS, and authentication. A{' '}
          <strong>Connection Pool (HikariCP)</strong> solves this by maintaining a pool of
          pre-warmed, pre-authenticated connection sockets. Threads borrow sockets in &lt;1ms,
          execute queries, and return them instantly.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Pooling Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'POOL_BORROW', label: 'Warmed Lease' },
                { id: 'POOL_EXHAUSTION', label: 'Pool Exhaustion' },
                { id: 'NO_POOL_OUTAGE', label: 'No-Pool Outage' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'POOL_BORROW' ? 'Pre-Warmed Connection Leasing' : tab === 'POOL_EXHAUSTION' ? 'Connection Pool Exhaustion & Queue Timeouts' : 'Direct Database Socket Allocation Outage'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'POOL_BORROW' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Pre-Warmed Borrowing
              </h4>
              <p className="text-[11px] text-slate-400 mb-2">
                Click Execute to lease an idle connection from the pool. Watch it instantly glow
                purple and return to green when finished.
              </p>

              <button
                onClick={() => handleQueryInPool('Thread #1')}
                disabled={isRunning}
                className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Execute Query (Lease Warm Socket)
              </button>
            </div>
          )}

          {scenario === 'POOL_EXHAUSTION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Pool Sizing & Concurrency
              </h4>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1.5 font-mono">
                  <span>Pool Sockets Limit:</span>
                  <span className="text-[var(--sb-accent-ink)] font-bold">
                    {poolSize} Connections
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="4"
                  step="1"
                  value={poolSize}
                  onChange={(e) => setPoolSize(Number(e.target.value))}
                  disabled={isRunning}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Wait Queue Size:</span>
                  <span className="text-purple-400 font-bold">{waitQueue.length} threads</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Hikari Timeouts:</span>
                  <span className="text-red-400 font-bold">{timeoutsCount} exceptions</span>
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Database Performance
                </label>
                <ClientTabs
                  tabs={[
                    { id: false, label: 'Fast Query (50ms)' },
                    { id: true, label: 'Slow Query (3000ms)' },
                  ]}
                  activeTab={isQuerySlow}
                  onTabChange={(slow) => !isRunning && setIsQuerySlow(slow)}
                />
              </div>

              <button
                onClick={handleSimulateThreadSpike}
                disabled={isRunning}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 mt-1"
              >
                <Cpu size={12} /> Trigger Thread Spike (5 Concurrencies)
              </button>
            </div>
          )}

          {scenario === 'NO_POOL_OUTAGE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide">
                Direct Handshake Outage
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed mb-2">
                Without connection pooling, the application experiences massive 250ms latency (200ms
                spent in TCP handshakes and Auth). This limits DB process throughput and triggers
                resource outages under concurrent load.
              </p>

              <button
                onClick={() => handleQueryInPool('Thread #Direct')}
                disabled={isRunning}
                className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-mono text-xs py-2 rounded cursor-pointer disabled:opacity-50"
              >
                Execute Query (Direct Handshake - No Pool)
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              disabled={isRunning}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Pool State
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
