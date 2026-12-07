import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Sliders,
  Play,
  RotateCcw,
  AlertTriangle,
  ShieldCheck,
  Database,
  Server,
  RefreshCw,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Web Browser User', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'gateway',
    type: 'proxy',
    data: { label: 'API Gateway', subLabel: 'Querying flag server...', color: '#10b981', size: 90 },
    position: { x: 210, y: 190 },
  },
  {
    id: 'flag_server',
    type: 'db',
    data: { label: 'Flag Server', subLabel: 'LaunchDarkly config', color: '#6366f1' },
    position: { x: 205, y: 320 },
  },
  {
    id: 'legacy_ui',
    type: 'server',
    data: { label: 'Legacy UI (v1.0)', subLabel: 'Standard Web View', color: '#3b82f6' },
    position: { x: 440, y: 80 },
  },
  {
    id: 'modern_ui',
    type: 'server',
    data: { label: 'Beta UI (v1.1)', subLabel: 'Modern Tailwind View', color: '#f59e0b' },
    position: { x: 440, y: 300 },
  },
];

const initialEdges = [
  {
    id: 'e-c-gw',
    source: 'client',
    target: 'gateway',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-gw-fs',
    source: 'gateway',
    target: 'flag_server',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-gw-lg',
    source: 'gateway',
    target: 'legacy_ui',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-gw-md',
    source: 'gateway',
    target: 'modern_ui',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
];

export default function FeatureToggleLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [userSegment, setUserSegment] = useState('BETA_TESTER'); // 'STANDARD' | 'BETA_TESTER'
  const [isFlagActive, setIsFlagActive] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [evalResult, setEvalResult] = useState('');

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Feature Toggling Architecture active. Decouple your code deploy from releases.',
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
    updateNodeData('flag_server', {
      subLabel: `Modern_UI flag: ${isFlagActive ? 'ON' : 'OFF'}`,
    });
  }, [isFlagActive]);

  const handleRequest = () => {
    if (isRunning) return;
    setIsRunning(true);
    setEvalResult('');

    addLog(`Client user segment: ${userSegment} dispatched web application fetch.`, 'read');
    updateNodeData('client', { status: 'Fetching page...' });

    // Client -> Gateway
    pushPacket(
      'e-c-gw',
      '#22d3ee',
      false,
      () => {
        updateNodeData('gateway', { status: 'Evaluating flag...' });
        addLog(`[Gateway] Querying in-memory LaunchDarkly flag SDK config...`, 'system');

        // Gateway -> Flag Server (background check)
        pushPacket(
          'e-gw-fs',
          '#6366f1',
          false,
          () => {
            const isMatched = isFlagActive && userSegment === 'BETA_TESTER';
            setEvalResult(isMatched ? 'ENABLED' : 'DISABLED');

            // Return evaluation
            pushPacket(
              'e-gw-fs',
              '#6366f1',
              true,
              () => {
                updateNodeData('gateway', {
                  status: isMatched ? 'Route -> Modern UI' : 'Route -> Legacy UI',
                });
                addLog(
                  `[Feature Flag Evaluation] segment: ${userSegment} matched Modern_UI flag = ${isMatched ? 'True' : 'False'}.`,
                  'success'
                );

                const target = isMatched
                  ? { id: 'modern_ui', edge: 'e-gw-md', color: '#f59e0b' }
                  : { id: 'legacy_ui', edge: 'e-gw-lg', color: '#3b82f6' };

                // Gateway -> Target UI Server
                pushPacket(
                  target.edge,
                  target.color,
                  false,
                  () => {
                    updateNodeData(target.id, { status: 'Rendering view...' });

                    setTimeout(() => {
                      updateNodeData(target.id, { status: 'Idle' });
                      updateNodeData('client', {
                        status: isMatched ? 'Loaded Beta UI (v1.1)' : 'Loaded Legacy UI (v1.0)',
                      });
                      updateNodeData('gateway', { status: 'Idle' });
                      setIsRunning(false);
                    }, 600);
                  },
                  'SERVE_UI',
                  0.035
                );
              },
              isMatched ? 'FLAG_ON' : 'FLAG_OFF',
              0.035
            );
          },
          'SDK_QUERY',
          0.035
        );
      },
      'GET /index.html',
      0.03
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setUserSegment('BETA_TESTER');
    setIsFlagActive(true);
    setEvalResult('');
    setLogs([
      {
        id: 'reset',
        text: 'Feature toggle simulator reset.',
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

        {/* Floating evaluation monitor */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[280px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Sliders size={12} className="text-pink-500" /> Feature Flag Evaluation
          </div>

          <div className="bg-slate-950 p-2 rounded border border-slate-900 text-[10px] space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Query User Segment:</span>
              <span className="text-[var(--sb-accent-ink)] font-bold">{userSegment}</span>
            </div>

            <div className="flex justify-between border-t border-slate-900 pt-1 mt-1">
              <span className="text-slate-500">Modern_UI Flag Evaluation:</span>
              <span
                className={`font-semibold ${evalResult === 'ENABLED' ? 'text-emerald-400 animate-pulse' : evalResult === 'DISABLED' ? 'text-red-500' : 'text-slate-600'}`}
              >
                {evalResult || 'PENDING'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Sliders className="text-[var(--sb-accent-ink)]" size={24} /> Feature Toggling
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: RUNTIME DEPLOY COUPLING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          How do we launch major frontend experiments or new API structures to specific segments of
          active users without redeploying code or scheduling offline maintenance?
          <br />
          <br />
          <strong>Feature Toggling Architecture (Feature Flags)</strong> decouples code deployment
          from feature release lifecycle management.
          <br />
          <br />
          All code paths are pushed directly to production behind conditional blocks. The
          application SDK queries a centralized <strong>Flag Server</strong> (like
          LaunchDarkly/Unleash) to evaluate user contexts (e.g. segment, geo-location, user ID) in
          real-time. If the flag evaluates to `True`, the new Modern UI path is dynamically loaded.
          If `False`, they receive legacy layouts, keeping development agile and blast-radiuses
          tiny.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Query User Segment
            </h4>
            <ClientTabs
              tabs={[
                { id: 'STANDARD', label: 'Standard User' },
                { id: 'BETA_TESTER', label: 'Beta Tester Segment' },
              ]}
              activeTab={userSegment}
              onTabChange={(tab) => !isRunning && setUserSegment(tab)}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Flag Server Configuration
            </h4>
            <div className="flex items-center justify-between bg-slate-950 p-2.5 rounded border border-slate-800 font-mono text-xs">
              <span>Modern_UI Feature Flag:</span>
              <button
                onClick={() => setIsFlagActive(!isFlagActive)}
                disabled={isRunning}
                className={`px-3 py-1 text-[10px] font-mono font-bold rounded uppercase cursor-pointer ${
                  isFlagActive
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50'
                    : 'bg-red-500/20 text-red-500 border border-red-500/50'
                }`}
              >
                {isFlagActive ? 'ENABLED (ON)' : 'DISABLED (OFF)'}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleRequest}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Request Web App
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
