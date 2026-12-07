import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Users,
  RotateCcw,
  BarChart3,
  HelpCircle,
  Network,
  Zap,
  CheckCircle2,
  ChevronRight,
  Play,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (User Goal)', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 200 },
  },
  {
    id: 'supervisor',
    type: 'proxy',
    data: { label: 'Supervisor Agent', subLabel: 'Coordinates Swarm', color: '#10b981', size: 95 },
    position: { x: 220, y: 180 },
  },
  {
    id: 'researcher',
    type: 'service',
    data: { label: 'Researcher Agent', subLabel: 'Queries Google/DB', color: '#eab308' },
    position: { x: 480, y: 40 },
  },
  {
    id: 'writer',
    type: 'service',
    data: { label: 'Writer Agent', subLabel: 'Drafts Copy Text', color: '#a855f7' },
    position: { x: 480, y: 180 },
  },
  {
    id: 'editor',
    type: 'service',
    data: { label: 'Editor Agent', subLabel: 'Reviews & Formats', color: '#6366f1' },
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
    id: 'e-s-r',
    source: 'supervisor',
    target: 'researcher',
    type: 'packetEdge',
    data: { color: '#eab308', packets: [] },
  },
  {
    id: 'e-s-w',
    source: 'supervisor',
    target: 'writer',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-s-e',
    source: 'supervisor',
    target: 'editor',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

export default function AgentSwarmLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [activeStep, setActiveStep] = useState(0); // 0: Idle, 1 to 8: Coordination phases
  const [isRunning, setIsRunning] = useState(false);
  const [simSpeed, setSimSpeed] = useState(1); // 1: Standard, 2: Fast

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Multi-Agent Swarm Orchestration Lab loaded. Trigger the cooperative prompt to begin.',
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

  const runSwarmWorkflow = () => {
    // Step 1: Client -> Supervisor
    setActiveStep(1);
    addLog(
      "Client initiated swarm task: 'Research HNSW indexes, write an architectural draft, and format as Markdown.'",
      'read'
    );
    updateNodeData('client', { status: 'Delegating...' });

    pushPacket(
      'e-c-s',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Working...' });

        // Step 2: Supervisor -> Researcher
        setActiveStep(2);
        updateNodeData('supervisor', { status: 'Phase 1: Researching' });
        addLog(
          'Supervisor: Task analyzed. Dividing tasks. Dispatching query to Researcher Agent.',
          'system'
        );

        pushPacket(
          'e-s-r',
          '#eab308',
          false,
          () => {
            updateNodeData('researcher', { status: 'Retrieving graph specs...' });
            addLog(
              "Researcher Agent: Querying semantic vector databases and search engines for 'HNSW skip-graphs'.",
              'system'
            );

            setTimeout(() => {
              updateNodeData('researcher', { status: 'Research Complete' });
              addLog(
                "Researcher Agent: Research completed. Fact sheet: 'HNSW partitions high-dimensional vectors into multilayer skip-graphs, reducing lookups to O(log N) complexity.'",
                'success'
              );

              // Researcher -> Supervisor (reverse)
              pushPacket(
                'e-s-r',
                '#eab308',
                true,
                () => {
                  // Step 3: Supervisor -> Writer
                  setActiveStep(3);
                  updateNodeData('supervisor', { status: 'Phase 2: Writing' });
                  addLog(
                    'Supervisor: Research data compiled. Dispatching research facts and writing guidelines to Writer Agent.',
                    'system'
                  );

                  pushPacket(
                    'e-s-w',
                    '#a855f7',
                    false,
                    () => {
                      updateNodeData('writer', { status: 'Drafting text copy...' });
                      addLog(
                        'Writer Agent: Generating professional architectural text copy about HNSW graph structures.',
                        'system'
                      );

                      setTimeout(() => {
                        updateNodeData('writer', { status: 'Draft Complete' });
                        addLog(
                          "Writer Agent: First draft completed: '# Hierarchical Navigable Small World (HNSW)... [350 words]'.",
                          'success'
                        );

                        // Writer -> Supervisor (reverse)
                        pushPacket(
                          'e-s-w',
                          '#a855f7',
                          true,
                          () => {
                            // Step 4: Supervisor -> Editor
                            setActiveStep(4);
                            updateNodeData('supervisor', { status: 'Phase 3: Editing' });
                            addLog(
                              'Supervisor: Draft compiled. Dispatching draft to Editor Agent for structural auditing and quality control.',
                              'system'
                            );

                            pushPacket(
                              'e-s-e',
                              '#6366f1',
                              false,
                              () => {
                                updateNodeData('editor', { status: 'Auditing draft copy...' });
                                addLog(
                                  'Editor Agent: Reviewing grammar, tone, and formatting. Wrapping content into clean Markdown files.',
                                  'system'
                                );

                                setTimeout(() => {
                                  updateNodeData('editor', { status: 'Audits Approved' });
                                  addLog(
                                    'Editor Agent: Audits approved. Re-structured text with clean headers, badges, and code blocks.',
                                    'success'
                                  );

                                  // Editor -> Supervisor (reverse)
                                  pushPacket(
                                    'e-s-e',
                                    '#6366f1',
                                    true,
                                    () => {
                                      // Step 5: Supervisor compiles and responds to Client
                                      setActiveStep(5);
                                      updateNodeData('supervisor', {
                                        status: 'Compiling Final Output...',
                                      });
                                      addLog(
                                        'Supervisor: Compiling aligned outputs. Resolving final payload formatting.',
                                        'system'
                                      );

                                      setTimeout(() => {
                                        updateNodeData('supervisor', { status: 'Completed!' });

                                        // Supervisor -> Client (reverse)
                                        pushPacket(
                                          'e-c-s',
                                          '#10b981',
                                          true,
                                          () => {
                                            updateNodeData('client', { status: 'Swarm Complete!' });
                                            updateNodeData('supervisor', { status: 'Idle' });
                                            updateNodeData('researcher', { status: 'Idle' });
                                            updateNodeData('writer', { status: 'Idle' });
                                            updateNodeData('editor', { status: 'Idle' });
                                            setIsRunning(false);
                                            setActiveStep(6);
                                            addLog(
                                              'Success! Client received fully compiled, audited Markdown document regarding HNSW indexing.',
                                              'success'
                                            );
                                          },
                                          'ANS',
                                          0.02 * simSpeed
                                        );
                                      }, 1000);
                                    },
                                    'REFINED',
                                    0.02 * simSpeed
                                  );
                                }, 1200);
                              },
                              'DRAFT_COPY',
                              0.02 * simSpeed
                            );
                          },
                          'DRAFT_RES',
                          0.02 * simSpeed
                        );
                      }, 1200);
                    },
                    'FACTS',
                    0.02 * simSpeed
                  );
                },
                'RESEARCH_RES',
                0.02 * simSpeed
              );
            }, 1200);
          },
          'QUERY',
          0.02 * simSpeed
        );
      },
      'TASK',
      0.02 * simSpeed
    );
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);
    runSwarmWorkflow();
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setActiveStep(0);
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'Agent Swarm simulation reset.',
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
          <Users className="text-emerald-400" size={24} /> Agent Swarm
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          METHODOLOGY: MULTI-AGENT SWARM ORCHESTRATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard single-agent loops quickly degrade in accuracy when tasked with complex,
          multi-layered operations. <strong>Agent Swarm Orchestration</strong> solves this by
          dividing massive objectives into small, discrete tasks delegated to highly specialized,
          cooperative AI agents. Coordinated by a master <strong>Supervisor Agent</strong>, workers
          (e.g., Researchers, Writers, and Editors) collaborate sequentially or in parallel,
          performing hierarchical handoffs to deliver grounded, audited production-grade results.
        </p>

        {/* Dynamic Swarm Progress tracker */}
        <div className="p-4 rounded-xl border border-slate-800 bg-[var(--sb-surface-subtle)] mb-6 font-mono text-[10px] space-y-1.5 select-none">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 border-b border-slate-900 pb-1 flex items-center gap-1.5">
            <Users size={14} className="text-emerald-400" /> Active Swarm Progress
          </div>

          <div className="space-y-1">
            <div
              className={`flex items-center gap-2 ${activeStep === 1 ? 'text-[var(--sb-accent-ink)] font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} className={activeStep === 1 ? 'animate-ping' : ''} />
              <span>Step 1: Client delegates multi-layered goal</span>
            </div>
            <div
              className={`flex items-center gap-2 ${activeStep === 2 ? 'text-yellow-400 font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} className={activeStep === 2 ? 'animate-ping' : ''} />
              <span>Step 2: Researcher queries external knowledge databases</span>
            </div>
            <div
              className={`flex items-center gap-2 ${activeStep === 3 ? 'text-purple-400 font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} className={activeStep === 3 ? 'animate-ping' : ''} />
              <span>Step 3: Writer structures initial draft content</span>
            </div>
            <div
              className={`flex items-center gap-2 ${activeStep === 4 ? 'text-pink-400 font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} className={activeStep === 4 ? 'animate-ping' : ''} />
              <span>Step 4: Editor audits style, structure, and format</span>
            </div>
            <div
              className={`flex items-center gap-2 ${activeStep === 5 ? 'text-emerald-400 font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} className={activeStep === 5 ? 'animate-ping' : ''} />
              <span>Step 5: Supervisor compiles and delivers final result</span>
            </div>
            <div
              className={`flex items-center gap-2 ${activeStep === 6 ? 'text-emerald-400 font-bold' : 'text-slate-600'}`}
            >
              <ChevronRight size={12} />
              <span>Completed: Delivering ground-truth verified files</span>
            </div>
          </div>
        </div>

        {/* Configurations Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Swarm Objective Prompt
            </h4>

            {/* Custom Task Text */}
            <div className="p-3 sb-canvas border border-slate-800 rounded font-mono text-[10px] text-slate-300 leading-normal">
              Task: "Research HNSW graphs and indexing parameters, write an architectural draft
              overview, audit it for grammar/structure, and compile the final approved file."
            </div>

            {/* Speed Slider */}
            <div>
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono mb-1">
                <span>Simulation Playback Speed</span>
                <span className="text-emerald-400 font-bold">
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
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Play size={14} fill="black" /> Autoplay Swarm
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
