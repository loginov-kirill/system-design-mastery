import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Brain,
  Play,
  RotateCcw,
  Send,
  CheckCircle,
  HelpCircle,
  Network,
  Sliders,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'root',
    type: 'client',
    data: { label: 'Root Query', subLabel: 'Plan server migration', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'thought_1a',
    type: 'proxy',
    data: {
      label: 'Thought 1A: Lift & Shift',
      subLabel: 'Evaluating...',
      color: '#a855f7',
      size: 90,
    },
    position: { x: 210, y: 90 },
  },
  {
    id: 'thought_1b',
    type: 'proxy',
    data: {
      label: 'Thought 1B: Containerize',
      subLabel: 'Evaluating...',
      color: '#a855f7',
      size: 90,
    },
    position: { x: 210, y: 290 },
  },
  {
    id: 'thought_2a',
    type: 'service',
    data: { label: 'Thought 2A: Direct Rehost', subLabel: 'Awaiting...', color: '#64748b' },
    position: { x: 410, y: 50 },
  },
  {
    id: 'thought_2b',
    type: 'service',
    data: { label: 'Thought 2B: Deploy EKS', subLabel: 'Awaiting...', color: '#64748b' },
    position: { x: 410, y: 250 },
  },
  {
    id: 'thought_3',
    type: 'server',
    data: { label: 'Thought 3: DB Replica Sync', subLabel: 'Goal State', color: '#64748b' },
    position: { x: 580, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-r-1a',
    source: 'root',
    target: 'thought_1a',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-r-1b',
    source: 'root',
    target: 'thought_1b',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-1a-2a',
    source: 'thought_1a',
    target: 'thought_2a',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-1b-2b',
    source: 'thought_1b',
    target: 'thought_2b',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-2b-3',
    source: 'thought_2b',
    target: 'thought_3',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
];

export default function TreeOfThoughtsLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [isRunning, setIsRunning] = useState(false);
  const [thoughtTrace, setThoughtTrace] = useState([]);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: "Tree of Thoughts (ToT) search canvas loaded. Click 'Execute DFS Search' to explore multi-path reasoning.",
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

  const executeDfsSearch = () => {
    if (isRunning) return;
    setIsRunning(true);
    setThoughtTrace([]);

    addLog(`ToT Engine: Dispatching Depth-First-Search (DFS) heuristic tree planning...`, 'read');
    updateNodeData('root', { status: 'Generating child branches...' });

    // Step 1: Probe branch A
    setTimeout(() => {
      addLog(`[ToT Router] Fanning out L1 branch options: Thought 1A & Thought 1B.`, 'system');
      updateNodeData('thought_1a', { subLabel: 'Evaluating...', color: '#f59e0b' });
      updateNodeData('thought_1b', { subLabel: 'Evaluating...', color: '#f59e0b' });

      pushPacket(
        'e-r-1a',
        '#f59e0b',
        false,
        () => {
          updateNodeData('thought_1a', { subLabel: 'Viable (62%)', color: '#a855f7' });
          addLog(
            `[Branch Evaluator] Thought 1A (Lift & Shift) scored as 'Viable (62%)'. Probing deep leaf L2...`,
            'info'
          );
          setThoughtTrace((prev) => [
            ...prev,
            { thought: '1A: Lift & Shift', status: 'VIABLE', score: 62 },
          ]);

          // Step 2: Traverse deep to 2A
          setTimeout(() => {
            updateNodeData('thought_2a', { subLabel: 'Evaluating...', color: '#f59e0b' });
            pushPacket(
              'e-1a-2a',
              '#f59e0b',
              false,
              () => {
                updateNodeData('thought_2a', { subLabel: 'DEAD END (20%)', color: '#ef4444' });
                addLog(
                  `[Branch Evaluator] Thought 2A (Direct Rehost) failed constraints. Evaluation: DEAD END (20%) due to un-cached DB replica write delay.`,
                  'error'
                );
                setThoughtTrace((prev) => [
                  ...prev,
                  { thought: '2A: Direct Rehost', status: 'DEAD END', score: 20 },
                ]);

                // Step 3: Backtrack!
                setTimeout(() => {
                  addLog(
                    `[ToT Search] Dead end hit. Initiating backtracking algorithm up to Root Node...`,
                    'warn'
                  );
                  pushPacket('e-1a-2a', '#ef4444', true, () => {
                    pushPacket('e-r-1a', '#ef4444', true, () => {
                      updateNodeData('root', { status: 'Backtracked. Routing to 1B...' });

                      // Step 4: Probe branch B
                      setTimeout(() => {
                        addLog(
                          `[ToT Search] Routing search path down branch 1B (Containerize).`,
                          'system'
                        );
                        pushPacket(
                          'e-r-1b',
                          '#10b981',
                          false,
                          () => {
                            updateNodeData('thought_1b', {
                              subLabel: 'Highly Promising (88%)',
                              color: '#10b981',
                            });
                            addLog(
                              `[Branch Evaluator] Thought 1B scored 'Highly Promising (88%)'. Routing deep...`,
                              'info'
                            );
                            setThoughtTrace((prev) => [
                              ...prev,
                              {
                                thought: '1B: Containerize',
                                status: 'HIGHLY PROMISING',
                                score: 88,
                              },
                            ]);

                            // Step 5: Traverse deep to 2B
                            setTimeout(() => {
                              updateNodeData('thought_2b', {
                                subLabel: 'Evaluating...',
                                color: '#f59e0b',
                              });
                              pushPacket(
                                'e-1b-2b',
                                '#10b981',
                                false,
                                () => {
                                  updateNodeData('thought_2b', {
                                    subLabel: 'Approved (91%)',
                                    color: '#10b981',
                                  });
                                  addLog(
                                    `[Branch Evaluator] Thought 2B (Deploy EKS) approved with 91% rating. Reaching goal leaf...`,
                                    'info'
                                  );
                                  setThoughtTrace((prev) => [
                                    ...prev,
                                    { thought: '2B: Deploy EKS', status: 'APPROVED', score: 91 },
                                  ]);

                                  // Step 6: Goal node resolved
                                  setTimeout(() => {
                                    updateNodeData('thought_3', {
                                      subLabel: 'Evaluating...',
                                      color: '#f59e0b',
                                    });
                                    pushPacket(
                                      'e-2b-3',
                                      '#10b981',
                                      false,
                                      () => {
                                        updateNodeData('thought_3', {
                                          subLabel: 'GOAL SUCCESS (97%)',
                                          color: '#10b981',
                                        });
                                        addLog(
                                          `[ToT Search] Final leaf (DB Replica Sync) reached. Path consensus successful! Optimal planning path selected.`,
                                          'success'
                                        );
                                        setThoughtTrace((prev) => [
                                          ...prev,
                                          {
                                            thought: '3: DB Replica Sync',
                                            status: 'GOAL SUCCESS',
                                            score: 97,
                                          },
                                        ]);
                                        updateNodeData('root', { status: 'DFS Success!' });
                                        setIsRunning(false);
                                      },
                                      'GOAL PROBE',
                                      0.025
                                    );
                                  }, 800);
                                },
                                'EVALUATE',
                                0.025
                              );
                            }, 800);
                          },
                          'PROMPT_B',
                          0.025
                        );
                      }, 800);
                    });
                  });
                });
              },
              'EVALUATE',
              0.025
            );
          }, 800);
        },
        'PROMPT_A',
        0.025
      );
    }, 1000);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setThoughtTrace([]);
    setLogs([
      {
        id: 'reset',
        text: 'Tree of Thoughts search environment reset.',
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

        {/* Floating thought progress trace */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[300px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Network size={12} className={isRunning ? 'animate-pulse' : ''} /> Search Heuristic
            Trace
          </div>

          <div className="space-y-1.5 text-[10px] font-mono leading-normal">
            {thoughtTrace.length === 0 ? (
              <span className="text-slate-600 italic block py-4 text-center">
                - Awaiting search execution -
              </span>
            ) : (
              thoughtTrace.map((t, idx) => (
                <div
                  key={idx}
                  className="flex justify-between items-center bg-slate-950 p-1.5 rounded border border-slate-900"
                >
                  <span className="text-slate-400 truncate max-w-[170px]">{t.thought}</span>
                  <span
                    className={`font-semibold ${
                      t.status === 'GOAL SUCCESS'
                        ? 'text-emerald-400'
                        : t.status === 'APPROVED' || t.status === 'HIGHLY PROMISING'
                          ? 'text-[var(--sb-accent-ink)]'
                          : t.status === 'VIABLE'
                            ? 'text-yellow-400'
                            : 'text-red-500'
                    }`}
                  >
                    {t.score}% ({t.status})
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Brain className="text-[var(--sb-accent-ink)] animate-pulse" size={24} /> Tree of Thoughts
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: HEURISTIC TREE SEARCH (ToT)
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard linear reasoning patterns (like Chain of Thought) struggle when faced with
          complex strategic problems (e.g. software system planning, math puzzles) that require
          foresight, exploration, and global planning.
          <br />
          <br />
          The <strong>Tree of Thoughts (ToT)</strong> pattern extends LLM capability by generating
          multiple discrete reasoning steps as a search tree. It uses self-evaluation heuristics to
          judge the viability of each branch (Promising, Viable, or Dead End).
          <br />
          <br />
          Using standard computer science algorithms (such as <strong>DFS / BFS</strong>), the
          search engine traverses the tree, backtracks upon hitting dead ends, and dynamically
          guides the LLM along the optimal logical path.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Migration Goal
            </h4>
            <div className="text-[10px] font-mono text-slate-400 leading-normal">
              Query: "Plan a highly resilient, budget-friendly 3-tier server cloud migration."
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={executeDfsSearch}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Execute DFS Search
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
