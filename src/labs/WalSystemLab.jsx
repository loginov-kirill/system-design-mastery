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
  ShieldCheck,
  HelpCircle,
  Flame,
  Activity,
} from 'lucide-react';

export default function WalSystemLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'WAL_COMMIT' | 'CRASH_RECOVERY' | 'NO_WAL_COMPARISON'
  const [scenario, setScenario] = useState('WAL_COMMIT');
  const [isRunning, setIsRunning] = useState(false);

  // Database System States
  const [walLogs, setWalLogs] = useState([
    { id: 101, query: 'SET balance = 100', status: 'COMMITTED' },
  ]);
  const [ramBufferVal, setRamBufferVal] = useState(100);
  const [ramStatus, setRamStatus] = useState('CLEAN'); // 'CLEAN' | 'DIRTY' | 'CRASHED'
  const [diskTablespaceVal, setDiskTablespaceVal] = useState(100);

  // Recovery Engine States
  const [isDbCrashed, setIsDbCrashed] = useState(false);
  const [recoveryStep, setRecoveryStep] = useState(null); // 'idle' | 'reading_log' | 'replaying' | 'recovered'

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Write-Ahead Logging (WAL) engine online. Storage engine buffer pool active.',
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
    const isNoWalMode = scenario === 'NO_WAL_COMPARISON';

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Client Connection',
          subLabel: 'Triggering transactions',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 40, y: 190 },
      },
      // In-Memory Buffer Pool
      {
        id: 'buffer_pool',
        type: 'server',
        data: {
          label: 'RAM Buffer Pool',
          subLabel: isDbCrashed
            ? 'OFFLINE (Memory Wiped) ❌'
            : `Cache: ${ramBufferVal} [${ramStatus}]`,
          color: isDbCrashed ? '#f43f5e' : ramStatus === 'DIRTY' ? '#eab308' : '#a855f7',
          isCrashed: isDbCrashed,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Sequential WAL log (Disk)
      {
        id: 'wal_disk',
        type: 'db',
        data: {
          label: 'Sequential WAL.log',
          subLabel: isNoWalMode ? 'BYPASSED (No WAL Log)' : `Appended: ${walLogs.length} events`,
          color: isNoWalMode ? '#f43f5e' : '#ec4899',
          isInteractive: true,
        },
        position: { x: 560, y: 50 },
      },
      // Main Tablespace data file (Disk)
      {
        id: 'tablespace_disk',
        type: 'db',
        data: {
          label: 'Tablespace Files',
          subLabel: `Balance on disk: $${diskTablespaceVal}`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 560, y: 320 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-buffer',
        source: 'client_app',
        target: 'buffer_pool',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      // WAL Ingestion edge (Hidden in NO_WAL mode)
      {
        id: 'e-buffer-wal',
        source: 'buffer_pool',
        target: 'wal_disk',
        type: 'packetEdge',
        style: { stroke: '#ec4899', opacity: isNoWalMode ? 0.05 : 1 },
        data: { color: '#ec4899', packets: [] },
      },

      // Tablespace background flush
      {
        id: 'e-buffer-tablespace',
        source: 'buffer_pool',
        target: 'tablespace_disk',
        type: 'packetEdge',
        style: { stroke: '#eab308', strokeDasharray: '3 3' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    ramBufferVal,
    ramStatus,
    diskTablespaceVal,
    walLogs,
    isDbCrashed,
    setNodes,
    setEdges,
  ]);

  // Execute WAL-first Transaction Commit
  const handleWriteWAL = (newBalance) => {
    if (isRunning || isDbCrashed) return;
    setIsRunning(true);

    addLog(`[Client] Submitting transaction write: SET balance = ${newBalance}`, 'read');
    updateNodeData('client_app', { subLabel: 'Executing transaction...' });

    // Client -> Buffer Pool RAM
    pushPacket('e-client-buffer', '#22d3ee', false, () => {
      addLog(
        '[Buffer Pool] Transaction received in RAM. Compiling Write-Ahead sequential log packet...',
        'system'
      );
      updateNodeData('buffer_pool', { subLabel: 'Securing transaction...' });

      if (scenario === 'NO_WAL_COMPARISON') {
        // Direct tablespace flush (No WAL, slow random I/O write)
        addLog(
          '🚨 [Buffer Pool] NO WAL active! Must perform slow random disk tablespace write before confirming...',
          'error'
        );
        updateNodeData('buffer_pool', { subLabel: 'Waiting for random Disk seeking (150ms)...' });

        pushPacket(
          'e-buffer-tablespace',
          '#eab308',
          false,
          () => {
            setDiskTablespaceVal(newBalance);
            setRamBufferVal(newBalance);
            setRamStatus('CLEAN');
            addLog(
              `[Tablespace File] Successfully seeked disk sector and saved balance: $${newBalance} (Direct Disk sync completed).`,
              'success'
            );

            pushPacket(
              'e-client-buffer',
              '#22d3ee',
              true,
              () => {
                addLog(
                  `✅ Transaction committed. Write duration: 150ms (Slow random I/O).`,
                  'error'
                );
                updateNodeData('client_app', { subLabel: 'Transaction Confirmed' });
                setIsRunning(false);
              },
              '200 OK',
              0.012
            ); // slow speed for no WAL I/O representation
          },
          'RANDOM_DISK_IO',
          0.012
        );
        return;
      }

      // WAL-First Standard Path
      const nextVer = walLogs.length + 101;
      const newLog = { id: nextVer, query: `SET balance = ${newBalance}`, status: 'COMMITTED' };

      // Buffer Pool -> WAL Disk
      pushPacket(
        'e-buffer-wal',
        '#ec4899',
        false,
        () => {
          setWalLogs((prev) => [...prev, newLog]);
          addLog(
            `[WAL Journal] Sequential log appended: "${newLog.query}" (ID: ${nextVer}) flushed safely to disk.`,
            'success'
          );

          // Once WAL is secured, update RAM cache and respond to client instantly!
          setRamBufferVal(newBalance);
          setRamStatus('DIRTY');
          addLog(
            `[Buffer Pool] Updated in-memory balance cache to $${newBalance} (Marked Page as DIRTY). Transaction completed.`,
            'success'
          );

          pushPacket('e-client-buffer', '#22d3ee', true, () => {
            addLog(
              '✅ Transaction completed in 8ms (Fast sequential WAL flush). Serving client instantly!',
              'success'
            );
            updateNodeData('client_app', { subLabel: 'Transaction Confirmed' });
            setIsRunning(false);

            // Trigger asynchronous background lazy checkpoint tablespace flush
            triggerBackgroundCheckpoint(newBalance);
          });
        },
        'APPEND_WAL'
      );
    });

    const triggerBackgroundCheckpoint = (balanceVal) => {
      addLog(
        '[Buffer Pool] Scheduling background checkpointer to lazy-sync dirty pages...',
        'system'
      );

      setTimeout(() => {
        if (isDbCrashed) return; // abort checkpoint if crashed!

        addLog(
          '[Checkpointer] Active! Synchronizing RAM dirty pages down to slow tablespace files on disk.',
          'system'
        );

        pushPacket(
          'e-buffer-tablespace',
          '#eab308',
          false,
          () => {
            setDiskTablespaceVal(balanceVal);
            setRamStatus('CLEAN');
            addLog(
              `[Tablespace File] Checkpoint completed: Tablespace balance updated on disk to $${balanceVal}. Page marked CLEAN.`,
              'success'
            );
          },
          'LAZY_FLUSH'
        );
      }, 4000); // lazy checkpointer wait
    };
  };

  // Simulate abrupt server crash
  const handleServerCrash = () => {
    if (isRunning) return;
    setIsDbCrashed(true);
    setRamStatus('CRASHED');
    setRamBufferVal(0); // RAM is volatile, lost on power outage!
    addLog(
      '💥 [Failing Injector] Abrupt power outage! Server crashed. Volatile RAM Buffer pool completely wiped to $0.',
      'error'
    );
  };

  // Run WAL Redo Crash Recovery Sequence
  const handleRunRecovery = () => {
    if (!isDbCrashed || isRunning) return;
    setIsRunning(true);
    setRecoveryStep('READING_LOGS');

    addLog(
      '[Recovery Engine] Server booting up. Initializing WAL-based tablespace recovery sequence...',
      'write'
    );

    // Pull WAL logs
    pushPacket('e-buffer-wal', '#ec4899', true, () => {
      setRecoveryStep('REPLAYING');
      addLog(
        `[Recovery Engine] Found ${walLogs.length} committed logs inside append-only WAL ledger files.`,
        'system'
      );

      // Replay un-checkpointed commits
      let idx = 0;
      const processNextRedo = () => {
        if (idx >= walLogs.length) {
          addLog(
            '🎉 WAL Replay complete! Reconstituted memory dirty pages and forced disk checkpointer synchronization.',
            'success'
          );
          setDiskTablespaceVal(ramBufferVal);
          setRamStatus('CLEAN');
          setIsDbCrashed(false);
          setRecoveryStep(null);
          setIsRunning(false);
          return;
        }

        const log = walLogs[idx];
        const val = Number(log.query.split('= ')[1]);

        addLog(
          `[REDO Engine] Replaying WAL event #${log.id}: "${log.query}" (v${idx + 1})...`,
          'replicate'
        );
        setRamBufferVal(val);
        setRamStatus('DIRTY');

        pushPacket(
          'e-buffer-tablespace',
          '#eab308',
          false,
          () => {
            idx++;
            setTimeout(processNextRedo, 800);
          },
          'REDO'
        );
      };

      setTimeout(processNextRedo, 1000);
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setWalLogs([{ id: 101, query: 'SET balance = 100', status: 'COMMITTED' }]);
    setRamBufferVal(100);
    setDiskTablespaceVal(100);
    setRamStatus('CLEAN');
    setIsDbCrashed(false);
    setRecoveryStep(null);
    setIsRunning(false);
    addLog('Write-Ahead Logging storage engine database reset.', 'system');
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
            WAL Storage Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">Volatile RAM Buffer Cache (Volatile)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#ec4899] rounded-full inline-block" />
            <span className="text-pink-400 font-bold">Sequential Append-Only WAL log (Disk)</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <span>Lazy Checkpointing: Writes dirty buffers down to disk</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Database className="text-cyan-400" size={24} /> WAL Engine
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: WRITE-AHEAD LOGGING DURABILITY
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Flushing memory changes directly and randomly to tablespace disk blocks on every
          transactional write creates severe bottlenecks. <strong>Write-Ahead Logging (WAL)</strong>{' '}
          solves this by securing the change inside an append-only, sequential log (fastest I/O)
          before updating the volatile memory cache. A background checkpointer then lazy-flushes
          dirty memory pages to tablespace data files on disk asynchronously.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select WAL Pattern Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'WAL_COMMIT', label: 'Fast WAL Commit' },
                { id: 'CRASH_RECOVERY', label: 'Crash Recovery' },
                { id: 'NO_WAL_COMPARISON', label: 'No WAL Hazard' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning && !isDbCrashed) {
                  setScenario(tab);
                  addLog(
                    `Switched WAL scenario to: ${tab === 'WAL_COMMIT' ? 'Sequential WAL Commit & Lazy Flush' : tab === 'CRASH_RECOVERY' ? 'Abrupt Server Crash & Redo Recovery' : 'Non-WAL Direct Disk Access Hazard'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'WAL_COMMIT' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Secure Transaction
              </h4>
              <p className="text-[11px] text-slate-400 font-mono">
                Click to write a new balance value. Observe how the WAL is appended and RAM page
                turns yellow (DIRTY) before checkpointer lazy-syncs.
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => handleWriteWAL(150)}
                  disabled={isRunning || isDbCrashed}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send size={12} /> Set balance = $150
                </button>
                <button
                  onClick={() => handleWriteWAL(200)}
                  disabled={isRunning || isDbCrashed}
                  className="flex-1 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  Set balance = $200
                </button>
              </div>
            </div>
          )}

          {scenario === 'CRASH_RECOVERY' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Crash Recovery Diagnostics
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Perform a write transaction, then click crash before the lazy checkpointer runs.
                Volatile memory is wiped, but WAL logs survive. Click recovery to replay uncommitted
                records.
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1.5 mb-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Un-checkpointed Buffers:</span>
                  <span
                    className={
                      ramStatus === 'DIRTY' ? 'text-yellow-400 font-bold' : 'text-slate-500'
                    }
                  >
                    {ramStatus === 'DIRTY' ? 'DIRTY (Unsaved)' : 'CLEAN (Saved)'}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Flame size={12} className="text-rose-500" /> Database Power:
                  </span>
                  <span
                    className={
                      isDbCrashed
                        ? 'text-rose-500 font-bold animate-pulse'
                        : 'text-emerald-400 font-bold'
                    }
                  >
                    {isDbCrashed ? 'CRASHED (Offline)' : 'ONLINE'}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleWriteWAL(250)}
                  disabled={isRunning || isDbCrashed}
                  className="flex-grow border border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10 font-mono py-1.5 rounded text-xs cursor-pointer disabled:opacity-30"
                >
                  Write $250 (Dirty)
                </button>
                <button
                  onClick={handleServerCrash}
                  disabled={isRunning || isDbCrashed}
                  className="bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-mono text-xs px-3 py-1.5 rounded cursor-pointer"
                >
                  Force Crash Server
                </button>
              </div>

              {isDbCrashed && (
                <button
                  onClick={handleRunRecovery}
                  disabled={isRunning}
                  className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer mt-1"
                >
                  <RefreshCw size={12} className={recoveryStep ? 'animate-spin' : ''} /> Boot Server
                  & Run WAL Recovery
                </button>
              )}
            </div>
          )}

          {scenario === 'NO_WAL_COMPARISON' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Performance Degradation Comparison
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal">
                Bypassing WAL forces direct random page writes to tablespace data disk sectors on
                every transaction to meet durability, incurring massive seek latency bottlenecking.
              </p>

              <button
                onClick={() => handleWriteWAL(400)}
                disabled={isRunning}
                className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-mono text-xs py-2 rounded cursor-pointer disabled:opacity-50"
              >
                Trigger Direct Random Disk Write (No WAL)
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              disabled={isRunning}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Engine State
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
