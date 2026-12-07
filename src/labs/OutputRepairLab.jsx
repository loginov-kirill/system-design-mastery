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
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'User Terminal', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'llm',
    type: 'server',
    data: { label: 'Core LLM', subLabel: 'Generates output data', color: '#a855f7' },
    position: { x: 260, y: 90 },
  },
  {
    id: 'validator',
    type: 'proxy',
    data: {
      label: 'JSON Parser Validator',
      subLabel: 'Pydantic Schema Check',
      color: '#10b981',
      size: 100,
    },
    position: { x: 260, y: 280 },
  },
  {
    id: 'autofix',
    type: 'service',
    data: { label: 'Autofix Agent', subLabel: 'Injects repair prompt', color: '#6366f1' },
    position: { x: 480, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-c-l',
    source: 'client',
    target: 'llm',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-l-v',
    source: 'llm',
    target: 'validator',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-v-af',
    source: 'validator',
    target: 'autofix',
    type: 'packetEdge',
    data: { color: '#ef4444', packets: [] },
  },
  {
    id: 'e-af-l',
    source: 'autofix',
    target: 'llm',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-v-c',
    source: 'validator',
    target: 'client',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
];

export default function OutputRepairLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [isRunning, setIsRunning] = useState(false);
  const [repairState, setRepairState] = useState('IDLE'); // 'IDLE' | 'DRAFTING' | 'VALIDATING' | 'REPAIRING' | 'SUCCESS'
  const [draftJson, setDraftJson] = useState('');
  const [repairedJson, setRepairedJson] = useState('');

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'LLM Output Repair/Autofix Loop initialized. Click run to generate structured profile JSON.',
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

  const handleStartRepair = () => {
    if (isRunning) return;
    setIsRunning(true);
    setRepairState('DRAFTING');
    setDraftJson('');
    setRepairedJson('');

    addLog(`Client requested structured JSON: {"name": "Bob", "roles": ["admin"]}`, 'read');
    updateNodeData('client', { status: 'Awaiting generation...' });

    // Client -> LLM Core
    pushPacket(
      'e-c-l',
      '#22d3ee',
      false,
      () => {
        updateNodeData('llm', { status: 'Drafting structured JSON...' });
        addLog(`[Core LLM] Generating output. Emitting token sequence...`, 'info');

        setTimeout(() => {
          const badOutput = `{\n  "name": "Bob",\n  "roles": ["admin"\n`; // missing brackets!
          setDraftJson(badOutput);
          updateNodeData('llm', { status: 'Draft complete' });
          addLog(
            `[Core LLM] Output generated but is syntactically incomplete (unclosed JSON brackets). Passing to Validator.`,
            'warn'
          );

          // LLM -> Validator
          pushPacket(
            'e-l-v',
            '#a855f7',
            false,
            () => {
              setRepairState('VALIDATING');
              updateNodeData('validator', { status: 'Parsing JSON...' });
              addLog(`[Parser Validator] Executing schema validation checks...`, 'system');

              setTimeout(() => {
                addLog(
                  `[Parser Validator] Parse error! "JSONDecodeError: Expecting ',' delimiter or ']' bracket" matched. Triggering autofix.`,
                  'error'
                );
                updateNodeData('validator', { status: 'FAILED (Syntax Error)' });

                // Validator -> Autofix agent
                pushPacket(
                  'e-v-af',
                  '#ef4444',
                  false,
                  () => {
                    setRepairState('REPAIRING');
                    updateNodeData('autofix', { status: 'Generating repair prompt...' });
                    addLog(
                      `[Autofix Agent] Injected context repair prompt: "Syntax error on line 3. Fix the array brackets and trailing braces."`,
                      'system'
                    );

                    setTimeout(() => {
                      // Autofix -> LLM (for second attempt)
                      pushPacket(
                        'e-af-l',
                        '#6366f1',
                        false,
                        () => {
                          updateNodeData('llm', { status: 'Re-drafting output...' });
                          addLog(
                            `[Core LLM] Received error trace feedback. Repairing bracket logic...`,
                            'info'
                          );

                          setTimeout(() => {
                            const repairedOutput = `{\n  "name": "Bob",\n  "roles": [\n    "admin"\n  ]\n}`;
                            setRepairedJson(repairedOutput);
                            updateNodeData('llm', { status: 'Repair complete' });
                            addLog(
                              `[Core LLM] Emitted repaired output payload. Routing to validator.`,
                              'success'
                            );

                            // LLM -> Validator (second validation check)
                            pushPacket(
                              'e-l-v',
                              '#10b981',
                              false,
                              () => {
                                updateNodeData('validator', { status: 'Parsing JSON...' });
                                addLog(
                                  `[Parser Validator] Executing schema check on repaired JSON...`,
                                  'system'
                                );

                                setTimeout(() => {
                                  updateNodeData('validator', { status: 'Schema Check OK' });
                                  addLog(
                                    `[Parser Validator] JSON parsed successfully! Schema keys verified. Delivering clean payload.`,
                                    'success'
                                  );
                                  setRepairState('SUCCESS');

                                  // Validator back to client
                                  pushPacket(
                                    'e-v-c',
                                    '#10b981',
                                    false,
                                    () => {
                                      updateNodeData('client', {
                                        status: 'Profile loaded successfully!',
                                      });
                                      updateNodeData('llm', { status: 'Idle' });
                                      updateNodeData('validator', { status: 'Idle' });
                                      updateNodeData('autofix', { status: 'Idle' });
                                      setIsRunning(false);
                                    },
                                    'JSON_200_OK',
                                    0.025
                                  );
                                }, 1000);
                              },
                              'REPAIRED_JSON',
                              0.025
                            );
                          }, 1200);
                        },
                        'REPAIR_DIRECTIVE',
                        0.025
                      );
                    }, 800);
                  },
                  'SYNTAX_ERR_FEEDBACK',
                  0.025
                );
              }, 1200);
            },
            'DRAFT_JSON',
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
    setDraftJson('');
    setRepairedJson('');
    setRepairState('IDLE');
    setLogs([
      {
        id: 'reset',
        text: 'LLM Output Repair loop reset.',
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

        {/* Floating JSON output comparison view */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[300px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <RefreshCw size={12} className={isRunning ? 'animate-spin' : ''} /> Parser Comparison
            Board
          </div>

          <div className="space-y-2 font-mono text-[9px] leading-relaxed">
            <div className="space-y-1">
              <span className="text-rose-500 font-bold uppercase">Attempt 1 (Malformed JSON):</span>
              <pre className="bg-slate-950 p-2 rounded border border-red-500/20 text-red-400 select-none overflow-x-auto whitespace-pre font-mono">
                {draftJson || '- Awaiting draft -'}
              </pre>
            </div>

            {(repairState === 'REPAIRING' || repairState === 'SUCCESS') && (
              <div className="space-y-1">
                <span className="text-emerald-400 font-bold uppercase">
                  Attempt 2 (Repaired JSON):
                </span>
                <pre className="bg-slate-950 p-2 rounded border border-emerald-500/20 text-emerald-400 select-none overflow-x-auto whitespace-pre font-mono">
                  {repairedJson || 'Writing fix...'}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Brain className="text-[var(--sb-accent-ink)] animate-pulse" size={24} /> Output Repair
          Loop
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: SELF-HEALING JSON PARSER
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          When building robust microservices that utilize LLMs for structured data generation, raw
          output syntax errors are a major issue. Re-triggering complete model inference from
          scratch upon failure is slow and expensive.
          <br />
          <br />
          The <strong>LLM Output Repair/Autofix Loop</strong> provides an elegant self-healing
          solution. A schema validator checks the model output. Upon detecting malformed syntax or
          schema violations, it isolates the precise syntax exception.
          <br />
          <br />
          The <strong>Autofix Agent</strong> intercepts the crash, bundles the malformed output with
          the exact validation error traceback, and instructs the LLM to rewrite only the broken
          segment, restoring structured integrity efficiently.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Validation Config
            </h4>
            <div className="text-[10px] font-mono text-slate-400">
              Parser strictness: <strong>Strict JSON Schema (Pydantic)</strong>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleStartRepair}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Execute Repair Loop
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
