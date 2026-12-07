import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Zap,
  Play,
  RefreshCw,
  Send,
  Sliders,
  Cpu,
  Database,
  Server,
  Timer,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';

export default function ServerlessScalingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'COLD_START_MECHANICS' | 'CONCURRENT_SCALING' | 'SCALE_TO_ZERO'
  const [scenario, setScenario] = useState('COLD_START_MECHANICS');
  const [isRunning, setIsRunning] = useState(false);

  // Configuration States
  const [provisionedConcur, setProvisionedConcur] = useState(false);
  const [concurrencyThreshold, setConcurrencyThreshold] = useState(5); // max concurrent per instance
  const [idleTimeRemaining, setIdleTimeRemaining] = useState(10); // scale-to-zero countdown

  // Container States: 'OFFLINE' | 'BOOTING' | 'WARM'
  const [containerStatus, setContainerStatus] = useState({
    instance_1: 'OFFLINE',
    instance_2: 'OFFLINE',
    instance_3: 'OFFLINE',
  });

  const [activeRequests, setActiveRequests] = useState({
    instance_1: 0,
    instance_2: 0,
    instance_3: 0,
  });

  // Performance Log Stats
  const [latencyResult, setLatencyResult] = useState(0);
  const [activeContainersCount, setActiveContainersCount] = useState(0);
  const [isTrafficBursting, setIsTrafficBursting] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Serverless FaaS scaling engine initialized. No virtual machines allocated.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const idleTimerRef = useRef(null);
  const burstIntervalRef = useRef(null);
  const idleRemainingRef = useRef(10);
  const containerStatusRef = useRef({
    instance_1: 'OFFLINE',
    instance_2: 'OFFLINE',
    instance_3: 'OFFLINE',
  });
  const activeRequestsRef = useRef({
    instance_1: 0,
    instance_2: 0,
    instance_3: 0,
  });

  const updateContainerStatus = useCallback((updater) => {
    setContainerStatus((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      containerStatusRef.current = next;
      return next;
    });
  }, []);

  const updateActiveRequests = useCallback((updater) => {
    setActiveRequests((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      activeRequestsRef.current = next;
      return next;
    });
  }, []);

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
      clearInterval(idleTimerRef.current);
      clearInterval(burstIntervalRef.current);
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

  // Synchronize container active count
  useEffect(() => {
    let count = 0;
    if (containerStatus.instance_1 === 'WARM') count++;
    if (containerStatus.instance_2 === 'WARM') count++;
    if (containerStatus.instance_3 === 'WARM') count++;
    setActiveContainersCount(count);
  }, [containerStatus]);

  // Synchronize React Flow nodes & edges
  useEffect(() => {
    const layoutNodes = [
      {
        id: 'client_loader',
        type: 'client',
        data: {
          label: 'FaaS Event Trigger',
          subLabel: 'API / S3 Event / Timer',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      {
        id: 'faas_gateway',
        type: 'proxy',
        data: {
          label: 'AWS Lambda / Knative',
          subLabel: 'Router & Provisioner',
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // VM Server Instances
      {
        id: 'instance_1',
        type: 'server',
        data: {
          label: `MicroVM Instance 1`,
          subLabel:
            containerStatus.instance_1 === 'OFFLINE'
              ? 'OFFLINE (Deallocated)'
              : containerStatus.instance_1 === 'BOOTING'
                ? '⚡ COLD START: Booting... ⚙️'
                : `Status: WARM (Active) • Requests: ${activeRequests.instance_1}`,
          color:
            containerStatus.instance_1 === 'OFFLINE'
              ? '#f43f5e'
              : containerStatus.instance_1 === 'BOOTING'
                ? '#eab308'
                : '#a855f7',
          isCrashed: containerStatus.instance_1 === 'OFFLINE',
          isInteractive: true,
        },
        position: { x: 550, y: 50 },
      },
      {
        id: 'instance_2',
        type: 'server',
        data: {
          label: `MicroVM Instance 2`,
          subLabel:
            containerStatus.instance_2 === 'OFFLINE'
              ? 'OFFLINE (Deallocated)'
              : containerStatus.instance_2 === 'BOOTING'
                ? '⚡ COLD START: Booting... ⚙️'
                : `Status: WARM (Active) • Requests: ${activeRequests.instance_2}`,
          color:
            containerStatus.instance_2 === 'OFFLINE'
              ? '#f43f5e'
              : containerStatus.instance_2 === 'BOOTING'
                ? '#eab308'
                : '#a855f7',
          isCrashed: containerStatus.instance_2 === 'OFFLINE',
          isInteractive: true,
        },
        position: { x: 550, y: 190 },
      },
      {
        id: 'instance_3',
        type: 'server',
        data: {
          label: `MicroVM Instance 3`,
          subLabel:
            containerStatus.instance_3 === 'OFFLINE'
              ? 'OFFLINE (Deallocated)'
              : containerStatus.instance_3 === 'BOOTING'
                ? '⚡ COLD START: Booting... ⚙️'
                : `Status: WARM (Active) • Requests: ${activeRequests.instance_3}`,
          color:
            containerStatus.instance_3 === 'OFFLINE'
              ? '#f43f5e'
              : containerStatus.instance_3 === 'BOOTING'
                ? '#eab308'
                : '#a855f7',
          isCrashed: containerStatus.instance_3 === 'OFFLINE',
          isInteractive: true,
        },
        position: { x: 550, y: 330 },
      },
      // Database Node
      {
        id: 'managed_db',
        type: 'db',
        data: {
          label: 'Managed DB',
          subLabel: 'Storage State',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 810, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-gw',
        source: 'client_loader',
        target: 'faas_gateway',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-gw-inst1',
        source: 'faas_gateway',
        target: 'instance_1',
        type: 'packetEdge',
        style: { stroke: '#a855f7', opacity: containerStatus.instance_1 !== 'OFFLINE' ? 1 : 0.15 },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-gw-inst2',
        source: 'faas_gateway',
        target: 'instance_2',
        type: 'packetEdge',
        style: { stroke: '#a855f7', opacity: containerStatus.instance_2 !== 'OFFLINE' ? 1 : 0.15 },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-gw-inst3',
        source: 'faas_gateway',
        target: 'instance_3',
        type: 'packetEdge',
        style: { stroke: '#a855f7', opacity: containerStatus.instance_3 !== 'OFFLINE' ? 1 : 0.15 },
        data: { color: '#a855f7', packets: [] },
      },

      {
        id: 'e-inst1-db',
        source: 'instance_1',
        target: 'managed_db',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: containerStatus.instance_1 === 'WARM' ? 1 : 0.15 },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-inst2-db',
        source: 'instance_2',
        target: 'managed_db',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: containerStatus.instance_2 === 'WARM' ? 1 : 0.15 },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-inst3-db',
        source: 'instance_3',
        target: 'managed_db',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: containerStatus.instance_3 === 'WARM' ? 1 : 0.15 },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, containerStatus, activeRequests, setNodes, setEdges]);

  // Provisioned Concurrency Keep-Alive Sync
  useEffect(() => {
    if (scenario === 'SCALE_TO_ZERO') {
      if (provisionedConcur) {
        updateContainerStatus((prev) => ({ ...prev, instance_1: 'WARM' }));
        addLog(
          '[Provisioned Concurrency] Keep-Alive active! 1x VM pre-warmed & secured in memory.',
          'success'
        );
      } else {
        updateContainerStatus((prev) => ({ ...prev, instance_1: 'OFFLINE' }));
        addLog('[Provisioned Concurrency] Keep-Alive disabled. Container reaped.', 'system');
      }
    }
  }, [provisionedConcur, scenario, updateContainerStatus, addLog]);

  // Scale to zero idle timer
  useEffect(() => {
    if (scenario === 'SCALE_TO_ZERO' && !provisionedConcur) {
      idleRemainingRef.current = 10;
      setIdleTimeRemaining(10);
      idleTimerRef.current = setInterval(() => {
        if (idleRemainingRef.current <= 1) {
          if (containerStatusRef.current.instance_1 === 'WARM') {
            containerStatusRef.current = {
              ...containerStatusRef.current,
              instance_1: 'OFFLINE',
            };
            setContainerStatus(containerStatusRef.current);
            addLog(
              '[Scale-To-Zero] Idle VM 1 has been reaped and deallocated to save costs ($0 flat billing).',
              'error'
            );
          }
          idleRemainingRef.current = 10;
          setIdleTimeRemaining(10);
        } else {
          idleRemainingRef.current -= 1;
          setIdleTimeRemaining(idleRemainingRef.current);
        }
      }, 1000);
    } else {
      clearInterval(idleTimerRef.current);
    }
    return () => clearInterval(idleTimerRef.current);
  }, [scenario, provisionedConcur, addLog]);

  // Execute Serverless function invocation
  const handleInvokeFunction = (isBurst = false) => {
    if (isRunning && !isBurst) return;
    setIsRunning(true);

    addLog('[Client] POST /invoice/create HTTP request triggered...', 'read');

    // Client -> Gateway
    pushPacket('e-client-gw', '#22d3ee', false, () => {
      addLog('[FaaS Router] Analyzing active instance pool capacity.', 'system');

      const curStatus = containerStatusRef.current;
      const curReqs = activeRequestsRef.current;

      // Select target VM based on live ref capacity
      let targetInstance = null;
      if (curStatus.instance_1 !== 'OFFLINE' && curReqs.instance_1 < concurrencyThreshold) {
        targetInstance = 'instance_1';
      } else if (curStatus.instance_2 !== 'OFFLINE' && curReqs.instance_2 < concurrencyThreshold) {
        targetInstance = 'instance_2';
      } else if (curStatus.instance_3 !== 'OFFLINE' && curReqs.instance_3 < concurrencyThreshold) {
        targetInstance = 'instance_3';
      } else {
        // Must spin up a new container (Auto-scale or Cold Start!)
        if (curStatus.instance_1 === 'OFFLINE') targetInstance = 'instance_1';
        else if (curStatus.instance_2 === 'OFFLINE') targetInstance = 'instance_2';
        else targetInstance = 'instance_3';
      }

      const instanceEdge = `e-gw-${targetInstance === 'instance_1' ? 'inst1' : targetInstance === 'instance_2' ? 'inst2' : 'inst3'}`;
      const dbEdge = `e-inst${targetInstance === 'instance_1' ? '1' : targetInstance === 'instance_2' ? '2' : '3'}-db`;

      const isCold = curStatus[targetInstance] === 'OFFLINE';

      // Reserve concurrency slot immediately so concurrent burst arrivals scale out cleanly
      activeRequestsRef.current = {
        ...activeRequestsRef.current,
        [targetInstance]: activeRequestsRef.current[targetInstance] + 1,
      };
      setActiveRequests(activeRequestsRef.current);
      idleRemainingRef.current = 10;
      setIdleTimeRemaining(10);

      if (isCold) {
        addLog(
          `❄️ [FaaS Router] COLD START detected on ${targetInstance}! No warm container available. Initiating MicroVM cold-boot sequence.`,
          'error'
        );
        containerStatusRef.current = { ...containerStatusRef.current, [targetInstance]: 'BOOTING' };
        setContainerStatus(containerStatusRef.current);
        setLatencyResult(2500); // 2.5 seconds cold start

        // Provisioning delay simulation
        setTimeout(() => {
          containerStatusRef.current = { ...containerStatusRef.current, [targetInstance]: 'WARM' };
          setContainerStatus(containerStatusRef.current);
          addLog(
            `[FaaS Router] VM ${targetInstance} provisioned: Pulled handler image, instantiated environment, initialized node runtime.`,
            'success'
          );

          proceedInvocation(targetInstance, instanceEdge, dbEdge, 2500);
        }, 1500);
      } else {
        // Warm Start
        addLog(
          `🔥 [FaaS Router] WARM START! Reusing active container instance: ${targetInstance}. Execution delay: 50ms.`,
          'success'
        );
        setLatencyResult(50);
        proceedInvocation(targetInstance, instanceEdge, dbEdge, 50);
      }
    });

    const proceedInvocation = (targetInstance, instanceEdge, dbEdge, latencyBase) => {
      // Gateway -> Instance
      pushPacket(
        instanceEdge,
        '#a855f7',
        false,
        () => {
          addLog(
            `[VM ${targetInstance}] Processing function core logic. Writing results to remote Managed DB.`,
            'system'
          );

          // Instance -> DB
          pushPacket(
            dbEdge,
            '#eab308',
            false,
            () => {
              updateNodeData('managed_db', { subLabel: 'Insert Success' });

              setTimeout(() => {
                updateNodeData('managed_db', { subLabel: 'Storage State' });

                // Back propagate
                pushPacket(dbEdge, '#eab308', true, () => {
                  pushPacket(
                    instanceEdge,
                    '#a855f7',
                    true,
                    () => {
                      updateActiveRequests((prev) => ({
                        ...prev,
                        [targetInstance]: Math.max(0, prev[targetInstance] - 1),
                      }));

                      pushPacket(
                        'e-client-gw',
                        '#22d3ee',
                        true,
                        () => {
                          addLog(
                            `🎉 Request success! Client response completed. Total latency: ${latencyBase}ms.`,
                            'success'
                          );
                          setIsRunning(false);
                        },
                        '200 OK'
                      );
                    },
                    'RESULT'
                  );
                });
              }, 600);
            },
            'WRITE_DB'
          );
        },
        'EXECUTE'
      );
    };
  };

  // Simulate Load Test traffic burst (Scales out all instances with concurrent limits)
  const handleRunTrafficBurst = () => {
    if (isTrafficBursting || isRunning) return;
    setIsTrafficBursting(true);
    addLog(
      `🚨 [Load Generator] Directing traffic spike: sending 8 rapid concurrent invocation triggers...`,
      'write'
    );

    let requestsTriggered = 0;
    clearInterval(burstIntervalRef.current);
    burstIntervalRef.current = setInterval(() => {
      handleInvokeFunction(true);
      requestsTriggered++;
      if (requestsTriggered >= 8) {
        clearInterval(burstIntervalRef.current);
        setIsTrafficBursting(false);
      }
    }, 200);
  };

  const handleReset = () => {
    packetsRef.current = [];
    clearInterval(burstIntervalRef.current);
    clearInterval(idleTimerRef.current);
    updateContainerStatus({
      instance_1: 'OFFLINE',
      instance_2: 'OFFLINE',
      instance_3: 'OFFLINE',
    });
    updateActiveRequests({
      instance_1: 0,
      instance_2: 0,
      instance_3: 0,
    });
    setProvisionedConcur(false);
    idleRemainingRef.current = 10;
    setIdleTimeRemaining(10);
    setLatencyResult(0);
    setIsRunning(false);
    setIsTrafficBursting(false);
    addLog('Serverless scaling engine reset. All MicroVMs deallocated.', 'system');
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
            Scaling Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">Offline / Suspended VM Pool</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-yellow-400 font-bold">Cold Start VM Provisioning</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block" />
            <span className="text-purple-400 font-bold">
              Warm Container VM Instance (Scale Active)
            </span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Zap className="text-[var(--sb-accent-ink)]" size={24} /> Cold Start & Scale
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: SERVERLESS AUTO-SCALING MECHANICS
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Serverless architectures (FaaS/AWS Lambda) abstract infrastructure. Instead of renting
          running virtual servers, you execute isolated code handlers. However, if no instances are
          active, requests must trigger a <strong>Cold Start</strong> to download and boot VM
          environments, introducing severe startup latency.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Serverless Concept
            </h4>
            <ClientTabs
              tabs={[
                { id: 'COLD_START_MECHANICS', label: 'Cold vs Warm' },
                { id: 'CONCURRENT_SCALING', label: 'Concurrent Scale' },
                { id: 'SCALE_TO_ZERO', label: 'Scale to Zero' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'COLD_START_MECHANICS' ? 'Cold vs Warm Starts' : tab === 'CONCURRENT_SCALING' ? 'Dynamic Concurrent Auto-Scaling' : 'Scale-To-Zero & Keep Alives'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'COLD_START_MECHANICS' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Invocation Diagnostics
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Click invoke. First run triggers a cold-boot (~2500ms). Click again immediately to
                reuse the warm VM (Warm Start, ~50ms).
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[11px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Active Container Pool:</span>
                  <span className="text-purple-400 font-bold">
                    {activeContainersCount} VMs WARM
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                  <span className="text-slate-500">Response Latency:</span>
                  <span
                    className={`font-bold ${latencyResult > 500 ? 'text-yellow-400' : 'text-emerald-400'}`}
                  >
                    {latencyResult ? `${latencyResult} ms` : 'N/A'}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleInvokeFunction(false)}
                disabled={isRunning}
                className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Invoke Function
              </button>
            </div>
          )}

          {scenario === 'CONCURRENT_SCALING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Concurrent Auto-Scaling
              </h4>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1.5 font-mono">
                  <span>Concurrency Limit per VM:</span>
                  <span className="text-purple-400 font-bold">{concurrencyThreshold} Req/VM</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="8"
                  step="1"
                  value={concurrencyThreshold}
                  onChange={(e) => setConcurrencyThreshold(Number(e.target.value))}
                  disabled={isRunning || isTrafficBursting}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                When incoming requests exceed the concurrency limit of Instance 1, the FaaS Gateway
                automatically provisions Instance 2 and 3 in parallel to handle the spikes.
              </p>

              <button
                onClick={handleRunTrafficBurst}
                disabled={isRunning || isTrafficBursting}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Cpu size={12} /> Trigger Traffic Spike (Concurrent Load)
              </button>
            </div>
          )}

          {scenario === 'SCALE_TO_ZERO' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Scale To Zero & Warm pools
              </h4>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[11px] font-mono space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Timer size={12} /> Container Idle TTL Countdown:
                  </span>
                  <span
                    className={`font-semibold ${provisionedConcur ? 'text-slate-500' : 'text-[var(--sb-accent-ink)] font-bold'}`}
                  >
                    {provisionedConcur ? 'DISABLED' : `${idleTimeRemaining}s`}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 leading-normal italic pt-1">
                  Idle containers auto-reap to ensure true pay-as-you-go billings. Turn on
                  Provisioned Concurrency to keep VM pre-warmed constant.
                </p>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Provisioned Concurrency
                </label>
                <ClientTabs
                  tabs={[
                    { id: false, label: 'Standard (Scale to 0)' },
                    { id: true, label: 'Provisioned (Warm VM)' },
                  ]}
                  activeTab={provisionedConcur}
                  onTabChange={(concur) => !isRunning && setProvisionedConcur(concur)}
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => handleInvokeFunction(false)}
                  disabled={isRunning}
                  className="flex-grow sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  Invoke Function
                </button>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              disabled={isRunning || isTrafficBursting}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset FaaS Engine Pool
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
