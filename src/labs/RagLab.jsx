import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Zap, HelpCircle, Brain, Database, RefreshCw, Send } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (User Browser)', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 160 },
  },
  {
    id: 'orch',
    type: 'proxy',
    data: { label: 'RAG Orchestrator', subLabel: 'Enriches Prompt', color: '#10b981', size: 100 },
    position: { x: 270, y: 140 },
  },
  {
    id: 'embed',
    type: 'service',
    data: { label: 'Embedding Model', subLabel: 'text-embedding-004', color: '#facc15' },
    position: { x: 255, y: 340 },
  },
  {
    id: 'vdb',
    type: 'db',
    data: { label: 'Vector DB (Qdrant)', subLabel: '12,500 Vectors', color: '#a855f7' },
    position: { x: 500, y: 340 },
  },
  {
    id: 'llm',
    type: 'server',
    data: { label: 'LLM Node (Gemini)', subLabel: 'gemini-1.5-flash', color: '#3b82f6' },
    position: { x: 500, y: 140 },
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
    id: 'e-o-e',
    source: 'orch',
    target: 'embed',
    type: 'packetEdge',
    data: { color: '#facc15', packets: [] },
  },
  {
    id: 'e-o-v',
    source: 'orch',
    target: 'vdb',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-o-l',
    source: 'orch',
    target: 'llm',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
];

