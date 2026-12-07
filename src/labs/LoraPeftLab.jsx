import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Cpu, RotateCcw, Sliders, Shield, Zap, Lock, Unlock, Play } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (User Query)', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 180 },
  },
  {
    id: 'preModel',
    type: 'proxy',
    data: { label: 'Split Input', subLabel: 'Branches x', color: '#10b981', size: 80 },
    position: { x: 210, y: 180 },
  },
  {
    id: 'baseWeights',
    type: 'server',
    data: {
      label: 'Frozen Base Weights W0',
      subLabel: '70B Parameters (Locked)',
      color: '#38bdf8',
      showSpecs: true,
      ignoreWarning: true,
    },
    position: { x: 400, y: 30 },
  },
  {
    id: 'loraA',
    type: 'service',
    data: { label: 'Adapter A (Down-Proj)', subLabel: 'Rank r=8 (Trainable)', color: '#6366f1' },
    position: { x: 340, y: 310 },
  },
  {
    id: 'loraB',
    type: 'service',
    data: { label: 'Adapter B (Up-Proj)', subLabel: 'Rank r=8 (Trainable)', color: '#a855f7' },
    position: { x: 520, y: 310 },
  },
  {
    id: 'postModel',
    type: 'proxy',
    data: { label: 'Addition Node', subLabel: 'y = W0x + BAx', color: '#10b981', size: 80 },
    position: { x: 670, y: 180 },
  },
];

