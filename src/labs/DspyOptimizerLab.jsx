import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Cpu,
  RotateCcw,
  BarChart3,
  HelpCircle,
  ShieldAlert,
  Check,
  X,
  Play,
  Sliders,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (Dataset)', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 180 },
  },
  {
    id: 'dspyCompiler',
    type: 'proxy',
    data: { label: 'DSPy Compiler', subLabel: 'BootstrapFewShot', color: '#10b981', size: 95 },
    position: { x: 220, y: 180 },
  },
  {
    id: 'promptGen',
    type: 'service',
    data: { label: 'Few-Shot Generator', subLabel: 'Bootstraps Examples', color: '#facc15' },
    position: { x: 440, y: 40 },
  },
  {
    id: 'evalMetric',
    type: 'service',
    data: { label: 'Metric Evaluator', subLabel: 'Validates Output', color: '#6366f1' },
    position: { x: 440, y: 320 },
  },
  {
    id: 'optimizedPrompt',
    type: 'db',
    data: { label: 'Optimized Prompt DB', subLabel: 'Compiled Instructions', color: '#3b82f6' },
    position: { x: 670, y: 180 },
  },
];

const initialEdges = [
  {
    id: 'e-c-dc',
    source: 'client',
    target: 'dspyCompiler',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-dc-pg',
    source: 'dspyCompiler',
    target: 'promptGen',
    type: 'packetEdge',
    data: { color: '#facc15', packets: [] },
  },
  {
    id: 'e-dc-em',
    source: 'dspyCompiler',
    target: 'evalMetric',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-dc-op',
    source: 'dspyCompiler',
    target: 'optimizedPrompt',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
];

export default function DspyOptimizerLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Scenarios: 'DSPY_OPTIMIZED' | 'ZERO_SHOT'
  const [promptMode, setPromptMode] = useState('DSPY_OPTIMIZED');
  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'DSPy Declarative Prompt Optimization Lab ready. Choose mode and run compilation.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [metrics, setMetrics] = useState({
    successRate: '?',
    bootstrappedCount: '0',
    complexity: '?',
  });
  const [compiledPrompt, setCompiledPrompt] = useState('');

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

  const runZeroShotMode = () => {
    addLog(
      'Zero-Shot Mode: Querying raw base model without optimization or bootstrapped examples.',
      'system'
    );
    updateNodeData('client', { status: 'Running test...' });

    // Client -> Compiler
    pushPacket(
      'e-c-dc',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Waiting...' });
        updateNodeData('dspyCompiler', { status: 'Direct bypass' });
        addLog(
          'DSPy Compiler: Optimization bypassed. Routing raw prompt directly to Evaluator.',
          'system'
        );

        // Compiler -> Evaluator
        pushPacket(
          'e-dc-em',
          '#6366f1',
          false,
          () => {
            updateNodeData('evalMetric', { status: 'Evaluating query...' });
            addLog(
              'Metric Evaluator: Assessing output on strict formatting and logical constraints.',
              'system'
            );

            setTimeout(() => {
              updateNodeData('evalMetric', { status: '35% Success' });
              addLog(
                'Metric Evaluator: Checked 100 test queries. Success rate: 35%. Formatting broke on 65 test samples.',
                'error'
              );

              setMetrics({
                successRate: '35.0%',
                bootstrappedCount: '0 (Zero-Shot)',
                complexity: 'Manual/Brittle',
              });
              setCompiledPrompt(
                'Instruction: Extract flight codes from emails.\nOutput Format: JSON.'
              );

              // Evaluator -> Compiler
              pushPacket(
                'e-dc-em',
                '#6366f1',
                true,
                () => {
                  updateNodeData('dspyCompiler', { status: 'Idle' });
                  updateNodeData('evalMetric', { status: 'Idle' });
                  updateNodeData('client', { status: 'Finished' });
                  setIsRunning(false);
                  addLog(
                    'Zero-Shot run complete. Poor consistency and structural formatting errors detected.',
                    'error'
                  );
                },
                'EVAL_DONE',
                0.025
              );
            }, 1500);
          },
          'TEST_DATA',
          0.025
        );
      },
      'REQ',
      0.025
    );
  };

  const runDspyOptimizedMode = () => {
    addLog(
      'DSPy Mode: Initiating BootstrapFewShot compiler loop over 100 training examples.',
      'system'
    );
    updateNodeData('client', { status: 'Compiling prompt...' });

    // Client -> Compiler
    pushPacket(
      'e-c-dc',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Waiting...' });
        updateNodeData('dspyCompiler', { status: 'Bootstrapping...' });
        addLog(
          'DSPy Compiler: Synthesizing candidate few-shot prompts using training inputs.',
          'system'
        );

        // Compiler -> Few-Shot Gen
        pushPacket(
          'e-dc-pg',
          '#facc15',
          false,
          () => {
            updateNodeData('promptGen', { status: 'Extracting candidate examples...' });
            addLog(
              'Few-Shot Generator: Bootstrapped 3 optimal mathematical/formatting examples.',
              'success'
            );

            setTimeout(() => {
              updateNodeData('promptGen', { status: 'Completed' });
              // Few-Shot Gen -> Compiler
              pushPacket(
                'e-dc-pg',
                '#facc15',
                true,
                () => {
                  updateNodeData('dspyCompiler', { status: 'Evaluating Candidate...' });
                  addLog(
                    'DSPy Compiler: Routing bootstrapped candidate prompt to Evaluator for parameter tuning.',
                    'system'
                  );

                  // Compiler -> Evaluator
                  pushPacket(
                    'e-dc-em',
                    '#6366f1',
                    false,
                    () => {
                      updateNodeData('evalMetric', { status: 'Evaluating candidate...' });
                      addLog(
                        'Metric Evaluator: Checked candidate few-shot prompt on 100 validation datasets.',
                        'system'
                      );

                      setTimeout(() => {
                        updateNodeData('evalMetric', { status: '94% Success' });
                        addLog(
                          'Metric Evaluator: Selected candidate prompt met metric criteria. Success rate: 94%. Formatting consistent.',
                          'success'
                        );

                        setMetrics({
                          successRate: '94.0%',
                          bootstrappedCount: '3 Examples',
                          complexity: 'Declarative / Self-Improving',
                        });
                        setCompiledPrompt(
                          'Instruction: Extract flight codes from emails.\nFew-Shot Example #1: "Input: Delta 120... Output: DAL120"\nFew-Shot Example #2: "Input: United 40... Output: UAL40"\nFew-Shot Example #3: "Input: JetBlue 90... Output: JBU90"'
                        );

                        // Evaluator -> Compiler
                        pushPacket(
                          'e-dc-em',
                          '#6366f1',
                          true,
                          () => {
                            updateNodeData('dspyCompiler', { status: 'Saving optimal prompt' });
                            addLog(
                              'DSPy Compiler: Committing optimal compiled prompt to database.',
                              'success'
                            );

                            // Compiler -> Optimized DB
                            pushPacket(
                              'e-dc-op',
                              '#3b82f6',
                              false,
                              () => {
                                updateNodeData('optimizedPrompt', {
                                  status: 'Saved Optimal Prompt',
                                });
                                addLog(
                                  'Database: Successfully updated optimal compiled prompt weights.',
                                  'success'
                                );

                                setTimeout(() => {
                                  updateNodeData('optimizedPrompt', { status: 'Idle' });
                                  updateNodeData('dspyCompiler', { status: 'Idle' });
                                  updateNodeData('evalMetric', { status: 'Idle' });
                                  updateNodeData('client', { status: 'Success!' });
                                  setIsRunning(false);
                                  addLog(
                                    'Success! DSPy compiler run complete. Prompt program optimized and aligned.',
                                    'success'
                                  );
                                }, 1000);
                              },
                              'SAVE',
                              0.025
                            );
                          },
                          'EVAL_DONE',
                          0.025
                        );
                      }, 1200);
                    },
                    'CANDIDATE',
                    0.025
                  );
                },
                '3_EXAMPLES',
                0.025
              );
            }, 1000);
          },
          'BOOTSTRAP',
          0.025
        );
      },
      'REQ',
      0.025
    );
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);
    setMetrics({ successRate: '?', bootstrappedCount: '0', complexity: 'Evaluating...' });
    setCompiledPrompt('');

    if (promptMode === 'ZERO_SHOT') {
      runZeroShotMode();
    } else {
      runDspyOptimizedMode();
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setMetrics({ successRate: '?', bootstrappedCount: '0', complexity: '?' });
    setCompiledPrompt('');
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'DSPy simulation reset.',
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
          <Sliders className="text-yellow-400" size={24} /> DSPy Optimizer
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          METHODOLOGY: DECLARATIVE PROMPT COMPILATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Full prompt engineering is normally manual, brittle, and breaks when you switch models or
          datasets. <strong>DSPy (Declarative Self-improving Language Programs)</strong> solves this
          by treating prompts like software programs. A <strong>Teleprompter Compiler</strong>{' '}
          automatically bootstraps optimal few-shot examples and aligns instructions based on a
          training dataset and metric, boosting task success from <strong>35%</strong> to{' '}
          <strong>94%</strong> completely automatically.
        </p>

        {/* Live Search Solver Dashboard */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
            <BarChart3 size={14} className="text-yellow-400" /> Compiled Prompt Program
          </div>

          <div className="space-y-1.5 text-slate-300">
            <div>
              <span className="text-slate-500 block mb-1">Optimized Output Prompt:</span>
              <pre className="sb-canvas border border-slate-800/80 p-2.5 rounded text-[10px] text-slate-300 leading-normal max-h-[100px] overflow-y-auto custom-scrollbar [&>*]:shrink-0">
                {compiledPrompt || 'No compiled prompt generated yet...'}
              </pre>
            </div>

            <div className="border-t border-slate-900/60 pt-2 flex justify-between text-[11px]">
              <span>Compiler Methodology:</span>
              <span className="text-purple-400 font-bold">{metrics.complexity}</span>
            </div>

            <div className="flex justify-between text-[11px]">
              <span>Bootstrapped Examples:</span>
              <span className="text-yellow-400 font-bold">{metrics.bootstrappedCount}</span>
            </div>

            <div className="flex justify-between border-t border-slate-900/60 pt-1.5 text-xs">
              <span className="font-bold text-[var(--sb-ink)] flex items-center gap-1">
                Metric Success Rate:
              </span>
              <span
                className={
                  metrics.successRate.includes('94')
                    ? 'text-emerald-400 font-semibold'
                    : metrics.successRate.includes('35')
                      ? 'text-rose-500 font-semibold'
                      : 'text-slate-500'
                }
              >
                {metrics.successRate}
              </span>
            </div>
          </div>
        </div>

        {/* Configurations Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Configuration
            </h4>

            {/* Indexing Mode */}
            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1.5">
                Compiler Strategy
              </label>
              <ClientTabs
                tabs={[
                  { id: 'DSPY_OPTIMIZED', label: 'BootstrapFewShot (DSPy)' },
                  { id: 'ZERO_SHOT', label: 'Zero-Shot Prompt (Base)' },
                ]}
                activeTab={promptMode}
                onTabChange={(tab) => !isRunning && setPromptMode(tab)}
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Play size={14} fill="black" /> Trigger Compile Loop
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
