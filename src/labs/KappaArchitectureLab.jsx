import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Activity,
  Play,
  RefreshCw,
  Send,
  Sliders,
  Server,
  Cpu,
  Database,
  RefreshCcw,
  GitBranch,
} from 'lucide-react';

export default function KappaArchitectureLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'KAPPA_FLOW' | 'UPGRADE_REPLAY' | 'TRADE_OFFS'
  const [scenario, setScenario] = useState('KAPPA_FLOW');
  const [isRunning, setIsRunning] = useState(false);

  // Big Data Stream States
  const [kafkaLog, setKafkaLog] = useState([
    { id: 1, amount: 100, label: 'PAYMENT' },
    { id: 2, amount: 200, label: 'PAYMENT' },
  ]);

  const [view1Total, setView1Total] = useState(300); // v1 metrics: simple aggregate sum
  const [view2Total, setView2Total] = useState(0); // v2 metrics: sum + 10% rewards column
  const [view2Rewards, setView2Rewards] = useState(0);

  // Controls Lifecycle
  const [isFlink2Active, setIsFlink2Active] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Kappa Stream Engine active. Unified Kafka broker hosting immutable event logs.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const replayTimeoutRef = useRef(null);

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
    return () => {
      cancelAnimationFrame(requestRef.current);
      clearTimeout(replayTimeoutRef.current);
    };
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
    const showV2 = scenario === 'UPGRADE_REPLAY' || isFlink2Active;

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Event Generator',
          subLabel: 'Telemetry Streams',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Ingestion Log Broker
      {
        id: 'kafka_broker',
        type: 'db',
        data: {
          label: 'Kafka Log Broker',
          subLabel: `Storage: ${kafkaLog.length} events (infinite retention)`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 240, y: 190 },
      },
      // Flink Job v1 (Top Path)
      {
        id: 'flink_v1',
        type: 'server',
        data: {
          label: 'Flink Job v1.0',
          subLabel: 'Algorithm: Simple SUM',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 500, y: 60 },
      },
      {
        id: 'view_v1',
        type: 'db',
        data: {
          label: 'Analytical View v1',
          subLabel: `Total Sales: $${view1Total}`,
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 740, y: 60 },
      },
    ];

    if (showV2) {
      layoutNodes.push(
        // Flink Job v2 (Bottom Path)
        {
          id: 'flink_v2',
          type: 'server',
          data: {
            label: 'Flink Job v2.0 (Upgrade)',
            subLabel: isReplaying ? '⚡ REPLAYING HISTORY... ⚙️' : 'Algorithm: SUM + 10% Cashback',
            color: '#3b82f6',
            isInteractive: true,
          },
          position: { x: 500, y: 300 },
        },
        {
          id: 'view_v2',
          type: 'db',
          data: {
            label: 'Analytical View v2',
            subLabel: `Sales: $${view2Total} • Cashback: $${view2Rewards}`,
            color: '#10b981',
            isInteractive: true,
          },
          position: { x: 740, y: 300 },
        }
      );
    }

    const layoutEdges = [
      {
        id: 'e-client-kafka',
        source: 'client_app',
        target: 'kafka_broker',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      // Flink v1 Path
      {
        id: 'e-kafka-flink1',
        source: 'kafka_broker',
        target: 'flink_v1',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-flink1-view1',
        source: 'flink_v1',
        target: 'view_v1',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },
    ];

    if (showV2) {
      layoutEdges.push(
        // Flink v2 Path
        {
          id: 'e-kafka-flink2',
          source: 'kafka_broker',
          target: 'flink_v2',
          type: 'packetEdge',
          style: { stroke: '#3b82f6', opacity: isReplaying ? 1 : 0.4 },
          data: { color: '#3b82f6', packets: [] },
        },
        {
          id: 'e-flink2-view2',
          source: 'flink_v2',
          target: 'view_v2',
          type: 'packetEdge',
          style: { stroke: '#10b981', opacity: isReplaying ? 1 : 0.4 },
          data: { color: '#10b981', packets: [] },
        }
      );
    }

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    kafkaLog,
    view1Total,
    view2Total,
    view2Rewards,
    isFlink2Active,
    isReplaying,
    setNodes,
    setEdges,
  ]);

  // Handle Event Ingestion (Kappa Architecture single stream path)
  const handleIngestEvent = (amount) => {
    if (isRunning || isReplaying) return;
    setIsRunning(true);

    const nextId = kafkaLog.length + 1;
    const newEvent = { id: nextId, amount, label: 'PAYMENT' };

    addLog(`[Client] Telemetry trigger: Payment transaction (+$${amount})`, 'read');
    updateNodeData('client_app', { subLabel: 'Streaming event...' });

    // Client -> Kafka Log
    pushPacket(
      'e-client-kafka',
      '#22d3ee',
      false,
      () => {
        setKafkaLog((prev) => [...prev, newEvent]);
        addLog(
          `[Kafka Log] Appended event #${nextId} to long-retention partition block.`,
          'success'
        );
        updateNodeData('kafka_broker', { subLabel: `Storage: ${nextId} events` });

        // Trigger Flink v1.0 processing
        pushPacket('e-kafka-flink1', '#a855f7', false, () => {
          addLog(`[Flink v1.0] Real-time stream mapping. Computing SUM accumulator...`, 'system');

          pushPacket(
            'e-flink1-view1',
            '#6366f1',
            false,
            () => {
              setView1Total((prev) => prev + amount);
              addLog(
                `[Redis View v1] Updated Analytical View: $${view1Total + amount}.`,
                'success'
              );

              if (isFlink2Active) {
                // Flink v2 also processes real-time events concurrently
                pushPacket('e-kafka-flink2', '#3b82f6', false, () => {
                  pushPacket('e-flink2-view2', '#10b981', false, () => {
                    setView2Total((prev) => prev + amount);
                    setView2Rewards((prev) => prev + amount * 0.1);
                    addLog(
                      `[Redis View v2] Incremented upgrade view concurrently (Sales: $${view2Total + amount}, Cashback: $${view2Rewards + amount * 0.1}).`,
                      'success'
                    );
                    finishIngestion();
                  });
                });
              } else {
                finishIngestion();
              }
            },
            `+$${amount}`
          );
        });
      },
      `+$${amount}`
    );

    const finishIngestion = () => {
      updateNodeData('client_app', { subLabel: 'Telemetry Streams' });
      setIsRunning(false);
    };
  };

  // Upgraded Flink Job Log Replay (Recompute history from scratch!)
  const handleUpgradeReplay = () => {
    if (isRunning || isReplaying) return;
    setIsReplaying(true);
    setIsFlink2Active(true);

    addLog("[Developer] Deploying upgraded code 'Flink Job v2.0' (adding 10% cashback).", 'write');
    addLog('[Flink v2.0] Directing offset pointer to absolute beginning (Offset: 0)...', 'system');

    // Clear upgraded View 2 to reconstitute from $0
    setView2Total(0);
    setView2Rewards(0);

    let idx = 0;
    let accumulatedTotal = 0;
    let accumulatedRewards = 0;

    const processNextReplayEvent = () => {
      if (idx >= kafkaLog.length) {
        addLog(
          '🎉 Log replay recomputation finished! View v2 fully initialized and synchronized to latest offset.',
          'success'
        );
        addLog(
          '[Serving Routing] Downstream client queries redirected to View v2 (No Downtime). v1 pipeline can now be safely shut down.',
          'success'
        );
        setIsReplaying(false);
        return;
      }

      const currentEvt = kafkaLog[idx];
      accumulatedTotal += currentEvt.amount;
      accumulatedRewards += currentEvt.amount * 0.1;

      const targetTotal = accumulatedTotal;
      const targetRewards = accumulatedRewards;

      addLog(
        `[Replay Engine] Processing Event #${currentEvt.id} (Amount: $${currentEvt.amount}) -> Adding 10% Cashback...`,
        'replicate'
      );

      // Animate packet flow from Kafka -> Flink v2 -> View v2
      pushPacket(
        'e-kafka-flink2',
        '#3b82f6',
        false,
        () => {
          pushPacket(
            'e-flink2-view2',
            '#10b981',
            false,
            () => {
              setView2Total(targetTotal);
              setView2Rewards(targetRewards);
              idx++;
              replayTimeoutRef.current = setTimeout(processNextReplayEvent, 600); // replay step speed
            },
            `REPLAY_SYNC`
          );
        },
        `EVT #${currentEvt.id}`
      );
    };

    replayTimeoutRef.current = setTimeout(processNextReplayEvent, 800);
  };

  const handleReset = () => {
    packetsRef.current = [];
    clearTimeout(replayTimeoutRef.current);
    setKafkaLog([
      { id: 1, amount: 100, label: 'PAYMENT' },
      { id: 2, amount: 200, label: 'PAYMENT' },
    ]);
    setView1Total(300);
    setView2Total(0);
    setView2Rewards(0);
    setIsFlink2Active(false);
    setIsReplaying(false);
    addLog('Kappa engine cluster state reset. Initialized Kafka with 2 core events.', 'system');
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
            Kappa Architecture
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block" />
            <span className="text-slate-300">Stable v1.0 Processing Pipeline</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full inline-block animate-pulse" />
            <span className="text-blue-400 font-bold">Upgraded v2.0 Pipeline (Log Replay)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-yellow-400 font-bold">Immutable Append-Only Log (Kafka)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Activity className="text-[var(--sb-accent-ink)]" size={24} /> Kappa Engine
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: UNIFIED STREAM RECOMPUTATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Lambda Architecture requires dual codebases (batch + stream), complicating maintenance.{' '}
          <strong>Kappa Architecture</strong> simplifies this by processing <em>all</em> data
          through a <strong>single stream processing engine</strong> (Apache Flink). If computations
          or logic change, you update code and replay historical logs from offset 0 to rebuild the
          state.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Kappa Concept
            </h4>
            <ClientTabs
              tabs={[
                { id: 'KAPPA_FLOW', label: 'Single-Path Stream' },
                { id: 'UPGRADE_REPLAY', label: 'Code Upgrade Replay' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning && !isReplaying) {
                  setScenario(tab);
                  addLog(
                    `Switched Kappa concept to: ${tab === 'KAPPA_FLOW' ? 'Single-Path Stream Processing' : 'State Recomputation via Historical Log Replay'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'KAPPA_FLOW' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Single Path Ingestion
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal">
                Trigger real-time streams. See how the event appends to Kafka, propagates through
                Flink, and updates Redis View 1 with zero batch-sync complications.
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[11px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Kafka Log Partition size:</span>
                  <span className="text-yellow-400 font-bold">{kafkaLog.length} events</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Redis View 1 Sales total:</span>
                  <span className="text-pink-400 font-bold">${view1Total}.00</span>
                </div>
              </div>

              <button
                onClick={() => handleIngestEvent(100)}
                disabled={isRunning || isReplaying}
                className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Ingest Stream (+$100)
              </button>
            </div>
          )}

          {scenario === 'UPGRADE_REPLAY' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Dynamic code Upgrade
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Deploy Flink v2.0 (New logic: add 10% cashback metric). Trigger log replay from
                offset 0 to rebuild the historical analytical model dynamically with zero server
                downtime.
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Upgraded View v2 Sales:</span>
                  <span className="text-[var(--sb-accent-ink)] font-bold">${view2Total}.00</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Upgraded View v2 Cashback:</span>
                  <span className="text-emerald-400 font-bold">${view2Rewards.toFixed(1)}</span>
                </div>
              </div>

              <button
                onClick={handleUpgradeReplay}
                disabled={isRunning || isReplaying}
                className="w-full sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 mt-1"
              >
                <RefreshCcw size={12} className={isReplaying ? 'animate-spin' : ''} /> Trigger Log
                Replay (Flink v2.0)
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              disabled={isRunning || isReplaying}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Stream Cluster State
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
