import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Activity,
  Play,
  RotateCcw,
  Send,
  Sliders,
  Database,
  Server,
  Cpu,
  Heart,
  Check,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'collector',
    type: 'proxy',
    data: { label: 'Telemetry Engine', subLabel: 'Prometheus Server', color: '#10b981', size: 100 },
    position: { x: 260, y: 190 },
  },
  {
    id: 'target_a',
    type: 'server',
    data: { label: 'App Instance A', subLabel: 'Port 8080', color: '#3b82f6' },
    position: { x: 50, y: 100 },
  },
  {
    id: 'target_b',
    type: 'server',
    data: { label: 'App Instance B', subLabel: 'Port 8081', color: '#f59e0b' },
    position: { x: 50, y: 280 },
  },
  {
    id: 'dashboard',
    type: 'db',
    data: { label: 'Grafana', subLabel: 'Metrics Storage', color: '#6366f1' },
    position: { x: 500, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-ca-col',
    source: 'target_a',
    target: 'collector',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-cb-col',
    source: 'target_b',
    target: 'collector',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-col-db',
    source: 'collector',
    target: 'dashboard',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

export default function MetricsCollectionLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [scenario, setScenario] = useState('PULL_MECHANICS'); // 'PULL_MECHANICS' | 'PUSH_MECHANICS'
  const [isRunning, setIsRunning] = useState(false);
  const [pullCount, setPullCount] = useState(0);
  const [pushCount, setPushCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Metrics collection lab active. Compare Prometheus (Pull) vs Influx/StatsD (Push) architecture.',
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
    updateNodeData('collector', {
      label: scenario === 'PULL_MECHANICS' ? 'Telemetry (Pull)' : 'Metrics Receiver',
      subLabel: scenario === 'PULL_MECHANICS' ? 'Scrapes /metrics' : 'StatsD UDP Port',
      color: scenario === 'PULL_MECHANICS' ? '#10b981' : '#6366f1',
    });
  }, [scenario]);

  const handleSimulate = () => {
    if (isRunning) return;
    setIsRunning(true);

    if (scenario === 'PULL_MECHANICS') {
      addLog(`Collector initiating poll scraping requests to App Targets...`, 'info');
      updateNodeData('collector', { status: 'Polling targets...' });

      // Pull: Send outbound HTTP polling request from Collector -> targets (reverse packets)
      pushPacket(
        'e-ca-col',
        '#10b981',
        true,
        () => {
          addLog(`App Instance A scraped: CPU=12%, MEM=512MB`, 'success');
          updateNodeData('target_a', { status: 'HTTP 200 /metrics' });

          pushPacket(
            'e-ca-col',
            '#3b82f6',
            false,
            () => {
              updateNodeData('target_a', { status: 'Idle' });
              setPullCount((prev) => prev + 1);
              checkPullFinished();
            },
            'HTTP_RESPONSE',
            0.035
          );
        },
        'HTTP_GET',
        0.035
      );

      pushPacket(
        'e-cb-col',
        '#10b981',
        true,
        () => {
          addLog(`App Instance B scraped: CPU=44%, MEM=1.2GB`, 'success');
          updateNodeData('target_b', { status: 'HTTP 200 /metrics' });

          pushPacket(
            'e-cb-col',
            '#f59e0b',
            false,
            () => {
              updateNodeData('target_b', { status: 'Idle' });
              setPullCount((prev) => prev + 1);
              checkPullFinished();
            },
            'HTTP_RESPONSE',
            0.035
          );
        },
        'HTTP_GET',
        0.035
      );

      let pullFinished = 0;
      const checkPullFinished = () => {
        pullFinished++;
        if (pullFinished === 2) {
          updateNodeData('collector', { status: 'Indexing & writing...' });
          pushPacket(
            'e-col-db',
            '#6366f1',
            false,
            () => {
              updateNodeData('collector', { status: 'Idle' });
              updateNodeData('dashboard', { status: 'Dashboard Rendered!' });
              addLog(
                `Scraped metrics loaded into Grafana time-series index successfully.`,
                'success'
              );
              setTimeout(() => {
                updateNodeData('dashboard', { status: 'Idle' });
                setIsRunning(false);
              }, 600);
            },
            'WRITE INDEX',
            0.03
          );
        }
      };
    } else {
      // PUSH MECHANICS
      addLog(`App instances push telemetry packets asynchronously (UDP protocol)...`, 'info');
      updateNodeData('target_a', { status: 'Pushing UDP packet...' });
      updateNodeData('target_b', { status: 'Pushing UDP packet...' });

      let pushCompleted = 0;
      const processPush = (targetId) => {
        pushCompleted++;
        updateNodeData(targetId, { status: 'Idle' });
        addLog(
          `Receiver parsed push packet from ${targetId === 'target_a' ? 'Instance A' : 'Instance B'}: counter++`,
          'success'
        );
        setPushCount((prev) => prev + 1);

        if (pushCompleted === 2) {
          updateNodeData('collector', { status: 'Forwarding buffer' });
          pushPacket(
            'e-col-db',
            '#6366f1',
            false,
            () => {
              updateNodeData('collector', { status: 'Idle' });
              updateNodeData('dashboard', { status: 'Grafana updated' });
              addLog(`Pushed telemetry logs parsed and displayed.`, 'success');
              setTimeout(() => {
                updateNodeData('dashboard', { status: 'Idle' });
                setIsRunning(false);
              }, 600);
            },
            'PUSH STREAM',
            0.03
          );
        }
      };

      pushPacket('e-ca-col', '#3b82f6', false, () => processPush('target_a'), 'UDP PACKET', 0.03);
      pushPacket('e-cb-col', '#f59e0b', false, () => processPush('target_b'), 'UDP PACKET', 0.03);
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setPullCount(0);
    setPushCount(0);
    setLogs([
      {
        id: 'reset',
        text: 'Simulator reset. Select collector style.',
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

        {/* Floating statistics */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3 text-xs space-y-1.5 z-10 font-mono w-[280px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px]">
            Collection Statistics
          </div>
          <div className="bg-[var(--sb-surface-subtle)] p-2.5 rounded border border-slate-900 text-[10px] space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Scrape Operations (Pull):</span>
              <span className="text-emerald-400 font-bold">{pullCount} Polls</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Ingested Streams (Push):</span>
              <span className="text-pink-400 font-bold">{pushCount} Packets</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Activity className="text-[var(--sb-accent-ink)]" size={24} /> Telemetry Mechanics
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: PULL VS. PUSH METRICS
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          How do observability platforms collect health metrics from distributed microservices?
          <br />
          <br />
          In <strong>Pull Mechanics</strong> (Prometheus style), the collector polls individual
          `/metrics` HTTP endpoints on a schedule. It guarantees target discovery, schema control,
          and client safety.
          <br />
          <br />
          In <strong>Push Mechanics</strong> (StatsD / InfluxDB style), services actively steam UDP
          or HTTP metric packets to a centralized listener. It is ideal for short-lived serverless
          functions, low-latency, and firewalled environments.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Architecture Selection
            </h4>
            <ClientTabs
              tabs={[
                { id: 'PULL_MECHANICS', label: 'Pull-Based (Prometheus)' },
                { id: 'PUSH_MECHANICS', label: 'Push-Based (StatsD)' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Architectural Comparison
            </h4>
            <div className="text-[10px] font-mono space-y-1 text-slate-300">
              {scenario === 'PULL_MECHANICS' ? (
                <>
                  <div className="flex items-center gap-1.5">
                    <Check className="text-emerald-400" size={12} /> Easy health monitoring (no
                    packet means dead)
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check className="text-emerald-400" size={12} /> Decentralized flow-control
                    prevents buffer overwhelm
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check className="text-emerald-400" size={12} /> Target targets must be network
                    addressable
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-1.5">
                    <Check className="text-pink-400" size={12} /> Works across NATs and strict
                    corporate firewalls
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check className="text-pink-400" size={12} /> Zero serverless cold
                    start/lifecycle dependencies
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check className="text-pink-400" size={12} /> Risk of UDP loss under high volume
                    packet spikes
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleSimulate}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Simulate Telemetry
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
