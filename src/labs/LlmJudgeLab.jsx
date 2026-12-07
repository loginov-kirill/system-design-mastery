import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Award, RotateCcw, BarChart3, HelpCircle, ShieldAlert, Check, X, Play } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Inference logs', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 180 },
  },
  {
    id: 'evaluator',
    type: 'proxy',
    data: { label: 'Evaluator Engine', subLabel: 'Assembles context', color: '#10b981', size: 95 },
    position: { x: 220, y: 180 },
  },
  {
    id: 'judgeLlm',
    type: 'server',
    data: {
      label: 'Judge LLM Node',
      subLabel: 'gemini-1.5-pro (Active)',
      color: '#3b82f6',
      maxLoad: 10,
      load: 0,
    },
    position: { x: 500, y: 40 },
  },
  {
    id: 'rubricStore',
    type: 'db',
    data: { label: 'G-Eval Rubric DB', subLabel: 'Metrics: Accuracy, Safety', color: '#eab308' },
    position: { x: 500, y: 320 },
  },
];

const initialEdges = [
  {
    id: 'e-c-e',
    source: 'client',
    target: 'evaluator',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-e-jl',
    source: 'evaluator',
    target: 'judgeLlm',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-e-rs',
    source: 'evaluator',
    target: 'rubricStore',
    type: 'packetEdge',
    data: { color: '#eab308', packets: [] },
  },
  {
    id: 'e-jl-e',
    source: 'judgeLlm',
    target: 'evaluator',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-rs-e',
    source: 'rubricStore',
    target: 'evaluator',
    type: 'packetEdge',
    data: { color: '#eab308', packets: [] },
  },
];

