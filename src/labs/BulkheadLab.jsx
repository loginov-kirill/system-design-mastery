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

export default function BulkheadLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'POOL_ISOLATION' | 'NO_BULKHEAD_OUTAGE' | 'SEMAPHORE_LIMIT'
  const [scenario, setScenario] = useState('POOL_ISOLATION');
  const [isRunning, setIsRunning] = useState(false);

  // Pool Thread Usage States
  const [poolAThreads, setPoolAThreads] = useState(0); // Orders (max 2)
  const [poolBThreads, setPoolBThreads] = useState(0); // Payments (max 2)
  const [sharedPoolThreads, setSharedPoolThreads] = useState(0); // Shared (max 3)

  // Simulation Metrics
  const [activeRequests, setActiveRequests] = useState([]);
  const [bulkheadFailures, setBulkheadFailures] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Bulkhead Resource Isolation active. Thread-pool partitioning enabled.',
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
    const isNoBulkhead = scenario === 'NO_BULKHEAD_OUTAGE';
    const isSemaphore = scenario === 'SEMAPHORE_LIMIT';

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Query Client App',
          subLabel: 'Firing concurrent calls',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 40, y: 190 },
      },
      // Gateway Node
      {
        id: 'gateway_node',
        type: 'proxy',
        data: {
          label: isNoBulkhead ? 'Shared Gateway' : 'Resilience4j Bulkhead',
          subLabel: isNoBulkhead
            ? `Shared Threads: ${sharedPoolThreads}/3`
            : isSemaphore
              ? `Semaphore Max: 2`
              : `Pool A: ${poolAThreads}/2 • Pool B: ${poolBThreads}/2`,
          color: isNoBulkhead && sharedPoolThreads >= 3 ? '#f43f5e' : '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Service A: Orders Pool
      {
        id: 'service_a_pool',
        type: 'server',
        data: {
          label: 'Order Service Pool',
          subLabel: isNoBulkhead
            ? 'Using Shared Threads'
            : `Thread Slots: ${poolAThreads} / 2 occupied`,
          color: '#3b82f6',
          load: poolAThreads * 50,
          maxLoad: 100,
          isInteractive: true,
        },
        position: { x: 550, y: 60 },
      },
      // Service B: Payments Pool
      {
        id: 'service_b_pool',
        type: 'server',
        data: {
          label: 'Payment Service Pool',
          subLabel: isNoBulkhead
            ? 'Using Shared Threads (SLOW ⏳)'
            : `Thread Slots: ${poolBThreads} / 2 occupied`,
          color: '#a855f7',
          load: poolBThreads * 50,
          maxLoad: 100,
          isInteractive: true,
        },
        position: { x: 550, y: 310 },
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
        id: 'e-gw-poola',
        source: 'gateway_node',
        target: 'service_a_pool',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-gw-poolb',
        source: 'gateway_node',
        target: 'service_b_pool',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, poolAThreads, poolBThreads, sharedPoolThreads, setNodes, setEdges]);

  // Execute Service Call
  const handleCallService = (targetService) => {
    if (isRunning && scenario !== 'NO_BULKHEAD_OUTAGE' && scenario !== 'SEMAPHORE_LIMIT') return;
    setIsRunning(true);

    const isNoBulkhead = scenario === 'NO_BULKHEAD_OUTAGE';
    const isSemaphore = scenario === 'SEMAPHORE_LIMIT';
    const threadLabel = `${targetService} Query`;

    addLog(`[Client] Dispatching async thread: ${threadLabel}...`, 'read');
    updateNodeData('client_app', { subLabel: `Calling ${targetService}...` });

    // Client -> Gateway
    pushPacket('e-client-gw', '#22d3ee', false, () => {
      if (isNoBulkhead) {
        // Shared Pool Scenario: Max 3 threads total
        if (sharedPoolThreads >= 3) {
          setBulkheadFailures((prev) => prev + 1);
          addLog(
            '💥 [Shared Pool Starvation] BLOCKED! Shared thread pool is 100% exhausted. Gateway unable to allocate thread!',
            'error'
          );

          pushPacket(
            'e-client-gw',
            '#f43f5e',
            true,
            () => {
              updateNodeData('client_app', { subLabel: 'Thread Pool Starvation! ❌' });
              setIsRunning(false);
            },
            '500_THREAD_STARVED'
          );
          return;
        }

        // Occupy shared thread
        setSharedPoolThreads((prev) => prev + 1);
        const isB = targetService === 'Payments';
        addLog(
          `[Gateway] Shared Pool: Allocated Thread slot #${sharedPoolThreads + 1} to ${targetService}.`,
          'system'
        );

        const activeEdge = isB ? 'e-gw-poolb' : 'e-gw-poola';
        const targetNode = isB ? 'service_b_pool' : 'service_a_pool';

        pushPacket(activeEdge, isB ? '#a855f7' : '#3b82f6', false, () => {
          addLog(`[${targetService}] Executing transaction query...`, 'system');

          // Simulate long block for Payments, fast for Orders
          const waitTime = isB ? 4000 : 800;
          setTimeout(() => {
            setSharedPoolThreads((prev) => Math.max(0, prev - 1));

            pushPacket(activeEdge, isB ? '#a855f7' : '#3b82f6', true, () => {
              pushPacket(
                'e-client-gw',
                '#10b981',
                true,
                () => {
                  addLog(
                    `🎉 [Shared Pool] ${threadLabel} success! Thread slot released.`,
                    'success'
                  );
                  updateNodeData('client_app', { subLabel: 'Query Client App' });
                  setIsRunning(false);
                },
                '200 OK'
              );
            });
          }, waitTime);
        });
        return;
      }

      if (isSemaphore) {
        // Semaphore throttling: Max 2 concurrent total across gateway
        const currentActiveTotal = poolAThreads + poolBThreads;
        if (currentActiveTotal >= 2) {
          setBulkheadFailures((prev) => prev + 1);
          addLog(
            '💥 [Bulkhead Semaphore Rejection] REJECTED! Max concurrency limit of 2 exceeded. Blocking thread starvation.',
            'error'
          );

          pushPacket(
            'e-client-gw',
            '#f43f5e',
            true,
            () => {
              addLog(
                '✅ Fallback returned instantly: HTTP 429 Too Many Requests (Bulkhead Semaphore Active).',
                'success'
              );
              updateNodeData('client_app', { subLabel: 'Rejected (Semaphore active) ⛔' });
              setIsRunning(false);
            },
            '429_TOO_MANY'
          );
          return;
        }

        // Occupy Semaphore slot
        const isB = targetService === 'Payments';
        if (isB) setPoolBThreads((prev) => prev + 1);
        else setPoolAThreads((prev) => prev + 1);

        addLog(`[Gateway] Semaphore Slot acquired. Forwarding concurrent request.`, 'system');

        const activeEdge = isB ? 'e-gw-poolb' : 'e-gw-poola';

        pushPacket(activeEdge, isB ? '#a855f7' : '#3b82f6', false, () => {
          setTimeout(() => {
            if (isB) setPoolBThreads((prev) => Math.max(0, prev - 1));
            else setPoolAThreads((prev) => Math.max(0, prev - 1));

            pushPacket(activeEdge, isB ? '#a855f7' : '#3b82f6', true, () => {
              pushPacket('e-client-gw', '#10b981', true, () => {
                addLog(
                  `🎉 [Semaphore] ${threadLabel} successful. Semaphore slot released.`,
                  'success'
                );
                updateNodeData('client_app', { subLabel: 'Query Client App' });
                setIsRunning(false);
              });
            });
          }, 3000); // 3 seconds mock delay
        });
        return;
      }

      // Thread Pool Isolation Scenario (Standard bulkhead!)
      const isB = targetService === 'Payments';
      const activePoolThreads = isB ? poolBThreads : poolAThreads;
      const setPoolThreads = isB ? setPoolBThreads : setPoolAThreads;

      if (activePoolThreads >= 2) {
        setBulkheadFailures((prev) => prev + 1);
        addLog(
          `💥 [Bulkhead Pool B Full] BLOCKED! Payments Thread Pool is 100% full (2/2 threads occupied). Orders Pool remains unaffected!`,
          'error'
        );

        pushPacket(
          'e-client-gw',
          '#f43f5e',
          true,
          () => {
            addLog(
              "✅ Fallback response delivered instantly: ['Local Payment cache cached'].",
              'success'
            );
            updateNodeData('client_app', { subLabel: 'Fallback Cache Loaded' });
            setIsRunning(false);
          },
          'FALLBACK_OK'
        );
        return;
      }

      // Occupy isolated thread
      setPoolThreads((prev) => prev + 1);
      addLog(
        `[Gateway] Bulkhead: Assigned thread from isolated Pool ${isB ? 'B' : 'A'}.`,
        'system'
      );

      const activeEdge = isB ? 'e-gw-poolb' : 'e-gw-poola';

      pushPacket(activeEdge, isB ? '#a855f7' : '#3b82f6', false, () => {
        // Payments is slow (simulates outage), Orders is fast
        const waitTime = isB ? 4000 : 800;

        setTimeout(() => {
          setPoolThreads((prev) => Math.max(0, prev - 1));

          pushPacket(activeEdge, isB ? '#a855f7' : '#3b82f6', true, () => {
            pushPacket('e-client-gw', '#10b981', true, () => {
              addLog(
                `🎉 [Bulkhead Pool] ${threadLabel} successful. Isolated thread returned to pool.`,
                'success'
              );
              updateNodeData('client_app', { subLabel: 'Query Client App' });
              setIsRunning(false);
            });
          });
        }, waitTime);
      });
    });
  };

  // Simulate multiple concurrent requests to saturate threads
  const handleTriggerBulkheadSpike = (service) => {
    if (isRunning) return;
    addLog(`[Load Generator] Flooding concurrent requests to ${service} Service...`, 'write');
    handleCallService(service);
    setTimeout(() => handleCallService(service), 150);
    setTimeout(() => handleCallService(service), 300);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setPoolAThreads(0);
    setPoolBThreads(0);
    setSharedPoolThreads(0);
    setBulkheadFailures(0);
    setIsRunning(false);
    addLog('Bulkhead resource isolation states reset.', 'system');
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
          <div className="text-cyan-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            Bulkhead Partitioning
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full inline-block" />
            <span className="text-slate-300">Orders Pool (Isolated Thread Space)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-purple-400 font-bold">Payments Pool (Isolated Thread Space)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block" />
            <span className="text-rose-400 font-bold">Thread Pool exhausted / Starvation</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Bulkhead Isolation
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: RESOURCE BULKHEAD PARTITIONING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Sharing a single thread pool across multiple microservices is a major risk. If one
          downstream service (Payments) slows down, it consumes all available gateway threads. This
          starves other services (Orders), crashing the entire web shell. The{' '}
          <strong>Bulkhead Pattern</strong> solves this by partitioning thread pools or semaphores
          individually, ensuring isolated outages cannot sink the entire ship.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Isolation Method
            </h4>
            <ClientTabs
              tabs={[
                { id: 'POOL_ISOLATION', label: 'Thread-Pool Bulkhead' },
                { id: 'NO_BULKHEAD_OUTAGE', label: 'No-Bulkhead Outage' },
                { id: 'SEMAPHORE_LIMIT', label: 'Semaphore Limit' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched bulkhead scenario to: ${tab === 'POOL_ISOLATION' ? 'Thread-Pool Bulkhead Isolation' : tab === 'NO_BULKHEAD_OUTAGE' ? 'Shared Thread Pool Starvation Outage' : 'Semaphore Concurrency Throttling'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'POOL_ISOLATION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Isolated Thread-Pools
              </h4>
              <p className="text-[11px] text-slate-400">
                Saturate the Payments Pool by triggering a thread spike. Notice Payments queries
                will block and trigger fallbacks, while Orders queries remain 100% fast and
                available!
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => handleTriggerBulkheadSpike('Payments')}
                  disabled={isRunning}
                  className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer"
                >
                  Saturate Payments Pool (3x Calls)
                </button>
                <button
                  onClick={() => handleCallService('Orders')}
                  disabled={isRunning}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer"
                >
                  Query Orders (Pool A)
                </button>
              </div>
            </div>
          )}

          {scenario === 'NO_BULKHEAD_OUTAGE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide">
                Cascading Thread Starvation
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal">
                Bypassing the bulkhead forces both services to share a pool of 3 threads. Saturate
                the threads with slow Payments queries, then attempt to call Orders. Orders is
                blocked and crashes!
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => handleTriggerBulkheadSpike('Payments')}
                  disabled={isRunning}
                  className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-mono text-[10px] py-1.5 rounded cursor-pointer"
                >
                  Saturate Shared Pool (3x Calls)
                </button>
                <button
                  onClick={() => handleCallService('Orders')}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer"
                >
                  Query Orders (Blocked!)
                </button>
              </div>
            </div>
          )}

          {scenario === 'SEMAPHORE_LIMIT' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Semaphore Concurrency Throttling
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Rather than allocating separate threads, Semaphore mode counts concurrent
                operations. If queries exceed 2, the 3rd query is instantly rejected
                (BulkheadFullException) to prevent load spikes.
              </p>

              <button
                onClick={() => {
                  handleCallService('Orders');
                  setTimeout(() => handleCallService('Orders'), 100);
                  setTimeout(() => handleCallService('Orders'), 200);
                }}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                Fire 3x Concurrent Semaphore Queries
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              Bulkhead Statistics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Bulkhead Rejections:</span>
                <span
                  className={`font-black ${bulkheadFailures > 0 ? 'text-rose-400' : 'text-slate-400'}`}
                >
                  {bulkheadFailures} exceptions
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Bulkhead State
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
