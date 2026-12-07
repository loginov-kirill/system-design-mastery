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
  Database,
  Server,
  Cpu,
  Timer,
  GitMerge,
} from 'lucide-react';

export default function MessageAggregatorLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'BATCH_AGGREGATION' | 'TIMEOUT_FLUSH'
  const [scenario, setScenario] = useState('BATCH_AGGREGATION');
  const [isRunning, setIsRunning] = useState(false);

  // Buffer state
  const [buffer, setBuffer] = useState([]); // List of in-flight { id, val }
  const [dbDataCount, setDbDataCount] = useState(0);

  // Timeout countdown
  const [timeRemaining, setTimeRemaining] = useState(6); // 6s timeout window

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Message Aggregator online. Buffer ceiling set to 3 messages.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const timeoutRef = useRef(null);
  const bufferRef = useRef([]);
  const timeRemainingRef = useRef(6);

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
          label: 'Web Checkout App',
          subLabel: 'Triggering purchases',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Aggregator Proxy
      {
        id: 'aggregator_proxy',
        type: 'proxy',
        data: {
          label: 'Aggregator Buffer',
          subLabel: isRunning ? '⚡ Bundling...' : `Buffer: ${buffer.length} / 3 msgs`,
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // PostgreSQL database
      {
        id: 'db_node',
        type: 'db',
        data: {
          label: 'PostgreSQL DB',
          subLabel: `Disk Commits: ${dbDataCount} batches`,
          color: '#eab308',
        },
        position: { x: 550, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-proxy',
        source: 'client_app',
        target: 'aggregator_proxy',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-proxy-db',
        source: 'aggregator_proxy',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, buffer, dbDataCount, isRunning, setNodes, setEdges]);

  // Timeout Countdown loop
  useEffect(() => {
    if (scenario === 'TIMEOUT_FLUSH') {
      clearInterval(timeoutRef.current);
      timeoutRef.current = setInterval(() => {
        if (timeRemainingRef.current <= 1) {
          if (bufferRef.current.length > 0) {
            const toFlush = [...bufferRef.current];
            bufferRef.current = [];
            setBuffer([]);
            addLog(
              `⏳ [Timeout Exceeded] Cooldown elapsed. Forcing flush of ${toFlush.length} buffered items...`,
              'error'
            );
            executeBatchFlush(toFlush);
          }
          timeRemainingRef.current = 6;
          setTimeRemaining(6);
        } else {
          timeRemainingRef.current -= 1;
          setTimeRemaining(timeRemainingRef.current);
        }
      }, 1000);
    } else {
      clearInterval(timeoutRef.current);
    }

    return () => clearInterval(timeoutRef.current);
  }, [scenario]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ingest transaction write
  const handleIngestTransaction = (amountVal) => {
    if (isRunning || bufferRef.current.length >= 3) return;
    setIsRunning(true);

    const nextId = 'tx_' + (Date.now() % 1000);
    const newTx = { id: nextId, val: amountVal };

    addLog(`[Client] Ingress: Buy Ticket request (+$${amountVal})`, 'read');
    updateNodeData('client_app', { subLabel: 'Submitting...' });

    // Client -> Aggregator
    pushPacket(
      'e-client-proxy',
      '#22d3ee',
      false,
      () => {
        addLog(
          `[Aggregator Buffer] Appending transaction ${nextId} to in-memory batch log.`,
          'success'
        );

        const nextBuffer = [...bufferRef.current, newTx];
        bufferRef.current = nextBuffer;
        setBuffer(nextBuffer);
        timeRemainingRef.current = 6;
        setTimeRemaining(6); // reset timeout on new activity

        // Return fast 202 Accepted to client instantly!
        pushPacket(
          'e-client-proxy',
          '#22d3ee',
          true,
          () => {
            addLog(
              `✅ Client transaction confirmed in 2ms. (Buffered in RAM, awaiting aggregation).`,
              'success'
            );
            updateNodeData('client_app', { subLabel: 'Web Checkout App' });
            setIsRunning(false);

            // Check if size ceiling (3 items) is reached for flush
            if (scenario === 'BATCH_AGGREGATION' && nextBuffer.length >= 3) {
              addLog(
                '🚀 [Aggregation Reached] Buffer limit met (3/3). Compiling and flushing bulk transaction SQL to database...',
                'replicate'
              );
              bufferRef.current = [];
              setBuffer([]); // clear buffer
              executeBatchFlush(nextBuffer);
            }
          },
          '202_ACCEPTED'
        );
      },
      `+$${amountVal}`
    );
  };

  const executeBatchFlush = (batch) => {
    updateNodeData('aggregator_proxy', { subLabel: 'Flushing Batch...' });

    // Aggregator -> DB (Slow disk bulk write)
    pushPacket(
      'e-proxy-db',
      '#eab308',
      false,
      () => {
        setDbDataCount((c) => c + 1);
        addLog(
          `[PostgreSQL DB] Bulk write committed: Consolidated ${batch.length} transaction rows.`,
          'success'
        );

        pushPacket('e-proxy-db', '#eab308', true, () => {
          updateNodeData('aggregator_proxy', { subLabel: 'Status: Standby 💤' });
        });
      },
      `BULK_WRITE_${batch.length}`
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    bufferRef.current = [];
    timeRemainingRef.current = 6;
    setBuffer([]);
    setDbDataCount(0);
    setTimeRemaining(6);
    setIsRunning(false);
    addLog('Message Aggregator simulation states reset.', 'system');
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
          nodesDraggable
          zoomOnScroll
          panOnDrag
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            Aggregation Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">In-Memory Buffer Cache (RAM)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block animate-pulse" />
            <span className="text-yellow-400">PostgreSQL Disk Tablespace (Writes)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Aggregator Pattern
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: MESSAGE COLLECTION & BATCH FLUSHING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Slamming slow transactional databases with high-frequency isolated write queries causes
          thread starvation and blocks database connections. The <strong>Aggregator Pattern</strong>{' '}
          resolves this by buffering individual related stream messages in a fast in-memory pool
          (RAM). It consolidates them and executes a single bulk SQL flush to the database once a
          size ceiling or time window timeout is reached.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Ingestion Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'BATCH_AGGREGATION', label: 'Batch Aggregation (Size)' },
                { id: 'TIMEOUT_FLUSH', label: 'Timeout Forced Flush' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'BATCH_AGGREGATION' ? 'Size-based Batch Aggregation' : 'Time-based Forced Flush'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Aggregation Diagnostics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
              <div className="flex justify-between">
                <span className="text-slate-500">In-Memory Buffer Count:</span>
                <span className="text-emerald-400 font-bold">{buffer.length} / 3 items</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1 mt-1">
                <span className="text-slate-500">Forced Timeout Flush:</span>
                <span
                  className={`font-semibold ${scenario === 'TIMEOUT_FLUSH' ? 'text-yellow-400 animate-pulse' : 'text-slate-500'}`}
                >
                  {scenario === 'TIMEOUT_FLUSH' ? `${timeRemaining}s remaining` : 'N/A'}
                </span>
              </div>
            </div>

            <button
              onClick={() => handleIngestTransaction(50)}
              disabled={isRunning || buffer.length >= 3}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Buy Ticket (Ingest $50)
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
