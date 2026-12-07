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
  Database,
  Server,
  Cpu,
  Activity,
  AlertTriangle,
} from 'lucide-react';

export default function BackpressureLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'BUFFER_OVERFLOW' | 'BACKPRESSURE_ON'
  const [scenario, setScenario] = useState('BUFFER_OVERFLOW');
  const [isRunning, setIsRunning] = useState(false);

  // Streaming Buffer Queue State
  const [queue, setQueueState] = useState([]); // In-flight packets queue
  const [isThrottled, setIsThrottledState] = useState(false);
  const [isCrashed, setIsCrashedState] = useState(false);

  const queueRef = useRef([]);
  const isThrottledRef = useRef(false);
  const isCrashedRef = useRef(false);

  const setQueue = (valOrFn) => {
    setQueueState((prev) => {
      const next = typeof valOrFn === 'function' ? valOrFn(prev) : valOrFn;
      queueRef.current = next;
      return next;
    });
  };

  const setIsThrottled = (val) => {
    isThrottledRef.current = val;
    setIsThrottledState(val);
  };

  const setIsCrashed = (val) => {
    isCrashedRef.current = val;
    setIsCrashedState(val);
  };

  const [dbCommits, setDbCommits] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Reactive stream backpressure engine online. Producer waiting to emit logs.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const producerIntervalRef = useRef(null);
  const consumerIntervalRef = useRef(null);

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
      clearInterval(producerIntervalRef.current);
      clearInterval(consumerIntervalRef.current);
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
    const layoutNodes = [
      {
        id: 'fast_producer',
        type: 'client',
        data: {
          label: 'Fast Producer',
          subLabel: isCrashed
            ? 'Status: Stopped'
            : isThrottled
              ? '⚠️ Status: PAUSED (Backpressure)'
              : 'Status: EMITTING (10 req/s)',
          color: isCrashed ? '#64748b' : isThrottled ? '#eab308' : '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      {
        id: 'buffer_broker',
        type: 'proxy',
        data: {
          label: 'Stream Buffer',
          subLabel: isCrashed ? 'OVERFLOW CRASHED ❌' : `Buffered: ${queue.length} / 12 items`,
          color: isCrashed ? '#f43f5e' : queue.length >= 8 ? '#eab308' : '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      {
        id: 'slow_consumer',
        type: 'server',
        data: {
          label: 'Slow Consumer',
          subLabel: isCrashed
            ? 'OFFLINE'
            : `Processing: 2 req/s • ${isThrottled ? 'BUFFER_HIGH' : 'OK'}`,
          color: isCrashed ? '#64748b' : isThrottled ? '#6366f1' : '#a855f7',
          isCrashed: isCrashed,
          isInteractive: true,
        },
        position: { x: 530, y: 190 },
      },
      {
        id: 'db_node',
        type: 'db',
        data: { label: 'PostgreSQL', subLabel: `Commits: ${dbCommits}`, color: '#eab308' },
        position: { x: 760, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-producer-broker',
        source: 'fast_producer',
        target: 'buffer_broker',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-broker-consumer',
        source: 'buffer_broker',
        target: 'slow_consumer',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-consumer-db',
        source: 'slow_consumer',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: isCrashed ? 0.15 : 1 },
        data: { color: '#eab308', packets: [] },
      },

      // Feedback backpressure throttle link
      {
        id: 'e-feedback-throttle',
        source: 'slow_consumer',
        target: 'fast_producer',
        type: 'packetEdge',
        style: {
          stroke: '#f43f5e',
          strokeDasharray: '3 3',
          opacity: scenario === 'BACKPRESSURE_ON' ? 1 : 0.05,
        },
        data: { color: '#f43f5e', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, queue, isThrottled, isCrashed, dbCommits, setNodes, setEdges]);

  const handleReset = useCallback(() => {
    packetsRef.current = [];
    clearInterval(producerIntervalRef.current);
    clearInterval(consumerIntervalRef.current);
    queueRef.current = [];
    setQueueState([]);
    setIsThrottled(false);
    setIsCrashed(false);
    setDbCommits(0);
    setIsRunning(false);
    addLog('Reactive Backpressure stream handler reset.', 'system');
  }, [addLog]);

  // Synchronize scenario configuration
  useEffect(() => {
    handleReset();
  }, [scenario, handleReset]);

  // Start fast streaming producer and slow consumer
  const handleStartStream = () => {
    if (isRunning || isCrashedRef.current) return;
    setIsRunning(true);
    addLog('[Stream Controller] Fast stream ingestion started.', 'system');

    // 1. Fast Producer Interval (Emits 1 item every 800ms)
    producerIntervalRef.current = setInterval(() => {
      if (isCrashedRef.current || isThrottledRef.current) {
        return;
      }

      if (queueRef.current.length >= 12) {
        setIsCrashed(true);
        addLog(
          '💥 [Stream Buffer] Buffer overflowed! Max limit exceeded (12/12). OutOfMemoryError thrown.',
          'error'
        );
        clearInterval(producerIntervalRef.current);
        clearInterval(consumerIntervalRef.current);
        return;
      }

      const nextId = 'packet_' + Date.now();
      pushPacket(
        'e-producer-broker',
        '#22d3ee',
        false,
        () => {
          const updatedQueue = [...queueRef.current, { id: nextId }];
          queueRef.current = updatedQueue;
          setQueueState(updatedQueue);

          // Check High Watermark in Backpressure Mode
          if (
            scenario === 'BACKPRESSURE_ON' &&
            updatedQueue.length >= 8 &&
            !isThrottledRef.current
          ) {
            setIsThrottled(true);
            addLog(
              '⚠️ [Backpressure] High Watermark (8/12) reached! Consumer sending PAUSE signal back to Producer...',
              'error'
            );

            // Send feedback reverse packet to producer
            pushPacket(
              'e-feedback-throttle',
              '#f43f5e',
              false,
              () => {
                addLog(
                  '[Fast Producer] Received PAUSE feedback throttle. Emitting suspended immediately.',
                  'error'
                );
              },
              'PAUSE_THROTTLE'
            );
          }

          addLog(
            `[Stream Buffer] Received packet. Current queue: ${queueRef.current.length} items.`,
            'system'
          );
        },
        'DATA'
      );
    }, 800);

    // 2. Slow Consumer Interval (Drains 1 item every 2200ms)
    consumerIntervalRef.current = setInterval(() => {
      if (isCrashedRef.current) return;
      if (queueRef.current.length === 0) return;

      const packet = queueRef.current[0];
      addLog(`[Slow Consumer] Pulling and processing next packet: ${packet.id}...`, 'system');

      pushPacket('e-broker-consumer', '#a855f7', false, () => {
        pushPacket(
          'e-consumer-db',
          '#eab308',
          false,
          () => {
            setDbCommits((c) => c + 1);
            addLog('[PostgreSQL DB] Log transaction committed safely.', 'success');

            if (queueRef.current.length > 0) {
              const remaining = queueRef.current.slice(1);
              queueRef.current = remaining;
              setQueueState(remaining);

              // Check Low Watermark in Backpressure Mode to RESUME
              if (scenario === 'BACKPRESSURE_ON' && remaining.length <= 2) {
                if (isThrottledRef.current) {
                  addLog(
                    '🟢 [Backpressure] Low Watermark (2/12) reached. Consumer sending RESUME signal back to Producer...',
                    'replicate'
                  );

                  pushPacket(
                    'e-feedback-throttle',
                    '#10b981',
                    false,
                    () => {
                      addLog(
                        '[Fast Producer] Received RESUME feedback. Resuming fast emissions.',
                        'success'
                      );
                      setIsThrottled(false);
                    },
                    'RESUME_EMISSION'
                  );
                }
              }
            }
          },
          'SQL_COMMIT'
        );
      });
    }, 2200);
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
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Backpressure
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: REACTIVE FEEDBACK FLOW CONTROL
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          In streaming systems, when a fast producer emits messages faster than a slow consumer can
          process them, the buffer queues build up. Without safeguards, memory overflows, throwing
          an <strong>OutOfMemoryError</strong>. <strong>Backpressure</strong> resolves this by
          sending a reverse <em>pause/feedback</em> signal to throttle the producer when the buffer
          reaches a high-watermark threshold.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Stream Method
            </h4>
            <ClientTabs
              tabs={[
                { id: 'BUFFER_OVERFLOW', label: 'Bypass (Crash)' },
                { id: 'BACKPRESSURE_ON', label: 'Backpressure ON' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
          </div>

          {scenario === 'BUFFER_OVERFLOW' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1.5">
                <AlertTriangle size={14} /> Volatile Buffer Overflow
              </h4>
              <p className="text-[11px] text-slate-400">
                Backpressure is OFF. Launch stream. Watch the unthrottled producer flood the buffer
                past its 12-item capacity, causing an immediate OOM crash!
              </p>
            </div>
          )}

          {scenario === 'BACKPRESSURE_ON' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide flex items-center gap-1.5">
                Reactive Flow Control
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal">
                Backpressure is ON. Launch stream. When the buffer reaches the High Watermark (8
                items), the consumer signals a PAUSE to the producer, resuming it only when the
                buffer drains below 2 items. Consistent safety maintained!
              </p>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Stream Simulation Controls
            </h4>
            <div className="flex gap-2">
              <button
                onClick={handleStartStream}
                disabled={isRunning || isCrashed}
                className="flex-grow sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Play size={12} /> Launch Streaming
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
