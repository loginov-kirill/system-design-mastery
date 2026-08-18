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
  Flame,
  AlertTriangle,
  GitMerge,
} from 'lucide-react';

export default function MultiLeaderConflictLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'LWW_STRATEGY' | 'CRDT_COUNTER' | 'OT_MERGE'
  const [scenario, setScenario] = useState('LWW_STRATEGY');
  const [isRunning, setIsRunning] = useState(false);

  // Geographic Database State
  const [usLeaderVal, setUsLeaderVal] = useState('Apple');
  const [usTimestamp, setUsTimestamp] = useState('10:00:01.000');

  const [euLeaderVal, setEuLeaderVal] = useState('Banana');
  const [euTimestamp, setEuTimestamp] = useState('10:00:01.050'); // slightly ahead due to clock drift

  // CRDT PN Counter states
  const [usCounterDelta, setUsCounterDelta] = useState(0);
  const [euCounterDelta, setEuCounterDelta] = useState(0);
  const [baseLikesCount, setBaseLikesCount] = useState(100);

  // Final consolidated resolved state
  const [resolvedValue, setResolvedValue] = useState('');
  const [droppedDataWarning, setDroppedDataWarning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Multi-Leader Replication cluster active. Geographically separated databases ready for local writes.',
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
    const isCrdt = scenario === 'CRDT_COUNTER';
    const isOt = scenario === 'OT_MERGE';

    const layoutNodes = [
      {
        id: 'client_us',
        type: 'client',
        data: {
          label: 'Client US (East)',
          subLabel: 'Submitting US writes',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 60 },
      },
      {
        id: 'client_eu',
        type: 'client',
        data: {
          label: 'Client EU (West)',
          subLabel: 'Submitting EU writes',
          color: '#38bdf8',
          isInteractive: true,
        },
        position: { x: 30, y: 320 },
      },
      // US Leader
      {
        id: 'leader_us',
        type: 'db',
        data: {
          label: 'Primary Leader US',
          subLabel: isCrdt
            ? `Local Likes: ${baseLikesCount + usCounterDelta}`
            : isOt
              ? `Doc State: "${usLeaderVal}"`
              : `Val: "${usLeaderVal}" • TS: ${usTimestamp}`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 260, y: 60 },
      },
      // EU Leader
      {
        id: 'leader_eu',
        type: 'db',
        data: {
          label: 'Primary Leader EU',
          subLabel: isCrdt
            ? `Local Likes: ${baseLikesCount + euCounterDelta}`
            : isOt
              ? `Doc State: "${euLeaderVal}"`
              : `Val: "${euLeaderVal}" • TS: ${euTimestamp}`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 260, y: 320 },
      },
      // Cross-WAN replication backplane
      {
        id: 'wan_backplane',
        type: 'proxy',
        data: {
          label: 'Cross-WAN Sync',
          subLabel: 'State Exchange',
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 500, y: 190 },
      },
      // Conflict resolution engine
      {
        id: 'conflict_engine',
        type: 'server',
        data: {
          label: 'Conflict Resolver',
          subLabel: resolvedValue
            ? `Resolved: "${resolvedValue}"`
            : 'Status: Waiting for WAN sync... 💤',
          color: droppedDataWarning ? '#f43f5e' : '#a855f7',
          isInteractive: true,
        },
        position: { x: 740, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-clientus-leaderus',
        source: 'client_us',
        target: 'leader_us',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-clienteu-leadereu',
        source: 'client_eu',
        target: 'leader_eu',
        type: 'packetEdge',
        style: { stroke: '#38bdf8' },
        data: { color: '#38bdf8', packets: [] },
      },

      {
        id: 'e-us-wan',
        source: 'leader_us',
        target: 'wan_backplane',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-eu-wan',
        source: 'leader_eu',
        target: 'wan_backplane',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },

      {
        id: 'e-wan-engine',
        source: 'wan_backplane',
        target: 'conflict_engine',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    usLeaderVal,
    usTimestamp,
    euLeaderVal,
    euTimestamp,
    baseLikesCount,
    usCounterDelta,
    euCounterDelta,
    resolvedValue,
    droppedDataWarning,
    setNodes,
    setEdges,
  ]);

  // Execute WAN Sync Conflict Resolution
  const handleExecuteWANSync = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog('[WAN Backplane] Triggering asynchronous Cross-WAN replication sync...', 'system');
    updateNodeData('wan_backplane', { subLabel: 'Exchanging state logs...' });

    // Send packets from both Leaders to WAN Broker concurrently
    pushPacket(
      'e-us-wan',
      '#eab308',
      false,
      () => {
        addLog('[WAN Backplane] Received US state logs.', 'system');
      },
      'US_LOGS'
    );

    pushPacket(
      'e-eu-wan',
      '#eab308',
      false,
      () => {
        addLog('[WAN Backplane] Received EU state logs. Both datacenters connected.', 'system');

        // Forward merged log packets from WAN broker to conflict resolution engine
        pushPacket(
          'e-wan-engine',
          '#10b981',
          false,
          () => {
            addLog('[Conflict Resolver] Commencing conflict evaluation...', 'system');
            updateNodeData('conflict_engine', { subLabel: 'Analyzing mutations...' });

            if (scenario === 'LWW_STRATEGY') {
              // Last-Write-Wins (LWW) resolution
              // TS check: US (10:00:01.000) vs EU (10:00:01.050)
              const usTimeVal = Number(usTimestamp.split(':')[2]);
              const euTimeVal = Number(euTimestamp.split(':')[2]);

              addLog(
                `[Conflict Resolver] LWW Mode: Comparing physical timestamps. US: ${usTimestamp} vs EU: ${euTimestamp}`,
                'system'
              );

              if (euTimeVal > usTimeVal) {
                setResolvedValue(euLeaderVal);
                setDroppedDataWarning(true);
                addLog(
                  `[Conflict Resolver] EU Timestamp is newer! Winning value set to "${euLeaderVal}".`,
                  'success'
                );
                addLog(
                  `⚠️ [Data Loss Hazard] LWW finalized: US write "${usLeaderVal}" was silently DROPPED/discarded!`,
                  'error'
                );
              } else {
                setResolvedValue(usLeaderVal);
                setDroppedDataWarning(true);
                addLog(
                  `[Conflict Resolver] US Timestamp is newer! Winning value set to "${usLeaderVal}".`,
                  'success'
                );
                addLog(
                  `⚠️ [Data Loss Hazard] LWW finalized: EU write "${euLeaderVal}" was silently DROPPED/discarded!`,
                  'error'
                );
              }

              // Propagate winning value back to both leaders to guarantee eventual consistency
              setTimeout(() => {
                syncConsensusToLeaders(euTimeVal > usTimeVal ? euLeaderVal : usLeaderVal);
              }, 1200);
            } else if (scenario === 'CRDT_COUNTER') {
              // Conflict-Free Replicated Data Type (PN-Counter merge)
              addLog(
                `[Conflict Resolver] CRDT Mode: Concurrently growing state-based delta merge...`,
                'system'
              );
              addLog(
                `[Conflict Resolver] Merging PN-Counter deltas: Base(100) + US_Delta(+${usCounterDelta}) + EU_Delta(+${euCounterDelta})`,
                'replicate'
              );

              const finalSum = baseLikesCount + usCounterDelta + euCounterDelta;
              setResolvedValue(finalSum.toString());
              setDroppedDataWarning(false);

              setTimeout(() => {
                setBaseLikesCount(finalSum);
                setUsCounterDelta(0);
                setEuCounterDelta(0);
                syncConsensusToLeaders(finalSum.toString());
              }, 1200);
            } else if (scenario === 'OT_MERGE') {
              // Collaborative Edit Operational Transformation (OT / Git-Merge)
              const mergedText = `${usLeaderVal} & ${euLeaderVal}`;
              addLog(
                `[Conflict Resolver] OT Mode: Parsing collaborative character insertions at index bounds.`,
                'system'
              );
              addLog(
                `[Conflict Resolver] OT Merge successful. Unified collaborative output string compiled: "${mergedText}".`,
                'success'
              );

              setResolvedValue(mergedText);
              setDroppedDataWarning(false);

              setTimeout(() => {
                syncConsensusToLeaders(mergedText);
              }, 1200);
            }
          },
          'COMPARE_LOGS'
        );
      },
      'EU_LOGS'
    );

    const syncConsensusToLeaders = (winningVal) => {
      addLog(
        '[Conflict Resolver] Broadcasting final resolved consensus state back to both Leaders to reconcile split-brains.',
        'system'
      );

      pushPacket('e-wan-engine', '#10b981', true, () => {
        // Send Sync packets back to both leader databases
        pushPacket('e-us-wan', '#eab308', true, () => {
          setUsLeaderVal(winningVal);
          addLog(
            `[Primary Leader US] Reconciled. Current state synchronized to "${winningVal}".`,
            'success'
          );
        });

        pushPacket('e-eu-wan', '#eab308', true, () => {
          setEuLeaderVal(winningVal);
          addLog(
            `[Primary Leader EU] Reconciled. Current state synchronized to "${winningVal}".`,
            'success'
          );

          setIsRunning(false);
          updateNodeData('wan_backplane', { subLabel: 'State Exchange' });
        });
      });
    };
  };

  // Perform Local Writes on US/EU Leaders
  const handleLocalWrite = (region, val) => {
    if (isRunning) return;

    if (region === 'US') {
      if (scenario === 'CRDT_COUNTER') {
        setUsCounterDelta((prev) => prev + val);
        addLog(
          `[Client US] Incremented local PN-Counter +${val} on US Leader database.`,
          'success'
        );
      } else if (scenario === 'OT_MERGE') {
        setUsLeaderVal(val);
        addLog(
          `[Client US] Collaborative insert: set text = "${val}" on US Leader database.`,
          'success'
        );
      } else {
        setUsLeaderVal(val);
        setUsTimestamp('10:00:01.000');
        addLog(
          `[Client US] Write committed: set value = "${val}" (TS: 10:00:01.000) on US Leader database.`,
          'success'
        );
      }
    } else {
      // EU region
      if (scenario === 'CRDT_COUNTER') {
        setEuCounterDelta((prev) => prev + val);
        addLog(
          `[Client EU] Incremented local PN-Counter +${val} on EU Leader database.`,
          'success'
        );
      } else if (scenario === 'OT_MERGE') {
        setEuLeaderVal(val);
        addLog(
          `[Client EU] Collaborative insert: set text = "${val}" on EU Leader database.`,
          'success'
        );
      } else {
        setEuLeaderVal(val);
        setEuTimestamp('10:00:01.070'); // 70ms clock drift ahead
        addLog(
          `[Client EU] Write committed: set value = "${val}" (TS: 10:00:01.070) on EU Leader database (70ms clock drift).`,
          'success'
        );
      }
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setUsLeaderVal('Apple');
    setUsTimestamp('10:00:01.000');
    setEuLeaderVal('Banana');
    setEuTimestamp('10:00:01.050');
    setUsCounterDelta(0);
    setEuCounterDelta(0);
    setBaseLikesCount(100);
    setResolvedValue('');
    setDroppedDataWarning(false);
    setIsRunning(false);
    addLog('Multi-Leader Replication cluster states reset.', 'system');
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
            Multi-Leader Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-slate-300">Geographic Primary Leader Node</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-purple-400 font-bold">Asynchronous WAN Sync Backplane</span>
          </div>
          <div className="flex items-center gap-2 text-rose-500 font-bold">
            {droppedDataWarning && <span>⚠️ Split-Brain Conflict: LWW dropped data!</span>}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Conflict Resolve
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: MULTI-LEADER REPLICATION RESOLUTIONS
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Scaling write throughput globally requires multi-datacenter{' '}
          <strong>Multi-Leader replication</strong> (active-active), allowing concurrent writes to
          occur locally in US and EU. However, concurrent writes generate split-brain conflicts.
          Resolving this requires choosing between <strong>Last-Write-Wins (LWW)</strong> (data loss
          risk), <strong>CRDTs</strong> (convergent data types), or{' '}
          <strong>Operational Transformations (OT)</strong>.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Conflict Strategy
            </h4>
            <ClientTabs
              tabs={[
                { id: 'LWW_STRATEGY', label: 'Last-Write-Wins' },
                { id: 'CRDT_COUNTER', label: 'CRDT (Counter)' },
                { id: 'OT_MERGE', label: 'OT Collaborative' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched conflict strategy to: ${tab === 'LWW_STRATEGY' ? 'Last-Write-Wins (Timestamp-based)' : tab === 'CRDT_COUNTER' ? 'Conflict-Free Replicated Data Types (CRDT)' : 'Operational Transformation Collaborative Merge'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'LWW_STRATEGY' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1.5">
                <AlertTriangle size={14} /> LWW Data Loss Risk
              </h4>
              <p className="text-[11px] text-slate-400">
                US Leader commits "Apple". EU Leader concurrently commits "Banana" with a slightly
                newer timestamp due to clock drift. Run WAN Sync: LWW silently discards "Apple"!
              </p>

              <div className="flex gap-2 text-xs">
                <button
                  onClick={() => handleLocalWrite('US', 'Cherry')}
                  disabled={isRunning}
                  className="flex-grow border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-mono py-1.5 rounded cursor-pointer"
                >
                  US: Write "Cherry"
                </button>
                <button
                  onClick={() => handleLocalWrite('EU', 'Melon')}
                  disabled={isRunning}
                  className="flex-grow border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-mono py-1.5 rounded cursor-pointer"
                >
                  EU: Write "Melon"
                </button>
              </div>
            </div>
          )}

          {scenario === 'CRDT_COUNTER' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                CRDT Commutative Convergences
              </h4>
              <p className="text-[11px] text-slate-400 mb-2 leading-relaxed">
                Replicating likes increments concurrently. Because additions are associative and
                commutative ($A+B = B+A$), the PN-Counter merges them mathematically with zero data
                loss or master coordination!
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">US Leader Likes:</span>
                  <span className="text-yellow-400 font-bold">
                    {baseLikesCount + usCounterDelta} (+{usCounterDelta})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">EU Leader Likes:</span>
                  <span className="text-yellow-400 font-bold">
                    {baseLikesCount + euCounterDelta} (+{euCounterDelta})
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleLocalWrite('US', 1)}
                  disabled={isRunning}
                  className="flex-grow bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 font-mono py-1.5 rounded cursor-pointer"
                >
                  US: Like +1
                </button>
                <button
                  onClick={() => handleLocalWrite('EU', 2)}
                  disabled={isRunning}
                  className="flex-grow bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 font-mono py-1.5 rounded cursor-pointer"
                >
                  EU: Like +2
                </button>
              </div>
            </div>
          )}

          {scenario === 'OT_MERGE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Collaborative Text Merging
              </h4>
              <p className="text-[11px] text-slate-400 mb-2">
                Simulate collaborative Google Docs edit. US writes "Hello World" and EU concurrently
                writes "Hello Friend". Run sync: OT merges both character insertions safely.
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => handleLocalWrite('US', 'World')}
                  disabled={isRunning}
                  className="flex-grow border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-mono py-1.5 rounded cursor-pointer text-xs"
                >
                  US: Insert 'World'
                </button>
                <button
                  onClick={() => handleLocalWrite('EU', 'Friend')}
                  disabled={isRunning}
                  className="flex-grow border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-mono py-1.5 rounded cursor-pointer text-xs"
                >
                  EU: Insert 'Friend'
                </button>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              2. Sync Replication Execution
            </h4>
            <button
              onClick={handleExecuteWANSync}
              disabled={isRunning}
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={12} className={isRunning ? 'animate-spin' : ''} /> Run Cross-WAN
              Reconciliations
            </button>
          </div>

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
