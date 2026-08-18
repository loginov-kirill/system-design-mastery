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
  AlertTriangle,
} from 'lucide-react';

export default function LoadSheddingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'THREAD_CRASH' | 'ACTIVE_SHEDDING' | 'PRIORITIZATION'
  const [scenario, setScenario] = useState('THREAD_CRASH');
  const [isRunning, setIsRunning] = useState(false);

  // Simulation States
  const [isSheddingOn, setIsSheddingOn] = useState(false);
  const [isPrioritizationOn, setIsPrioritizationOn] = useState(false);

  const [activeThreads, setActiveThreads] = useState(0); // App Server current threads (max 5)
  const [isServerCrashed, setIsServerCrashed] = useState(false);

  // Metrics
  const [totalRequests, setTotalRequests] = useState(0);
  const [successRequests, setSuccessRequests] = useState(0);
  const [shedRequests, setShedRequests] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Congestion Controller online. Traffic load monitoring active.',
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
    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Client Ingress',
          subLabel: 'Sending HTTP traffic',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Congestion controller proxy
      {
        id: 'shedder_gateway',
        type: 'proxy',
        data: {
          label: 'Congestion Control',
          subLabel: isSheddingOn ? '🟢 Shield Active' : '🔴 Bypass (Off)',
          color: isSheddingOn ? '#10b981' : '#f43f5e',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Thread limited application server
      {
        id: 'app_server',
        type: 'server',
        data: {
          label: 'App Server',
          subLabel: isServerCrashed
            ? 'CRASHED (Thrashing) ❌'
            : `Threads: ${activeThreads} / 5 active`,
          color: isServerCrashed ? '#f43f5e' : activeThreads >= 4 ? '#eab308' : '#a855f7',
          load: activeThreads * 20,
          maxLoad: 100,
          isCrashed: isServerCrashed,
          isInteractive: true,
        },
        position: { x: 550, y: 190 },
      },
      // Database Node
      {
        id: 'db_node',
        type: 'db',
        data: {
          label: 'PostgreSQL',
          subLabel: 'Storage state',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 780, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-gw',
        source: 'client_app',
        target: 'shedder_gateway',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-gw-server',
        source: 'shedder_gateway',
        target: 'app_server',
        type: 'packetEdge',
        style: { stroke: isServerCrashed ? '#f43f5e' : '#10b981' },
        data: { color: isServerCrashed ? '#f43f5e' : '#10b981', packets: [] },
      },
      {
        id: 'e-server-db',
        source: 'app_server',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: isServerCrashed ? 0.15 : 1 },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, isSheddingOn, activeThreads, isServerCrashed, setNodes, setEdges]);

  // Synchronize scenario configuration properties
  useEffect(() => {
    if (scenario === 'THREAD_CRASH') {
      setIsSheddingOn(false);
      setIsPrioritizationOn(false);
    } else if (scenario === 'ACTIVE_SHEDDING') {
      setIsSheddingOn(true);
      setIsPrioritizationOn(false);
    } else if (scenario === 'PRIORITIZATION') {
      setIsSheddingOn(true);
      setIsPrioritizationOn(true);
    }
  }, [scenario]);

  // Execute single request flow
  const handleSendRequest = (priority = 'NORMAL', delay = 1500) => {
    if (isServerCrashed) {
      addLog('❌ [Ingress Failed] App Server is crashed. Gateway returned HTTP 500.', 'error');
      return;
    }

    setTotalRequests((prev) => prev + 1);
    addLog(`[Client] Ingress: HTTP GET /dashboard (Priority: ${priority})`, 'read');

    // Client -> Gateway
    pushPacket('e-client-gw', '#22d3ee', false, () => {
      // Determine if load shedding trips
      // Threshold: max 5 active threads on server
      const isShedded =
        isSheddingOn &&
        ((isPrioritizationOn && priority === 'LOW' && activeThreads >= 3) || // reserve threads for High priority!
          (!isPrioritizationOn && activeThreads >= 5));

      if (isShedded) {
        setShedRequests((prev) => prev + 1);
        addLog(
          `💥 [Congestion Control] SHEDDED! ${priority} priority request shedded to protect server thread-pool.`,
          'error'
        );
        updateNodeData('shedder_gateway', { subLabel: 'Shedding (503 Service Unavailable) ⛔' });

        pushPacket(
          'e-client-gw',
          '#f43f5e',
          true,
          () => {
            updateNodeData(
              'shedder_gateway',
              isSheddingOn ? { subLabel: '🟢 Shield Active' } : { subLabel: '🔴 Bypass (Off)' }
            );
            setIsRunning(false);
          },
          '503_SHEDDED'
        );
        return;
      }

      // Check for Thread crash if shedding is off
      if (!isSheddingOn && activeThreads >= 5) {
        setIsServerCrashed(true);
        addLog(
          '💥 [App Server Error] Thread pool saturation! Server crashed due to Thread Starvation & memory exhaustion.',
          'error'
        );
        updateNodeData('app_server', { subLabel: 'CRASHED (Thrashing) ❌' });
        return;
      }

      // Proceed to server
      setActiveThreads((prev) => prev + 1);
      updateNodeData('shedder_gateway', { subLabel: 'Forwarding request...' });

      // Gateway -> App Server
      pushPacket('e-gw-server', '#10b981', false, () => {
        addLog(`[App Server] Thread allocated. Processing transaction calculations...`, 'system');

        // Server -> DB
        pushPacket(
          'e-server-db',
          '#eab308',
          false,
          () => {
            updateNodeData('db_node', { subLabel: 'Transaction Committed' });

            setTimeout(() => {
              if (isServerCrashed) return;

              updateNodeData('db_node', { subLabel: 'Storage state' });

              // Replay back
              pushPacket('e-server-db', '#eab308', true, () => {
                setActiveThreads((prev) => Math.max(0, prev - 1));

                pushPacket('e-gw-server', '#10b981', true, () => {
                  pushPacket('e-client-gw', '#10b981', true, () => {
                    setSuccessRequests((prev) => prev + 1);
                    addLog(
                      '🎉 Success! Transaction completed successfully. Thread returned to pool.',
                      'success'
                    );
                  });
                });
              });
            }, delay);
          },
          'SQL_COMMIT'
        );
      });
    });
  };

  // Simulate concurrent spike flood
  const handleTriggerTrafficSpike = (mixType = 'NORMAL') => {
    if (isServerCrashed) return;

    addLog(
      `🚨 [Load Generator] Dispatching concurrent spike: firing 8 rapid HTTP requests...`,
      'write'
    );

    if (mixType === 'PRIORITIZED') {
      // 3 Checkout (High), 5 Analytics (Low)
      handleSendRequest('HIGH', 3000);
      setTimeout(() => handleSendRequest('HIGH', 3000), 100);
      setTimeout(() => handleSendRequest('HIGH', 3000), 200);

      setTimeout(() => handleSendRequest('LOW', 3000), 300);
      setTimeout(() => handleSendRequest('LOW', 3000), 400);
      setTimeout(() => handleSendRequest('LOW', 3000), 500);
      setTimeout(() => handleSendRequest('LOW', 3000), 600);
      setTimeout(() => handleSendRequest('LOW', 3000), 700);
    } else {
      // All normal priority
      handleSendRequest('NORMAL', 4000);
      setTimeout(() => handleSendRequest('NORMAL', 4000), 100);
      setTimeout(() => handleSendRequest('NORMAL', 4000), 200);
      setTimeout(() => handleSendRequest('NORMAL', 4000), 300);
      setTimeout(() => handleSendRequest('NORMAL', 4000), 400);
      setTimeout(() => handleSendRequest('NORMAL', 4000), 500);
      setTimeout(() => handleSendRequest('NORMAL', 4000), 600);
      setTimeout(() => handleSendRequest('NORMAL', 4000), 700);
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setActiveThreads(0);
    setIsServerCrashed(false);
    setTotalRequests(0);
    setSuccessRequests(0);
    setShedRequests(0);
    setIsRunning(false);
    addLog('Load Shedding simulator reset.', 'system');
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
            Load Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">Active server thread pool slots</span>
          </div>
          <div className="flex items-center gap-2 animate-pulse">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block" />
            <span className="text-rose-500 font-bold">
              503 Load Shedding / Server Thrashing Outage
            </span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Activity className="text-cyan-400" size={24} /> Load Shedding
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: CONGESTION CONTROL & PRIORITIZATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          When server loads skyrocket, accepting every request degrades performance for all users,
          leading to database lock contention and thread-starvation crashes (thrashing).{' '}
          <strong>Load Shedding</strong> protects servers by aggressively rejecting excess queries
          (returning HTTP 503). Pairing this with <strong>Request Prioritization</strong> ensures
          critical checkouts succeed while low-priority telemetry is shedded first.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Congestion Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'THREAD_CRASH', label: 'Thread Crash (Bypass)' },
                { id: 'ACTIVE_SHEDDING', label: 'Load Shedding ON' },
                { id: 'PRIORITIZATION', label: 'Prioritization ON' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'THREAD_CRASH' ? 'No-Shedding thread saturation crash' : tab === 'ACTIVE_SHEDDING' ? 'Active Load Shedding' : 'Load Shedding with Request Prioritization'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'THREAD_CRASH' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1">
                <AlertTriangle size={14} /> Un-Shedded Saturation Crash
              </h4>
              <p className="text-[11px] text-slate-400">
                Load Shedding is OFF. Trigger a traffic spike. Because the server accepts all
                requests exceeding its 5-thread capacity, latency explodes and the server thrashes
                and crashes!
              </p>

              <button
                onClick={() => handleTriggerTrafficSpike('NORMAL')}
                disabled={isRunning || isServerCrashed}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-30"
              >
                Trigger Traffic Spike (8 concurrents)
              </button>
            </div>
          )}

          {scenario === 'ACTIVE_SHEDDING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Shedding Active
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal">
                Load shedding is ON. Trigger a spike. The proxy blocks requests exceeding the
                5-thread pool instantly at the gateway (returning 503), keeping the server healthy
                at 100% capacity!
              </p>

              <button
                onClick={() => handleTriggerTrafficSpike('NORMAL')}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                Trigger Traffic Spike (8 concurrents)
              </button>
            </div>
          )}

          {scenario === 'PRIORITIZATION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Business-Critical Prioritization
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Prioritization is ON. We dispatch a mix of Checkout requests (High) and Analytics
                logs (Low). The gateway drops Analytics first, preserving server capacity
                exclusively for Checkout success!
              </p>

              <button
                onClick={() => handleTriggerTrafficSpike('PRIORITIZED')}
                disabled={isRunning}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                Trigger Mixed Priority Spike
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              Congestion Statistics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Transactions Completed:</span>
                <span className="text-emerald-400 font-bold">{successRequests} OK</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1 mt-1">
                <span className="text-rose-500 font-bold">Requests Shedded (503):</span>
                <span className="text-rose-400 font-black">{shedRequests} dropped</span>
              </div>
            </div>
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
