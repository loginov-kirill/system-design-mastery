import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Play,
  RotateCcw,
  BrainCircuit,
  Cpu,
  Zap,
  Eye,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (User Task)', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 220 },
  },
  {
    id: 'executor',
    type: 'proxy',
    data: { label: 'Agent Executor', subLabel: 'Drives ReAct Loop', color: '#10b981', size: 100 },
    position: { x: 260, y: 200 },
  },
  {
    id: 'brain',
    type: 'service',
    data: { label: 'Brain LLM Node', subLabel: 'Reasoning Agent', color: '#3b82f6' },
    position: { x: 245, y: 30 },
  },
  {
    id: 'stockApi',
    type: 'cache',
    data: { label: 'Stock Price API Tool', subLabel: 'AAPL: $180.00', color: '#eab308' },
    position: { x: 520, y: 120 },
  },
  {
    id: 'calcService',
    type: 'server',
    data: { label: 'Calculator Tool', subLabel: 'Simple Math Solver', color: '#a855f7' },
    position: { x: 520, y: 280 },
  },
];

const initialEdges = [
  {
    id: 'e-c-e',
    source: 'client',
    target: 'executor',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-e-b',
    source: 'executor',
    target: 'brain',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-e-s',
    source: 'executor',
    target: 'stockApi',
    type: 'packetEdge',
    data: { color: '#eab308', packets: [] },
  },
  {
    id: 'e-e-c',
    source: 'executor',
    target: 'calcService',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
];

export default function AgentReactLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [selectedPrompt, setSelectedPrompt] = useState('COMPLEX_TASK'); // 'COMPLEX_TASK' | 'SIMPLE_TASK'
  const [currentStep, setCurrentStep] = useState(0); // 0: Idle, 1 to N: Loop phases
  const [isRunning, setIsRunning] = useState(false);
  const [simSpeed, setSimSpeed] = useState(1); // 1: Standard, 2: Fast

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Agentic ReAct Workflow simulator online. Choose a task prompt and start execution.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const requestRef = useRef();
  const packetIdCounter = useRef(0);
  const isRunningRef = useRef(false);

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
    (edgeId, color, reverse = false, onComplete = null, label = '', speed = 0.02 * simSpeed) => {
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
    [simSpeed]
  );

  const updateNodeData = (nodeId, newData) => {
    setNodes((nds) =>
      nds.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...newData } } : n))
    );
  };

  const executeComplexWorkflow = () => {
    // Stage 1: Client -> Executor
    setCurrentStep(1);
    addLog(
      "Task Initiated: 'Check AAPL stock, calculate total cost for 50 shares, and report final price.'",
      'read'
    );
    updateNodeData('client', { status: 'Executing agent...' });

    pushPacket(
      'e-c-e',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Working...' });

        // Loop Step 2: Executor -> LLM (Brain Query 1)
        setCurrentStep(2);
        updateNodeData('executor', { status: 'Loop 1: Thinking...' });
        addLog(
          'ReAct Loop 1: Executor forwards prompt and tool schemas to LLM Node for planning.',
          'system'
        );

        pushPacket(
          'e-e-b',
          '#3b82f6',
          false,
          () => {
            updateNodeData('brain', { status: 'Planning (Thought 1)...' });
            addLog(
              "Brain LLM: 'Thought: I need the current price of AAPL to compute transaction totals. Action: Call Stock_Price_API(symbol: AAPL)'",
              'system'
            );

            setTimeout(() => {
              updateNodeData('brain', { status: 'Idle' });
              // Brain -> Executor (reverse)
              pushPacket(
                'e-e-b',
                '#3b82f6',
                true,
                () => {
                  // Loop Step 3: Executor -> Stock tool
                  setCurrentStep(3);
                  updateNodeData('executor', { status: 'Calling Stock API' });
                  addLog(
                    "ReAct Action 1: Executor executing Action: Stock_Price_API with symbol='AAPL'",
                    'replicate'
                  );

                  pushPacket(
                    'e-e-s',
                    '#eab308',
                    false,
                    () => {
                      updateNodeData('stockApi', { status: 'Scanning AAPL...' });
                      addLog('Stock API: Fetched price for AAPL: $180.00/share.', 'success');

                      setTimeout(() => {
                        updateNodeData('stockApi', { status: 'Idle' });
                        // Stock tool -> Executor (reverse)
                        pushPacket(
                          'e-e-s',
                          '#eab308',
                          true,
                          () => {
                            updateNodeData('executor', { status: 'Observation 1' });
                            addLog(
                              'ReAct Observation 1: Received result: stock_price = $180.00.',
                              'write'
                            );

                            // Loop Step 4: Executor -> Brain (Brain Query 2)
                            setTimeout(() => {
                              setCurrentStep(4);
                              updateNodeData('executor', { status: 'Loop 2: Thinking...' });
                              addLog(
                                'ReAct Loop 2: Executor returns Observation 1 to Brain LLM to plan the next operation.',
                                'system'
                              );

                              pushPacket(
                                'e-e-b',
                                '#3b82f6',
                                false,
                                () => {
                                  updateNodeData('brain', { status: 'Planning (Thought 2)...' });
                                  addLog(
                                    "Brain LLM: 'Thought: I have the share price ($180.00). Now I need to multiply it by the requested volume (50 shares). Action: Call Calculator(expression: 180 * 50)'",
                                    'system'
                                  );

                                  setTimeout(() => {
                                    updateNodeData('brain', { status: 'Idle' });
                                    // Brain -> Executor (reverse)
                                    pushPacket(
                                      'e-e-b',
                                      '#3b82f6',
                                      true,
                                      () => {
                                        // Loop Step 5: Executor -> Calculator Tool
                                        setCurrentStep(5);
                                        updateNodeData('executor', {
                                          status: 'Calling Calculator',
                                        });
                                        addLog(
                                          "ReAct Action 2: Executor executing Action: Calculator with expression='180 * 50'",
                                          'replicate'
                                        );

                                        pushPacket(
                                          'e-e-c',
                                          '#a855f7',
                                          false,
                                          () => {
                                            updateNodeData('calcService', {
                                              status: 'Multiplying...',
                                            });
                                            addLog(
                                              "Calculator tool computed expression '180 * 50' = 9000.",
                                              'success'
                                            );

                                            setTimeout(() => {
                                              updateNodeData('calcService', { status: 'Idle' });
                                              // Calculator -> Executor (reverse)
                                              pushPacket(
                                                'e-e-c',
                                                '#a855f7',
                                                true,
                                                () => {
                                                  updateNodeData('executor', {
                                                    status: 'Observation 2',
                                                  });
                                                  addLog(
                                                    'ReAct Observation 2: Received computation result: total_cost = 9000.',
                                                    'write'
                                                  );

                                                  // Loop Step 6: Executor -> Brain (Brain Query 3 - Final Answer)
                                                  setTimeout(() => {
                                                    setCurrentStep(6);
                                                    updateNodeData('executor', {
                                                      status: 'Loop 3: Generating Answer...',
                                                    });
                                                    addLog(
                                                      'ReAct Loop 3: Executor submits complete context history back to Brain LLM to construct final answer.',
                                                      'system'
                                                    );

                                                    pushPacket(
                                                      'e-e-b',
                                                      '#3b82f6',
                                                      false,
                                                      () => {
                                                        updateNodeData('brain', {
                                                          status: 'Formulating Final Answer...',
                                                        });
                                                        addLog(
                                                          "Brain LLM: 'Thought: I have computed the total price ($9,000) for 50 shares of AAPL at $180/share. I can now present this answer to the user. Final Answer: The AAPL stock price is $180.00. 50 shares will cost $9,000.00.'",
                                                          'success'
                                                        );

                                                        setTimeout(() => {
                                                          updateNodeData('brain', {
                                                            status: 'Idle',
                                                          });
                                                          // Brain -> Executor (reverse)
                                                          pushPacket(
                                                            'e-e-b',
                                                            '#3b82f6',
                                                            true,
                                                            () => {
                                                              updateNodeData('executor', {
                                                                status: 'Completed!',
                                                              });

                                                              // Executor -> Client (Final Answer)
                                                              pushPacket(
                                                                'e-c-e',
                                                                '#10b981',
                                                                true,
                                                                () => {
                                                                  updateNodeData('client', {
                                                                    status: 'Completed!',
                                                                  });
                                                                  updateNodeData('executor', {
                                                                    status: 'Idle',
                                                                  });
                                                                  addLog(
                                                                    "Agentic execution completed! Client received final response: 'AAPL price is $180.00. 50 shares cost $9,000.00.'",
                                                                    'success'
                                                                  );
                                                                  setIsRunning(false);
                                                                  setCurrentStep(7);
                                                                },
                                                                'ANS',
                                                                0.02 * simSpeed
                                                              );
                                                            },
                                                            'GEN',
                                                            0.02 * simSpeed
                                                          );
                                                        }, 1500);
                                                      },
                                                      'PROMPT',
                                                      0.02 * simSpeed
                                                    );
                                                  }, 1000);
                                                },
                                                '9000',
                                                0.02 * simSpeed
                                              );
                                            }, 1200);
                                          },
                                          'EXP',
                                          0.02 * simSpeed
                                        );
                                      },
                                      'GEN',
                                      0.02 * simSpeed
                                    );
                                  }, 1500);
                                },
                                'PROMPT',
                                0.02 * simSpeed
                              );
                            }, 1000);
                          },
                          '180.00',
                          0.02 * simSpeed
                        );
                      }, 1200);
                    },
                    'AAPL',
                    0.02 * simSpeed
                  );
                },
                'GEN',
                0.02 * simSpeed
              );
            }, 1500);
          },
          'PROMPT',
          0.02 * simSpeed
        );
      },
      'TASK',
      0.02 * simSpeed
    );
  };

  const executeSimpleWorkflow = () => {
    setCurrentStep(1);
    addLog("Task Initiated: Simple Greeting: 'Hello Agent, who are you?'", 'read');
    updateNodeData('client', { status: 'Executing agent...' });

    pushPacket(
      'e-c-e',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Working...' });
        setCurrentStep(2);
        updateNodeData('executor', { status: 'Forwarding query...' });
        addLog(
          'Simple workflow: No external tools are required. Querying Brain LLM directly.',
          'system'
        );

        pushPacket(
          'e-e-b',
          '#3b82f6',
          false,
          () => {
            updateNodeData('brain', { status: 'Answering query...' });
            addLog(
              "Brain LLM: 'Thought: This is a greeting. I do not need stock or calculation tools. Action: Return final greeting.'",
              'success'
            );

            setTimeout(() => {
              updateNodeData('brain', { status: 'Idle' });
              pushPacket(
                'e-e-b',
                '#3b82f6',
                true,
                () => {
                  updateNodeData('executor', { status: 'Completed!' });

                  pushPacket(
                    'e-c-e',
                    '#10b981',
                    true,
                    () => {
                      updateNodeData('client', { status: 'Completed!' });
                      updateNodeData('executor', { status: 'Idle' });
                      addLog(
                        "Agentic execution completed! Client received final response: 'Hello! I am your AI assistant. How can I help you today?'",
                        'success'
                      );
                      setIsRunning(false);
                      setCurrentStep(7);
                    },
                    'ANS',
                    0.025 * simSpeed
                  );
                },
                'GEN',
                0.025 * simSpeed
              );
            }, 1200);
          },
          'PROMPT',
          0.025 * simSpeed
        );
      },
      'TASK',
      0.025 * simSpeed
    );
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);

    if (selectedPrompt === 'COMPLEX_TASK') {
      executeComplexWorkflow();
    } else {
      executeSimpleWorkflow();
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setCurrentStep(0);
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'ReAct Agent simulator reset.',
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
          <BrainCircuit className="text-purple-400" size={24} /> Agentic ReAct
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: REASONING & ACTING (REACT) LOOP
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard LLM pipelines are strict and linear. <strong>Agentic Workflows</strong> enable
          LLMs to behave autonomously. Using the <strong>ReAct (Reason + Act)</strong> design
          pattern, an LLM evaluates complex tasks, documents its "Thought" process, elects to invoke
          specific external "Tools" (like APIs or Calculators), receives the "Observation" feedback,
          and loops until the target outcome is successfully solved.
        </p>

        {/* Dynamic ReAct Loop Indicator */}
        <div className="p-4 rounded-xl border border-slate-800 bg-[var(--sb-surface-subtle)] mb-6 font-mono text-[10px] space-y-1.5 select-none">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 border-b border-slate-900 pb-1 flex items-center gap-1.5">
            <Cpu size={14} className="text-purple-400" /> Active Workflow Step
          </div>

          <div className="space-y-1">
            <div
              className={`flex items-center gap-2 ${currentStep === 1 ? 'text-[var(--sb-accent-ink)] font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} className={currentStep === 1 ? 'animate-ping' : ''} />
              <span>Step 1: Receive User Task Request</span>
            </div>
            <div
              className={`flex items-center gap-2 ${currentStep === 2 ? 'text-blue-400 font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} className={currentStep === 2 ? 'animate-ping' : ''} />
              <span>Step 2: Brain Reasoning & Action Planning</span>
            </div>
            <div
              className={`flex items-center gap-2 ${currentStep === 3 ? 'text-yellow-400 font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} className={currentStep === 3 ? 'animate-ping' : ''} />
              <span>Step 3: Execute Tool: Stock Price API</span>
            </div>
            <div
              className={`flex items-center gap-2 ${currentStep === 4 ? 'text-blue-400 font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} className={currentStep === 4 ? 'animate-ping' : ''} />
              <span>Step 4: Brain Reasoning (Analyze Observation 1)</span>
            </div>
            <div
              className={`flex items-center gap-2 ${currentStep === 5 ? 'text-purple-400 font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} className={currentStep === 5 ? 'animate-ping' : ''} />
              <span>Step 5: Execute Tool: Calculator Solver</span>
            </div>
            <div
              className={`flex items-center gap-2 ${currentStep === 6 ? 'text-blue-400 font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} className={currentStep === 6 ? 'animate-ping' : ''} />
              <span>Step 6: Brain Formulate Final Answer</span>
            </div>
            <div
              className={`flex items-center gap-2 ${currentStep === 7 ? 'text-emerald-400 font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} />
              <span>Completed: Deliver ground-truth results</span>
            </div>
          </div>
        </div>

        {/* Configuration Panel */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Select Prompt Task
            </h4>

            {/* Prompt Selector */}
            <ClientTabs
              tabs={[
                { id: 'COMPLEX_TASK', label: 'Multi-Step ReAct' },
                { id: 'SIMPLE_TASK', label: 'Direct Response' },
              ]}
              activeTab={selectedPrompt}
              onTabChange={(tab) => !isRunning && setSelectedPrompt(tab)}
            />

            {/* Custom Task Text */}
            <div className="p-3 sb-canvas border border-slate-800 rounded font-mono text-[10px] text-slate-300 leading-normal">
              {selectedPrompt === 'COMPLEX_TASK'
                ? 'Task: "Check current stock price of AAPL, calculate how much 50 shares would cost me, and return the formatted sum."'
                : 'Task: "Hello, what tasks are you trained to solve?"'}
            </div>

            {/* Speed Slider */}
            <div>
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono mb-1">
                <span>Simulation Playback Speed</span>
                <span className="text-purple-400 font-bold">
                  {simSpeed === 1 ? '1.0x (Standard)' : '2.0x (Fast)'}
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="2"
                step="1"
                value={simSpeed}
                onChange={(e) => setSimSpeed(parseInt(e.target.value))}
                disabled={isRunning}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Execution buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 bg-purple-500 hover:bg-purple-400 text-black font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Play size={14} fill="black" /> Autoplay Loop
            </button>
            <button
              onClick={handleReset}
              className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-all"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Real-time Agentic Loop Console Logs */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-56" />
        </div>
      </div>
    </div>
  );
}