const initialEdges = [
  {
    id: 'e-c-p',
    source: 'client',
    target: 'preModel',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-p-b',
    source: 'preModel',
    target: 'baseWeights',
    type: 'packetEdge',
    data: { color: '#38bdf8', packets: [] },
  },
  {
    id: 'e-p-la',
    source: 'preModel',
    target: 'loraA',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-la-lb',
    source: 'loraA',
    target: 'loraB',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-b-post',
    source: 'baseWeights',
    target: 'postModel',
    type: 'packetEdge',
    data: { color: '#38bdf8', packets: [] },
  },
  {
    id: 'e-lb-post',
    source: 'loraB',
    target: 'postModel',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-post-c',
    source: 'postModel',
    target: 'client',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
];

export default function LoraPeftLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Scenarios: 'BASE_ONLY' | 'LORA_ACTIVE'
  const [adapterScenario, setAdapterScenario] = useState('LORA_ACTIVE');
  const [loraRank, setLoraRank] = useState(8);
  const [loraAlpha, setLoraAlpha] = useState(16);
  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'LoRA PEFT Architecture Lab online. Configure Rank (r), Alpha (α), and trigger inference.',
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

  const handleInference = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`Inference initiated: x coordinates streaming to forward pass branches.`, 'read');
    updateNodeData('client', { status: 'Computing...' });

    // Client -> Split Input
    pushPacket(
      'e-c-p',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Waiting...' });
        updateNodeData('preModel', { status: 'x vector split' });

        let baseWeightsCompleted = false;
        let loraCompleted = false;

        const checkForwardPassDone = () => {
          if (baseWeightsCompleted && (loraCompleted || adapterScenario === 'BASE_ONLY')) {
            updateNodeData('postModel', { status: 'Summing representations' });
            addLog(
              `Inference addition step: computing y = W0x + ${adapterScenario === 'LORA_ACTIVE' ? `(α/r)BAx` : '0'}.`,
              'system'
            );

            setTimeout(() => {
              updateNodeData('postModel', { status: 'Formatting output' });
              // Addition -> Client (reverse)
              pushPacket(
                'e-post-c',
                '#10b981',
                false,
                () => {
                  updateNodeData('client', {
                    status: adapterScenario === 'LORA_ACTIVE' ? 'Fine-Tuned Done' : 'Base Done',
                  });
                  updateNodeData('preModel', { status: 'Idle' });
                  updateNodeData('postModel', { status: 'Idle' });
                  setIsRunning(false);
                  if (adapterScenario === 'LORA_ACTIVE') {
                    addLog(
                      "Success! Adaption response received: 'Document matched medical billing code ICD-10-CM with 99.4% probability.'",
                      'success'
                    );
                  } else {
                    addLog(
                      "Inference complete. Standard response: 'I can help you review medical documents. Please describe them.'",
                      'write'
                    );
                  }
                },
                'y = W0x + BAx',
                0.025
              );
            }, 1000);
          }
        };

        // 1. Base Weights Path (Parallel)
        addLog(
          'Base Path: Computing forward pass on frozen 70B parameter weights matrix W0.',
          'system'
        );
        updateNodeData('baseWeights', { status: 'Computing W0 * x...' });

        pushPacket(
          'e-p-b',
          '#38bdf8',
          false,
          () => {
            setTimeout(() => {
              updateNodeData('baseWeights', { status: 'Completed' });
              // Base weights -> Addition Node
              pushPacket(
                'e-b-post',
                '#38bdf8',
                false,
                () => {
                  baseWeightsCompleted = true;
                  checkForwardPassDone();
                },
                'W0x',
                0.025
              );
            }, 1200);
          },
          'x',
          0.025
        );

        // 2. LoRA Path (Parallel - Only if Active)
        if (adapterScenario === 'LORA_ACTIVE') {
          addLog(
            `LoRA Path: Down-projecting x vectors to rank r=${loraRank} (Matrix A).`,
            'system'
          );
          updateNodeData('loraA', { status: `Down-Proj (r=${loraRank})...` });

          pushPacket(
            'e-p-la',
            '#6366f1',
            false,
            () => {
              setTimeout(() => {
                updateNodeData('loraA', { status: 'Completed' });
                addLog(
                  `LoRA Path: Up-projecting Rank r=${loraRank} bottleneck to base dimension d (Matrix B). Scale factor α/r = ${(loraAlpha / loraRank).toFixed(2)}.`,
                  'system'
                );
                updateNodeData('loraB', { status: 'Up-Proj (BAx)...' });

                // LoRA A -> LoRA B
                pushPacket(
                  'e-la-lb',
                  '#a855f7',
                  false,
                  () => {
                    setTimeout(() => {
                      updateNodeData('loraB', { status: 'Completed' });
                      // LoRA B -> Addition Node
                      pushPacket(
                        'e-lb-post',
                        '#a855f7',
                        false,
                        () => {
                          loraCompleted = true;
                          checkForwardPassDone();
                        },
                        'BAx',
                        0.025
                      );
                    }, 1200);
                  },
                  'Ax',
                  0.025
                );
              }, 1000);
            },
            'x',
            0.025
          );
        } else {
          // Standard base model only
          addLog('LoRA Path: INACTIVE. Adapter weights set to zero.', 'error');
          checkForwardPassDone();
        }
      },
      'REQ',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setLoraRank(8);
    setLoraAlpha(16);
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'LoRA PEFT simulation reset.',
        type: 'system',
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
  };

  // Live Trainable parameters math
  const trainableParams = loraRank * 4096 * 2; // Simple parameter estimation for rank r bottleneck
  const trainablePercentage = (trainableParams / 70000000000) * 100;

  useEffect(() => {
    updateNodeData('loraA', { subLabel: `Rank r=${loraRank} (Trainable)` });
    updateNodeData('loraB', { subLabel: `Rank r=${loraRank} (Trainable)` });
  }, [loraRank]);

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
          <Sliders className="text-pink-500" size={24} /> LoRA PEFT
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          METHODOLOGY: LOW-RANK ADAPTATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Full fine-tuning of Large Language Models (LLMs) requires modifying billions of base
          parameters, which is extremely expensive and requires massive memory.{' '}
          <strong>Low-Rank Adaptation (LoRA)</strong> freezes the original weights matrix{' '}
          <strong>W0</strong>, and injects trainable rank decomposition matrices (<strong>A</strong>{' '}
          and <strong>B</strong>) in parallel to model layers. This allows training only a tiny
          fraction of parameters (e.g. <strong>0.02%</strong>) while adapting the model to specific
          domain tasks!
        </p>

        {/* Live Parameter Allocation Table */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center justify-between">
            <span>Trainable Parameters Allocation</span>
            <span className="text-pink-500">PEFT active</span>
          </div>

          <div className="space-y-1.5 text-slate-300">
            <div className="flex justify-between">
              <span>Total Frozen Weights (W0):</span>
              <span className="text-[var(--sb-accent-ink)] font-bold">70,000,000,000 (70B)</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Adapter Matrix A + B parameters:</span>
              <span className="text-pink-400 font-bold">
                {trainableParams.toLocaleString()} (Rank {loraRank})
              </span>
            </div>
            <div className="flex justify-between pt-1.5 text-xs">
              <span className="font-bold text-[var(--sb-ink)]">Active Trainable %:</span>
              <span className="text-emerald-400 font-semibold">
                {trainablePercentage.toFixed(5)}%
              </span>
            </div>
          </div>
        </div>

        {/* Configurations Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Model Configuration
            </h4>

            {/* Mode Tabs */}
            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1.5">
                Adapter Configuration
              </label>
              <ClientTabs
                tabs={[
                  { id: 'LORA_ACTIVE', label: 'LoRA PEFT Active' },
                  { id: 'BASE_ONLY', label: 'Base Model Only' },
                ]}
                activeTab={adapterScenario}
                onTabChange={(tab) => !isRunning && setAdapterScenario(tab)}
              />
            </div>

            {/* Rank Slider */}
            <div>
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono mb-1">
                <span>Low-Rank Dimension (r)</span>
                <span className="text-pink-400 font-bold">r = {loraRank}</span>
              </div>
              <input
                type="range"
                min="4"
                max="32"
                step="4"
                value={loraRank}
                onChange={(e) => setLoraRank(parseInt(e.target.value))}
                disabled={isRunning || adapterScenario === 'BASE_ONLY'}
                className="w-full accent-pink-500 cursor-pointer"
              />
            </div>

            {/* Alpha Slider */}
            <div>
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono mb-1">
                <span>LoRA Scaling Alpha (α)</span>
                <span className="text-purple-400 font-bold">α = {loraAlpha}</span>
              </div>
              <input
                type="range"
                min="8"
                max="64"
                step="8"
                value={loraAlpha}
                onChange={(e) => setLoraAlpha(parseInt(e.target.value))}
                disabled={isRunning || adapterScenario === 'BASE_ONLY'}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleInference}
              disabled={isRunning}
              className="flex-1 bg-pink-500 hover:bg-pink-400 text-black font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Zap size={14} /> Run Model Inference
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
