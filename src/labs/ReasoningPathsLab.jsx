import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Brain, Award, Cpu, Play, RotateCcw, BarChart3, HelpCircle } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (User Task)', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 180 },
  },
  {
    id: 'reasoningEngine',
    type: 'proxy',
    data: { label: 'CoT Router', subLabel: 'Branches Paths', color: '#10b981', size: 90 },
    position: { x: 220, y: 180 },
  },
  {
    id: 'pathA',
    type: 'service',
    data: { label: 'Reasoning Path A', subLabel: 'Temp: 0.7 (Active)', color: '#3b82f6' },
    position: { x: 440, y: 30 },
  },
  {
    id: 'pathB',
    type: 'service',
    data: { label: 'Reasoning Path B', subLabel: 'Temp: 0.7 (Active)', color: '#a855f7' },
    position: { x: 440, y: 180 },
  },
  {
    id: 'pathC',
    type: 'service',
    data: { label: 'Reasoning Path C', subLabel: 'Temp: 0.7 (Active)', color: '#6366f1' },
    position: { x: 440, y: 330 },
  },
  {
    id: 'aggregator',
    type: 'proxy',
    data: { label: 'SC Aggregator', subLabel: 'Majority Vote', color: '#10b981', size: 90 },
    position: { x: 670, y: 180 },
  },
];

