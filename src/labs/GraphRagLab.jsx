import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  GitBranch,
  Database,
  ShieldAlert,
  Cpu,
  Play,
  RotateCcw,
  Share2,
  Award,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (User Query)', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 180 },
  },
  {
    id: 'orch',
    type: 'proxy',
    data: { label: 'RAG Orchestrator', subLabel: 'Combines contexts', color: '#10b981', size: 100 },
    position: { x: 260, y: 160 },
  },
  {
    id: 'vectorDb',
    type: 'db',
    data: { label: 'Vector Index', subLabel: 'Local Chunks', color: '#a855f7' },
    position: { x: 500, y: 40 },
  },
  {
    id: 'graphDb',
    type: 'db',
    data: { label: 'Knowledge Graph (Neo4j)', subLabel: 'Entities & Relations', color: '#ec4899' },
    position: { x: 500, y: 280 },
  },
  {
    id: 'llm',
    type: 'server',
    data: { label: 'LLM Node (Gemini)', subLabel: 'Inference Engine', color: '#3b82f6' },
    position: { x: 740, y: 160 },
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
    id: 'e-o-v',
    source: 'orch',
    target: 'vectorDb',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-o-g',
    source: 'orch',
    target: 'graphDb',
    type: 'packetEdge',
    data: { color: '#ec4899', packets: [] },
  },
  {
    id: 'e-o-l',
    source: 'orch',
    target: 'llm',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
];

