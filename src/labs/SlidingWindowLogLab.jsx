import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Clock,
  Sliders,
  Database,
  Server,
  Cpu,
  Play,
  RotateCcw,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Web Client App', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'limiter',
    type: 'proxy',
    data: {
      label: 'Sliding Window Log Filter',
      subLabel: 'Window: 10s • Max: 4 reqs',
      color: '#10b981',
      size: 100,
    },
    position: { x: 260, y: 190 },
  },
  {
    id: 'server',
    type: 'server',
    data: { label: 'Target Server', subLabel: 'Port 443', color: '#a855f7' },
    position: { x: 500, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-c-l',
    source: 'client',
    target: 'limiter',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-l-s',
    source: 'limiter',
    target: 'server',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
];

export default function SlidingWindowLogLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [requestLog, setRequestLog] = useState([]); // Array of timestamps (ms)
  const [isRunning, setIsRunning] = useState(false);
  const [windowSizeSec, setWindowSizeSizeSec] = useState(10);
  const [maxLimit, setMaxLimit] = useState(4);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Sliding Window Log Rate Limiter initialized. Limit: 4 requests per 10 seconds.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const requestRef = useRef();
  const packetIdCounter = useRef(0);
  const logIdCounter = useRef(0);
  const [currentNow, setCurrentNow] = useState(() => Date.now());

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

  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.025;

      if (p.progress >= 1) {
        stateChanged = true;
        if (p.onComplete) p.onComplete();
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

  // Periodic pruning of expired request log timestamps to update UI dynamically
  const requestLogRef = useRef(requestLog);
  useEffect(() => {
    requestLogRef.current = requestLog;
  }, [requestLog]);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setCurrentNow(now);
      const cutoff = now - windowSizeSec * 1000;
      const current = requestLogRef.current;
      const filtered = current.filter((t) => t > cutoff);
      if (filtered.length !== current.length) {
        requestLogRef.current = filtered;
        setRequestLog(filtered);
        addLog(
          `Pruned ${current.length - filtered.length} expired request logs outside sliding window.`,
          'system'
        );
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [windowSizeSec, addLog]);

  // Update proxy node status based on log occupancy
  useEffect(() => {
    const usage = requestLog.length;
    const isFull = usage >= maxLimit;
    updateNodeData('limiter', {
      subLabel: `Logs: ${usage} / ${maxLimit} (${windowSizeSec}s window)`,
      color: isFull ? '#f43f5e' : '#10b981',
    });
  }, [requestLog, maxLimit, windowSizeSec]);

  const handleSendRequest = () => {
    if (isRunning) return;
    setIsRunning(true);

    const now = Date.now();
    const cutoff = now - windowSizeSec * 1000;

    // Prune stale entries before check
    const currentActiveLogs = requestLog.filter((t) => t > cutoff);
    const count = currentActiveLogs.length;

    addLog(`Client dispatched HTTP GET request. Active logs in window: ${count}`, 'info');
    updateNodeData('client', { status: 'Sending request...' });

    // Client -> Limiter
    pushPacket(
      'e-c-l',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Awaiting response...' });
        updateNodeData('limiter', { status: 'Pruning & evaluating...' });

        setTimeout(() => {
          if (count < maxLimit) {
            // ACCEPTED
            const updatedLogs = [...currentActiveLogs, now];
            setRequestLog(updatedLogs);

            addLog(
              `Request ALLOWED. Appended log at ${new Date(now).toLocaleTimeString()}. Total log count: ${updatedLogs.length}/${maxLimit}`,
              'success'
            );
            updateNodeData('limiter', { status: 'HTTP 200 OK' });

            // Limiter -> Server
            pushPacket(
              'e-l-s',
              '#10b981',
              false,
              () => {
                updateNodeData('server', { status: 'Request Accepted!' });
                setTimeout(() => {
                  updateNodeData('server', { status: 'Idle' });
                  updateNodeData('client', { status: 'Idle' });
                  updateNodeData('limiter', { status: 'Idle' });
                  setIsRunning(false);
                }, 600);
              },
              'GET REQ',
              0.03
            );
          } else {
            // REJECTED (429)
            setRequestLog(currentActiveLogs); // update even if not added
            addLog(
              `ALERT: Rate limit reached! ${count}/${maxLimit} requests exist in the last ${windowSizeSec}s window. Request REJECTED.`,
              'error'
            );
            updateNodeData('limiter', { status: '429 TOO MANY REQS' });

            // Bounce packet back to Client as red error
            pushPacket(
              'e-c-l',
              '#f43f5e',
              true,
              () => {
                updateNodeData('client', { status: 'HTTP 429 Error' });
                setTimeout(() => {
                  updateNodeData('client', { status: 'Idle' });
                  updateNodeData('limiter', { status: 'Idle' });
                  setIsRunning(false);
                }, 800);
              },
              '429 LIMIT',
              0.03
            );
          }
        }, 600);
      },
      'GET REQ',
      0.03
    );
  };

  const triggerRapidBurst = () => {
    if (isRunning) return;

    addLog(`Triggering rapid sequence burst of 5 requests...`, 'system');
    let delay = 0;
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        handleSendRequest();
      }, delay);
      delay += 400; // Fire them 400ms apart
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setRequestLog([]);
    setNodes(initialNodes);
    setEdges(initialEdges);
    setLogs([
      {
        id: 'reset',
        text: 'Sliding Window Log simulator reset.',
        type: 'system',
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
    setIsRunning(false);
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
          fitViewOptions={{ padding: 0.2 }}
          className="sb-canvas"
          nodesDraggable={true}
          zoomOnScroll={true}
          panOnDrag={true}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>

        {/* Floating dashboard */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-4 text-xs space-y-2 z-10 font-mono w-[280px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5 mb-1">
            <Clock size={12} className="animate-spin" /> Sliding Log Tracker
          </div>

          <div className="space-y-1">
            <span className="text-slate-500 block mb-1">Active Window Timestamp Log:</span>
            {requestLog.length === 0 ? (
              <span className="text-slate-600 italic block text-[11px]">
                - No active logs in memory -
              </span>
            ) : (
              <div className="space-y-1.5 max-h-[120px] overflow-y-auto custom-scrollbar [&>*]:shrink-0">
                {requestLog.map((t, idx) => {
                  const remainingSec = Math.max(
                    0,
                    Math.ceil((t + windowSizeSec * 1000 - currentNow) / 1000)
                  );
                  return (
                    <div
                      key={idx}
                      className="flex justify-between bg-slate-900/80 p-1.5 rounded border border-slate-800 text-[10px]"
                    >
                      <span className="text-slate-300">
                        [{idx + 1}] {new Date(t).toLocaleTimeString()}
                      </span>
                      <span className="text-[var(--sb-accent-ink)] font-bold">
                        expires in {remainingSec}s
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Clock className="text-[var(--sb-accent-ink)]" size={24} /> Sliding Window Log
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: HIGH-PRECISION RATE LIMITING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          While <strong>Fixed Window</strong> suffers from sudden boundary burst exploits (allowing
          double the limit across the boundary), the <strong>Sliding Window Log Algorithm</strong>{' '}
          resolves this with sub-second precision. By maintaining a transaction log of request
          timestamps, it prunes old timestamps outside the window upon every incoming request,
          guaranteeing strict rate control at the cost of higher storage overhead.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Window Configuration
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Window Size
                </label>
                <select
                  value={windowSizeSec}
                  onChange={(e) => setWindowSizeSizeSec(Number(e.target.value))}
                  disabled={isRunning}
                  className="w-full sb-canvas border border-slate-800 rounded px-2.5 py-1 text-xs text-[var(--sb-ink)] focus:outline-none focus:border-[var(--sb-accent)] cursor-pointer"
                >
                  <option value={5}>5 Seconds</option>
                  <option value={10}>10 Seconds</option>
                  <option value={15}>15 Seconds</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Max Requests
                </label>
                <select
                  value={maxLimit}
                  onChange={(e) => setMaxLimit(Number(e.target.value))}
                  disabled={isRunning}
                  className="w-full sb-canvas border border-slate-800 rounded px-2.5 py-1 text-xs text-[var(--sb-ink)] focus:outline-none focus:border-[var(--sb-accent)] cursor-pointer"
                >
                  <option value={2}>2 Reqs</option>
                  <option value={4}>4 Reqs</option>
                  <option value={6}>6 Reqs</option>
                </select>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Simulation Controls
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleSendRequest}
                disabled={isRunning}
                className="sb-btn-primary py-2 px-1 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Play size={12} /> Send Request
              </button>
              <button
                onClick={triggerRapidBurst}
                disabled={isRunning}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-1 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Trigger Burst (5x)
              </button>
            </div>
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-1.5 rounded text-xs transition-all cursor-pointer"
            >
              Reset Sim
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
