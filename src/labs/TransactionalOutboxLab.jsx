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

export default function TransactionalOutboxLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'OUTBOX_COMMIT' | 'DIRECT_WRITE_HAZARD' | 'AT_LEAST_ONCE'
  const [scenario, setScenario] = useState('OUTBOX_COMMIT');
  const [isRunning, setIsRunning] = useState(false);

  // States
  const [orders, setOrders] = useState([]);
  const [outboxItems, setOutboxItems] = useState([]);
  const [kafkaMessages, setKafkaMessages] = useState([]);

  // Publisher Lifecycle
  const [isPublisherOffline, setIsPublisherOffline] = useState(false);
  const [isKafkaOffline, setIsKafkaOffline] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Transactional Outbox engine online. Local database transaction pool ready.',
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
    const isDirectMode = scenario === 'DIRECT_WRITE_HAZARD';

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Web UI Client',
          subLabel: 'Triggering checkout',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Order Service Core
      {
        id: 'order_service',
        type: 'server',
        data: {
          label: 'Order Service',
          subLabel: 'Saves transactions',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 230, y: 190 },
      },
      // Database node representing 2 tables
      {
        id: 'relational_db',
        type: 'db',
        data: {
          label: 'PostgreSQL DB',
          subLabel: isDirectMode
            ? `Orders: ${orders.length}`
            : `Orders: ${orders.length} • Outbox: ${outboxItems.filter((i) => i.status === 'PENDING').length} pending`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 470, y: 190 },
      },
      // Background Poller Publisher Service
      {
        id: 'outbox_publisher',
        type: 'service',
        data: {
          label: 'Outbox Publisher',
          subLabel: isPublisherOffline ? 'CRASHED (Offline) ❌' : 'Status: Tailing outbox... 💤',
          color: isPublisherOffline ? '#f43f5e' : '#10b981',
          isCrashed: isPublisherOffline,
          isInteractive: true,
        },
        position: { x: 710, y: 60 },
      },
      // Remote Kafka Broker
      {
        id: 'message_broker',
        type: 'proxy',
        data: {
          label: 'Apache Kafka',
          subLabel: isKafkaOffline
            ? 'OFFLINE ❌'
            : `Topic: order-events (${kafkaMessages.length} msgs)`,
          color: isKafkaOffline ? '#f43f5e' : '#a855f7',
          isInteractive: true,
        },
        position: { x: 710, y: 310 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-order',
        source: 'client_app',
        target: 'order_service',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-order-db',
        source: 'order_service',
        target: 'relational_db',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },

      // Polling link (Database -> Publisher, hidden in direct write mode)
      {
        id: 'e-db-publisher',
        source: 'relational_db',
        target: 'outbox_publisher',
        type: 'packetEdge',
        style: { stroke: '#10b981', strokeDasharray: '3 3', opacity: isDirectMode ? 0.05 : 1 },
        data: { color: '#10b981', packets: [] },
      },

      // Publisher -> Kafka edge
      {
        id: 'e-publisher-broker',
        source: 'outbox_publisher',
        target: 'message_broker',
        type: 'packetEdge',
        style: { stroke: '#10b981', opacity: isDirectMode ? 0.05 : 1 },
        data: { color: '#10b981', packets: [] },
      },

      // Direct Write Mode direct edge from App -> Kafka
      {
        id: 'e-order-broker-direct',
        source: 'order_service',
        target: 'message_broker',
        type: 'packetEdge',
        style: { stroke: '#f43f5e', strokeDasharray: '2 2', opacity: isDirectMode ? 1 : 0.05 },
        data: { color: '#f43f5e', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    orders,
    outboxItems,
    kafkaMessages,
    isPublisherOffline,
    isKafkaOffline,
    setNodes,
    setEdges,
  ]);

  // Execute Transaction Ingestion
  const handleCheckoutSaga = () => {
    if (isRunning) return;
    setIsRunning(true);

    const nextId = orders.length + 101;
    const isDirectMode = scenario === 'DIRECT_WRITE_HAZARD';

    addLog(`[Client] Ingress: Submitted Checkout Request for order #${nextId}.`, 'read');
    updateNodeData('client_app', { subLabel: 'Sending request...' });

    // Client -> Order Service
    pushPacket('e-client-order', '#22d3ee', false, () => {
      addLog(`[Order Service] Received request. Processing local database operations.`, 'system');
      updateNodeData('order_service', { subLabel: 'Saving database transaction...' });

      // Order Service -> Relational DB
      pushPacket(
        'e-order-db',
        '#eab308',
        false,
        () => {
          if (isDirectMode) {
            // Direct dual write hazard scenario (Writes DB, then direct HTTP call to Kafka)
            setOrders((prev) => [...prev, { id: nextId }]);
            addLog(
              `[PostgreSQL DB] Committed: Inserted row in table 'orders' (Order #${nextId}).`,
              'success'
            );
            updateNodeData('order_service', { subLabel: 'Attempting direct Kafka publish...' });

            // Order Service -> Direct Kafka Publish (Crashes or succeeds)
            pushPacket(
              'e-order-broker-direct',
              '#f43f5e',
              false,
              () => {
                if (isKafkaOffline) {
                  addLog(
                    '💥 [Direct Write Hazard] Kafka connection TIMEOUT! Direct write from Order Service failed.',
                    'error'
                  );
                  addLog(
                    `⚠️ [Inconsistency Alert] Order #${nextId} successfully saved in DB, but Kafka event publication FAILED! Other services are out of sync.`,
                    'error'
                  );

                  pushPacket(
                    'e-client-order',
                    '#f43f5e',
                    true,
                    () => {
                      updateNodeData('client_app', { subLabel: 'Checkout Inconsistent! ⚠️' });
                      updateNodeData('order_service', { subLabel: 'Saves transactions' });
                      setIsRunning(false);
                    },
                    '504 GATEWAY_TIMEOUT'
                  );
                } else {
                  // Kafka Online
                  setKafkaMessages((prev) => [...prev, { id: nextId, payload: 'OrderCreated' }]);
                  addLog(
                    "[Apache Kafka] Event 'OrderCreated' received directly. Inconsistent gap risk bypassed.",
                    'success'
                  );

                  pushPacket(
                    'e-client-order',
                    '#22d3ee',
                    true,
                    () => {
                      updateNodeData('client_app', { subLabel: 'Checkout Complete!' });
                      updateNodeData('order_service', { subLabel: 'Saves transactions' });
                      setIsRunning(false);
                    },
                    '201 Created'
                  );
                }
              },
              'POST_EVENT'
            );
            return;
          }

          // Transactional Outbox Pattern Success Path
          const newOrderRecord = { id: nextId };
          const newOutboxRecord = { id: nextId, event: 'OrderCreated', status: 'PENDING' };

          setOrders((prev) => [...prev, newOrderRecord]);
          setOutboxItems((prev) => [...prev, newOutboxRecord]);

          addLog(
            `[PostgreSQL DB] Single-Transaction Commit: Inserted 'orders' row AND 'outbox' event record atomically inside local SQL ACID scope.`,
            'success'
          );

          // Instant successful reply to client (guarantees local transactional safety)
          pushPacket('e-order-db', '#eab308', true, () => {
            pushPacket('e-client-order', '#22d3ee', true, () => {
              addLog(
                '✅ Local transaction successfully saved in <4ms. Client checkout confirmed! Background outbox publisher scheduled.',
                'success'
              );
              updateNodeData('client_app', { subLabel: 'Checkout Completed' });
              setIsRunning(false);

              // Trigger background publisher thread to poll outbox table
              triggerBackgroundOutboxPublisher(newOutboxRecord);
            });
          });
        },
        'BEGIN_TRANSACTION'
      );
    });

    const triggerBackgroundOutboxPublisher = (outboxRecord) => {
      if (isPublisherOffline) {
        addLog(
          '[Outbox Publisher] Thread suspended: Publisher is currently offline. Outbox records stay pending safely in DB.',
          'system'
        );
        return;
      }

      addLog(
        "[Outbox Publisher] Polling active. Detected un-processed outbox row: 'OrderCreated' (ID: " +
          outboxRecord.id +
          ').',
        'system'
      );
      updateNodeData('outbox_publisher', { subLabel: 'Polling pending logs...' });

      // Database -> Publisher
      pushPacket('e-db-publisher', '#10b981', false, () => {
        updateNodeData('outbox_publisher', { subLabel: 'Publishing payload...' });

        if (isKafkaOffline) {
          addLog(
            '❌ [Outbox Publisher] Connection to Kafka failed! Retrying in background. Transaction safety maintained inside outbox tables.',
            'error'
          );
          updateNodeData('outbox_publisher', { subLabel: 'Retrying Kafka Sync...' });
          return;
        }

        // Publisher -> Kafka
        pushPacket(
          'e-publisher-broker',
          '#10b981',
          false,
          () => {
            setKafkaMessages((prev) => [
              ...prev,
              { id: outboxRecord.id, payload: outboxRecord.event },
            ]);
            addLog(
              `[Apache Kafka] Event 'OrderCreated' published successfully into Kafka partition log.`,
              'success'
            );

            // Mark outbox item as processed
            setOutboxItems((prev) =>
              prev.map((item) => (item.id === outboxRecord.id ? { ...item, status: 'SENT' } : item))
            );
            addLog(
              `[PostgreSQL DB] Outbox publisher updated record status to 'SENT' or pruned successfully.`,
              'success'
            );

            // Return back to idle
            pushPacket('e-publisher-broker', '#10b981', true, () => {
              updateNodeData('outbox_publisher', { subLabel: 'Status: Tailing outbox... 💤' });
            });
          },
          'KAFKA_PUBLISH'
        );
      });
    };
  };

  // Run manually scheduled outbox sweep (Useful after healing crash/offline states)
  const handleManualSweep = () => {
    if (isRunning || isPublisherOffline) return;

    const pendingItems = outboxItems.filter((item) => item.status === 'PENDING');
    if (pendingItems.length === 0) {
      addLog('[Outbox Publisher] No pending outbox records to sweep.', 'system');
      return;
    }

    addLog(
      `[Outbox Publisher] Manual sweep triggered! Processing ${pendingItems.length} pending records...`,
      'write'
    );

    pendingItems.forEach((item) => {
      updateNodeData('outbox_publisher', { subLabel: 'Processing sweep...' });

      pushPacket('e-db-publisher', '#10b981', false, () => {
        if (isKafkaOffline) {
          addLog('❌ [Outbox Publisher] Sweep failed: Kafka is still offline.', 'error');
          updateNodeData('outbox_publisher', { subLabel: 'Retrying sweep...' });
          return;
        }

        pushPacket(
          'e-publisher-broker',
          '#10b981',
          false,
          () => {
            setKafkaMessages((prev) => [...prev, { id: item.id, payload: item.event }]);
            setOutboxItems((prev) =>
              prev.map((o) => (o.id === item.id ? { ...o, status: 'SENT' } : o))
            );
            addLog(
              `[Apache Kafka] Sweep resolved: Event '${item.event}' (ID: ${item.id}) published successfully.`,
              'success'
            );

            pushPacket('e-publisher-broker', '#10b981', true, () => {
              updateNodeData('outbox_publisher', { subLabel: 'Status: Tailing outbox... 💤' });
            });
          },
          'KAFKA_PUBLISH'
        );
      });
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setOrders([]);
    setOutboxItems([]);
    setKafkaMessages([]);
    setIsPublisherOffline(false);
    setIsKafkaOffline(false);
    setIsRunning(false);
    addLog('Transactional Outbox engine reset.', 'system');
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
          <div className="text-pink-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            Transactional Outbox
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-slate-300">Local ACID scope (Orders + Outbox Tables)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-emerald-400 font-bold">
              Asynchronous Polling Publisher (Durable)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block" />
            <span className="text-rose-400 font-bold">Network Crash State / Offline</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Outbox Engine
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: TRANSACTIONAL OUTBOX PATTERN
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Mutating database state and publishing events to message brokers directly inside a single
          controller is a critical hazard. If the broker is slow or offline, the database commits
          but the event is lost. The <strong>Transactional Outbox Pattern</strong> solves this.
          Event payloads are written atomically into a local database <strong>Outbox Table</strong>{' '}
          as part of the core ACID transaction. A background <strong>Publisher Service</strong> then
          sweeps and publishes them asynchronously, guaranteeing at-least-once delivery.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Outbox Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'OUTBOX_COMMIT', label: 'Outbox Commit' },
                { id: 'DIRECT_WRITE_HAZARD', label: 'Direct Write Hazard' },
                { id: 'AT_LEAST_ONCE', label: 'At-Least-Once' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched Outbox scenario to: ${tab === 'OUTBOX_COMMIT' ? 'Atomic Outbox Commit' : tab === 'DIRECT_WRITE_HAZARD' ? 'Direct Dual-Write Failure Hazard' : 'At-Least-Once Delivery under Crashes'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'DIRECT_WRITE_HAZARD' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1.5">
                <ShieldAlert size={14} /> Dual-Write Inconsistency Risk
              </h4>
              <p className="text-[11px] text-slate-400 mb-2">
                Simulate a network blip by crashing Kafka, then submit a write. The database
                transaction succeeds, but because no outbox is used, the event is lost forever!
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => setIsKafkaOffline((prev) => !prev)}
                  className={`flex-1 font-mono text-[10px] py-1.5 rounded cursor-pointer border transition-colors ${
                    isKafkaOffline
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {isKafkaOffline ? 'Heal Apache Kafka' : 'Crash Apache Kafka'}
                </button>
              </div>
            </div>
          )}

          {scenario === 'AT_LEAST_ONCE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Fault Tolerance Diagnostics
              </h4>
              <p className="text-[11px] text-slate-400 mb-2">
                Crash the background publisher or Kafka, then place an order. Notice the transaction
                still completes safely. Heal the crash and trigger a manual sweep to sync state!
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => setIsPublisherOffline((prev) => !prev)}
                  className={`flex-1 font-mono text-[10px] py-1.5 rounded cursor-pointer border transition-colors ${
                    isPublisherOffline
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {isPublisherOffline ? 'Heal Publisher' : 'Crash Outbox Publisher'}
                </button>
                <button
                  onClick={() => setIsKafkaOffline((prev) => !prev)}
                  className={`flex-1 font-mono text-[10px] py-1.5 rounded cursor-pointer border transition-colors ${
                    isKafkaOffline
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {isKafkaOffline ? 'Heal Kafka' : 'Crash Kafka'}
                </button>
              </div>

              <button
                onClick={handleManualSweep}
                disabled={isRunning || isPublisherOffline}
                className="w-full border border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10 font-mono py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-30 mt-1"
              >
                Trigger Manual Outbox Sweep
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Commit Protocol Controls
            </h4>
            <button
              onClick={handleCheckoutSaga}
              disabled={isRunning}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Place Order (Trigger local Write)
            </button>
          </div>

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
