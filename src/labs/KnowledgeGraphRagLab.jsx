import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  GitBranch,
  Play,
  RotateCcw,
  Send,
  Database,
  Network,
  Search,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Web Client App', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'alice',
    type: 'service',
    data: { label: 'Alice (User)', subLabel: 'Entity Node', color: '#3b82f6' },
    position: { x: 230, y: 190 },
  },
  {
    id: 'acme',
    type: 'proxy',
    data: { label: 'Acme Corp', subLabel: 'Entity: Employer', color: '#f59e0b', size: 90 },
    position: { x: 410, y: 110 },
  },
  {
    id: 'postgres',
    type: 'db',
    data: { label: 'PostgreSQL DB', subLabel: 'Entity: Database', color: '#ec4899' },
    position: { x: 580, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-c-a',
    source: 'client',
    target: 'alice',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-a-acme',
    source: 'alice',
    target: 'acme',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-acme-pg',
    source: 'acme',
    target: 'postgres',
    type: 'packetEdge',
    data: { color: '#ec4899', packets: [] },
  },
];

export default function KnowledgeGraphRagLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [scenario, setScenario] = useState('MULTI_HOP'); // 'SINGLE_HOP' | 'MULTI_HOP'
  const [isRunning, setIsRunning] = useState(false);
  const [traversedHops, setTraversedHops] = useState([]);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Knowledge Graph RAG Triplet Traversal Lab active. Configure hop traversal and click Traverse.',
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

  const getQueryText = () => {
    if (scenario === 'SINGLE_HOP') return 'Where is Alice currently employed?';
    return "What database does Alice's employer utilize?";
  };

  const startTraversal = () => {
    if (isRunning) return;
    setIsRunning(true);
    setTraversedHops([]);

    addLog(`Client queries GraphRAG: "${getQueryText()}"`, 'read');
    updateNodeData('client', { status: 'Parsing query...' });

    // Step 1: Client -> Alice entity
    pushPacket(
      'e-c-a',
      '#22d3ee',
      false,
      () => {
        updateNodeData('alice', { status: 'Discovered Entity' });
        addLog(`[GraphRAG] Initial entity matching resolved: 'Alice'. Initiating hop 1.`, 'system');

        const hop1 = {
          step: 1,
          text: 'Entity Match: Alice',
          details: "Discovered matching node 'Alice' in RDF storage.",
          relation: 'Root Entity',
        };
        setTraversedHops((prev) => [...prev, hop1]);

        setTimeout(() => {
          // Step 2: Alice -> Acme Corp
          updateNodeData('alice', { status: 'Traversing: employed_at' });
          pushPacket(
            'e-a-acme',
            '#f59e0b',
            false,
            () => {
              updateNodeData('acme', { status: 'Hop 1 resolved' });
              addLog(
                `[GraphRAG] Traversed relation 'employed_at'. Discovered Employer entity: 'Acme Corp'.`,
                'success'
              );

              const hop2 = {
                step: 2,
                text: 'Hop 1: employed_at -> Acme Corp',
                details: 'Traversed directional relation (Alice) -[employed_at]-> (Acme Corp)',
                relation: 'employed_at',
              };
              setTraversedHops((prev) => [...prev, hop2]);

              if (scenario === 'SINGLE_HOP') {
                // Done single hop
                setTimeout(() => {
                  addLog(`Single-hop traversal completed. Target found: 'Acme Corp'`, 'success');
                  updateNodeData('client', { status: 'Answer: Acme Corp' });
                  updateNodeData('alice', { status: 'Idle' });
                  updateNodeData('acme', { status: 'Idle' });
                  setIsRunning(false);
                }, 800);
              } else {
                // Multi hop: Acme Corp -> PostgreSQL
                setTimeout(() => {
                  updateNodeData('acme', { status: 'Traversing: uses_db' });
                  pushPacket(
                    'e-acme-pg',
                    '#ec4899',
                    false,
                    () => {
                      updateNodeData('postgres', { status: 'Hop 2 resolved' });
                      addLog(
                        `[GraphRAG] Traversed relation 'uses_db'. Discovered Database entity: 'PostgreSQL'.`,
                        'success'
                      );

                      const hop3 = {
                        step: 3,
                        text: 'Hop 2: uses_db -> PostgreSQL',
                        details:
                          'Traversed directional relation (Acme Corp) -[uses_db]-> (PostgreSQL)',
                        relation: 'uses_db',
                      };
                      setTraversedHops((prev) => [...prev, hop3]);

                      setTimeout(() => {
                        addLog(
                          `Multi-hop traversal completed. Resolved database entity: 'PostgreSQL'`,
                          'success'
                        );
                        updateNodeData('client', { status: 'Answer: PostgreSQL' });
                        updateNodeData('alice', { status: 'Idle' });
                        updateNodeData('acme', { status: 'Idle' });
                        updateNodeData('postgres', { status: 'Idle' });
                        setIsRunning(false);
                      }, 800);
                    },
                    'uses_db',
                    0.025
                  );
                }, 800);
              }
            },
            'employed_at',
            0.025
          );
        }, 800);
      },
      'PARSE_QUERY',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setTraversedHops([]);
    setLogs([
      {
        id: 'reset',
        text: 'GraphRAG traversal simulator reset.',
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

        {/* Floating hop tracer */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[300px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Network size={12} className={isRunning ? 'animate-pulse' : ''} /> Knowledge Triplet
            Hops
          </div>

          <div className="space-y-2 max-h-[160px] overflow-y-auto custom-scrollbar font-mono text-[9px] leading-normal">
            {traversedHops.length === 0 ? (
              <span className="text-slate-600 italic block py-4 text-center">
                - No traversal hops resolved yet -
              </span>
            ) : (
              traversedHops.map((hop, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950 p-2 rounded border border-slate-900 space-y-1"
                >
                  <div className="flex justify-between items-center text-[var(--sb-accent-ink)] font-bold uppercase">
                    <span>{hop.text}</span>
                  </div>
                  <div className="text-slate-400">{hop.details}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Network className="text-[var(--sb-accent-ink)]" size={24} /> GraphRAG Traversal
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: MULTI-HOP TRIPLET SEARCH
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard Vector RAG excels at retrieving raw text chunks, but struggles when answering
          complex questions that require joining distinct pieces of information together.
          <br />
          <br />
          <strong>Knowledge Graph RAG (GraphRAG)</strong> solves this by representing private
          knowledge as structured entities (nodes) connected by relations (edges) in{' '}
          <strong>(Subject, Predicate, Object)</strong> RDF triplets. When queried, GraphRAG
          traverses these triplet edges sequentially (Multi-Hop Traversal), following the relation
          paths to synthesize answers that vector searches miss.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Traversal Depth
            </h4>
            <ClientTabs
              tabs={[
                { id: 'SINGLE_HOP', label: 'Single-Hop (employed_at)' },
                { id: 'MULTI_HOP', label: 'Multi-Hop (uses_db)' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
            <div className="sb-canvas p-2.5 border border-slate-800 rounded font-mono text-[10px] text-slate-400 leading-relaxed">
              <strong>Question:</strong> {getQueryText()}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={startTraversal}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Execute Graph Traversal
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
