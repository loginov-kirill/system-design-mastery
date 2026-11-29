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
} from 'lucide-react';

export default function ReadReplicaSyncLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'SYNC_REPLICATION' | 'ASYNC_REPLICATION' | 'SEMI_SYNC'
  const [scenario, setScenario] = useState('SYNC_REPLICATION');
  const [isRunning, setIsRunning] = useState(false);

  // Replication States
  const [primaryVal, setPrimaryVal] = useState(100);
  const [replica1Val, setReplica1Val] = useState(100);
  const [replica2Val, setReplica2Val] = useState(100);

  const [replicationLag, setReplicationLag] = useState(2000); // ms
  const [replica2Offline, setReplica2Offline] = useState(false);

  const [staleReadCount, setStaleReadCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Database Replication Engine online. Leader-Follower architecture initialized.',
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
    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Query Client App',
          subLabel: 'Read/Write operations',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Primary DB
      {
        id: 'primary_db',
        type: 'db',
        data: {
          label: 'Primary DB (Leader)',
          subLabel: `Write Balance: $${primaryVal}`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 250, y: 190 },
      },
      // Replica #1
      {
        id: 'replica_1',
        type: 'db',
        data: {
          label: 'Read Replica #1',
          subLabel: `Read Balance: $${replica1Val}`,
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 550, y: 60 },
      },
      // Replica #2
      {
        id: 'replica_2',
        type: 'db',
        data: {
          label: 'Read Replica #2',
          subLabel: replica2Offline ? 'OFFLINE (Crashed) ❌' : `Read Balance: $${replica2Val}`,
          color: replica2Offline ? '#f43f5e' : '#a855f7',
          isCrashed: replica2Offline,
          isInteractive: true,
        },
        position: { x: 550, y: 310 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-primary',
        source: 'client_app',
        target: 'primary_db',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },

      // Replication channels
      {
        id: 'e-primary-rep1',
        source: 'primary_db',
        target: 'replica_1',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-primary-rep2',
        source: 'primary_db',
        target: 'replica_2',
        type: 'packetEdge',
        style: { stroke: '#a855f7', opacity: replica2Offline ? 0.15 : 1 },
        data: { color: '#a855f7', packets: [] },
      },

      // Client query paths
      {
        id: 'e-client-rep1',
        source: 'client_app',
        target: 'replica_1',
        type: 'packetEdge',
        style: { stroke: '#22d3ee', strokeDasharray: '3 3' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-client-rep2',
        source: 'client_app',
        target: 'replica_2',
        type: 'packetEdge',
        style: { stroke: '#22d3ee', strokeDasharray: '3 3', opacity: replica2Offline ? 0.15 : 1 },
        data: { color: '#22d3ee', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, primaryVal, replica1Val, replica2Val, replica2Offline, setNodes, setEdges]);

  // Execute Replica Write Mutation Flow
  const handleWriteTransaction = (newVal) => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`[Client] Write requested: SET balance = ${newVal}`, 'read');
    updateNodeData('client_app', { subLabel: 'Sending write request...' });

    // Client -> Primary
    pushPacket('e-client-primary', '#eab308', false, () => {
      addLog(
        `[Primary Leader] Transaction received. Committing value $${newVal} locally.`,
        'system'
      );

      if (scenario === 'SYNC_REPLICATION') {
        // Synchronous Replication: waits for both ACKs
        updateNodeData('primary_db', { subLabel: 'Writing Locally & Replicating...' });
        addLog(
          '[Primary Leader] Sync mode: Broadcasting transaction to all replicas. Waiting for ACKs.',
          'system'
        );

        // Replica 1 write
        pushPacket('e-primary-rep1', '#a855f7', false, () => {
          setReplica1Val(newVal);
          addLog('[Replica 1] Sync commit successful. Replying ACK.', 'success');

          pushPacket(
            'e-primary-rep1',
            '#10b981',
            true,
            () => {
              checkSyncComplete();
            },
            'ACK'
          );
        });

        // Replica 2 write
        if (replica2Offline) {
          addLog(
            '❌ [Primary Leader] Write blocked! Replica #2 is offline. Transaction failed to meet synchronous consensus criteria.',
            'error'
          );
          setTimeout(() => {
            pushPacket(
              'e-client-primary',
              '#f43f5e',
              true,
              () => {
                addLog(
                  '❌ [Consensus Failed] Client received 500 server error. Write timed out due to Sync replica crash.',
                  'error'
                );
                updateNodeData('client_app', { subLabel: 'Write Failed (No consensus)' });
                setIsRunning(false);
              },
              '500 SYNC_OUTAGE'
            );
          }, 1500);
          return;
        }

        pushPacket('e-primary-rep2', '#a855f7', false, () => {
          setReplica2Val(newVal);
          addLog('[Replica 2] Sync commit successful. Replying ACK.', 'success');

          pushPacket(
            'e-primary-rep2',
            '#10b981',
            true,
            () => {
              checkSyncComplete();
            },
            'ACK'
          );
        });

        let ackCount = 0;
        const checkSyncComplete = () => {
          ackCount++;
          if (ackCount >= 2) {
            setPrimaryVal(newVal);
            addLog(
              '[Primary Leader] All sync replicas acknowledged. Committing globally.',
              'success'
            );

            pushPacket(
              'e-client-primary',
              '#eab308',
              true,
              () => {
                addLog(
                  '✅ Transaction committed synchronously across all nodes in 45ms.',
                  'success'
                );
                updateNodeData('client_app', { subLabel: 'Write Completed!' });
                setIsRunning(false);
              },
              '200 OK'
            );
          }
        };
      } else if (scenario === 'ASYNC_REPLICATION') {
        // Asynchronous Replication: responds instantly
        setPrimaryVal(newVal);
        addLog(
          '[Primary Leader] Async mode: Committed locally. Replying success instantly to client.',
          'success'
        );

        pushPacket(
          'e-client-primary',
          '#eab308',
          true,
          () => {
            addLog(
              '✅ Transaction committed instantly locally in 2ms. Client query is unblocked.',
              'success'
            );
            updateNodeData('client_app', { subLabel: 'Write Complete (Eventual Sync)' });
            setIsRunning(false);

            // Asynchronous replication delay trigger
            addLog(
              `[Primary Leader] Background thread: streaming WAL logs to replicas (Delay: ${replicationLag / 1000}s)...`,
              'system'
            );

            setTimeout(() => {
              pushPacket('e-primary-rep1', '#a855f7', false, () => {
                setReplica1Val(newVal);
                addLog(
                  `[Replica 1] Log synced asynchronously. Read Balance updated to $${newVal}.`,
                  'success'
                );
              });

              if (!replica2Offline) {
                pushPacket('e-primary-rep2', '#a855f7', false, () => {
                  setReplica2Val(newVal);
                  addLog(
                    `[Replica 2] Log synced asynchronously. Read Balance updated to $${newVal}.`,
                    'success'
                  );
                });
              }
            }, replicationLag);
          },
          '201 Created'
        );
      } else if (scenario === 'SEMI_SYNC') {
        // Semi-Synchronous: waits for only ONE replica ACK
        updateNodeData('primary_db', { subLabel: 'Replicating Semi-Sync...' });
        addLog(
          '[Primary Leader] Semi-Sync: Broadcasting to replicas. Waiting for at least 1 ACK.',
          'system'
        );

        let hasResponded = false;

        const handleSingleAck = (source) => {
          if (hasResponded) return;
          hasResponded = true;
          setPrimaryVal(newVal);
          addLog(
            `[Primary Leader] Received first ACK from ${source}. Confirming success to client.`,
            'success'
          );

          pushPacket(
            'e-client-primary',
            '#eab308',
            true,
            () => {
              addLog(
                '✅ Transaction committed in 12ms (Semi-Synchronous durability guaranteed on 1 replica).',
                'success'
              );
              updateNodeData('client_app', { subLabel: 'Write Completed!' });
              setIsRunning(false);

              // Replicate to other nodes asynchronously in the background
              if (source === 'Replica 1' && !replica2Offline) {
                setTimeout(() => {
                  pushPacket('e-primary-rep2', '#a855f7', false, () => {
                    setReplica2Val(newVal);
                    addLog('[Replica 2] Synced asynchronously in the background.', 'success');
                  });
                }, 1500);
              }
            },
            '200 OK'
          );
        };

        // Pull Replica 1
        pushPacket('e-primary-rep1', '#a855f7', false, () => {
          setReplica1Val(newVal);
          pushPacket(
            'e-primary-rep1',
            '#10b981',
            true,
            () => {
              handleSingleAck('Replica 1');
            },
            'ACK'
          );
        });

        // Pull Replica 2
        if (!replica2Offline) {
          pushPacket('e-primary-rep2', '#a855f7', false, () => {
            setReplica2Val(newVal);
            pushPacket(
              'e-primary-rep2',
              '#10b981',
              true,
              () => {
                handleSingleAck('Replica 2');
              },
              'ACK'
            );
          });
        }
      }
    });
  };

  // Execute Query Transaction (Query read replicas)
  const handleQueryReplica = () => {
    if (isRunning && scenario !== 'ASYNC_REPLICATION') return;

    addLog('[Client] Sending read query to replica: GET /balance', 'read');

    // Choose Replica 1 (Top path)
    pushPacket(
      'e-client-rep1',
      '#22d3ee',
      false,
      () => {
        const isStale = replica1Val < primaryVal;

        if (isStale) {
          setStaleReadCount((prev) => prev + 1);
          addLog(
            `⚠️ [Read Replica 1] STALE READ detected! Read: $${replica1Val}, but latest Primary state is $${primaryVal}.`,
            'error'
          );
        } else {
          addLog(`[Read Replica 1] Read hit: Returned balance $${replica1Val}.`, 'success');
        }

        pushPacket(
          'e-client-rep1',
          '#22d3ee',
          true,
          () => {
            addLog(
              `✅ Query completed. Balance read: $${replica1Val}.`,
              isStale ? 'error' : 'success'
            );
          },
          `$${replica1Val}`
        );
      },
      'GET /balance'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setPrimaryVal(100);
    setReplica1Val(100);
    setReplica2Val(100);
    setReplicationLag(2000);
    setReplica2Offline(false);
    setStaleReadCount(0);
    setIsRunning(false);
    addLog('Replication Sync simulation reset.', 'system');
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
            Replication Sync Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-slate-300">Primary DB (Leader / Writes)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-purple-400 font-bold">Read Replicas (Followers / Queries)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block" />
            <span className="text-rose-400 font-bold">Outage / Stale Reads flagged</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Replica Sync
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: LEADER-FOLLOWER REPLICATION SYNC
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Scaling databases requires splitting write traffic from query traffic.{' '}
          <strong>Leader-Follower replication</strong> directs all writes to a single{' '}
          <strong>Primary DB</strong> and queries to horizontal <strong>Read Replicas</strong>.
          Balancing this requires choosing between <strong>Synchronous</strong> replication
          (absolute consistency, but slow writes) and <strong>Asynchronous</strong> replication
          (instant writes, but risks stale reads).
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Replication Mode
            </h4>
            <ClientTabs
              tabs={[
                { id: 'SYNC_REPLICATION', label: 'Synchronous' },
                { id: 'ASYNC_REPLICATION', label: 'Asynchronous' },
                { id: 'SEMI_SYNC', label: 'Semi-Sync (Hybrid)' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched replication mode to: ${tab === 'SYNC_REPLICATION' ? 'Strict Synchronous replication' : tab === 'ASYNC_REPLICATION' ? 'High-Velocity Asynchronous replication' : 'Semi-Synchronous Hybrid replication'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'SYNC_REPLICATION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Strict Sync Consistency
              </h4>
              <p className="text-[11px] text-slate-400 mb-2">
                Under Sync mode, writes must wait for ALL replicas to ACK. Crash replica 2 and
                notice writes block completely to protect absolute data consistency.
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => setReplica2Offline((prev) => !prev)}
                  className={`w-full font-mono text-[10px] py-1.5 rounded cursor-pointer border transition-colors ${
                    replica2Offline
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {replica2Offline ? 'Restore Read Replica #2' : 'Crash Read Replica #2'}
                </button>
              </div>
            </div>
          )}

          {scenario === 'ASYNC_REPLICATION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Asynchronous Lag Configuration
              </h4>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1.5 font-mono">
                  <span>Replication Sync Delay:</span>
                  <span className="text-purple-400 font-bold">
                    {(replicationLag / 1000).toFixed(1)}s
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="5000"
                  step="500"
                  value={replicationLag}
                  onChange={(e) => setReplicationLag(Number(e.target.value))}
                  disabled={isRunning}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
              </div>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Primary Leader:</span>
                  <span className="text-yellow-400 font-bold">${primaryVal}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Replica 1 Cache:</span>
                  <span className="text-purple-400 font-bold">${replica1Val}</span>
                </div>
                <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                  <span className="text-rose-500 font-bold">Stale Reads Flagged:</span>
                  <span className="text-rose-400 font-black">{staleReadCount}</span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-[10px] text-slate-500 leading-normal italic">
                  Tip: Write +$50, then immediately click GET Balance multiple times before the sync
                  delay packet arrives!
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleWriteTransaction(150)}
                    disabled={isRunning}
                    className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    Write: $150
                  </button>
                  <button
                    onClick={handleQueryReplica}
                    className="flex-1 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Query GET Balance
                  </button>
                </div>
              </div>
            </div>
          )}

          {scenario === 'SEMI_SYNC' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Semi-Synchronous Hybrid
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Semi-Sync blocks writes until <strong>at least one</strong> replica acknowledges. If
                Replica 2 crashes, writes are unaffected. If both replicas crash, writes fail. This
                balances write availability and data durability!
              </p>
              <button
                onClick={() => setReplica2Offline((prev) => !prev)}
                className={`w-full font-mono text-[10px] py-1.5 rounded cursor-pointer border transition-colors ${
                  replica2Offline
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    : 'bg-red-500/10 border-red-500/20 text-red-500'
                }`}
              >
                {replica2Offline ? 'Restore Read Replica #2' : 'Crash Read Replica #2'}
              </button>
            </div>
          )}

          {scenario !== 'ASYNC_REPLICATION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                2. Commit Protocol Controls
              </h4>
              <div className="flex gap-2">
                <button
                  onClick={() => handleWriteTransaction(150)}
                  disabled={isRunning}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  Write $150
                </button>
                <button
                  onClick={handleQueryReplica}
                  disabled={isRunning}
                  className="flex-1 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  Query Replica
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
