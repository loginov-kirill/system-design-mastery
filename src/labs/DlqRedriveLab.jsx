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
  ArrowRight,
} from 'lucide-react';

export default function DlqRedriveLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'POISON_PILL_DLQ' | 'DLQ_REDRIVE'
  const [scenario, setScenario] = useState('POISON_PILL_DLQ');
  const [isRunning, setIsRunning] = useState(false);

  // DLQ States
  const [primaryQueueItems, setPrimaryQueueItems] = useState([
    { id: 'msg_301', payload: 'Buy ticket (qty: 1)', isPoison: false },
  ]);
  const [dlqItems, setDlqItems] = useState([]);
  const [dbCommits, setDbCommits] = useState([]);

  // Configuration States
  const [isBugfixed, setIsBugfixed] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'DLQ re-drive controller online. Ingesting transaction streams.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const logIdCounter = useRef(0);
  const msgCounterRef = useRef(1);
  const requestRef = useRef();

  // Helper to append logs
  const addLog = useCallback((text, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs((prev) =>
      [{ id: logIdCounter.current++, text, type, timestamp }, ...prev].slice(0, 50)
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
          label: 'Event Publisher',
          subLabel: 'Ingesting transactions',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Primary Active Queue (Broker)
      {
        id: 'primary_queue',
        type: 'proxy',
        data: {
          label: 'Primary Queue',
          subLabel: `Buffered: ${primaryQueueItems.length} messages`,
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Billing Event Consumer
      {
        id: 'event_consumer',
        type: 'server',
        data: {
          label: 'Event Consumer',
          subLabel: isRunning ? `⚡ Retries: ${attemptCount}/3` : 'Status: Listening 💤',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 190 },
      },
      // Dead Letter Queue (DLQ)
      {
        id: 'dlq_queue',
        type: 'db',
        data: {
          label: 'Dead Letter (DLQ)',
          subLabel: `Isolated: ${dlqItems.length} failed logs`,
          color: '#ec4899',
          isInteractive: true,
        },
        position: { x: 410, y: 320 },
      },
      // SQL database
      {
        id: 'database_server',
        type: 'db',
        data: {
          label: 'PostgreSQL DB',
          subLabel: `Commits: ${dbCommits.length}`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 770, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-queue',
        source: 'client_app',
        target: 'primary_queue',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-queue-consumer',
        source: 'primary_queue',
        target: 'event_consumer',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-consumer-dlq',
        source: 'event_consumer',
        target: 'dlq_queue',
        type: 'packetEdge',
        style: { stroke: '#ec4899' },
        data: { color: '#ec4899', packets: [] },
      },
      {
        id: 'e-consumer-db',
        source: 'event_consumer',
        target: 'database_server',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },

      // Re-drive link
      {
        id: 'e-dlq-queue-redrive',
        source: 'dlq_queue',
        target: 'primary_queue',
        type: 'packetEdge',
        style: { stroke: '#10b981', strokeDasharray: '4 4' },
        data: { color: '#10b981', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    primaryQueueItems,
    dlqItems,
    dbCommits,
    attemptCount,
    isRunning,
    setNodes,
    setEdges,
  ]);

  // Execute single message publish and process
  const handlePublishMessage = (isPoison = false) => {
    if (isRunning) return;
    setIsRunning(true);

    const nextId = 'msg_' + msgCounterRef.current++;
    const payloadStr = isPoison ? 'Poison Pill (qty: -100)' : 'Standard checkout (qty: 1)';
    const newMsg = { id: nextId, payload: payloadStr, isPoison };

    addLog(
      `[Publisher] Ingestion: published message "${payloadStr}" (ID: ${nextId}) to Primary Queue.`,
      'read'
    );
    updateNodeData('client_app', { subLabel: 'Sending message...' });

    // Client -> Primary Queue
    pushPacket(
      'e-client-queue',
      '#22d3ee',
      false,
      () => {
        setPrimaryQueueItems((prev) => [...prev, newMsg]);
        addLog(`[Primary Queue] Buffered message ${nextId}. Triggering Consumer pull...`, 'system');
        updateNodeData('primary_queue', {
          subLabel: `Buffered: ${primaryQueueItems.length + 1} msgs`,
        });

        // Run consumer processing cycle
        setTimeout(() => {
          setPrimaryQueueItems((prev) => prev.filter((m) => m.id !== nextId));
          executeConsumerProcess(newMsg);
        }, 1000);
      },
      isPoison ? 'POISON_PILL' : 'PAYMENT'
    );
  };

  const executeConsumerProcess = (msg, attempt = 1) => {
    setAttemptCount(attempt);
    addLog(`[Consumer] Processing attempt #${attempt} for message ${msg.id}...`, 'system');
    updateNodeData('event_consumer', { subLabel: `Processing attempt #${attempt}...` });

    // Primary -> Consumer
    pushPacket('e-queue-consumer', '#a855f7', false, () => {
      // Check if message is a poison pill (unprocessed unless bugfixed)
      const isFailed = msg.isPoison && !isBugfixed;

      if (isFailed) {
        addLog(
          `❌ [Consumer Error] IllegalArgumentException: Negative quantity -100 invalid! Transaction rejected.`,
          'error'
        );

        // Return error packet back to queue to schedule retry
        pushPacket('e-queue-consumer', '#f43f5e', true, () => {
          if (attempt >= 3) {
            // Failure threshold exceeded! Isolate to DLQ
            addLog(
              `🚨 [Poison Pill Detected] Head-of-line blocking risk! Message ${msg.id} failed 3 consecutive times. Redirecting to DLQ for isolation.`,
              'error'
            );
            updateNodeData('event_consumer', { subLabel: 'Routing to DLQ... ⚠️' });

            // Consumer -> DLQ
            pushPacket(
              'e-consumer-dlq',
              '#ec4899',
              false,
              () => {
                setDlqItems((prev) => [...prev, msg]);
                addLog(
                  `[DLQ Queue] Message ${msg.id} isolated successfully. Primary queue unblocked!`,
                  'success'
                );

                setAttemptCount(0);
                setIsRunning(false);
              },
              `ISOLATE_${msg.id}`
            );
          } else {
            // Schedule next retry
            setTimeout(() => {
              executeConsumerProcess(msg, attempt + 1);
            }, 1000);
          }
        });
      } else {
        // Success Happy Path
        addLog(
          `[Consumer] Message ${msg.id} parsed successfully. Committing transaction to Postgres.`,
          'success'
        );

        // Consumer -> Database
        pushPacket(
          'e-consumer-db',
          '#eab308',
          false,
          () => {
            setDbCommits((prev) => [...prev, msg.id]);
            addLog(`[Postgres DB] SQL committed: Inserted transaction row.`, 'success');

            pushPacket('e-consumer-db', '#eab308', true, () => {
              pushPacket(
                'e-queue-consumer',
                '#10b981',
                true,
                () => {
                  addLog(
                    `[Primary Queue] Message ${msg.id} processed successfully. Ack completed.`,
                    'success'
                  );
                  setAttemptCount(0);
                  setIsRunning(false);
                },
                'ACK_OK'
              );
            });
          },
          'COMMIT'
        );
      }
    });
  };

  // Trigger DLQ Re-drive mechanics
  const handleTriggerRedrive = () => {
    if (isRunning || dlqItems.length === 0) return;
    setIsRunning(true);

    addLog(
      `[Cron Job] Triggered Dead Letter Queue (DLQ) Re-drive: pushing ${dlqItems.length} failed logs back to Primary Queue.`,
      'write'
    );
    updateNodeData('dlq_queue', { subLabel: 'Re-driving logs...' });

    // DLQ -> Primary Queue
    pushPacket(
      'e-dlq-queue-redrive',
      '#10b981',
      false,
      () => {
        const redriveMessages = [...dlqItems];
        setDlqItems([]); // clear DLQ

        setPrimaryQueueItems((prev) => [...prev, ...redriveMessages]);
        addLog(
          `[Primary Queue] Re-loaded ${redriveMessages.length} re-drive messages. Preparing reprocessing...`,
          'success'
        );

        setTimeout(() => {
          // Re-process the messages
          setPrimaryQueueItems((prev) =>
            prev.filter((m) => !redriveMessages.some((rm) => rm.id === m.id))
          );

          // Process sequentially
          let idx = 0;
          const processSequentially = () => {
            if (idx >= redriveMessages.length) {
              setIsRunning(false);
              return;
            }

            const msg = redriveMessages[idx];
            executeConsumerProcess(msg);
            idx++;
            setTimeout(processSequentially, 3000);
          };

          processSequentially();
        }, 1000);
      },
      'RE_DRIVE_BATCH'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setPrimaryQueueItems([{ id: 'msg_301', payload: 'Buy ticket (qty: 1)', isPoison: false }]);
    setDlqItems([]);
    setDbCommits([]);
    setIsBugfixed(false);
    setAttemptCount(0);
    setIsRunning(false);
    addLog('DLQ Re-drive mechanics simulator reset.', 'system');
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
            DLQ Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block" />
            <span className="text-slate-300 font-bold">Primary Active Queue (High throughput)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#ec4899] rounded-full inline-block animate-pulse" />
            <span className="text-pink-400 font-bold">
              Dead Letter Queue (DLQ Poison isolation)
            </span>
          </div>
          <div className="flex items-center gap-2 text-rose-500 font-bold">
            {dlqItems.length > 0 && (
              <span>
                ⚠️ Head-of-line blocking prevented! {dlqItems.length} failed messages isolated.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> DLQ Re-drive
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: HEAD-OF-LINE BLOCKING & REDRIVE
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Some queue messages repeatedly fail during consumer processing (due to code exceptions or
          database deadlocks). Retrying them endlessly causes <strong>Head-of-Line Blocking</strong>
          , halting the entire queue partition. To prevent this, after a max retry threshold, the
          consumer isolates the message inside a <strong>Dead Letter Queue (DLQ)</strong>. Once bugs
          are fixed, administrators execute a <strong>DLQ Re-drive</strong> to push isolated logs
          back into the ingestion loop.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Ingestion Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'POISON_PILL_DLQ', label: 'Poison Pill Isolation' },
                { id: 'DLQ_REDRIVE', label: 'DLQ Re-drive Sync' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'POISON_PILL_DLQ' ? 'Poison Pill Failures & DLQ Isolation' : 'Dead Letter Queue Re-drive Mechanics'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'POISON_PILL_DLQ' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1.5">
                <ShieldAlert size={14} /> Head-of-Line Blocking Prevention
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal mb-1">
                Publish a malformed "Poison Pill" (Negative checkout). It will fail validation and
                retry 3 times. Watch the consumer isolate the message to the DLQ, freeing the
                primary queue partition for subsequent valid checkouts!
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => handlePublishMessage(true)}
                  disabled={isRunning}
                  className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-mono text-[10px] py-1.5 rounded cursor-pointer"
                >
                  Publish Poison Pill
                </button>
                <button
                  onClick={() => handlePublishMessage(false)}
                  disabled={isRunning}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer"
                >
                  Publish Valid Checkout
                </button>
              </div>
            </div>
          )}

          {scenario === 'DLQ_REDRIVE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide flex items-center gap-1">
                <RefreshCw size={14} className={isRunning ? 'animate-spin' : ''} /> Reprocessing
                Isolation Logs
              </h4>
              <p className="text-[11px] text-slate-400 mb-2 leading-relaxed">
                We have failed logs sitting in the DLQ. Apply the software patch to fix validation
                parameters, then execute the DLQ Re-drive to safely process historical uncommitted
                transactions!
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">DLQ Isolated Size:</span>
                  <span className="text-pink-400 font-bold">{dlqItems.length} records</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Software Bugfix Patch:</span>
                  <span
                    className={isBugfixed ? 'text-emerald-400 font-bold' : 'text-red-500 font-bold'}
                  >
                    {isBugfixed ? 'APPLIED (Refunds allowed)' : 'STALE (Errors active)'}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 text-xs">
                <button
                  onClick={() => {
                    setIsBugfixed((prev) => !prev);
                    addLog(
                      `[Hotfix controller] Software patch was ${!isBugfixed ? 'APPLIED' : 'ROLLBACKED'}.`,
                      'system'
                    );
                  }}
                  className={`flex-1 font-mono text-[10px] py-1.5 rounded cursor-pointer border transition-colors ${
                    isBugfixed
                      ? 'bg-red-500/10 border-red-500/20 text-red-500'
                      : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  }`}
                >
                  {isBugfixed ? 'Rollback Patch' : 'Apply Bugfix Patch'}
                </button>
                <button
                  onClick={handleTriggerRedrive}
                  disabled={isRunning || dlqItems.length === 0}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer disabled:opacity-50 font-mono flex items-center justify-center gap-1"
                >
                  Trigger Re-drive
                </button>
              </div>

              {dlqItems.length === 0 && (
                <button
                  onClick={() => {
                    // Inject failed logs to play with redrive!
                    setDlqItems([
                      { id: 'msg_304', payload: 'Poison Pill (qty: -100)', isPoison: true },
                      { id: 'msg_305', payload: 'Poison Pill (qty: -100)', isPoison: true },
                    ]);
                    addLog(
                      '[DLQ Broker] Admin Setup: Pre-loaded 2 failed poison logs inside Dead Letter Queue.',
                      'system'
                    );
                  }}
                  className="w-full border border-slate-800 text-slate-500 py-1.5 rounded text-xs font-mono"
                >
                  Setup DLQ failed logs
                </button>
              )}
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
