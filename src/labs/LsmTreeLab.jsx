import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  RefreshCw,
  Play,
  Send,
  Sliders,
  Database,
  Server,
  Cpu,
  Layers,
  GitMerge,
  FileCode,
  Trash,
} from 'lucide-react';

export default function LsmTreeLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'MEMTABLE_INGESTION' | 'MEMTABLE_FLUSH' | 'SSTABLE_COMPACTION'
  const [scenario, setScenario] = useState('MEMTABLE_INGESTION');
  const [isRunning, setIsRunning] = useState(false);

  // Storage Engine Structures States
  const [memtable, setMemtable] = useState([]); // Array of sorted { key, val } objects
  const [walLogsCount, setWalLogsCount] = useState(0);

  const [sstableL0, setSstableL0] = useState([]); // List of immutable L0 files, e.g. [{ id: 1, keys: [] }]
  const [sstableL1, setSstableL1] = useState([]); // List of immutable L1 files (compacted)

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'LSM-Tree storage engine active. Sorted MemTable skip-list allocated in RAM.',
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
    const isFlushing = isRunning && memtable.length === 0 && sstableL0.length > 0;

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Ingest Client',
          subLabel: 'High-frequency writes',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Volatile RAM MemTable
      {
        id: 'memtable_ram',
        type: 'server',
        data: {
          label: 'MemTable (RAM SkipList)',
          subLabel: `Size: ${memtable.length} / 3 keys • Sorted: [${memtable.map((k) => k.key + ':' + k.val).join(', ')}]`,
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 250, y: 190 },
      },
      // WAL Log
      {
        id: 'wal_disk',
        type: 'db',
        data: {
          label: 'WAL Journal',
          subLabel: `Size: ${walLogsCount} logs`,
          color: '#ec4899',
          isInteractive: true,
        },
        position: { x: 250, y: 50 },
      },
      // Flush service
      {
        id: 'flush_worker',
        type: 'service',
        data: {
          label: 'Flush Controller',
          subLabel: isFlushing ? '⚡ Freezing & Flushing... ⚙️' : 'Status: Waiting... 💤',
          color: '#10b981',
          isInteractive: true,
        },
        position: { x: 440, y: 190 },
      },
      // SSTable L0 on disk
      {
        id: 'sstable_l0',
        type: 'db',
        data: {
          label: 'SSTable L0 (Disk)',
          subLabel:
            sstableL0.length === 0 ? 'No files' : `Active Files: ${sstableL0.length} L0 SSTables`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 620, y: 90 },
      },
      // Compacted SSTable L1 on disk
      {
        id: 'sstable_l1',
        type: 'db',
        data: {
          label: 'SSTable L1 (Compacted)',
          subLabel: sstableL1.length === 0 ? 'No files' : `Active: compacted merged views`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 620, y: 290 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-ram',
        source: 'client_app',
        target: 'memtable_ram',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-ram-wal',
        source: 'memtable_ram',
        target: 'wal_disk',
        type: 'packetEdge',
        style: { stroke: '#ec4899' },
        data: { color: '#ec4899', packets: [] },
      },
      {
        id: 'e-ram-flush',
        source: 'memtable_ram',
        target: 'flush_worker',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },
      {
        id: 'e-flush-sstable',
        source: 'flush_worker',
        target: 'sstable_l0',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },

      // Compaction link
      {
        id: 'e-compaction-merge',
        source: 'sstable_l0',
        target: 'sstable_l1',
        type: 'packetEdge',
        style: { stroke: '#eab308', strokeDasharray: '4 4' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, memtable, sstableL0, sstableL1, walLogsCount, isRunning, setNodes, setEdges]);

  // Handle high-speed LSM write ingestion
  const handleIngestLSM = (key, val) => {
    if (isRunning || memtable.length >= 3) return;
    setIsRunning(true);

    addLog(`[Client] Submitting NoSQL write transaction: SET ${key} = ${val}`, 'read');
    updateNodeData('client_app', { subLabel: 'Ingesting...' });

    // Client -> MemTable RAM
    pushPacket('e-client-ram', '#22d3ee', false, () => {
      addLog(
        '[MemTable] Transaction received in RAM. Compiling sequential WAL backup...',
        'system'
      );
      updateNodeData('memtable_ram', { subLabel: 'Securing WAL...' });

      // MemTable -> WAL Disk
      pushPacket(
        'e-ram-wal',
        '#ec4899',
        false,
        () => {
          setWalLogsCount((prev) => prev + 1);
          addLog(
            `[WAL Log] Appended transaction "SET ${key}=${val}" sequentially on disk.`,
            'success'
          );

          // Append and sort in RAM memtable instantly!
          setMemtable((prev) => {
            // Add new element, then sort alphabetically by key
            const nextTable = [...prev, { key, val }];
            return nextTable.sort((a, b) => a.key.localeCompare(b.key));
          });

          addLog(
            `[MemTable] Inserted and sorted key-value inside SkipList: "${key}" = ${val}.`,
            'success'
          );

          pushPacket('e-client-ram', '#22d3ee', true, () => {
            addLog(
              '✅ Transaction completed in 1ms! (Written to RAM, guaranteed durable via WAL)',
              'success'
            );
            updateNodeData('client_app', { subLabel: 'High-frequency writes' });
            updateNodeData('memtable_ram', { subLabel: 'Ready' });
            setIsRunning(false);
          });
        },
        'WAL_APPEND'
      );
    });
  };

  // Freezes MemTable and Flushes to SSTable Level 0
  const handleFreezeAndFlush = () => {
    if (isRunning || memtable.length === 0) return;
    setIsRunning(true);

    addLog(
      '[MemTable Controller] MemTable full! Freezing SkipList and allocating empty write memory pool...',
      'write'
    );
    updateNodeData('memtable_ram', { subLabel: '❄️ FREEZING MEMTABLE... ❄️' });

    setTimeout(() => {
      addLog(
        '[Flush Worker] Freezing complete. Sequential flush of sorted keys to Level 0 SSTable file initiated.',
        'system'
      );

      // MemTable -> Flush Controller
      pushPacket(
        'e-ram-flush',
        '#10b981',
        false,
        () => {
          const frozenKeys = [...memtable];

          // Clear volatile MemTable and prune WAL
          setMemtable([]);
          setWalLogsCount(0);
          addLog(
            '[MemTable Controller] Memory flushed to buffer. Volatile WAL logs successfully pruned/cleared.',
            'success'
          );

          // Flush Controller -> SSTable L0
          const nextL0FileId = sstableL0.length + 1;
          pushPacket(
            'e-flush-sstable',
            '#eab308',
            false,
            () => {
              const newSSTable = { id: nextL0FileId, keys: frozenKeys };
              setSstableL0((prev) => [...prev, newSSTable]);

              addLog(
                `[SSTable Disk] Created immutable L0 SSTable file: 'sstable_l0_${nextL0FileId}.db' (Sorted Keys: [${frozenKeys.map((k) => k.key + ':' + k.val).join(', ')}])`,
                'success'
              );

              // Return success
              pushPacket('e-ram-flush', '#10b981', true, () => {
                updateNodeData('memtable_ram', { subLabel: 'MemTable (RAM SkipList)' });
                setIsRunning(false);
              });
            },
            `WRITE_SSTABLE_L0_${nextL0FileId}`
          );
        },
        'FLUSH'
      );
    }, 800);
  };

  // Run Merge-Sort SSTable Compaction
  const handleRunCompaction = () => {
    if (isRunning || sstableL0.length === 0) return;
    setIsRunning(true);

    addLog('[Compaction Engine] Starting Level 0 -> Level 1 Merge-Sort Compaction job...', 'write');

    // Gather all L0 keys
    const allL0Keys = sstableL0.flatMap((f) => f.keys);

    // Animate compaction edge
    pushPacket(
      'e-compaction-merge',
      '#eab308',
      false,
      () => {
        addLog(
          `[Compaction Engine] Sorting and merging ${allL0Keys.length} records. Bypassing duplicates and stale values.`,
          'system'
        );

        setTimeout(() => {
          // Resolve duplicates, keeping the last/newest key (e.g. merge keys map)
          const resolvedKeysMap = {};
          allL0Keys.forEach((item) => {
            resolvedKeysMap[item.key] = item.val;
          });

          // Convert back to sorted array
          const sortedCompactedKeys = Object.keys(resolvedKeysMap)
            .map((k) => ({
              key: k,
              val: resolvedKeysMap[k],
            }))
            .sort((a, b) => a.key.localeCompare(b.key));

          setSstableL1([{ id: 1, keys: sortedCompactedKeys }]);
          setSstableL0([]); // delete L0 files

          addLog(
            `[Compaction Engine] Compaction complete! Generated consolidated SSTable L1 file: 'sstable_l1_1.db' (Keys: [${sortedCompactedKeys.map((k) => k.key + ':' + k.val).join(', ')}]).`,
            'success'
          );
          addLog(
            '[SSTable Disk] Deleted stale Level 0 files to reclaim space and eliminate read amplification.',
            'success'
          );

          setIsRunning(false);
        }, 1500);
      },
      'COMPACTION_MERGE'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setMemtable([]);
    setWalLogsCount(0);
    setSstableL0([]);
    setSstableL1([]);
    setIsRunning(false);
    addLog('LSM-Tree storage engine reset.', 'system');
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
          <div className="text-cyan-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            LSM-Tree Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">In-Memory MemTable (Fast, Sorted)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-yellow-400 font-bold">Immutable SSTable files (Disk)</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <span>Compaction: Merges L0 files to L1 to reclaim space</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Database className="text-cyan-400" size={24} /> LSM-Tree Sync
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: WRITE-OPTIMIZED STORAGE ENGINE
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard relational databases write directly to scattered disk sectors, causing slow
          random I/O. <strong>Log-Structured Merge-tree (LSM-Tree)</strong> storage engines
          (Cassandra/RocksDB) solve this. Writes are cached and sorted instantly in RAM (
          <strong>MemTable</strong>), secured sequentially on disk via a WAL. When full, the sorted
          memory is flushed sequentially as an immutable <strong>SSTable</strong>. Background{' '}
          <strong>Compaction</strong> merges files.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. LSM Engine Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'MEMTABLE_INGESTION', label: 'MemTable Writes' },
                { id: 'MEMTABLE_FLUSH', label: 'MemTable Flush' },
                { id: 'SSTABLE_COMPACTION', label: 'Compaction Merge' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched LSM concept to: ${tab === 'MEMTABLE_INGESTION' ? 'MemTable SkipList Sorted Ingestions' : tab === 'MEMTABLE_FLUSH' ? 'Frozen MemTable SSTable Flushes' : 'Background SSTable Compaction Merge-Sorts'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'MEMTABLE_INGESTION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                In-Memory Sorted Ingestions
              </h4>
              <p className="text-[11px] text-slate-400">
                Submit out-of-order writes. Watch how the in-memory MemTable SkipList automatically
                re-sorts them alphabetically in RAM!
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">MemTable Buffers:</span>
                  <span className="text-purple-400 font-bold">{memtable.length} / 3 keys</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleIngestLSM('user_c', 30)}
                  disabled={isRunning || memtable.length >= 3}
                  className="flex-1 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-mono py-1.5 rounded text-xs cursor-pointer disabled:opacity-30"
                >
                  Write C=30
                </button>
                <button
                  onClick={() => handleIngestLSM('user_a', 10)}
                  disabled={isRunning || memtable.length >= 3}
                  className="flex-1 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-mono py-1.5 rounded text-xs cursor-pointer disabled:opacity-30"
                >
                  Write A=10
                </button>
                <button
                  onClick={() => handleIngestLSM('user_b', 20)}
                  disabled={isRunning || memtable.length >= 3}
                  className="flex-1 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-mono py-1.5 rounded text-xs cursor-pointer disabled:opacity-30"
                >
                  Write B=20
                </button>
              </div>

              {memtable.length >= 3 && (
                <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs text-yellow-400">
                  <span>MemTable is FULL (3/3 keys)!</span>
                  <button
                    onClick={handleFreezeAndFlush}
                    className="bg-yellow-500 hover:bg-yellow-400 text-black font-mono font-bold px-3 py-1 rounded cursor-pointer"
                  >
                    Flush to Disk
                  </button>
                </div>
              )}
            </div>
          )}

          {scenario === 'MEMTABLE_FLUSH' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                MemTable SSTable Flushes
              </h4>
              <p className="text-[11px] text-slate-400">
                Wipe the RAM buffers and write them to disk. See how the flush worker compiles the
                sorted memory into a new Level 0 immutable SSTable file.
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Uncommitted WAL size:</span>
                  <span className="text-pink-400 font-bold">{walLogsCount} logs</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Active L0 SSTables:</span>
                  <span className="text-yellow-400 font-bold">{sstableL0.length} files</span>
                </div>
              </div>

              <button
                onClick={handleFreezeAndFlush}
                disabled={isRunning || memtable.length === 0}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-30"
              >
                <RefreshCw size={12} className={isRunning ? 'animate-spin' : ''} /> Freeze & Flush
                MemTable
              </button>
            </div>
          )}

          {scenario === 'SSTABLE_COMPACTION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Merge-Sort Compaction
              </h4>
              <p className="text-[11px] text-slate-400">
                Over time, duplicated stale keys on Level 0 cause read amplification. Compaction
                merges Level 0 tables, discards old duplicates, and generates a single compacted
                Level 1 SSTable.
              </p>

              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono bg-slate-950 p-2.5 rounded border border-slate-800">
                <div>
                  <span className="text-slate-500 block uppercase">L0 Table Files</span>
                  <span className="text-yellow-400 font-bold">{sstableL0.length} files</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase">L1 Compacted</span>
                  <span className="text-emerald-400 font-bold">{sstableL1.length} files</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    // Inject 2 dummy L0 tables to trigger compaction demo!
                    setSstableL0([
                      {
                        id: 1,
                        keys: [
                          { key: 'user_a', val: 10 },
                          { key: 'user_c', val: 30 },
                        ],
                      },
                      {
                        id: 2,
                        keys: [
                          { key: 'user_b', val: 25 },
                          { key: 'user_c', val: 35 },
                        ],
                      },
                    ]);
                    addLog(
                      "[Disk Setup] Injected 2x Level 0 SSTables with duplicate 'user_c' keys.",
                      'system'
                    );
                  }}
                  disabled={isRunning || sstableL0.length > 0}
                  className="flex-1 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-mono py-1.5 rounded text-xs cursor-pointer disabled:opacity-30"
                >
                  Setup L0 duplicates
                </button>
                <button
                  onClick={handleRunCompaction}
                  disabled={isRunning || sstableL0.length === 0}
                  className="flex-grow bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <GitMerge size={12} /> Run Compaction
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
              Reset LSM Storage Engine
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
