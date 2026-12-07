import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  GitBranch,
  Play,
  RefreshCw,
  Send,
  Sliders,
  Database,
  Server,
  Cpu,
  ArrowRightLeft,
  ShieldAlert,
} from 'lucide-react';

export default function CqrsLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'READ_WRITE_SPLIT' | 'EVENTUAL_CONSISTENCY' | 'SCALE_READ_MODEL'
  const [scenario, setScenario] = useState('READ_WRITE_SPLIT');
  const [isRunning, setIsRunning] = useState(false);

  // States
  const [projectionDelay, setProjectionDelay] = useState(2000); // in ms
  const [isReplicating, setIsReplaying] = useState(false);
  const [numReplicas, setNumReplicas] = useState(1); // 1 or 2
  const [nextQueryTarget, setNextQueryTarget] = useState(1); // 1 or 2 for round-robin

  // Application Data States
  const [writeBalance, setWriteBalance] = useState(100);
  const [readBalance, setReadBalance] = useState(100);
  const [readBalance2, setReadBalance2] = useState(100);

  // Analytics
  const [staleReads, setStaleReads] = useState(0);
  const [queryCount, setQueryCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'CQRS Separation Engine online. Select a concept above to begin.',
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

  // Animation Loop
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.02;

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
    (edgeId, color, reverse = false, onComplete = null, label = '', speed = 0.02) => {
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

  // Synchronize layout of React Flow nodes and connections
  useEffect(() => {
    const isScaled = scenario === 'SCALE_READ_MODEL' && numReplicas === 2;

    const layoutNodes = [
      {
        id: 'client',
        type: 'client',
        data: {
          label: 'Client App',
          subLabel: `Local Balance View: $${readBalance}`,
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 40, y: 220 },
      },
      // Write Command Path (Top)
      {
        id: 'write_api',
        type: 'server',
        data: {
          label: 'Write Command API',
          subLabel: 'Validates & mutates',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 260, y: 70 },
      },
      {
        id: 'write_db',
        type: 'db',
        data: {
          label: 'Write DB (SQL)',
          subLabel: `Balance: $${writeBalance}`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 480, y: 70 },
      },
      // Async Projection Worker (Center)
      {
        id: 'projector',
        type: 'service',
        data: {
          label: 'Projection Engine',
          subLabel: isReplicating ? 'Projecting state... ⚙️' : 'Status: Tail Syncing 💤',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 680, y: 190 },
      },
      // Read Query Path (Bottom)
      {
        id: 'read_api',
        type: 'server',
        data: {
          label: 'Read Query API',
          subLabel: 'Serves optimized view',
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 260, y: 350 },
      },
      {
        id: 'read_db',
        type: 'db',
        data: {
          label: isScaled ? 'Read View #1 (NoSQL)' : 'Read DB (NoSQL)',
          subLabel: `Cached Balance: $${readBalance}`,
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 480, y: 310 },
      },
    ];

    if (isScaled) {
      layoutNodes.push({
        id: 'read_db_2',
        type: 'db',
        data: {
          label: 'Read View #2 (NoSQL)',
          subLabel: `Cached Balance: $${readBalance2}`,
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 480, y: 450 },
      });
    }

    // Edges
    const layoutEdges = [
      // Write Path
      {
        id: 'e-client-write',
        source: 'client',
        target: 'write_api',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-write-api-db',
        source: 'write_api',
        target: 'write_db',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },

      // Sync Bridge
      {
        id: 'e-db-projector',
        source: 'write_db',
        target: 'projector',
        type: 'packetEdge',
        style: { stroke: '#a855f7', strokeDasharray: '3 3' },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-projector-read-db',
        source: 'projector',
        target: 'read_db',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#6366f1', packets: [] },
      },

      // Read Path
      {
        id: 'e-client-read-api',
        source: 'client',
        target: 'read_api',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },
      {
        id: 'e-read-api-db',
        source: 'read_api',
        target: 'read_db',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },
    ];

    if (isScaled) {
      layoutEdges.push(
        {
          id: 'e-projector-read-db2',
          source: 'projector',
          target: 'read_db_2',
          type: 'packetEdge',
          style: { stroke: '#a855f7' },
          data: { color: '#6366f1', packets: [] },
        },
        {
          id: 'e-read-api-db2',
          source: 'read_api',
          target: 'read_db_2',
          type: 'packetEdge',
          style: { stroke: '#6366f1' },
          data: { color: '#6366f1', packets: [] },
        }
      );
    }

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    writeBalance,
    readBalance,
    readBalance2,
    numReplicas,
    isReplicating,
    setNodes,
    setEdges,
  ]);

  // Handle Command Submission (Mutates Write DB, triggers replication after a delay)
  const handleWriteCommand = (amount) => {
    if (isRunning) return;
    setIsRunning(true);

    const targetWriteVal = writeBalance + amount;
    addLog(`[CQRS Command] Client sending "DEPOSIT $${amount}" transaction packet.`, 'write');
    updateNodeData('client', { subLabel: 'Sending command...' });

    // Client -> Write API
    pushPacket(
      'e-client-write',
      '#eab308',
      false,
      () => {
        updateNodeData('write_api', { subLabel: `Processing Deposit...` });
        addLog(`[Write API] Validating account constraints. Command authorized.`, 'system');

        // Write API -> Write DB
        pushPacket(
          'e-write-api-db',
          '#eab308',
          false,
          () => {
            setWriteBalance(targetWriteVal);
            addLog(
              `[Write Database] Balance updated to $${targetWriteVal} inside PostgreSQL Relational Table. Transaction committed.`,
              'success'
            );
            updateNodeData('write_db', { subLabel: `Balance: $${targetWriteVal}` });
            updateNodeData('write_api', { subLabel: 'Awaiting projection sync' });

            // Trigger asynchronous projection to Read databases after specified delay
            addLog(
              `[Projection Engine] Detected write journal changes. Synchronizing read models (Delay set to: ${projectionDelay / 1000}s).`,
              'replicate'
            );
            setIsReplaying(true);

            setTimeout(() => {
              // Write DB -> Projector
              pushPacket('e-db-projector', '#a855f7', false, () => {
                updateNodeData('projector', { subLabel: 'Projecting JSON View...' });
                addLog(
                  `[Projection Engine] Mapping relational columns into NoSQL JSON documents. Syncing Read Views.`,
                  'replicate'
                );

                // Projector -> Read DB 1
                pushPacket(
                  'e-projector-read-db',
                  '#6366f1',
                  false,
                  () => {
                    setReadBalance(targetWriteVal);
                    updateNodeData('read_db', { subLabel: `Cached Balance: $${targetWriteVal}` });
                    addLog(
                      `[Read DB #1] Document Cache projection updated successfully to $${targetWriteVal}.`,
                      'success'
                    );

                    if (scenario === 'SCALE_READ_MODEL' && numReplicas === 2) {
                      // Also replicate to Read DB 2
                      pushPacket('e-projector-read-db2', '#6366f1', false, () => {
                        setReadBalance2(targetWriteVal);
                        updateNodeData('read_db_2', {
                          subLabel: `Cached Balance: $${targetWriteVal}`,
                        });
                        addLog(
                          `[Read DB #2] Read Replica model synchronized successfully.`,
                          'success'
                        );
                        finishWriteCycle();
                      });
                    } else {
                      finishWriteCycle();
                    }
                  },
                  `JSON SET: $${targetWriteVal}`
                );
              });
            }, projectionDelay);
          },
          'INSERT_ROW'
        );
      },
      `DEPOSIT $${amount}`
    );

    const finishWriteCycle = () => {
      setIsReplaying(false);
      setIsRunning(false);
      updateNodeData('client', { subLabel: `Local Balance View: $${targetWriteVal}` });
      addLog(
        `✅ Write flow complete. Relational DB and Read Stores are now consistent.`,
        'success'
      );
    };
  };

  // Handle Query Submission (Reads from Read View Store)
  const handleReadQuery = () => {
    if (isRunning && scenario !== 'EVENTUAL_CONSISTENCY') return; // permit rapid query testing in eventual consistency!

    setQueryCount((prev) => prev + 1);
    addLog(`[CQRS Query] Client querying Read API: GET /balance`, 'read');

    // Client -> Read API
    pushPacket(
      'e-client-read-api',
      '#6366f1',
      false,
      () => {
        updateNodeData('read_api', { subLabel: 'Routing to cache...' });

        // Determine target Read DB (Round-Robin if scaled)
        let targetNode = 'read_db';
        let targetEdge = 'e-read-api-db';
        let activeReadVal = readBalance;

        if (scenario === 'SCALE_READ_MODEL' && numReplicas === 2) {
          if (nextQueryTarget === 1) {
            targetNode = 'read_db';
            targetEdge = 'e-read-api-db';
            activeReadVal = readBalance;
            setNextQueryTarget(2);
            addLog(
              `[Read API] Load balancer directing query packet to Read DB Replica #1.`,
              'replicate'
            );
          } else {
            targetNode = 'read_db_2';
            targetEdge = 'e-read-api-db2';
            activeReadVal = readBalance2;
            setNextQueryTarget(1);
            addLog(
              `[Read API] Load balancer directing query packet to Read DB Replica #2.`,
              'replicate'
            );
          }
        }

        // Read API -> Read DB
        pushPacket(
          targetEdge,
          '#6366f1',
          false,
          () => {
            const isStale = activeReadVal < writeBalance;
            if (isStale) {
              setStaleReads((prev) => prev + 1);
              addLog(
                `⚠️ [Read DB Warning] STALE READ detected! Client read balance of $${activeReadVal}, but latest written state is $${writeBalance}.`,
                'error'
              );
            } else {
              addLog(
                `[Read DB] Cache Hit! Instantly retrieved denormalized document: balance = $${activeReadVal}. (No JOINs required)`,
                'success'
              );
            }

            // Return value to client
            pushPacket(targetEdge, '#6366f1', true, () => {
              pushPacket(
                'e-client-read-api',
                '#6366f1',
                true,
                () => {
                  updateNodeData('read_api', { subLabel: 'Serves optimized view' });
                  addLog(
                    `✅ Query complete! Client read balance: $${activeReadVal}.`,
                    isStale ? 'error' : 'success'
                  );
                },
                `$${activeReadVal}`
              );
            });
          },
          'FETCH_DOC'
        );
      },
      'GET /balance'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setWriteBalance(100);
    setReadBalance(100);
    setReadBalance2(100);
    setStaleReads(0);
    setQueryCount(0);
    setIsRunning(false);
    setIsReplaying(false);
    setNumReplicas(1);
    addLog('Simulator reset. Initialized write database to $100.', 'system');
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

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-pink-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            CQRS Pipeline Paths
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-0.5 bg-[#eab308] inline-block" />
            <span className="text-yellow-400 font-bold">Write Path (Command Model)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-0.5 bg-[#6366f1] inline-block" />
            <span className="text-pink-400 font-bold">Read Path (Query Model)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 border-t-2 border-dashed border-[#a855f7] inline-block" />
            <span className="text-purple-400">Projection Worker Sync Channel</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <ArrowRightLeft className="text-[var(--sb-accent-ink)]" size={24} /> CQRS Engine
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: COMMAND QUERY RESPONSIBILITY SEGREGATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard architectures use the same database model for writing and reading. This causes
          bottlenecks since writes need strict transaction locking (ACID) while reads need fast
          caching and indexing. <strong>CQRS</strong> solves this by dividing the application into
          two isolated pipelines: the <strong>Command Model</strong> (writes) and the{' '}
          <strong>Query Model</strong> (reads), updated asynchronously.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select CQRS Concept
            </h4>
            <ClientTabs
              tabs={[
                { id: 'READ_WRITE_SPLIT', label: 'Path Separation' },
                { id: 'EVENTUAL_CONSISTENCY', label: 'Eventual Sync' },
                { id: 'SCALE_READ_MODEL', label: 'Scale Read Store' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'READ_WRITE_SPLIT' ? 'Read/Write Path Separation' : tab === 'EVENTUAL_CONSISTENCY' ? 'Eventual Consistency & Stale Reads' : 'Scaling Out Read Models'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'READ_WRITE_SPLIT' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Direct Executions
              </h4>
              <p className="text-[11px] text-slate-400">
                Trigger a write to mutate the transaction ledger, or trigger a read to instantly
                fetch the pre-rendered cache view.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => handleWriteCommand(50)}
                  disabled={isRunning}
                  className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Send size={12} /> Write: +$50
                </button>
                <button
                  onClick={handleReadQuery}
                  disabled={isRunning}
                  className="flex-1 bg-pink-500 hover:bg-pink-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={12} /> Read: GET Balance
                </button>
              </div>
            </div>
          )}

          {scenario === 'EVENTUAL_CONSISTENCY' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Consistency Configuration
              </h4>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1.5 font-mono">
                  <span>Projection Sync Lag:</span>
                  <span className="text-purple-400 font-bold">
                    {(projectionDelay / 1000).toFixed(1)}s
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="5000"
                  step="500"
                  value={projectionDelay}
                  onChange={(e) => setProjectionDelay(Number(e.target.value))}
                  disabled={isRunning}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
              </div>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[11px] space-y-1 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500">Writes Committed:</span>
                  <span className="text-yellow-400 font-bold">${writeBalance}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Read Cache State:</span>
                  <span className="text-pink-400 font-bold">${readBalance}</span>
                </div>
                <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                  <span className="text-rose-500 font-bold flex items-center gap-1">
                    <ShieldAlert size={12} /> Stale Reads Flagged:
                  </span>
                  <span className="text-rose-400 font-semibold">{staleReads}</span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-[10px] text-slate-500 leading-relaxed italic">
                  Tip: Write +$50, then immediately click GET Balance multiple times before the
                  timer runs out!
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleWriteCommand(50)}
                    disabled={isRunning}
                    className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    Write: +$50
                  </button>
                  <button
                    onClick={handleReadQuery}
                    className="flex-1 bg-pink-500 hover:bg-pink-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1 cursor-pointer"
                  >
                    Query GET Balance
                  </button>
                </div>
              </div>
            </div>
          )}

          {scenario === 'SCALE_READ_MODEL' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Scale Out Read Layer
              </h4>
              <p className="text-[11px] text-slate-400">
                Scale NoSQL read view databases independently to handle heavy concurrent queries.
                Watch incoming queries load balance round-robin.
              </p>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Active Read Cache Replicas
                </label>
                <ClientTabs
                  tabs={[
                    { id: 1, label: 'Single Read DB' },
                    { id: 2, label: '2x DB Replicas (Scaled)' },
                  ]}
                  activeTab={numReplicas}
                  onTabChange={(n) => !isRunning && setNumReplicas(n)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                <div className="bg-slate-950 p-2 rounded border border-slate-800">
                  <span className="text-slate-500 block text-[9px] uppercase">Reads Served</span>
                  <span className="text-[var(--sb-accent-ink)] font-bold text-sm">
                    {queryCount}
                  </span>
                </div>
                <div className="bg-slate-950 p-2 rounded border border-slate-800">
                  <span className="text-slate-500 block text-[9px] uppercase">Next Target</span>
                  <span className="text-purple-400 font-bold text-sm">
                    Replica #{nextQueryTarget}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleWriteCommand(100)}
                  disabled={isRunning}
                  className="flex-1 border border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10 font-mono py-2 rounded text-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-30"
                >
                  Write update
                </button>
                <button
                  onClick={handleReadQuery}
                  className="flex-1 sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1 cursor-pointer"
                >
                  Fire Query Packet
                </button>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              disabled={isRunning}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Database State
            </button>
          </div>
        </div>

        {/* Live Event Logging */}
        <div className="flex-1 min-h-[180px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-52" />
        </div>
      </div>
    </div>
  );
}
