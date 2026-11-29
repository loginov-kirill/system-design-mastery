import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Play,
  RefreshCw,
  Send,
  Sliders,
  Database,
  Server,
  Cpu,
  Layers,
  ShieldCheck,
  Activity,
  Trash2 as Trash,
} from 'lucide-react';

export default function CdcDebeziumLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'CDC_LOG_TAILING' | 'CDC_DELETES' | 'CDC_VS_POLLING'
  const [scenario, setScenario] = useState('CDC_LOG_TAILING');
  const [isRunning, setIsRunning] = useState(false);

  // System States
  const [postgresUsers, setPostgresUsers] = useState([
    { id: 101, name: 'Alice', role: 'Staff' },
    { id: 102, name: 'Bob', role: 'Admin' },
  ]);
  const [esUsers, setEsUsers] = useState([
    { id: 101, name: 'Alice', role: 'Staff' },
    { id: 102, name: 'Bob', role: 'Admin' },
  ]);

  const [walSize, setWalSize] = useState(1);
  const [syncLatency, setSyncLatency] = useState(0); // in ms
  const [cpuLoad, setCpuLoad] = useState(5); // % cpu load on DB

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Change Data Capture (CDC) pipeline online. Debezium engine active on Postgres WAL logic slot.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();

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

  // Synchronize React Flow nodes & edges
  useEffect(() => {
    const isPollingMode = scenario === 'CDC_VS_POLLING';

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Admin Client',
          subLabel: 'Triggering database updates',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Postgres Database
      {
        id: 'postgres_db',
        type: 'db',
        data: {
          label: 'PostgreSQL',
          subLabel: `CPU Load: ${cpuLoad}% • Active Rows: ${postgresUsers.length}`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Write-Ahead Log file (WAL)
      {
        id: 'postgres_wal',
        type: 'db',
        data: {
          label: 'Logical WAL Log',
          subLabel: isPollingMode ? 'BYPASSED (No binlog tailing)' : `Offset: v${walSize}`,
          color: isPollingMode ? '#f43f5e' : '#ec4899',
          isInteractive: true,
        },
        position: { x: 260, y: 50 },
      },
      // Debezium Logical Decoder
      {
        id: 'debezium_cdc',
        type: 'server',
        data: {
          label: 'Debezium Connector',
          subLabel: isPollingMode ? 'DISABLED ❌' : 'Tailing logical replication slots...',
          color: isPollingMode ? '#f43f5e' : '#10b981',
          isInteractive: true,
        },
        position: { x: 500, y: 110 },
      },
      // Kafka Ingestion Broker
      {
        id: 'kafka_broker',
        type: 'proxy',
        data: {
          label: 'Apache Kafka',
          subLabel: 'Streams CDC events',
          color: '#a855f7',
          size: 90,
          isInteractive: true,
        },
        position: { x: 500, y: 290 },
      },
      // Downstream Elasticsearch Cache Read View
      {
        id: 'elasticsearch_node',
        type: 'db',
        data: {
          label: 'Elasticsearch',
          subLabel: `Indexed Rows: ${esUsers.length} • Sync Latency: ${syncLatency}ms`,
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 770, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-db',
        source: 'client_app',
        target: 'postgres_db',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      // DB -> WAL
      {
        id: 'e-db-wal',
        source: 'postgres_db',
        target: 'postgres_wal',
        type: 'packetEdge',
        style: { stroke: '#ec4899', opacity: isPollingMode ? 0.05 : 1 },
        data: { color: '#ec4899', packets: [] },
      },

      // WAL -> Debezium
      {
        id: 'e-wal-debezium',
        source: 'postgres_wal',
        target: 'debezium_cdc',
        type: 'packetEdge',
        style: { stroke: '#10b981', opacity: isPollingMode ? 0.05 : 1 },
        data: { color: '#10b981', packets: [] },
      },

      // Debezium -> Kafka
      {
        id: 'e-debezium-kafka',
        source: 'debezium_cdc',
        target: 'kafka_broker',
        type: 'packetEdge',
        style: { stroke: '#10b981', opacity: isPollingMode ? 0.05 : 1 },
        data: { color: '#10b981', packets: [] },
      },

      // Kafka -> ES
      {
        id: 'e-kafka-es',
        source: 'kafka_broker',
        target: 'elasticsearch_node',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },

      // Direct polling link from ES to Postgres DB (active only in Polling Mode)
      {
        id: 'e-es-db-polling',
        source: 'elasticsearch_node',
        target: 'postgres_db',
        type: 'packetEdge',
        style: { stroke: '#f43f5e', strokeDasharray: '2 2', opacity: isPollingMode ? 1 : 0.05 },
        data: { color: '#f43f5e', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, postgresUsers, esUsers, walSize, syncLatency, cpuLoad, setNodes, setEdges]);

  // Execute Database Mutation Ingestion (UPDATE / DELETE)
  const handleUpdateTransaction = (type, payload) => {
    if (isRunning) return;
    setIsRunning(true);

    const isPollingMode = scenario === 'CDC_VS_POLLING';

    addLog(`[Client] Ingress: Triggered SQL ${type.toUpperCase()} command.`, 'read');
    updateNodeData('client_app', { subLabel: 'Executing SQL...' });

    // Client -> Postgres DB
    pushPacket('e-client-db', '#22d3ee', false, () => {
      if (type === 'update') {
        const targetName = payload.name;
        setPostgresUsers((prev) =>
          prev.map((u) => (u.id === payload.id ? { ...u, name: targetName } : u))
        );
        addLog(
          `[Postgres] UPDATE committed: Set user name = '${targetName}' (id: ${payload.id}).`,
          'success'
        );
      } else if (type === 'delete') {
        setPostgresUsers((prev) => prev.filter((u) => u.id !== payload.id));
        addLog(`[Postgres] DELETE committed: Pruned user row (id: ${payload.id}).`, 'success');
      }

      setCpuLoad(isPollingMode ? 45 : 8); // Polling is heavier!

      // Generate logical WAL entry
      pushPacket(
        'e-db-wal',
        '#ec4899',
        false,
        () => {
          setWalSize((prev) => prev + 1);
          addLog('[Postgres Log] Transaction WAL log frame recorded sequentially.', 'success');

          if (isPollingMode) {
            // Polling Mode Sync Sequence
            addLog(
              '⚠️ [Database Polling] Elasticsearch background poller running: `SELECT * FROM users WHERE last_updated > ?`.',
              'error'
            );
            updateNodeData('elasticsearch_node', { subLabel: 'Executing SQL Polling query...' });

            // ES -> DB direct poll request
            pushPacket(
              'e-es-db-polling',
              '#f43f5e',
              false,
              () => {
                addLog('[Postgres] Reading full tablespace rows. Table locks compiled.', 'system');

                // DB -> ES direct query return packet (approx 1500ms delay / high cpu)
                pushPacket(
                  'e-es-db-polling',
                  '#f43f5e',
                  true,
                  () => {
                    if (type === 'update') {
                      setEsUsers((prev) =>
                        prev.map((u) => (u.id === payload.id ? { ...u, name: payload.name } : u))
                      );
                      addLog(
                        '[Elasticsearch] Poll complete. Updated indexed name cache successfully.',
                        'success'
                      );
                    } else if (type === 'delete') {
                      addLog(
                        '💥 [Polling Failure] Poller cannot see deleted rows because the row is physically deleted! Index mismatch.',
                        'error'
                      );
                    }

                    setCpuLoad(5);
                    setSyncLatency(5000); // 5s poll interval latency
                    updateNodeData('client_app', { subLabel: 'Admin Client' });
                    setIsRunning(false);
                  },
                  'FETCH_DATA'
                );
              },
              'SELECT_POLL'
            );
            return;
          }

          // CDC Debezium Log Tailing Success Path
          addLog(
            '[Debezium] logical-decoding triggered. Decoded binary mutation payload on WAL offset.',
            'system'
          );
          updateNodeData('debezium_cdc', { subLabel: 'Decoding WAL mutation...' });

          // WAL -> Debezium
          pushPacket('e-wal-debezium', '#10b981', false, () => {
            const jsonEvent =
              type === 'update'
                ? `{ before: {id: ${payload.id}}, after: {id: ${payload.id}, name: '${payload.name}'}, op: 'u' }`
                : `{ before: {id: ${payload.id}}, after: null, op: 'd' }`;

            addLog(
              `[Debezium] Published parsed CDC event to Kafka topic 'postgres.users': ${jsonEvent}`,
              'success'
            );

            // Debezium -> Kafka
            pushPacket(
              'e-debezium-kafka',
              '#10b981',
              false,
              () => {
                addLog(
                  '[Apache Kafka] Streamed mutation event payload to active partitions.',
                  'system'
                );

                // Kafka -> ES Consumer (Sub-second sync latency!)
                pushPacket(
                  'e-kafka-es',
                  '#a855f7',
                  false,
                  () => {
                    if (type === 'update') {
                      setEsUsers((prev) =>
                        prev.map((u) => (u.id === payload.id ? { ...u, name: payload.name } : u))
                      );
                      addLog(
                        `[Elasticsearch] CDC Consumer applied event 'op: u'. Refreshed index document.`,
                        'success'
                      );
                    } else if (type === 'delete') {
                      setEsUsers((prev) => prev.filter((u) => u.id !== payload.id));
                      addLog(
                        `[Elasticsearch] CDC Consumer applied event 'op: d'. Deleted indexed document successfully.`,
                        'success'
                      );
                    }

                    setSyncLatency(45); // 45ms sub-second latency
                    updateNodeData('client_app', { subLabel: 'Admin Client' });
                    updateNodeData('debezium_cdc', {
                      subLabel: 'Tailing logical replication slots...',
                    });
                    setIsRunning(false);
                  },
                  'CONSUME_EVENT'
                );
              },
              'CDC_EVENT'
            );
          });
        },
        'LOG_WRITE'
      );
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setPostgresUsers([
      { id: 101, name: 'Alice', role: 'Staff' },
      { id: 102, name: 'Bob', role: 'Admin' },
    ]);
    setEsUsers([
      { id: 101, name: 'Alice', role: 'Staff' },
      { id: 102, name: 'Bob', role: 'Admin' },
    ]);
    setWalSize(1);
    setSyncLatency(0);
    setCpuLoad(5);
    setIsRunning(false);
    addLog('CDC Debezium pipeline simulation reset.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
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
          className="bg-[#050510]"
          nodesDraggable={true}
          zoomOnScroll={true}
          panOnDrag={true}
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 bg-[#0a0f1e]/90 border border-cyan-500/20 rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-pink-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            CDC Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#ec4899] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">WAL Binlog stream (Non-blocking tail)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block" />
            <span className="text-emerald-400 font-bold">Debezium Logical Decoder (Streaming)</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <span>Query: downstream caches sync immediately</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> CDC Debezium
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: CHANGE DATA CAPTURE LOG TAILING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Downstream search caches (Elasticsearch) and replicas must stay synchronized with the
          primary database. Query-based polling locks tables and introduces heavy CPU latency.{' '}
          <strong>Change Data Capture (CDC) via Debezium</strong> resolves this by tailing the
          database's sequential binary log (WAL) directly. It decodes row-level insert, update, or
          delete operations and streams them instantly to Kafka.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Ingestion Method
            </h4>
            <ClientTabs
              tabs={[
                { id: 'CDC_LOG_TAILING', label: 'Debezium CDC' },
                { id: 'CDC_DELETES', label: 'Delete Capture' },
                { id: 'CDC_VS_POLLING', label: 'Query Polling' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched sync scenario to: ${tab === 'CDC_LOG_TAILING' ? 'Log-Tailing Debezium CDC' : tab === 'CDC_DELETES' ? 'Hard Delete Data Capture' : 'Direct Database Query-Based Polling'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'CDC_LOG_TAILING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Tailing the WAL Log
              </h4>
              <p className="text-[11px] text-slate-400">
                Mutate the database. Watch how Debezium immediately detects the WAL logical offset,
                decodes the binlog packet into JSON, and streams it to Kafka.
              </p>

              <button
                onClick={() => handleUpdateTransaction('update', { id: 101, name: 'Alice_CDC' })}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> UPDATE Alice name to 'Alice_CDC'
              </button>
            </div>
          )}

          {scenario === 'CDC_DELETES' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Capture Hard Deletes
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Regular database queries cannot capture physical row deletes (since the record is
                gone). CDC reads the WAL delete mutation stream, propagating deletions to downstream
                indexes instantly.
              </p>

              <button
                onClick={() => handleUpdateTransaction('delete', { id: 101 })}
                disabled={isRunning || postgresUsers.filter((u) => u.id === 101).length === 0}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash size={12} /> DELETE Alice Row from Postgres
              </button>
            </div>
          )}

          {scenario === 'CDC_VS_POLLING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide">
                Database Polling Overhead
              </h4>
              <p className="text-[11px] text-slate-400">
                Bypassing WAL forces Elasticsearch to execute periodic SQL poll queries. Watch the
                DB CPU load spike to 45% on table sweeps. Note how deleted keys are missed entirely!
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => handleUpdateTransaction('update', { id: 102, name: 'Bob_Poll' })}
                  disabled={isRunning}
                  className="flex-1 border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 font-mono py-2 rounded text-xs cursor-pointer disabled:opacity-30"
                >
                  Update Bob Row
                </button>
                <button
                  onClick={() => handleUpdateTransaction('delete', { id: 101 })}
                  disabled={isRunning || postgresUsers.filter((u) => u.id === 101).length === 0}
                  className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-mono text-xs py-2 rounded cursor-pointer disabled:opacity-30"
                >
                  Delete Alice Row
                </button>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Protocol State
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