export default function GraphRagLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Tabs: 'GRAPH_RAG' | 'VECTOR_RAG'
  const [ragMode, setRagMode] = useState('GRAPH_RAG');

  // Query Option: 'LOCAL_FACT' | 'GLOBAL_THEME'
  const [queryOption, setQueryOption] = useState('GLOBAL_THEME');
  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'GraphRAG Knowledge Retrieval Lab initialized. Choose RAG mode and query scale.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [extractedContext, setExtractedContext] = useState('');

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

  const getQueryText = () => {
    if (queryOption === 'LOCAL_FACT') return 'Who is the primary engineer on Project Cyber-Grid?';
    return 'What are the core systemic risks and ownership relations within Project Cyber-Grid?';
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);
    setExtractedContext('');

    const queryText = getQueryText();
    addLog(`Client dispatched query: "${queryText}"`, 'read');
    updateNodeData('client', { status: 'Dispatched query...' });

    // Client -> Orch
    pushPacket(
      'e-c-o',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Awaiting context...' });

        if (ragMode === 'VECTOR_RAG') {
          updateNodeData('orch', { status: 'Retrieving Vector Chunks' });
          addLog(
            'Vector RAG mode: Scanning vector index for localized cosine similarity matching chunks.',
            'system'
          );

          // Orch -> Vector DB
          pushPacket(
            'e-o-v',
            '#a855f7',
            false,
            () => {
              updateNodeData('vectorDb', { status: 'Cosine scan...' });
              addLog('Vector Index matched isolated chunks: Chunks #12, #83, #104.', 'success');

              setTimeout(() => {
                updateNodeData('vectorDb', { status: 'Idle' });
                // Vector DB -> Orch
                pushPacket(
                  'e-o-v',
                  '#a855f7',
                  true,
                  () => {
                    updateNodeData('orch', { status: 'Merging disjoint text' });

                    let context = '';
                    if (queryOption === 'LOCAL_FACT') {
                      context =
                        'Chunk #83: "The chief engineer on Project Cyber-Grid is Dr. David Flynn."';
                      addLog('Found exact matching chunk containing Dr. David Flynn.', 'success');
                    } else {
                      context =
                        'Chunk #12: "Project Cyber-Grid contains sub-modules." Chunk #104: "System risks include localized power outages."';
                      addLog(
                        'WARNING: Isolated chunks missed macro-level company structures and ownership dependencies.',
                        'error'
                      );
                    }
                    setExtractedContext(context);

                    // Orch -> LLM
                    updateNodeData('orch', { status: 'Forwarding to LLM' });
                    pushPacket(
                      'e-o-l',
                      '#3b82f6',
                      false,
                      () => {
                        updateNodeData('llm', { status: 'Computing Inference...' });

                        setTimeout(() => {
                          updateNodeData('llm', { status: 'Idle' });
                          // LLM -> Orch -> Client (combined)
                          pushPacket(
                            'e-o-l',
                            '#3b82f6',
                            true,
                            () => {
                              pushPacket(
                                'e-c-o',
                                '#10b981',
                                true,
                                () => {
                                  updateNodeData('client', { status: 'Inference Done' });
                                  updateNodeData('orch', { status: 'Idle' });
                                  setIsRunning(false);
                                  if (queryOption === 'LOCAL_FACT') {
                                    addLog(
                                      "Success! Vector RAG answered localized query: 'Dr. David Flynn is the chief engineer.'",
                                      'success'
                                    );
                                  } else {
                                    addLog(
                                      'Completed. Vector RAG response is fragmented and lacks system dependency insights.',
                                      'write'
                                    );
                                  }
                                },
                                'ANS',
                                0.025
                              );
                            },
                            'GEN',
                            0.025
                          );
                        }, 1200);
                      },
                      'PROMPT',
                      0.025
                    );
                  },
                  'CHUNKS',
                  0.025
                );
              }, 1000);
            },
            'COS_SIM',
            0.025
          );
        } else {
          // GRAPH RAG MODE
          updateNodeData('orch', { status: 'Querying Graph network' });
          addLog(
            'GraphRAG Mode: Querying Neo4j structured Knowledge Graph. Executing entity relational traversal.',
            'system'
          );

          // Orch -> Graph DB
          pushPacket(
            'e-o-g',
            '#ec4899',
            false,
            () => {
              updateNodeData('graphDb', { status: 'Cypher path traversal...' });
              addLog(
                'Graph Traversal: Tracing Entity links: Project Cyber-Grid ➔ OWNER_OF ➔ Sub-module X ➔ DEPENDS_ON ➔ Central Grid.',
                'success'
              );

              setTimeout(() => {
                updateNodeData('graphDb', { status: 'Idle' });
                // Graph DB -> Orch
                pushPacket(
                  'e-o-g',
                  '#ec4899',
                  true,
                  () => {
                    updateNodeData('orch', { status: 'Analyzing Community Summaries' });
                    addLog(
                      'GraphRAG extracted relational paths & community cluster summaries.',
                      'success'
                    );

                    let context = '';
                    if (queryOption === 'LOCAL_FACT') {
                      context = 'Graph Path: (Project Cyber-Grid)─[HAS_ENGINEER]➔(Dr. David Flynn)';
                    } else {
                      context =
                        'Graph Path: (Project Cyber-Grid)─[OWNED_BY]➔(Corp XYZ)─[DEPENDS_ON]➔(Central Grid). Subsystem risk: complete cascade failure if Central Grid fails.';
                    }
                    setExtractedContext(context);

                    // Orch -> LLM
                    updateNodeData('orch', { status: 'Forwarding to LLM' });
                    pushPacket(
                      'e-o-l',
                      '#3b82f6',
                      false,
                      () => {
                        updateNodeData('llm', { status: 'Computing Inference...' });

                        setTimeout(() => {
                          updateNodeData('llm', { status: 'Idle' });
                          pushPacket(
                            'e-o-l',
                            '#3b82f6',
                            true,
                            () => {
                              pushPacket(
                                'e-c-o',
                                '#10b981',
                                true,
                                () => {
                                  updateNodeData('client', { status: 'Inference Done' });
                                  updateNodeData('orch', { status: 'Idle' });
                                  setIsRunning(false);
                                  if (queryOption === 'LOCAL_FACT') {
                                    addLog(
                                      "Success! GraphRAG resolved localized query: 'Dr. David Flynn is the chief engineer.'",
                                      'success'
                                    );
                                  } else {
                                    addLog(
                                      "Success! GraphRAG resolved global query: 'Cyber-Grid is owned by Corp XYZ, which depends on Central Grid, presenting a systemic cascading risk.'",
                                      'success'
                                    );
                                  }
                                },
                                'ANS',
                                0.025
                              );
                            },
                            'GEN',
                            0.025
                          );
                        }, 1200);
                      },
                      'PROMPT',
                      0.025
                    );
                  },
                  'GRAPH_RES',
                  0.025
                );
              }, 1200);
            },
            'CYPHER',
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
    setExtractedContext('');
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'GraphRAG simulation reset.',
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
          <Share2 className="text-pink-500" size={24} /> GraphRAG
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          METHODOLOGY: GRAPH KNOWLEDGE NETWORKS
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard Vector RAG partitions documents into isolated text chunks, searching strictly via
          cosine similarities. This "local view" excels at factual queries, but fails completely at
          "global" thematic queries (e.g., "what are the main risks across this entire project
          portfolio?"). <strong>GraphRAG</strong> structures raw documents into an Entity-Relation
          Knowledge Graph, executing structured path traversals and community summary aggregations
          to provide rich global context to RAG prompts.
        </p>

        {/* Extracted Context Board */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
            <Database size={14} className="text-pink-500" /> Extracted Context Payload
          </div>

          <div className="min-h-[50px] flex items-center">
            {extractedContext ? (
              <span className="text-emerald-400 leading-normal font-bold">
                "{extractedContext}"
              </span>
            ) : (
              <span className="text-slate-600 italic">
                No queries run yet. Press "Trigger Search" to see extracted context...
              </span>
            )}
          </div>
        </div>

        {/* Configurations Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Configuration
            </h4>

            {/* Query Option */}
            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1.5">
                Search Scale Target
              </label>
              <ClientTabs
                tabs={[
                  { id: 'GLOBAL_THEME', label: 'Global (Holistic)' },
                  { id: 'LOCAL_FACT', label: 'Local (Specific Fact)' },
                ]}
                activeTab={queryOption}
                onTabChange={(tab) => !isRunning && setQueryOption(tab)}
              />
            </div>

            {/* Retrieval Mode */}
            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1.5">
                Retrieval Engine
              </label>
              <ClientTabs
                tabs={[
                  { id: 'GRAPH_RAG', label: 'GraphRAG' },
                  { id: 'VECTOR_RAG', label: 'Standard Vector RAG' },
                ]}
                activeTab={ragMode}
                onTabChange={(tab) => !isRunning && setRagMode(tab)}
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 bg-pink-500 hover:bg-pink-400 text-black font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Play size={14} fill="black" /> Trigger Retrieval Query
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
