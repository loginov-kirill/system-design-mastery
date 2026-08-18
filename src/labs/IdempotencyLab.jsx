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
  AlertTriangle,
} from 'lucide-react';

export default function IdempotencyLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'DUPLICATE_HAZARD' | 'IDEMPOTENT_SUCCESS' | 'CONCURRENT_409'
  const [scenario, setScenario] = useState('DUPLICATE_HAZARD');
  const [isRunning, setIsRunning] = useState(false);

  // System States
  const [isIdempotencyOn, setIsIdempotencyOn] = useState(false);
  const [redisKeys, setRedisKeys] = useState({}); // key -> { status, response }
  const [postgresLedger, setPostgresLedger] = useState([]); // array of charges: e.g. [100, 100]

  // Simulation controls
  const [simulateTimeout, setSimulateTimeout] = useState(true);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Idempotency engine active. API gateway interceptor standing by.',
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
    const totalChargedVal = postgresLedger.reduce((a, b) => a + b, 0);

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Web Checkout App',
          subLabel: 'Submitting payment',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Idempotency Interceptor Gateway Proxy
      {
        id: 'idempotency_proxy',
        type: 'proxy',
        data: {
          label: 'Idempotency Proxy',
          subLabel: isIdempotencyOn ? '🟢 Shield Active' : '🔴 Bypass (Disabled)',
          color: isIdempotencyOn ? '#10b981' : '#f43f5e',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Redis Cache for keys
      {
        id: 'redis_cache',
        type: 'db',
        data: {
          label: 'Redis Key Cache',
          subLabel: isIdempotencyOn ? `Keys Saved: ${Object.keys(redisKeys).length}` : 'Bypassed',
          color: isIdempotencyOn ? '#ec4899' : '#64748b',
          isInteractive: true,
        },
        position: { x: 260, y: 50 },
      },
      // Core Billing Service
      {
        id: 'billing_service',
        type: 'server',
        data: {
          label: 'Billing Service',
          subLabel: 'Charges Cards',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 540, y: 190 },
      },
      // Accounting Database Ledger
      {
        id: 'database_server',
        type: 'db',
        data: {
          label: 'PostgreSQL',
          subLabel: `Total Ledger: $${totalChargedVal} (${postgresLedger.length} items)`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 780, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-proxy',
        source: 'client_app',
        target: 'idempotency_proxy',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-proxy-cache',
        source: 'idempotency_proxy',
        target: 'redis_cache',
        type: 'packetEdge',
        style: { stroke: '#ec4899', opacity: isIdempotencyOn ? 1 : 0.15 },
        data: { color: '#ec4899', packets: [] },
      },
      {
        id: 'e-proxy-service',
        source: 'idempotency_proxy',
        target: 'billing_service',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },

      {
        id: 'e-service-db',
        source: 'billing_service',
        target: 'database_server',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, isIdempotencyOn, redisKeys, postgresLedger, setNodes, setEdges]);

  // Synchronize scenario properties
  useEffect(() => {
    if (scenario === 'DUPLICATE_HAZARD') {
      setIsIdempotencyOn(false);
    } else {
      setIsIdempotencyOn(true);
    }
  }, [scenario]);

  // Execute Payment transaction flow
  const handleExecutePayment = (keyName = 'key_999') => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(
      `[Client] Submitting transaction: Charge $100 (Header: Idempotency-Key = "${keyName}").`,
      'read'
    );
    updateNodeData('client_app', { subLabel: `POST /charge (Key: ${keyName})...` });

    // Client -> Proxy Interceptor
    pushPacket('e-client-proxy', '#22d3ee', false, () => {
      if (!isIdempotencyOn) {
        // No-Idempotency mode direct hazard flow
        addLog(
          '[Idempotency Proxy] Shield disabled. Bypassing key checks, forwarding direct to Billing Service.',
          'system'
        );
        updateNodeData('idempotency_proxy', { subLabel: 'Bypassing checks...' });

        proceedBillingService(keyName);
        return;
      }

      // Idempotency Mode Active
      addLog(
        `[Idempotency Proxy] Shield Active. Querying Redis cache for key: "${keyName}"...`,
        'system'
      );
      updateNodeData('idempotency_proxy', { subLabel: 'Checking Redis...' });

      // Proxy -> Redis Cache
      pushPacket(
        'e-proxy-cache',
        '#ec4899',
        false,
        () => {
          const cachedKeyRecord = redisKeys[keyName];

          if (cachedKeyRecord) {
            // KEY FOUND IN CACHE! Conflict or Duplicate Match
            if (cachedKeyRecord.status === 'IN_PROGRESS') {
              // Concurrent Duplicate Block (409)
              addLog(
                `❌ [Idempotency Proxy] Conflict! Found key "${keyName}" with status = IN_PROGRESS. Operation is currently executing.`,
                'error'
              );
              updateNodeData('idempotency_proxy', { subLabel: '409 Conflict ⛔' });

              pushPacket('e-proxy-cache', '#f43f5e', true, () => {
                pushPacket(
                  'e-client-proxy',
                  '#f43f5e',
                  true,
                  () => {
                    addLog(
                      '❌ [Client] Received 409 Conflict (Duplicate Request ignored safely). Race condition prevented!',
                      'error'
                    );
                    updateNodeData('client_app', { subLabel: '409 Conflict (Rejected)' });
                    setIsRunning(false);
                  },
                  '409 Conflict'
                );
              });
            } else {
              // Completed transaction duplicated! Return cached response instantly
              addLog(
                `🎉 [Idempotency Proxy] Match! Found completed key "${keyName}". Bypassing core billing. Returning cached response: ${cachedKeyRecord.response}.`,
                'success'
              );
              updateNodeData('idempotency_proxy', { subLabel: 'Cached Hit!' });

              pushPacket('e-proxy-cache', '#ec4899', true, () => {
                pushPacket(
                  'e-client-proxy',
                  '#10b981',
                  true,
                  () => {
                    addLog(
                      `✅ [Client] Received cached success response: "${cachedKeyRecord.response}". Core ledger untouched!`,
                      'success'
                    );
                    updateNodeData('client_app', { subLabel: 'Transaction Complete (Cached)' });
                    setIsRunning(false);
                  },
                  '200 OK (CACHED)'
                );
              });
            }
            return;
          }

          // Fresh Key: Set to IN_PROGRESS in Redis
          addLog(
            `[Idempotency Proxy] Fresh key. Locking "${keyName}" in Redis with status = IN_PROGRESS.`,
            'system'
          );
          setRedisKeys((prev) => ({
            ...prev,
            [keyName]: { status: 'IN_PROGRESS', response: null },
          }));

          pushPacket('e-proxy-cache', '#ec4899', true, () => {
            proceedBillingService(keyName);
          });
        },
        'GET_KEY'
      );
    });

    const proceedBillingService = (kName) => {
      updateNodeData('idempotency_proxy', { subLabel: 'Forwarding request...' });

      // Proxy -> Billing
      pushPacket('e-proxy-service', '#3b82f6', false, () => {
        addLog(
          '[Billing Service] Received charge trigger. Writing ledger changes to accounting DB...',
          'system'
        );

        // Billing -> Postgres DB
        pushPacket(
          'e-service-db',
          '#eab308',
          false,
          () => {
            setPostgresLedger((prev) => [...prev, 100]);
            addLog(
              "[PostgreSQL] Charge committed: Inserted $100 row inside 'ledger' tablespace.",
              'success'
            );

            pushPacket('e-service-db', '#eab308', true, () => {
              pushPacket('e-proxy-service', '#3b82f6', true, () => {
                if (isIdempotencyOn) {
                  // Update Redis to COMPLETED with cached response
                  addLog(
                    `[Idempotency Proxy] Transaction complete. Updating Redis key "${kName}" to status = COMPLETED.`,
                    'system'
                  );
                  setRedisKeys((prev) => ({
                    ...prev,
                    [kName]: { status: 'COMPLETED', response: 'SUCCESS_CHARGED_$100' },
                  }));

                  pushPacket(
                    'e-proxy-cache',
                    '#ec4899',
                    false,
                    () => {
                      pushPacket('e-proxy-cache', '#ec4899', true, () => {
                        handleResponseOutage();
                      });
                    },
                    'SET_COMPLETED'
                  );
                } else {
                  handleResponseOutage();
                }
              });
            });
          },
          'INSERT_ROW'
        );
      });
    };

    const handleResponseOutage = () => {
      updateNodeData('idempotency_proxy', { subLabel: 'Returning response...' });

      // Interceptor -> Client
      pushPacket(
        'e-client-proxy',
        '#22d3ee',
        true,
        () => {
          if (simulateTimeout) {
            // Simulate Response drop! Client gets timeout exceptions
            addLog(
              '💥 [Network Outage] CRITICAL FAULT: Response packet was dropped on the network wire! Client receives Connection Timeout.',
              'error'
            );

            updateNodeData('client_app', { subLabel: 'Connection Timeout! ❌' });
            setIsRunning(false);
          } else {
            // Success Path
            addLog('✅ Transaction completed successfully. Response delivered.', 'success');
            updateNodeData('client_app', { subLabel: 'Web Checkout App' });
            setIsRunning(false);
          }
        },
        simulateTimeout ? 'DROP_PACKET' : '200 OK'
      );
    };
  };

  // Simulate double-click or parallel execution race condition
  const handleSimulateConcurrent409 = () => {
    if (isRunning) return;
    addLog(
      "🚨 [Load Generator] Double-Click! Client submitting 2 parallel requests concurrently with key 'key_777'...",
      'write'
    );

    // First request
    handleExecutePayment('key_777');

    // Duplicate second request fired 50ms later (mid-execution of first request)
    setTimeout(() => {
      addLog('[Client] Firing duplicate checkout query mid-execution...', 'read');
      pushPacket('e-client-proxy', '#22d3ee', false, () => {
        // Query Redis mid-progress
        pushPacket(
          'e-proxy-cache',
          '#ec4899',
          false,
          () => {
            addLog(
              "❌ [Idempotency Proxy] Conflict! Detected 'key_777' is currently IN_PROGRESS in Redis. Blocking execution.",
              'error'
            );

            pushPacket('e-proxy-cache', '#f43f5e', true, () => {
              pushPacket(
                'e-client-proxy',
                '#f43f5e',
                true,
                () => {
                  addLog(
                    '❌ [Client] Concurrent request #2 rejected with 409 Conflict. Safe duplicate check active.',
                    'error'
                  );
                },
                '409 Conflict'
              );
            });
          },
          'GET_KEY'
        );
      });
    }, 150);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setRedisKeys({});
    setPostgresLedger([]);
    setSimulateTimeout(true);
    setIsRunning(false);
    addLog('Idempotency engine states reset.', 'system');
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
            Idempotency Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#ec4899] rounded-full inline-block" />
            <span className="text-slate-300">Redis Cache Storage (Protects transactions)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-yellow-400 font-bold">
              Ledger balance: ${postgresLedger.reduce((a, b) => a + b, 0)}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Timer className="text-cyan-400" size={24} /> Idempotency Keys
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: DISTRIBUTED TIMEOUT PROTECTION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          When a client experiences an HTTP connection timeout on a write request (e.g. charging a
          card), they have no idea if the server processed the transaction or failed completely.
          Retrying risks double-charging. <strong>Idempotency Keys</strong> solve this. An
          interceptor caches unique transaction keys in Redis, returning cached responses for
          duplicates without re-executing.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Idempotency Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'DUPLICATE_HAZARD', label: 'Bypass Hazard' },
                { id: 'IDEMPOTENT_SUCCESS', label: 'Idempotency ON' },
                { id: 'CONCURRENT_409', label: 'Concurrent 409' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'DUPLICATE_HAZARD' ? 'Direct Dual-Write Failure Hazard' : tab === 'IDEMPOTENT_SUCCESS' ? 'Idempotency-Key Protection' : 'Concurrent Duplicate Blocking (409 Conflict)'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'DUPLICATE_HAZARD' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1.5">
                <AlertTriangle size={14} /> The Double-Charge Hazard
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal">
                With Idempotency OFF, click Charge once. The database processes it, but the response
                is dropped, mimicking a timeout. Click Charge again to retry:{' '}
                <strong>the database double-charges the card!</strong>
              </p>

              <div className="bg-slate-950 p-2 rounded border border-slate-800 text-[10px] font-mono mb-1">
                <span className="text-slate-500 block">PostgreSQL Ledger Total:</span>
                <span className="text-red-400 font-bold text-sm">
                  ${postgresLedger.reduce((a, b) => a + b, 0)} committed
                </span>
              </div>

              <button
                onClick={() => handleExecutePayment('key_no_shield')}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Charge $100 (Bypassed)
              </button>
            </div>
          )}

          {scenario === 'IDEMPOTENT_SUCCESS' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Safe Duplication Protection
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal mb-1">
                Idempotency is ON. Click once to charge. The transaction succeeds but timeouts.
                Click again:{' '}
                <strong>
                  the proxy intercepts the key in Redis and returns cached response, preventing
                  double-charge!
                </strong>
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Postgre Ledger Sum:</span>
                  <span className="text-emerald-400 font-bold">
                    ${postgresLedger.reduce((a, b) => a + b, 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Redis Cache Entries:</span>
                  <span className="text-pink-400 font-bold">
                    {Object.keys(redisKeys).length} keys
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleExecutePayment('key_999')}
                  disabled={isRunning}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 font-mono"
                >
                  Charge (Key: key_999)
                </button>
                <button
                  onClick={() => {
                    setSimulateTimeout(false);
                    addLog(
                      '[Client] Disabled simulated timeout drops. Future responses will deliver successfully.',
                      'system'
                    );
                  }}
                  disabled={!simulateTimeout}
                  className="px-3 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-colors cursor-pointer"
                >
                  Deliver Resp
                </button>
              </div>
            </div>
          )}

          {scenario === 'CONCURRENT_409' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide flex items-center gap-1.5">
                <ShieldCheck size={14} /> Concurrent Double-Click Protection
              </h4>
              <p className="text-[11px] text-slate-400">
                If two transactions with the same key arrive at the same millisecond (double-click),
                the first locks the key to IN_PROGRESS. The second is blocked with 409 Conflict
                instantly!
              </p>

              <button
                onClick={handleSimulateConcurrent409}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2.5 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 mt-1"
              >
                Simulate Concurrent Double-Click (key_777)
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
