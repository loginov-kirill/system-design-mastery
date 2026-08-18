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
  ShieldAlert,
} from 'lucide-react';

export default function IdempotentConsumerLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'DUPLICATE_HAZARD' | 'DEDUP_SUCCESS' | 'REDELIVERY_LOOP'
  const [scenario, setScenario] = useState('DUPLICATE_HAZARD');
  const [isRunning, setIsRunning] = useState(false);

  // States
  const [isDeduplicationActive, setIsDeduplicationActive] = useState(false);
  const [processedEvents, setProcessedEvents] = useState({}); // eventId -> timestamp/status
  const [postgresLedger, setPostgresLedger] = useState([]); // committed items: e.g. [50]

  // Counts
  const [duplicatesFiltered, setDuplicatesFiltered] = useState(0);
  const [totalProcessed, setTotalProcessed] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Idempotent Event Consumer active. Deduplication engine ready to filter at-least-once queue messages.',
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
    const totalLedgerSum = postgresLedger.reduce((a, b) => a + b, 0);

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Event Publisher',
          subLabel: 'Publishing OrderCreated',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Message Broker Kafka
      {
        id: 'kafka_broker',
        type: 'proxy',
        data: {
          label: 'Apache Kafka Broker',
          subLabel: 'Delivery Mode: At-Least-Once',
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 250, y: 190 },
      },
      // Billing Event Consumer
      {
        id: 'billing_consumer',
        type: 'server',
        data: {
          label: 'Billing Consumer',
          subLabel: isRunning ? '⚡ De-duplicating...' : 'Status: Listening 💤',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 520, y: 190 },
      },
      // In-Memory Deduplication Cache (Redis)
      {
        id: 'dedup_redis',
        type: 'db',
        data: {
          label: 'Deduplication Cache',
          subLabel: isDeduplicationActive
            ? `Tracked IDs: ${Object.keys(processedEvents).length}`
            : 'Bypassed (Off)',
          color: isDeduplicationActive ? '#ec4899' : '#64748b',
          isInteractive: true,
        },
        position: { x: 520, y: 50 },
      },
      // PostgreSQL accounting ledger database
      {
        id: 'database_server',
        type: 'db',
        data: {
          label: 'PostgreSQL (Ledger)',
          subLabel: `Balance: $${totalLedgerSum} (${postgresLedger.length} rows)`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 760, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-kafka',
        source: 'client_app',
        target: 'kafka_broker',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-kafka-consumer',
        source: 'kafka_broker',
        target: 'billing_consumer',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-consumer-redis',
        source: 'billing_consumer',
        target: 'dedup_redis',
        type: 'packetEdge',
        style: { stroke: '#ec4899', opacity: isDeduplicationActive ? 1 : 0.15 },
        data: { color: '#ec4899', packets: [] },
      },
      {
        id: 'e-consumer-db',
        source: 'billing_consumer',
        target: 'database_server',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    isDeduplicationActive,
    processedEvents,
    postgresLedger,
    isRunning,
    setNodes,
    setEdges,
  ]);

  // Synchronize scenario configuration
  useEffect(() => {
    if (scenario === 'DUPLICATE_HAZARD') {
      setIsDeduplicationActive(false);
    } else {
      setIsDeduplicationActive(true);
    }
  }, [scenario]);

  // Execute Event Ingestion and Consumer Processing
  const handlePublishEvent = (eventId = 'evt_104', isDuplicateRetry = false) => {
    if (isRunning && !isDuplicateRetry) return;
    setIsRunning(true);

    if (isDuplicateRetry) {
      addLog(
        `[Kafka] Transient Network Outage: consumer ACK lost. Re-delivering duplicate event "${eventId}"...`,
        'error'
      );
    } else {
      addLog(
        `[Publisher] Published OrderCreated event "${eventId}" (+$50) to topic 'order-events'.`,
        'read'
      );
    }

    updateNodeData('client_app', {
      subLabel: isDuplicateRetry ? 'Re-delivering duplicate...' : 'Publishing event...',
    });

    // Client -> Kafka
    pushPacket('e-client-kafka', '#22d3ee', false, () => {
      addLog('[Apache Kafka] Streamed event log. Dispatching to Billing Consumer...', 'system');
      updateNodeData('kafka_broker', { subLabel: 'Dispatching stream...' });

      // Kafka -> Consumer
      pushPacket(
        'e-kafka-consumer',
        '#a855f7',
        false,
        () => {
          addLog(
            `[Billing Consumer] Intercepted event "${eventId}". Commencing deduplication check...`,
            'system'
          );
          updateNodeData('billing_consumer', { subLabel: 'Checking event ID...' });

          if (!isDeduplicationActive) {
            // Deduplication Bypassed: Proceed direct to billing DB write (HAZARD!)
            addLog(
              '[Billing Consumer] Deduplication Cache is OFF. Bypassing check, executing SQL write directly.',
              'system'
            );
            proceedSQLWrite(eventId);
            return;
          }

          // Deduplication Cache Active
          addLog(
            `[Billing Consumer] Querying Redis Deduplication cache for key: "${eventId}"...`,
            'system'
          );

          // Consumer -> Redis Cache
          pushPacket(
            'e-consumer-redis',
            '#ec4899',
            false,
            () => {
              const isProcessed = processedEvents[eventId];

              if (isProcessed) {
                // DUPLICATE EVENT FILTERED! Safe Discard NOP
                setDuplicatesFiltered((prev) => prev + 1);
                addLog(
                  `🎉 [Billing Consumer] DUPLICATE DETECTED! Key "${eventId}" already exists in Redis. Safely discarding duplicate event (NOP).`,
                  'success'
                );
                updateNodeData('billing_consumer', { subLabel: 'Duplicate Discarded! ✅' });

                pushPacket('e-consumer-redis', '#ec4899', true, () => {
                  // Return green/success ACK to Kafka instantly without touching the DB ledger!
                  pushPacket(
                    'e-kafka-consumer',
                    '#10b981',
                    true,
                    () => {
                      addLog(
                        '[Apache Kafka] Event acknowledged. Re-delivery loop completed safely.',
                        'success'
                      );
                      updateNodeData('kafka_broker', { subLabel: 'Kafka (Partition Log)' });
                      updateNodeData('client_app', { subLabel: 'Event Publisher' });
                      setIsRunning(false);
                    },
                    'ACK_NOP'
                  );
                });
              } else {
                // Fresh Event ID: Lock key in Redis and execute
                addLog(
                  `[Billing Consumer] Fresh event ID. Adding key "${eventId}" to Redis cache.`,
                  'system'
                );
                setProcessedEvents((prev) => ({ ...prev, [eventId]: true }));

                pushPacket('e-consumer-redis', '#ec4899', true, () => {
                  proceedSQLWrite(eventId);
                });
              }
            },
            'GET_KEY'
          );
        },
        `EVENT: ${eventId}`
      );
    });

    const proceedSQLWrite = (evtId) => {
      setTotalProcessed((prev) => prev + 1);
      updateNodeData('billing_consumer', { subLabel: 'Committing SQL Write...' });

      // Consumer -> Postgres DB
      pushPacket(
        'e-consumer-db',
        '#eab308',
        false,
        () => {
          setPostgresLedger((prev) => [...prev, 50]);
          addLog(
            `[Postgres] Transaction committed: Incremented ledger by +$50 inside 'charges' table (Event ID: ${evtId}).`,
            'success'
          );

          pushPacket('e-consumer-db', '#eab308', true, () => {
            // Return ACK to Kafka (Simulate lost ACK first in duplicate scenarios)
            pushPacket(
              'e-kafka-consumer',
              '#10b981',
              true,
              () => {
                if (scenario === 'DUPLICATE_HAZARD' && !isDuplicateRetry) {
                  // Simulate lost consumer ACK: Kafka triggers retry after short delay
                  addLog(
                    '💥 [Network Outage] CRITICAL FAULT: Consumer ACK packet was lost on the network backplane! Kafka receives no acknowledgment.',
                    'error'
                  );
                  updateNodeData('kafka_broker', { subLabel: 'ACK Lost! Re-delivering...' });

                  setTimeout(() => {
                    handlePublishEvent(evtId, true); // trigger duplicate re-delivery!
                  }, 2000);
                } else if (scenario === 'DEDUP_SUCCESS' && !isDuplicateRetry) {
                  // Simulate lost ACK in dedup scenario to show safe filter on re-delivery
                  addLog(
                    '💥 [Network Outage] Consumer ACK lost! Kafka triggering eventual re-delivery retry...',
                    'error'
                  );
                  updateNodeData('kafka_broker', { subLabel: 'ACK Lost! Re-delivering...' });

                  setTimeout(() => {
                    handlePublishEvent(evtId, true); // trigger duplicate re-delivery!
                  }, 2000);
                } else {
                  // Standard Happy Path
                  addLog('[Apache Kafka] Event acknowledged. Offset advanced.', 'success');
                  updateNodeData('kafka_broker', { subLabel: 'Kafka (Partition Log)' });
                  updateNodeData('client_app', { subLabel: 'Event Publisher' });
                  setIsRunning(false);
                }
              },
              'ACK_OK'
            );
          });
        },
        'INSERT_ROW'
      );
    };
  };

  const handleReset = () => {
    packetsRef.current = [];
    setProcessedEvents({});
    setPostgresLedger([]);
    setDuplicatesFiltered(0);
    setTotalProcessed(0);
    setIsRunning(false);
    addLog('Idempotent consumer simulator reset.', 'system');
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
            Idempotent Consumer Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#ec4899] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">
              Redis Cache Deduplication database (Tracks processed keys)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-yellow-400 font-bold">
              Ledger Balance: ${postgresLedger.reduce((a, b) => a + b, 0)}
            </span>
          </div>
          <div className="flex items-center gap-2 text-rose-500 font-bold">
            {postgresLedger.length > totalProcessed - duplicatesFiltered && (
              <span>⚠️ Double-Charge Inconsistency: Double processed event!</span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Idempotent Consumer
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: DISTRIBUTED DEDUPLICATION STATE
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Distributed message brokers (Kafka/RabbitMQ) guarantee{' '}
          <strong>At-Least-Once delivery</strong>. This means transient network glitches and lost
          ACK packets inevitably force the broker to re-deliver duplicate events. If consumers are
          not idempotent, they double-process events, corrupting ledgers. The{' '}
          <strong>Idempotent Consumer Pattern</strong> resolves this by checking unique event IDs in
          a fast <strong>Deduplication Cache (Redis)</strong> before executing, safely discarding
          duplicates.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Deduplication Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'DUPLICATE_HAZARD', label: 'Bypass Hazard' },
                { id: 'DEDUP_SUCCESS', label: 'Deduplication ON' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched consumer scenario to: ${tab === 'DUPLICATE_HAZARD' ? 'At-least-once Duplicate processing hazard' : 'Idempotent Consumer Deduplication'}.`,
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
                <ShieldAlert size={14} /> Double Processing Hazard
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal">
                Deduplication is OFF. Publish event 'evt_104' (+$50). The database commits, but the
                ACK is dropped, mimicking a timeout. Kafka re-delivers the event:{' '}
                <strong>the consumer double-processes and charges the user twice!</strong>
              </p>

              <button
                onClick={() => handlePublishEvent('evt_104')}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Publish 'evt_104' (Bypassed)
              </button>
            </div>
          )}

          {scenario === 'DEDUP_SUCCESS' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Deduplication Protection
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal mb-1">
                Deduplication is ON. Publish event 'evt_104' (+$50). On re-delivery,{' '}
                <strong>
                  the consumer detects the duplicate ID inside the Redis cache, safely discarding
                  the event (NOP) and protecting the ledger!
                </strong>
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">PostgreSQL Ledger Total:</span>
                  <span className="text-emerald-400 font-bold">
                    ${postgresLedger.reduce((a, b) => a + b, 0)} committed
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Duplicates Safely Filtered:</span>
                  <span className="text-pink-400 font-bold">{duplicatesFiltered} events</span>
                </div>
              </div>

              <button
                onClick={() => handlePublishEvent('evt_104')}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Publish 'evt_104' (Deduplication Check)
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
