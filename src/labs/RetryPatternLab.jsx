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
} from 'lucide-react';

export default function RetryPatternLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'EXPONENTIAL_BACKOFF' | 'JITTER_PREVENTION' | 'MAX_RETRY_FAIL'
  const [scenario, setScenario] = useState('EXPONENTIAL_BACKOFF');
  const [isRunning, setIsRunning] = useState(false);

  // Retry Configurations
  const [useJitter, setUseJitter] = useState(true);
  const [maxRetries, setMaxRetries] = useState(3);

  // In-flight Simulation states
  const [currentAttempt, setCurrentAttempt] = useState(0);
  const [isServiceOnline, setIsServiceOnline] = useState(false); // transient failure simulation

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Resilience4j Retry engine active. Prepared to handle transient network faults.',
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
          label: 'Client App Core',
          subLabel: 'Query Dispatcher',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 40, y: 190 },
      },
      // Retry Proxy Controller
      {
        id: 'retry_proxy',
        type: 'proxy',
        data: {
          label: 'Retry Policy Broker',
          subLabel: isRunning
            ? `⚡ Attempt: ${currentAttempt}/${maxRetries}`
            : 'Status: Standing by 💤',
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Shaky backend microservice
      {
        id: 'downstream_service',
        type: 'server',
        data: {
          label: 'Transient Service',
          subLabel:
            scenario === 'MAX_RETRY_FAIL'
              ? 'Status: DOWN (100% Errors) ❌'
              : 'Status: Flapping (Transient) ⚠️',
          color: scenario === 'MAX_RETRY_FAIL' ? '#f43f5e' : '#eab308',
          isInteractive: true,
        },
        position: { x: 550, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-proxy',
        source: 'client_app',
        target: 'retry_proxy',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-proxy-service',
        source: 'retry_proxy',
        target: 'downstream_service',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, currentAttempt, maxRetries, isRunning, setNodes, setEdges]);

  // Execute Retry Loop Simulation
  const handleExecuteRetry = (clientLabel = 'Client', baseDelay = 1000, forceFail = false) => {
    if (isRunning && clientLabel === 'Client') return;
    setIsRunning(true);

    addLog(`[${clientLabel}] Triggered HTTP GET /billing/invoice`, 'read');
    updateNodeData('client_app', { subLabel: 'Executing request...' });

    // Client -> Retry Proxy
    pushPacket('e-client-proxy', '#22d3ee', false, () => {
      let attempt = 1;
      setCurrentAttempt(attempt);

      const runAttemptCycle = () => {
        addLog(
          `[Retry Engine] Dispatching attempt #${attempt} / ${maxRetries} to shaky service...`,
          'system'
        );
        updateNodeData('retry_proxy', { subLabel: `Dispatching attempt ${attempt}...` });

        // Proxy -> Downstream
        pushPacket(
          'e-proxy-service',
          '#10b981',
          false,
          () => {
            // Determine Success or failure
            // Happy path: succeeds on attempt 3. Max retry fail: always fails.
            const isSuccess = !forceFail && scenario !== 'MAX_RETRY_FAIL' && attempt >= 3;

            if (isSuccess) {
              addLog(
                `[Shaky Service] Handled request successfully on attempt #${attempt}.`,
                'success'
              );

              pushPacket('e-proxy-service', '#10b981', true, () => {
                pushPacket(
                  'e-client-proxy',
                  '#10b981',
                  true,
                  () => {
                    addLog(
                      `🎉 [${clientLabel}] Transaction complete! Succeeded after ${attempt} attempts.`,
                      'success'
                    );
                    updateNodeData('client_app', { subLabel: 'Query Dispatcher' });
                    updateNodeData('retry_proxy', { subLabel: 'Status: Standing by 💤' });
                    setIsRunning(false);
                  },
                  '200 OK'
                );
              });
            } else {
              // Attempt Fails!
              addLog(`❌ [Shaky Service] Connection refused on attempt #${attempt}.`, 'error');

              pushPacket('e-proxy-service', '#f43f5e', true, () => {
                attempt++;
                if (attempt > maxRetries) {
                  // Max Retries Exceeded!
                  addLog(
                    `💥 [Retry Engine Error] Max retries (${maxRetries}) exhausted! Returning global failure response.`,
                    'error'
                  );
                  updateNodeData('retry_proxy', { subLabel: 'Max Retries Exhausted ❌' });

                  pushPacket(
                    'e-client-proxy',
                    '#f43f5e',
                    true,
                    () => {
                      updateNodeData('client_app', { subLabel: 'Request Failed ❌' });
                      setIsRunning(false);
                    },
                    '503 SERVICE_UNAVAILABLE'
                  );
                } else {
                  // Perform Backoff Wait
                  setCurrentAttempt(attempt);

                  // Exponential math: baseDelay * 2^(attempt-1)
                  const expBackoff = baseDelay * Math.pow(2, attempt - 2);

                  // Jitter math: add random variance of ±300ms
                  const jitterOffset = useJitter ? Math.random() * 600 - 300 : 0;
                  const finalWait = Math.max(100, Math.floor(expBackoff + jitterOffset));

                  addLog(
                    `[Retry Engine] Attempt #${attempt - 1} failed. Backing off exponentially for ${finalWait}ms (Backoff: ${expBackoff}ms, Jitter: ${Math.floor(jitterOffset)}ms)...`,
                    'replicate'
                  );
                  updateNodeData('retry_proxy', { subLabel: `Sleeping ${finalWait}ms... 💤` });

                  setTimeout(runAttemptCycle, finalWait);
                }
              });
            }
          },
          `ATTEMPT_${attempt}`
        );
      };

      runAttemptCycle();
    });
  };

  // Simulate Thundering Herd retry wave spikes
  const handleSimulateThunderingHerd = () => {
    if (isRunning) return;

    addLog(
      `🚨 [Load Generator] Dispatching 4 concurrent clients concurrently (Thundering Herd spike!)...`,
      'write'
    );

    // Fire 4 requests in parallel
    handleExecuteRetry('Client A', 1500, true);
    setTimeout(() => handleExecuteRetry('Client B', 1500, true), 50);
    setTimeout(() => handleExecuteRetry('Client C', 1500, true), 100);
    setTimeout(() => handleExecuteRetry('Client D', 1500, true), 150);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setCurrentAttempt(0);
    setUseJitter(true);
    setMaxRetries(3);
    setIsRunning(false);
    addLog('Retry pattern simulator reset.', 'system');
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
            Retry Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">Shaky downstream service (Transient failures)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#6366f1] rounded-full inline-block" />
            <span className="text-pink-400 font-bold">Exponential Backoff Sleep cycle</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Activity className="text-[var(--sb-accent-ink)]" size={24} /> Retry & Backoff
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: EXPONENTIAL BACKOFF & JITTER
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Transient network blips and downstream microservice spikes cause short-term request
          failures. Retrying immediately usually makes things worse by flooding the downstream
          service (Retry Storms!). Safe resiliency requires <strong>Exponential Backoff</strong>{' '}
          (increasing wait times sequentially) and <strong>Jitter</strong> (random noise) to spread
          client retries in time and prevent thundering herd spikes.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Retry Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'EXPONENTIAL_BACKOFF', label: 'Exponential' },
                { id: 'JITTER_PREVENTION', label: 'Jitter (Herd)' },
                { id: 'MAX_RETRY_FAIL', label: 'Max Retry Fail' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched retry scenario to: ${tab === 'EXPONENTIAL_BACKOFF' ? 'Exponential Backoff' : tab === 'JITTER_PREVENTION' ? 'Thundering Herd Jitter Prevention' : 'Maximum Retry Exceeded failure'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'EXPONENTIAL_BACKOFF' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Backoff Progression
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal mb-1">
                The service is currently flapping. Ingest a request: Attempt #1 and #2 will fail,
                backing off with double delays (1s to 2s) before Attempt #3 succeeds cleanly!
              </p>

              <button
                onClick={() => handleExecuteRetry('Client')}
                disabled={isRunning}
                className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Send Request (Retry Loop)
              </button>
            </div>
          )}

          {scenario === 'JITTER_PREVENTION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Jitter & Thundering Herds
              </h4>
              <p className="text-[11px] text-slate-400">
                With Jitter OFF, concurrent failing clients retry in identical lock-step waves. Turn
                Jitter ON to add ±300ms random variation, spreading out traffic spikes smoothly!
              </p>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Randomized Jitter
                </label>
                <ClientTabs
                  tabs={[
                    { id: true, label: 'Jitter ON (Dispersed)' },
                    { id: false, label: 'Jitter OFF (Herd Spike)' },
                  ]}
                  activeTab={useJitter}
                  onTabChange={(jit) => !isRunning && setUseJitter(jit)}
                />
              </div>

              <button
                onClick={handleSimulateThunderingHerd}
                disabled={isRunning}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 mt-1"
              >
                <Cpu size={12} /> Trigger 4 Concurrent Clients
              </button>
            </div>
          )}

          {scenario === 'MAX_RETRY_FAIL' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide">
                Max Retry Limits
              </h4>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1.5 font-mono">
                  <span>Max Retry Limit:</span>
                  <span className="text-red-400 font-bold">{maxRetries} Retries</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="5"
                  step="1"
                  value={maxRetries}
                  onChange={(e) => setMaxRetries(Number(e.target.value))}
                  disabled={isRunning}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-red-500"
                />
              </div>

              <p className="text-[11px] text-slate-400">
                If the downstream service is permanently dead, retrying endlessly wastes gateway
                resources.
              </p>

              <button
                onClick={() => handleExecuteRetry('Client', 800, true)}
                disabled={isRunning}
                className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-mono text-xs py-2 rounded cursor-pointer disabled:opacity-50 mt-1"
              >
                Trigger Dead Service Call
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
