import React, { useCallback, useState, useRef, useEffect, useMemo } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import LabControlPanel from '../components/LabControlPanel';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Database, Zap, Search, Network, HelpCircle, Layers, Server } from 'lucide-react';

export default function ShardingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Sharding strategy state: 'RANGE' | 'HASH' | 'DIRECTORY'
  const [strategy, setStrategy] = useState('RANGE');
  const [isSending, setIsSending] = useState(false);

  // Form Inputs
  const [userId, setUserId] = useState('5');
  const [userName, setUserName] = useState('Alice');

  // Databases Shard states
  const [shards, setShards] = useState({
    shard_0: [
      { id: 3, name: 'Alex' },
      { id: 8, name: 'Amy' },
    ],
    shard_1: [
      { id: 12, name: 'Bob' },
      { id: 18, name: 'Bella' },
    ],
    shard_2: [
      { id: 24, name: 'Charlie' },
      { id: 29, name: 'Chris' },
    ],
  });

  // Directory lookup cache for DIRECTORY strategy
  const [directoryLookup, setDirectoryLookup] = useState({
    Alex: 'Shard A',
    Amy: 'Shard A',
    Bob: 'Shard B',
    Bella: 'Shard B',
    Charlie: 'Shard C',
    Chris: 'Shard C',
  });

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Sharding and Partitioning simulator active. Select a strategy above.',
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

  // Animation Loop for packets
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

  // Handle Shard selection logic based on strategy
  const getTargetShard = useCallback(
    (id, name) => {
      const numericId = parseInt(id, 10) || 0;

      if (strategy === 'RANGE') {
        // Range limits: Shard 0 (1-10), Shard 1 (11-20), Shard 2 (21+)
        if (numericId <= 10) return { key: 'shard_0', label: 'Shard A (ID: 1-10)' };
        if (numericId <= 20) return { key: 'shard_1', label: 'Shard B (ID: 11-20)' };
        return { key: 'shard_2', label: 'Shard C (ID: 21-30)' };
      }

      if (strategy === 'HASH') {
        // Modulo strategy: Shard = ID % 3
        const remainder = numericId % 3;
        if (remainder === 0) return { key: 'shard_0', label: 'Shard A (Hash Mod 0)' };
        if (remainder === 1) return { key: 'shard_1', label: 'Shard B (Hash Mod 1)' };
        return { key: 'shard_2', label: 'Shard C (Hash Mod 2)' };
      }

      if (strategy === 'DIRECTORY') {
        // Look up target based on name lookup table
        const mapped = directoryLookup[name];
        if (mapped === 'Shard A') return { key: 'shard_0', label: 'Shard A (Directory Map)' };
        if (mapped === 'Shard B') return { key: 'shard_1', label: 'Shard B (Directory Map)' };
        if (mapped === 'Shard C') return { key: 'shard_2', label: 'Shard C (Directory Map)' };

        // Default fallback / round robin for unknown names
        const chosenIdx = numericId % 3;
        const key = chosenIdx === 0 ? 'shard_0' : chosenIdx === 1 ? 'shard_1' : 'shard_2';
        const label = chosenIdx === 0 ? 'Shard A' : chosenIdx === 1 ? 'Shard B' : 'Shard C';
        return { key, label: `${label} (Dynamic Assignment)` };
      }

      return { key: 'shard_0', label: 'Shard A' };
    },
    [strategy, directoryLookup]
  );

  // Push packets onto canvas edges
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

  // Set up React Flow nodes layout
  useEffect(() => {
    const isDir = strategy === 'DIRECTORY';

    const layoutNodes = [
      {
        id: 'client',
        type: 'client',
        data: {
          label: 'Client App',
          subLabel: `ID: ${userId} | Name: "${userName}"`,
          color: '#0ff',
          isInteractive: true,
        },
        position: { x: 50, y: 220 },
      },
      {
        id: 'router',
        type: 'proxy',
        data: {
          label: 'API Gateway',
          subLabel: isDir ? 'Query Router + Cache' : 'Hash / Range Router',
          color: '#10b981',
          isInteractive: true,
          size: 100,
        },
        position: { x: 300, y: 220 },
      },
      {
        id: 'shard_0',
        type: 'replicaDb',
        data: {
          label: 'Shard A',
          subLabel: `Rows: ${shards.shard_0.length} records`,
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 600, y: 80 },
      },
      {
        id: 'shard_1',
        type: 'replicaDb',
        data: {
          label: 'Shard B',
          subLabel: `Rows: ${shards.shard_1.length} records`,
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 600, y: 220 },
      },
      {
        id: 'shard_2',
        type: 'replicaDb',
        data: {
          label: 'Shard C',
          subLabel: `Rows: ${shards.shard_2.length} records`,
          color: '#f97316',
          isInteractive: true,
        },
        position: { x: 600, y: 360 },
      },
    ];

    if (isDir) {
      // Add a directory mapping database node for visual hops!
      layoutNodes.push({
        id: 'dir_db',
        type: 'database',
        data: {
          label: 'Directory DB',
          subLabel: 'Metadata Map',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 300, y: 60 },
      });
    }

    setNodes(layoutNodes);
  }, [strategy, userId, userName, shards, setNodes]);

  // Set up React Flow edges
  useEffect(() => {
    const baseEdges = [
      {
        id: 'e-client-router',
        source: 'client',
        target: 'router',
        type: 'packetEdge',
        data: { color: '#0ff', packets: [] },
      },
      {
        id: 'e-router-shard_0',
        source: 'router',
        target: 'shard_0',
        type: 'packetEdge',
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-router-shard_1',
        source: 'router',
        target: 'shard_1',
        type: 'packetEdge',
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-router-shard_2',
        source: 'router',
        target: 'shard_2',
        type: 'packetEdge',
        data: { color: '#f97316', packets: [] },
      },
    ];

    if (strategy === 'DIRECTORY') {
      baseEdges.push({
        id: 'e-router-dir',
        source: 'router',
        target: 'dir_db',
        type: 'packetEdge',
        data: { color: '#eab308', packets: [] },
      });
    }

    setEdges(baseEdges);
  }, [strategy, setEdges]);

  // Simulate inserting/writing a record
  const handleInsertRecord = () => {
    if (isSending) return;
    setIsSending(true);

    const numericId = parseInt(userId, 10);
    if (!numericId || numericId <= 0 || numericId > 30) {
      addLog(`❌ Insert failed! Please enter a valid ID between 1 and 30.`, 'error');
      setIsSending(false);
      return;
    }
    if (!userName.trim()) {
      addLog(`❌ Insert failed! Name cannot be empty.`, 'error');
      setIsSending(false);
      return;
    }

    const { key: targetShardKey, label: targetShardLabel } = getTargetShard(userId, userName);
    addLog(`Client sending Write request: { id: ${userId}, name: "${userName}" }`, 'write');

    // 1. Client -> Router
    pushPacket(
      'e-client-router',
      '#0ff',
      false,
      () => {
        // If Directory strategy, we must fetch the metadata map first! (Visual 1 hop overhead)
        if (strategy === 'DIRECTORY') {
          addLog(
            `Query Router fetching metadata map from Directory DB to resolve Shard Key.`,
            'replicate'
          );

          pushPacket('e-router-dir', '#eab308', false, () => {
            addLog(
              `Directory DB returned mapping: Name "${userName}" -> Shard ${targetShardKey === 'shard_0' ? 'A' : targetShardKey === 'shard_1' ? 'B' : 'C'}.`,
              'success'
            );

            pushPacket('e-router-dir', '#eab308', true, () => {
              // Send mapping solved -> now forward to the correct Shard
              forwardWriteToShard(targetShardKey, targetShardLabel);
            });
          });
        } else {
          // Range & Hash resolve keys locally in memory! Faster writes!
          addLog(
            `Query Router resolved Shard locally via ${strategy === 'RANGE' ? 'Range boundaries' : 'Modulo arithmetic'}: targeting ${targetShardLabel}`,
            'replicate'
          );
          forwardWriteToShard(targetShardKey, targetShardLabel);
        }
      },
      `INSERT {id:${userId}}`
    );
  };

  const forwardWriteToShard = (targetShardKey, targetShardLabel) => {
    // 2. Router -> Shard DB
    pushPacket(
      `e-router-${targetShardKey}`,
      '#10b981',
      false,
      () => {
        // Insert Record locally on the Shard!
        setShards((prev) => {
          const shardList = prev[targetShardKey];
          // Check if ID already exists on this shard to avoid duplicates
          if (shardList.some((r) => r.id === parseInt(userId, 10))) {
            addLog(`Note: ID ${userId} already exists in database. Updating record.`, 'system');
            return {
              ...prev,
              [targetShardKey]: shardList.map((r) =>
                r.id === parseInt(userId, 10) ? { id: r.id, name: userName } : r
              ),
            };
          }
          return {
            ...prev,
            [targetShardKey]: [...shardList, { id: parseInt(userId, 10), name: userName }].sort(
              (a, b) => a.id - b.id
            ),
          };
        });

        // Update Directory table if it's dynamic
        if (strategy === 'DIRECTORY') {
          setDirectoryLookup((prev) => ({
            ...prev,
            [userName]:
              targetShardKey === 'shard_0'
                ? 'Shard A'
                : targetShardKey === 'shard_1'
                  ? 'Shard B'
                  : 'Shard C',
          }));
        }

        addLog(`✅ Write successfully committed inside target DB ${targetShardLabel}!`, 'success');

        // 3. Ack back Shard -> Router -> Client
        pushPacket(
          `e-router-${targetShardKey}`,
          '#10b981',
          true,
          () => {
            pushPacket(
              'e-client-router',
              '#10b981',
              true,
              () => {
                addLog(
                  `🎉 Insert completed! Client acknowledged successful transaction.`,
                  'success'
                );
                setIsSending(false);
              },
              'Success'
            );
          },
          'ACK'
        );
      },
      `Commit {id:${userId}}`
    );
  };

  // Simulate Scatter-Gather cross-shard query
  const handleScatterGather = () => {
    if (isSending) return;
    setIsSending(true);

    addLog(`Client initiated scatter-gather cross-shard scan: SELECT * FROM users;`, 'read');

    // 1. Client -> Router
    pushPacket(
      'e-client-router',
      '#0ff',
      false,
      () => {
        addLog(
          `⚠️ Expensive Query! Router must scan ALL shards to gather full database results. Sending queries in parallel...`,
          'replicate'
        );

        let acks = 0;
        const totalShards = 3;
        const gatheredResults = [];

        // 2. Router -> All Shards in parallel!
        const shardKeys = ['shard_0', 'shard_1', 'shard_2'];
        shardKeys.forEach((shard) => {
          pushPacket(
            `e-router-${shard}`,
            '#a855f7',
            false,
            () => {
              const count = shards[shard].length;
              gatheredResults.push(...shards[shard]);
              addLog(
                `Shard ${shard === 'shard_0' ? 'A' : shard === 'shard_1' ? 'B' : 'C'} completed local table scan (${count} rows found). Returning rows.`,
                'replicate'
              );

              pushPacket(
                `e-router-${shard}`,
                '#a855f7',
                true,
                () => {
                  acks++;
                  if (acks === totalShards) {
                    addLog(
                      `Router merged scatter-gather chunks. Merged ${gatheredResults.length} total rows. Returning dataset to client.`,
                      'success'
                    );

                    // 3. Router back to Client with merged data
                    pushPacket(
                      'e-client-router',
                      '#10b981',
                      true,
                      () => {
                        addLog(
                          `🎉 Read successful! Client received full dataset of ${gatheredResults.length} users.`,
                          'success'
                        );
                        setIsSending(false);
                      },
                      `Data: ${gatheredResults.length} rows`
                    );
                  }
                },
                'Data Stream'
              );
            },
            'SCAN'
          );
        });
      },
      'SELECT *'
    );
  };

  // Reset/Seed Shards
  const handleResetShards = () => {
    if (isSending) return;
    setShards({
      shard_0: [
        { id: 3, name: 'Alex' },
        { id: 8, name: 'Amy' },
      ],
      shard_1: [
        { id: 12, name: 'Bob' },
        { id: 18, name: 'Bella' },
      ],
      shard_2: [
        { id: 24, name: 'Charlie' },
        { id: 29, name: 'Chris' },
      ],
    });
    setDirectoryLookup({
      Alex: 'Shard A',
      Amy: 'Shard A',
      Bob: 'Shard B',
      Bella: 'Shard B',
      Charlie: 'Shard C',
      Chris: 'Shard C',
    });
    addLog('Simulator reset and seeded with default data.', 'system');
  };

  const randomizeInputs = () => {
    const names = [
      'David',
      'Daniel',
      'Diana',
      'Emma',
      'Ethan',
      'Eric',
      'Frank',
      'Fiona',
      'Grace',
      'George',
      'Harry',
      'Helen',
    ];
    const randomName = names[Math.floor(Math.random() * names.length)];
    const randomId = Math.floor(Math.random() * 30) + 1;
    setUserId(randomId.toString());
    setUserName(randomName);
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
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>

        {/* Range boundary overlay indicators */}
        {strategy === 'RANGE' && (
          <div className="absolute top-4 left-4 bg-[#0a0f1e]/90 border border-purple-500/20 rounded p-3 text-xs space-y-1.5 z-10 font-mono">
            <div className="text-purple-400 font-bold uppercase tracking-wider text-[10px] mb-1">
              Range Partition Rules
            </div>
            <div>📂 Shard A: User ID 1 to 10</div>
            <div>📂 Shard B: User ID 11 to 20</div>
            <div>📂 Shard C: User ID 21 to 30</div>
          </div>
        )}

        {/* Modulo indicators */}
        {strategy === 'HASH' && (
          <div className="absolute top-4 left-4 bg-[#0a0f1e]/90 border border-cyan-500/20 rounded p-3 text-xs space-y-1.5 z-10 font-mono">
            <div className="text-cyan-400 font-bold uppercase tracking-wider text-[10px] mb-1">
              Hash Sharding Rules
            </div>
            <div>🧮 Shard Formula: ID % 3</div>
            <div>📂 Remainder 0: Shard A</div>
            <div>📂 Remainder 1: Shard B</div>
            <div>📂 Remainder 2: Shard C</div>
          </div>
        )}
      </div>

      {/* 2. Educational & Control Panel */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Network className="text-purple-400" size={24} /> Sharding & Partitioning
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-purple-500/70 uppercase font-black mb-4">
          CONCEPT: DATA DISTRIBUTION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Sharding partitions database rows horizontally across multiple independent physical
          machines. This scales out write throughput and storage capacity beyond the limits of a
          single server.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          {/* Strategy Selector (using central ClientTabs) */}
          <div className="space-y-2">
            <span className="text-slate-500 font-bold text-xs uppercase tracking-wider block font-mono">
              Select Sharding Strategy
            </span>
            <ClientTabs
              tabs={[
                { id: 'RANGE', label: 'Range-Based' },
                { id: 'HASH', label: 'Hash-Based' },
                { id: 'DIRECTORY', label: 'Directory Map' },
              ]}
              activeTab={strategy}
              onTabChange={(tabId) => {
                if (!isSending) {
                  setStrategy(tabId);
                  addLog(`Switched sharding strategy to: ${tabId}-Based.`, 'system');
                }
              }}
            />
          </div>

          {/* Explanation Text */}
          <div className="bg-slate-900/40 p-3 rounded border border-slate-800 text-[10px] text-slate-400 leading-relaxed font-mono">
            {strategy === 'RANGE' && (
              <span>
                <b>Range Sharding</b> routes rows using value ranges of the key.
                <b className="text-yellow-400"> Pros:</b> Simple to query ranges.
                <b className="text-red-400"> Cons:</b> Sequential keys (e.g. autoincrement IDs)
                create heavy hotspots on the latest shard!
              </span>
            )}
            {strategy === 'HASH' && (
              <span>
                <b>Hash Sharding</b> runs a hash function on the key and uses modulo to select the
                shard.
                <b className="text-yellow-400"> Pros:</b> Highly uniform distribution of writes.
                <b className="text-red-400"> Cons:</b> Range queries require scanning all shards.
                Adding shards triggers major rehashing.
              </span>
            )}
            {strategy === 'DIRECTORY' && (
              <span>
                <b>Directory Sharding</b> queries an external metadata server holding exact Shard
                mappings.
                <b className="text-yellow-400"> Pros:</b> Highly flexible, handles arbitrary
                mappings easily.
                <b className="text-red-400"> Cons:</b> Double network-hop latency penalty, directory
                lookup server becomes a single point of failure.
              </span>
            )}
          </div>

          {/* Insert Record form */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-cyan-400 font-bold text-xs uppercase tracking-wider font-mono">
              <Zap size={14} /> Insert New Record
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[9px] text-slate-500 uppercase tracking-widest font-bold mb-1 block font-mono">
                  User ID (1-30)
                </label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="w-full bg-black border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-[9px] text-slate-500 uppercase tracking-widest font-bold mb-1 block font-mono">
                  User Name
                </label>
                <input
                  type="text"
                  maxLength={10}
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full bg-black border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={randomizeInputs}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs py-2 px-3 rounded transition-colors cursor-pointer"
                title="Randomize record details"
              >
                🎲 Random
              </button>

              <button
                onClick={handleInsertRecord}
                disabled={isSending}
                className="flex-1 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold py-2 rounded transition-all shadow-[0_0_10px_rgba(6,182,212,0.15)] hover:shadow-[0_0_15px_rgba(6,182,212,0.3)] cursor-pointer"
              >
                {isSending ? 'Sending Packet...' : 'Write to Sharded DB'}
              </button>
            </div>
          </div>

          {/* Scatter gather queries */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-purple-400 font-bold text-xs uppercase tracking-wider font-mono">
              <Search size={14} /> Cross-Shard Scans
            </div>

            <p className="text-[10px] text-slate-400 leading-normal">
              Queries without the Shard Key (like selecting all users) force the Router to issue a
              slow <b>Scatter-Gather</b> query to scan every single database node.
            </p>

            <button
              onClick={handleScatterGather}
              disabled={isSending}
              className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold py-2 rounded transition-all shadow-[0_0_10px_rgba(168,85,247,0.15)] hover:shadow-[0_0_15px_rgba(168,85,247,0.3)] cursor-pointer"
            >
              Execute Scatter-Gather Scan
            </button>
          </div>

          {/* Shard Content Inspector Grid */}
          <div className="bg-slate-900/40 border border-slate-800 rounded p-4 space-y-3">
            <div className="text-slate-400 font-bold text-[11px] uppercase tracking-wider flex items-center gap-1 font-mono">
              <Layers size={14} /> Shard Database Contents
            </div>

            <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
              {/* Shard A */}
              <div className="bg-slate-950/80 p-2.5 border border-purple-500/20 rounded">
                <div className="text-purple-400 font-bold text-center border-b border-slate-900 pb-1 mb-1.5 uppercase">
                  Shard A
                </div>
                <div className="space-y-1 h-24 overflow-y-auto custom-scrollbar [&>*]:shrink-0">
                  {shards.shard_0.length === 0 ? (
                    <div className="text-slate-600 italic text-[9px] text-center pt-4">empty</div>
                  ) : (
                    shards.shard_0.map((r) => (
                      <div
                        key={r.id}
                        className="text-slate-300 flex justify-between bg-purple-900/10 px-1 py-0.5 rounded border border-purple-500/10"
                      >
                        <span className="text-purple-300 font-bold">{r.id}</span>
                        <span className="truncate max-w-[40px]">{r.name}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Shard B */}
              <div className="bg-slate-950/80 p-2.5 border border-blue-500/20 rounded">
                <div className="text-blue-400 font-bold text-center border-b border-slate-900 pb-1 mb-1.5 uppercase">
                  Shard B
                </div>
                <div className="space-y-1 h-24 overflow-y-auto custom-scrollbar [&>*]:shrink-0">
                  {shards.shard_1.length === 0 ? (
                    <div className="text-slate-600 italic text-[9px] text-center pt-4">empty</div>
                  ) : (
                    shards.shard_1.map((r) => (
                      <div
                        key={r.id}
                        className="text-slate-300 flex justify-between bg-blue-900/10 px-1 py-0.5 rounded border border-blue-500/10"
                      >
                        <span className="text-blue-300 font-bold">{r.id}</span>
                        <span className="truncate max-w-[40px]">{r.name}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Shard C */}
              <div className="bg-slate-950/80 p-2.5 border border-orange-500/20 rounded">
                <div className="text-orange-400 font-bold text-center border-b border-slate-900 pb-1 mb-1.5 uppercase">
                  Shard C
                </div>
                <div className="space-y-1 h-24 overflow-y-auto custom-scrollbar [&>*]:shrink-0">
                  {shards.shard_2.length === 0 ? (
                    <div className="text-slate-600 italic text-[9px] text-center pt-4">empty</div>
                  ) : (
                    shards.shard_2.map((r) => (
                      <div
                        key={r.id}
                        className="text-slate-300 flex justify-between bg-orange-900/10 px-1 py-0.5 rounded border border-orange-500/10"
                      >
                        <span className="text-orange-300 font-bold">{r.id}</span>
                        <span className="truncate max-w-[40px]">{r.name}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Directory Lookup table inspector */}
          {strategy === 'DIRECTORY' && (
            <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-2">
              <div className="text-yellow-400 font-bold text-[11px] uppercase tracking-wider font-mono">
                🗂️ Metadata Lookup Table (Directory DB)
              </div>
              <div className="max-h-24 overflow-y-auto custom-scrollbar border border-slate-800 rounded p-2 bg-black/40 text-[9px] font-mono grid grid-cols-2 gap-x-4 gap-y-1">
                {Object.keys(directoryLookup).map((name) => (
                  <div key={name} className="flex justify-between border-b border-slate-900 py-0.5">
                    <span className="text-slate-400">"{name}"</span>
                    <span className="text-yellow-500 font-bold">{directoryLookup[name]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Real-time System Event Terminal */}
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />

          <button
            onClick={handleResetShards}
            disabled={isSending}
            className="w-full py-2 border border-slate-700 text-slate-400 text-[10px] font-mono rounded hover:bg-slate-850 hover:text-white transition-colors cursor-pointer"
          >
            Reset Databases Shards
          </button>
        </div>
      </div>
    </div>
  );
}
