import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Heart,
  Play,
  RotateCcw,
  AlertTriangle,
  Database,
  Cloud,
  Activity,
  Check,
  X,
  ShieldAlert,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Route53 / LB Probe', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 190 },
  },
  {
    id: 'aggregator',
    type: 'proxy',
    data: { label: 'Health Aggregator', subLabel: '/health/all', color: '#10b981', size: 100 },
    position: { x: 220, y: 190 },
  },
  {
    id: 'db',
    type: 'db',
    data: { label: 'PostgreSQL DB', subLabel: 'Port 5432 (CRITICAL)', color: '#3b82f6' },
    position: { x: 450, y: 80 },
  },
  {
    id: 'redis',
    type: 'db',
    data: { label: 'Redis Cache', subLabel: 'Port 6379 (NON-CRIT)', color: '#f59e0b' },
    position: { x: 450, y: 190 },
  },
  {
    id: 'pay_api',
    type: 'server',
    data: { label: 'Stripe API', subLabel: 'External (NON-CRIT)', color: '#6366f1' },
    position: { x: 450, y: 300 },
  },
];

const initialEdges = [
  {
    id: 'e-c-agg',
    source: 'client',
    target: 'aggregator',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-agg-db',
    source: 'aggregator',
    target: 'db',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-agg-red',
    source: 'aggregator',
    target: 'redis',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-agg-pay',
    source: 'aggregator',
    target: 'pay_api',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

export default function HealthCheckAggregationLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [isDbUp, setIsDbDbUp] = useState(true);
  const [isRedisUp, setIsRedisUp] = useState(true);
  const [isPayApiUp, setIsPayApiUp] = useState(true);

  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Health Check API Aggregation Pattern Lab online. Toggle dependency health states and dispatch check probes.',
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

  // Keep Downstream Nodes Updated visually with red offline overlay
  useEffect(() => {
    updateNodeData('db', {
      isCrashed: !isDbUp,
      subLabel: isDbUp ? 'Port 5432 (CRITICAL)' : 'OFFLINE (CRITICAL)',
      color: isDbUp ? '#3b82f6' : '#ef4444',
    });
  }, [isDbUp]);

  useEffect(() => {
    updateNodeData('redis', {
      isCrashed: !isRedisUp,
      subLabel: isRedisUp ? 'Port 6379 (NON-CRIT)' : 'OFFLINE (NON-CRIT)',
      color: isRedisUp ? '#f59e0b' : '#ef4444',
    });
  }, [isRedisUp]);

  useEffect(() => {
    updateNodeData('pay_api', {
      isCrashed: !isPayApiUp,
      subLabel: isPayApiUp ? 'External (NON-CRIT)' : 'OFFLINE (NON-CRIT)',
      color: isPayApiUp ? '#6366f1' : '#ef4444',
    });
  }, [isPayApiUp]);

  const getAggregatedStatus = () => {
    if (!isDbUp) return { code: 503, status: 'DOWN' };
    if (!isRedisUp || !isPayApiUp) return { code: 200, status: 'DEGRADED' };
    return { code: 200, status: 'UP' };
  };

  const handleQueryHealth = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`Load balancer issued unified L7 HTTP health probe...`, 'read');
    updateNodeData('client', { status: 'Polling /health/all' });

    // Client -> Aggregator
    pushPacket(
      'e-c-agg',
      '#22d3ee',
      false,
      () => {
        updateNodeData('aggregator', { status: 'Aggregating probes...' });
        addLog(
          `[Health Aggregator] Scanning child nodes concurrently: database, cache, payment-gateway...`,
          'system'
        );

        let dbFinished = false;
        let redisFinished = false;
        let payFinished = false;

        const finishScans = () => {
          if (dbFinished && redisFinished && payFinished) {
            const { code, status } = getAggregatedStatus();
            let colorLabel = '#10b981';
            if (status === 'DEGRADED') colorLabel = '#f59e0b';
            if (status === 'DOWN') colorLabel = '#ef4444';

            updateNodeData('aggregator', { status: `HTTP ${code} ${status}` });
            addLog(
              `[Health Aggregator] Scans completed. JSON status evaluated as ${status} (HTTP ${code})`,
              'success'
            );

            // Aggregator back to client
            pushPacket(
              'e-c-agg',
              colorLabel,
              true,
              () => {
                updateNodeData('client', { status: `Received: ${status}` });
                updateNodeData('aggregator', { status: 'Idle' });
                setIsRunning(false);
              },
              `HTTP ${code}`,
              0.025
            );
          }
        };

        // Probe DB
        pushPacket(
          'e-agg-db',
          isDbUp ? '#3b82f6' : '#ef4444',
          false,
          () => {
            dbFinished = true;
            finishScans();
          },
          'PROBE DB',
          0.035
        );

        // Probe Redis
        pushPacket(
          'e-agg-red',
          isRedisUp ? '#f59e0b' : '#ef4444',
          false,
          () => {
            redisFinished = true;
            finishScans();
          },
          'PROBE REDIS',
          0.035
        );

        // Probe Pay API
        pushPacket(
          'e-agg-pay',
          isPayApiUp ? '#6366f1' : '#ef4444',
          false,
          () => {
            payFinished = true;
            finishScans();
          },
          'PROBE STRIPE',
          0.035
        );
      },
      'GET /health/all',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setIsDbDbUp(true);
    setIsRedisUp(true);
    setIsPayApiUp(true);
    setLogs([
      {
        id: 'reset',
        text: 'Health Check simulator reset.',
        type: 'system',
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
    setIsRunning(false);
  };

  const currentResult = getAggregatedStatus();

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

        {/* Live Aggregated JSON Output Schema */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3 text-xs space-y-1.5 z-10 font-mono w-[300px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px]">
            Aggregator Response JSON
          </div>
          <div className="bg-[var(--sb-surface-subtle)] p-2.5 rounded border border-slate-900 text-[10px] space-y-1 font-mono text-slate-300 select-all">
            {`{`} <br />
            &nbsp;&nbsp;{`"status": "`}
            <span
              className={`font-semibold ${currentResult.status === 'UP' ? 'text-emerald-400' : currentResult.status === 'DEGRADED' ? 'text-yellow-400' : 'text-red-500'}`}
            >
              {currentResult.status}
            </span>
            {`",`} <br />
            &nbsp;&nbsp;{`"http_code": ${currentResult.code},`} <br />
            &nbsp;&nbsp;{`"details": {`} <br />
            &nbsp;&nbsp;&nbsp;&nbsp;{`"postgresql_db": "${isDbUp ? 'UP' : 'DOWN'}",`} <br />
            &nbsp;&nbsp;&nbsp;&nbsp;{`"redis_cache": "${isRedisUp ? 'UP' : 'DOWN'}",`} <br />
            &nbsp;&nbsp;&nbsp;&nbsp;{`"stripe_payment_api": "${isPayApiUp ? 'UP' : 'DOWN'}"`} <br />
            &nbsp;&nbsp;{`}`} <br />
            {`}`}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Heart className="text-[var(--sb-accent-ink)]" size={24} /> Health Aggregator
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: DEEP HEALTH CHECK AGGREGATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          How do external routers (like AWS Route53 or Envoy) determine if an entire region or
          replica group is healthy?
          <br />
          <br />
          If they query every deep microservice dependency sequentially, network overhead will
          overwhelm the pool. The <strong>Health Check API Aggregation Pattern</strong> consolidates
          downstreams into a single upstream service endpoint. It queries databases, caches, and
          third-party APIs concurrently.
          <br />
          <br />
          If a <strong>CRITICAL</strong> node fails (like Postgres), the API returns a failing
          status code (HTTP 503). If a non-critical node fails (like cache or metrics), it returns
          degraded (HTTP 200) to keep traffic active.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Toggle Downstream Health
            </h4>

            <div className="space-y-2 font-mono text-xs">
              <div className="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-900">
                <span className="text-slate-300">PostgreSQL (Critical)</span>
                <button
                  onClick={() => setIsDbDbUp(!isDbUp)}
                  className={`px-3 py-1 rounded font-bold cursor-pointer text-[10px] ${
                    isDbUp
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/20 text-red-500 border border-red-500/50'
                  }`}
                >
                  {isDbUp ? 'ONLINE (UP)' : 'CRASHED (DOWN)'}
                </button>
              </div>

              <div className="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-900">
                <span className="text-slate-300">Redis Cache (Non-Crit)</span>
                <button
                  onClick={() => setIsRedisUp(!isRedisUp)}
                  className={`px-3 py-1 rounded font-bold cursor-pointer text-[10px] ${
                    isRedisUp
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/20 text-red-500 border border-red-500/50'
                  }`}
                >
                  {isRedisUp ? 'ONLINE (UP)' : 'CRASHED (DOWN)'}
                </button>
              </div>

              <div className="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-900">
                <span className="text-slate-300">Stripe Payment API (Non-Crit)</span>
                <button
                  onClick={() => setIsPayApiUp(!isPayApiUp)}
                  className={`px-3 py-1 rounded font-bold cursor-pointer text-[10px] ${
                    isPayApiUp
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/20 text-red-500 border border-red-500/50'
                  }`}
                >
                  {isPayApiUp ? 'ONLINE (UP)' : 'CRASHED (DOWN)'}
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleQueryHealth}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Query Health Aggregator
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
