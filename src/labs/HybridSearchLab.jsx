import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Search, ListFilter, Layers, Cpu, Zap, ArrowRight, Award } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (User Search)', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 160 },
  },
  {
    id: 'orch',
    type: 'proxy',
    data: {
      label: 'Search Orchestrator',
      subLabel: 'RRF Rank Fusion',
      color: '#10b981',
      size: 100,
    },
    position: { x: 260, y: 140 },
  },
  {
    id: 'keywordDb',
    type: 'db',
    data: { label: 'Lexical Index (BM25)', subLabel: 'Exact Match Search', color: '#eab308' },
    position: { x: 520, y: 40 },
  },
  {
    id: 'vectorDb',
    type: 'db',
    data: { label: 'Vector Index (Dense)', subLabel: 'Semantic Match Search', color: '#a855f7' },
    position: { x: 520, y: 220 },
  },
  {
    id: 'reranker',
    type: 'service',
    data: { label: 'Reranker (BGE-M3)', subLabel: 'Cross-Encoder Model', color: '#6366f1' },
    position: { x: 245, y: 340 },
  },
];

const initialEdges = [
  {
    id: 'e-c-o',
    source: 'client',
    target: 'orch',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-o-k',
    source: 'orch',
    target: 'keywordDb',
    type: 'packetEdge',
    data: { color: '#eab308', packets: [] },
  },
  {
    id: 'e-o-v',
    source: 'orch',
    target: 'vectorDb',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-o-r',
    source: 'orch',
    target: 'reranker',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

export default function HybridSearchLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Tab Scenario: 'VECTOR_ONLY' | 'BM25_ONLY' | 'HYBRID_RERANK'
  const [searchMode, setSearchMode] = useState('HYBRID_RERANK');
  const [searchQuery, setSearchQuery] = useState('distributed lock with redis mutex');
  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Hybrid Search & Reranking Lab online. Select search mode and trigger query.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [searchResults, setSearchResults] = useState([]);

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

  const handleSearch = () => {
    if (isRunning) return;
    setIsRunning(true);
    setSearchResults([]);

    addLog(`Initiating search query: "${searchQuery}"`, 'read');
    updateNodeData('client', { status: 'Searching...' });

    // Client -> Orchestrator
    pushPacket(
      'e-c-o',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Waiting...' });

        if (searchMode === 'BM25_ONLY') {
          updateNodeData('orch', { status: 'Lexical BM25 Search' });
          addLog(
            'BM25 Only Mode: Querying inverted keyword indexes. Scanning exact token matches.',
            'system'
          );

          // Orchestrator -> BM25 DB
          pushPacket(
            'e-o-k',
            '#eab308',
            false,
            () => {
              updateNodeData('keywordDb', { status: 'Token Lookup...' });
              addLog("BM25 Index matched: 'redis' [IDF: 3.4], 'mutex' [IDF: 5.1].", 'success');

              setTimeout(() => {
                updateNodeData('keywordDb', { status: 'Idle' });
                // BM25 DB -> Orchestrator
                pushPacket(
                  'e-o-k',
                  '#eab308',
                  true,
                  () => {
                    updateNodeData('orch', { status: 'Compiling lexical results' });
                    addLog(
                      "Retrieved top lexical candidates. Document #3 ('Redis mutexe Mutex locks') has rank 1.",
                      'write'
                    );

                    setSearchResults([
                      {
                        id: 1,
                        docId: 'Doc #3',
                        text: 'Implementing mutexe locks using standard Redis algorithms.',
                        score: 'BM25 Score: 8.42',
                        badges: ['exact keyword', 'lexical'],
                      },
                      {
                        id: 2,
                        docId: 'Doc #12',
                        text: 'Distributed concurrency control parameters in key-value systems.',
                        score: 'BM25 Score: 2.10',
                        badges: ['weak match'],
                      },
                    ]);

                    // Orchestrator -> Client
                    pushPacket(
                      'e-c-o',
                      '#10b981',
                      true,
                      () => {
                        updateNodeData('client', { status: 'Lexical Done' });
                        updateNodeData('orch', { status: 'Idle' });
                        setIsRunning(false);
                        addLog('Search complete! Yielded 2 exact keyword matches.', 'success');
                      },
                      'BM25 DONE',
                      0.025
                    );
                  },
                  'DOCS',
                  0.025
                );
              }, 1000);
            },
            'BM25',
            0.025
          );
        } else if (searchMode === 'VECTOR_ONLY') {
          updateNodeData('orch', { status: 'Vector Semantic Search' });
          addLog(
            'Vector Only Mode: Converting query into dense vector. Scanning vector indexes for conceptual proximity.',
            'system'
          );

          // Orchestrator -> Vector DB
          pushPacket(
            'e-o-v',
            '#a855f7',
            false,
            () => {
              updateNodeData('vectorDb', { status: 'Cosine Distance calculation...' });
              addLog(
                "Vector Index retrieved nearest cosine neighbors matching 'concurrency synchronization'.",
                'success'
              );

              setTimeout(() => {
                updateNodeData('vectorDb', { status: 'Idle' });
                // Vector DB -> Orchestrator
                pushPacket(
                  'e-o-v',
                  '#a855f7',
                  true,
                  () => {
                    updateNodeData('orch', { status: 'Compiling vector results' });
                    addLog(
                      "Retrieved top semantic candidates. Document #8 ('Distributed concurrency patterns') has rank 1.",
                      'write'
                    );

                    setSearchResults([
                      {
                        id: 1,
                        docId: 'Doc #8',
                        text: 'Distributed coordination patterns and mutual exclusion lock designs.',
                        score: 'Cosine Sim: 0.91',
                        badges: ['high semantic', 'dense'],
                      },
                      {
                        id: 2,
                        docId: 'Doc #3',
                        text: 'Implementing mutexe locks using standard Redis algorithms.',
                        score: 'Cosine Sim: 0.72',
                        badges: ['mid semantic'],
                      },
                    ]);

                    // Orchestrator -> Client
                    pushPacket(
                      'e-c-o',
                      '#10b981',
                      true,
                      () => {
                        updateNodeData('client', { status: 'Vector Done' });
                        updateNodeData('orch', { status: 'Idle' });
                        setIsRunning(false);
                        addLog('Search complete! Yielded 2 semantic concept matches.', 'success');
                      },
                      'VEC DONE',
                      0.025
                    );
                  },
                  'VEC RES',
                  0.025
                );
              }, 1000);
            },
            'VECTOR',
            0.025
          );
        } else {
          // HYBRID SEARCH WITH RERANKING
          updateNodeData('orch', { status: 'Parallel Index Query...' });
          addLog(
            'Hybrid Mode: Dispatching parallel queries. 1) Lexical BM25 exact query, 2) Dense vector similarity query.',
            'system'
          );

          let lexicalDone = false;
          let vectorDone = false;

          const checkIndicesDone = () => {
            if (lexicalDone && vectorDone) {
              updateNodeData('orch', { status: 'RRF Rank Fusion...' });
              addLog(
                'Reciprocal Rank Fusion (RRF) combines candidate ranks. Merging overlap candidates.',
                'success'
              );
              addLog(
                'RRF Merged candidates: [Doc #3 (RRF: 0.033), Doc #8 (RRF: 0.016), Doc #12 (RRF: 0.009)].',
                'system'
              );

              setTimeout(() => {
                updateNodeData('orch', { status: 'Reranking Candidates...' });
                addLog(
                  'Forwarding top candidates + original search query to Cross-Encoder Reranker model.',
                  'replicate'
                );

                // Orchestrator -> Reranker
                pushPacket(
                  'e-o-r',
                  '#6366f1',
                  false,
                  () => {
                    updateNodeData('reranker', { status: 'Computing Cross-Attention...' });
                    addLog(
                      'Reranker BGE-M3 evaluates deep prompt-to-context semantic matches.',
                      'success'
                    );

                    setTimeout(() => {
                      updateNodeData('reranker', { status: 'Idle' });
                      // Reranker -> Orchestrator
                      pushPacket(
                        'e-o-r',
                        '#6366f1',
                        true,
                        () => {
                          updateNodeData('orch', { status: 'Final Ordering' });
                          addLog(
                            'Reranker successfully reordered list! Doc #3 bubbled to Rank 1 due to high lexical-concept combination score.',
                            'success'
                          );

                          setSearchResults([
                            {
                              id: 1,
                              docId: 'Doc #3',
                              text: 'Implementing mutexe locks using standard Redis algorithms.',
                              score: 'Rerank Score: 0.985',
                              badges: ['Rank 1', 'Hybrid Match'],
                            },
                            {
                              id: 2,
                              docId: 'Doc #8',
                              text: 'Distributed coordination patterns and mutual exclusion lock designs.',
                              score: 'Rerank Score: 0.812',
                              badges: ['Rank 2', 'Concept Match'],
                            },
                            {
                              id: 3,
                              docId: 'Doc #12',
                              text: 'Distributed concurrency control parameters in key-value systems.',
                              score: 'Rerank Score: 0.440',
                              badges: ['Rank 3', 'Lexical Match'],
                            },
                          ]);

                          // Orchestrator -> Client
                          pushPacket(
                            'e-c-o',
                            '#10b981',
                            true,
                            () => {
                              updateNodeData('client', { status: 'Hybrid Done!' });
                              updateNodeData('orch', { status: 'Idle' });
                              setIsRunning(false);
                              addLog('Success! Deliver 3 reranked optimal documents.', 'success');
                            },
                            'HYBRID DONE',
                            0.025
                          );
                        },
                        'RANKED',
                        0.025
                      );
                    }, 1500);
                  },
                  'CANDIDATES',
                  0.025
                );
              }, 1000);
            }
          };

          // Trigger parallel edges
          // 1. BM25 Query
          pushPacket(
            'e-o-k',
            '#eab308',
            false,
            () => {
              updateNodeData('keywordDb', { status: 'BM25 scan...' });
              setTimeout(() => {
                updateNodeData('keywordDb', { status: 'Idle' });
                pushPacket(
                  'e-o-k',
                  '#eab308',
                  true,
                  () => {
                    lexicalDone = true;
                    checkIndicesDone();
                  },
                  'BM25_RES',
                  0.025
                );
              }, 1000);
            },
            'BM25_REQ',
            0.025
          );

          // 2. Vector Query
          pushPacket(
            'e-o-v',
            '#a855f7',
            false,
            () => {
              updateNodeData('vectorDb', { status: 'HNSW graph scan...' });
              setTimeout(() => {
                updateNodeData('vectorDb', { status: 'Idle' });
                pushPacket(
                  'e-o-v',
                  '#a855f7',
                  true,
                  () => {
                    vectorDone = true;
                    checkIndicesDone();
                  },
                  'VEC_RES',
                  0.025
                );
              }, 1000);
            },
            'VEC_REQ',
            0.025
          );
        }
      },
      'REQ',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setSearchResults([]);
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'Search simulation reset.',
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
          <Layers className="text-pink-500" size={24} /> Hybrid Search
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          METHODOLOGY: BM25 + VECTOR + RERANKER
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          While dense vector similarity search is great for understanding conceptual synonyms, it
          often fails at matching precise exact terminology (like catalog product numbers, software
          version codes, or terms like "Redis"). <strong>Hybrid Search</strong> addresses this by
          querying BM25 lexical indexes and vector search indices in parallel, merging candidate
          lists using Reciprocal Rank Fusion (RRF), and filtering them through a high-fidelity{' '}
          <strong>Cross-Encoder Reranker model</strong>.
        </p>

        {/* Live Search Results Feed */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <ListFilter size={14} className="text-pink-500" /> Search Results Feed
            </span>
            <span className="text-slate-600">k=3</span>
          </div>

          <div className="space-y-2.5 max-h-[140px] overflow-y-auto custom-scrollbar pr-1">
            {searchResults.length === 0 ? (
              <div className="text-slate-600 italic">
                No queries run. Press "Trigger Search" to visualize candidate scores...
              </div>
            ) : (
              searchResults.map((res, i) => (
                <div
                  key={res.id}
                  className="border-l-2 border-pink-500 bg-slate-950/60 p-2 rounded-r space-y-1 relative"
                >
                  <div className="flex justify-between items-center text-[9px]">
                    <span className="text-pink-400 font-bold">
                      {res.docId} (Rank {i + 1})
                    </span>
                    <span className="text-emerald-400 font-semibold">{res.score}</span>
                  </div>
                  <p className="text-slate-300 leading-normal text-[10px]">{res.text}</p>
                  <div className="flex gap-1 pt-1 flex-wrap">
                    {res.badges.map((b) => (
                      <span
                        key={b}
                        className="text-[8px] bg-slate-800 text-slate-400 px-1 py-0.2 rounded font-bold uppercase"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Configurations Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Configuration
            </h4>

            {/* Prompt Selector */}
            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1.5">
                Search Query Expression
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                disabled={isRunning}
                className="w-full sb-canvas border border-slate-800 rounded px-2.5 py-1.5 text-xs text-[var(--sb-ink)] focus:outline-none focus:border-[var(--sb-accent)] font-mono"
              />
            </div>

            {/* Retrieval Mode */}
            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1.5">
                Retrieval Methodology
              </label>
              <ClientTabs
                tabs={[
                  { id: 'HYBRID_RERANK', label: 'Hybrid + Reranker' },
                  { id: 'VECTOR_ONLY', label: 'Vector (Dense)' },
                  { id: 'BM25_ONLY', label: 'BM25 (Sparse)' },
                ]}
                activeTab={searchMode}
                onTabChange={(tab) => !isRunning && setSearchMode(tab)}
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleSearch}
              disabled={isRunning}
              className="flex-1 bg-pink-500 hover:bg-pink-400 text-black font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Search size={14} /> Trigger Search Query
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
