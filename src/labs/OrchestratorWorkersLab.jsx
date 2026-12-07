import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  GitBranch,
  Play,
  RotateCcw,
  Send,
  Sliders,
  Database,
  Server,
  Cpu,
  Brain,
  Check,
  RefreshCw,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'User Terminal', status: 'Idle', color: '#0ea5e9' },
    position: { x: 30, y: 200 },
  },
  {
    id: 'orchestrator',
    type: 'proxy',
    data: {
      label: 'Orchestrator Agent',
      subLabel: 'Task planner & synthesizer',
      color: '#10b981',
      size: 100,
    },
    position: { x: 215, y: 200 },
  },
  {
    id: 'worker_a',
    type: 'service',
    data: {
      label: 'Web Scraper Worker',
      subLabel: 'Worker 1 • Gathers raw data',
      color: '#3b82f6',
    },
    position: { x: 430, y: 45 },
  },
  {
    id: 'worker_b',
    type: 'service',
    data: { label: 'Anonymizer Worker', subLabel: 'Worker 2 • Filters PII data', color: '#f59e0b' },
    position: { x: 430, y: 200 },
  },
  {
    id: 'worker_c',
    type: 'service',
    data: { label: 'Summarizer Worker', subLabel: 'Worker 3 • Formats report', color: '#6366f1' },
    position: { x: 430, y: 355 },
  },
];

