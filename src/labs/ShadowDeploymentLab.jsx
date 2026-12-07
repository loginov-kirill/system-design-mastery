import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Eye,
  Play,
  RotateCcw,
  AlertTriangle,
  ShieldCheck,
  Database,
  Server,
  Zap,
  RefreshCw,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Web Client', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'proxy',
    type: 'proxy',
    data: {
      label: 'Envoy Mirror Proxy',
      subLabel: 'Shadow Launching Active',
      color: '#10b981',
      size: 100,
    },
    position: { x: 220, y: 190 },
  },
  {
    id: 'stable',
    type: 'server',
    data: { label: 'Production (v1.0)', subLabel: 'Primary Cluster', color: '#3b82f6' },
    position: { x: 440, y: 80 },
  },
  {
    id: 'shadow',
    type: 'server',
    data: { label: 'Shadow App (v1.1)', subLabel: 'Dark Staging Cluster', color: '#64748b' },
    position: { x: 440, y: 300 },
  },
];

const initialEdges = [
  {
    id: 'e-c-pr',
    source: 'client',
    target: 'proxy',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-pr-st',
    source: 'proxy',
    target: 'stable',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-pr-sh',
    source: 'proxy',
    target: 'shadow',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
];

export default function ShadowDeploymentLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [isShadowActive, setIsShadowActive] = useState(true);
  const [isRunning, setIsRunning] = useState(false);

  // Staging comparison metrics
  const [metrics, setSimMetrics] = useState({ prodLoad: 0, shadowLoad: 0, accuracy: 100 });

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Shadow Deployments (Dark Launching) Lab online. Live production traffic mirrored to staging.',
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
    updateNodeData('proxy', {
      subLabel: isShadowActive ? 'Dark Launching ACTIVE' : 'Dark Launching OFF',
      color: isShadowActive ? '#10b981' : '#f43f5e',
    });
    updateNodeData('shadow', {
      color: isShadowActive ? '#a855f7' : '#64748b',
      subLabel: isShadowActive ? 'Shadow App (v1.1) • Mirrored' : 'Staging App • Offline',
    });
    addLog(`Proxy traffic mirroring toggled: ${isShadowActive ? 'ACTIVE' : 'OFF'}.`, 'system');
  }, [isShadowActive]);

  const handleDispatchTraffic = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`Client issued active production HTTP request payload.`, 'info');
    updateNodeData('client', { status: 'Sending payload...' });

    // Client -> Proxy
    pushPacket(
      'e-c-pr',
      '#22d3ee',
      false,
      () => {
        updateNodeData('proxy', { status: 'Mirroring payload...' });

        // Primary branch (Stable v1.0)
        addLog(`[Envoy Proxy] Forwarding primary request to production v1.0 cluster.`, 'info');
        updateNodeData('stable', { status: 'Processing...' });
        pushPacket(
          'e-pr-st',
          '#3b82f6',
          false,
          () => {
            updateNodeData('stable', { status: 'HTTP 200 OK' });
            setSimMetrics((prev) => ({ ...prev, prodLoad: prev.prodLoad + 1 }));

            // Respond back to client
            pushPacket(
              'e-pr-st',
              '#3b82f6',
              true,
              () => {
                pushPacket(
                  'e-c-pr',
                  '#22d3ee',
                  true,
                  () => {
                    updateNodeData('client', { status: 'Response received!' });
                    updateNodeData('stable', { status: 'Idle' });
                    updateNodeData('proxy', { status: 'Idle' });
                    setIsRunning(false);
                  },
                  'RESPONSE_v1.0_200',
                  0.025
                );
              },
              '200_OK_PROD',
              0.025
            );
          },
          'GET_REQ_LIVE',
          0.025
        );

        // Shadow branch (Mirror v1.1) - Fire-and-forget background packet if active!
        if (isShadowActive) {
          addLog(
            `[Envoy Proxy] Mirroring duplicate request to shadow v1.1. Discarding staging response.`,
            'warn'
          );
          updateNodeData('shadow', { status: 'Testing mirrored load...' });
          pushPacket(
            'e-pr-sh',
            '#a855f7',
            false,
            () => {
              setSimMetrics((prev) => ({ ...prev, shadowLoad: prev.shadowLoad + 1 }));
              updateNodeData('shadow', { status: 'Discarding response' });
              addLog(
                `[Shadow v1.1] Processed request. Compare result: Matches Production (100% accuracy).`,
                'success'
              );
              setTimeout(() => {
                updateNodeData('shadow', { status: 'Idle' });
              }, 600);
            },
            'MIRRORED_COPY',
            0.025
          );
        }
      },
      'GET /api/pay',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setIsShadowActive(true);
    setSimMetrics({ prodLoad: 0, shadowLoad: 0, accuracy: 100 });
    setLogs([
      {
        id: 'reset',
        text: 'Shadow deployment simulator reset.',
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

        {/* Floating comparison dashboard */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[280px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Eye size={12} className="text-purple-500" /> Staging Accuracy & load
          </div>

          <div className="bg-slate-950 p-2 rounded border border-slate-900 text-[10px] space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Live Load Count:</span>
              <span className="text-blue-400 font-bold">{metrics.prodLoad} queries</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Mirrored Load Count:</span>
              <span className="text-purple-400 font-bold">{metrics.shadowLoad} queries</span>
            </div>

            <div className="flex justify-between border-t border-slate-900 pt-1 mt-1">
              <span className="text-slate-500">Response Divergence:</span>
              <span className="text-emerald-400 font-bold">0.00% (No drift)</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Eye className="text-[var(--sb-accent-ink)] animate-pulse" size={24} /> Shadow Deployments
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: DARK TRAFFIC LAUNCHING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          How do we test a critical new release (e.g. database schema upgrade or complex
          microservice algorithm) under 100% of live production scale without risking user
          experience?
          <br />
          <br />
          <strong>Shadow Deployment (Dark Launching)</strong> is the ultimate zero blast-radius
          rollout pattern. The load balancer / API gateway mirrors a copy of every incoming live
          HTTP payload and routes it concurrently to the <strong>Shadow App (v1.1)</strong> in the
          background.
          <br />
          <br />
          The response from the shadow node is logged and discarded. Only the stable production
          response is returned to the user, allowing developers to monitor performance, accuracy,
          and memory leak statistics safely.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Dark Launching Switch
            </h4>
            <div className="flex items-center justify-between bg-slate-950 p-2.5 rounded border border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-slate-300">Proxy Request Mirroring</span>
              </div>
              <button
                onClick={() => setIsShadowActive(!isShadowActive)}
                disabled={isRunning}
                className={`px-3 py-1 text-[10px] font-mono font-bold rounded uppercase cursor-pointer ${
                  isShadowActive
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50'
                    : 'bg-red-500/20 text-red-500 border border-red-500/50'
                }`}
              >
                {isShadowActive ? 'Active' : 'Bypassed'}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleDispatchTraffic}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Dispatch Live Request
            </button>
            <button
              onClick={handleReset}
              className="border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2.5 px-4 rounded text-xs transition-all cursor-pointer"
            >
              Reset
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
