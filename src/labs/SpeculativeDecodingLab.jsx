import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Play, RotateCcw, Cpu, Zap, Activity, CheckCircle, XCircle } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client App', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 180 },
  },
  {
    id: 'orch',
    type: 'proxy',
    data: {
      label: 'Verification Engine',
      subLabel: 'Validates Batches',
      color: '#10b981',
      size: 100,
    },
    position: { x: 260, y: 160 },
  },
  {
    id: 'draftModel',
    type: 'service',
    data: { label: 'Draft Model (1.5B)', subLabel: 'gemini-nano (Drafts K=5)', color: '#facc15' },
    position: { x: 500, y: 40 },
  },
  {
    id: 'targetModel',
    type: 'server',
    data: {
      label: 'Target Model (150B)',
      subLabel: 'gemini-pro (Verifies)',
      color: '#3b82f6',
      maxLoad: 10,
      load: 0,
    },
    position: { x: 500, y: 280 },
  },
];

const initialEdges = [
  {
    id: 'e-c-o',
    source: 'client',
    target: 'orch',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-o-d',
    source: 'orch',
    target: 'draftModel',
    type: 'packetEdge',
    data: { color: '#facc15', packets: [] },
  },
  {
    id: 'e-o-t',
    source: 'orch',
    target: 'targetModel',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
];

export default function SpeculativeDecodingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Tabs: 'SPECULATIVE' | 'SEQUENTIAL'
  const [decodingMode, setDecodingMode] = useState('SPECULATIVE');
  const [isRunning, setIsRunning] = useState(false);
  const [speedMetrics, setSpeedMetrics] = useState({ throughput: 0, speedup: 1.0 });

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Speculative Decoding Lab ready. Choose a decoding methodology and trigger generation.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  // Current batch of tokens under evaluation
  const [tokenBatch, setTokenBatch] = useState([]);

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

  const runSequentialMode = () => {
    addLog(
      'Sequential mode initiated. Generating 5 tokens auto-regressively via 5 target model forward passes.',
      'system'
    );
    updateNodeData('client', { status: 'Generating...' });

    // Client -> Orch
    pushPacket(
      'e-c-o',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Waiting...' });
        updateNodeData('orch', { status: 'Routing sequential requests' });

        let currentTokenIndex = 0;
        const seqTokens = ['Distributed', 'databases', 'store', 'synchronized', 'ledgers'];
        const currentGenerated = [];

        const nextSequentialPass = () => {
          if (currentTokenIndex >= seqTokens.length) {
            // Done!
            updateNodeData('orch', { status: 'Formatting answer' });
            pushPacket(
              'e-c-o',
              '#10b981',
              true,
              () => {
                updateNodeData('client', { status: 'Success!' });
                updateNodeData('orch', { status: 'Idle' });
                setSpeedMetrics({ throughput: 14, speedup: 1.0 });
                setIsRunning(false);
                addLog(
                  'Sequential decoding complete! Latency: 1500ms (Throughput: 14 tokens/sec).',
                  'success'
                );
              },
              'ANS',
              0.025
            );
            return;
          }

          const token = seqTokens[currentTokenIndex];
          addLog(
            `Sequential pass ${currentTokenIndex + 1}: Computing forward pass for token: "${token}".`,
            'system'
          );
          updateNodeData('orch', { status: `Token ${currentTokenIndex + 1}/5...` });

          // Orch -> Target Model
          pushPacket(
            'e-o-t',
            '#3b82f6',
            false,
            () => {
              updateNodeData('targetModel', {
                status: `Inference (Seq ${currentTokenIndex + 1})...`,
                load: 8,
              });

              setTimeout(() => {
                updateNodeData('targetModel', { status: 'Idle', load: 0 });
                currentGenerated.push({ text: token, accepted: true });
                setTokenBatch([...currentGenerated]);
                addLog(`Token "${token}" generated and saved in cache.`, 'success');

                // Target -> Orch
                pushPacket(
                  'e-o-t',
                  '#3b82f6',
                  true,
                  () => {
                    currentTokenIndex++;
                    setTimeout(nextSequentialPass, 400);
                  },
                  'TOKEN',
                  0.025
                );
              }, 800);
            },
            'REQ',
            0.025
          );
        };

        nextSequentialPass();
      },
      'START',
      0.025
    );
  };

  const runSpeculativeMode = () => {
    addLog(
      'Speculative mode initiated. Step 1: Requesting fast model to speculatively generate a batch of K=5 tokens.',
      'system'
    );
    updateNodeData('client', { status: 'Drafting...' });

    // Client -> Orch
    pushPacket(
      'e-c-o',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Waiting...' });
        updateNodeData('orch', { status: 'Requesting draft' });

        // Orch -> Draft Model
        pushPacket(
          'e-o-d',
          '#facc15',
          false,
          () => {
            updateNodeData('draftModel', { status: 'Drafting sequence K=5...' });
            addLog(
              'Draft Model: Generates 5 sequential candidate tokens in parallel (Gemini Nano is ultra-lightweight: latency 150ms).',
              'success'
            );

            setTimeout(() => {
              const candidates = [
                { text: 'Distributed', accepted: null, step: 'draft' },
                { text: 'databases', accepted: null, step: 'draft' },
                { text: 'store', accepted: null, step: 'draft' },
                { text: 'stale', accepted: null, step: 'draft' }, // rejected candidate!
                { text: 'ledgers', accepted: null, step: 'draft' },
              ];
              setTokenBatch(candidates);
              addLog(
                "Draft candidates compiled: ['Distributed', 'databases', 'store', 'stale', 'ledgers'].",
                'write'
              );
              updateNodeData('draftModel', { status: 'Idle' });

              // Draft -> Orch
              pushPacket(
                'e-o-d',
                '#facc15',
                true,
                () => {
                  updateNodeData('orch', { status: 'Target verification...' });
                  addLog(
                    'Step 2: Submitting all 5 candidates simultaneously to 150B Target Model for a single-pass verification.',
                    'system'
                  );

                  // Orch -> Target Model
                  pushPacket(
                    'e-o-t',
                    '#3b82f6',
                    false,
                    () => {
                      updateNodeData('targetModel', {
                        status: 'Parallel Verification pass...',
                        load: 9,
                      });
                      addLog(
                        'Target Model: Scoring joint probability of candidates in parallel using attention weights matrix.',
                        'system'
                      );

                      setTimeout(() => {
                        // Target computes probability: accepts first 3, rejects 'stale' (prefers 'synchronized'), discards 5th
                        const verified = [
                          { text: 'Distributed', accepted: true },
                          { text: 'databases', accepted: true },
                          { text: 'store', accepted: true },
                          { text: 'synchronized', accepted: true, targetCorrected: true }, // Corrected by target!
                          { text: 'ledgers', accepted: false, discarded: true }, // Discarded due to prior rejection
                        ];
                        setTokenBatch(verified);
                        updateNodeData('targetModel', { status: 'Idle', load: 0 });
                        addLog(
                          "Target Verification completed: Accepted first 3 tokens. Token 4 ('stale') was rejected and corrected to 'synchronized'. Discarded token 5.",
                          'success'
                        );

                        // Target -> Orch
                        pushPacket(
                          'e-o-t',
                          '#3b82f6',
                          true,
                          () => {
                            updateNodeData('orch', { status: 'Formatting answer' });
                            addLog(
                              'Step 3: Committing accepted sequence to Client and scheduling subsequent speculation batch.',
                              'success'
                            );

                            // Orch -> Client
                            pushPacket(
                              'e-c-o',
                              '#10b981',
                              true,
                              () => {
                                updateNodeData('client', { status: 'Success!' });
                                updateNodeData('orch', { status: 'Idle' });
                                setSpeedMetrics({ throughput: 48, speedup: 3.4 });
                                setIsRunning(false);
                                addLog(
                                  'Speculative decoding complete! Successfully processed 4 accepted tokens in a single target pass (Throughput: 48 tokens/sec, Speedup: 3.4x).',
                                  'success'
                                );
                              },
                              'ANS',
                              0.025
                            );
                          },
                          'VERIFIED',
                          0.025
                        );
                      }, 1200);
                    },
                    'BATCH',
                    0.025
                  );
                },
                'CANDIDATES',
                0.025
              );
            }, 1000);
          },
          'DRAFT_REQ',
          0.025
        );
      },
      'START',
      0.025
    );
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);
    setTokenBatch([]);

    if (decodingMode === 'SEQUENTIAL') {
      runSequentialMode();
    } else {
      runSpeculativeMode();
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setTokenBatch([]);
    setIsRunning(false);
    setSpeedMetrics({ throughput: 0, speedup: 1.0 });
    setLogs([
      {
        id: 'reset',
        text: 'Speculative Decoding simulation reset.',
        type: 'system',
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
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
          className="bg-[#050510]"
          nodesDraggable={true}
          zoomOnScroll={true}
          panOnDrag={true}
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>
      </div>

      {/* 2. Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Cpu className="text-yellow-400" size={24} /> Speculative Decoding
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-yellow-400/70 uppercase font-black mb-4">
          PRACTICE: DRAFT & PARALLEL VERIFY
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard auto-regressive LLM token generation is slow because it is memory-bandwidth
          bound. It requires loading trillions of parameters to process a single token sequentially.{' '}
          <strong>Speculative Decoding</strong> optimizes this by using a tiny, fast{' '}
          <strong>Draft Model</strong> to speculatively guess a sequence of 5 candidate tokens, then
          querying the large <strong>Target Model</strong> to verify the probabilities of all 5
          candidates simultaneously in a single, parallelized forward pass, triggering massive
          speedups!
        </p>

        {/* Live Token Generation Batch Board */}
        <div className="bg-black/40 border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center justify-between">
            <span>Live Generation Tokens Stream</span>
            <span className="text-slate-600">Batch K=5</span>
          </div>

          <div className="flex gap-2 min-h-[40px] flex-wrap items-center">
            {tokenBatch.length === 0 ? (
              <span className="text-slate-600 italic">No active tokens generated yet...</span>
            ) : (
              tokenBatch.map((tok, i) => {
                let color = 'bg-slate-800 text-slate-400 border-slate-700';
                let icon = null;

                if (tok.accepted === true) {
                  color = tok.targetCorrected
                    ? 'bg-yellow-500/10 border-yellow-500 text-yellow-400 shadow-[0_0_8px_rgba(234,179,8,0.2)]'
                    : 'bg-emerald-500/10 border-emerald-500 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.2)]';
                  icon = tok.targetCorrected ? ' (Corrected)' : '';
                } else if (tok.accepted === false) {
                  color = 'bg-rose-500/10 border-rose-500 text-rose-500 line-through opacity-50';
                  icon = ' (Discarded)';
                } else if (tok.step === 'draft') {
                  color = 'bg-yellow-400/10 border-yellow-400 text-yellow-300 border-dashed';
                  icon = ' (Speculated)';
                }

                return (
                  <span
                    key={i}
                    className={`px-2 py-1 border rounded text-[10px] font-bold ${color}`}
                  >
                    "{tok.text}"{icon}
                  </span>
                );
              })
            )}
          </div>
        </div>

        {/* Performance Metrics Dashboard */}
        <div className="grid grid-cols-2 gap-2 mb-6 font-mono text-[10px] bg-black/40 p-3 rounded-lg border border-slate-800">
          <div className="text-center">
            <div className="text-slate-500">THROUGHPUT</div>
            <div className="text-cyan-400 text-lg font-bold">
              {speedMetrics.throughput > 0 ? `${speedMetrics.throughput} tok/sec` : '0 t/s'}
            </div>
          </div>
          <div className="text-center border-l border-slate-800">
            <div className="text-slate-500">SPEEDUP GAIN</div>
            <div className="text-yellow-400 text-lg font-bold">
              {speedMetrics.speedup > 1.0 ? `${speedMetrics.speedup}x Speedup` : '1.0x (Base)'}
            </div>
          </div>
        </div>

        {/* Configurations Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              1. Configuration
            </h4>

            {/* Decoding Mode */}
            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1.5">
                Decoding Methodology
              </label>
              <ClientTabs
                tabs={[
                  { id: 'SPECULATIVE', label: 'Speculative Decoding' },
                  { id: 'SEQUENTIAL', label: 'Standard Sequential' },
                ]}
                activeTab={decodingMode}
                onTabChange={(tab) => !isRunning && setDecodingMode(tab)}
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black font-black py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Zap size={14} /> Run Token Generation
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
