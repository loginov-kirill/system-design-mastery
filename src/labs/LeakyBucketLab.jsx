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
  ShieldCheck,
} from 'lucide-react';

export default function LeakyBucketLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'LEAKY_SMOOTHING' | 'LEAKY_OVERFLOW'
  const [scenario, setScenario] = useState('LEAKY_SMOOTHING');
  const [isRunning, setIsRunning] = useState(false);

  // Leaky Bucket states
  const [buffer, setBuffer] = useState([]); // queued items { id } (max capacity: 3)
  const [dbCommits, setDbCommits] = useState(0);
  const [limitCount, setLimitCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Leaky Bucket Rate Limiter active. Queue Buffer capacity: 3, Leak Rate: 1 req / 2sec.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const leakIntervalRef = useRef(null);
  const bufferRef = useRef([]);
  const burstTimersRef = useRef([]);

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
      burstTimersRef.current.forEach((t) => clearTimeout(t));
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
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Web Client App',
          subLabel: 'Bursting random writes',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Leaky Bucket proxy
      {
        id: 'rate_limiter',
        type: 'proxy',
        data: {
          label: 'Leaky Bucket Filter',
          subLabel: `Queue Buffer: ${buffer.length} / 3 • Leak: 1 req/2s`,
          color: buffer.length >= 3 ? '#f43f5e' : '#10b981',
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
          subLabel: `Committed: ${dbCommits} (Steady Flow)`,
          color: '#eab308',
        },
        position: { x: 550, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-limiter',
        source: 'client_app',
        target: 'rate_limiter',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-limiter-db',
        source: 'rate_limiter',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, buffer, dbCommits, setNodes, setEdges]);

  // Background Leak thread loop (drains queue 1 by 1 slowly every 4 seconds)
  useEffect(() => {
    clearInterval(leakIntervalRef.current);

    leakIntervalRef.current = setInterval(() => {
      if (bufferRef.current.length === 0) return;

      const nextId = bufferRef.current[0].id;
      bufferRef.current = bufferRef.current.slice(1);
      setBuffer(bufferRef.current);

      addLog(
        `💧 [Leaky Bucket] Constant Leak: Draining packet ${nextId} from queue bottom...`,
        'system'
      );
      updateNodeData('rate_limiter', { subLabel: 'Leaking/Forwarding...' });

      // Leak out to DB
      pushPacket(
        'e-limiter-db',
        '#eab308',
        false,
        () => {
          setDbCommits((c) => c + 1);
          addLog(`[PostgreSQL DB] Committed transaction: ${nextId}.`, 'success');

          pushPacket('e-limiter-db', '#eab308', true, () => {
            updateNodeData('rate_limiter', { subLabel: 'Status: Standby 💤' });
          });
        },
        'LEAK'
      );
    }, 4000); // leak speed

    return () => clearInterval(leakIntervalRef.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Execute request validation
  const handleTriggerRequest = (threadId = 'Thread #1', isBurst = false) => {
    if (isRunning && !isBurst && scenario === 'LEAKY_SMOOTHING') return;
    setIsRunning(true);

    addLog(`[Client] Ingress: Request ${threadId} arrived at gateway...`, 'read');
    updateNodeData('client_app', { subLabel: 'Sending request...' });

    // Client -> Limiter
    pushPacket('e-client-limiter', '#22d3ee', false, () => {
      if (bufferRef.current.length < 3) {
        // Buffer has space: Queue it!
        const nextId = 'req_' + ((Date.now() + packetIdCounter.current) % 1000);
        const pos = bufferRef.current.length + 1;
        bufferRef.current = [...bufferRef.current, { id: nextId }];
        setBuffer(bufferRef.current);

        addLog(
          `🔓 [Leaky Bucket] ACCEPTED! Added ${threadId} to queue buffer position #${pos}.`,
          'success'
        );

        pushPacket(
          'e-client-limiter',
          '#10b981',
          true,
          () => {
            addLog(
              `✅ Client received fast 202 Accepted. (Buffered in queue, awaiting steady leak).`,
              'success'
            );
            updateNodeData('client_app', { subLabel: 'Query Dispatcher' });
            setIsRunning(false);
          },
          '202_ACCEPTED'
        );
      } else {
        // BUFFER OVERFLOW! Reject 429
        setLimitCount((prev) => prev + 1);
        addLog(
          `❌ [Leaky Bucket] OVERFLOW DROP! Buffer is 100% full (3/3). Request from ${threadId} rejected.`,
          'error'
        );

        pushPacket(
          'e-client-limiter',
          '#f43f5e',
          true,
          () => {
            addLog(`❌ Client received HTTP 429 Too Many Requests (Buffer Overflow).`, 'error');
            updateNodeData('client_app', { subLabel: 'Rate Limited ❌' });
            setIsRunning(false);
          },
          '429 TOO_MANY'
        );
      }
    });
  };

  // Simulate traffic burst (3x in Traffic Smoothing, 4x in Buffer Overflow)
  const handleTriggerBurst = () => {
    if (isRunning) return;
    const count = scenario === 'LEAKY_SMOOTHING' ? 3 : 4;

    addLog(
      `🚨 [Load Generator] Directing burst: firing ${count} concurrent user requests...`,
      'write'
    );

    burstTimersRef.current.forEach((t) => clearTimeout(t));
    burstTimersRef.current = [];

    handleTriggerRequest('Thread #1', true);
    for (let i = 2; i <= count; i++) {
      burstTimersRef.current.push(
        setTimeout(() => handleTriggerRequest(`Thread #${i}`, true), (i - 1) * 100)
      );
    }
  };

  const handleReset = () => {
    burstTimersRef.current.forEach((t) => clearTimeout(t));
    burstTimersRef.current = [];
    packetsRef.current = [];
    bufferRef.current = [];
    setBuffer([]);
    setDbCommits(0);
    setLimitCount(0);
    setIsRunning(false);
    addLog('Leaky Bucket Rate Limiter reset.', 'system');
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

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            Leaky Bucket Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block" />
            <span className="text-slate-300">Buffer queue has space (Fast 202 Accepted)</span>
          </div>
          <div className="flex items-center gap-2 animate-pulse">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block" />
            <span className="text-rose-500 font-bold">Buffer Overflow (Returns HTTP 429)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Leaky Bucket
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: ALGORITHMIC TRAFFIC SHAPING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          While Token Bucket handles brief traffic bursts, some systems need completely smooth,
          flattened traffic flow to avoid sudden disk write spikes. The{' '}
          <strong>Leaky Bucket Algorithm (Traffic Shaping)</strong> solves this. Requests enter a
          FIFO queue buffer at random rates. If the buffer overflows, requests are rejected with
          `429`. In the background, the gateway slowly "leaks" queries downstream at a constant,
          steady rate.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Rate Limiting Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'LEAKY_SMOOTHING', label: 'Traffic Smoothing' },
                { id: 'LEAKY_OVERFLOW', label: 'Buffer Overflow' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'LEAKY_SMOOTHING' ? 'Traffic Smoothing' : 'Buffer Overflow Rejections'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'LEAKY_SMOOTHING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Traffic Shaping & Smoothing
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed mb-1">
                Click Burst below to send 3 rapid writes. Observe how the gateway buffers all 3, but
                slowly "leaks" them to PostgreSQL one-by-one every 4 seconds, smoothing the database
                write spike completely!
              </p>

              <button
                onClick={handleTriggerBurst}
                disabled={isRunning}
                className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                Trigger Burst (3x Writes)
              </button>
            </div>
          )}

          {scenario === 'LEAKY_OVERFLOW' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1.5">
                Buffer Overflow
              </h4>
              <p className="text-[11px] text-slate-400">
                The bucket has a maximum buffer capacity of 3. Click Burst below to fire 4
                concurrent writes: the first 3 fill the buffer queue, while the 4th overflows and is
                rejected immediately at the gateway!
              </p>

              <button
                onClick={handleTriggerBurst}
                disabled={isRunning}
                className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                Trigger Excess Burst (4x Writes)
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Traffic Statistics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">PostgreSQL Commits:</span>
                <span className="text-emerald-400 font-bold">{dbCommits} SQL Statements</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                <span className="text-rose-500 font-bold">Overflow Drops (429):</span>
                <span className="text-rose-400 font-semibold">{limitCount} blocked</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Limiter State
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
