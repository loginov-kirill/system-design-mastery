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
  Timer,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';

export default function RaftConsensusLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'STABLE_HEARTBEATS' | 'LEADER_ELECTION' | 'SPLIT_VOTES'
  const [scenario, setScenario] = useState('STABLE_HEARTBEATS');
  const [isRunning, setIsRunning] = useState(false);

  // Raft Cluster States
  const [term, setTerm] = useState(1);
  const [nodeRoles, setNodeRoles] = useState({
    raft_a: 'LEADER',
    raft_b: 'FOLLOWER',
    raft_c: 'FOLLOWER',
  });

  const [nodeVotes, setNodeVotes] = useState({
    raft_a: 0,
    raft_b: 0,
    raft_c: 0,
  });

  // Countdown timers representing election timeouts
  const [bTimeoutRemaining, setBTimeoutRemaining] = useState(12); // randomized scale
  const [cTimeoutRemaining, setCTimeoutRemaining] = useState(15);

  // Lifecycles
  const [isLeaderACrashed, setIsLeaderACrashed] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Raft Consensus Cluster online. Leader Node A broadcasting heartbeat frames.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const heartbeatTimerRef = useRef(null);
  const timeoutTimerRef = useRef(null);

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
      // Raft Node A
      {
        id: 'raft_a',
        type: 'server',
        data: {
          label: 'Raft Node A',
          subLabel: isLeaderACrashed
            ? 'CRASHED (Offline) ❌'
            : `Role: [${nodeRoles.raft_a}] • Term: ${term}`,
          color: isLeaderACrashed
            ? '#f43f5e'
            : nodeRoles.raft_a === 'LEADER'
              ? '#eab308'
              : '#3b82f6',
          isCrashed: isLeaderACrashed,
          isInteractive: true,
        },
        position: { x: 260, y: 40 },
      },
      // Raft Node B
      {
        id: 'raft_b',
        type: 'server',
        data: {
          label: 'Raft Node B',
          subLabel: `Role: [${nodeRoles.raft_b}] • Term: ${term} • Timeout: ${nodeRoles.raft_b === 'LEADER' ? 'N/A' : bTimeoutRemaining + 's'}`,
          color:
            nodeRoles.raft_b === 'LEADER'
              ? '#eab308'
              : nodeRoles.raft_b === 'CANDIDATE'
                ? '#ec4899'
                : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 100, y: 280 },
      },
      // Raft Node C
      {
        id: 'raft_c',
        type: 'server',
        data: {
          label: 'Raft Node C',
          subLabel: `Role: [${nodeRoles.raft_c}] • Term: ${term} • Timeout: ${nodeRoles.raft_c === 'LEADER' ? 'N/A' : cTimeoutRemaining + 's'}`,
          color:
            nodeRoles.raft_c === 'LEADER'
              ? '#eab308'
              : nodeRoles.raft_c === 'CANDIDATE'
                ? '#ec4899'
                : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 420, y: 280 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-a-b',
        source: 'raft_a',
        target: 'raft_b',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: isLeaderACrashed ? 0.15 : 1 },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-a-c',
        source: 'raft_a',
        target: 'raft_c',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: isLeaderACrashed ? 0.15 : 1 },
        data: { color: '#eab308', packets: [] },
      },

      // Node B <-> Node C peer link
      {
        id: 'e-b-c',
        source: 'raft_b',
        target: 'raft_c',
        type: 'packetEdge',
        style: { stroke: '#3b82f6', strokeDasharray: '3 3' },
        data: { color: '#3b82f6', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    nodeRoles,
    term,
    bTimeoutRemaining,
    cTimeoutRemaining,
    isLeaderACrashed,
    setNodes,
    setEdges,
  ]);

  // Timers: Leader Heartbeats and Follower Timeout Countdowns
  useEffect(() => {
    // Leader Heartbeats (AppendEntries) every 4 seconds
    if (!isLeaderACrashed && nodeRoles.raft_a === 'LEADER') {
      clearInterval(heartbeatTimerRef.current);

      heartbeatTimerRef.current = setInterval(() => {
        addLog(
          '[Node A] Active Leader: Broadcasting AppendEntries heartbeat frames to peers...',
          'system'
        );

        // Pulse to B
        pushPacket(
          'e-a-b',
          '#eab308',
          false,
          () => {
            setBTimeoutRemaining(12); // reset timeout
          },
          'HEARTBEAT'
        );

        // Pulse to C
        pushPacket(
          'e-a-c',
          '#eab308',
          false,
          () => {
            setCTimeoutRemaining(15); // reset timeout
          },
          'HEARTBEAT'
        );
      }, 4000);
    } else {
      clearInterval(heartbeatTimerRef.current);
    }

    return () => clearInterval(heartbeatTimerRef.current);
  }, [nodeRoles, isLeaderACrashed]);

  // Followers election timeout countdowns
  useEffect(() => {
    clearInterval(timeoutTimerRef.current);

    timeoutTimerRef.current = setInterval(() => {
      // Node B countdown
      if (nodeRoles.raft_b === 'FOLLOWER' && (isLeaderACrashed || nodeRoles.raft_a !== 'LEADER')) {
        setBTimeoutRemaining((prev) => {
          if (prev <= 1) {
            triggerElection('raft_b');
            return 12;
          }
          return prev - 1;
        });
      }

      // Node C countdown
      if (nodeRoles.raft_c === 'FOLLOWER' && (isLeaderACrashed || nodeRoles.raft_a !== 'LEADER')) {
        setCTimeoutRemaining((prev) => {
          if (prev <= 1) {
            triggerElection('raft_c');
            return 15;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(timeoutTimerRef.current);
  }, [nodeRoles, isLeaderACrashed]);

  // Trigger Raft Election Cycle
  const triggerElection = (candidateId) => {
    if (isRunning) return;
    setIsRunning(true);

    const nextTerm = term + 1;
    setTerm(nextTerm);

    addLog(
      `⏳ [Raft Timeout] Follower ${candidateId.toUpperCase()} missed heartbeats. Term timed out!`,
      'error'
    );
    addLog(
      `🗳️ [Election Term ${nextTerm}] ${candidateId.toUpperCase()} transitions to CANDIDATE. Voting for itself.`,
      'system'
    );

    setNodeRoles((prev) => ({
      ...prev,
      [candidateId]: 'CANDIDATE',
    }));

    // Candidate broadcasts RequestVote RPC to peers
    const peerId = candidateId === 'raft_b' ? 'raft_c' : 'raft_b';
    addLog(
      `[${candidateId.toUpperCase()}] Broadcasting RequestVote RPC to peer ${peerId.toUpperCase()}...`,
      'system'
    );

    // Node B <-> Node C peer link
    const isRev = candidateId === 'raft_c';

    pushPacket(
      'e-b-c',
      '#ec4899',
      isRev,
      () => {
        addLog(
          `[${peerId.toUpperCase()}] Received RequestVote. Term ${nextTerm} > current. Granting Vote!`,
          'success'
        );

        // Return Vote Grant
        pushPacket(
          'e-b-c',
          '#10b981',
          !isRev,
          () => {
            addLog(
              `🎉 [Election Term ${nextTerm}] ${candidateId.toUpperCase()} received Quorum majority (2/3 votes). Promoted to LEADER!`,
              'success'
            );

            setNodeRoles({
              raft_a: 'FOLLOWER',
              raft_b: candidateId === 'raft_b' ? 'LEADER' : 'FOLLOWER',
              raft_c: candidateId === 'raft_c' ? 'LEADER' : 'FOLLOWER',
            });

            // Trigger leader heartbeats from new leader B/C in a loop
            setTimeout(() => {
              addLog(
                `[${candidateId.toUpperCase()}] New Leader: Broadcasting AppendEntries heartbeats to peer...`,
                'system'
              );
              pushPacket(
                'e-b-c',
                '#eab308',
                isRev,
                () => {
                  if (candidateId === 'raft_b') setCTimeoutRemaining(15);
                  else setBTimeoutRemaining(12);
                },
                'HEARTBEAT'
              );

              setIsRunning(false);
            }, 1000);
          },
          'VOTE_GRANTED'
        );
      },
      'REQUEST_VOTE'
    );
  };

  const handleCrashLeaderA = () => {
    if (isRunning) return;
    setIsLeaderACrashed(true);
    setNodeRoles((prev) => ({ ...prev, raft_a: 'FOLLOWER' }));
    addLog(
      '💥 [Failing Injector] Leader Node A crashed! Heartbeats suspended cluster-wide.',
      'error'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setTerm(1);
    setNodeRoles({
      raft_a: 'LEADER',
      raft_b: 'FOLLOWER',
      raft_c: 'FOLLOWER',
    });
    setBTimeoutRemaining(12);
    setCTimeoutRemaining(15);
    setIsLeaderACrashed(false);
    setIsRunning(false);
    addLog('Raft cluster states reset to Term 1.', 'system');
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
            Raft Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-slate-300">LEADER Node (Broadcasting heartbeats)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full inline-block" />
            <span className="text-blue-400 font-bold">FOLLOWER Node (Monitoring timeouts)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#ec4899] rounded-full inline-block animate-pulse" />
            <span className="text-pink-400 font-bold">CANDIDATE Node (Requesting votes)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Raft Visualizer
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: DISTRIBUTED CONSENSUS LEADER ELECTION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Distributed databases cannot execute writes without consensus coordination. The{' '}
          <strong>Raft Consensus Algorithm</strong> splits nodes into three roles:{' '}
          <strong>Follower</strong>, <strong>Candidate</strong>, and <strong>Leader</strong>.
          Follower nodes monitor randomized timeouts. If the Leader crashes, the first Follower
          whose timeout expires self-promotes to Candidate and requests peer votes, electing a new
          leader safely.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Raft Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'STABLE_HEARTBEATS', label: 'Stable Leader' },
                { id: 'LEADER_ELECTION', label: 'Leader Election' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'STABLE_HEARTBEATS' ? 'Stable Leader Heartbeat Broadcasting' : 'Leader Crash & Election Cycle'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'LEADER_ELECTION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Raft Election Cycle
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal mb-1">
                Click Crash Leader below. Node A stops emitting heartbeats. Wait for Node B's
                timeout to hit 0s: it increments the Term, self-promotes, asks Node C for votes, and
                secures Leader status autonomously!
              </p>

              <div className="flex gap-2">
                <button
                  onClick={handleCrashLeaderA}
                  disabled={isRunning || isLeaderACrashed}
                  className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-mono text-xs py-2 rounded cursor-pointer disabled:opacity-30"
                >
                  Crash Leader Node A
                </button>
              </div>
            </div>
          )}

          {scenario === 'STABLE_HEARTBEATS' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                AppendEntries Heartbeats
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Leader Node A is actively broadcasting AppendEntries heartbeats (gold packets) to
                Node B and Node C every 4 seconds. This continuous sync resets followers timeouts,
                preserving stable cluster topology.
              </p>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Cluster State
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
