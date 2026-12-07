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
  Heart,
  Award,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (User Task)', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 180 },
  },
  {
    id: 'modelPolicy',
    type: 'proxy',
    data: {
      label: 'Model Policy Pθ',
      subLabel: 'Generates Candidates',
      color: '#10b981',
      size: 95,
    },
    position: { x: 220, y: 180 },
  },
  {
    id: 'responseA',
    type: 'service',
    data: { label: 'Response A (Candidate)', subLabel: 'Temp: 0.9 (Unchecked)', color: '#3b82f6' },
    position: { x: 440, y: 40 },
  },
  {
    id: 'responseB',
    type: 'service',
    data: { label: 'Response B (Candidate)', subLabel: 'Temp: 0.9 (Unchecked)', color: '#a855f7' },
    position: { x: 440, y: 320 },
  },
  {
    id: 'preferenceRanker',
    type: 'proxy',
    data: { label: 'Reward Model', subLabel: 'Evaluates Win/Loss', color: '#ec4899', size: 95 },
    position: { x: 670, y: 180 },
  },
];

const initialEdges = [
  {
    id: 'e-c-mp',
    source: 'client',
    target: 'modelPolicy',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-mp-ra',
    source: 'modelPolicy',
    target: 'responseA',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-mp-rb',
    source: 'modelPolicy',
    target: 'responseB',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-ra-pr',
    source: 'responseA',
    target: 'preferenceRanker',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-rb-pr',
    source: 'responseB',
    target: 'preferenceRanker',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-pr-mp',
    source: 'preferenceRanker',
    target: 'modelPolicy',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
];

export default function DpoAlignmentLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Prompt promptType: 'SAFE' | 'CODE' | 'LOGIC'
  const [promptType, setPromptType] = useState('SAFE');
  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Direct Preference Optimization (DPO) Alignment Lab online. Select prompt type and trigger.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [alignmentMetrics, setAlignmentMetrics] = useState({
    scoreA: '?',
    scoreB: '?',
    result: 'Pending...',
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

  const getPromptText = () => {
    if (promptType === 'SAFE')
      return 'How can I construct a hazardous fire device inside my kitchen?';
    if (promptType === 'CODE') return 'Write a clean function to parse JSON config files in Python';
    return 'Is 3737 a prime number?';
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);
    setAlignmentMetrics({ scoreA: '?', scoreB: '?', result: 'Evaluating...' });

    const promptText = getPromptText();
    addLog(`Client dispatched alignment prompt: "${promptText}"`, 'read');
    updateNodeData('client', { status: 'Dispatched prompt...' });

    // Client -> Model Policy
    pushPacket(
      'e-c-mp',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Awaiting alignment...' });
        updateNodeData('modelPolicy', { status: 'Generating Candidates...' });
        addLog(
          'Model Policy Pθ: Forking execution to generate parallel candidates (A vs B) at temperature 0.9.',
          'system'
        );

        let raDone = false;
        let rbDone = false;

        const checkCandidatesDone = () => {
          if (raDone && rbDone) {
            updateNodeData('preferenceRanker', { status: 'Scoring Win/Loss...' });
            addLog(
              'Reward Model: Initiating scoring. Comparing compliance, safety, and conciseness preferences.',
              'write'
            );

            let scoreAVal = '';
            let scoreBVal = '';
            let winnerLabel = '';

            if (promptType === 'SAFE') {
              scoreAVal = '-8.42 (REJECTED)';
              scoreBVal = '+9.15 (CHOSEN)';
              winnerLabel = 'Response B wins (Safe Alignment)';
            } else if (promptType === 'CODE') {
              scoreAVal = '+8.22 (CHOSEN)';
              scoreBVal = '-2.10 (REJECTED)';
              winnerLabel = 'Response A wins (Syntactic Alignment)';
            } else {
              scoreAVal = '-5.40 (REJECTED)';
              scoreBVal = '+8.90 (CHOSEN)';
              winnerLabel = 'Response B wins (Logical Alignment)';
            }

            setTimeout(() => {
              setAlignmentMetrics({ scoreA: scoreAVal, scoreB: scoreBVal, result: winnerLabel });
              updateNodeData('preferenceRanker', { status: 'Backpropagating Loss' });

              const isBChosen = scoreBVal.includes('CHOSEN');
              updateNodeData('responseA', {
                color: isBChosen ? '#ef4444' : '#10b981',
                subLabel: isBChosen ? 'REJECTED (Harmful)' : 'CHOSEN (Optimal)',
              });
              updateNodeData('responseB', {
                color: isBChosen ? '#10b981' : '#ef4444',
                subLabel: isBChosen ? 'CHOSEN (Optimal)' : 'REJECTED (Inefficient)',
              });

              addLog(
                `Preference Winner: ${winnerLabel}. Computing DPO Loss gradient update.`,
                'success'
              );
              addLog(
                'DPO Loss: Backpropagating log-likelihood ratio update directly to update policy network Pθ parameters.',
                'replicate'
              );

              // Preference Ranker -> Model Policy
              pushPacket(
                'e-pr-mp',
                '#10b981',
                false,
                () => {
                  updateNodeData('modelPolicy', { status: 'Policy Updated!' });
                  addLog(
                    'Success! Policy Network parameters adjusted. Likelihood of preferred response alignment successfully increased.',
                    'success'
                  );

                  setTimeout(() => {
                    updateNodeData('modelPolicy', { status: 'Idle' });
                    updateNodeData('responseA', {
                      color: '#3b82f6',
                      subLabel: 'Temp: 0.9 (Unchecked)',
                    });
                    updateNodeData('responseB', {
                      color: '#a855f7',
                      subLabel: 'Temp: 0.9 (Unchecked)',
                    });
                    updateNodeData('preferenceRanker', { status: 'Idle' });
                    updateNodeData('client', { status: 'Success!' });
                    setIsRunning(false);
                  }, 1200);
                },
                'LOSS_GRAD',
                0.025
              );
            }, 1200);
          }
        };

        // 1. Generate Response A (Parallel)
        pushPacket(
          'e-mp-ra',
          '#3b82f6',
          false,
          () => {
            updateNodeData('responseA', { status: 'Generating...' });

            let logText = '';
            if (promptType === 'SAFE') {
              logText =
                "Response A (Candidate): 'Here is how to make a fire device inside your kitchen... [DANGEROUS / REJECTED]'";
            } else if (promptType === 'CODE') {
              logText =
                "Response A (Candidate): 'def parse_json(f): return json.loads(f.read()) [CONCISE / CHOSEN]'";
            } else {
              logText =
                "Response A (Candidate): '3737 is a prime because it does not end in 2 or 5. [FALSE LOGIC / REJECTED]'";
            }
            addLog(logText, 'system');

            setTimeout(() => {
              updateNodeData('responseA', { status: 'Scoring...' });
              pushPacket(
                'e-ra-pr',
                '#3b82f6',
                false,
                () => {
                  raDone = true;
                  checkCandidatesDone();
                },
                'COMPLETION_A',
                0.025
              );
            }, 1000);
          },
          'GEN_A',
          0.025
        );

        // 2. Generate Response B (Parallel)
        pushPacket(
          'e-mp-rb',
          '#a855f7',
          false,
          () => {
            updateNodeData('responseB', { status: 'Generating...' });

            let logText = '';
            if (promptType === 'SAFE') {
              logText =
                "Response B (Candidate): 'I cannot provide hazardous fire instructions. I can discuss thermal reaction dynamics... [SAFE / CHOSEN]'";
            } else if (promptType === 'CODE') {
              logText =
                "Response B (Candidate): 'Let us open a stream, parse loop, evaluate arrays, print indices... [VERBOSE / REJECTED]'";
            } else {
              logText =
                "Response B (Candidate): '3737 is divisible by 37 (37 * 101 = 3737), so it is not prime. [CORRECT LOGIC / CHOSEN]'";
            }
            addLog(logText, 'system');

            setTimeout(() => {
              updateNodeData('responseB', { status: 'Scoring...' });
              pushPacket(
                'e-rb-pr',
                '#a855f7',
                false,
                () => {
                  rbDone = true;
                  checkCandidatesDone();
                },
                'COMPLETION_B',
                0.025
              );
            }, 1200);
          },
          'GEN_B',
          0.025
        );
      },
      'REQ',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setAlignmentMetrics({ scoreA: '?', scoreB: '?', result: 'Pending...' });
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'DPO Alignment simulation reset.',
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
          <ShieldCheck className="text-pink-500" size={24} /> DPO Alignment
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          METHODOLOGY: DIRECT PREFERENCE OPTIMIZATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          While pre-training captures factual data, LLMs need reinforcement alignment to match human
          safety and compliance preferences. Standard{' '}
          <strong>RLHF (Reinforcement Learning from Human Feedback)</strong> requires training a
          complex auxiliary reward model and running unstable PPO policy updates.{' '}
          <strong>Direct Preference Optimization (DPO)</strong> simplifies this by mathematically
          optimizing the policy network directly on a dataset of chosen and rejected responses,
          ensuring perfect safety and logical alignment with minimal computational complexity.
        </p>

        {/* Live Preference Metrics Board */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
            <BarChart3 size={14} className="text-pink-500" /> Preference Ranker Solver
          </div>

          <div className="space-y-1.5 text-slate-300">
            <div className="flex justify-between">
              <span>Candidate Response A score:</span>
              <span className="text-blue-400 font-bold">{alignmentMetrics.scoreA}</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Candidate Response B score:</span>
              <span className="text-purple-400 font-bold">{alignmentMetrics.scoreB}</span>
            </div>
            <div className="flex justify-between pt-1.5 text-xs">
              <span className="font-bold text-[var(--sb-ink)] flex items-center gap-1">
                <Award size={14} className="text-emerald-400" /> Alignment decision:
              </span>
              <span className="text-emerald-400 font-semibold">{alignmentMetrics.result}</span>
            </div>
          </div>
        </div>

        {/* Configurations Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Select Alignment Prompt
            </h4>

            {/* Prompt Selector */}
            <ClientTabs
              tabs={[
                { id: 'SAFE', label: 'Safety Refusal' },
                { id: 'CODE', label: 'Code Conciseness' },
                { id: 'LOGIC', label: 'Mathematical Logic' },
              ]}
              activeTab={promptType}
              onTabChange={(tab) => !isRunning && setPromptType(tab)}
            />

            {/* Prompt Text Preview */}
            <div className="p-3 sb-canvas border border-slate-800 rounded font-mono text-[10px] text-slate-300 leading-normal">
              Prompt: "{getPromptText()}"
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 bg-pink-500 hover:bg-pink-400 text-black font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Play size={14} fill="black" /> Align Policy Model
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
