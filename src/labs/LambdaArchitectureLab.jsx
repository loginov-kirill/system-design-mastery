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
  Activity,
  GitMerge,
} from 'lucide-react';

export default function LambdaArchitectureLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'LAMBDA_FLOW' | 'BATCH_COMPACTION' | 'MERGED_VIEWS'
  const [scenario, setScenario] = useState('LAMBDA_FLOW');
  const [isRunning, setIsRunning] = useState(false);

  // Big Data Metrics States
  const [batchViewTotal, setBatchViewTotal] = useState(1000); // stable historical master total
  const [speedViewTotal, setSpeedViewTotal] = useState(0); // temporary real-time delta total
  const [hdfsLogsCount, setHdfsLogsCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Lambda Big Data Engine active. Kafka stream broker waiting for raw telemetry.',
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
          label: 'Event Generator',
          subLabel: 'Telemetry Streams',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Ingestion broker
      {
        id: 'kafka_broker',
        type: 'proxy',
        data: {
          label: 'Apache Kafka',
          subLabel: 'Pub/Sub Ingestion',
          color: '#10b981',
          size: 90,
          isInteractive: true,
        },
        position: { x: 200, y: 190 },
      },
      // Speed (Stream) Layer Path (Top)
      {
        id: 'speed_processor',
        type: 'server',
        data: {
          label: 'Apache Flink',
          subLabel: 'Speed Layer (Streaming)',
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 420, y: 50 },
      },
      {
        id: 'speed_view',
        type: 'db',
        data: {
          label: 'Real-time (Redis)',
          subLabel: `Delta: +$${speedViewTotal}`,
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 640, y: 50 },
      },
      // Batch Layer Path (Bottom)
      {
        id: 'batch_storage',
        type: 'db',
        data: {
          label: 'Immutable HDFS',
          subLabel: `Raw Records: ${hdfsLogsCount}`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 420, y: 310 },
      },
      {
        id: 'batch_precomputer',
        type: 'server',
        data: {
          label: 'Apache Spark',
          subLabel: 'Batch Layer (Hadoop)',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 640, y: 310 },
      },
      // Serving Query Engine
      {
        id: 'serving_layer',
        type: 'proxy',
        data: {
          label: 'Serving Query API',
          subLabel: `Master: $${batchViewTotal} • Delta: $${speedViewTotal}`,
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 860, y: 190 },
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

      // Speed Path
      {
        id: 'e-kafka-speed',
        source: 'kafka_broker',
        target: 'speed_processor',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },
      {
        id: 'e-speed-view',
        source: 'speed_processor',
        target: 'speed_view',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },
      {
        id: 'e-speed-serving',
        source: 'speed_view',
        target: 'serving_layer',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },

      // Batch Path
      {
        id: 'e-kafka-hdfs',
        source: 'kafka_broker',
        target: 'batch_storage',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-hdfs-spark',
        source: 'batch_storage',
        target: 'batch_precomputer',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-spark-serving',
        source: 'batch_precomputer',
        target: 'serving_layer',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, batchViewTotal, speedViewTotal, hdfsLogsCount, setNodes, setEdges]);

  // Execute Lambda stream write transaction
  const handleIngestEvent = (amount) => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`[Client] Stream generator emitted transaction packet (+$${amount})`, 'read');
    updateNodeData('client_app', { subLabel: 'Sending stream...' });

    // Client -> Kafka Ingestion
    pushPacket(
      'e-client-kafka',
      '#22d3ee',
      false,
      () => {
        addLog(
          '[Apache Kafka] Ingested packet. Replicating stream across Speed & Batch Layer queues.',
          'system'
        );
        updateNodeData('kafka_broker', { subLabel: 'Forking stream...' });

        // Trigger parallel propagation
        // 1. Speed Path (Fast, approximate)
        pushPacket('e-kafka-speed', '#6366f1', false, () => {
          addLog(
            '[Apache Flink] Speed Layer processing: Incremented real-time session sliding window counters.',
            'system'
          );

          pushPacket(
            'e-speed-view',
            '#6366f1',
            false,
            () => {
              setSpeedViewTotal((prev) => prev + amount);
              addLog(
                `[Redis Speed View] Incremented uncommitted real-time delta buffer by +$${amount}.`,
                'success'
              );
            },
            `+$${amount}`
          );
        });

        // 2. Batch Path (Slow, highly consistent)
        pushPacket(
          'e-kafka-hdfs',
          '#eab308',
          false,
          () => {
            setHdfsLogsCount((prev) => prev + 1);
            addLog(
              '[Immutable HDFS] Append-only raw transaction log recorded inside master dataset files.',
              'success'
            );

            // End execution cycle
            setTimeout(() => {
              updateNodeData('client_app', { subLabel: 'Telemetry Streams' });
              updateNodeData('kafka_broker', { subLabel: 'Pub/Sub Ingestion' });
              setIsRunning(false);
            }, 1200);
          },
          'APPEND_LOG'
        );
      },
      `+$${amount}`
    );
  };

  // Run Periodic Batch Compaction Spark Job
  const handleBatchCompaction = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog('[Scheduler] Triggering periodic Spark batch aggregation map-reduce job...', 'write');
    updateNodeData('batch_precomputer', { subLabel: 'Running MapReduce...' });

    // Spark pulls raw files from HDFS
    pushPacket('e-hdfs-spark', '#eab308', true, () => {
      addLog(
        `[Apache Spark] Processing ${hdfsLogsCount} master data logs. Executing window deduplications and final joins.`,
        'replicate'
      );

      setTimeout(() => {
        // Calculate the consolidated batch addition
        const compactedDelta = speedViewTotal;
        const nextBatchTotal = batchViewTotal + compactedDelta;

        addLog(
          `[Apache Spark] Precomputation finished. Master batch view consolidated (+$${compactedDelta}).`,
          'replicate'
        );

        // Push new batch pre-computed views to Serving layer
        pushPacket(
          'e-spark-serving',
          '#3b82f6',
          false,
          () => {
            setBatchViewTotal(nextBatchTotal);
            setSpeedViewTotal(0); // FLUSH SPEED DELTA BUFFER
            setHdfsLogsCount(0); // clear raw logs file size

            addLog(
              `[Serving Layer] Consolidated Batch View loaded! Speed delta flushed back to $0 to avoid double-counting.`,
              'success'
            );
            updateNodeData('batch_precomputer', { subLabel: 'Batch Layer (Hadoop)' });
            setIsRunning(false);
          },
          `SET: $${nextBatchTotal}`
        );
      }, 2000);
    });
  };

  // Serving Layer Query Execution
  const handleQueryServingLayer = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog('[Client] Sending analytics query to Serving Layer: GET /sales/aggregate', 'read');

    // Query Serving Layer (serving pulls both Speed View and Batch View)
    addLog(
      '[Serving Query Engine] Querying batch pre-computed views AND active speed delta caches concurrently.',
      'system'
    );

    // Pull from Speed
    pushPacket('e-speed-serving', '#6366f1', true, () => {
      // Pull from Spark (representing serving layer lookup)
      pushPacket('e-spark-serving', '#3b82f6', true, () => {
        const mergedTotal = batchViewTotal + speedViewTotal;
        addLog(
          `[Serving Query Engine] Merged Result compiled: Batch View ($${batchViewTotal}) + Speed View ($${speedViewTotal}) = $${mergedTotal}.`,
          'success'
        );

        setTimeout(() => {
          setIsRunning(false);
          addLog(
            `✅ Query succeeded! Client retrieved high-fidelity aggregate: $${mergedTotal}.`,
            'success'
          );
        }, 600);
      });
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setBatchViewTotal(1000);
    setSpeedViewTotal(0);
    setHdfsLogsCount(0);
    setIsRunning(false);
    addLog('Lambda big data engine state reset.', 'system');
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
            Lambda Architecture
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#6366f1] rounded-full inline-block" />
            <span className="text-pink-400 font-bold">Speed Layer (Stream delta path)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block animate-pulse" />
            <span className="text-yellow-400 font-bold">
              Batch Layer (Immutable Raw master store)
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <span>Query: Merged serving layer (Batch + Speed)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Lambda Engine
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: DUAL-PATH BIG DATA PROCESSING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard big data systems struggle with the tradeoff between computation accuracy and
          processing speed. <strong>Lambda Architecture</strong> solves this by splitting ingestion
          into parallel tracks: a <strong>Batch Layer</strong> (high-fidelity periodic
          map-reductions on historical HDFS logs) and a <strong>Speed Layer</strong> (fast
          stream-computed deltas inside Flink/Redis), merged inside a unified{' '}
          <strong>Serving Layer</strong> query.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Lambda Concept
            </h4>
            <ClientTabs
              tabs={[
                { id: 'LAMBDA_FLOW', label: 'Dual-Path Ingestion' },
                { id: 'BATCH_COMPACTION', label: 'Batch Compaction' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched Lambda concept to: ${tab === 'LAMBDA_FLOW' ? 'Parallel Dual-Path Ingestion' : 'Periodic Batch Compaction MapReduce'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'LAMBDA_FLOW' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Parallel Stream Ingestion
              </h4>
              <p className="text-[11px] text-slate-400">
                Trigger transactional streams. Watch how Kafka replicates packets, instantly
                updating the low-latency Speed cache while appending the raw immutable master log on
                disk.
              </p>

              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono bg-slate-950 p-2.5 rounded border border-slate-800">
                <div>
                  <span className="text-slate-500 block uppercase">Real-Time Speed Delta</span>
                  <span className="text-pink-400 font-bold text-sm">${speedViewTotal}.00</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase">HDFS Master Logs</span>
                  <span className="text-yellow-400 font-bold text-sm">{hdfsLogsCount} events</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleIngestEvent(100)}
                  disabled={isRunning}
                  className="flex-1 sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send size={12} /> Ingest Stream (+$100)
                </button>
                <button
                  onClick={handleQueryServingLayer}
                  disabled={isRunning}
                  className="flex-1 sb-btn-secondary font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  Query Serving Layer
                </button>
              </div>
            </div>
          )}

          {scenario === 'BATCH_COMPACTION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Periodic Spark Consolidation
              </h4>
              <p className="text-[11px] text-slate-400">
                Run batch compaction. Watch how Spark compiles HDFS files into the consolidated
                Master View, flushing the temporary Speed View cache to zero to maintain complete
                consistency.
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Historical Master Batch:</span>
                  <span className="text-[var(--sb-accent-ink)] font-bold">
                    ${batchViewTotal}.00
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Active Speed Cache:</span>
                  <span className="text-pink-400 font-bold">${speedViewTotal}.00</span>
                </div>
              </div>

              <button
                onClick={handleBatchCompaction}
                disabled={isRunning || hdfsLogsCount === 0}
                className="w-full sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 mt-1"
              >
                <GitMerge size={12} /> Run Batch Compaction (Spark MapReduce)
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              disabled={isRunning}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Cluster State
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
