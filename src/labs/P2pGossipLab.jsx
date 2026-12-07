import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Share2,
  Play,
  RefreshCw,
  Send,
  Sliders,
  Cpu,
  Activity,
  ShieldCheck,
  Heart,
  UserMinus,
} from 'lucide-react';

export default function P2pGossipLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'EPIDEMIC_PROPAGATION' | 'ANTI_ENTROPY' | 'MEMBERSHIP_HEARTBEAT'
  const [scenario, setScenario] = useState('EPIDEMIC_PROPAGATION');
  const [isRunning, setIsRunning] = useState(false);

  // Configuration States
  const [fanout, setFanout] = useState(2); // gossip speed (how many neighbors to pick)
  const [gossipRound, setGossipRound] = useState(0);

  // Node State Data (Key-Value Vector Clock / Status)
  const [nodeData, setNodeData] = useState({
    peer_a: { value: 'OK', version: 1, status: 'ALIVE' },
    peer_b: { value: 'OK', version: 1, status: 'ALIVE' },
    peer_c: { value: 'OK', version: 1, status: 'ALIVE' },
    peer_d: { value: 'OK', version: 1, status: 'ALIVE' },
    peer_e: { value: 'OK', version: 1, status: 'ALIVE' },
  });

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'P2P Gossip Network ready. Peer nodes listening on TCP gossip channels.',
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

  // Synchronize React Flow nodes & edges
  useEffect(() => {
    const layoutNodes = [
      {
        id: 'peer_a',
        type: 'server',
        data: {
          label: 'Peer Node A',
          subLabel: `State: "${nodeData.peer_a.value}" (v${nodeData.peer_a.version}) • [${nodeData.peer_a.status}]`,
          color:
            nodeData.peer_a.status === 'DEAD'
              ? '#f43f5e'
              : nodeData.peer_a.status === 'SUSPECT'
                ? '#eab308'
                : nodeData.peer_a.value !== 'OK'
                  ? '#10b981'
                  : '#3b82f6',
          isCrashed: nodeData.peer_a.status === 'DEAD',
          isInteractive: true,
        },
        position: { x: 260, y: 40 },
      },
      {
        id: 'peer_b',
        type: 'server',
        data: {
          label: 'Peer Node B',
          subLabel: `State: "${nodeData.peer_b.value}" (v${nodeData.peer_b.version}) • [${nodeData.peer_b.status}]`,
          color:
            nodeData.peer_b.status === 'DEAD'
              ? '#f43f5e'
              : nodeData.peer_b.status === 'SUSPECT'
                ? '#eab308'
                : nodeData.peer_b.value !== 'OK'
                  ? '#10b981'
                  : '#3b82f6',
          isCrashed: nodeData.peer_b.status === 'DEAD',
          isInteractive: true,
        },
        position: { x: 480, y: 100 },
      },
      {
        id: 'peer_c',
        type: 'server',
        data: {
          label: 'Peer Node C',
          subLabel: `State: "${nodeData.peer_c.value}" (v${nodeData.peer_c.version}) • [${nodeData.peer_c.status}]`,
          color:
            nodeData.peer_c.status === 'DEAD'
              ? '#f43f5e'
              : nodeData.peer_c.status === 'SUSPECT'
                ? '#eab308'
                : nodeData.peer_c.value !== 'OK'
                  ? '#10b981'
                  : '#3b82f6',
          isCrashed: nodeData.peer_c.status === 'DEAD',
          isInteractive: true,
        },
        position: { x: 410, y: 300 },
      },
      {
        id: 'peer_d',
        type: 'server',
        data: {
          label: 'Peer Node D',
          subLabel: `State: "${nodeData.peer_d.value}" (v${nodeData.peer_d.version}) • [${nodeData.peer_d.status}]`,
          color:
            nodeData.peer_d.status === 'DEAD'
              ? '#f43f5e'
              : nodeData.peer_d.status === 'SUSPECT'
                ? '#eab308'
                : nodeData.peer_d.value !== 'OK'
                  ? '#10b981'
                  : '#3b82f6',
          isCrashed: nodeData.peer_d.status === 'DEAD',
          isInteractive: true,
        },
        position: { x: 110, y: 300 },
      },
      {
        id: 'peer_e',
        type: 'server',
        data: {
          label: 'Peer Node E',
          subLabel: `State: "${nodeData.peer_e.value}" (v${nodeData.peer_e.version}) • [${nodeData.peer_e.status}]`,
          color:
            nodeData.peer_e.status === 'DEAD'
              ? '#f43f5e'
              : nodeData.peer_e.status === 'SUSPECT'
                ? '#eab308'
                : nodeData.peer_e.value !== 'OK'
                  ? '#10b981'
                  : '#3b82f6',
          isCrashed: nodeData.peer_e.status === 'DEAD',
          isInteractive: true,
        },
        position: { x: 40, y: 100 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-a-b',
        source: 'peer_a',
        target: 'peer_b',
        type: 'packetEdge',
        style: { stroke: '#8b5cf6', opacity: 0.45 },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-b-c',
        source: 'peer_b',
        target: 'peer_c',
        type: 'packetEdge',
        style: { stroke: '#8b5cf6', opacity: 0.45 },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-c-d',
        source: 'peer_c',
        target: 'peer_d',
        type: 'packetEdge',
        style: { stroke: '#8b5cf6', opacity: 0.45 },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-d-e',
        source: 'peer_d',
        target: 'peer_e',
        type: 'packetEdge',
        style: { stroke: '#8b5cf6', opacity: 0.45 },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-e-a',
        source: 'peer_e',
        target: 'peer_a',
        type: 'packetEdge',
        style: { stroke: '#8b5cf6', opacity: 0.45 },
        data: { color: '#a855f7', packets: [] },
      },

      // Cross mesh connections
      {
        id: 'e-a-c',
        source: 'peer_a',
        target: 'peer_c',
        type: 'packetEdge',
        style: { stroke: '#8b5cf6', opacity: 0.45 },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-b-d',
        source: 'peer_b',
        target: 'peer_d',
        type: 'packetEdge',
        style: { stroke: '#8b5cf6', opacity: 0.45 },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-e-c',
        source: 'peer_e',
        target: 'peer_c',
        type: 'packetEdge',
        style: { stroke: '#8b5cf6', opacity: 0.45 },
        data: { color: '#a855f7', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, nodeData, setNodes, setEdges]);

  // Execute random epidemic propagation step
  const triggerGossipRound = (activeNodeIds, val, ver, completedNodeIds = new Set()) => {
    if (activeNodeIds.length === 0) {
      addLog(
        '🎉 Gossip consensus complete! All reachable peer nodes synchronized to the same state version.',
        'success'
      );
      setIsRunning(false);
      setGossipRound(0);
      return;
    }

    setGossipRound((prev) => prev + 1);
    addLog(
      `[Gossip Round] Propagating state updates from nodes: [${activeNodeIds.join(', ')}]...`,
      'system'
    );

    const nextRoundNodes = new Set();
    let packetsSent = 0;

    activeNodeIds.forEach((nodeId) => {
      completedNodeIds.add(nodeId);

      // Define potential peer targets
      const allPeersMap = {
        peer_a: ['peer_b', 'peer_e', 'peer_c'],
        peer_b: ['peer_a', 'peer_c', 'peer_d'],
        peer_c: ['peer_b', 'peer_d', 'peer_a', 'peer_e'],
        peer_d: ['peer_c', 'peer_e', 'peer_b'],
        peer_e: ['peer_a', 'peer_d', 'peer_c'],
      };

      const targets = allPeersMap[nodeId].filter(
        (p) => !completedNodeIds.has(p) && nodeData[p].status === 'ALIVE'
      );

      // Randomly select N peers based on Fan-out
      const selectedPeers = targets.sort(() => 0.5 - Math.random()).slice(0, fanout);

      selectedPeers.forEach((peerId) => {
        // Find linking edge
        let edgeId = `e-${nodeId.split('_')[1]}-${peerId.split('_')[1]}`;
        let isRev = false;

        // Symmetric check
        if (!edges.some((e) => e.id === edgeId)) {
          edgeId = `e-${peerId.split('_')[1]}-${nodeId.split('_')[1]}`;
          isRev = true;
        }

        packetsSent++;
        nextRoundNodes.add(peerId);

        pushPacket(
          edgeId,
          '#10b981',
          isRev,
          () => {
            // Merge state update on peer
            if (ver > (nodeData[peerId]?.version ?? -1)) {
              addLog(
                `[${peerId.toUpperCase()}] Merged gossip: value updated to "${val}" (version: ${ver}) from ${nodeId.toUpperCase()}.`,
                'success'
              );
            }
            setNodeData((prev) => {
              const currentPeerData = prev[peerId];
              if (ver > currentPeerData.version) {
                return {
                  ...prev,
                  [peerId]: { value: val, version: ver, status: 'ALIVE' },
                };
              }
              return prev;
            });
          },
          `GOSSIP: ${val}`
        );
      });
    });

    if (packetsSent === 0) {
      addLog('🎉 Consensus reached. No more healthy peers need syncing.', 'success');
      setIsRunning(false);
      setGossipRound(0);
      return;
    }

    // Schedule next propagation wave after delay
    setTimeout(() => {
      triggerGossipRound(Array.from(nextRoundNodes), val, ver, completedNodeIds);
    }, 1500);
  };

  const handleUpdateNodeAValue = () => {
    if (isRunning) return;
    setIsRunning(true);

    const newVal = 'HEALTHY_UP';
    const nextVer = nodeData.peer_a.version + 1;

    addLog(
      `[Node A] Local State mutated manually: "${newVal}" (v${nextVer}). Broadcasting to neighbors.`,
      'write'
    );
    setNodeData((prev) => ({
      ...prev,
      peer_a: { value: newVal, version: nextVer, status: 'ALIVE' },
    }));

    setTimeout(() => {
      triggerGossipRound(['peer_a'], newVal, nextVer);
    }, 800);
  };

  // Run SWIM failure detection heartbeat cycle
  const handleRunHeartbeatCycle = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog('[SW SWIM Detection] Triggering peer membership failure heartbeats...', 'write');

    // Node A gossips ping to Node C
    pushPacket(
      'e-a-c',
      '#10b981',
      false,
      () => {
        const isDead = nodeData.peer_c.status === 'DEAD';

        if (isDead) {
          addLog('[Node A] Ping to Node C timed out! Marking Node C as SUSPECT.', 'error');
          setNodeData((prev) => ({
            ...prev,
            peer_c: { ...prev.peer_c, status: 'SUSPECT' },
          }));

          setTimeout(() => {
            addLog(
              "[Node A] Gossip suspect flag: 'C_SUSPECT' out to cluster neighbors...",
              'system'
            );

            pushPacket('e-a-b', '#eab308', false, () => {
              addLog("[Node B] Received 'C_SUSPECT'. Re-pinging Node C directly...", 'system');

              // Node B pings C (offline) -> gets 2nd failure
              pushPacket(
                'e-b-c',
                '#f43f5e',
                false,
                () => {
                  addLog(
                    '[Node B] Node C fails to refute SUSPECT ping. Voting Node C as DEAD.',
                    'error'
                  );

                  setNodeData((prev) => ({
                    ...prev,
                    peer_c: { ...prev.peer_c, status: 'DEAD' },
                  }));
                  addLog(
                    '[Consensus SWIM] All active peers confirmed Node C is DEAD. Node C reaped from membership directory.',
                    'error'
                  );
                  setIsRunning(false);
                },
                'PING'
              );
            });
          }, 800);
        } else {
          // C is Alive
          addLog('[Node A] Ping response returned. Node C confirmed ALIVE.', 'success');
          pushPacket('e-a-c', '#10b981', true, () => {
            setIsRunning(false);
          });
        }
      },
      'PING'
    );
  };

  // Trigger Node C crash
  const handleCrashNodeC = () => {
    if (isRunning) return;
    const isCurrentlyDead = nodeData.peer_c.status === 'DEAD';

    setNodeData((prev) => ({
      ...prev,
      peer_c: {
        ...prev.peer_c,
        status: isCurrentlyDead ? 'ALIVE' : 'DEAD',
        value: isCurrentlyDead ? 'OK' : 'OK',
      },
    }));
    addLog(
      `[Failing Injector] Node C was brought ${isCurrentlyDead ? 'ONLINE' : 'OFFLINE'}. SWIM failure checks can now run.`,
      'system'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodeData({
      peer_a: { value: 'OK', version: 1, status: 'ALIVE' },
      peer_b: { value: 'OK', version: 1, status: 'ALIVE' },
      peer_c: { value: 'OK', version: 1, status: 'ALIVE' },
      peer_d: { value: 'OK', version: 1, status: 'ALIVE' },
      peer_e: { value: 'OK', version: 1, status: 'ALIVE' },
    });
    setGossipRound(0);
    setIsRunning(false);
    addLog('P2P Mesh cluster reset to unified baseline.', 'system');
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
            Mesh Health
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full inline-block" />
            <span className="text-slate-300">Cluster Member Node (Listening)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-emerald-400">Consistent State synced</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block" />
            <span className="text-rose-400 font-bold">Node Crash detected / Offline</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Share2 className="text-[var(--sb-accent-ink)]" size={24} /> P2P Gossip
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: EPIDEMIC GOSSIP CONSENSUS
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Centralized master nodes create bottlenecks and single points of failure.{' '}
          <strong>P2P Gossip Protocols</strong> distribute state peer-to-peer using randomized
          communication. Similar to the spread of biological epidemics, a node randomly selects
          neighbors to update, ensuring exponential convergence across millions of servers.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Gossip Protocol Concept
            </h4>
            <ClientTabs
              tabs={[
                { id: 'EPIDEMIC_PROPAGATION', label: 'Epidemic Gossip' },
                { id: 'MEMBERSHIP_HEARTBEAT', label: 'SWIM Membership' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched concept to: ${tab === 'EPIDEMIC_PROPAGATION' ? 'Epidemic State Propagation' : 'SWIM Failure Detection Heartbeats'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'EPIDEMIC_PROPAGATION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Propagation Configuration
              </h4>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1.5 font-mono">
                  <span>Gossip Fan-Out Rate (F):</span>
                  <span className="text-[var(--sb-accent-ink)] font-bold">
                    {fanout} peers/round
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="1"
                  value={fanout}
                  onChange={(e) => setFanout(Number(e.target.value))}
                  disabled={isRunning}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              <p className="text-[11px] text-slate-400 leading-normal italic">
                A higher Fan-out (F) means faster data synchronization across the mesh, but
                increases redundant network message payload overhead.
              </p>

              <button
                onClick={handleUpdateNodeAValue}
                disabled={isRunning}
                className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Mutate & Gossip State (Node A)
              </button>
            </div>
          )}

          {scenario === 'MEMBERSHIP_HEARTBEAT' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                SWIM Failure Detection
              </h4>
              <p className="text-[11px] text-slate-400">
                Crash Node C, then execute a heartbeat checking round. Watch how peer consensus
                identifies the failure, flags membership as SUSPECT, and safely drops it.
              </p>

              <div className="flex gap-2">
                <button
                  onClick={handleCrashNodeC}
                  disabled={isRunning}
                  className={`flex-1 font-mono text-xs py-2 rounded cursor-pointer border transition-colors ${
                    nodeData.peer_c.status === 'DEAD'
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {nodeData.peer_c.status === 'DEAD' ? 'Restore Node C' : 'Crash Node C'}
                </button>
                <button
                  onClick={handleRunHeartbeatCycle}
                  disabled={isRunning}
                  className="flex-1 sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Activity size={12} /> Run Failure Check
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
              Reset Gossip Cluster State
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
