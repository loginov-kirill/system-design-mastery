import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Network,
  Database,
  ShieldAlert,
  Cpu,
  Check,
  AlertTriangle,
  Zap,
  Server,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (Prompt App)', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 200 },
  },
  {
    id: 'gateway',
    type: 'proxy',
    data: { label: 'AI Gateway Proxy', subLabel: 'Router & Cache', color: '#10b981', size: 100 },
    position: { x: 260, y: 180 },
  },
  {
    id: 'cache',
    type: 'cache',
    data: { label: 'Semantic DB Cache', subLabel: 'Keys: 2 queries cached', color: '#6366f1' },
    position: { x: 250, y: 360 },
  },
  {
    id: 'primary',
    type: 'server',
    data: {
      label: 'Primary LLM API',
      subLabel: 'gemini-3.5-flash (Online)',
      color: '#3b82f6',
      maxLoad: 10,
      load: 0,
    },
    position: { x: 520, y: 100 },
  },
  {
    id: 'backup',
    type: 'server',
    data: {
      label: 'Backup LLM API',
      subLabel: 'llama-3-70b (Fallback)',
      color: '#a855f7',
      maxLoad: 10,
      load: 0,
    },
    position: { x: 520, y: 280 },
  },
];

const initialEdges = [
  {
    id: 'e-c-g',
    source: 'client',
    target: 'gateway',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-g-c',
    source: 'gateway',
    target: 'cache',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-g-p',
    source: 'gateway',
    target: 'primary',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-g-b',
    source: 'gateway',
    target: 'backup',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
];

export default function AiGatewayLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [similarityThreshold, setSimilarityThreshold] = useState(0.85);
  const [isPrimaryOnline, setIsPrimaryOnline] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState('PROMPT_1'); // 'PROMPT_1' | 'PROMPT_2' | 'PROMPT_3'

  // Simulated semantic cache items
  const cachedEntries = useRef([
    {
      text: 'explain the concept of distributed databases in simple words',
      response:
        'A distributed database spreads data across multiple physical servers to guarantee scalability and reliability.',
    },
    {
      text: 'how does load balancing distribute internet traffic',
      response:
        'Load balancers use algorithms like round robin to distribute network traffic evenly among server pools.',
    },
  ]);

  const [metrics, setMetrics] = useState({ hits: 0, misses: 0, costSaved: 0 });
  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'AI Gateway and Semantic Vector Cache Lab online. Choose a prompt and run traffic.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const requestRef = useRef();
  const packetIdCounter = useRef(0);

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

  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.022;

      if (p.progress >= 1) {
        stateChanged = true;
        if (p.onComplete) p.onComplete();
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
    (edgeId, color, reverse = false, onComplete = null, label = '', speed = 0.022) => {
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

  const getPromptText = () => {
    if (selectedPrompt === 'PROMPT_1')
      return 'Explain the mechanism of distributed database replication'; // Semantic match to entry 1!
    if (selectedPrompt === 'PROMPT_2') return 'How does load balancing distribute internet traffic'; // Exact match to entry 2!
    return 'What is the speed of light in a vacuum?'; // No match!
  };

  const calculateSimilarity = (pText) => {
    const cleanText = pText.toLowerCase();
    if (cleanText.includes('replication') && cleanText.includes('distributed')) {
      return 0.89; // highly similar to entry 1
    }
    if (cleanText.includes('load balancing') && cleanText.includes('distribute')) {
      return 1.0; // exact match
    }
    return 0.12; // totally different
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);

    const promptText = getPromptText();
    addLog(`Client dispatched prompt: "${promptText}"`, 'read');
    updateNodeData('client', { status: 'Prompting LLM...' });

    // Client -> Gateway
    pushPacket(
      'e-c-g',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Awaiting response...' });
        updateNodeData('gateway', { status: 'Checking Semantic Cache' });
        addLog(
          'AI Gateway intercepted request. Embedding prompt to scan the Semantic Vector Cache.',
          'system'
        );

        // Gateway -> Cache
        pushPacket(
          'e-g-c',
          '#6366f1',
          false,
          () => {
            const similarity = calculateSimilarity(promptText);
            addLog(
              `Vector similarity score computed: ${similarity.toFixed(2)} (Threshold: ${similarityThreshold.toFixed(2)})`,
              'system'
            );

            const isHit = similarity >= similarityThreshold;

            setTimeout(() => {
              // Cache -> Gateway (reverse)
              pushPacket(
                'e-g-c',
                '#6366f1',
                true,
                () => {
                  if (isHit) {
                    // Cache HIT!
                    addLog(
                      `SUCCESS: Semantic Cache HIT (Score ${similarity.toFixed(2)} >= ${similarityThreshold.toFixed(2)}).`,
                      'success'
                    );
                    updateNodeData('gateway', { status: 'Cache Hit! Responding...' });
                    setMetrics((m) => ({
                      hits: m.hits + 1,
                      misses: m.misses,
                      costSaved: m.costSaved + 0.015, // Saved average API cost
                    }));

                    // Gateway -> Client
                    pushPacket(
                      'e-c-g',
                      '#6366f1',
                      true,
                      () => {
                        updateNodeData('client', { status: 'Answer: Cached Hit!' });
                        updateNodeData('gateway', { status: 'Idle' });
                        addLog(
                          'Client received cached response instantly (Latency: <30ms, Cost: $0).',
                          'success'
                        );
                        setIsRunning(false);
                      },
                      'CACHE HIT',
                      0.025
                    );
                  } else {
                    // Cache MISS!
                    addLog(
                      `CACHE MISS: similarity (${similarity.toFixed(2)}) is below threshold (${similarityThreshold.toFixed(2)}). Routing to upstream LLM providers.`,
                      'error'
                    );
                    setMetrics((m) => ({ ...m, misses: m.misses + 1 }));

                    if (isPrimaryOnline) {
                      // Route to Primary
                      updateNodeData('gateway', { status: 'Routing to Primary LLM' });
                      addLog(
                        'Routing prompt packet to primary upstream provider: gemini-3.5-flash.',
                        'system'
                      );

                      // Gateway -> Primary
                      pushPacket(
                        'e-g-p',
                        '#3b82f6',
                        false,
                        () => {
                          updateNodeData('primary', {
                            status: 'Inference (2.1 tokens/sec)...',
                            load: 6,
                          });
                          addLog('Primary LLM is computing query inference.', 'system');

                          setTimeout(() => {
                            updateNodeData('primary', { status: 'Inference Completed', load: 0 });
                            // Primary -> Gateway (reverse)
                            pushPacket(
                              'e-g-p',
                              '#3b82f6',
                              true,
                              () => {
                                updateNodeData('gateway', { status: 'Caching answer...' });
                                addLog(
                                  'AI Gateway caching raw response into semantic vector database for subsequent queries.',
                                  'write'
                                );

                                // Gateway -> Client
                                pushPacket(
                                  'e-c-g',
                                  '#10b981',
                                  true,
                                  () => {
                                    updateNodeData('client', {
                                      status: 'Answer: Generative Response',
                                    });
                                    updateNodeData('gateway', { status: 'Idle' });
                                    addLog(
                                      'Client received full generative answer (Latency: 1.2s, Cost: $0.015).',
                                      'success'
                                    );
                                    setIsRunning(false);
                                  },
                                  '200 OK',
                                  0.025
                                );
                              },
                              'GEN',
                              0.025
                            );
                          }, 1500);
                        },
                        'PROMPT',
                        0.025
                      );
                    } else {
                      // Primary is offline, trigger AI Failover!
                      updateNodeData('gateway', { status: 'Primary Offline! Routing Failover...' });
                      addLog(
                        'WARNING: Primary LLM API is OFFLINE. AI Gateway executing failover policy.',
                        'error'
                      );

                      setTimeout(() => {
                        updateNodeData('gateway', { status: 'Routing to Backup LLM' });
                        addLog(
                          'Routing packet to secondary backup provider: llama-3-70b.',
                          'replicate'
                        );

                        // Gateway -> Backup
                        pushPacket(
                          'e-g-b',
                          '#a855f7',
                          false,
                          () => {
                            updateNodeData('backup', { status: 'Inference running...', load: 4 });
                            addLog('Backup LLM processing failover prompt.', 'system');

                            setTimeout(() => {
                              updateNodeData('backup', { status: 'Completed', load: 0 });
                              // Backup -> Gateway (reverse)
                              pushPacket(
                                'e-g-b',
                                '#a855f7',
                                true,
                                () => {
                                  updateNodeData('gateway', { status: 'Caching answer...' });
                                  // Gateway -> Client
                                  pushPacket(
                                    'e-c-g',
                                    '#10b981',
                                    true,
                                    () => {
                                      updateNodeData('client', {
                                        status: 'Answer: Fallback Response',
                                      });
                                      updateNodeData('gateway', { status: 'Idle' });
                                      addLog(
                                        'Success! Client received response from backup model (AI Gateway bypassed outage).',
                                        'success'
                                      );
                                      setIsRunning(false);
                                    },
                                    '200 OK',
                                    0.025
                                  );
                                },
                                'GEN',
                                0.025
                              );
                            }, 1500);
                          },
                          'PROMPT',
                          0.025
                        );
                      }, 800);
                    }
                  }
                },
                'CACHE RES',
                0.025
              );
            }, 1000);
          },
          'LOOKUP',
          0.025
        );
      },
      'PROMPT',
      0.025
    );
  };

  const togglePrimaryOnline = () => {
    const newState = !isPrimaryOnline;
    setIsPrimaryOnline(newState);
    updateNodeData('primary', {
      isCrashed: !newState,
      subLabel: newState ? 'gemini-3.5-flash (Online)' : 'Primary API (Offline / Rate Limited)',
    });
    addLog(
      `User manually switched Primary LLM server to ${newState ? 'ONLINE' : 'OFFLINE'}`,
      newState ? 'success' : 'error'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setMetrics({ hits: 0, misses: 0, costSaved: 0 });
    setIsPrimaryOnline(true);
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'AI Gateway simulation reset.',
        type: 'system',
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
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
          fitViewOptions={{ padding: 0.2 }}
          className="sb-canvas"
          nodesDraggable={true}
          zoomOnScroll={true}
          panOnDrag={true}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>
      </div>

      {/* 2. Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Network className="text-emerald-400" size={24} /> AI Gateway
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: SEMANTIC CACHE & API FAILOVER
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Operating LLMs in production is expensive and prone to provider outages or API
          rate-limits. An <strong>AI Gateway Proxy</strong> operates between your app and LLM
          servers, introducing <strong>Semantic Vector Caching</strong> (which identifies similar
          queries and returns responses instantly without forwarding them to the LLM) and{' '}
          <strong>Dynamic Failover Policies</strong> to guarantee 100% app uptime.
        </p>

        {/* Live Metrics Dashboard */}
        <div className="grid grid-cols-3 gap-2 mb-6 font-mono text-[10px] bg-[var(--sb-surface-subtle)] p-3 rounded-lg border border-slate-800">
          <div className="text-center">
            <div className="text-slate-500">CACHE HITS</div>
            <div className="text-emerald-400 text-lg font-bold">{metrics.hits}</div>
          </div>
          <div className="text-center border-x border-slate-800">
            <div className="text-slate-500">CACHE MISSES</div>
            <div className="text-rose-400 text-lg font-bold">{metrics.misses}</div>
          </div>
          <div className="text-center">
            <div className="text-slate-500">API SAVINGS</div>
            <div className="text-[var(--sb-accent-ink)] text-lg font-bold">
              ${metrics.costSaved.toFixed(3)}
            </div>
          </div>
        </div>

        {/* Controls Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Configuration
            </h4>

            {/* Prompt Selector */}
            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1.5">
                Dispatched Prompt
              </label>
              <select
                value={selectedPrompt}
                onChange={(e) => setSelectedPrompt(e.target.value)}
                disabled={isRunning}
                className="w-full sb-canvas border border-slate-800 rounded px-2.5 py-1.5 text-xs text-[var(--sb-ink)] focus:outline-none focus:border-[var(--sb-accent)] cursor-pointer font-mono"
              >
                <option value="PROMPT_1">
                  Explain mechanism of DB replication (Semantic Match)
                </option>
                <option value="PROMPT_2">
                  How does load balancing distribute internet traffic (Exact Match)
                </option>
                <option value="PROMPT_3">
                  What is the speed of light in a vacuum? (No Cache Match)
                </option>
              </select>
            </div>

            {/* Threshold Slider */}
            <div>
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono mb-1">
                <span>Vector Similarity Match Threshold</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">
                  {similarityThreshold.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min="0.70"
                max="0.98"
                step="0.01"
                value={similarityThreshold}
                onChange={(e) => setSimilarityThreshold(parseFloat(e.target.value))}
                disabled={isRunning}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Fault Injection Panel */}
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1.5">
              <AlertTriangle size={14} /> Fault Injection Panel
            </h4>

            <button
              onClick={togglePrimaryOnline}
              disabled={isRunning}
              className={`w-full text-xs font-bold py-2 rounded transition-all border ${
                isPrimaryOnline
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
              }`}
            >
              {isPrimaryOnline
                ? 'Inject Primary LLM Outage (Kill Service)'
                : 'Revive Primary LLM Service'}
            </button>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Zap size={14} /> Send prompt request
            </button>
            <button
              onClick={handleReset}
              className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-all"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Live Terminal Logger */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-56" />
        </div>
      </div>
    </div>
  );
}
