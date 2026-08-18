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
  AlertTriangle,
  ArrowRightLeft,
  GitMerge,
} from 'lucide-react';

export default function VectorClocksLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'CAUSAL_SEQUENCE' | 'CONCURRENT_WRITES' | 'SIBLING_MERGE'
  const [scenario, setScenario] = useState('CAUSAL_SEQUENCE');
  const [isRunning, setIsRunning] = useState(false);

  // Logical Vector Clocks: [NodeA, NodeB]
  const [nodeAValue, setNodeAValue] = useState('Empty');
  const [nodeAClock, setNodeAClock] = useState({ A: 0, B: 0 });

  const [nodeBValue, setNodeBValue] = useState('Empty');
  const [nodeBClock, setNodeBClock] = useState({ A: 0, B: 0 });

  // Conflict Resolution States
  const [siblings, setSiblings] = useState([]); // holds conflicting items: e.g. [{ value, clock }]
  const [resolvedValue, setResolvedValue] = useState('');

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Vector Clock logical ordering engine active. Peer nodes monitoring causal offsets.',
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
    const isConflict = siblings.length > 1;

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Client Node',
          subLabel: 'Fires distributed writes',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Peer Replica A
      {
        id: 'node_a',
        type: 'server',
        data: {
          label: 'Replica Node A',
          subLabel: `State: "${nodeAValue}" • Clock: [A:${nodeAClock.A}, B:${nodeAClock.B}]`,
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 260, y: 60 },
      },
      // Peer Replica B
      {
        id: 'node_b',
        type: 'server',
        data: {
          label: 'Replica Node B',
          subLabel: `State: "${nodeBValue}" • Clock: [A:${nodeBClock.A}, B:${nodeBClock.B}]`,
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 260, y: 310 },
      },
      // Gossip Sync backplane
      {
        id: 'gossip_network',
        type: 'proxy',
        data: {
          label: 'Gossip Sync Bus',
          subLabel: 'State Replication',
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 500, y: 180 },
      },
      // Downstream sibling resolver
      {
        id: 'client_resolver',
        type: 'proxy',
        data: {
          label: 'Client Read Resolver',
          subLabel: isConflict
            ? `⚠️ Conflicts: ${siblings.length} siblings`
            : 'Operational (Consistent)',
          color: isConflict ? '#f43f5e' : '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 740, y: 180 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-nodea',
        source: 'client_app',
        target: 'node_a',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-client-nodeb',
        source: 'client_app',
        target: 'node_b',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-nodea-gossip',
        source: 'node_a',
        target: 'gossip_network',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },
      {
        id: 'e-nodeb-gossip',
        source: 'node_b',
        target: 'gossip_network',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },

      {
        id: 'e-gossip-resolver',
        source: 'gossip_network',
        target: 'client_resolver',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, nodeAValue, nodeAClock, nodeBValue, nodeBClock, siblings, setNodes, setEdges]);

  // Execute Causal Order Write Sequence
  const handleExecuteCausalFlow = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog("[Causal Flow] Client writing 'Apple' to Replica Node A...", 'read');
    updateNodeData('client_app', { subLabel: 'Writing Apple...' });

    // 1. Client -> Node A
    pushPacket(
      'e-client-nodea',
      '#22d3ee',
      false,
      () => {
        const nextAClock = { A: nodeAClock.A + 1, B: nodeAClock.B };
        setNodeAValue('Apple');
        setNodeAClock(nextAClock);
        addLog(
          `[Node A] Incremented local clock index. State: "Apple" [[A:${nextAClock.A}, B:${nextAClock.B}]]`,
          'success'
        );

        // 2. Node A -> Sync Bus -> Node B (Asynchronous Replication)
        pushPacket(
          'e-nodea-gossip',
          '#10b981',
          false,
          () => {
            addLog(
              `[Gossip Bus] Replicating "Apple" with clock [A:${nextAClock.A}, B:${nextAClock.B}] to Node B.`,
              'system'
            );

            // Gossip -> Node B
            pushPacket('e-nodeb-gossip', '#10b981', true, () => {
              setNodeBValue('Apple');
              setNodeBClock(nextAClock);
              addLog(
                `[Node B] Received replication. Local clock merged/updated to [A:${nextAClock.A}, B:${nextAClock.B}].`,
                'success'
              );

              // 3. Client writes 'Banana' to Node B (Causal descendant!)
              setTimeout(() => {
                addLog("[Causal Flow] Client writing 'Banana' causally to Node B...", 'read');
                updateNodeData('client_app', { subLabel: 'Writing Banana...' });

                pushPacket(
                  'e-client-nodeb',
                  '#22d3ee',
                  false,
                  () => {
                    const nextBClock = { A: nextAClock.A, B: nextAClock.B + 1 };
                    setNodeBValue('Banana');
                    setNodeBClock(nextBClock);
                    addLog(
                      `[Node B] Incremented index B. State: "Banana" [[A:${nextBClock.A}, B:${nextBClock.B}]]`,
                      'success'
                    );

                    // Sync Banana back to Node A
                    pushPacket('e-nodeb-gossip', '#10b981', false, () => {
                      pushPacket('e-nodea-gossip', '#10b981', true, () => {
                        setNodeAValue('Banana');
                        setNodeAClock(nextBClock);
                        addLog(
                          `[Node A] Merged "Banana" [A:1, B:1]. Clock [A:1, B:1] > [A:1], "Banana" safely overrides "Apple".`,
                          'success'
                        );
                        setIsRunning(false);
                        updateNodeData('client_app', { subLabel: 'Fires distributed writes' });
                      });
                    });
                  },
                  'WRITE: Banana'
                );
              }, 1500);
            });
          },
          'SYNC_REPLICA'
        );
      },
      'WRITE: Apple'
    );
  };

  // Simulate Concurrent Conflict writes
  const handleConcurrentConflict = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(
      "🚨 [Concurrent Conflict] Client writing 'Car' to Node A and 'Bike' to Node B concurrently!",
      'write'
    );
    updateNodeData('client_app', { subLabel: 'Concurrent Writes...' });

    // Client -> Node A ('Car')
    pushPacket(
      'e-client-nodea',
      '#22d3ee',
      false,
      () => {
        const nextAClock = { A: nodeAClock.A + 1, B: nodeAClock.B };
        setNodeAValue('Car');
        setNodeAClock(nextAClock);
        addLog(`[Node A] Local write: "Car" [[A:${nextAClock.A}, B:${nextAClock.B}]]`, 'success');

        // Client -> Node B ('Bike')
        pushPacket(
          'e-client-nodeb',
          '#22d3ee',
          false,
          () => {
            const nextBClock = { A: nodeBClock.A, B: nodeBClock.B + 1 };
            setNodeBValue('Bike');
            setNodeBClock(nextBClock);
            addLog(
              `[Node B] Local write: "Bike" [[A:${nextBClock.A}, B:${nextBClock.B}]]`,
              'success'
            );

            // Now trigger Gossip sync conflict
            setTimeout(() => {
              addLog('[Gossip Bus] Exchanging concurrent log states across network...', 'system');

              // Exchange packets
              pushPacket('e-nodea-gossip', '#10b981', false, () => {
                pushPacket('e-nodeb-gossip', '#10b981', true, () => {
                  addLog(
                    `[Node B] ERROR: Received "Car" with clock [A:1, B:0]. Local clock is [A:0, B:1]. Incomparable clocks detected!`,
                    'error'
                  );
                  addLog(
                    '[Node B] Saving BOTH concurrent branches (Siblings) in database cache.',
                    'error'
                  );

                  setSiblings([
                    { value: 'Car', clock: nextAClock },
                    { value: 'Bike', clock: nextBClock },
                  ]);

                  // Direct to read resolver
                  pushPacket('e-gossip-resolver', '#f43f5e', false, () => {
                    addLog(
                      '[Client Read Resolver] Read query returned concurrent siblings: [Car ([A:1, B:0]), Bike ([A:0, B:1])]. Sibling resolution required!',
                      'error'
                    );
                    setIsRunning(false);
                    updateNodeData('client_app', { subLabel: 'Conflict Detected! ⚠️' });
                  });
                });
              });
            }, 1500);
          },
          'WRITE: Bike'
        );
      },
      'WRITE: Car'
    );
  };

  // Perform Application-level Sibling Merge
  const handleResolveSiblingMerge = () => {
    if (isRunning || siblings.length === 0) return;
    setIsRunning(true);

    addLog('[Client Resolver] Initiating Application-level sibling merge resolution...', 'write');
    updateNodeData('client_resolver', { subLabel: 'Merging Siblings...' });

    setTimeout(() => {
      // Sibling merge logic: merge lists "Car" and "Bike"
      const mergedVal = 'Car + Bike';
      const mergedClock = { A: 1, B: 1 }; // consolidated clock

      setResolvedValue(mergedVal);
      addLog(
        `[App Merge Resolver] Merged concurrent sibling nodes into unified payload value: "${mergedVal}".`,
        'success'
      );

      // Write merged result back to database
      pushPacket('e-gossip-resolver', '#10b981', true, () => {
        pushPacket('e-nodea-gossip', '#10b981', true, () => {
          setNodeAValue(mergedVal);
          setNodeAClock(mergedClock);
        });

        pushPacket('e-nodeb-gossip', '#10b981', true, () => {
          setNodeBValue(mergedVal);
          setNodeBClock(mergedClock);
          setSiblings([]); // clear conflict

          addLog(
            `[Consensus] Both nodes updated to merged state: "${mergedVal}" with clock [A:1, B:1]. Conflict successfully resolved!`,
            'success'
          );
          setIsRunning(false);
          updateNodeData('client_resolver', { subLabel: 'Operational (Consistent)' });
          updateNodeData('client_app', { subLabel: 'Fires distributed writes' });
        });
      });
    }, 1500);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodeAValue('Empty');
    setNodeAClock({ A: 0, B: 0 });
    setNodeBValue('Empty');
    setNodeBClock({ A: 0, B: 0 });
    setSiblings([]);
    setResolvedValue('');
    setIsRunning(false);
    addLog('Vector Clock logical ordering engine reset.', 'system');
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
            Vector Clock Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full inline-block" />
            <span className="text-slate-300">Replica Peer A</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-purple-400 font-bold">Replica Peer B</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block" />
            <span className="text-rose-400 font-bold">Concurrent Conflict / Sibling State</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Vector Clocks
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: DECENTRALIZED CAUSAL LOGICAL TIME
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Physical server clocks drift across networks, meaning Last-Write-Wins (LWW) database
          policies can drop valid updates. <strong>Vector Clocks</strong> solve this using logical
          clock counters. Each node tracks its own logical offset. Clocks are compared to determine
          causality. If clocks are incomparable, a <strong>Concurrent Conflict (Sibling)</strong> is
          detected, letting the application merge state safely.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Logical Clock Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'CAUSAL_SEQUENCE', label: 'Causal Success' },
                { id: 'CONCURRENT_WRITES', label: 'Write Conflict' },
                { id: 'SIBLING_MERGE', label: 'Sibling Merge' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'CAUSAL_SEQUENCE' ? 'Causal Ordering Sequence' : tab === 'CONCURRENT_WRITES' ? 'Concurrent Write Conflict' : 'Application-level Sibling Merges'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'CAUSAL_SEQUENCE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Causal Ordering
              </h4>
              <p className="text-[11px] text-slate-400">
                Click Execute. Watch how 'Apple' [A:1, B:0] replicated to Node B is overwritten by
                'Banana' [A:1, B:1] because the vector clock is strictly greater, proving causal
                dominance.
              </p>

              <button
                onClick={handleExecuteCausalFlow}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Run Causal Sequence
              </button>
            </div>
          )}

          {scenario === 'CONCURRENT_WRITES' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1.5">
                <AlertTriangle size={14} /> Concurrent Conflict
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal">
                Click execute to submit concurrent writes 'Car' (Node A) and 'Bike' (Node B). When
                they exchange state, incomparable clocks (`[A:1, B:0]` vs `[A:0, B:1]`) trigger a
                concurrent sibling conflict.
              </p>

              <button
                onClick={handleConcurrentConflict}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                Trigger Concurrent Writes
              </button>
            </div>
          )}

          {scenario === 'SIBLING_MERGE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Application-level Sibling Merge
              </h4>
              <p className="text-[11px] text-slate-400 mb-2 leading-relaxed">
                Riak/Dynamo databases do not drop conflicting values. Instead they return siblings.
                Click Resolve below to execute an application-level merge, compiling values into
                'Car + Bike' and consolidating clock to [A:1, B:1].
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Active Siblings:</span>
                  <span className="text-red-400 font-bold">{siblings.length} records</span>
                </div>
                {siblings.length > 0 && (
                  <div className="text-[9px] text-slate-400 flex flex-col gap-0.5 pt-1.5 border-t border-slate-900 mt-1">
                    <span>1. Value: "{siblings[0].value}" [Clock: [A:1, B:0]]</span>
                    <span>2. Value: "{siblings[1].value}" [Clock: [A:0, B:1]]</span>
                  </div>
                )}
              </div>

              <button
                onClick={handleResolveSiblingMerge}
                disabled={isRunning || siblings.length === 0}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <GitMerge size={12} /> Resolve & Merge Siblings
              </button>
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
