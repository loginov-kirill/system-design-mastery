import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  ShieldCheck,
  Cpu,
  Play,
  RotateCcw,
  BarChart3,
  HelpCircle,
  ChevronRight,
  Check,
  X,
  AlertTriangle,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (Code Task)', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 180 },
  },
  {
    id: 'supervisor',
    type: 'proxy',
    data: {
      label: 'Supervisor Agent',
      subLabel: 'Reflexion Orchestrator',
      color: '#10b981',
      size: 95,
    },
    position: { x: 220, y: 180 },
  },
  {
    id: 'coderLlm',
    type: 'server',
    data: {
      label: 'Coder LLM',
      subLabel: 'Writes Python Code',
      color: '#3b82f6',
      maxLoad: 10,
      load: 0,
    },
    position: { x: 500, y: 40 },
  },
  {
    id: 'compiler',
    type: 'service',
    data: { label: 'Python Compiler', subLabel: 'Runs Unit Tests', color: '#6366f1' },
    position: { x: 480, y: 320 },
  },
];

const initialEdges = [
  {
    id: 'e-c-s',
    source: 'client',
    target: 'supervisor',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-s-cl',
    source: 'supervisor',
    target: 'coderLlm',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-s-v',
    source: 'supervisor',
    target: 'compiler',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

export default function SelfCorrectionLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Scenarios: 'SELF_CORRECT_ON' | 'SINGLE_ATTEMPT'
  const [scenarioMode, setScenarioMode] = useState('SELF_CORRECT_ON');
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Agentic Self-Correction & Reflexion Lab online. Choose scenario and start execution loop.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [activeLoopStep, setActiveLoopStep] = useState(0); // 0: Idle, 1 to 5: loop phases
  const [runMetrics, setRunMetrics] = useState({
    codeResult: '',
    compileStatus: 'Pending...',
    loopsUsed: '0',
  });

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

  const runSingleAttemptMode = () => {
    addLog(
      'Single Attempt Mode: Coder LLM will write Python code and return it immediately without compiling.',
      'system'
    );
    setActiveLoopStep(1);
    updateNodeData('client', { status: 'Generating code...' });

    // Client -> Supervisor
    pushPacket(
      'e-c-s',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Awaiting answer...' });
        updateNodeData('supervisor', { status: 'Routing task...' });
        addLog('Supervisor: Routing coding instruction to Coder LLM.', 'system');

        // Supervisor -> Coder
        pushPacket(
          'e-s-cl',
          '#3b82f6',
          false,
          () => {
            updateNodeData('coderLlm', { status: 'Writing code...', load: 6 });
            addLog(
              "Coder LLM: Drafting Python script. Made a tiny typo (missing a colon ':').",
              'system'
            );

            setTimeout(() => {
              updateNodeData('coderLlm', { status: 'Completed' });
              addLog(
                "Coder LLM: Returned draft code: 'def quicksort(arr) [missing : ]'.",
                'success'
              );

              // Coder -> Supervisor
              pushPacket(
                'e-s-cl',
                '#3b82f6',
                true,
                () => {
                  updateNodeData('supervisor', { status: 'Bypassing tests...' });
                  addLog(
                    'Supervisor: Test validation disabled. Forwarding raw code directly to Client.',
                    'error'
                  );

                  setRunMetrics({
                    codeResult: 'def quicksort(arr)\n  if len(arr) <= 1: return arr',
                    compileStatus: 'UNTESTED: Broken Syntax',
                    loopsUsed: '1 Attempt',
                  });

                  // Supervisor -> Client (reverse)
                  pushPacket(
                    'e-c-s',
                    '#ef4444',
                    true,
                    () => {
                      updateNodeData('client', { status: 'CRASHED: SyntaxError' });
                      updateNodeData('supervisor', { status: 'Idle' });
                      updateNodeData('coderLlm', { status: 'Idle' });
                      setIsRunning(false);
                      setActiveLoopStep(5);
                      addLog(
                        "Error: Downstream client received broken Python code. Compilation failed with SyntaxError: expected ':'.",
                        'error'
                      );
                    },
                    'BROKEN_CODE',
                    0.025
                  );
                },
                'CODE_RES',
                0.025
              );
            }, 1200);
          },
          'PROMPT',
          0.025
        );
      },
      'REQ',
      0.025
    );
  };

  const runSelfCorrectionMode = () => {
    const simSpeed = 1;
    addLog('Self-Correction Mode: Initiating loops with unit test feedback compilers.', 'system');
    setActiveLoopStep(1);
    updateNodeData('client', { status: 'Generating code...' });

    // Client -> Supervisor
    pushPacket(
      'e-c-s',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Awaiting verified code...' });
        updateNodeData('supervisor', { status: 'Routing task...' });

        // Loop 1: Coder LLM writes broken code
        addLog('Loop 1: Routing coding instruction to Coder LLM.', 'system');
        pushPacket(
          'e-s-cl',
          '#3b82f6',
          false,
          () => {
            updateNodeData('coderLlm', { status: 'Writing draft...' });

            setTimeout(() => {
              updateNodeData('coderLlm', { status: 'Draft written' });
              addLog(
                'Loop 1: Coder LLM returned buggy script containing missing colon typo.',
                'success'
              );

              // Coder -> Supervisor
              pushPacket(
                'e-s-cl',
                '#3b82f6',
                true,
                () => {
                  updateNodeData('supervisor', { status: 'Routing to Compiler...' });
                  addLog(
                    'Supervisor: Forwarding draft script to Python compiler for unit testing.',
                    'system'
                  );

                  // Supervisor -> Compiler
                  setActiveLoopStep(2);
                  pushPacket(
                    'e-s-v',
                    '#6366f1',
                    false,
                    () => {
                      updateNodeData('compiler', { status: 'Running tests...' });
                      addLog(
                        "Python Compiler: Found Python SyntaxError: expected ':' on line 1.",
                        'error'
                      );

                      setTimeout(() => {
                        updateNodeData('compiler', { status: 'FAILED (SyntaxError)' });
                        setRunMetrics({
                          codeResult: 'def quicksort(arr)\n  if len(arr) <= 1: return arr',
                          compileStatus: "FAILED: SyntaxError: expected ':'",
                          loopsUsed: 'Loop 1 Failed',
                        });

                        // Compiler -> Supervisor
                        pushPacket(
                          'e-s-v',
                          '#6366f1',
                          true,
                          () => {
                            updateNodeData('supervisor', { status: 'Preparing Reflexion...' });
                            addLog(
                              'ALERT: Unit tests failed. Preparing Reflexion prompt containing error logs and tracebacks.',
                              'error'
                            );

                            // Loop 2: Supervisor -> Coder with error traceback!
                            setTimeout(() => {
                              setActiveLoopStep(3);
                              updateNodeData('supervisor', {
                                status: 'Reflexion feedback routing...',
                              });
                              addLog(
                                'Loop 2: Forwarding compiler SyntaxError feedback back to Coder LLM.',
                                'replicate'
                              );

                              // Supervisor -> Coder with error logs
                              pushPacket(
                                'e-s-cl',
                                '#3b82f6',
                                false,
                                () => {
                                  updateNodeData('coderLlm', {
                                    status: 'Evaluating exceptions...',
                                    load: 7,
                                  });
                                  addLog(
                                    "Coder LLM (Reflexion): 'Thought: Ah, I missed the colon on line 1 in def quicksort(arr). Let let me correct it.'",
                                    'success'
                                  );

                                  setTimeout(() => {
                                    updateNodeData('coderLlm', { status: 'Correction completed' });
                                    addLog(
                                      "Loop 2: Coder LLM returned corrected script: 'def quicksort(arr): [fixed]'.",
                                      'success'
                                    );

                                    // Coder -> Supervisor
                                    pushPacket(
                                      'e-s-cl',
                                      '#3b82f6',
                                      true,
                                      () => {
                                        updateNodeData('supervisor', {
                                          status: 'Re-routing to Compiler...',
                                        });
                                        addLog(
                                          'Supervisor: Forwarding corrected script to Python compiler for validation.',
                                          'system'
                                        );

                                        // Supervisor -> Compiler (Loop 2 tests)
                                        setActiveLoopStep(4);
                                        pushPacket(
                                          'e-s-v',
                                          '#6366f1',
                                          false,
                                          () => {
                                            updateNodeData('compiler', {
                                              status: 'Compiling & testing...',
                                            });
                                            addLog(
                                              'Python Compiler: Syntax check passed. Executing quicksort tests... [Quicksort on empty, random, sorted arrays passed].',
                                              'success'
                                            );

                                            setTimeout(() => {
                                              updateNodeData('compiler', {
                                                status: 'SUCCESS (100% Passed)',
                                              });
                                              setRunMetrics({
                                                codeResult:
                                                  'def quicksort(arr):\n  if len(arr) <= 1: return arr',
                                                compileStatus: 'SUCCESS: 100% Tests Passed',
                                                loopsUsed: '2 Loops (Auto-Repaired)',
                                              });

                                              // Compiler -> Supervisor
                                              pushPacket(
                                                'e-s-v',
                                                '#6366f1',
                                                true,
                                                () => {
                                                  updateNodeData('supervisor', {
                                                    status: 'Completed!',
                                                  });
                                                  addLog(
                                                    'Supervisor: Test validation succeeded. Delivering perfect code to client.',
                                                    'success'
                                                  );

                                                  // Supervisor -> Client
                                                  pushPacket(
                                                    'e-c-s',
                                                    '#10b981',
                                                    true,
                                                    () => {
                                                      updateNodeData('client', {
                                                        status: 'Success!',
                                                      });
                                                      updateNodeData('supervisor', {
                                                        status: 'Idle',
                                                      });
                                                      updateNodeData('coderLlm', {
                                                        status: 'Idle',
                                                      });
                                                      updateNodeData('compiler', {
                                                        status: 'Idle',
                                                      });
                                                      setIsRunning(false);
                                                      setActiveLoopStep(5);
                                                      addLog(
                                                        'Success! Client received fully verified, compiled python code.',
                                                        'success'
                                                      );
                                                    },
                                                    'VERIFIED_CODE',
                                                    0.02 * simSpeed
                                                  );
                                                },
                                                'TEST_SUCCESS',
                                                0.02 * simSpeed
                                              );
                                            }, 1200);
                                          },
                                          'RETEST',
                                          0.02 * simSpeed
                                        );
                                      },
                                      'FIXED_CODE',
                                      0.02 * simSpeed
                                    );
                                  }, 1500);
                                },
                                'ERROR_FEEDBACK',
                                0.02 * simSpeed
                              );
                            }, 1000);
                          },
                          'TEST_FAIL',
                          0.02 * simSpeed
                        );
                      }, 1200);
                    },
                    'TESTS_RUN',
                    0.02 * simSpeed
                  );
                },
                'DRAFT_CODE',
                0.02 * simSpeed
              );
            }, 1200);
          },
          'PROMPT',
          0.02 * simSpeed
        );
      },
      'REQ',
      0.02 * simSpeed
    );
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);
    setRunMetrics({ codeResult: '', compileStatus: 'Evaluating...', loopsUsed: '0' });

    if (scenarioMode === 'SINGLE_ATTEMPT') {
      runSingleAttemptMode();
    } else {
      runSelfCorrectionMode();
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setActiveLoopStep(0);
    setIsRunning(false);
    setRunMetrics({ codeResult: '', compileStatus: 'Pending...', loopsUsed: '0' });
    setLogs([
      {
        id: 'reset',
        text: 'Reflexion loop simulation reset.',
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
          <Cpu className="text-purple-400" size={24} /> Self-Correction
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          METHODOLOGY: REFLEXION & AUTO-REPAIR
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Complex programming tasks or structured extractions often fail on the first LLM attempt
          due to subtle syntax slips. <strong>Agentic Self-Correction & Reflexion</strong>{' '}
          constructs an iterative verification loop. If an execution validator (like a Python
          Compiler or Jest test suite) fails, it captures the error logs and feeds them back to the
          LLM, triggering <strong>Reflexion</strong> and automated self-repair.
        </p>

        {/* Live Code Solver Dashboard */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
            <BarChart3 size={14} className="text-purple-400" /> Compiled Python Output
          </div>

          <div className="space-y-1.5 text-slate-300">
            <div>
              <span className="text-slate-500 block mb-1">Generated Python Script:</span>
              <pre className="sb-canvas border border-slate-800/80 p-2.5 rounded text-[10px] text-slate-300 leading-normal max-h-[80px] overflow-y-auto custom-scrollbar [&>*]:shrink-0">
                {runMetrics.codeResult || 'No script compiled yet...'}
              </pre>
            </div>

            <div className="border-t border-slate-900/60 pt-2 flex justify-between text-[11px]">
              <span>Compiler Verdict:</span>
              <span
                className={
                  runMetrics.compileStatus.includes('SUCCESS')
                    ? 'text-emerald-400 font-bold'
                    : runMetrics.compileStatus.includes('FAILED') ||
                        runMetrics.compileStatus.includes('BROKEN')
                      ? 'text-rose-500 font-bold'
                      : 'text-slate-500'
                }
              >
                {runMetrics.compileStatus}
              </span>
            </div>

            <div className="flex justify-between text-[11px]">
              <span>loops consumed:</span>
              <span className="text-yellow-400 font-bold">{runMetrics.loopsUsed}</span>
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
                Alignment Strategy
              </label>
              <ClientTabs
                tabs={[
                  { id: 'SELF_CORRECT_ON', label: 'Self-Correction (Reflexion)' },
                  { id: 'SINGLE_ATTEMPT', label: 'Single Attempt (Raw)' },
                ]}
                activeTab={scenarioMode}
                onTabChange={(tab) => !isRunning && setScenarioMode(tab)}
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 bg-purple-500 hover:bg-purple-400 text-black font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Play size={14} fill="black" /> Deploy Coding Agent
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