const initialEdges = [
  {
    id: 'e-c-orch',
    source: 'client',
    target: 'orchestrator',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-orch-wa',
    source: 'orchestrator',
    target: 'worker_a',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-orch-wb',
    source: 'orchestrator',
    target: 'worker_b',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-orch-wc',
    source: 'orchestrator',
    target: 'worker_c',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

export default function OrchestratorWorkersLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [scenario, setScenario] = useState('MARKET_RESEARCH'); // 'MARKET_RESEARCH' | 'CODE_GEN'
  const [isRunning, setIsRunning] = useState(false);
  const [workerStates, setWorkerStates] = useState({ a: 'PENDING', b: 'PENDING', c: 'PENDING' });

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Orchestrator-Workers Agent Pattern visualizer online. Choose a scenario and click Dispatch.',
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

  const getTaskPrompt = () => {
    if (scenario === 'MARKET_RESEARCH')
      return 'Run comprehensive research and compile a clean report on competitor pricing.';
    return 'Build a full-stack login page complete with router API, schema, and web UI.';
  };

  useEffect(() => {
    // Dynamic naming depending on scenario selection
    if (scenario === 'CODE_GEN') {
      updateNodeData('worker_a', {
        label: 'DB Schema Designer',
        subLabel: 'Worker 1 • Writes SQL migration',
      });
      updateNodeData('worker_b', {
        label: 'Router API Builder',
        subLabel: 'Worker 2 • Builds backend endpoints',
      });
      updateNodeData('worker_c', {
        label: 'Frontend UI Builder',
        subLabel: 'Worker 3 • Designs login view',
      });
    } else {
      updateNodeData('worker_a', {
        label: 'Web Scraper Worker',
        subLabel: 'Worker 1 • Gathers raw data',
      });
      updateNodeData('worker_b', {
        label: 'Anonymizer Worker',
        subLabel: 'Worker 2 • Filters PII data',
      });
      updateNodeData('worker_c', {
        label: 'Summarizer Worker',
        subLabel: 'Worker 3 • Formats report',
      });
    }
  }, [scenario]);

  const handleDispatch = () => {
    if (isRunning) return;
    setIsRunning(true);
    setWorkerStates({ a: 'PENDING', b: 'PENDING', c: 'PENDING' });

    addLog(`User dispatched complex request: "${getTaskPrompt()}"`, 'read');
    updateNodeData('client', { status: 'Dispatched task...' });

    // Client -> Orchestrator
    pushPacket(
      'e-c-orch',
      '#22d3ee',
      false,
      () => {
        updateNodeData('orchestrator', { status: 'Planning sub-tasks...' });
        addLog(`[Orchestrator] Deconstructing task into 3 parallel worker operations...`, 'system');

        setTimeout(() => {
          updateNodeData('orchestrator', { status: 'Fanning-out Workers...' });
          addLog(`[Orchestrator] Delegating structured directives to Worker agents.`, 'info');

          let workersFinished = 0;
          const checkWorkersComplete = () => {
            workersFinished++;
            if (workersFinished === 3) {
              updateNodeData('orchestrator', { status: 'Synthesizing output...' });
              addLog(
                `[Orchestrator] All sub-tasks returned. Synthesizing specialized worker artifacts into a master response.`,
                'success'
              );

              setTimeout(() => {
                // Synthesize finished, return back to client
                pushPacket(
                  'e-c-orch',
                  '#10b981',
                  true,
                  () => {
                    updateNodeData('client', { status: 'Received complete report!' });
                    updateNodeData('orchestrator', { status: 'Idle' });
                    setIsRunning(false);
                  },
                  'SYNTHESIZED_RESPONSE',
                  0.025
                );
              }, 1000);
            }
          };

          // Worker A
          setWorkerStates((prev) => ({ ...prev, a: 'RUNNING' }));
          updateNodeData('worker_a', { status: 'Running task...' });
          pushPacket(
            'e-orch-wa',
            '#3b82f6',
            false,
            () => {
              setTimeout(() => {
                setWorkerStates((prev) => ({ ...prev, a: 'COMPLETED' }));
                updateNodeData('worker_a', { status: 'SUCCESS' });
                addLog(
                  `[Worker 1] Finished specialized sub-task. Retuned JSON payload.`,
                  'success'
                );
                checkWorkersComplete();
              }, 1200);
            },
            'TASK_1',
            0.03
          );

          // Worker B
          setWorkerStates((prev) => ({ ...prev, b: 'RUNNING' }));
          updateNodeData('worker_b', { status: 'Running task...' });
          pushPacket(
            'e-orch-wb',
            '#f59e0b',
            false,
            () => {
              setTimeout(() => {
                setWorkerStates((prev) => ({ ...prev, b: 'COMPLETED' }));
                updateNodeData('worker_b', { status: 'SUCCESS' });
                addLog(
                  `[Worker 2] Finished specialized sub-task. Retuned JSON payload.`,
                  'success'
                );
                checkWorkersComplete();
              }, 1600);
            },
            'TASK_2',
            0.03
          );

          // Worker C
          setWorkerStates((prev) => ({ ...prev, c: 'RUNNING' }));
          updateNodeData('worker_c', { status: 'Running task...' });
          pushPacket(
            'e-orch-wc',
            '#6366f1',
            false,
            () => {
              setTimeout(() => {
                setWorkerStates((prev) => ({ ...prev, c: 'COMPLETED' }));
                updateNodeData('worker_c', { status: 'SUCCESS' });
                addLog(
                  `[Worker 3] Finished specialized sub-task. Retuned JSON payload.`,
                  'success'
                );
                checkWorkersComplete();
              }, 900);
            },
            'TASK_3',
            0.03
          );
        }, 1000);
      },
      'COMPLEX_REQ',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setWorkerStates({ a: 'PENDING', b: 'PENDING', c: 'PENDING' });
    setLogs([
      {
        id: 'reset',
        text: 'Orchestrator-Workers simulator reset.',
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

        {/* Floating task status board */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[280px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <GitBranch size={12} /> Orchestrator Task Progress
          </div>

          <div className="space-y-1.5 text-[10px]">
            <div className="flex justify-between items-center bg-slate-950 p-1.5 rounded border border-slate-900">
              <span className="text-slate-400">Worker 1 (Database/Scraper):</span>
              <span
                className={`font-bold ${workerStates.a === 'COMPLETED' ? 'text-emerald-400' : workerStates.a === 'RUNNING' ? 'text-yellow-400 animate-pulse' : 'text-slate-600'}`}
              >
                {workerStates.a}
              </span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-1.5 rounded border border-slate-900">
              <span className="text-slate-400">Worker 2 (API/Anonymizer):</span>
              <span
                className={`font-bold ${workerStates.b === 'COMPLETED' ? 'text-emerald-400' : workerStates.b === 'RUNNING' ? 'text-yellow-400 animate-pulse' : 'text-slate-600'}`}
              >
                {workerStates.b}
              </span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-1.5 rounded border border-slate-900">
              <span className="text-slate-400">Worker 3 (UI/Summarizer):</span>
              <span
                className={`font-bold ${workerStates.c === 'COMPLETED' ? 'text-emerald-400' : workerStates.c === 'RUNNING' ? 'text-yellow-400 animate-pulse' : 'text-slate-600'}`}
              >
                {workerStates.c}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Brain className="text-[var(--sb-accent-ink)]" size={24} /> Orchestrator-Workers
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          PATTERN: PARALLEL AGENT MULTI-TASKING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          For large, multi-faceted problems, directing a single agent to handle all reasoning steps
          sequentially leads to massive latency and frequent task drift.
          <br />
          <br />
          The <strong>Orchestrator-Workers Pattern</strong> solves this. A central{' '}
          <strong>Orchestrator Agent</strong> digests the prompt and breaks it down into distinct
          sub-tasks. It delegates these tasks to multiple specialized <strong>Worker Agents</strong>{' '}
          in parallel. Once all workers return their outputs, the orchestrator consolidates,
          aggregates, and synthesizes the finalized answer back to the client.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Define Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'MARKET_RESEARCH', label: 'Market Research' },
                { id: 'CODE_GEN', label: 'Fullstack Code Gen' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
            <div className="sb-canvas p-2.5 border border-slate-800 rounded font-mono text-[10px] text-slate-400 leading-relaxed">
              <strong>Objective:</strong> {getTaskPrompt()}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleDispatch}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send size={12} /> Dispatch Orchestration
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
