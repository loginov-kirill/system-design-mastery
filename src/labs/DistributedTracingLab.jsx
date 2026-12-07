import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Activity,
  Play,
  RotateCcw,
  AlertTriangle,
  Cpu,
  Database,
  Network,
  Server,
  ArrowRight,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Web Client App', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 190 },
  },
  {
    id: 'gateway',
    type: 'proxy',
    data: { label: 'API Gateway', subLabel: 'Trace Init', color: '#10b981', size: 90 },
    position: { x: 210, y: 190 },
  },
  {
    id: 'order_service',
    type: 'service',
    data: { label: 'Order Service', subLabel: 'Microservice', color: '#3b82f6' },
    position: { x: 380, y: 100 },
  },
  {
    id: 'inventory_service',
    type: 'service',
    data: { label: 'Inventory Service', subLabel: 'Microservice', color: '#f59e0b' },
    position: { x: 380, y: 280 },
  },
  {
    id: 'db',
    type: 'db',
    data: { label: 'Shared DB', subLabel: 'PostgreSQL', color: '#6366f1' },
    position: { x: 550, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-c-g',
    source: 'client',
    target: 'gateway',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-g-o',
    source: 'gateway',
    target: 'order_service',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-g-i',
    source: 'gateway',
    target: 'inventory_service',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-o-d',
    source: 'order_service',
    target: 'db',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-i-d',
    source: 'inventory_service',
    target: 'db',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

export default function DistributedTracingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [scenario, setScenario] = useState('SUCCESS_FLOW'); // 'SUCCESS_FLOW' | 'LATENCY_SPIKE'
  const [isRunning, setIsRunning] = useState(false);
  const [activeTraceId, setActiveTraceId] = useState('');

  // Real-time rendering of trace span timeline
  const [spans, setSpans] = useState([]);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: "Distributed Tracing visualizer initialized. Press 'Dispatch Trace' to view Span & context propagation.",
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

  const generateTraceId = () => {
    return '4bf92f3577b34da6' + Math.floor(Math.random() * 100000000).toString(16);
  };

  const handleStartTrace = () => {
    if (isRunning) return;
    setIsRunning(true);
    setSpans([]);

    const traceId = generateTraceId();
    setActiveTraceId(traceId);

    // Gateway span details
    const gatewaySpanId = '00f067aa0ba902b7';

    addLog(
      `Client HTTP Checkout. Creating Trace Parent. Header initialized. Trace ID: ${traceId}`,
      'read'
    );
    updateNodeData('client', { status: 'Dispatched trace context' });

    // Client -> Gateway
    pushPacket(
      'e-c-g',
      '#22d3ee',
      false,
      () => {
        updateNodeData('gateway', { status: `Span: gw-01` });
        addLog(
          `[API Gateway] Received request. Extracted W3C traceparent context. Root Span created.`,
          'success'
        );

        const gwSpan = {
          name: 'API Gateway (L7 proxy)',
          id: 'gw-01',
          startOffset: 0,
          width: 15,
          duration: 15,
          color: '#10b981',
          isSlow: false,
        };
        setSpans((prev) => [...prev, gwSpan]);

        setTimeout(() => {
          // Parallel fan-out
          updateNodeData('gateway', { status: 'Fan-out services...' });
          addLog(
            `[API Gateway] Forwarding Trace Context context to Order & Inventory Services. Injecting headers.`,
            'system'
          );

          let orderCompleted = false;
          let inventoryCompleted = false;

          const checkCompletion = () => {
            if (orderCompleted && inventoryCompleted) {
              // Done with trace pipeline!
              addLog(
                `All distributed dependencies responded. Span map successfully assembled.`,
                'success'
              );
              updateNodeData('client', { status: 'Checkout Completed!' });
              updateNodeData('gateway', { status: 'Idle' });
              updateNodeData('order_service', { status: 'Idle' });
              updateNodeData('inventory_service', { status: 'Idle' });
              setIsRunning(false);
            }
          };

          // Order Service child span path
          const orderSpanId = '11f067aa0ba90201';
          pushPacket(
            'e-g-o',
            '#3b82f6',
            false,
            () => {
              updateNodeData('order_service', { status: 'Span: order-srv' });
              addLog(
                `[Order Service] Received span. ParentSpanId matches Gateway. Trace ID preserved.`,
                'info'
              );

              const orderSpan = {
                name: 'Order Service (Checkout)',
                id: 'order-srv',
                startOffset: 15,
                width: 45,
                duration: 120,
                color: '#3b82f6',
                isSlow: false,
              };
              setSpans((prev) => [...prev, orderSpan]);

              // Order Service database write
              setTimeout(() => {
                pushPacket(
                  'e-o-d',
                  '#6366f1',
                  false,
                  () => {
                    addLog(
                      `[PostgreSQL DB] Processing ORDER INSERT query under trace transaction.`,
                      'info'
                    );
                    const dbOrderSpan = {
                      name: '  -> PostgreSQL: INSERT Order',
                      id: 'db-order',
                      startOffset: 60,
                      width: 25,
                      duration: 40,
                      color: '#6366f1',
                      isSlow: false,
                    };
                    setSpans((prev) => [...prev, dbOrderSpan]);

                    setTimeout(() => {
                      // Done order path
                      orderCompleted = true;
                      checkCompletion();
                    }, 400);
                  },
                  'PG INSERT',
                  0.03
                );
              }, 200);
            },
            `order_span`,
            0.025
          );

          // Inventory Service child span path
          const isSpike = scenario === 'LATENCY_SPIKE';
          const invDuration = isSpike ? 800 : 150;
          const invWidth = isSpike ? 75 : 40;

          pushPacket(
            'e-g-i',
            '#f59e0b',
            false,
            () => {
              updateNodeData('inventory_service', { status: 'Span: inv-srv' });
              addLog(
                `[Inventory Service] Extracted headers. ParentSpanId matches Gateway.`,
                'info'
              );

              const invSpan = {
                name: 'Inventory Service (Deduct Stock)',
                id: 'inv-srv',
                startOffset: 15,
                width: invWidth,
                duration: invDuration,
                color: '#f59e0b',
                isSlow: isSpike,
              };
              setSpans((prev) => [...prev, invSpan]);

              // Inventory DB query
              setTimeout(() => {
                pushPacket(
                  'e-i-d',
                  '#6366f1',
                  false,
                  () => {
                    if (isSpike) {
                      addLog(
                        `[ALERT] High latency detected on Stock DB lookup! Trace log indicates table lock.`,
                        'error'
                      );
                    } else {
                      addLog(`[PostgreSQL DB] Processing stock deduction query safely.`, 'info');
                    }
                    const dbInvSpan = {
                      name: '  -> PostgreSQL: UPDATE Stock',
                      id: 'db-stock',
                      startOffset: 55,
                      width: isSpike ? 60 : 20,
                      duration: isSpike ? 650 : 35,
                      color: '#6366f1',
                      isSlow: isSpike,
                    };
                    setSpans((prev) => [...prev, dbInvSpan]);

                    setTimeout(
                      () => {
                        inventoryCompleted = true;
                        checkCompletion();
                      },
                      isSpike ? 1500 : 300
                    );
                  },
                  'PG UPDATE',
                  0.025
                );
              }, 300);
            },
            `inv_span`,
            0.025
          );
        }, 500);
      },
      'GET /checkout',
      0.03
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setSpans([]);
    setActiveTraceId('');
    setLogs([
      {
        id: 'reset',
        text: 'Distributed Tracing visualizer reset.',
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

        {/* Live Trace Parent Propagation Header */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3 text-xs space-y-1.5 z-10 font-mono w-[320px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px]">
            W3C Context Header
          </div>
          <div className="bg-[var(--sb-surface-subtle)] p-2 rounded text-[10px] space-y-1 select-all break-all border border-slate-900">
            <span className="text-pink-500 font-bold">traceparent:</span> 00-
            <span className="text-[var(--sb-accent-ink)] font-bold">
              {activeTraceId || '0000000000000000'}
            </span>
            -0102030405060708-01
          </div>
          <div className="text-[9px] text-slate-500">
            Format: version - traceId - parentSpanId - traceFlags
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Activity className="text-[var(--sb-accent-ink)] animate-pulse" size={24} /> Distributed
          Tracing
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: SPAN & CONTEXT PROPAGATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          In microservices, a single client request can trigger a chain of nested calls across
          dozens of databases and APIs. <strong>Distributed Tracing</strong> maps this dependency
          path by propagating a unified <strong>Trace ID</strong> through HTTP headers, measuring
          individual execution windows called <strong>Spans</strong> to construct a parent-child
          span tree.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Tracing Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'SUCCESS_FLOW', label: 'Healthy Flow' },
                { id: 'LATENCY_SPIKE', label: 'DB Latency Spike' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
          </div>

          {/* Jaeger Trace Timeline Visualizer! */}
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide flex items-center gap-1">
              <Activity size={14} className="text-[var(--sb-accent-ink)]" /> Jaeger Trace Timeline
            </h4>

            {spans.length === 0 ? (
              <div className="text-[10px] font-mono text-slate-500 text-center italic py-4 border border-dashed border-slate-800 rounded sb-canvas">
                - Dispatch trace to view span timeline -
              </div>
            ) : (
              <div className="space-y-2.5 sb-canvas border border-slate-800 p-3 rounded font-mono">
                <div className="flex justify-between text-[9px] text-slate-500 border-b border-slate-900 pb-1">
                  <span>SPAN TREE / DEPENDENCIES</span>
                  <span>DURATION</span>
                </div>

                <div className="space-y-2">
                  {spans.map((span, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-slate-300 font-bold truncate max-w-[190px]">
                          {span.name}
                        </span>
                        <span
                          className={`font-mono text-[9px] ${span.isSlow ? 'text-rose-500 font-bold animate-pulse' : 'text-slate-400'}`}
                        >
                          {span.duration}ms
                        </span>
                      </div>

                      {/* Gantt Bar representation */}
                      <div className="w-full h-2 bg-slate-900 rounded overflow-hidden relative">
                        <div
                          style={{
                            marginLeft: `${span.startOffset}%`,
                            width: `${span.width}%`,
                            background: span.color,
                          }}
                          className={`h-full rounded-sm ${span.isSlow ? 'bg-red-500 animate-pulse' : ''}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleStartTrace}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Dispatch Trace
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
