import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Layers,
  Play,
  RefreshCw,
  Send,
  Sliders,
  Server,
  Cpu,
  Database,
  Activity,
  Flame,
} from 'lucide-react';

export default function SpaceBasedArchitectureLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'IMDG_NEAR_CACHE' | 'IMDG_SYNC_GRID' | 'MIRROR_ASYNC_PERSISTENCE'
  const [scenario, setScenario] = useState('IMDG_NEAR_CACHE');
  const [isRunning, setIsRunning] = useState(false);

  // Configuration States
  const [gridSyncDelay, setGridSyncDelay] = useState(100); // ms
  const [mirrorQueueSize, setMirrorQueueSize] = useState(0);
  const [isMirrorProcessing, setIsMirrorProcessing] = useState(false);

  // State Values
  const [pu1MemoryData, setPu1MemoryData] = useState([]);
  const [pu2MemoryData, setPu2MemoryData] = useState([]);
  const [dbData, setDbData] = useState([]);

  // Lifecycle States
  const [isPu1Crashed, setIsPu1Crashed] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Space-Based Grid online. Processing Units loaded with in-memory transaction engines.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const logIdCounter = useRef(0);
  const itemCounterRef = useRef(1);
  const requestRef = useRef();
  const mirrorQueueRef = useRef(0);
  const isMirrorProcessingRef = useRef(false);
  const surgeIntervalRef = useRef(null);
  const mirrorTimeoutRef = useRef(null);

  // Helper to append logs
  const addLog = useCallback((text, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs((prev) =>
      [{ id: logIdCounter.current++, text, type, timestamp }, ...prev].slice(0, 50)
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
    return () => {
      cancelAnimationFrame(requestRef.current);
      clearInterval(surgeIntervalRef.current);
      clearTimeout(mirrorTimeoutRef.current);
    };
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
          label: 'Web UI Client',
          subLabel: 'Transactional Orders',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Processing Unit 1
      {
        id: 'pu_1',
        type: 'server',
        data: {
          label: 'Processing Unit #1',
          subLabel: isPu1Crashed
            ? 'CRASHED (Offline) ❌'
            : `In-Memory Items: ${pu1MemoryData.length}`,
          color: isPu1Crashed ? '#f43f5e' : '#a855f7',
          isCrashed: isPu1Crashed,
          isInteractive: true,
        },
        position: { x: 260, y: 60 },
      },
      // Processing Unit 2
      {
        id: 'pu_2',
        type: 'server',
        data: {
          label: 'Processing Unit #2',
          subLabel: `In-Memory Items: ${pu2MemoryData.length}`,
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 260, y: 310 },
      },
      // Mirror Service
      {
        id: 'mirror_service',
        type: 'proxy',
        data: {
          label: 'Mirror Service',
          subLabel: `Write-Behind: ${mirrorQueueSize} records`,
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 530, y: 180 },
      },
      // Relational Database
      {
        id: 'central_db',
        type: 'db',
        data: {
          label: 'Central PostgreSQL',
          subLabel: `Disk Records: ${dbData.length}`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 780, y: 180 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-pu1',
        source: 'client_app',
        target: 'pu_1',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-client-pu2',
        source: 'client_app',
        target: 'pu_2',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      // Memory Grid Inter-Node Sync
      {
        id: 'e-pu1-pu2',
        source: 'pu_1',
        target: 'pu_2',
        type: 'packetEdge',
        style: { stroke: '#a855f7', strokeWidth: 3 },
        data: { color: '#a855f7', packets: [] },
      },

      // Async Write Behind Channels
      {
        id: 'e-pu1-mirror',
        source: 'pu_1',
        target: 'mirror_service',
        type: 'packetEdge',
        style: { stroke: '#10b981', strokeDasharray: '3 3' },
        data: { color: '#10b981', packets: [] },
      },
      {
        id: 'e-pu2-mirror',
        source: 'pu_2',
        target: 'mirror_service',
        type: 'packetEdge',
        style: { stroke: '#10b981', strokeDasharray: '3 3' },
        data: { color: '#10b981', packets: [] },
      },

      // Mirror persistence to DB
      {
        id: 'e-mirror-db',
        source: 'mirror_service',
        target: 'central_db',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    pu1MemoryData,
    pu2MemoryData,
    dbData,
    mirrorQueueSize,
    isPu1Crashed,
    setNodes,
    setEdges,
  ]);

  // Execute Space Based Transaction write
  const handleSpaceTransaction = (amountVal, isSurge = false) => {
    if (isRunning && !isSurge) return;
    setIsRunning(true);

    const isPu1Available = !isPu1Crashed;
    const targetPu = isPu1Available ? 'pu_1' : 'pu_2';
    const puLabel = isPu1Available ? 'Processing Unit #1' : 'Processing Unit #2';
    const clientEdge = isPu1Available ? 'e-client-pu1' : 'e-client-pu2';
    const mirrorEdge = isPu1Available ? 'e-pu1-mirror' : 'e-pu2-mirror';

    const newItemId = 'rec_' + itemCounterRef.current++;
    const newRecord = { id: newItemId, val: amountVal };

    addLog(`[Client] Submitting transaction to space: Buy Ticket (qty: ${amountVal})`, 'read');
    updateNodeData('client_app', { subLabel: 'Writing transaction...' });

    // Client -> PU
    pushPacket(
      clientEdge,
      '#22d3ee',
      false,
      () => {
        addLog(
          `[${puLabel}] Transaction written directly to local RAM cache (XAP IMDG Grid) in <1.2ms.`,
          'success'
        );

        // Add record to PU memory instantly and return response to client!
        if (isPu1Available) {
          setPu1MemoryData((prev) => [...prev, newRecord]);
        } else {
          setPu2MemoryData((prev) => [...prev, newRecord]);
        }

        // Return fast response to client instantly
        pushPacket(
          clientEdge,
          '#22d3ee',
          true,
          () => {
            addLog(
              '🎉 Success! Client received transaction confirmation in <2ms! (Database was completely bypassed)',
              'success'
            );
            updateNodeData('client_app', { subLabel: 'Transaction Confirmed' });
            setIsRunning(false);

            // TRIGGER ASYNCHRONOUS REPLICATION & MIRROR WRITES
            triggerBackgroundProcesses(targetPu, newRecord, mirrorEdge);
          },
          '201 OK'
        );
      },
      `BUY ${amountVal}`
    );

    const triggerBackgroundProcesses = (activePu, record, mirrorEdge) => {
      // 1. Asynchronous replication across Memory Grid
      addLog(`[IMDG Grid] Asynchronously replicating record across memory nodes...`, 'replicate');
      pushPacket(
        'e-pu1-pu2',
        '#a855f7',
        activePu === 'pu_2',
        () => {
          if (activePu === 'pu_1') {
            setPu2MemoryData((prev) => [...prev, record]);
          } else {
            setPu1MemoryData((prev) => [...prev, record]);
          }
          addLog(
            '[IMDG Grid] Real-time memory replication complete. PU #1 & PU #2 memories are synchronized.',
            'replicate'
          );
        },
        'SYNC_RAM'
      );

      // 2. Queue write-behind mirror service task
      addLog(`[${activePu.toUpperCase()}] Adding write task to background Mirror queue.`, 'system');

      pushPacket(
        mirrorEdge,
        '#10b981',
        false,
        () => {
          mirrorQueueRef.current += 1;
          setMirrorQueueSize(mirrorQueueRef.current);
          addLog('[Mirror Service] Transaction queued. Batch buffer updated.', 'system');

          // Process Mirror persistence asynchronously if not already running
          triggerMirrorPersistence();
        },
        'QUEUE_WRITE'
      );
    };
  };

  const triggerMirrorPersistence = () => {
    if (isMirrorProcessingRef.current) return;
    isMirrorProcessingRef.current = true;
    setIsMirrorProcessing(true);

    const processNextQueueItem = () => {
      if (mirrorQueueRef.current <= 0) {
        isMirrorProcessingRef.current = false;
        setIsMirrorProcessing(false);
        return;
      }

      mirrorQueueRef.current -= 1;
      setMirrorQueueSize(mirrorQueueRef.current);

      addLog(
        '[Mirror Service] Polling batch queue. Flushing records asynchronously to relational Database...',
        'system'
      );

      pushPacket(
        'e-mirror-db',
        '#eab308',
        false,
        () => {
          setDbData((prev) => [...prev, { id: Date.now() + Math.random() }]);
          addLog(
            '[Central DB] Disk insert committed successfully. Write-Behind loop completed.',
            'success'
          );

          mirrorTimeoutRef.current = setTimeout(() => {
            processNextQueueItem();
          }, 1200); // 1.2s delay between DB writes representing slower write paths
        },
        'INSERT_BATCH'
      );
    };

    mirrorTimeoutRef.current = setTimeout(processNextQueueItem, 1000);
  };

  // Simulate High Concurrency Surge
  const handleRunSurgeTest = () => {
    if (isRunning) return;
    addLog(
      '🚨 [Load Generator] Triggering high-velocity transactional surge: 8 rapid checkouts...',
      'write'
    );

    let triggered = 0;
    clearInterval(surgeIntervalRef.current);
    surgeIntervalRef.current = setInterval(() => {
      handleSpaceTransaction(1, true);
      triggered++;
      if (triggered >= 8) {
        clearInterval(surgeIntervalRef.current);
      }
    }, 200);
  };

  const handleCrashPu1 = () => {
    if (isRunning) return;
    const isOffline = !isPu1Crashed;
    setIsPu1Crashed(isOffline);

    if (isOffline) {
      setPu1MemoryData([]); // wipe RAM
      addLog(
        '💥 [Failing Injector] Processing Unit #1 crashed! Memory is completely wiped.',
        'error'
      );
    } else {
      addLog(
        '[Failing Injector] Processing Unit #1 restored. Connecting to IMDG replication grid...',
        'system'
      );

      // Auto synchronize memory from PU 2
      setTimeout(() => {
        setPu1MemoryData(pu2MemoryData);
        addLog(
          '[IMDG Grid] Active State recovery complete! PU #1 fully synchronized from PU #2 memory.',
          'success'
        );
      }, 1000);
    }
  };

  const handleReset = () => {
    clearInterval(surgeIntervalRef.current);
    clearTimeout(mirrorTimeoutRef.current);
    packetsRef.current = [];
    mirrorQueueRef.current = 0;
    isMirrorProcessingRef.current = false;
    setPu1MemoryData([]);
    setPu2MemoryData([]);
    setDbData([]);
    setMirrorQueueSize(0);
    setIsPu1Crashed(false);
    setIsRunning(false);
    setIsMirrorProcessing(false);
    addLog('Space-Based Grid cleared. Memory nodes empty.', 'system');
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
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            Space Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">Processing Unit (XAP Local IMDG RAM)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 border-t-2 border-dashed border-[#10b981] inline-block" />
            <span className="text-emerald-400">Asynchronous Write-Behind Channel</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-yellow-400">Persisted Disk Database Rows: {dbData.length}</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Space-Based
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: IN-MEMORY DATA GRID (IMDG) Bypassing
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard microservices use a centralized database for transactional writes, causing
          database thread exhaustion under high loads.{' '}
          <strong>Space-Based Architecture (SBA)</strong> eliminates the DB bottleneck entirely.
          Transactions execute inside <strong>In-Memory Data Grid (IMDG)</strong> processing units,
          while an asynchronous <strong>Mirror Service</strong> flushes records to disk in the
          background.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. SBA Concepts
            </h4>
            <ClientTabs
              tabs={[
                { id: 'IMDG_NEAR_CACHE', label: 'Write-Behind' },
                { id: 'IMDG_SYNC_GRID', label: 'Active Replication' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched SBA concept to: ${tab === 'IMDG_NEAR_CACHE' ? 'In-Memory Write-Behind Caching' : 'Active Multi-Master In-Memory Replication Grid'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'IMDG_NEAR_CACHE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Transactional writes
              </h4>
              <p className="text-[11px] text-slate-400">
                Trigger transactional purchases. See how the local PU memory handles them instantly,
                while the Mirror Service queues write-behind tasks to prevent DB overload.
              </p>

              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono bg-slate-950 p-2.5 rounded border border-slate-800">
                <div>
                  <span className="text-slate-500 block uppercase">Write-Behind Queue</span>
                  <span className="text-emerald-400 font-bold text-sm">
                    {mirrorQueueSize} items
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase">DB Rows Persisted</span>
                  <span className="text-yellow-400 font-bold text-sm">{dbData.length} records</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleSpaceTransaction(1)}
                  disabled={isRunning}
                  className="flex-grow sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send size={12} /> Buy 1x Ticket (Memory-Direct)
                </button>
                <button
                  onClick={handleRunSurgeTest}
                  disabled={isRunning}
                  className="bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 hover:bg-yellow-500/20 font-bold px-3 py-2 rounded text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Flame size={12} /> High-Load Surge
                </button>
              </div>
            </div>
          )}

          {scenario === 'IMDG_SYNC_GRID' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Fault Tolerance & Recovery
              </h4>
              <p className="text-[11px] text-slate-400">
                Submit writes, then crash PU #1. Transactions immediately route to PU #2 with zero
                data loss or database reads, because memory is synchronized.
              </p>

              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono bg-slate-950 p-2.5 rounded border border-slate-800">
                <div>
                  <span className="text-slate-500 block uppercase">PU 1 Cache Size</span>
                  <span className="text-purple-400 font-bold">{pu1MemoryData.length} records</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase">PU 2 Cache Size</span>
                  <span className="text-purple-400 font-bold">{pu2MemoryData.length} records</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleCrashPu1}
                  disabled={isRunning}
                  className={`flex-1 font-mono text-xs py-2 rounded cursor-pointer border transition-colors ${
                    isPu1Crashed
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {isPu1Crashed ? 'Restore & Sync PU 1' : 'Crash PU 1'}
                </button>
                <button
                  onClick={() => handleSpaceTransaction(1)}
                  disabled={isRunning}
                  className="flex-grow sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  Buy Ticket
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
              Reset Memory Grid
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
