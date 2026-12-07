import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Terminal,
  Search,
  Play,
  RotateCcw,
  AlertOctagon,
  Sliders,
  Database,
  Cpu,
  HardDrive,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'auth_srv',
    type: 'service',
    data: { label: 'Auth Service', subLabel: 'stdout logs', color: '#3b82f6' },
    position: { x: 30, y: 100 },
  },
  {
    id: 'pay_srv',
    type: 'service',
    data: { label: 'Payment Service', subLabel: 'stdout logs', color: '#f59e0b' },
    position: { x: 30, y: 280 },
  },
  {
    id: 'fluentbit',
    type: 'proxy',
    data: { label: 'Fluentbit Agent', subLabel: 'Log Shipper', color: '#10b981', size: 90 },
    position: { x: 230, y: 190 },
  },
  {
    id: 'kafka',
    type: 'proxy',
    data: { label: 'Logstash/Kafka', subLabel: 'Log Aggregator', color: '#a855f7', size: 95 },
    position: { x: 420, y: 190 },
  },
  {
    id: 'elasticsearch',
    type: 'db',
    data: { label: 'Elasticsearch', subLabel: 'Central Index', color: '#6366f1' },
    position: { x: 590, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-a-f',
    source: 'auth_srv',
    target: 'fluentbit',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-p-f',
    source: 'pay_srv',
    target: 'fluentbit',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-f-k',
    source: 'fluentbit',
    target: 'kafka',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
  {
    id: 'e-k-e',
    source: 'kafka',
    target: 'elasticsearch',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

// Mock database of logs that will be "ingested" and searchable
const mockLogDatabase = [
  {
    timestamp: '12:04:15',
    service: 'auth',
    level: 'INFO',
    msg: 'User auth successfully initiated',
    userId: 'u8293',
    code: 200,
  },
  {
    timestamp: '12:04:16',
    service: 'payment',
    level: 'INFO',
    msg: 'Attempting credit card auth pre-auth',
    amount: 49.99,
    code: 100,
  },
  {
    timestamp: '12:04:18',
    service: 'payment',
    level: 'INFO',
    msg: 'Card captured successfully. Transaction committed.',
    transId: 'tx-901',
    code: 200,
  },
  {
    timestamp: '12:04:20',
    service: 'auth',
    level: 'WARN',
    msg: 'Deprecated JWT algorithm invoked by client SDK',
    userId: 'u112',
    code: 301,
  },
  {
    timestamp: '12:04:22',
    service: 'auth',
    level: 'ERROR',
    msg: 'Failed token handshake. Secret invalid or stale.',
    userId: 'u8293',
    code: 401,
  },
  {
    timestamp: '12:04:25',
    service: 'payment',
    level: 'ERROR',
    msg: 'CRITICAL: Insufficient funds. Payment payload rejected.',
    error: 'CC_DECLINED',
    code: 402,
  },
];

export default function LoggingAggregationLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [scenario, setScenario] = useState('LOG_NORMAL'); // 'LOG_NORMAL' | 'LOG_CRITICAL'
  const [isRunning, setIsRunning] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('ALL'); // 'ALL' | 'INFO' | 'WARN' | 'ERROR'
  const [ingestedLogs, setIngestedLogs] = useState([]);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: "Structured Logging aggregation pipeline active. Press 'Generate & Ingest' to start processing service JSON logs.",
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

  const handleStartIngest = () => {
    if (isRunning) return;
    setIsRunning(true);
    setIngestedLogs([]);

    const filteredMockSource =
      scenario === 'LOG_NORMAL'
        ? mockLogDatabase.filter((l) => l.level !== 'ERROR')
        : mockLogDatabase;

    addLog(`Microservices emitting JSON stdout payloads...`, 'info');
    updateNodeData('auth_srv', { status: 'Emitting JSON logs' });
    updateNodeData('pay_srv', { status: 'Emitting JSON logs' });

    // Step 1: Auth and Pay to Fluentbit
    let streamsCompleted = 0;
    const processfluentbit = () => {
      streamsCompleted++;
      if (streamsCompleted === 2) {
        updateNodeData('auth_srv', { status: 'Idle' });
        updateNodeData('pay_srv', { status: 'Idle' });
        updateNodeData('fluentbit', { status: 'Buffer & Ship' });
        addLog(
          `[Fluentbit] Parsed stdout buffer stream. Standardizing JSON timestamps. Shipping to Logstash queue.`,
          'system'
        );

        // Step 2: Fluentbit to Kafka
        pushPacket(
          'e-f-k',
          '#10b981',
          false,
          () => {
            updateNodeData('fluentbit', { status: 'Idle' });
            updateNodeData('kafka', { status: 'Aggregating logs' });
            addLog(
              `[Logstash/Kafka] Received JSON log array. Processing index schema fields. Writing to Elasticsearch bulk index API.`,
              'system'
            );

            // Step 3: Kafka to Elasticsearch
            pushPacket(
              'e-k-e',
              '#a855f7',
              false,
              () => {
                updateNodeData('kafka', { status: 'Idle' });
                updateNodeData('elasticsearch', { status: 'Indexing records' });
                addLog(
                  `[Elasticsearch] Logs indexed successfully! Full text parser and inverted index mapping updated.`,
                  'success'
                );

                setTimeout(() => {
                  setIngestedLogs(filteredMockSource);
                  updateNodeData('elasticsearch', {
                    status: `${filteredMockSource.length} Logs Indexed`,
                  });
                  setIsRunning(false);
                }, 600);
              },
              'BULK INGEST',
              0.025
            );
          },
          'LOG PAYLOAD',
          0.025
        );
      }
    };

    pushPacket('e-a-f', '#3b82f6', false, processfluentbit, 'JSON LOG', 0.025);
    pushPacket('e-p-f', '#f59e0b', false, processfluentbit, 'JSON LOG', 0.025);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setIngestedLogs([]);
    setLogs([
      {
        id: 'reset',
        text: 'Pipeline state reset.',
        type: 'system',
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
    setIsRunning(false);
  };

  const getFilteredLogs = () => {
    return ingestedLogs.filter((log) => {
      const matchLevel = selectedLevel === 'ALL' || log.level === selectedLevel;
      const matchSearch =
        searchQuery === '' ||
        log.msg.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.service.toLowerCase().includes(searchQuery.toLowerCase());
      return matchLevel && matchSearch;
    });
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

        {/* Live Active Log Schema View */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3 text-xs space-y-1.5 z-10 font-mono w-[300px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px]">
            Central Log Schema
          </div>
          <div className="bg-[var(--sb-surface-subtle)] p-2 rounded text-[10px] space-y-1 select-all break-all border border-slate-900 font-mono text-slate-300">
            {`{`} <br />
            &nbsp;&nbsp;{`"timestamp": "ISO_8601",`} <br />
            &nbsp;&nbsp;{`"service": "auth" | "payment",`} <br />
            &nbsp;&nbsp;{`"level": "INFO" | "WARN" | "ERROR",`} <br />
            &nbsp;&nbsp;{`"msg": "string text description",`} <br />
            &nbsp;&nbsp;{`"metadata": { ...fields }`} <br />
            {`}`}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Terminal className="text-[var(--sb-accent-ink)]" size={24} /> Logging Aggregation
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: STRUCTURED PIPELINE & INDEXING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          In large-scale production, raw text logging is impossible to analyze.{' '}
          <strong>Structured Logging</strong> solves this by emitting logs as parsable, flat JSON.
          Lightweight agents (e.g. Fluentbit) scrape these logs, buffer them, and forward them to
          high-throughput message brokers or processors (e.g. Logstash/Kafka) which index them into
          search clusters like <strong>Elasticsearch</strong> for sub-second dashboard exploration.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Logging Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'LOG_NORMAL', label: 'Healthy Flow' },
                { id: 'LOG_CRITICAL', label: 'Failure Incidents' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
          </div>

          {/* Elasticsearch Query Dashboard */}
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide flex items-center gap-1.5">
              <Search size={14} className="text-[var(--sb-accent-ink)]" /> Kibana Elasticsearch
              Query View
            </h4>

            <div className="space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by keyword (e.g. cc_declined, auth)..."
                  className="flex-1 sb-canvas border border-slate-800 rounded px-2.5 py-1 text-xs text-[var(--sb-ink)] focus:outline-none focus:border-[var(--sb-accent)]"
                />

                <select
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="sb-canvas border border-slate-800 rounded px-1 text-xs text-[var(--sb-ink)] focus:outline-none focus:border-[var(--sb-accent)] cursor-pointer"
                >
                  <option value="ALL">ALL</option>
                  <option value="INFO">INFO</option>
                  <option value="WARN">WARN</option>
                  <option value="ERROR">ERROR</option>
                </select>
              </div>

              {ingestedLogs.length === 0 ? (
                <div className="text-[10px] font-mono text-slate-500 text-center italic py-4 border border-dashed border-slate-800 rounded sb-canvas">
                  - Trigger log ingest to query index -
                </div>
              ) : (
                <div className="space-y-1.5 max-h-[140px] overflow-y-auto custom-scrollbar font-mono text-[9px]">
                  {getFilteredLogs().length === 0 ? (
                    <div className="text-slate-600 text-center italic py-2">
                      No matching logs found in Elasticsearch.
                    </div>
                  ) : (
                    getFilteredLogs().map((log, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-950 p-2 rounded border border-slate-900 leading-normal space-y-1"
                      >
                        <div className="flex justify-between items-center text-[8px]">
                          <span className="text-slate-500">{log.timestamp}</span>
                          <span
                            className={`px-1 rounded font-bold ${
                              log.level === 'ERROR'
                                ? 'bg-red-500/20 text-red-500'
                                : log.level === 'WARN'
                                  ? 'bg-yellow-500/20 text-yellow-400'
                                  : 'bg-blue-500/20 text-blue-400'
                            }`}
                          >
                            {log.level}
                          </span>
                        </div>
                        <div className="text-slate-200">
                          <strong className="text-slate-400">[{log.service}]</strong> {log.msg}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleStartIngest}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Generate & Ingest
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
