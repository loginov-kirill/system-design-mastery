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
  Users,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'User Query', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'router',
    type: 'proxy',
    data: { label: 'Ensemble Router', subLabel: 'Fans out prompts', color: '#10b981', size: 90 },
    position: { x: 190, y: 190 },
  },
  {
    id: 'cot',
    type: 'service',
    data: { label: 'Chain-of-Thought', subLabel: 'Formulation A', color: '#3b82f6' },
    position: { x: 360, y: 70 },
  },
  {
    id: 'few_shot',
    type: 'service',
    data: { label: 'Few-Shot Template', subLabel: 'Formulation B', color: '#f59e0b' },
    position: { x: 360, y: 190 },
  },
  {
    id: 'direct',
    type: 'service',
    data: { label: 'Direct Prompt', subLabel: 'Formulation C', color: '#6366f1' },
    position: { x: 360, y: 310 },
  },
  {
    id: 'aggregator',
    type: 'proxy',
    data: {
      label: 'Consensus Merger',
      subLabel: 'Synthesizes outputs',
      color: '#10b981',
      size: 95,
    },
    position: { x: 530, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-c-r',
    source: 'client',
    target: 'router',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-r-cot',
    source: 'router',
    target: 'cot',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-r-few',
    source: 'router',
    target: 'few_shot',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-r-dir',
    source: 'router',
    target: 'direct',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-cot-ag',
    source: 'cot',
    target: 'aggregator',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-few-ag',
    source: 'few_shot',
    target: 'aggregator',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-dir-ag',
    source: 'direct',
    target: 'aggregator',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-ag-c',
    source: 'aggregator',
    target: 'client',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
];

export default function PromptEnsemblingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [scenario, setScenario] = useState('MAJORITY_VOTE'); // 'MAJORITY_VOTE' | 'SYNTHESIS_MERGE'
  const [isRunning, setIsRunning] = useState(false);
  const [promptOutputs, setPromptOutputs] = useState([]);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Prompt Ensembling Mechanics Lab initialized. Choose an aggregation method and click Run.',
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

  const handleStartEnsemble = () => {
    if (isRunning) return;
    setIsRunning(true);
    setPromptOutputs([]);

    addLog(`User query: "Identify the optimal scaling index count for 10M rows."`, 'read');
    updateNodeData('client', { status: 'Routing query templates...' });

    // Client -> Router
    pushPacket(
      'e-c-r',
      '#22d3ee',
      false,
      () => {
        updateNodeData('router', { status: 'Fanning-out...' });
        addLog(
          `[Ensemble Router] Dispatched query concurrently to CoT, Few-Shot, and Direct templates.`,
          'system'
        );

        let completedInputs = 0;
        const processAggregator = () => {
          completedInputs++;
          if (completedInputs === 3) {
            updateNodeData('cot', { status: 'Idle' });
            updateNodeData('few_shot', { status: 'Idle' });
            updateNodeData('direct', { status: 'Idle' });
            updateNodeData('aggregator', { status: 'Voting/Merging...' });

            let outputs = [];
            if (scenario === 'MAJORITY_VOTE') {
              outputs = [
                {
                  label: 'Chain-of-Thought formulation',
                  response: 'Answer: 12 partitions (Majority Vote)',
                  type: 'CoT',
                },
                {
                  label: 'Few-Shot template formulation',
                  response: 'Answer: 12 partitions (Majority Vote)',
                  type: 'Few-Shot',
                },
                {
                  label: 'Direct template formulation',
                  response: 'Answer: 8 partitions',
                  type: 'Direct',
                },
              ];
            } else {
              // SYNTHESIS
              outputs = [
                {
                  label: 'Chain-of-Thought formulation',
                  response: 'Calculated: 12 partitions, latency 12ms',
                  type: 'CoT',
                },
                {
                  label: 'Few-Shot template formulation',
                  response: 'Recommended cluster index count: 12 shards',
                  type: 'Few-Shot',
                },
                {
                  label: 'Direct template formulation',
                  response: 'Configure partition size: 12',
                  type: 'Direct',
                },
              ];
            }

            setPromptOutputs(outputs);
            addLog(
              `[Consensus Merger] Received 3 parallel outputs. Executing ${scenario === 'MAJORITY_VOTE' ? 'Majority Agreement filter' : 'LLM Synthesis Merge'}...`,
              'system'
            );

            setTimeout(() => {
              const consensusResult =
                scenario === 'MAJORITY_VOTE'
                  ? '12 Partitions (Consensus reached via 2:1 majority)'
                  : 'Merged: Configure 12 cluster shards with index caching enabled.';

              addLog(`Consensus achieved: "${consensusResult}"`, 'success');
              updateNodeData('aggregator', { status: 'Consensus Resolved' });

              // Aggregator -> Client
              pushPacket(
                'e-ag-c',
                '#10b981',
                false,
                () => {
                  updateNodeData('client', { status: 'Consensus loaded!' });
                  updateNodeData('aggregator', { status: 'Idle' });
                  setIsRunning(false);
                },
                'FINAL_CONSENSUS',
                0.025
              );
            }, 1200);
          }
        };

        // Fan out parallel templates
        updateNodeData('cot', { status: 'Computing CoT...' });
        pushPacket(
          'e-r-cot',
          '#3b82f6',
          false,
          () => {
            pushPacket('e-cot-ag', '#3b82f6', false, processAggregator, 'COT_DRAFT', 0.025);
          },
          'PROMPT_COT',
          0.025
        );

        updateNodeData('few_shot', { status: 'Computing Few-Shot...' });
        pushPacket(
          'e-r-few',
          '#f59e0b',
          false,
          () => {
            pushPacket('e-few-ag', '#f59e0b', false, processAggregator, 'FEW_DRAFT', 0.025);
          },
          'PROMPT_FEW',
          0.025
        );

        updateNodeData('direct', { status: 'Computing Direct...' });
        pushPacket(
          'e-r-dir',
          '#6366f1',
          false,
          () => {
            pushPacket('e-dir-ag', '#6366f1', false, processAggregator, 'DIRECT_DRAFT', 0.025);
          },
          'PROMPT_DIRECT',
          0.025
        );
      },
      'USER_QUERY',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setPromptOutputs([]);
    setLogs([
      {
        id: 'reset',
        text: 'Prompt ensembling mechanics loop reset.',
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

        {/* Floating parallel outputs board */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[300px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Users size={12} className={isRunning ? 'animate-pulse' : ''} /> Ensembled Prompt
            Outputs
          </div>

          <div className="space-y-2 max-h-[160px] overflow-y-auto custom-scrollbar font-mono text-[9px] leading-normal">
            {promptOutputs.length === 0 ? (
              <span className="text-slate-600 italic block py-4 text-center">
                - Awaiting parallel generation -
              </span>
            ) : (
              promptOutputs.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950 p-2 rounded border border-slate-900 space-y-1"
                >
                  <div className="text-[var(--sb-accent-ink)] font-bold uppercase">
                    {item.label}
                  </div>
                  <div className="text-slate-300">"{item.response}"</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Brain className="text-[var(--sb-accent-ink)]" size={24} /> Prompt Ensembling
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: MULTI-PROMPT CONSENSUS
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          How do we achieve extremely high-precision LLM answers for complex mathematical, indexing,
          or software queries where absolute correctness is vital?
          <br />
          <br />
          <strong>Prompt Ensembling Mechanics</strong> bypasses single-prompt variance. It takes a
          single query, packages it into multiple different prompt formulations (Zero-Shot, Few-Shot
          exemplars, Chain-of-Thought reasoning), and executes them in parallel.
          <br />
          <br />
          The outputs are routed to a <strong>Consensus Aggregator</strong>, which resolves the
          discrepancy. Aggregations include:
          <br />
          <br />
          1. <strong>Majority Vote:</strong> Selecting the most common mathematical result.
          <br />
          <br />
          2. <strong>Synthesis Merge:</strong> An LLM reviews all formulations and drafts a merged
          output capturing the strengths of each.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Aggregation Engine
            </h4>
            <ClientTabs
              tabs={[
                { id: 'MAJORITY_VOTE', label: 'Majority Agreement' },
                { id: 'SYNTHESIS_MERGE', label: 'Synthesis Merge' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleStartEnsemble}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Run Prompt Ensemble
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
