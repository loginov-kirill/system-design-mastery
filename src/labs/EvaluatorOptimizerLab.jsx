import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  RefreshCw,
  Play,
  RotateCcw,
  AlertTriangle,
  Cpu,
  Brain,
  CheckCircle,
  HelpCircle,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'User Terminal', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'generator',
    type: 'service',
    data: { label: 'Optimizer Agent', subLabel: 'Generates & Refines Code', color: '#3b82f6' },
    position: { x: 260, y: 100 },
  },
  {
    id: 'evaluator',
    type: 'proxy',
    data: {
      label: 'Evaluator Agent',
      subLabel: 'Grades & Reviews (LLM-Judge)',
      color: '#ec4899',
      size: 100,
    },
    position: { x: 260, y: 280 },
  },
];

const initialEdges = [
  {
    id: 'e-c-g',
    source: 'client',
    target: 'generator',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-g-e',
    source: 'generator',
    target: 'evaluator',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
];

export default function EvaluatorOptimizerLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [scenario, setScenario] = useState('CODE_REFINEMENT'); // 'CODE_REFINEMENT' | 'COPYWRITING'
  const [isRunning, setIsRunning] = useState(false);
  const [iterations, setIterations] = useState([]);
  const [currentLoop, setCurrentLoop] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Evaluator-Optimizer Loop initialized. Choose scenario to simulate.',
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

  const getTaskPrompt = () => {
    if (scenario === 'CODE_REFINEMENT') return 'Write a binary search script in Python.';
    return 'Write a high-converting newsletter landing page copy.';
  };

  const startLoopSim = () => {
    if (isRunning) return;
    setIsRunning(true);
    setIterations([]);
    setCurrentLoop(1);

    addLog(`User submitted task: "${getTaskPrompt()}"`, 'read');
    updateNodeData('client', { status: 'Awaiting generation...' });

    // Step 1: Client -> Generator
    pushPacket(
      'e-c-g',
      '#22d3ee',
      false,
      () => {
        runIteration(1);
      },
      'PROMPT',
      0.025
    );
  };

  const runIteration = (iter) => {
    updateNodeData('generator', { status: `Drafting v${iter}...` });
    addLog(`[Optimizer] Generating draft version v${iter}...`, 'info');

    setTimeout(() => {
      updateNodeData('generator', { status: 'Draft complete' });
      addLog(`[Optimizer] Draft v${iter} ready. Passing to Evaluator for review.`, 'success');

      // Step 2: Generator -> Evaluator
      pushPacket(
        'e-g-e',
        '#a855f7',
        false,
        () => {
          updateNodeData('evaluator', { status: `Evaluating v${iter}...` });
          addLog(`[Evaluator] Reviewing draft v${iter} against grading criteria...`, 'system');

          setTimeout(() => {
            let score = 0;
            let feedback = '';
            let isApproved = false;

            if (scenario === 'CODE_REFINEMENT') {
              if (iter === 1) {
                score = 65;
                feedback = 'Missing list empty checking & boundary edge-case handlers.';
              } else if (iter === 2) {
                score = 85;
                feedback = 'Good, but missing type-hint assertions and docstrings.';
              } else {
                score = 98;
                feedback = 'All grading benchmarks passed. Code is robust!';
                isApproved = true;
              }
            } else {
              // COPYWRITING
              if (iter === 1) {
                score = 70;
                feedback = 'The headline is dry. Needs punchy hooks and a stronger CTA.';
              } else if (iter === 2) {
                score = 95;
                feedback = 'Outstanding layout, excellent hooks, CTA is clear. Approved!';
                isApproved = true;
              }
            }

            const currentIterData = {
              version: `v${iter}`,
              score,
              feedback,
              isApproved,
            };

            setIterations((prev) => [...prev, currentIterData]);

            if (isApproved) {
              addLog(
                `[Evaluator] v${iter} APPROVED with score ${score}%! Loop terminated.`,
                'success'
              );
              updateNodeData('evaluator', { status: 'APPROVED' });

              // Step 3: Evaluator -> Generator -> Client (Success)
              pushPacket(
                'e-c-g',
                '#10b981',
                true,
                () => {
                  updateNodeData('client', { status: 'Approved response ready!' });
                  updateNodeData('generator', { status: 'Idle' });
                  updateNodeData('evaluator', { status: 'Idle' });
                  setIsRunning(false);
                },
                'APPROVED',
                0.025
              );
            } else {
              addLog(
                `[Evaluator] v${iter} REJECTED with score ${score}%. Feedback: "${feedback}". Looping back for optimization...`,
                'error'
              );
              updateNodeData('evaluator', { status: `REJECTED (Score: ${score}%)` });

              // Step 4: Evaluator -> Generator (Refinement)
              pushPacket(
                'e-g-e',
                '#ef4444',
                true,
                () => {
                  setCurrentLoop(iter + 1);
                  runIteration(iter + 1);
                },
                'FEEDBACK',
                0.025
              );
            }
          }, 1200);
        },
        'DRAFT',
        0.025
      );
    }, 1200);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setIterations([]);
    setCurrentLoop(0);
    setLogs([
      {
        id: 'reset',
        text: 'Evaluator-Optimizer loop reset.',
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

        {/* Floating iterations tracker */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[300px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <RefreshCw size={12} className={isRunning ? 'animate-spin' : ''} /> Loop Iteration Trace
          </div>

          <div className="space-y-2 max-h-[160px] overflow-y-auto custom-scrollbar font-mono text-[10px]">
            {iterations.length === 0 ? (
              <span className="text-slate-600 italic block py-4 text-center">
                - No loop iterations executed -
              </span>
            ) : (
              iterations.map((iter, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950 p-2 rounded border border-slate-800 space-y-1"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 font-bold">Iteration {iter.version}</span>
                    <span
                      className={`px-1.5 rounded text-[9px] font-bold ${iter.isApproved ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}
                    >
                      Score: {iter.score}%
                    </span>
                  </div>
                  <div className="text-slate-300 leading-normal">
                    <strong className="text-slate-500">Feedback:</strong> {iter.feedback}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Brain className="text-[var(--sb-accent-ink)]" size={24} /> Evaluator-Optimizer
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          PATTERN: ITERATIVE AGENT REFINEMENT
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Large language models often struggle to produce flawless outputs in a single pass. The{' '}
          <strong>Evaluator-Optimizer Agent Loop</strong> introduces iterative self-correction.
          <br />
          <br />
          One specialized agent (the <strong>Optimizer</strong>) acts as the generator, drafting
          codebase scripts or textual content. A second agent (the{' '}
          <strong>Evaluator / LLM-as-a-Judge</strong>) assesses the draft against precise
          benchmarks, formulating concrete corrective feedback. The loop repeats until all
          conditions are satisfied or the maximum loop count is hit, drastically boosting final
          quality.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Refinement Objective
            </h4>
            <ClientTabs
              tabs={[
                { id: 'CODE_REFINEMENT', label: 'Python Binary Search' },
                { id: 'COPYWRITING', label: 'Newsletter Copy' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
            <div className="sb-canvas p-2.5 border border-slate-800 rounded font-mono text-[10px] text-slate-400 leading-relaxed">
              <strong>Objective:</strong> {getTaskPrompt()}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={startLoopSim}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Begin Refinement Loop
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
