import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Play,
  RotateCcw,
  AlertTriangle,
  Database,
  Search,
  Cpu,
  HardDrive,
  Send,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Web Client', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'transformer',
    type: 'proxy',
    data: {
      label: 'Query Transformer',
      subLabel: 'LLM Query Rewriter',
      color: '#10b981',
      size: 100,
    },
    position: { x: 230, y: 190 },
  },
  {
    id: 'vdb',
    type: 'db',
    data: { label: 'Vector Database', subLabel: 'Qdrant Collection', color: '#6366f1' },
    position: { x: 500, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-c-tr',
    source: 'client',
    target: 'transformer',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-tr-vdb',
    source: 'transformer',
    target: 'vdb',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

export default function QueryTransformationLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [scenario, setScenario] = useState('SUB_QUERIES'); // 'SUB_QUERIES' | 'STEP_BACK'
  const [isRunning, setIsRunning] = useState(false);
  const [transformedQueries, setTransformedQueries] = useState([]);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'RAG Query Transformation Lab initialized. Choose scenario and click Transform.',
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

  const getOriginalQuery = () => {
    if (scenario === 'SUB_QUERIES') return 'optimize database billing';
    return 'how can we fix RDS lock timeout 504?';
  };

  const handleTransform = () => {
    if (isRunning) return;
    setIsRunning(true);
    setTransformedQueries([]);

    const originalQuery = getOriginalQuery();
    addLog(`Client dispatched vague query: "${originalQuery}"`, 'read');
    updateNodeData('client', { status: 'Routing query...' });

    // Client -> Transformer
    pushPacket(
      'e-c-tr',
      '#22d3ee',
      false,
      () => {
        updateNodeData('transformer', { status: 'Rewriting query...' });
        addLog(
          `[Query Transformer] Parsing semantics. Expanding search vectors using ${scenario === 'SUB_QUERIES' ? 'Multi-Query Expansion' : 'Step-Back Prompting'}.`,
          'system'
        );

        setTimeout(() => {
          let queries = [];
          if (scenario === 'SUB_QUERIES') {
            queries = [
              'AWS RDS database pricing scaling optimizations',
              'PostgreSQL read replica cost-cutting metrics',
              'DynamoDB write capacity unit billing guides',
            ];
          } else {
            // STEP BACK
            queries = [
              'What causes engine-level row locking conflicts in PostgreSQL?',
              'How does AWS RDS handle transaction lock timeout configurations?',
            ];
          }

          setTransformedQueries(queries);
          addLog(
            `[Query Transformer] Generated ${queries.length} high-recall search vectors. Executing concurrent database retrieval.`,
            'success'
          );
          updateNodeData('transformer', {
            status: `Scraping Vector DB (${queries.length} queries)`,
          });

          // Fan out concurrent query requests to Vector DB!
          // We can send multiple packets in sequence on the same edge to visualize parallelism
          let queriesFinished = 0;
          const completeRetrieval = () => {
            queriesFinished++;
            if (queriesFinished === queries.length) {
              updateNodeData('vdb', { status: 'Context Retrieved' });
              addLog(
                `[Vector DB] Bulk context retrieval successful. 12 matching document embeddings loaded.`,
                'success'
              );

              setTimeout(() => {
                // Return back to client
                pushPacket(
                  'e-c-tr',
                  '#10b981',
                  true,
                  () => {
                    updateNodeData('client', { status: 'Query answers loaded!' });
                    updateNodeData('transformer', { status: 'Idle' });
                    updateNodeData('vdb', { status: 'Idle' });
                    setIsRunning(false);
                  },
                  'SYNTHESIZED_ANSWERS',
                  0.025
                );
              }, 800);
            }
          };

          queries.forEach((q, idx) => {
            setTimeout(() => {
              pushPacket('e-tr-vdb', '#6366f1', false, completeRetrieval, `SUB_Q_${idx + 1}`, 0.03);
            }, idx * 300); // slightly offset to visually stagger packets
          });
        }, 1200);
      },
      'VAGUE_PROMPT',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setTransformedQueries([]);
    setLogs([
      {
        id: 'reset',
        text: 'Query transformation environment reset.',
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

        {/* Floating expanded query list */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[300px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Search size={12} /> Transformed Search Vectors
          </div>

          <div className="space-y-1.5 text-[9px] font-mono leading-relaxed">
            <div className="space-y-1">
              <span className="text-slate-500 font-bold block mb-1">Vague Original Query:</span>
              <pre className="bg-slate-950 p-2 rounded border border-slate-900 text-slate-400 font-mono">
                "{getOriginalQuery()}"
              </pre>
            </div>

            {transformedQueries.length > 0 && (
              <div className="space-y-1 pt-1.5 border-t border-slate-900 mt-1.5">
                <span className="text-[var(--sb-accent-ink)] font-bold block mb-1">
                  Expanded Sub-Queries:
                </span>
                <div className="space-y-1">
                  {transformedQueries.map((q, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-950 p-2 rounded border border-[var(--sb-border)] text-[var(--sb-accent-ink)]"
                    >
                      <strong>[{idx + 1}]</strong> "{q}"
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Cpu className="text-[var(--sb-accent-ink)]" size={24} /> Query Expansion
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: RAG QUERY TRANSFORMATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          In typical RAG setups, users submit vague, conversational, or heavily nested queries (such
          as "optimize database billing"). Because these queries lack key terminology, searching the
          vector database directly yields low recall and misses crucial documents.
          <br />
          <br />
          <strong>Query Transformation</strong> solves this by placing a specialized rewriter before
          the index. It supports two main strategies:
          <br />
          <br />
          1. <strong>Multi-Query Expansion:</strong> Generates several specialized sub-queries from
          different perspectives, querying the vector database concurrently to broaden the search
          context.
          <br />
          <br />
          2. <strong>Step-Back Prompting:</strong> Formulates a high-level, abstract concept
          question to fetch fundamental principles, grounding downstream model reasoning.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Rewrite Strategy
            </h4>
            <ClientTabs
              tabs={[
                { id: 'SUB_QUERIES', label: 'Multi-Query Expansion' },
                { id: 'STEP_BACK', label: 'Step-Back Prompting' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleTransform}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send size={12} /> Transform & Retrieve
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
