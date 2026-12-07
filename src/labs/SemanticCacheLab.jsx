import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Play,
  RotateCcw,
  AlertTriangle,
  ShieldCheck,
  Database,
  Server,
  Cpu,
  HelpCircle,
  HardDrive,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Web Client', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 190 },
  },
  {
    id: 'cache_engine',
    type: 'proxy',
    data: {
      label: 'Semantic Cache Filter',
      subLabel: 'Embedding Similarity',
      color: '#10b981',
      size: 100,
    },
    position: { x: 220, y: 190 },
  },
  {
    id: 'vector_cache',
    type: 'db',
    data: { label: 'Redis Vector Cache', subLabel: 'Stores query vectors', color: '#f59e0b' },
    position: { x: 420, y: 80 },
  },
  {
    id: 'llm',
    type: 'server',
    data: { label: 'Core Gemini LLM', subLabel: 'Standard Inference', color: '#6366f1' },
    position: { x: 450, y: 300 },
  },
];

const initialEdges = [
  {
    id: 'e-c-eng',
    source: 'client',
    target: 'cache_engine',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-eng-vc',
    source: 'cache_engine',
    target: 'vector_cache',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-eng-llm',
    source: 'cache_engine',
    target: 'llm',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-llm-c',
    source: 'llm',
    target: 'client',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

export default function SemanticCacheLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [selectedQuery, setSelectedQuery] = useState('QUERY_EXACT'); // 'QUERY_EXACT' | 'QUERY_SEMANTIC' | 'QUERY_NEW'
  const [threshold, setThreshold] = useState(0.9);
  const [isRunning, setIsRunning] = useState(false);
  const [lastSimilarity, setLastSimilarity] = useState(0);
  const [cacheEntries, setCacheEntries] = useState([
    {
      query: 'How do I configure mTLS?',
      response:
        'To configure mutual TLS (mTLS), generate client-server keys, distribute certificates, and configure server Truststore validation.',
    },
  ]);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: "RAG Semantic Cache (Embedding-based caching) online. Standard cache populated with: 'How do I configure mTLS?'",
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

  const getQueryLabel = () => {
    if (selectedQuery === 'QUERY_EXACT') return 'How do I configure mTLS?';
    if (selectedQuery === 'QUERY_SEMANTIC') return 'Can you guide me on setting up mutual TLS?';
    return 'What is a load balancer?';
  };

  const handleQuery = () => {
    if (isRunning) return;
    setIsRunning(true);
    setLastSimilarity(0);

    const queryText = getQueryLabel();
    addLog(`Client dispatched query: "${queryText}"`, 'read');
    updateNodeData('client', { status: 'Dispatched query...' });

    // Client -> Cache Filter
    pushPacket(
      'e-c-eng',
      '#22d3ee',
      false,
      () => {
        updateNodeData('cache_engine', { status: 'Embedding query...' });
        addLog(`[Semantic Cache Filter] Generating vector embeddings for input query.`, 'system');

        setTimeout(() => {
          updateNodeData('cache_engine', { status: 'Searching Vector DB...' });
          addLog(
            `[Semantic Cache] Searching Redis Vector store. Calculating Cosine Similarity against cache keys.`,
            'system'
          );

          // Cache Engine -> Vector DB
          pushPacket(
            'e-eng-vc',
            '#f59e0b',
            false,
            () => {
              let similarity = 0;
              let matchedEntry = null;

              if (selectedQuery === 'QUERY_EXACT') {
                similarity = 1.0;
                matchedEntry = cacheEntries[0];
              } else if (selectedQuery === 'QUERY_SEMANTIC') {
                similarity = 0.94;
                matchedEntry = cacheEntries[0];
              } else {
                similarity = 0.28;
              }

              setLastSimilarity(similarity);

              setTimeout(() => {
                // Return back to cache filter
                pushPacket('e-eng-vc', '#f59e0b', true, () => {
                  const isHit = similarity >= threshold;

                  if (isHit) {
                    // CACHE HIT!
                    addLog(
                      `CACHE HIT! Similarity: ${(similarity * 100).toFixed(1)}% exceeds threshold: ${(threshold * 100).toFixed(1)}%. Returning cached response immediately.`,
                      'success'
                    );
                    updateNodeData('cache_engine', {
                      status: `HIT (Sim: ${(similarity * 100).toFixed(0)}%)`,
                    });

                    // Respond immediately to Client
                    pushPacket(
                      'e-c-eng',
                      '#10b981',
                      true,
                      () => {
                        updateNodeData('client', { status: 'Cache Hit Response loaded' });
                        updateNodeData('cache_engine', { status: 'Idle' });
                        setIsRunning(false);
                      },
                      'CACHE_HIT_200',
                      0.025
                    );
                  } else {
                    // CACHE MISS!
                    addLog(
                      `CACHE MISS. Similarity: ${(similarity * 100).toFixed(1)}% is below threshold: ${(threshold * 100).toFixed(1)}%. Routing fallback query to Gemini LLM.`,
                      'error'
                    );
                    updateNodeData('cache_engine', { status: 'MISS (Routing to LLM)' });

                    // Filter -> LLM Fallback
                    pushPacket(
                      'e-eng-llm',
                      '#6366f1',
                      false,
                      () => {
                        updateNodeData('llm', { status: 'Inference processing...' });
                        addLog(
                          `[Core LLM] Generating full-inference response token sequence...`,
                          'info'
                        );

                        setTimeout(() => {
                          addLog(
                            `[Core LLM] Inference complete. Output resolved. Writing query/response back to Redis cache index.`,
                            'success'
                          );
                          updateNodeData('llm', { status: 'Writing to cache...' });

                          // Add new result to cache
                          const newCacheData = {
                            query: queryText,
                            response:
                              selectedQuery === 'QUERY_NEW'
                                ? 'A load balancer distributes incoming network traffic across multiple servers to ensure high availability and reliability.'
                                : 'To configure mutual TLS (mTLS)...',
                          };

                          setCacheEntries((prev) => {
                            // Check if already in cache
                            if (!prev.some((c) => c.query === queryText)) {
                              return [...prev, newCacheData];
                            }
                            return prev;
                          });

                          // LLM -> Client (response path)
                          pushPacket(
                            'e-llm-c',
                            '#6366f1',
                            false,
                            () => {
                              updateNodeData('client', { status: 'LLM Response loaded' });
                              updateNodeData('llm', { status: 'Idle' });
                              updateNodeData('cache_engine', { status: 'Idle' });
                              setIsRunning(false);
                            },
                            'LLM_RESPONSE',
                            0.025
                          );
                        }, 1200);
                      },
                      'PROMPT',
                      0.025
                    );
                  }
                });
              }, 600);
            },
            'VEC SEARCH',
            0.03
          );
        }, 800);
      },
      'GET QUERY',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setLastSimilarity(0);
    setCacheEntries([
      {
        query: 'How do I configure mTLS?',
        response:
          'To configure mutual TLS (mTLS), generate client-server keys, distribute certificates, and configure server Truststore validation.',
      },
    ]);
    setLogs([
      {
        id: 'reset',
        text: 'Semantic Cache simulator reset.',
        type: 'system',
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
    setIsRunning(false);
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

        {/* Floating cache list view */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[300px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Database size={12} /> Redis Vector Cache Entries
          </div>

          <div className="space-y-2 max-h-[160px] overflow-y-auto custom-scrollbar font-mono text-[9px] leading-normal">
            {cacheEntries.map((c, idx) => (
              <div key={idx} className="bg-slate-950 p-2 rounded border border-slate-900 space-y-1">
                <div className="text-[var(--sb-accent-ink)] font-bold uppercase">
                  Cached Vector [{idx + 1}]
                </div>
                <div>
                  <strong className="text-slate-500">Query:</strong> "{c.query}"
                </div>
                <div>
                  <strong className="text-slate-500">Payload:</strong> "{c.response.slice(0, 70)}
                  ..."
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Cpu className="text-[var(--sb-accent-ink)]" size={24} /> Semantic Cache
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: EMBEDDING-BASED CACHING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard caching engines (like Redis or Memcached) operate on exact key string matching.
          If a user changes a single character, punctuation, or word ordering, it triggers a cache
          miss, resulting in redundant, high-latency, and expensive LLM API calls.
          <br />
          <br />A <strong>RAG Semantic Cache</strong> resolves this. By converting incoming user
          queries into high-dimensional vector embeddings, the cache calculates the cosine
          similarity against cached vectors. If the similarity score exceeds an adjustable{' '}
          <strong>Threshold</strong> (e.g. 90%), it returns the cached response immediately,
          dropping latency from seconds to milliseconds.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Slide Similarity Threshold
            </h4>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-slate-400">Match Strictness:</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">
                  {(threshold * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min="0.75"
                max="0.98"
                step="0.01"
                value={threshold}
                onChange={(e) => setThreshold(parseFloat(e.target.value))}
                disabled={isRunning}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>Flexible (0.75)</span>
                <span>Strict Exact (0.98)</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Choose Probe Query
            </h4>
            <ClientTabs
              tabs={[
                { id: 'QUERY_EXACT', label: 'Exact Match' },
                { id: 'QUERY_SEMANTIC', label: 'Equivalent Match' },
              ]}
              activeTab={selectedQuery}
              onTabChange={(tab) => !isRunning && setSelectedQuery(tab)}
            />
            <ClientTabs
              tabs={[{ id: 'QUERY_NEW', label: 'Completely New Query' }]}
              activeTab={selectedQuery}
              onTabChange={(tab) => !isRunning && setSelectedQuery(tab)}
            />
            <div className="sb-canvas p-2.5 border border-slate-800 rounded font-mono text-[10px] text-slate-400 select-none overflow-x-auto whitespace-pre leading-relaxed">
              <strong>Query:</strong> "{getQueryLabel()}"
            </div>
            {lastSimilarity > 0 && (
              <div className="text-[10px] font-mono flex justify-between bg-slate-950 p-2 rounded border border-slate-900">
                <span className="text-slate-500">Calculated Cosine Sim:</span>
                <span
                  className={`font-bold ${lastSimilarity >= threshold ? 'text-emerald-400' : 'text-rose-500'}`}
                >
                  {(lastSimilarity * 100).toFixed(1)}%{' '}
                  {lastSimilarity >= threshold ? '(HIT)' : '(MISS)'}
                </span>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleQuery}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Submit Query
            </button>
            <button
              onClick={handleReset}
              className="border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2.5 px-4 rounded text-xs transition-all cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Live Event Logging */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />
        </div>
      </div>
    </div>
  );
}
