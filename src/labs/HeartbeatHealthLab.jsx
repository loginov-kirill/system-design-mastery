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
  Activity,
  Heart,
} from 'lucide-react';

export default function HeartbeatHealthLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'PING_PONG_PROBES' | 'HEARTBEAT_GENERATION'
  const [scenario, setScenario] = useState('PING_PONG_PROBES');
  const [isRunning, setIsRunning] = useState(false);

  // Health states
  const [isServer1Offline, setIsServer1Offline] = useState(false);
  const [isServer2Offline, setIsServer2Offline] = useState(false);

  const [server1FailsCount, setServer1FailsCount] = useState(0);
  const [server2FailsCount, setServer2FailsCount] = useState(0);

  const [server1HeartbeatRemaining, setServer1HeartbeatRemaining] = useState(10);
  const [server2HeartbeatRemaining, setServer2HeartbeatRemaining] = useState(10);

  const s1FailsRef = useRef(0);
  const s2FailsRef = useRef(0);
  const s1TtlRef = useRef(10);
  const s2TtlRef = useRef(10);
  useEffect(() => {
    s1FailsRef.current = server1FailsCount;
  }, [server1FailsCount]);
  useEffect(() => {
    s2FailsRef.current = server2FailsCount;
  }, [server2FailsCount]);
  useEffect(() => {
    s1TtlRef.current = server1HeartbeatRemaining;
  }, [server1HeartbeatRemaining]);
  useEffect(() => {
    s2TtlRef.current = server2HeartbeatRemaining;
  }, [server2HeartbeatRemaining]);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Health Check controller online. Periodic ping-pong checking active.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const pollTimerRef = useRef(null);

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
    const isNode1Pruned =
      server1FailsCount >= 3 ||
      (scenario === 'HEARTBEAT_GENERATION' && server1HeartbeatRemaining <= 0);
    const isNode2Pruned =
      server2FailsCount >= 3 ||
      (scenario === 'HEARTBEAT_GENERATION' && server2HeartbeatRemaining <= 0);

    const layoutNodes = [
      {
        id: 'load_balancer',
        type: 'proxy',
        data: {
          label: 'Load Balancer',
          subLabel:
            scenario === 'PING_PONG_PROBES'
              ? `Probing: sequential HTTP`
              : 'Discovery: heartbeat logs',
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 40, y: 190 },
      },
      // Application server 1
      {
        id: 'server_1',
        type: 'server',
        data: {
          label: 'App Server #1',
          subLabel: isServer1Offline
            ? 'CRASHED (Offline) ❌'
            : isNode1Pruned
              ? 'PRUNED (Offline) 🔴'
              : 'Status: ONLINE (Healthy) 🟢',
          color: isServer1Offline || isNode1Pruned ? '#f43f5e' : '#3b82f6',
          isCrashed: isServer1Offline,
          isInteractive: true,
        },
        position: { x: 400, y: 70 },
      },
      // Application server 2
      {
        id: 'server_2',
        type: 'server',
        data: {
          label: 'App Server #2',
          subLabel: isServer2Offline
            ? 'CRASHED (Offline) ❌'
            : isNode2Pruned
              ? 'PRUNED (Offline) 🔴'
              : 'Status: ONLINE (Healthy) 🟢',
          color: isServer2Offline || isNode2Pruned ? '#f43f5e' : '#3b82f6',
          isCrashed: isServer2Offline,
          isInteractive: true,
        },
        position: { x: 400, y: 310 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-lb-server1',
        source: 'load_balancer',
        target: 'server_1',
        type: 'packetEdge',
        style: {
          stroke: isNode1Pruned ? '#f43f5e' : '#10b981',
          strokeDasharray: isNode1Pruned ? '3 3' : 'none',
        },
        data: { color: '#10b981', packets: [] },
      },
      {
        id: 'e-lb-server2',
        source: 'load_balancer',
        target: 'server_2',
        type: 'packetEdge',
        style: {
          stroke: isNode2Pruned ? '#f43f5e' : '#10b981',
          strokeDasharray: isNode2Pruned ? '3 3' : 'none',
        },
        data: { color: '#10b981', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    isServer1Offline,
    isServer2Offline,
    server1FailsCount,
    server2FailsCount,
    server1HeartbeatRemaining,
    server2HeartbeatRemaining,
    setNodes,
    setEdges,
  ]);

  // Handle active probing and passive heartbeat poll timers
  useEffect(() => {
    if (scenario === 'PING_PONG_PROBES') {
      clearInterval(pollTimerRef.current);

      // Setup active ping interval every 4 seconds
      pollTimerRef.current = setInterval(() => {
        runActivePingCycle();
      }, 4000);
    } else if (scenario === 'HEARTBEAT_GENERATION') {
      clearInterval(pollTimerRef.current);

      // Setup passive heartbeat receiver timers countdown
      pollTimerRef.current = setInterval(() => {
        if (s1TtlRef.current === 1 && isServer1Offline) {
          addLog(
            '[Discovery Registry] App Server #1 missing heartbeats for 10 seconds! Reaping from pool.',
            'error'
          );
          s1TtlRef.current = 0;
          setServer1HeartbeatRemaining(0);
        } else {
          const next1 = Math.max(0, s1TtlRef.current - 1);
          s1TtlRef.current = next1;
          setServer1HeartbeatRemaining(next1);
        }

        if (s2TtlRef.current === 1 && isServer2Offline) {
          addLog(
            '[Discovery Registry] App Server #2 missing heartbeats for 10 seconds! Reaping from pool.',
            'error'
          );
          s2TtlRef.current = 0;
          setServer2HeartbeatRemaining(0);
        } else {
          const next2 = Math.max(0, s2TtlRef.current - 1);
          s2TtlRef.current = next2;
          setServer2HeartbeatRemaining(next2);
        }

        // Trigger active heartbeat generation from healthy nodes
        if (!isServer1Offline) {
          pushPacket(
            'e-lb-server1',
            '#6366f1',
            true,
            () => {
              setServer1HeartbeatRemaining(10); // reset TTL
            },
            'HEARTBEAT'
          );
        }
        if (!isServer2Offline) {
          pushPacket(
            'e-lb-server2',
            '#6366f1',
            true,
            () => {
              setServer2HeartbeatRemaining(10); // reset TTL
            },
            'HEARTBEAT'
          );
        }
      }, 3000);
    }

    return () => clearInterval(pollTimerRef.current);
  }, [scenario, isServer1Offline, isServer2Offline]);

  // Run sequential active ping-pong check
  const runActivePingCycle = () => {
    addLog('[Load Balancer] Initiating active health ping-pong cycle...', 'system');

    // Ping Server 1
    pushPacket(
      'e-lb-server1',
      '#10b981',
      false,
      () => {
        if (isServer1Offline) {
          const nextCount = s1FailsRef.current + 1;
          s1FailsRef.current = nextCount;
          setServer1FailsCount(nextCount);
          addLog(
            `❌ [Server 1 Ping] Timeout! No response (Failure count: ${nextCount}/3).`,
            'error'
          );
          if (nextCount >= 3) {
            addLog(
              '🚨 [Server 1 Offline] Removing App Server #1 from load balancer active routing pool.',
              'error'
            );
          }
        } else {
          s1FailsRef.current = 0;
          setServer1FailsCount(0); // clear
          pushPacket(
            'e-lb-server1',
            '#10b981',
            true,
            () => {
              addLog('[Server 1 Ping] Received PONG. Server #1 remains healthy.', 'success');
            },
            'PONG'
          );
        }
      },
      'PING'
    );

    // Ping Server 2
    setTimeout(() => {
      pushPacket(
        'e-lb-server2',
        '#10b981',
        false,
        () => {
          if (isServer2Offline) {
            const nextCount = s2FailsRef.current + 1;
            s2FailsRef.current = nextCount;
            setServer2FailsCount(nextCount);
            addLog(
              `❌ [Server 2 Ping] Timeout! No response (Failure count: ${nextCount}/3).`,
              'error'
            );
            if (nextCount >= 3) {
              addLog(
                '🚨 [Server 2 Offline] Removing App Server #2 from active routing pool.',
                'error'
              );
            }
          } else {
            s2FailsRef.current = 0;
            setServer2FailsCount(0); // clear
            pushPacket(
              'e-lb-server2',
              '#10b981',
              true,
              () => {
                addLog('[Server 2 Ping] Received PONG. Server #2 remains healthy.', 'success');
              },
              'PONG'
            );
          }
        },
        'PING'
      );
    }, 1500);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setIsServer1Offline(false);
    setIsServer2Offline(false);
    setServer1FailsCount(0);
    setServer2FailsCount(0);
    setServer1HeartbeatRemaining(10);
    setServer2HeartbeatRemaining(10);
    setIsRunning(false);
    addLog('Health Checking simulator reset.', 'system');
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
            Health Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">Ping-Pong active HTTP Probes (Green)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#6366f1] rounded-full inline-block animate-pulse" />
            <span className="text-pink-400">Passive heartbeats UDP emission (Pink)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Activity className="text-[var(--sb-accent-ink)]" size={24} /> Health Checking
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: DISTRIBUTED HEARBEATS & ACTIVE PROBES
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Orchestrators (Kubernetes) and load balancers must monitor server health to prevent
          routing queries to dead nodes. This is achieved via{' '}
          <strong>Ping-Pong active probes</strong> (where the monitor polls `/healthz` continuously,
          pruning nodes after 3 failures) or <strong>Passive Heartbeat emissions</strong> (where
          instances emit heartbeats to a registry every few seconds).
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Health Method
            </h4>
            <ClientTabs
              tabs={[
                { id: 'PING_PONG_PROBES', label: 'Active Ping-Pong' },
                { id: 'HEARTBEAT_GENERATION', label: 'Passive Heartbeats' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched health check method to: ${tab === 'PING_PONG_PROBES' ? 'Active Ping-Pong Probes' : 'Passive Heartbeat Emissions'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'PING_PONG_PROBES' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Active Probing Diagnostics
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal mb-1">
                The load balancer polls servers continuously. Crash Server 2 and watch the failure
                count rise. Upon the 3rd fail, it is removed from the routing directory!
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Server #1 consecutive fails:</span>
                  <span
                    className={
                      server1FailsCount > 0
                        ? 'text-red-400 font-bold animate-pulse'
                        : 'text-emerald-400'
                    }
                  >
                    {server1FailsCount} / 3
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Server #2 consecutive fails:</span>
                  <span
                    className={
                      server2FailsCount > 0
                        ? 'text-red-400 font-bold animate-pulse'
                        : 'text-emerald-400'
                    }
                  >
                    {server2FailsCount} / 3
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setIsServer1Offline((prev) => !prev);
                    addLog(
                      `[Gateway] App Server #1 was brought ${!isServer1Offline ? 'OFFLINE' : 'ONLINE'}.`,
                      'system'
                    );
                  }}
                  className={`flex-1 font-mono text-[10px] py-1.5 rounded cursor-pointer border transition-colors ${
                    isServer1Offline
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {isServer1Offline ? 'Restore Server 1' : 'Crash Server 1'}
                </button>
                <button
                  onClick={() => {
                    setIsServer2Offline((prev) => !prev);
                    addLog(
                      `[Gateway] App Server #2 was brought ${!isServer2Offline ? 'OFFLINE' : 'ONLINE'}.`,
                      'system'
                    );
                  }}
                  className={`flex-1 font-mono text-[10px] py-1.5 rounded cursor-pointer border transition-colors ${
                    isServer2Offline
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {isServer2Offline ? 'Restore Server 2' : 'Crash Server 2'}
                </button>
              </div>
            </div>
          )}

          {scenario === 'HEARTBEAT_GENERATION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Passive Heartbeat TTLs
              </h4>
              <p className="text-[11px] text-slate-400">
                Servers actively emit heartbeats (pink packets). Crash Server 2. The discovery
                registry stops receiving packets, and the TTL timer countdowns to 0s, reaping the
                node!
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Server 1 Heartbeat TTL remaining:</span>
                  <span className="text-pink-400 font-bold">{server1HeartbeatRemaining}s</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Server 2 Heartbeat TTL remaining:</span>
                  <span
                    className={`font-bold ${server2HeartbeatRemaining < 4 ? 'text-red-400 animate-pulse font-semibold' : 'text-pink-400'}`}
                  >
                    {server2HeartbeatRemaining}s
                  </span>
                </div>
              </div>

              <div className="flex gap-2 text-xs">
                <button
                  onClick={() => {
                    setIsServer1Offline((prev) => !prev);
                    addLog(
                      `[Gateway] App Server #1 was brought ${!isServer1Offline ? 'OFFLINE' : 'ONLINE'}.`,
                      'system'
                    );
                  }}
                  className={`flex-1 font-mono text-[10px] py-1.5 rounded cursor-pointer border transition-colors ${
                    isServer1Offline
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {isServer1Offline ? 'Restore Server 1' : 'Crash Server 1'}
                </button>
                <button
                  onClick={() => {
                    setIsServer2Offline((prev) => !prev);
                    addLog(
                      `[Gateway] App Server #2 was brought ${!isServer2Offline ? 'OFFLINE' : 'ONLINE'}.`,
                      'system'
                    );
                  }}
                  className={`flex-1 font-mono text-[10px] py-1.5 rounded cursor-pointer border transition-colors ${
                    isServer2Offline
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {isServer2Offline ? 'Restore Server 2' : 'Crash Server 2'}
                </button>
              </div>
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
