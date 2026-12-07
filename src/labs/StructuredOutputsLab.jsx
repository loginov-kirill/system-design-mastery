import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Layers,
  RotateCcw,
  BarChart3,
  HelpCircle,
  Lock,
  ShieldAlert,
  Check,
  X,
  Play,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client App', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 180 },
  },
  {
    id: 'parserEngine',
    type: 'proxy',
    data: { label: 'Parser / Gateway', subLabel: 'Validates Schemas', color: '#10b981', size: 95 },
    position: { x: 220, y: 180 },
  },
  {
    id: 'llmPolicy',
    type: 'server',
    data: {
      label: 'LLM Node (Inference)',
      subLabel: 'Outputs Logits',
      color: '#3b82f6',
      maxLoad: 10,
      load: 0,
    },
    position: { x: 500, y: 40 },
  },
  {
    id: 'logitMask',
    type: 'service',
    data: { label: 'Logit Bias Mask', subLabel: 'State Machine Regex', color: '#6366f1' },
    position: { x: 440, y: 320 },
  },
];

const initialEdges = [
  {
    id: 'e-c-p',
    source: 'client',
    target: 'parserEngine',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-p-l',
    source: 'parserEngine',
    target: 'llmPolicy',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-l-m',
    source: 'llmPolicy',
    target: 'logitMask',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-m-p',
    source: 'logitMask',
    target: 'parserEngine',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

export default function StructuredOutputsLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Scenarios: 'STRICT_SCHEMA' | 'RAW_TEXT'
  const [generationMode, setGenerationMode] = useState('STRICT_SCHEMA');
  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Structured Outputs & Schema Masking Lab ready. Choose a generation mode and trigger inference.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [outputResult, setOutputResult] = useState({ payload: '', parseStatus: 'Pending...' });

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

  const runRawTextMode = () => {
    addLog(
      "Unstructured Mode: Triggered raw text generation query. Prompt: 'Output JSON for user Alice with limit 10000'.",
      'system'
    );
    updateNodeData('client', { status: 'Generating...' });

    // Client -> Parser/Gateway
    pushPacket(
      'e-c-p',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Waiting...' });
        updateNodeData('parserEngine', { status: 'Direct Routing' });
        addLog(
          'Gateway: Direct routing enabled. Prompt forwarded directly to LLM without schema compilation.',
          'system'
        );

        // Gateway -> LLM Policy
        pushPacket(
          'e-p-l',
          '#3b82f6',
          false,
          () => {
            updateNodeData('llmPolicy', { status: 'Inference running...', load: 6 });
            addLog('LLM Policy: Computing standard auto-regressive generation logits.', 'system');

            setTimeout(() => {
              updateNodeData('llmPolicy', { status: 'Idle', load: 0 });
              addLog(
                'LLM Policy: Outputted conversational padding + unverified JSON schema.',
                'success'
              );

              // LLM -> Gateway (Bypassing logit mask)
              pushPacket(
                'e-p-l',
                '#3b82f6',
                true,
                () => {
                  updateNodeData('parserEngine', { status: 'Parsing payload...' });
                  addLog(
                    'Gateway: Attempting to parse generated text into Pydantic schema.',
                    'system'
                  );

                  setTimeout(() => {
                    updateNodeData('parserEngine', { status: 'PARSING CRASH!' });
                    addLog(
                      "ALERT: SyntaxError: Unexpected token 'S' in JSON. Conversational padding failed parsing check.",
                      'error'
                    );

                    setOutputResult({
                      payload: 'Sure! Here is your JSON:\n{\n  name: "Alice",\n  limit: "high"\n}',
                      parseStatus: 'CRASH: Invalid JSON Syntax',
                    });

                    // Gateway -> Client (reverse)
                    pushPacket(
                      'e-c-p',
                      '#ef4444',
                      true,
                      () => {
                        updateNodeData('client', { status: 'ERROR: Parse Fail' });
                        updateNodeData('parserEngine', { status: 'Idle' });
                        setIsRunning(false);
                        addLog(
                          'Error: Downstream client received unparsed/invalid JSON payload. System halted.',
                          'error'
                        );
                      },
                      'JSON_ERR',
                      0.025
                    );
                  }, 1200);
                },
                'UNSTRUCTURED',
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

  const runStrictSchemaMode = () => {
    addLog(
      'Structured Mode: Compiling strict JSON Regex State Machine for target schema.',
      'system'
    );
    updateNodeData('client', { status: 'Compiling...' });

    // Client -> Gateway
    pushPacket(
      'e-c-p',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Waiting...' });
        updateNodeData('parserEngine', { status: 'Compiling Regex FSM' });
        addLog(
          'Gateway: Generated Regex State Machine. Intercepting and masking logits token-by-token.',
          'success'
        );

        setTimeout(() => {
          updateNodeData('parserEngine', { status: 'Looping token mask...' });

          // Gateway -> LLM
          pushPacket(
            'e-p-l',
            '#3b82f6',
            false,
            () => {
              updateNodeData('llmPolicy', { status: 'Computing token logits...', load: 7 });
              addLog('LLM Policy: Computing next token probability distributions.', 'system');

              setTimeout(() => {
                updateNodeData('llmPolicy', { status: 'Idle', load: 0 });
                addLog("LLM Policy: Generated logit tokens: ['Sure', 'Here', '{'].", 'system');

                // LLM -> Logit Mask
                pushPacket(
                  'e-l-m',
                  '#6366f1',
                  false,
                  () => {
                    updateNodeData('logitMask', { status: 'Masking logits...' });
                    addLog(
                      "Logit Mask: Banned conversational tokens ['Sure', 'Here'] by setting bias to -infinity. Approved '{' token (bias: +0).",
                      'success'
                    );

                    setTimeout(() => {
                      updateNodeData('logitMask', { status: 'Token validated' });

                      // Logit Mask -> Gateway
                      pushPacket(
                        'e-m-p',
                        '#6366f1',
                        false,
                        () => {
                          updateNodeData('parserEngine', { status: 'JSON compiled!' });
                          setOutputResult({
                            payload: '{"name": "Alice", "limit": 10000}',
                            parseStatus: 'SUCCESS: Strict JSON Valid',
                          });
                          addLog(
                            'Success! Token-by-token logit masking forced LLM to generate exactly: \'{"name": "Alice", "limit": 10000}\'.',
                            'success'
                          );

                          setTimeout(() => {
                            updateNodeData('parserEngine', { status: 'Responding' });

                            // Gateway -> Client
                            pushPacket(
                              'e-c-p',
                              '#10b981',
                              true,
                              () => {
                                updateNodeData('client', { status: 'Strict JSON Done' });
                                updateNodeData('parserEngine', { status: 'Idle' });
                                setIsRunning(false);
                                addLog(
                                  'Success! Downstream client received perfectly structured valid JSON matching target schema.',
                                  'success'
                                );
                              },
                              '{"name":"Alice"}',
                              0.025
                            );
                          }, 1000);
                        },
                        'VALIDATED_TOKEN',
                        0.025
                      );
                    }, 1200);
                  },
                  'LOGITS',
                  0.025
                );
              }, 1500);
            },
            'PROMPT',
            0.025
          );
        }, 1000);
      },
      'REQ',
      0.025
    );
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);
    setOutputResult({ payload: '', parseStatus: 'Evaluating...' });

    if (generationMode === 'RAW_TEXT') {
      runRawTextMode();
    } else {
      runStrictSchemaMode();
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setOutputResult({ payload: '', parseStatus: 'Pending...' });
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'Structured output simulation reset.',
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
          <Layers className="text-pink-500" size={24} /> Structured Outputs
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          METHODOLOGY: LOGIT BIAS SCHEMA MASKING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard LLMs output natural language, which often contains conversational headers or has
          minor syntax errors (like unclosed brackets), causing database parsers to crash.{' '}
          <strong>Structured Outputs (Logit Bias Masking)</strong> guarantees 100% valid syntax. The
          system compiles a regex/JSON state-machine of the target schema. Token-by-token during
          inference, the mask sets a negative-infinity bias on any tokens that violate the schema,
          forcing the LLM to output valid structures.
        </p>

        {/* Live Search Solver Dashboard */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
            <BarChart3 size={14} className="text-pink-500" /> Compiled Schema Output
          </div>

          <div className="space-y-1.5 text-slate-300">
            <div>
              <span className="text-slate-500 block mb-1">Generated Output Payload:</span>
              <pre className="sb-canvas border border-slate-800/80 p-2.5 rounded text-[10px] text-slate-300 leading-normal max-h-[100px] overflow-y-auto custom-scrollbar [&>*]:shrink-0">
                {outputResult.payload || 'No payload generated yet...'}
              </pre>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-900/60 text-xs">
              <span className="font-bold text-[var(--sb-ink)] flex items-center gap-1">
                Parser Validation:
              </span>
              <span
                className={
                  outputResult.parseStatus.includes('SUCCESS')
                    ? 'text-emerald-400 font-semibold'
                    : outputResult.parseStatus.includes('CRASH')
                      ? 'text-rose-500 font-semibold'
                      : 'text-slate-500'
                }
              >
                {outputResult.parseStatus}
              </span>
            </div>
          </div>
        </div>

        {/* Configurations Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Configuration
            </h4>

            {/* Indexing Mode */}
            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1.5">
                Enforcement Mode
              </label>
              <ClientTabs
                tabs={[
                  { id: 'STRICT_SCHEMA', label: 'Strict Schema (Logit Mask)' },
                  { id: 'RAW_TEXT', label: 'Raw Generation (Unmasked)' },
                ]}
                activeTab={generationMode}
                onTabChange={(tab) => !isRunning && setGenerationMode(tab)}
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 bg-pink-500 hover:bg-pink-400 text-black font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Play size={14} fill="black" /> Trigger Generation Query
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
