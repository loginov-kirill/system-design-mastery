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

export default function CircuitBreakerLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'CLOSED_TO_OPEN' | 'SLEEP_WINDOW' | 'CASCADING_PREVENTION'
  const [scenario, setScenario] = useState('CLOSED_TO_OPEN');
  const [isRunning, setIsRunning] = useState(false);

  // Circuit Breaker State Machine: 'CLOSED' | 'OPEN' | 'HALF_OPEN'
  const [breakerState, setBreakerState] = useState('CLOSED');
  const [failureCount, setFailureCount] = useState(0);
  const [sleepRemaining, setSleepRemaining] = useState(10); // 10s cooldown
  const [trialCount, setTrialCount] = useState(0);

  // Downstream health
  const [isDownstreamCrashed, setIsDownstreamCrashed] = useState(true);

  // Counters
  const [totalRequests, setTotalRequests] = useState(0);
  const [fallbackRequests, setFallbackRequests] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Resilience4j Circuit Breaker active. Monitoring downstream HTTP requests.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const sleepTimerRef = useRef(null);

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
          label: 'Web Gateway Shell',
          subLabel: 'Calling Recommendation API',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 40, y: 190 },
      },
      // Circuit Breaker Proxy Node
      {
        id: 'breaker_proxy',
        type: 'proxy',
        data: {
          label: 'Resilience4j Proxy',
          subLabel:
            breakerState === 'CLOSED'
              ? '🟢 STATE: CLOSED'
              : breakerState === 'OPEN'
                ? `🔴 STATE: OPEN (Sleep: ${sleepRemaining}s)`
                : '🟡 STATE: HALF_OPEN',
          color:
            breakerState === 'CLOSED' ? '#10b981' : breakerState === 'OPEN' ? '#f43f5e' : '#eab308',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Downstream Recommendation service
      {
        id: 'downstream_service',
        type: 'server',
        data: {
          label: 'Recommendation Service',
          subLabel: isDownstreamCrashed ? 'Status: CRASHED ❌' : 'Status: ONLINE (Healthy)',
          color: isDownstreamCrashed ? '#f43f5e' : '#3b82f6',
          isCrashed: isDownstreamCrashed,
          isInteractive: true,
        },
        position: { x: 550, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-proxy',
        source: 'client_app',
        target: 'breaker_proxy',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-proxy-service',
        source: 'breaker_proxy',
        target: 'downstream_service',
        type: 'packetEdge',
        style: {
          stroke: breakerState === 'OPEN' ? '#f43f5e' : '#10b981',
          strokeDasharray: breakerState === 'OPEN' ? '2 2' : 'none',
        },
        data: { color: breakerState === 'OPEN' ? '#f43f5e' : '#10b981', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [breakerState, isDownstreamCrashed, sleepRemaining, setNodes, setEdges]);

  // Handle open state sleep timer countdown
  useEffect(() => {
    if (breakerState === 'OPEN') {
      let remaining = 10;
      setSleepRemaining(10);
      sleepTimerRef.current = setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          clearInterval(sleepTimerRef.current);
          setSleepRemaining(10);
          setBreakerState('HALF_OPEN');
          setTrialCount(0);
          addLog(
            '[Circuit Breaker] Sleep window expired. Transitioning to HALF_OPEN. Permitting trial requests.',
            'replicate'
          );
        } else {
          setSleepRemaining(remaining);
        }
      }, 1000);
    } else {
      clearInterval(sleepTimerRef.current);
    }
    return () => clearInterval(sleepTimerRef.current);
  }, [breakerState, addLog]);

  // Execute Service request
  const handleTriggerRequest = () => {
    if (isRunning) return;
    setIsRunning(true);
    setTotalRequests((prev) => prev + 1);

    addLog('[Client] Initiating call to Recommendation Service via Proxy...', 'read');
    updateNodeData('client_app', { subLabel: 'Calling Proxy...' });

    // Client -> Breaker Proxy
    pushPacket('e-client-proxy', '#22d3ee', false, () => {
      if (breakerState === 'OPEN') {
        // Circuit is OPEN: Block instantly! Return local cached fallback
        setFallbackRequests((prev) => prev + 1);
        addLog(
          '💥 [Circuit Breaker] BLOCKED! State is OPEN. Bypassing network and returning local fallback cache instantly.',
          'error'
        );
        updateNodeData('breaker_proxy', { subLabel: 'Blocked (Open State) ⛔' });

        pushPacket(
          'e-client-proxy',
          '#f43f5e',
          true,
          () => {
            addLog(
              "✅ Fallback response delivered: ['Standard Recommendation List']. Gateway remains stable.",
              'success'
            );
            updateNodeData('client_app', { subLabel: 'Fallback Cache Loaded' });
            setIsRunning(false);
          },
          'FALLBACK_OK'
        );
        return;
      }

      // CLOSED or HALF_OPEN: Forward request downstream
      updateNodeData('breaker_proxy', { subLabel: 'Forwarding request...' });

      pushPacket(
        'e-proxy-service',
        breakerState === 'HALF_OPEN' ? '#eab308' : '#10b981',
        false,
        () => {
          if (isDownstreamCrashed) {
            // Downstream call fails!
            addLog('❌ [Downstream] Connection refused. HTTP 503 Service Unavailable.', 'error');

            pushPacket('e-proxy-service', '#f43f5e', true, () => {
              updateNodeData('breaker_proxy', { subLabel: 'Request Failed' });

              // Handle State Machine changes on failure
              if (breakerState === 'CLOSED') {
                const nextFail = failureCount + 1;
                setFailureCount(nextFail);
                addLog(
                  `[Circuit Breaker] Recorded failure #${nextFail} / 3 in CLOSED state.`,
                  'system'
                );

                if (nextFail >= 3) {
                  setBreakerState('OPEN');
                  setSleepRemaining(10);
                  addLog(
                    '🚨 [State Trip] Failure threshold (3/3) exceeded! Circuit TRIPPED from CLOSED to OPEN. Downstream isolation active.',
                    'error'
                  );
                }
              } else if (breakerState === 'HALF_OPEN') {
                setBreakerState('OPEN');
                setSleepRemaining(10);
                addLog(
                  '🚨 [State Trip] Trial request failed in HALF_OPEN! Circuit TRIPPED back to OPEN.',
                  'error'
                );
              }

              // Return fallback response anyway to prevent client outage
              setFallbackRequests((prev) => prev + 1);
              pushPacket(
                'e-client-proxy',
                '#f43f5e',
                true,
                () => {
                  addLog('✅ Fallback response delivered successfully.', 'success');
                  updateNodeData('client_app', { subLabel: 'Fallback Cache Loaded' });
                  setIsRunning(false);
                },
                'FALLBACK_OK'
              );
            });
          } else {
            // Downstream call succeeds!
            addLog('[Downstream] Successfully calculated recommendation list in 25ms.', 'success');

            pushPacket('e-proxy-service', '#10b981', true, () => {
              // Handle state machine changes on success
              if (breakerState === 'CLOSED') {
                setFailureCount(0); // clear count
              } else if (breakerState === 'HALF_OPEN') {
                const nextTrial = trialCount + 1;
                setTrialCount(nextTrial);
                addLog(
                  `[Circuit Breaker] Trial request #${nextTrial} succeeded in HALF_OPEN.`,
                  'system'
                );

                if (nextTrial >= 2) {
                  setBreakerState('CLOSED');
                  setFailureCount(0);
                  addLog(
                    '🟢 [State Trip] All trial requests succeeded! Circuit reset to CLOSED. Downstream service recovered.',
                    'success'
                  );
                }
              }

              pushPacket(
                'e-client-proxy',
                '#10b981',
                true,
                () => {
                  addLog('🎉 Success! Client received dynamic recommendation list.', 'success');
                  updateNodeData('client_app', { subLabel: 'Web Gateway Shell' });
                  setIsRunning(false);
                },
                '200 OK'
              );
            });
          }
        },
        'HTTP_GET'
      );
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setBreakerState('CLOSED');
    setFailureCount(0);
    setSleepRemaining(10);
    setTrialCount(0);
    setTotalRequests(0);
    setFallbackRequests(0);
    setIsDownstreamCrashed(true);
    setIsRunning(false);
    addLog('Resilience4j Circuit Breaker reset to CLOSED baseline.', 'system');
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
            State Machine Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">CLOSED: Normal operation, monitoring</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block animate-pulse" />
            <span className="text-rose-500 font-bold">OPEN: Downstream isolated, blocked</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-yellow-400 font-bold">HALF_OPEN: Permitting trial probes</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <RefreshCw className="text-[var(--sb-accent-ink)]" size={24} /> State Machine
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: CIRCUIT BREAKER RESILIENCE PATTERN
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Downstream microservices frequently crash, lag, or timeout. If a calling service keeps
          hammering them, its threads block, exhausting resources and causing a cascading system
          outage. A <strong>Circuit Breaker State Machine</strong> protects against this by wrapping
          remote calls in CLOSED, OPEN, and HALF_OPEN states to isolate failures and return cached
          fallbacks immediately.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. State Machine Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'CLOSED_TO_OPEN', label: 'Closed to Open' },
                { id: 'SLEEP_WINDOW', label: 'Half-Open Recovery' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched concept to: ${tab === 'CLOSED_TO_OPEN' ? 'Tripping threshold (Closed to Open)' : 'Sleep window & trial recovery (Half-Open)'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'CLOSED_TO_OPEN' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide">
                Tripping the Circuit
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal mb-1">
                The Downstream service is currently crashed. Trigger 3 consecutive requests to see
                the breaker count failures in CLOSED, and trip to OPEN.
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">CLOSED Failure Count:</span>
                  <span className="text-red-400 font-bold">{failureCount} / 3 failures</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Breaker State:</span>
                  <span
                    className={`font-bold ${breakerState === 'OPEN' ? 'text-red-500 animate-pulse' : 'text-emerald-400'}`}
                  >
                    {breakerState}
                  </span>
                </div>
              </div>
            </div>
          )}

          {scenario === 'SLEEP_WINDOW' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Half-Open Trial
              </h4>
              <p className="text-[11px] text-slate-400">
                Trigger 3 failures in 'Closed to Open' tab first, or wait for the OPEN state
                cooldown timer. Heal the downstream service, and trigger successful trials to reset
                the circuit!
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Breaker Cooldown Timer:</span>
                  <span className="text-yellow-400 font-bold">
                    {breakerState === 'OPEN' ? `${sleepRemaining}s Remaining` : 'COOLDOWN ELAPSED'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Half-Open Successes:</span>
                  <span className="text-purple-400 font-bold">{trialCount} / 2 required</span>
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Downstream Service Health
                </label>
                <ClientTabs
                  tabs={[
                    { id: true, label: 'CRASHED (Offline)' },
                    { id: false, label: 'ONLINE (Healthy)' },
                  ]}
                  activeTab={isDownstreamCrashed}
                  onTabChange={(crashed) => !isRunning && setIsDownstreamCrashed(crashed)}
                />
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Simulation Controls
            </h4>
            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono bg-slate-950 p-2 rounded border border-slate-800 mb-2">
              <div className="flex justify-between col-span-2">
                <span className="text-slate-500">Total Calls:</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">
                  {totalRequests} queries
                </span>
              </div>
              <div className="flex justify-between col-span-2 border-t border-slate-900 pt-1">
                <span className="text-rose-500 font-bold">Fallback Served:</span>
                <span className="text-rose-400 font-semibold">
                  {fallbackRequests} cache matches
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleTriggerRequest}
                disabled={isRunning}
                className="flex-1 sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Trigger Request (HTTP Call)
              </button>
              <button
                onClick={handleReset}
                disabled={isRunning}
                className="px-4 py-2 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-all cursor-pointer"
              >
                Reset
              </button>
            </div>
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
