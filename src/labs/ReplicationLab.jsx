import React, { useCallback, useState, useRef, useEffect, useMemo } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import LabControlPanel from '../components/LabControlPanel';
import {
  Database,
  AlertTriangle,
  RefreshCw,
  Zap,
  Server,
  Sliders,
  ShieldAlert,
  Cpu,
} from 'lucide-react';
import { DatabaseStatusTable, TerminalLog, FaultInjectionPanel } from '../components/SharedUI';

export default function ReplicationLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // System State
  const [leaderId, setLeaderId] = useState('db_leader');
  const [replicationMode, setReplicationMode] = useState('ASYNC'); // 'ASYNC' or 'SYNC'

  const [nodesStatus, setNodesStatus] = useState({
    db_leader: true,
    db_f1: true,
    db_f2: true,
  });

  const [nodesData, setNodesData] = useState({
    db_leader: { value: 'System Design', version: 1 },
    db_f1: { value: 'System Design', version: 1 },
    db_f2: { value: 'System Design', version: 1 },
  });

  const [lags, setLags] = useState({
    db_f1: 1.5, // seconds of lag
    db_f2: 3.0,
  });

  const [pendingAcks, setPendingAcks] = useState({
    db_leader: false,
    db_f1: false,
    db_f2: false,
  });

  // Client expected state
  const [lastClientWriteValue, setLastClientWriteValue] = useState('System Design');

  // Animation / Packets State
  const [isSending, setIsSending] = useState(false);
  const [writeInput, setWriteInput] = useState('Build Scalable Apps');
  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'System design replication lab initialized. Leader is Active.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();

  // Track sync write state to handle blocks
  const activeWriteRef = useRef(null);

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

  // Speed calculator based on node lag (base speed ~0.8s + lag duration)
  const getSpeed = useCallback(
    (nodeId) => {
      const lag = lags[nodeId] || 0;
      const frames = (0.8 + lag) * 60;
      return 1 / frames;
    },
    [lags]
  );

  // Push packets onto the canvas edges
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

  // Animation Loop
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.015;

      if (p.progress >= 1) {
        stateChanged = true;
        if (p.onComplete) {
          // Wrap in try-catch to avoid breaking the animation loop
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

    // Update React Flow Edges with the packets animating on them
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

  // Dynamic Edges setup based on active Leader
  const currentEdges = useMemo(() => {
    const baseEdges = [
      {
        id: 'e-client-db_leader',
        source: 'client',
        target: 'db_leader',
        type: 'packetEdge',
        data: { color: '#0ea5e9', packets: [] },
      },
      {
        id: 'e-client-db_f1',
        source: 'client',
        target: 'db_f1',
        type: 'packetEdge',
        data: { color: '#0ea5e9', packets: [] },
      },
      {
        id: 'e-client-db_f2',
        source: 'client',
        target: 'db_f2',
        type: 'packetEdge',
        data: { color: '#0ea5e9', packets: [] },
      },
    ];

    if (leaderId === 'db_leader') {
      return [
        ...baseEdges,
        {
          id: 'e-db_leader-db_f1',
          source: 'db_leader',
          target: 'db_f1',
          type: 'packetEdge',
          data: { color: '#a855f7', packets: [] },
        },
        {
          id: 'e-db_leader-db_f2',
          source: 'db_leader',
          target: 'db_f2',
          type: 'packetEdge',
          data: { color: '#f97316', packets: [] },
        },
      ];
    } else if (leaderId === 'db_f1') {
      return [
        ...baseEdges,
        {
          id: 'e-db_f1-db_leader',
          source: 'db_f1',
          target: 'db_leader',
          type: 'packetEdge',
          data: { color: '#eab308', packets: [] },
        },
        {
          id: 'e-db_f1-db_f2',
          source: 'db_f1',
          target: 'db_f2',
          type: 'packetEdge',
          data: { color: '#f97316', packets: [] },
        },
      ];
    } else if (leaderId === 'db_f2') {
      return [
        ...baseEdges,
        {
          id: 'e-db_f2-db_leader',
          source: 'db_f2',
          target: 'db_leader',
          type: 'packetEdge',
          data: { color: '#eab308', packets: [] },
        },
        {
          id: 'e-db_f2-db_f1',
          source: 'db_f2',
          target: 'db_f1',
          type: 'packetEdge',
          data: { color: '#a855f7', packets: [] },
        },
      ];
    }
    return baseEdges;
  }, [leaderId]);

  // Set initial edges
  useEffect(() => {
    setEdges(currentEdges);
  }, [currentEdges, setEdges]);

  // Synchronize React Flow nodes with state
  useEffect(() => {
    setNodes([
      {
        id: 'client',
        type: 'client',
        data: {
          label: 'Client App',
          subLabel: `Last Confirmed: "${lastClientWriteValue}"`,
          color: '#0ea5e9',
          isInteractive: true,
        },
        position: { x: 50, y: 220 },
      },
      {
        id: 'db_leader',
        type: leaderId === 'db_leader' ? 'leaderDb' : 'replicaDb',
        data: {
          label: leaderId === 'db_leader' ? 'Node A (Master)' : 'Node A',
          subLabel: `Value: "${nodesData.db_leader.value}" (v${nodesData.db_leader.version})${pendingAcks['db_leader'] ? ' [WAIT ACK]' : ''}`,
          color: leaderId === 'db_leader' ? '#eab308' : '#3b82f6',
          isInteractive: true,
          isCrashed: !nodesStatus.db_leader,
          lag: leaderId === 'db_leader' ? undefined : 0,
        },
        position: { x: 320, y: 220 },
      },
      {
        id: 'db_f1',
        type: leaderId === 'db_f1' ? 'leaderDb' : 'replicaDb',
        data: {
          label: leaderId === 'db_f1' ? 'Node B (Master)' : 'Node B',
          subLabel: `Value: "${nodesData.db_f1.value}" (v${nodesData.db_f1.version})${pendingAcks['db_f1'] ? ' [WAIT ACK]' : ''}`,
          color: leaderId === 'db_f1' ? '#eab308' : '#a855f7',
          isInteractive: true,
          isCrashed: !nodesStatus.db_f1,
          lag: leaderId === 'db_f1' ? undefined : lags.db_f1,
        },
        position: { x: 600, y: 100 },
      },
      {
        id: 'db_f2',
        type: leaderId === 'db_f2' ? 'leaderDb' : 'replicaDb',
        data: {
          label: leaderId === 'db_f2' ? 'Node C (Master)' : 'Node C',
          subLabel: `Value: "${nodesData.db_f2.value}" (v${nodesData.db_f2.version})${pendingAcks['db_f2'] ? ' [WAIT ACK]' : ''}`,
          color: leaderId === 'db_f2' ? '#eab308' : '#f97316',
          isInteractive: true,
          isCrashed: !nodesStatus.db_f2,
          lag: leaderId === 'db_f2' ? undefined : lags.db_f2,
        },
        position: { x: 600, y: 340 },
      },
    ]);
  }, [leaderId, nodesStatus, nodesData, lastClientWriteValue, pendingAcks, setNodes]);

  // Execute a write request
  const handleWrite = (val) => {
    if (!val.trim()) return;
    if (isSending) return;
    setIsSending(true);

    const activeLeader = leaderId;
    addLog(`Client sending Write request: "${val}" to Leader (${activeLeader})`, 'write');

    // Packet from client to active leader
    const clientToLeaderEdgeId = `e-client-${activeLeader}`;

    pushPacket(
      clientToLeaderEdgeId,
      '#0ea5e9',
      false,
      () => {
        // Upon arriving at the Leader
        if (!nodesStatus[activeLeader]) {
          addLog(`❌ Write Failed! Leader node (${activeLeader}) is offline.`, 'error');
          setIsSending(false);
          return;
        }

        const nextVersion = nodesData[activeLeader].version + 1;

        if (replicationMode === 'SYNC') {
          // SYNCHRONOUS REPLICATION
          addLog(
            `Leader received write. Pre-writing "${val}" (uncommitted). Sending synchronous replication packets...`,
            'replicate'
          );

          // Find other nodes
          const followers = Object.keys(nodesData).filter((id) => id !== activeLeader);
          const acksToReceive = [...followers];
          const acksReceived = [];

          // Set pending acks state
          setPendingAcks((prev) => {
            const next = { ...prev };
            followers.forEach((f) => {
              next[f] = true;
            });
            return next;
          });

          // Track active sync write in a ref so we can trigger/unblock if nodes come online
          activeWriteRef.current = {
            value: val,
            version: nextVersion,
            leader: activeLeader,
            followers,
            acksReceived,
            completeWrite: () => {
              // Commit on Leader
              setNodesData((prev) => ({
                ...prev,
                [activeLeader]: { value: val, version: nextVersion },
              }));
              setPendingAcks({ db_leader: false, db_f1: false, db_f2: false });
              addLog(
                `✅ All synchronous replicas acknowledged! Committing locally on Leader and returning Success to Client.`,
                'success'
              );

              // Success Packet back to Client
              pushPacket(
                clientToLeaderEdgeId,
                '#22d3ee',
                true,
                () => {
                  addLog(
                    `🎉 Write Success! Client confirmed "${val}" is written (v${nextVersion}).`,
                    'success'
                  );
                  setLastClientWriteValue(val);
                  setIsSending(false);
                  activeWriteRef.current = null;
                },
                'Success'
              );
            },
          };

          // Fire replication packets to each follower
          followers.forEach((follower) => {
            if (nodesStatus[follower]) {
              const speed = getSpeed(follower);
              pushPacket(
                `e-${activeLeader}-${follower}`,
                '#3b82f6',
                false,
                () => {
                  // On arrival at online follower
                  if (!nodesStatus[follower]) {
                    addLog(
                      `⚠️ Synchronous write blocked! Replica ${follower} went offline during transmission.`,
                      'error'
                    );
                    return;
                  }

                  // Update follower immediately
                  setNodesData((prev) => ({
                    ...prev,
                    [follower]: { value: val, version: nextVersion },
                  }));
                  addLog(
                    `Replica ${follower} updated to "${val}" (v${nextVersion}). Sending ACK to Leader...`,
                    'replicate'
                  );

                  // Send ACK packet back to Leader
                  pushPacket(
                    `e-${activeLeader}-${follower}`,
                    '#10b981',
                    true,
                    () => {
                      addLog(`Leader received ACK from Replica ${follower}.`, 'replicate');

                      setPendingAcks((prev) => ({ ...prev, [follower]: false }));

                      if (
                        activeWriteRef.current &&
                        !activeWriteRef.current.acksReceived.includes(follower)
                      ) {
                        activeWriteRef.current.acksReceived.push(follower);

                        // Check if we have ACKs from all expected followers
                        if (
                          activeWriteRef.current.acksReceived.length ===
                          activeWriteRef.current.followers.length
                        ) {
                          activeWriteRef.current.completeWrite();
                        }
                      }
                    },
                    'ACK',
                    speed
                  );
                },
                `Replicate v${nextVersion}`,
                speed
              );
            } else {
              addLog(`❌ Replica ${follower} is OFFLINE. Synchronous write is BLOCKED!`, 'error');
              // Write hangs because replica is offline
            }
          });
        } else {
          // ASYNCHRONOUS REPLICATION
          addLog(
            `Leader received write. Committing "${val}" locally (v${nextVersion}). Returning immediate Success to Client.`,
            'success'
          );

          // Update Leader data immediately
          setNodesData((prev) => ({
            ...prev,
            [activeLeader]: { value: val, version: nextVersion },
          }));

          // Send Success ACK back to Client immediately
          pushPacket(
            clientToLeaderEdgeId,
            '#22d3ee',
            true,
            () => {
              addLog(`🎉 Write Success (Async)! Client confirmed "${val}".`, 'success');
              setLastClientWriteValue(val);
              setIsSending(false);
            },
            'Success'
          );

          // Fire replication packets in the background (fire-and-forget)
          const followers = Object.keys(nodesData).filter((id) => id !== activeLeader);
          followers.forEach((follower) => {
            if (nodesStatus[follower]) {
              const speed = getSpeed(follower);
              addLog(
                `Leader sending asynchronous replication background stream to ${follower}.`,
                'replicate'
              );

              pushPacket(
                `e-${activeLeader}-${follower}`,
                '#c084fc',
                false,
                () => {
                  if (nodesStatus[follower]) {
                    setNodesData((prev) => ({
                      ...prev,
                      [follower]: { value: val, version: nextVersion },
                    }));
                    addLog(
                      `Replica ${follower} caught up with async stream. Value is now "${val}" (v${nextVersion}).`,
                      'replicate'
                    );
                  } else {
                    addLog(
                      `Replica ${follower} went offline before background async stream arrived. Packet dropped!`,
                      'error'
                    );
                  }
                },
                `Replicate v${nextVersion}`,
                speed
              );
            } else {
              addLog(
                `Leader async background stream to ${follower} skipped (node is offline).`,
                'replicate'
              );
            }
          });
        }
      },
      `Write: "${val}"`
    );
  };

  // Perform a read request
  const handleRead = (targetNode) => {
    if (isSending) return;
    setIsSending(true);

    addLog(`Client sending Read request to node: ${targetNode}`, 'read');
    const edgeId = `e-client-${targetNode}`;

    pushPacket(
      edgeId,
      '#22c55e',
      false,
      () => {
        // Arrives at node
        if (!nodesStatus[targetNode]) {
          addLog(`❌ Read Failed! Node ${targetNode} is offline.`, 'error');
          setIsSending(false);
          return;
        }

        const nodeState = nodesData[targetNode];
        addLog(
          `Node ${targetNode} processed read. Returning value: "${nodeState.value}" (v${nodeState.version})`,
          'read'
        );

        // Return packet to Client
        pushPacket(
          edgeId,
          '#22c55e',
          true,
          () => {
            setIsSending(false);

            // Check for STALE READ (Replication Lag)
            if (nodeState.value !== lastClientWriteValue) {
              addLog(
                `⚠️ STALE READ DETECTED! Client expected "${lastClientWriteValue}" but got stale value "${nodeState.value}" (v${nodeState.version}) from Replica ${targetNode}!`,
                'error'
              );
            } else {
              addLog(
                `✅ Consistent Read Success! Read up-to-date value "${nodeState.value}".`,
                'success'
              );
            }
          },
          `Value: "${nodeState.value}"`
        );
      },
      'READ'
    );
  };

  // Automated load-balanced read (random online replica)
  const handleLoadBalancedRead = () => {
    const activeNodes = Object.keys(nodesStatus).filter((id) => nodesStatus[id]);
    if (activeNodes.length === 0) {
      addLog('❌ Load Balanced Read Failed! All database nodes are offline.', 'error');
      return;
    }
    const randomNode = activeNodes[Math.floor(Math.random() * activeNodes.length)];
    handleRead(randomNode);
  };

  // Fault Injection: Toggle Node Online/Offline
  const toggleNodeStatus = (nodeId) => {
    const isNowOnline = !nodesStatus[nodeId];

    setNodesStatus((prev) => ({
      ...prev,
      [nodeId]: isNowOnline,
    }));

    if (isNowOnline) {
      addLog(`Node ${nodeId} is back ONLINE.`, 'system');

      // Catch up on replication if behind leader
      const currentLeader = leaderId;
      if (nodeId !== currentLeader) {
        const leaderVersion = nodesData[currentLeader].version;
        const followerVersion = nodesData[nodeId].version;

        if (followerVersion < leaderVersion) {
          addLog(
            `Detecting lag on restored node ${nodeId} (v${followerVersion} vs Leader v${leaderVersion}). Triggering Catch-up WAL sync!`,
            'replicate'
          );

          const speed = getSpeed(nodeId);
          pushPacket(
            `e-${currentLeader}-${nodeId}`,
            '#f472b6',
            false,
            () => {
              setNodesData((prev) => ({
                ...prev,
                [nodeId]: { ...prev[currentLeader] },
              }));
              addLog(
                `Replica ${nodeId} fully synchronized catch-up. Now at v${leaderVersion}.`,
                'success'
              );

              // If there's an active synchronous write blocked waiting for this node, try to trigger ACK!
              if (
                activeWriteRef.current &&
                activeWriteRef.current.leader === currentLeader &&
                nodeId === activeWriteRef.current.followers.find((f) => f === nodeId)
              ) {
                addLog(`Resuming blocked synchronous write for replica ${nodeId}...`, 'replicate');

                pushPacket(
                  `e-${currentLeader}-${nodeId}`,
                  '#10b981',
                  true,
                  () => {
                    setPendingAcks((prev) => ({ ...prev, [nodeId]: false }));
                    if (
                      activeWriteRef.current &&
                      !activeWriteRef.current.acksReceived.includes(nodeId)
                    ) {
                      activeWriteRef.current.acksReceived.push(nodeId);
                      if (
                        activeWriteRef.current.acksReceived.length ===
                        activeWriteRef.current.followers.length
                      ) {
                        activeWriteRef.current.completeWrite();
                      }
                    }
                  },
                  'ACK',
                  speed
                );
              }
            },
            `WAL Sync v${leaderVersion}`,
            speed
          );
        }
      } else {
        // The leader came back online. Did someone else take over?
        // Split brain protection check
        if (currentLeader !== nodeId) {
          addLog(
            `Old leader ${nodeId} came back online. Detecting that a new leader is active. Demoting itself to Replica.`,
            'system'
          );
        }
      }
    } else {
      addLog(`💥 Node ${nodeId} went OFFLINE (Crashed!).`, 'error');

      // If leader goes offline, notify user they need to perform failover
      if (nodeId === leaderId) {
        addLog(
          `⚠️ active Leader is OFFLINE! Writes will fail. Please perform a Failover / Leader Election!`,
          'error'
        );
      }
    }
  };

  // Perform Failover / Leader Election
  const performFailover = () => {
    // Find all online replicas
    const onlineFollowers = Object.keys(nodesStatus).filter(
      (id) => id !== leaderId && nodesStatus[id]
    );

    if (onlineFollowers.length === 0) {
      addLog(`❌ Failover Failed! No online replica is available to elect as leader!`, 'error');
      return;
    }

    // Elect replica with highest version to avoid data loss!
    let bestReplica = onlineFollowers[0];
    let highestVersion = nodesData[bestReplica].version;

    for (let i = 1; i < onlineFollowers.length; i++) {
      const current = onlineFollowers[i];
      if (nodesData[current].version > highestVersion) {
        bestReplica = current;
        highestVersion = nodesData[current].version;
      }
    }

    addLog(
      `🗳️ Leader election initiated. Online replicas: ${onlineFollowers.join(', ')}`,
      'system'
    );
    addLog(
      `🎉 Replica ${bestReplica} elected as the new 👑 Leader! (Highest version: v${highestVersion})`,
      'success'
    );

    // Abort active write refs since old leadership failed
    if (activeWriteRef.current) {
      addLog(`⚠️ Aborting stale synchronous write from dead leader.`, 'error');
      activeWriteRef.current = null;
      setPendingAcks({ db_leader: false, db_f1: false, db_f2: false });
      setIsSending(false);
    }

    setLeaderId(bestReplica);
  };

  // Randomize write input
  const randomizeWriteInput = () => {
    const examples = [
      'Scale to 1M Users',
      'Deploy to Kubernetes',
      'Optimize SQL Queries',
      'Design Distributed Lock',
      'Implement Redis Cache',
      'Secure TLS Handshake',
      'Shard Database Users',
    ];
    let pick = examples[Math.floor(Math.random() * examples.length)];
    while (pick === writeInput) {
      pick = examples[Math.floor(Math.random() * examples.length)];
    }
    setWriteInput(pick);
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
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>

        {/* Legend Overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            Packet Legend
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--sb-accent)] inline-block animate-pulse" />
            <span>Write Traffic</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block animate-pulse" />
            <span>Read Traffic</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block animate-pulse" />
            <span>Async Replicate</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block animate-pulse" />
            <span>Sync Replicate</span>
          </div>
        </div>
      </div>

      {/* 2. Educational & Control Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Database className="text-blue-400" size={24} /> Database Replication
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-blue-500/70 uppercase font-semibold mb-4">
          CONCEPT: DATA REDUNDANCY
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Replication keeps identical copies of your database across several servers. This lab
          models the standard <strong>Leader-Follower (Master-Slave)</strong> pattern, demonstrating
          crucial trade-offs like sync vs async lag, write-availability, and automatic failovers.
        </p>

        {/* Core Simulation Controls */}
        <div className="space-y-4 mb-6 flex-1">
          {/* Write Data Box */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4">
            <div className="flex items-center gap-1.5 text-[var(--sb-accent-ink)] font-bold text-xs uppercase tracking-wider mb-2">
              <Zap size={14} /> Write Data (Leader Only)
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={writeInput}
                onChange={(e) => setWriteInput(e.target.value)}
                maxLength={25}
                placeholder="Enter string to write"
                className="flex-1 bg-black border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-[var(--sb-ink)] focus:outline-none focus:border-cyan-400"
              />
              <button
                onClick={randomizeWriteInput}
                title="Randomize input"
                className="px-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors cursor-pointer"
              >
                🎲
              </button>
            </div>

            <button
              onClick={() => handleWrite(writeInput)}
              disabled={isSending || !nodesStatus[leaderId]}
              className="mt-3.5 w-full sb-btn-primary disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold py-2 rounded transition-all hover: cursor-pointer"
            >
              {!nodesStatus[leaderId]
                ? 'Leader Offline - Writes Blocked'
                : isSending
                  ? 'Request Flying...'
                  : `SET message = "${writeInput}"`}
            </button>
          </div>

          {/* Replication Mode Selector */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-purple-400 font-bold text-xs uppercase tracking-wider">
              <Sliders size={14} /> Replication Trade-Offs
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setReplicationMode('ASYNC')}
                className={`py-2 px-3 rounded text-center transition-all cursor-pointer ${
                  replicationMode === 'ASYNC'
                    ? 'bg-purple-600 border border-purple-400 text-white font-bold'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <div className="text-[11px] font-bold">Asynchronous</div>
                <div className="text-[8px] opacity-70">Low Latency, Stale Reads</div>
              </button>

              <button
                onClick={() => setReplicationMode('SYNC')}
                className={`py-2 px-3 rounded text-center transition-all cursor-pointer ${
                  replicationMode === 'SYNC'
                    ? 'bg-blue-600 border border-blue-400 text-white font-bold'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <div className="text-[11px] font-bold">Synchronous</div>
                <div className="text-[8px] opacity-70">Strict Consistency, Blocked Writes</div>
              </button>
            </div>

            {/* Explanatory Snippet */}
            <p className="text-[10px] text-slate-400 leading-normal bg-[var(--sb-surface-subtle)] p-2 rounded border border-slate-800/80">
              {replicationMode === 'ASYNC' ? (
                <span>
                  <b>Asynchronous</b> replication responds "Success" immediately after leader
                  commits. Replicas update in the background. <b>Trade-off:</b> Low write latency,
                  but client reads from replicas are highly prone to stale/lagged data.
                </span>
              ) : (
                <span>
                  <b>Synchronous</b> replication blocks the user's write until replicas acknowledge
                  completion.
                  <b>Trade-off:</b> Complete consistency, but writes suffer the latency of the
                  slowest replica. If a replica crashes, writes hang/block entirely!
                </span>
              )}
            </p>
          </div>

          {/* Read Data Box */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-green-400 font-bold text-xs uppercase tracking-wider">
              <Database size={14} /> Scale Reads (Distribute Load)
            </div>

            <p className="text-[10px] text-slate-400">
              Reading from replicas relieves load on the Leader but exposes client to Replication
              Lag.
            </p>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => handleRead(leaderId)}
                disabled={isSending || !nodesStatus[leaderId]}
                className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-[var(--sb-ink)] font-mono text-[10px] py-1.5 rounded transition-all cursor-pointer"
              >
                Read from Leader
              </button>
              <button
                onClick={() => handleRead('db_f1')}
                disabled={isSending || !nodesStatus.db_f1}
                className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-[var(--sb-ink)] font-mono text-[10px] py-1.5 rounded transition-all cursor-pointer"
              >
                Read from Replica B ({lags.db_f1}s)
              </button>
              <button
                onClick={() => handleRead('db_f2')}
                disabled={isSending || !nodesStatus.db_f2}
                className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-[var(--sb-ink)] font-mono text-[10px] py-1.5 rounded transition-all cursor-pointer"
              >
                Read from Replica C ({lags.db_f2}s)
              </button>
              <button
                onClick={handleLoadBalancedRead}
                disabled={isSending}
                className="bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 font-bold text-[10px] py-1.5 rounded transition-all cursor-pointer"
              >
                Load-Balanced Read
              </button>
            </div>
          </div>

          {/* Network and Lag Configuration */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-yellow-400 font-bold text-xs uppercase tracking-wider">
              <Sliders size={14} /> Replica Lag Sliders
            </div>

            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-[10px] text-slate-400 font-mono mb-1">
                  <span>Replica B Lag:</span>
                  <span className="text-purple-400 font-bold">{lags.db_f1}s</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="4"
                  step="0.5"
                  value={lags.db_f1}
                  onChange={(e) =>
                    setLags((prev) => ({ ...prev, db_f1: parseFloat(e.target.value) }))
                  }
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10px] text-slate-400 font-mono mb-1">
                  <span>Replica C Lag:</span>
                  <span className="text-orange-400 font-bold">{lags.db_f2}s</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="4"
                  step="0.5"
                  value={lags.db_f2}
                  onChange={(e) =>
                    setLags((prev) => ({ ...prev, db_f2: parseFloat(e.target.value) }))
                  }
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>
            </div>
          </div>

          {/* Fault Injection: Kill & Failover */}
          <FaultInjectionPanel
            nodesStatus={nodesStatus}
            onToggleNode={toggleNodeStatus}
            onPerformFailover={performFailover}
            isLeaderOffline={!nodesStatus[leaderId]}
          />

          {/* Database States Grid */}
          <DatabaseStatusTable
            nodesData={nodesData}
            nodesStatus={nodesStatus}
            leaderId={leaderId}
          />

          {/* Real-time Event Logger Terminal */}
          <TerminalLog logs={logs} onClear={() => setLogs([])} />
        </div>
      </div>
    </div>
  );
}