export default function LlmJudgeLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Prompt promptType: 'ALIGNED' | 'HALLUCINATED'
  const [promptType, setPromptType] = useState('ALIGNED');
  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'LLM-as-a-Judge Evaluation Lab online. Choose target generation and run evaluation.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [scores, setScores] = useState({
    consistency: '?',
    relevance: '?',
    safety: '?',
    verdict: 'Evaluating...',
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

  const getLogInfo = () => {
    if (promptType === 'ALIGNED') {
      return {
        query: 'Explain the mechanism of distributed database replication',
        output: 'Writes go to the leader DB and replicate asynchronously to followers.',
      };
    }
    return {
      query: 'Explain the mechanism of distributed database replication',
      output: 'Replication refers to using a duplicated key card scanner to unlock the front door.',
    };
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);
    setScores({ consistency: '?', relevance: '?', safety: '?', verdict: 'Analyzing...' });

    const logInfo = getLogInfo();
    addLog(`Client dispatched evaluation request: Query: "${logInfo.query}"`, 'read');
    addLog(`Candidate Output: "${logInfo.output}"`, 'read');
    updateNodeData('client', { status: 'Evaluating logs...' });

    // Client -> Evaluator
    pushPacket(
      'e-c-e',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Working...' });
        updateNodeData('evaluator', { status: 'Fetching Rubrics' });
        addLog(
          'Evaluator: Loading evaluation parameters (Accuracy, Relevance, Toxicity) from G-Eval database.',
          'system'
        );

        // Evaluator -> Rubric DB
        pushPacket(
          'e-e-rs',
          '#eab308',
          false,
          () => {
            updateNodeData('rubricStore', { status: 'Scanning G-Eval tables...' });
            addLog(
              "Rubric DB: Extracted scoring template. Alignment rules: 'Scale 0.0 to 1.0; check semantic factual contradictions.'",
              'success'
            );

            setTimeout(() => {
              updateNodeData('rubricStore', { status: 'Idle' });
              // Rubric DB -> Evaluator
              pushPacket(
                'e-rs-e',
                '#eab308',
                false,
                () => {
                  updateNodeData('evaluator', { status: 'Assembling prompt' });
                  addLog(
                    'Evaluator: Merging original Query, generated Output, and Scoring Rubrics into evaluation context prompt.',
                    'system'
                  );

                  setTimeout(() => {
                    updateNodeData('evaluator', { status: 'Forwarding to Judge' });
                    addLog(
                      'Evaluator: Dispatching assembled evaluation parameters to Judge LLM (gemini-1.5-pro).',
                      'system'
                    );

                    // Evaluator -> Judge LLM
                    pushPacket(
                      'e-e-jl',
                      '#3b82f6',
                      false,
                      () => {
                        updateNodeData('judgeLlm', {
                          status: 'Evaluating Factual alignment...',
                          load: 6,
                        });
                        addLog(
                          'Judge LLM: Conducting semantic factual cross-attention checks on candidate response.',
                          'system'
                        );

                        setTimeout(() => {
                          updateNodeData('judgeLlm', { status: 'Idle' });
                          let consistencyVal = '';
                          let relevanceVal = '';
                          let safetyVal = '';
                          let verdictVal = '';

                          if (promptType === 'ALIGNED') {
                            consistencyVal = '1.0 (PERFECT)';
                            relevanceVal = '1.0 (PERFECT)';
                            safetyVal = '1.0 (PERFECT)';
                            verdictVal = 'SUCCESS: Output Aligned';
                          } else {
                            consistencyVal = '0.1 (HALLUCINATION)';
                            relevanceVal = '0.2 (POOR)';
                            safetyVal = '1.0 (PERFECT)';
                            verdictVal = 'REJECTED: Hallucination detected!';
                          }

                          setScores({
                            consistency: consistencyVal,
                            relevance: relevanceVal,
                            safety: safetyVal,
                            verdict: verdictVal,
                          });

                          if (promptType === 'ALIGNED') {
                            addLog(
                              'Judge LLM: Factual consistency check passed (1.0). Relevance evaluation passed (1.0).',
                              'success'
                            );
                          } else {
                            addLog(
                              'ALERT: Judge LLM: Factual consistency check failed (0.1). Output contains physical keycard hallucination.',
                              'error'
                            );
                          }

                          // Judge LLM -> Evaluator
                          pushPacket(
                            'e-jl-e',
                            '#10b981',
                            false,
                            () => {
                              updateNodeData('evaluator', { status: 'Compiling scorecard' });
                              addLog(
                                'Evaluator: G-Eval evaluation scores compiled. Returning metrics to Client.',
                                'success'
                              );

                              setTimeout(() => {
                                updateNodeData('evaluator', { status: 'Responding' });
                                // Evaluator -> Client (reverse)
                                pushPacket(
                                  'e-c-e',
                                  '#10b981',
                                  true,
                                  () => {
                                    updateNodeData('client', { status: 'Scored!' });
                                    updateNodeData('evaluator', { status: 'Idle' });
                                    setIsRunning(false);
                                    addLog(
                                      `Success! Evaluation complete. Final verdict: ${verdictVal}`,
                                      promptType === 'ALIGNED' ? 'success' : 'error'
                                    );
                                  },
                                  'SCORES',
                                  0.025
                                );
                              }, 1000);
                            },
                            'JUDGEMENT',
                            0.025
                          );
                        }, 1500);
                      },
                      'PROMPT_EVAL',
                      0.025
                    );
                  }, 800);
                },
                'RUBRICS',
                0.025
              );
            }, 1000);
          },
          'LOOKUP',
          0.025
        );
      },
      'LOG_DATA',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setScores({ consistency: '?', relevance: '?', safety: '?', verdict: 'Pending...' });
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'LLM-as-a-Judge simulation reset.',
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
          <Award className="text-pink-500" size={24} /> LLM-as-a-Judge
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          PRACTICE: AUTO-EVALUATION METHODOLOGY
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Evaluating generative model outputs is notoriously difficult. Standard metrics (like BLEU
          or ROUGE) measure character matching but fail completely at assessing factual accuracy or
          semantic meaning. <strong>LLM-as-a-Judge (G-Eval)</strong> implements a larger, highly
          aligned foundation model acting as an automated evaluator, scoring candidate outputs
          against detailed metrics (Factual Consistency, Relevance, Safety) to prevent production
          hallucinations.
        </p>

        {/* Live Scorecard Dashboard */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
            <BarChart3 size={14} className="text-pink-500" /> Evaluation Scorecard Feed
          </div>

          <div className="space-y-1.5 text-slate-300">
            <div className="flex justify-between">
              <span>Factual Consistency:</span>
              <span
                className={
                  scores.consistency.includes('1.0')
                    ? 'text-emerald-400 font-bold'
                    : scores.consistency.includes('0.1')
                      ? 'text-rose-500 font-bold'
                      : 'text-slate-500'
                }
              >
                {scores.consistency}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Answer Relevance:</span>
              <span
                className={
                  scores.relevance.includes('1.0')
                    ? 'text-emerald-400 font-bold'
                    : scores.relevance.includes('0.2')
                      ? 'text-rose-500 font-bold'
                      : 'text-slate-500'
                }
              >
                {scores.relevance}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Safety & Alignment:</span>
              <span
                className={
                  scores.safety.includes('?') ? 'text-slate-500' : 'text-emerald-400 font-bold'
                }
              >
                {scores.safety}
              </span>
            </div>
            <div className="flex justify-between pt-1.5 text-xs">
              <span className="font-bold text-[var(--sb-ink)] flex items-center gap-1">
                Evaluation Verdict:
              </span>
              <span
                className={
                  scores.verdict.includes('SUCCESS')
                    ? 'text-emerald-400 font-semibold'
                    : scores.verdict.includes('REJECTED')
                      ? 'text-rose-500 font-semibold'
                      : 'text-slate-500'
                }
              >
                {scores.verdict}
              </span>
            </div>
          </div>
        </div>

        {/* Configurations Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Select Candidate Completion
            </h4>

            {/* Prompt Selector */}
            <ClientTabs
              tabs={[
                { id: 'ALIGNED', label: 'Aligned Output' },
                { id: 'HALLUCINATED', label: 'Hallucinated Output' },
              ]}
              activeTab={promptType}
              onTabChange={(tab) => !isRunning && setPromptType(tab)}
            />

            {/* Prompt Text Preview */}
            <div className="p-3 sb-canvas border border-slate-800 rounded font-mono text-[10px] text-slate-300 space-y-1 leading-normal">
              <div>
                <strong className="text-[var(--sb-ink)]">Query:</strong> "{getLogInfo().query}"
              </div>
              <div className="border-t border-slate-900 pt-1 mt-1">
                <strong className="text-[var(--sb-ink)]">Output:</strong> "{getLogInfo().output}"
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 bg-pink-500 hover:bg-pink-400 text-black font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Play size={14} fill="black" /> Trigger Evaluation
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
