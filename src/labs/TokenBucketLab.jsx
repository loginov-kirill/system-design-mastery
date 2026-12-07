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
  Database,
  Server,
  Cpu,
  Timer,
  ShieldCheck,
} from 'lucide-react';

export default function TokenBucketLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'TOKEN_BURST_FLOW' | 'ATTACK_BLOCKING'
  const [scenario, setScenario] = useState('TOKEN_BURST_FLOW');
  const [isRunning, setIsRunning] = useState(false);

  // Rate Limiter states
  const [tokens, setTokens] = useState(3); // current token count (max 3)
  const [limitCount, setLimitCount] = useState(0);
  const [successCount, setSuccessCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Token Bucket Rate Limiter active. Capacity: 3 tokens, Refill: 1 token/sec.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const refillIntervalRef = useRef(null);
  const tokensRef = useRef(3);
  const burstTimersRef = useRef([]);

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
      burstTimersRef.current.forEach((t) => clearTimeout(t));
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
          label: 'Web Client App',
          subLabel: 'Query Dispatcher',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Token Bucket filter proxy
      {
        id: 'rate_limiter',
        type: 'proxy',
        data: {
          label: 'Token Bucket Filter',
          subLabel: `Tokens: ${tokens} / 3 • Refill: 1/s`,
          color: tokens > 0 ? '#10b981' : '#f43f5e',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // PostgreSQL Database
      {
        id: 'db_node',
        type: 'db',
        data: { label: 'PostgreSQL DB', subLabel: 'Storage space', color: '#eab308' },
        position: { x: 550, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-limiter',
        source: 'client_app',
        target: 'rate_limiter',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-limiter-db',
        source: 'rate_limiter',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, tokens, setNodes, setEdges]);

  // Background Refill loop
  useEffect(() => {
    clearInterval(refillIntervalRef.current);
    refillIntervalRef.current = setInterval(() => {
      if (tokensRef.current < 3) {
        tokensRef.current += 1;
        setTokens(tokensRef.current);
        addLog('🔋 [Token Bucket] Refill thread: Added 1 token to the bucket.', 'success');
      }
    }, 3000); // refill speed

    return () => clearInterval(refillIntervalRef.current);
  }, [addLog]);

  // Execute request validation
  const handleTriggerRequest = (isFlood = false) => {
    if (isRunning && !isFlood && scenario === 'TOKEN_BURST_FLOW') return;
    setIsRunning(true);

    addLog('[Client] Ingress: Request sent to gateway...', 'read');
    updateNodeData('client_app', { subLabel: 'Sending request...' });

    // Client -> Limiter
    pushPacket('e-client-limiter', '#22d3ee', false, () => {
      if (tokensRef.current > 0) {
        // Token Available: Consume and proceed!
        tokensRef.current -= 1;
        const remaining = tokensRef.current;
        setTokens(remaining);
        addLog(
          `🔓 [Token Bucket] ALLOWED! Consumed 1 token. Tokens remaining: ${remaining}.`,
          'success'
        );
        updateNodeData('rate_limiter', { subLabel: `Consuming... (${remaining} left)` });

        // Forward to DB
        pushPacket(
          'e-limiter-db',
          '#eab308',
          false,
          () => {
            addLog('[PostgreSQL DB] Transaction committed successfully.', 'success');

            pushPacket('e-limiter-db', '#eab308', true, () => {
              pushPacket(
                'e-client-limiter',
                '#10b981',
                true,
                () => {
                  setSuccessCount((prev) => prev + 1);
                  addLog('🎉 Success! Client transaction complete. HTTP 200 OK.', 'success');
                  updateNodeData('client_app', { subLabel: 'Query Dispatcher' });
                  if (!isFlood) setIsRunning(false);
                },
                '200 OK'
              );
            });
          },
          'SQL_COMMIT'
        );
      } else {
        // NO TOKENS! REJECT 429
        setLimitCount((prev) => prev + 1);
        addLog(
          '❌ [Token Bucket] RATE LIMITED! No tokens available. Request dropped instantly.',
          'error'
        );
        updateNodeData('rate_limiter', { subLabel: '429 Rate Limited! 🔴' });

        // Return red packet to client
        pushPacket(
          'e-client-limiter',
          '#f43f5e',
          true,
          () => {
            addLog(
              '❌ [Client] Received HTTP 429 Too Many Requests (Rate Limited). Core database spared.',
              'error'
            );
            updateNodeData('client_app', { subLabel: 'Rate Limited ❌' });
            if (!isFlood) setIsRunning(false);
          },
          '429 TOO_MANY'
        );
      }
    });
  };

  // Simulate Attack Flood
  const handleTriggerDDoSAttack = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog('🚨 [Attacker] Directing flood: firing 5 concurrent queries...', 'write');

    burstTimersRef.current.forEach((t) => clearTimeout(t));
    burstTimersRef.current = [];

    // Fire 5 requests in rapid succession
    handleTriggerRequest(true);
    burstTimersRef.current.push(setTimeout(() => handleTriggerRequest(true), 100));
    burstTimersRef.current.push(setTimeout(() => handleTriggerRequest(true), 200));
    burstTimersRef.current.push(setTimeout(() => handleTriggerRequest(true), 300));
    burstTimersRef.current.push(setTimeout(() => handleTriggerRequest(true), 400));

    burstTimersRef.current.push(
      setTimeout(() => {
        setIsRunning(false);
      }, 2200)
    );
  };

  const handleReset = () => {
    burstTimersRef.current.forEach((t) => clearTimeout(t));
    burstTimersRef.current = [];
    packetsRef.current = [];
    tokensRef.current = 3;
    setTokens(3);
    setLimitCount(0);
    setSuccessCount(0);
    setIsRunning(false);
    addLog('Token Bucket Rate Limiter reset.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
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
          nodesDraggable
          zoomOnScroll
          panOnDrag
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            Token Bucket Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">Warmed Token Available (Request allowed)</span>
          </div>
          <div className="flex items-center gap-2 animate-pulse">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block" />
            <span className="text-rose-500 font-bold">Bucket Empty (Returns HTTP 429)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Token Bucket
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: ALGORITHMIC RATE LIMITING FILTER
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Allowing unlimited user traffic waves leaves database process clusters vulnerable to
          complete starvation crashes. The <strong>Token Bucket Algorithm</strong> restricts traffic
          at the gateway. A bucket stores pre-warmed tokens refilled by background threads at
          constant rates. Queries consume a token; if the bucket is empty, requests are dropped
          instantly with `429 Too Many Requests`.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Rate Limiting Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'TOKEN_BURST_FLOW', label: 'Bursting & Refills' },
                { id: 'ATTACK_BLOCKING', label: 'Attack Blocking (DDoS)' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'TOKEN_BURST_FLOW' ? 'Bursting & Refills' : 'Attacking Flood Blocking'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'TOKEN_BURST_FLOW' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Warmed Token Consumption
              </h4>
              <p className="text-[11px] text-slate-400">
                Trigger single queries. SQS consumes 1 token. When the count hits 0, additional
                requests are shedded instantly. Wait for the background thread to refill to re-allow
                queries!
              </p>

              <button
                onClick={() => handleTriggerRequest(false)}
                disabled={isRunning}
                className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Send Query Request
              </button>
            </div>
          )}

          {scenario === 'ATTACK_BLOCKING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide">
                Flood Rate Protection
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal mb-1">
                Fires 5 concurrent queries at once. The first 3 consume active tokens and succeed,
                while the remaining 2 are dropped immediately on the gateway edge, sparing Postgres!
              </p>

              <button
                onClick={handleTriggerDDoSAttack}
                disabled={isRunning}
                className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                Trigger Ingress Flood (5x Calls)
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Traffic Statistics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Allowed Transactions:</span>
                <span className="text-emerald-400 font-bold">{successCount} OK</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                <span className="text-rose-500 font-bold">Requests Limited (429):</span>
                <span className="text-rose-400 font-semibold">{limitCount} blocked</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Limiter State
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
