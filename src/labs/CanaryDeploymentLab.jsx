import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Sliders, Play, RotateCcw, AlertTriangle, ShieldCheck, Heart, Server } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Web Clients', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'router',
    type: 'proxy',
    data: {
      label: 'Envoy Traffic Splitter',
      subLabel: 'Stable 90% • Canary 10%',
      color: '#10b981',
      size: 95,
    },
    position: { x: 210, y: 190 },
  },
  {
    id: 'stable_a',
    type: 'server',
    data: { label: 'Stable App A', subLabel: 'v1.0 • Live', color: '#3b82f6' },
    position: { x: 400, y: 70 },
  },
  {
    id: 'stable_b',
    type: 'server',
    data: { label: 'Stable App B', subLabel: 'v1.0 • Live', color: '#3b82f6' },
    position: { x: 400, y: 190 },
  },
  {
    id: 'canary',
    type: 'server',
    data: { label: 'Canary App', subLabel: 'v1.1 • Testing', color: '#f59e0b' },
    position: { x: 400, y: 310 },
  },
];

const initialEdges = [
  {
    id: 'e-c-r',
    source: 'client',
    target: 'router',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-r-sa',
    source: 'router',
    target: 'stable_a',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-r-sb',
    source: 'router',
    target: 'stable_b',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-r-cn',
    source: 'router',
    target: 'canary',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
];

export default function CanaryDeploymentLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [canaryWeight, setCanaryWeight] = useState(20); // range: 10 - 50
  const [injectBug, setInjectBug] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [trafficCount, setTrafficCount] = useState({ stable: 0, canary: 0, errors: 0 });

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Canary Deployment Traffic Splitting Lab loaded. Route a small fraction of users to the new v1.1 Canary release.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const requestRef = useRef();
  const packetIdCounter = useRef(0);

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

  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.022;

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
    (edgeId, color, reverse = false, onComplete = null, label = '', speed = 0.022) => {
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

  useEffect(() => {
    updateNodeData('router', {
      subLabel: `Stable ${100 - canaryWeight}% • Canary ${canaryWeight}%`,
    });
  }, [canaryWeight]);

  useEffect(() => {
    updateNodeData('canary', {
      isCrashed: injectBug,
      subLabel: injectBug ? 'v1.1 • EXCEPTION ERRORS' : 'v1.1 • Testing',
      color: injectBug ? '#ef4444' : '#f59e0b',
    });
  }, [injectBug]);

  const handleDispatchTraffic = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`Load balancer routing user traffic pool. Applying weight rules...`, 'read');
    updateNodeData('client', { status: 'Routing burst...' });

    // Client -> Router
    pushPacket(
      'e-c-r',
      '#22d3ee',
      false,
      () => {
        // Determine target path based on split percentage rules
        const roll = Math.random() * 100;
        const isCanaryRoute = roll < canaryWeight;

        if (isCanaryRoute) {
          addLog(
            `[Envoy Splitter] Canary selected (roll: ${roll.toFixed(0)} < ${canaryWeight}%). Routing request to Canary node.`,
            'warn'
          );
          updateNodeData('router', { status: 'Target: Canary' });

          // Router -> Canary Node
          pushPacket(
            'e-r-cn',
            '#f59e0b',
            false,
            () => {
              if (injectBug) {
                setTrafficCount((prev) => ({ ...prev, errors: prev.errors + 1 }));
                addLog(
                  `[Telemetry Alert] CRITICAL: 500 server error matched on Canary release! Active bugs discovered!`,
                  'error'
                );
                updateNodeData('canary', { status: 'HTTP 500 CRITICAL ERROR' });

                // Rollback automatically!
                setTimeout(() => {
                  addLog(
                    `[Auto-Rollback] Emergency trigger initiated. Resetting Canary split weight to 0% to prevent further outages.`,
                    'error'
                  );
                  setCanaryWeight(0);
                  setInjectBug(false);
                  updateNodeData('client', { status: 'Auto-rolled back to Stable' });
                  setIsRunning(false);
                }, 1000);
              } else {
                setTrafficCount((prev) => ({ ...prev, canary: prev.canary + 1 }));
                addLog(`[Telemetry Health] Canary request succeeded. 0 errors logged.`, 'success');
                updateNodeData('canary', { status: 'HTTP 200 OK' });

                setTimeout(() => {
                  updateNodeData('canary', { status: 'Idle' });
                  updateNodeData('client', { status: 'Idle' });
                  updateNodeData('router', { status: 'Idle' });
                  setIsRunning(false);
                }, 600);
              }
            },
            'CANARY_REQ',
            0.035
          );
        } else {
          // Stable route
          const rollStable = Math.random() < 0.5;
          const chosen = rollStable
            ? { id: 'stable_a', edge: 'e-r-sa' }
            : { id: 'stable_b', edge: 'e-r-sb' };

          addLog(`[Envoy Splitter] Routing request to Stable node: ${chosen.id}.`, 'info');
          updateNodeData('router', { status: `Target: ${chosen.id}` });

          // Router -> Stable
          pushPacket(
            chosen.edge,
            '#3b82f6',
            false,
            () => {
              setTrafficCount((prev) => ({ ...prev, stable: prev.stable + 1 }));
              updateNodeData(chosen.id, { status: 'HTTP 200 OK' });

              setTimeout(() => {
                updateNodeData(chosen.id, { status: 'Idle' });
                updateNodeData('client', { status: 'Idle' });
                updateNodeData('router', { status: 'Idle' });
                setIsRunning(false);
              }, 600);
            },
            'STABLE_REQ',
            0.035
          );
        }
      },
      'GET /',
      0.03
    );
  };

  const triggerCanaryBurst = () => {
    if (isRunning) return;

    addLog(`Executing rapid traffic sequence burst to test proportional distribution...`, 'system');
    let delay = 0;
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        handleDispatchTraffic();
      }, delay);
      delay += 350;
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setCanaryWeight(20);
    setInjectBug(false);
    setTrafficCount({ stable: 0, canary: 0, errors: 0 });
    setLogs([
      {
        id: 'reset',
        text: 'Canary deployment simulator reset.',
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
          fitViewOptions={{ padding: 0.15 }}
          className="sb-canvas"
          nodesDraggable={true}
          zoomOnScroll={true}
          panOnDrag={true}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>

        {/* Floating telemetry metrics */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2 z-10 font-mono w-[280px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Heart size={12} className="text-rose-500" /> Live Telemetry Analytics
          </div>

          <div className="bg-slate-950 p-2 rounded border border-slate-900 text-[10px] space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Stable Requests:</span>
              <span className="text-blue-400 font-bold">{trafficCount.stable} OK</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Canary Requests:</span>
              <span className="text-yellow-500 font-bold">{trafficCount.canary} OK</span>
            </div>

            <div className="flex justify-between border-t border-slate-900 pt-1 mt-1">
              <span className="text-rose-500 font-bold">Canary 5xx Errors:</span>
              <span className="text-rose-400 font-semibold">{trafficCount.errors} failed</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Sliders className="text-[var(--sb-accent-ink)]" size={24} /> Canary Traffic Splitting
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: SLOW CANARY ROLLOUT
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          While Blue-Green deployments are safe, they require duplicating infrastructure, which is
          expensive, and traffic cutovers can still overwhelm databases.
          <br />
          <br />
          <strong>Canary Deployment</strong> is an incremental traffic-splitting pattern. Developers
          route a tiny, controlled fraction of live user traffic (e.g., 10%) to the new release{' '}
          <strong>Canary Node (v1.1)</strong>, while keeping 90% on the{' '}
          <strong>Stable Nodes (v1.0)</strong>.
          <br />
          <br />
          If real-time telemetry metrics detect a spike in server errors or core exceptions on the
          Canary, the system triggers an automatic emergency rollback, dropping canary traffic back
          to 0% instantly to protect the wider client base.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Split Weight
            </h4>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-slate-400">Canary Target Weight:</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">{canaryWeight}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="50"
                step="10"
                value={canaryWeight}
                onChange={(e) => setCanaryWeight(parseInt(e.target.value))}
                disabled={isRunning}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>Safe Stable (0%)</span>
                <span>Max Initial (50%)</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Telemetry Gates
            </h4>
            <div className="flex items-center justify-between bg-slate-950 p-2.5 rounded border border-slate-800">
              <span className="text-xs font-mono text-slate-300">
                Inject Canary NullPointer Exception
              </span>
              <button
                onClick={() => setInjectBug(!injectBug)}
                disabled={isRunning}
                className={`px-3 py-1 text-[10px] font-mono font-bold rounded uppercase cursor-pointer ${
                  injectBug
                    ? 'bg-red-500/20 text-red-500 border border-red-500/50 animate-pulse'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {injectBug ? 'Injected' : 'Healthy'}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleDispatchTraffic}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Send Request
            </button>
            <button
              onClick={triggerCanaryBurst}
              disabled={isRunning}
              className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-4 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              Burst
            </button>
          </div>
        </div>

        {/* Live Event Logging */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />
        </div>
      </div>
    </div>
  );
}
