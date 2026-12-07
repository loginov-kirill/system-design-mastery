import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { GitBranch, ListCollapse, Cpu, Play, RotateCcw, Compass, BarChart3 } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (User Prompt)', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 200 },
  },
  {
    id: 'router',
    type: 'proxy',
    data: { label: 'Gating Router', subLabel: 'Estimates Softmax', color: '#10b981', size: 100 },
    position: { x: 260, y: 180 },
  },
  {
    id: 'expertMath',
    type: 'service',
    data: { label: 'Math Expert Node', subLabel: 'Activation: 0%', color: '#eab308' },
    position: { x: 520, y: 40 },
  },
  {
    id: 'expertCode',
    type: 'service',
    data: { label: 'Coding Expert Node', subLabel: 'Activation: 0%', color: '#a855f7' },
    position: { x: 520, y: 200 },
  },
  {
    id: 'expertCreative',
    type: 'service',
    data: { label: 'Creative Expert Node', subLabel: 'Activation: 0%', color: '#6366f1' },
    position: { x: 520, y: 360 },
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
    id: 'e-r-em',
    source: 'router',
    target: 'expertMath',
    type: 'packetEdge',
    data: { color: '#eab308', packets: [] },
  },
  {
    id: 'e-r-ec',
    source: 'router',
    target: 'expertCode',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-r-cr',
    source: 'router',
    target: 'expertCreative',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

export default function MoeRoutingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Prompt promptType: 'MATH' | 'CODE' | 'CREATIVE'
  const [promptType, setPromptType] = useState('CODE');
  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Mixture of Experts (MoE) Routing Lab loaded. Choose a prompt category and execute routing.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [routerWeights, setRouterWeights] = useState({ math: 0, code: 0, creative: 0 });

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
    if (promptType === 'MATH') return 'Solve the derivative of f(x) = 3x^2 + 10x - 4';
    if (promptType === 'CODE') return 'Write a quicksort script in Python';
    return 'Compose a neon sonnet about distributed databases';
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);
    setRouterWeights({ math: 0, code: 0, creative: 0 });

    const promptText = getPromptText();
    addLog(`Client dispatched task query: "${promptText}"`, 'read');
    updateNodeData('client', { status: 'Sending prompt...' });

    // Client -> Gating Router
    pushPacket(
      'e-c-r',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Processing...' });
        updateNodeData('router', { status: 'Routing Softmax...' });
        addLog(
          'Gating Router: Evaluating prompt content using a tiny neural network gating model.',
          'system'
        );

        setTimeout(() => {
          let weights;
          let targetEdge = '';
          let targetNode = '';
          let activeColor = '';
          let labelSymbol = '';

          if (promptType === 'MATH') {
            weights = { math: 0.95, code: 0.03, creative: 0.02 };
            targetEdge = 'e-r-em';
            targetNode = 'expertMath';
            activeColor = '#eab308';
            labelSymbol = 'MATH_REQ';
          } else if (promptType === 'CODE') {
            weights = { math: 0.04, code: 0.94, creative: 0.02 };
            targetEdge = 'e-r-ec';
            targetNode = 'expertCode';
            activeColor = '#a855f7';
            labelSymbol = 'CODE_REQ';
          } else {
            weights = { math: 0.02, code: 0.04, creative: 0.94 };
            targetEdge = 'e-r-cr';
            targetNode = 'expertCreative';
            activeColor = '#6366f1';
            labelSymbol = 'WRITE_REQ';
          }

          setRouterWeights(weights);
          updateNodeData('expertMath', {
            subLabel: `Activation: ${(weights.math * 100).toFixed(0)}%`,
          });
          updateNodeData('expertCode', {
            subLabel: `Activation: ${(weights.code * 100).toFixed(0)}%`,
          });
          updateNodeData('expertCreative', {
            subLabel: `Activation: ${(weights.creative * 100).toFixed(0)}%`,
          });

          addLog(
            `Gating softmax weights calculated: [Math: ${weights.math}, Code: ${weights.code}, Creative: ${weights.creative}].`,
            'success'
          );
          addLog(
            `Routing execution parameters selectively to the specialized Expert Node: ${targetNode}.`,
            'system'
          );
          updateNodeData('router', { status: `Routing Top-1 Expert` });

          // Router -> Active Expert
          pushPacket(
            targetEdge,
            activeColor,
            false,
            () => {
              updateNodeData(targetNode, { status: 'Computing Inference...' });
              addLog(
                `Expert Node ${targetNode} activated. Computing specialized forward pass (dense layer activation).`,
                'system'
              );

              setTimeout(() => {
                updateNodeData(targetNode, { status: 'Completed' });
                // Expert -> Router
                pushPacket(
                  targetEdge,
                  activeColor,
                  true,
                  () => {
                    updateNodeData('router', { status: 'Formatting answer' });
                    addLog('Gating Router compiled the expert token stream.', 'success');

                    // Router -> Client
                    pushPacket(
                      'e-c-r',
                      '#10b981',
                      true,
                      () => {
                        updateNodeData('client', { status: 'Success!' });
                        updateNodeData('router', { status: 'Idle' });
                        updateNodeData(targetNode, { status: 'Idle' });
                        setIsRunning(false);
                        addLog(
                          'Success! Client received sparse expert generative answer. Bypassed 66% compute nodes.',
                          'success'
                        );
                      },
                      '200 OK',
                      0.025
                    );
                  },
                  'GEN',
                  0.025
                );
              }, 1500);
            },
            labelSymbol,
            0.025
          );
        }, 1200);
      },
      'PROMPT',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setRouterWeights({ math: 0, code: 0, creative: 0 });
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'MoE Routing simulation reset.',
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
          <GitBranch className="text-emerald-400" size={24} /> MoE Routing
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          METHODOLOGY: MIXTURE OF EXPERTS
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          As models scale to trillions of parameters, computing full forward passes for simple
          prompts is highly inefficient. <strong>Mixture of Experts (MoE)</strong> addresses this by
          splitting the feed-forward network layers into separate specialized{' '}
          <strong>Expert Nodes</strong>. A tiny <strong>Gating Router</strong> predicts which expert
          is best suited for each query token. Only the chosen experts are computed, saving up to
          80% on parameter execution compute memory!
        </p>

        {/* Live Router Softmax Weights Indicator */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
            <BarChart3 size={14} className="text-emerald-400" /> Router Softmax Weights Feed
          </div>

          <div className="space-y-2">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span>Math Expert Weights</span>
                <span className="text-yellow-400 font-bold">
                  {(routerWeights.math * 100).toFixed(0)}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded overflow-hidden">
                <div
                  style={{ width: `${routerWeights.math * 100}%` }}
                  className="h-full bg-yellow-400 transition-all duration-500"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <span>Coding Expert Weights</span>
                <span className="text-purple-400 font-bold">
                  {(routerWeights.code * 100).toFixed(0)}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded overflow-hidden">
                <div
                  style={{ width: `${routerWeights.code * 100}%` }}
                  className="h-full bg-purple-400 transition-all duration-500"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <span>Creative Expert Weights</span>
                <span className="text-pink-400 font-bold">
                  {(routerWeights.creative * 100).toFixed(0)}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded overflow-hidden">
                <div
                  style={{ width: `${routerWeights.creative * 100}%` }}
                  className="h-full bg-pink-400 transition-all duration-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Configurations Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Select Prompt Task
            </h4>

            {/* Prompt Selector */}
            <ClientTabs
              tabs={[
                { id: 'CODE', label: 'Code Prompt' },
                { id: 'MATH', label: 'Math Prompt' },
                { id: 'CREATIVE', label: 'Creative Prompt' },
              ]}
              activeTab={promptType}
              onTabChange={(tab) => !isRunning && setPromptType(tab)}
            />

            {/* Prompt Text Preview */}
            <div className="p-3 sb-canvas border border-slate-800 rounded font-mono text-[10px] text-slate-300 leading-normal">
              {getPromptText()}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Play size={14} fill="black" /> Route and Execute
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