const initialEdges = [
  {
    id: 'e-c-re',
    source: 'client',
    target: 'reasoningEngine',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-re-pa',
    source: 'reasoningEngine',
    target: 'pathA',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-re-pb',
    source: 'reasoningEngine',
    target: 'pathB',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-re-pc',
    source: 'reasoningEngine',
    target: 'pathC',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-pa-agg',
    source: 'pathA',
    target: 'aggregator',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-pb-agg',
    source: 'pathB',
    target: 'aggregator',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-pc-agg',
    source: 'pathC',
    target: 'aggregator',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-agg-re',
    source: 'aggregator',
    target: 'reasoningEngine',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
];

export default function ReasoningPathsLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Tab Scenario: 'COT_SELF_CONSISTENCY' | 'DIRECT_COT'
  const [decodingMode, setDecodingMode] = useState('COT_SELF_CONSISTENCY');
  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Reasoning Paths & Self-Consistency Lab ready. Choose decoding mode and execute.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [voteMetrics, setVoteMetrics] = useState({
    pathA: '?',
    pathB: '?',
    pathC: '?',
    consensus: '?',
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

  const runDirectCotMode = () => {
    addLog(
      'Direct CoT Mode: Initiated single reasoning path. Temperature: 0.0 for deterministic execution.',
      'system'
    );
    updateNodeData('client', { status: 'Prompting...' });

    // Client -> CoT Router
    pushPacket(
      'e-c-re',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Working...' });
        updateNodeData('reasoningEngine', { status: 'Routing to Path A' });
        addLog('CoT Router: Routing query to single reasoning channel Path A.', 'system');

        // Router -> Path A
        pushPacket(
          'e-re-pa',
          '#3b82f6',
          false,
          () => {
            updateNodeData('pathA', { status: 'Thinking out loud...' });
            addLog(
              "Path A: 'Thought: Total balls = 8. Blue count = 5. P(both blue) = (5/8)*(4/7) = 20/56. P(at least 1 red) = 1 - 20/56 = 36/56 = 9/14. Output: 9/14'",
              'success'
            );

            setTimeout(() => {
              updateNodeData('pathA', { status: 'Completed' });
              // Path A -> Aggregator (Direct bypass routing)
              pushPacket(
                'e-pa-agg',
                '#3b82f6',
                false,
                () => {
                  updateNodeData('aggregator', { status: 'Bypassing vote' });
                  setVoteMetrics({ pathA: '9/14', pathB: 'N/A', pathC: 'N/A', consensus: '9/14' });
                  addLog('Aggregator: Single-path bypass active. No vote required.', 'write');

                  setTimeout(() => {
                    updateNodeData('aggregator', { status: 'Responding' });
                    // Aggregator -> Router (reverse)
                    pushPacket(
                      'e-agg-re',
                      '#10b981',
                      false,
                      () => {
                        updateNodeData('reasoningEngine', { status: 'Delivering answer' });

                        // Router -> Client
                        pushPacket(
                          'e-c-re',
                          '#10b981',
                          true,
                          () => {
                            updateNodeData('client', { status: 'Success!' });
                            updateNodeData('reasoningEngine', { status: 'Idle' });
                            updateNodeData('pathA', { status: 'Idle' });
                            updateNodeData('aggregator', { status: 'Idle' });
                            setIsRunning(false);
                            addLog(
                              "Success! Client received single-path reasoning answer: '9/14'.",
                              'success'
                            );
                          },
                          '9/14',
                          0.025
                        );
                      },
                      'ANS',
                      0.025
                    );
                  }, 1000);
                },
                '9/14',
                0.025
              );
            }, 1500);
          },
          'PROMPT',
          0.025
        );
      },
      'REQ',
      0.025
    );
  };

  const runSelfConsistencyMode = () => {
    addLog(
      'Self-Consistency Mode: Spawning 3 parallel reasoning pathways. Temperature: 0.7 for diverse exploratory paths.',
      'system'
    );
    updateNodeData('client', { status: 'Exploring...' });

    // Client -> CoT Router
    pushPacket(
      'e-c-re',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Working...' });
        updateNodeData('reasoningEngine', { status: 'Spawning 3 Paths' });
        addLog(
          'CoT Router: Dispatching prompt parallelly across 3 diverse reasoning channels.',
          'system'
        );

        let pathADone = false;
        let pathBDone = false;
        let pathCDone = false;

        const checkReasoningDone = () => {
          if (pathADone && pathBDone && pathCDone) {
            updateNodeData('aggregator', { status: 'VOTING...' });
            addLog(
              'Self-Consistency Aggregator: Received all 3 reasoning outputs: [A: 9/14, B: 9/14, C: 3/8]. Executing Majority Vote.',
              'write'
            );

            setTimeout(() => {
              const votes = {
                pathA: '9/14',
                pathB: '9/14',
                pathC: '3/8',
                consensus: '9/14 (66.7% consensus)',
              };
              setVoteMetrics(votes);
              updateNodeData('aggregator', { status: 'Consensus solved!' });
              addLog(
                "Consensus Solver: Answer '9/14' matches majority criteria (2 of 3 votes). Outlier math '3/8' (Path C) successfully filtered.",
                'success'
              );

              setTimeout(() => {
                // Aggregator -> Router
                pushPacket(
                  'e-agg-re',
                  '#10b981',
                  false,
                  () => {
                    updateNodeData('reasoningEngine', { status: 'Delivering answer' });

                    // Router -> Client
                    pushPacket(
                      'e-c-re',
                      '#10b981',
                      true,
                      () => {
                        updateNodeData('client', { status: 'Success!' });
                        updateNodeData('reasoningEngine', { status: 'Idle' });
                        updateNodeData('pathA', { status: 'Idle' });
                        updateNodeData('pathB', { status: 'Idle' });
                        updateNodeData('pathC', { status: 'Idle' });
                        updateNodeData('aggregator', { status: 'Idle' });
                        setIsRunning(false);
                        addLog(
                          "Success! Client received consensus-grounded reasoning answer: '9/14'.",
                          'success'
                        );
                      },
                      '9/14',
                      0.025
                    );
                  },
                  '9/14',
                  0.025
                );
              }, 1000);
            }, 1200);
          }
        };

        // Path A (Parallel)
        updateNodeData('pathA', { status: 'Reasoning...' });
        pushPacket(
          'e-re-pa',
          '#3b82f6',
          false,
          () => {
            addLog(
              "Path A: 'Total balls = 8. P(two blue) = (5/8)*(4/7) = 5/14. P(at least one red) = 1 - 5/14 = 9/14.'",
              'success'
            );
            setTimeout(() => {
              updateNodeData('pathA', { status: 'Completed' });
              pushPacket(
                'e-pa-agg',
                '#3b82f6',
                false,
                () => {
                  pathADone = true;
                  checkReasoningDone();
                },
                '9/14',
                0.025
              );
            }, 1200);
          },
          'PROMPT',
          0.025
        );

        // Path B (Parallel)
        updateNodeData('pathB', { status: 'Reasoning...' });
        pushPacket(
          'e-re-pb',
          '#a855f7',
          false,
          () => {
            addLog(
              "Path B: 'Blue = 5, Total = 8. P(no red) = 20/56 = 5/14. P(at least 1 red) = 1 - 5/14 = 9/14.'",
              'success'
            );
            setTimeout(() => {
              updateNodeData('pathB', { status: 'Completed' });
              pushPacket(
                'e-pb-agg',
                '#a855f7',
                false,
                () => {
                  pathBDone = true;
                  checkReasoningDone();
                },
                '9/14',
                0.025
              );
            }, 1400);
          },
          'PROMPT',
          0.025
        );

        // Path C (Parallel - makes a logic mistake!)
        updateNodeData('pathC', { status: 'Reasoning...' });
        pushPacket(
          'e-re-pc',
          '#6366f1',
          false,
          () => {
            addLog(
              "Path C (Outlier): 'Red count = 3. Blue count = 5. Assume P(at least 1 red) = 3/8.' [LOGICAL OUTLIER ERROR]",
              'error'
            );
            setTimeout(() => {
              updateNodeData('pathC', { status: 'Completed' });
              pushPacket(
                'e-pc-agg',
                '#6366f1',
                false,
                () => {
                  pathCDone = true;
                  checkReasoningDone();
                },
                '3/8',
                0.025
              );
            }, 1500);
          },
          'PROMPT',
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
    setVoteMetrics({ pathA: '?', pathB: '?', pathC: '?', consensus: '?' });

    if (decodingMode === 'DIRECT_COT') {
      runDirectCotMode();
    } else {
      runSelfConsistencyMode();
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setVoteMetrics({ pathA: '?', pathB: '?', pathC: '?', consensus: '?' });
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'Reasoning paths simulation reset.',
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
          <Brain className="text-[var(--sb-accent-ink)]" size={24} /> Reasoning Paths
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-accent-ink)]/70 uppercase font-semibold mb-4">
          METHODOLOGY: COT & SELF-CONSISTENCY (COT-SC)
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard direct-decoding LLMs often suffer on multi-step math or reasoning problems.{' '}
          <strong>Chain of Thought (CoT)</strong> encourages the model to generate intermediate
          logical reasoning steps before writing the final answer. To prevent single-path logic
          errors, <strong>Self-Consistency (CoT-SC)</strong> explores multiple reasoning pathways in
          parallel, and merges outputs using a <strong>Majority Vote consensus</strong>, filtering
          out any hallucinated logical outliers automatically.
        </p>

        {/* Live Vote Dashboard */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
            <BarChart3 size={14} className="text-[var(--sb-accent-ink)]" /> Voting & Consensus
            solver
          </div>

          <div className="space-y-1.5 text-slate-300">
            <div className="flex justify-between">
              <span>Reasoning Path A Output:</span>
              <span className="text-blue-400 font-bold">{voteMetrics.pathA}</span>
            </div>
            <div className="flex justify-between">
              <span>Reasoning Path B Output:</span>
              <span className="text-purple-400 font-bold">{voteMetrics.pathB}</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Reasoning Path C Output:</span>
              <span className="text-pink-400 font-bold">{voteMetrics.pathC}</span>
            </div>
            <div className="flex justify-between pt-1.5 text-xs">
              <span className="font-bold text-[var(--sb-ink)] flex items-center gap-1">
                <Award size={14} className="text-emerald-400" /> Resolved Answer:
              </span>
              <span className="text-emerald-400 font-semibold">{voteMetrics.consensus}</span>
            </div>
          </div>
        </div>

        {/* Configurations Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Configuration
            </h4>

            {/* Reasoning Mode */}
            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1.5">
                Reasoning Methodology
              </label>
              <ClientTabs
                tabs={[
                  { id: 'COT_SELF_CONSISTENCY', label: 'Self-Consistency' },
                  { id: 'DIRECT_COT', label: 'Single-Path CoT' },
                ]}
                activeTab={decodingMode}
                onTabChange={(tab) => !isRunning && setDecodingMode(tab)}
              />
            </div>

            {/* Math Query Text */}
            <div>
              <div className="text-[10px] text-slate-500 font-mono mb-1.5 flex items-center gap-1">
                <HelpCircle size={12} /> Math Logic Prompt
              </div>
              <div className="p-3 sb-canvas border border-slate-800 rounded font-mono text-[10px] text-slate-300 leading-normal">
                Query: "A box contains 3 red balls and 5 blue balls. If we pick 2 balls at random,
                what is the probability of getting at least 1 red ball?"
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Play size={14} fill="black" /> Trigger Reasoning Paths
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