export default function RagLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Scenario tab: 'UNGROUNDED' | 'RAG_GROUNDED'
  const [scenario, setScenario] = useState('RAG_GROUNDED');
  const [isRunning, setIsRunning] = useState(false);
  const [query, setQuery] = useState("What is Alice's account subscription rate?");
  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: "RAG Pipeline Lab initialized. Select a scenario and click 'Run Simulation'.",
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const requestRef = useRef();
  const packetIdCounter = useRef(0);

  // Helper to add logs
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
      p.progress += p.speed || 0.02;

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
    (edgeId, color, reverse = false, onComplete = null, label = '', speed = 0.02) => {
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

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`User submitted query: "${query}"`, 'read');
    updateNodeData('client', { status: 'Sending query...' });

    // Client -> Orchestrator
    pushPacket(
      'e-c-o',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Awaiting response...' });

        if (scenario === 'UNGROUNDED') {
          // Ungrounded RAG - bypass retrieval and go straight to LLM
          addLog(
            'Ungrounded Scenario: Bypassing embedding and vector search. Routing raw prompt directly to LLM.',
            'system'
          );
          updateNodeData('orch', { status: 'Routing raw prompt' });

          pushPacket(
            'e-o-l',
            '#3b82f6',
            false,
            () => {
              updateNodeData('orch', { status: 'Generating answer...' });
              updateNodeData('llm', { status: 'Computing inference...' });
              addLog('LLM is processing prompt without grounding documents.', 'system');

              setTimeout(() => {
                updateNodeData('llm', { status: 'Completed' });
                // LLM -> Orchestrator
                pushPacket(
                  'e-o-l',
                  '#3b82f6',
                  true,
                  () => {
                    updateNodeData('orch', { status: 'Formatting answer' });
                    // Orchestrator -> Client
                    pushPacket(
                      'e-c-o',
                      '#ef4444',
                      true,
                      () => {
                        updateNodeData('client', { status: 'Answer: Hallucinated!' });
                        updateNodeData('orch', { status: 'Idle' });
                        updateNodeData('llm', { status: 'Idle' });
                        addLog(
                          "Error: LLM hallucinated response: 'I do not have access to real-time client account subscription files.'",
                          'error'
                        );
                        setIsRunning(false);
                      },
                      'ERR',
                      0.02
                    );
                  },
                  'ERR',
                  0.02
                );
              }, 1500);
            },
            'REQ',
            0.025
          );
        } else {
          // Grounded RAG scenario
          addLog(
            'Grounded Scenario: Forwarding text query to text-embedding-004 model to generate dense semantic vector.',
            'system'
          );
          updateNodeData('orch', { status: 'Embedding query...' });

          // Orchestrator -> Embedding Server
          pushPacket(
            'e-o-e',
            '#facc15',
            false,
            () => {
              updateNodeData('embed', { status: 'Computing vector float32...' });
              addLog(
                'Embedding model converted string query into a 768-dimension coordinate vector.',
                'success'
              );

              setTimeout(() => {
                updateNodeData('embed', { status: 'Idle' });
                // Embedding Server -> Orchestrator (reverse)
                pushPacket(
                  'e-o-e',
                  '#facc15',
                  true,
                  () => {
                    updateNodeData('orch', { status: 'Querying Vector DB' });
                    addLog(
                      'Vector query coordinates retrieved. Initiating cosine similarity distance search inside Vector DB.',
                      'replicate'
                    );

                    // Orchestrator -> Vector DB
                    pushPacket(
                      'e-o-v',
                      '#a855f7',
                      false,
                      () => {
                        updateNodeData('vdb', { status: 'Computing Cosine Similarity...' });
                        addLog(
                          'Qdrant index scanned: Found 1 matching document chunk with similarity score: 0.94',
                          'success'
                        );

                        setTimeout(() => {
                          updateNodeData('vdb', { status: 'Idle' });
                          // Vector DB -> Orchestrator (reverse)
                          pushPacket(
                            'e-o-v',
                            '#a855f7',
                            true,
                            () => {
                              addLog(
                                "Context retrieved: 'Document #409: Alice is on the premium subscription tier ($19.99/mo).'",
                                'write'
                              );
                              updateNodeData('orch', { status: 'Augmenting Prompt' });
                              addLog(
                                'Prompt augmented: Injected document context into system prompt instructions.',
                                'system'
                              );

                              setTimeout(() => {
                                updateNodeData('orch', { status: 'Sending grounded prompt' });

                                // Orchestrator -> LLM
                                pushPacket(
                                  'e-o-l',
                                  '#3b82f6',
                                  false,
                                  () => {
                                    updateNodeData('llm', {
                                      status: 'Processing Grounded Prompt...',
                                    });
                                    addLog(
                                      'LLM processes query grounded with retrieved context document.',
                                      'system'
                                    );

                                    setTimeout(() => {
                                      updateNodeData('llm', { status: 'Idle' });
                                      // LLM -> Orchestrator (reverse)
                                      pushPacket(
                                        'e-o-l',
                                        '#3b82f6',
                                        true,
                                        () => {
                                          updateNodeData('orch', {
                                            status: 'Formatting grounded response',
                                          });

                                          // Orchestrator -> Client
                                          pushPacket(
                                            'e-c-o',
                                            '#10b981',
                                            true,
                                            () => {
                                              updateNodeData('client', {
                                                status: 'Answer: Grounded!',
                                              });
                                              updateNodeData('orch', { status: 'Idle' });
                                              addLog(
                                                "Success! Client received verified answer: 'Alice's premium subscription rate is $19.99/mo.'",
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
                            },
                            'DOCS',
                            0.025
                          );
                        }, 1000);
                      },
                      'VECTOR',
                      0.025
                    );
                  },
                  'VEC',
                  0.025
                );
              }, 1000);
            },
            'REQ',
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
    setLogs([
      {
        id: 'reset',
        text: 'Simulator reset. Choose scenario to simulate.',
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
          <Brain className="text-[var(--sb-accent-ink)]" size={24} /> RAG Pipeline
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: RETRIEVAL-AUGMENTED GENERATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Large Language Models (LLMs) are frozen in time post-training and lack private, real-time
          knowledge. <strong>Retrieval-Augmented Generation (RAG)</strong> solves this by converting
          text into high-dimensional embedding vectors, searching a vector database for relevant
          documents, and injecting that context directly into the prompt before query inference.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Configuration
            </h4>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  User Query
                </label>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  disabled={isRunning}
                  className="w-full sb-canvas border border-slate-800 rounded px-3 py-1.5 text-xs text-[var(--sb-ink)] focus:outline-none focus:border-[var(--sb-accent)]"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Orchestration Mode
                </label>
                <ClientTabs
                  tabs={[
                    { id: 'RAG_GROUNDED', label: 'Grounded RAG' },
                    { id: 'UNGROUNDED', label: 'Ungrounded' },
                  ]}
                  activeTab={scenario}
                  onTabChange={(tab) => !isRunning && setScenario(tab)}
                />
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Simulation Controls
            </h4>
            <div className="flex gap-2">
              <button
                onClick={handleRun}
                disabled={isRunning}
                className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
              >
                <Send size={14} /> Run Simulation
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-all"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Live Event Logging */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-56" />
        </div>
      </div>
    </div>
  );
}
