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

export default function FanOutInLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'CONCURRENT_FAN' | 'SEQUENTIAL_SLOW'
  const [scenario, setScenario] = useState('CONCURRENT_FAN');
  const [isRunning, setIsRunning] = useState(false);

  // States
  const [worker1Status, setWorker1Status] = useState('IDLE');
  const [worker2Status, setWorker2Status] = useState('IDLE');
  const [worker3Status, setWorker3Status] = useState('IDLE');

  const [latencyResult, setLatencyResult] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Fan-Out / Fan-In orchestrator online. MapReduce processing worker pools ready.',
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
          label: 'Web Scheduler',
          subLabel: 'Triggering data batch',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Broker
      {
        id: 'orchestrator',
        type: 'proxy',
        data: {
          label: 'Fan-Out Broker',
          subLabel: isRunning ? '⚡ Splitting Chunks...' : 'Status: Ready 💤',
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 230, y: 190 },
      },
      // Parallel Map Workers
      {
        id: 'worker_1',
        type: 'server',
        data: {
          label: 'Map Worker #1',
          subLabel: `Status: [${worker1Status}]`,
          color: worker1Status === 'ACTIVE' ? '#a855f7' : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 500, y: 50 },
      },
      {
        id: 'worker_2',
        type: 'server',
        data: {
          label: 'Map Worker #2',
          subLabel: `Status: [${worker2Status}]`,
          color: worker2Status === 'ACTIVE' ? '#a855f7' : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 500, y: 190 },
      },
      {
        id: 'worker_3',
        type: 'server',
        data: {
          label: 'Map Worker #3',
          subLabel: `Status: [${worker3Status}]`,
          color: worker3Status === 'ACTIVE' ? '#a855f7' : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 500, y: 330 },
      },
      // Fan-In Aggregator
      {
        id: 'aggregator',
        type: 'proxy',
        data: {
          label: 'Fan-In Compiler',
          subLabel: isRunning ? '🔄 Merging Chunks...' : 'Status: Standing by 💤',
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 740, y: 190 },
      },
      // Database node
      {
        id: 'db_node',
        type: 'db',
        data: { label: 'PostgreSQL DB', subLabel: 'Saves aggregate result', color: '#eab308' },
        position: { x: 910, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-orch',
        source: 'client_app',
        target: 'orchestrator',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-orch-worker1',
        source: 'orchestrator',
        target: 'worker_1',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-orch-worker2',
        source: 'orchestrator',
        target: 'worker_2',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-orch-worker3',
        source: 'orchestrator',
        target: 'worker_3',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },

      {
        id: 'e-worker1-agg',
        source: 'worker_1',
        target: 'aggregator',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-worker2-agg',
        source: 'worker_2',
        target: 'aggregator',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-worker3-agg',
        source: 'worker_3',
        target: 'aggregator',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },

      {
        id: 'e-agg-db',
        source: 'aggregator',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, worker1Status, worker2Status, worker3Status, isRunning, setNodes, setEdges]);

  // Execute Fan-Out / Fan-In Flow
  const handleExecuteFanOutIn = () => {
    if (isRunning) return;
    setIsRunning(true);

    if (scenario === 'SEQUENTIAL_SLOW') {
      // Sequential slow processing: 1-by-1
      addLog(
        '[Client] Dispatching job. Sequential processing enabled: Chunks will execute consecutively.',
        'read'
      );
      setLatencyResult(3000); // 3000ms

      pushPacket('e-client-orch', '#22d3ee', false, () => {
        addLog('[Orchestrator] Sending Chunk #1 to Worker #1...', 'system');
        setWorker1Status('ACTIVE');

        pushPacket('e-orch-worker1', '#3b82f6', false, () => {
          setTimeout(() => {
            setWorker1Status('IDLE');
            addLog('[Worker 1] Finished Chunk #1. Sending Chunk #2 to Worker #2...', 'system');
            setWorker2Status('ACTIVE');

            pushPacket('e-orch-worker2', '#3b82f6', false, () => {
              setTimeout(() => {
                setWorker2Status('IDLE');
                addLog('[Worker 2] Finished Chunk #2. Sending Chunk #3 to Worker #3...', 'system');
                setWorker3Status('ACTIVE');

                pushPacket('e-orch-worker3', '#3b82f6', false, () => {
                  setTimeout(() => {
                    setWorker3Status('IDLE');
                    addLog(
                      '[Worker 3] Finished Chunk #3. Forwarding all consecutively compiled results to Aggregator.',
                      'system'
                    );

                    pushPacket(
                      'e-worker3-agg',
                      '#a855f7',
                      false,
                      () => {
                        addLog('[Aggregator] Merging consecutive data chunks...', 'replicate');

                        pushPacket(
                          'e-agg-db',
                          '#eab308',
                          false,
                          () => {
                            addLog(
                              '[PostgreSQL DB] Committed merged transactional datasets successfully.',
                              'success'
                            );
                            setIsRunning(false);
                          },
                          'COMMIT_ALL'
                        );
                      },
                      'MERGE_DATA'
                    );
                  }, 1000);
                });
              }, 1000);
            });
          }, 1000);
        });
      });
      return;
    }

    // Parallel Fan-Out / Fan-In Path (Success!)
    addLog(
      '[Client] Dispatching job. Fan-Out active: splitting large task into 3 parallel map chunks...',
      'read'
    );
    setLatencyResult(1000); // Parallel latency (max of individual wait times: 1000ms)

    pushPacket('e-client-orch', '#22d3ee', false, () => {
      addLog(
        '[Fan-Out Broker] Forking stream. Distributing 3 data chunks concurrently across Map Workers...',
        'system'
      );
      setWorker1Status('ACTIVE');
      setWorker2Status('ACTIVE');
      setWorker3Status('ACTIVE');

      // Trigger parallel fan-out writes
      pushPacket(
        'e-orch-worker1',
        '#3b82f6',
        false,
        () => {
          setTimeout(() => {
            setWorker1Status('IDLE');
            addLog(
              '[Worker 1] Completed Chunk #1. Forwarding intermediate mapped values to Aggregator...',
              'success'
            );

            pushPacket('e-worker1-agg', '#a855f7', false, () => {
              checkFanInCompleted();
            });
          }, 1000);
        },
        'CHUNK_1'
      );

      pushPacket(
        'e-orch-worker2',
        '#3b82f6',
        false,
        () => {
          setTimeout(() => {
            setWorker2Status('IDLE');
            addLog(
              '[Worker 2] Completed Chunk #2. Forwarding intermediate mapped values to Aggregator...',
              'success'
            );

            pushPacket('e-worker2-agg', '#a855f7', false, () => {
              checkFanInCompleted();
            });
          }, 1000);
        },
        'CHUNK_2'
      );

      pushPacket(
        'e-orch-worker3',
        '#3b82f6',
        false,
        () => {
          setTimeout(() => {
            setWorker3Status('IDLE');
            addLog(
              '[Worker 3] Completed Chunk #3. Forwarding intermediate mapped values to Aggregator...',
              'success'
            );

            pushPacket('e-worker3-agg', '#a855f7', false, () => {
              checkFanInCompleted();
            });
          }, 1000);
        },
        'CHUNK_3'
      );

      let completedAcKs = 0;
      const checkFanInCompleted = () => {
        completedAcKs++;
        if (completedAcKs >= 3) {
          addLog(
            '[Fan-In Aggregator] All 3 parallel chunks successfully collected. Executing merge compilation...',
            'replicate'
          );
          updateNodeData('aggregator', { subLabel: 'Compiling results...' });

          setTimeout(() => {
            // Push final compiled result to Postgres
            pushPacket(
              'e-agg-db',
              '#eab308',
              false,
              () => {
                addLog(
                  '[PostgreSQL DB] Committed final aggregated transaction record cleanly.',
                  'success'
                );

                pushPacket('e-agg-db', '#eab308', true, () => {
                  pushPacket(
                    'e-client-orch',
                    '#10b981',
                    true,
                    () => {
                      addLog(
                        '✅ Fan-Out / Fan-In execution complete! Block calculated concurrently in 1000ms (3x faster than sequential!).',
                        'success'
                      );
                      updateNodeData('aggregator', { subLabel: 'Status: Standing by 💤' });
                      setIsRunning(false);
                    },
                    '201 Created'
                  );
                });
              },
              'COMMIT_MERGED'
            );
          }, 800);
        }
      };
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setWorker1Status('IDLE');
    setWorker2Status('IDLE');
    setWorker3Status('IDLE');
    setLatencyResult(0);
    setIsRunning(false);
    addLog('Fan-Out / Fan-In simulator state reset.', 'system');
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
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Fan-Out / Fan-In
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: CONCURRENT MAP-REDUCE PROCESSING
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Processing massive aggregate datasets on a single server consecutively is a severe
          bottleneck. The <strong>Fan-Out / Fan-In Pattern</strong> splits work into isolated
          chunks, maps them concurrently across parallel worker nodes (Fan-Out), and then compiles
          and reduces results into a single completed response inside a central aggregator (Fan-In).
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Execution Strategy
            </h4>
            <ClientTabs
              tabs={[
                { id: 'CONCURRENT_FAN', label: 'Fan-Out / Fan-In ON' },
                { id: 'SEQUENTIAL_SLOW', label: 'Sequential (Slow)' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Simulation Controls
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1.5 mb-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Calculated Latency:</span>
                <span
                  className={`font-bold ${latencyResult > 1500 ? 'text-red-400' : 'text-emerald-400 animate-pulse'}`}
                >
                  {latencyResult ? `${latencyResult} ms` : 'N/A'}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleExecuteFanOutIn}
                disabled={isRunning}
                className="flex-grow sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Play size={12} /> Dispatch Job Batch
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-2 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-all cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-44" />
        </div>
      </div>
    </div>
  );
}
