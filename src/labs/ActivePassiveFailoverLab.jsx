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
  HelpCircle,
  Activity,
  ShieldAlert,
} from 'lucide-react';

export default function ActivePassiveFailoverLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'ACTIVE_PASSIVE_FLOW' | 'STANDBY_PROMOTION'
  const [scenario, setScenario] = useState('ACTIVE_PASSIVE_FLOW');
  const [isRunning, setIsRunning] = useState(false);

  // Regional States
  const [isActiveCrashed, setIsActiveCrashed] = useState(false);
  const [isPassivePromoted, setIsPassivePromoted] = useState(false);

  // States
  const [activeDbVal, setActiveDbVal] = useState(100);
  const [passiveDbVal, setPassiveDbVal] = useState(100);

  // Metrics
  const [totalRequests, setTotalRequests] = useState(0);
  const [failoverSeconds, setFailoverSeconds] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Active-Passive Failover engine online. 100% of production writes routing to Primary Region A.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const failoverTimerRef = useRef(null);
  const failoverSecsRef = useRef(0);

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
    return () => {
      cancelAnimationFrame(requestRef.current);
      clearInterval(failoverTimerRef.current);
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
          label: 'Web Clients',
          subLabel: 'Fires transaction writes',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // DNS Anycast Router
      {
        id: 'dns_router',
        type: 'proxy',
        data: {
          label: 'DNS Anycast',
          subLabel: isPassivePromoted ? 'Routed: Region B' : 'Routed: Region A',
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 230, y: 190 },
      },
      // Region A (Active Primary)
      {
        id: 'app_active',
        type: 'server',
        data: {
          label: 'Region A Server',
          subLabel: isActiveCrashed ? 'OFFLINE (Crashed) ❌' : 'Role: ACTIVE LEADER 🟢',
          color: isActiveCrashed ? '#f43f5e' : '#3b82f6',
          isCrashed: isActiveCrashed,
          isInteractive: true,
        },
        position: { x: 480, y: 50 },
      },
      {
        id: 'db_active',
        type: 'db',
        data: {
          label: 'Postgres A',
          subLabel: isActiveCrashed ? 'OFFLINE ❌' : `State: $${activeDbVal}`,
          color: isActiveCrashed ? '#f43f5e' : '#eab308',
          isCrashed: isActiveCrashed,
          isInteractive: true,
        },
        position: { x: 690, y: 50 },
      },
      // Region B (Passive Warm Standby)
      {
        id: 'app_passive',
        type: 'server',
        data: {
          label: 'Region B Server',
          subLabel: isPassivePromoted ? 'Role: ACTIVE LEADER 🟢' : 'Role: STANDBY IDLE 💤',
          color: isPassivePromoted ? '#3b82f6' : '#64748b',
          isInteractive: true,
        },
        position: { x: 480, y: 310 },
      },
      {
        id: 'db_passive',
        type: 'db',
        data: {
          label: 'Postgres B',
          subLabel: `State: $${passiveDbVal}`,
          color: isPassivePromoted ? '#eab308' : '#a855f7',
          isInteractive: true,
        },
        position: { x: 690, y: 310 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-dns',
        source: 'client_app',
        target: 'dns_router',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-dns-active',
        source: 'dns_router',
        target: 'app_active',
        type: 'packetEdge',
        style: {
          stroke: isActiveCrashed ? '#f43f5e' : '#3b82f6',
          opacity: isPassivePromoted ? 0.15 : 1,
        },
        data: { color: isActiveCrashed ? '#f43f5e' : '#3b82f6', packets: [] },
      },
      {
        id: 'e-dns-passive',
        source: 'dns_router',
        target: 'app_passive',
        type: 'packetEdge',
        style: {
          stroke: isPassivePromoted ? '#3b82f6' : '#64748b',
          opacity: isPassivePromoted ? 1 : 0.15,
        },
        data: { color: isPassivePromoted ? '#3b82f6' : '#64748b', packets: [] },
      },

      {
        id: 'e-app-db-active',
        source: 'app_active',
        target: 'db_active',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: isPassivePromoted ? 0.15 : 1 },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-app-db-passive',
        source: 'app_passive',
        target: 'db_passive',
        type: 'packetEdge',
        style: { stroke: isPassivePromoted ? '#eab308' : '#64748b' },
        data: { color: isPassivePromoted ? '#eab308' : '#64748b', packets: [] },
      },

      // Async replication warm channel from primary active database to standby replica
      {
        id: 'e-active-passive-sync',
        source: 'db_active',
        target: 'db_passive',
        type: 'packetEdge',
        style: {
          stroke: '#a855f7',
          strokeDasharray: '4 4',
          opacity: isActiveCrashed || isPassivePromoted ? 0.15 : 1,
        },
        data: { color: '#a855f7', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, isActiveCrashed, isPassivePromoted, activeDbVal, passiveDbVal, setNodes, setEdges]);

  // Execute Active-Passive write transaction
  const handleWriteTransaction = () => {
    if (isRunning) return;
    setIsRunning(true);
    setTotalRequests((prev) => prev + 1);

    addLog('[Client] Ingress: Request initiated. Querying DNS Anycast router...', 'read');
    updateNodeData('client_app', { subLabel: 'Sending write...' });

    // Client -> DNS
    pushPacket('e-client-dns', '#22d3ee', false, () => {
      if (isActiveCrashed && !isPassivePromoted) {
        // Active crashed and Standby not yet promoted (Outage!)
        addLog(
          '💥 [DNS Outage] Active Region A is DOWN, and Standby Region B has not been promoted. Transaction aborted!',
          'error'
        );
        updateNodeData('dns_router', { subLabel: 'Outage (503 Service Unavailable) ❌' });

        pushPacket(
          'e-client-dns',
          '#f43f5e',
          true,
          () => {
            updateNodeData('client_app', { subLabel: 'Transaction Failed' });
            setIsRunning(false);
          },
          '503 OUTAGE'
        );
        return;
      }

      // Determine active target
      const isRoutePassive = isPassivePromoted;
      const targetAppEdge = isRoutePassive ? 'e-dns-passive' : 'e-dns-active';
      const targetApp = isRoutePassive ? 'app_passive' : 'app_active';
      const targetDbEdge = isRoutePassive ? 'e-app-db-passive' : 'e-app-db-active';
      const targetDb = isRoutePassive ? 'db_passive' : 'db_active';

      const nextVal = isRoutePassive ? passiveDbVal + 100 : activeDbVal + 100;

      addLog(
        `[DNS Anycast] Routing write request to active ${isRoutePassive ? 'Region B (Standby promoted)' : 'Region A (Primary)'} datacenter.`,
        'system'
      );
      updateNodeData('dns_router', {
        subLabel: `Routing to Region ${isRoutePassive ? 'B' : 'A'}...`,
      });

      // DNS -> App Server
      pushPacket(targetAppEdge, isRoutePassive ? '#a855f7' : '#3b82f6', false, () => {
        addLog(
          `[${isRoutePassive ? 'Region B Server' : 'Region A Server'}] Committing local transaction.`,
          'system'
        );

        // Server -> DB
        pushPacket(targetDbEdge, isRoutePassive ? '#eab308' : '#3b82f6', false, () => {
          if (isRouteUsable(isRoutePassive)) {
            if (isRoutePassive) setPassiveDbVal(nextVal);
            else setActiveDbVal(nextVal);

            addLog(
              `[${isRoutePassive ? 'Postgres B' : 'Postgres A'}] Committed local write transaction. State: $${nextVal}.`,
              'success'
            );

            pushPacket(targetDbEdge, '#eab308', true, () => {
              pushPacket(targetAppEdge, '#3b82f6', true, () => {
                pushPacket(
                  'e-client-dns',
                  '#10b981',
                  true,
                  () => {
                    addLog('🎉 Success! Transaction completed successfully in 12ms.', 'success');
                    updateNodeData('client_app', { subLabel: 'Web Clients' });
                    updateNodeData('dns_router', {
                      subLabel: `Routed: Region ${isRoutePassive ? 'B' : 'A'}`,
                    });
                    setIsRunning(false);

                    // Trigger asynchronous background warm replication (only if Active is running!)
                    if (!isRoutePassive) {
                      triggerWarmStandbyReplication(nextVal);
                    }
                  },
                  '201 Created'
                );
              });
            });
          }
        });
      });
    });

    const isRouteUsable = (isRoutePassive) => {
      if (!isRoutePassive && isActiveCrashed) {
        addLog('❌ [App Server] Database connection lost! Process timed out.', 'error');
        return false;
      }
      return true;
    };

    const triggerWarmStandbyReplication = (valToSync) => {
      if (isActiveCrashed || isPassivePromoted) return;

      addLog(
        '[Replication Backplane] Asynchronously replication log frames from Postgres A -> Postgres B Standby...',
        'replicate'
      );

      pushPacket(
        'e-active-passive-sync',
        '#a855f7',
        false,
        () => {
          setPassiveDbVal(valToSync);
          addLog(
            `[Postgres B] Warm Standby updated successfully to $${valToSync} (Pre-populated, ready for failover).`,
            'success'
          );
        },
        'SYNC_REPLICA'
      );
    };
  };

  // Trigger manual or automatic active-passive failover
  const handleFailoverAndPromotion = () => {
    if (isRunning || !isActiveCrashed || isPassivePromoted) return;
    setIsRunning(true);

    addLog('[Failover Orchestrator] Starting Active-Passive failover sequence...', 'write');
    failoverSecsRef.current = 3;
    setFailoverSeconds(3);

    // Countdown simulating promotion latency
    clearInterval(failoverTimerRef.current);
    failoverTimerRef.current = setInterval(() => {
      if (failoverSecsRef.current <= 1) {
        clearInterval(failoverTimerRef.current);
        failoverSecsRef.current = 0;
        setFailoverSeconds(0);
        setIsPassivePromoted(true);
        setIsRunning(false);
        addLog(
          '🗳️ [Standby Promotion] Promoting Postgres B Replica to PRIMARY LEADER. Initializing write sockets...',
          'replicate'
        );
        addLog(
          '[DNS Router] Pointers updated! Re-routing 100% of production traffic to Region B Standby. Recovery Complete!',
          'success'
        );
      } else {
        failoverSecsRef.current -= 1;
        setFailoverSeconds(failoverSecsRef.current);
        addLog(
          `[Failover Orchestrator] Promoting Standby... (Downtime: ${failoverSecsRef.current}s remaining)`,
          'system'
        );
      }
    }, 1000);
  };

  const handleCrashLeaderA = () => {
    if (isRunning) return;
    setIsActiveCrashed(true);
    addLog(
      '💥 [Failing Injector] Active Region A datacenter crashed completely! Writes blocked.',
      'error'
    );
  };

  const handleReset = () => {
    clearInterval(failoverTimerRef.current);
    failoverSecsRef.current = 0;
    packetsRef.current = [];
    setActiveDbVal(100);
    setPassiveDbVal(100);
    setIsActiveCrashed(false);
    setIsPassivePromoted(false);
    setTotalRequests(0);
    setFailoverSeconds(0);
    setIsRunning(false);
    addLog('Active-Passive Warm Standby Failover cluster reset.', 'system');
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
            Active-Passive Failover
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full inline-block" />
            <span className="text-slate-300">Active Region A (Primary / Accepts Writes)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#64748b] rounded-full inline-block animate-pulse" />
            <span className="text-purple-400 font-bold">
              Passive Region B (Warm Standby / Idle)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-yellow-400">Database replica state updated dynamically</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Active-Passive
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: WARM STANDBY PROMOTION FAILOVER
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Active-Active geo-replication introduces high multi-master write conflict risks.{' '}
          <strong>Active-Passive Failover</strong> bypasses this by directing 100% of production
          writes to a single <strong>Primary Region A</strong>. A secondary{' '}
          <strong>Region B (Warm Standby)</strong> remains completely idle as an asynchronous
          replica. If Primary crashes, the standby database is promoted to Primary Leader and
          traffic redirects.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Ingress Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'ACTIVE_PASSIVE_FLOW', label: 'Warm Ingress Flow' },
                { id: 'STANDBY_PROMOTION', label: 'Standby Promotion' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'ACTIVE_PASSIVE_FLOW' ? 'Warm Ingress Flow & Async Replication' : 'Primary Crash & Standby Promotion Failover'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'ACTIVE_PASSIVE_FLOW' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Active Ingress & Replication
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal mb-1">
                Fires writes. Transactions commit locally on Postgres A, immediately triggering
                asynchronous replication over the WAN to keep the standby Postgres B database "warm"
                and synced!
              </p>

              <button
                onClick={handleWriteTransaction}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Submit Transaction (Write $100)
              </button>
            </div>
          )}

          {scenario === 'STANDBY_PROMOTION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide">
                Standby Promotion Failover
              </h4>
              <p className="text-[11px] text-slate-400 mb-2 leading-relaxed">
                Click Crash Leader. Ingress writes will block. Click Trigger Failover: watch the
                orchestrator promote the warm standby Postgres B database to "Leader", spin up App
                Server B, and recover traffic!
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Region A Primary Status:</span>
                  <span
                    className={
                      isActiveCrashed ? 'text-red-500 font-bold animate-pulse' : 'text-emerald-400'
                    }
                  >
                    {isActiveCrashed ? 'OFFLINE' : 'ONLINE'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Region B Standby Role:</span>
                  <span
                    className={
                      isPassivePromoted ? 'text-emerald-400 font-bold' : 'text-slate-400 font-light'
                    }
                  >
                    {isPassivePromoted ? 'PROMOTED LEADER' : 'PASSIVE REPLICA'}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 text-xs">
                <button
                  onClick={handleCrashLeaderA}
                  disabled={isRunning || isActiveCrashed}
                  className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-mono py-1.5 rounded cursor-pointer disabled:opacity-30"
                >
                  Crash Region A
                </button>
                <button
                  onClick={handleFailoverAndPromotion}
                  disabled={isRunning || !isActiveCrashed || isPassivePromoted}
                  className="flex-grow bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 font-mono"
                >
                  {failoverSeconds ? `Promoting (${failoverSeconds}s)` : 'Trigger Failover'}
                </button>
              </div>

              {isPassivePromoted && (
                <button
                  onClick={handleWriteTransaction}
                  disabled={isRunning}
                  className="w-full border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-mono py-2 rounded text-xs cursor-pointer mt-1"
                >
                  Write to Promoted Region B
                </button>
              )}
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Failover State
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
