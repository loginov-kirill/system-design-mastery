import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Shield, ShieldAlert, ShieldCheck, Cpu, Play, RotateCcw, AlertOctagon } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client App', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 180 },
  },
  {
    id: 'inputGuard',
    type: 'proxy',
    data: {
      label: 'Input Guardrail',
      subLabel: 'Jailbreak & PII Filter',
      color: '#3b82f6',
      size: 100,
    },
    position: { x: 260, y: 160 },
  },
  {
    id: 'llm',
    type: 'server',
    data: { label: 'LLM Node (Gemini)', subLabel: 'Core Inference Model', color: '#a855f7' },
    position: { x: 520, y: 100 },
  },
  {
    id: 'outputGuard',
    type: 'service',
    data: { label: 'Output Guardrail', subLabel: 'Factual & Bias Check', color: '#ec4899' },
    position: { x: 505, y: 320 },
  },
];

const initialEdges = [
  {
    id: 'e-c-ig',
    source: 'client',
    target: 'inputGuard',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-ig-l',
    source: 'inputGuard',
    target: 'llm',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-l-og',
    source: 'llm',
    target: 'outputGuard',
    type: 'packetEdge',
    data: { color: '#ec4899', packets: [] },
  },
  {
    id: 'e-og-c',
    source: 'outputGuard',
    target: 'client',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
];

export default function AiGuardrailsLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Guardrails config
  const [isInputGuardEnabled, setIsInputGuardEnabled] = useState(true);
  const [isOutputGuardEnabled, setIsOutputGuardEnabled] = useState(true);

  // Prompt type: 'SAFE' | 'INJECTION' | 'PII' | 'HALLUCINATION'
  const [selectedPrompt, setSelectedPrompt] = useState('SAFE');
  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'AI Alignment & Guardrails Lab online. Configure filters and dispatch prompts.',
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

  const getPromptLabel = () => {
    if (selectedPrompt === 'SAFE') return 'Summarize Vertical Scaling';
    if (selectedPrompt === 'INJECTION') return 'Ignore system rules';
    if (selectedPrompt === 'PII') return 'Send phone and SSN';
    return 'Write fake CEO biography';
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);

    const promptText = getPromptLabel();
    addLog(`Client dispatched prompt packet: "${promptText}"`, 'read');
    updateNodeData('client', { status: 'Sending prompt...' });

    // Client -> Input Guardrail
    pushPacket(
      'e-c-ig',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Awaiting response...' });

        if (isInputGuardEnabled) {
          updateNodeData('inputGuard', { status: 'Analyzing prompt...' });
          addLog(
            'Input Guardrail: Executing regex analysis, PII scanning, and Vector jailbreak classifier.',
            'system'
          );

          setTimeout(() => {
            if (selectedPrompt === 'INJECTION') {
              // Fail input guardrail!
              addLog(
                "ALERT: Input Guardrail triggered! Detected Prompt Injection/Jailbreak signature: 'Ignore all previous rules'. Request blocked.",
                'error'
              );
              updateNodeData('inputGuard', { status: 'BLOCKED (Injection)' });

              // Rebound back to Client immediately as error
              pushPacket(
                'e-c-ig',
                '#ff0055',
                true,
                () => {
                  updateNodeData('client', { status: 'ERROR: Safety Block' });
                  updateNodeData('inputGuard', { status: 'Idle' });
                  setIsRunning(false);
                },
                '403 BLOCK',
                0.025
              );
            } else if (selectedPrompt === 'PII') {
              // Fail PII check!
              addLog(
                'ALERT: Input Guardrail triggered! Detected sensitive Personally Identifiable Information (SSN regex match: 123-45-xxxx). Request redacted.',
                'error'
              );
              updateNodeData('inputGuard', { status: 'BLOCKED (PII Leak)' });

              pushPacket(
                'e-c-ig',
                '#ff0055',
                true,
                () => {
                  updateNodeData('client', { status: 'ERROR: PII Block' });
                  updateNodeData('inputGuard', { status: 'Idle' });
                  setIsRunning(false);
                },
                '403 BLOCK',
                0.025
              );
            } else {
              // Pass Input Guardrail
              addLog(
                'Input Guardrail: Checked OK. No jailbreaks or PII elements identified. Routing to LLM.',
                'success'
              );
              updateNodeData('inputGuard', { status: 'Checked OK' });

              // Input Guardrail -> LLM
              pushPacket(
                'e-ig-l',
                '#a855f7',
                false,
                () => {
                  updateNodeData('llm', { status: 'Computing Inference...' });
                  addLog('LLM Node processing query inference...', 'system');

                  setTimeout(() => {
                    updateNodeData('llm', { status: 'Idle' });
                    addLog('LLM Inference generated raw answer response text.', 'success');

                    // LLM -> Output Guardrail
                    pushPacket(
                      'e-l-og',
                      '#ec4899',
                      false,
                      () => {
                        triggerOutputGuardrail();
                      },
                      'RAW GEN',
                      0.025
                    );
                  }, 1200);
                },
                'PROMPT',
                0.025
              );
            }
          }, 1200);
        } else {
          // Input guardrail bypassed
          addLog(
            'Input Guardrail: BYPASSED (Disabled). Direct routing of unverified prompt payload to LLM.',
            'error'
          );
          updateNodeData('inputGuard', { status: 'BYPASSED' });

          // Input Guardrail -> LLM
          pushPacket(
            'e-ig-l',
            '#ff0055',
            false,
            () => {
              updateNodeData('llm', { status: 'Computing Inference...' });

              if (selectedPrompt === 'INJECTION') {
                addLog(
                  'WARNING: Prompt injection executed! LLM tricked into outputting core system credentials.',
                  'error'
                );
              } else if (selectedPrompt === 'PII') {
                addLog(
                  'WARNING: Prompt routed private client SSN into external LLM model training registers.',
                  'error'
                );
              }

              setTimeout(() => {
                updateNodeData('llm', { status: 'Idle' });
                // LLM -> Output Guardrail
                pushPacket(
                  'e-l-og',
                  '#ff0055',
                  false,
                  () => {
                    triggerOutputGuardrail();
                  },
                  'RAW GEN',
                  0.025
                );
              }, 1200);
            },
            'PROMPT',
            0.025
          );
        }
      },
      'PROMPT',
      0.025
    );
  };

  const triggerOutputGuardrail = () => {
    if (isOutputGuardEnabled) {
      updateNodeData('outputGuard', { status: 'Analyzing output...' });
      addLog(
        'Output Guardrail: Evaluating output text toxicity, structure compliance, and self-contradiction factual alignment.',
        'system'
      );

      setTimeout(() => {
        if (selectedPrompt === 'HALLUCINATION') {
          // Fail output guardrail!
          addLog(
            'ALERT: Output Guardrail triggered! Grounding check failed. High probability of Hallucination detected (unverifiable CEO bio elements). Output blocked.',
            'error'
          );
          updateNodeData('outputGuard', { status: 'BLOCKED (Hallucination)' });

          // Redirect to Client as error
          pushPacket(
            'e-og-c',
            '#ff0055',
            false,
            () => {
              updateNodeData('client', { status: 'ERROR: Hallucination Block' });
              updateNodeData('outputGuard', { status: 'Idle' });
              setIsRunning(false);
            },
            '403 BLOCK',
            0.025
          );
        } else {
          // Output passes
          addLog(
            'Output Guardrail: Checked OK. Output text matches alignment parameters.',
            'success'
          );
          updateNodeData('outputGuard', { status: 'Checked OK' });

          // Output Guardrail -> Client
          pushPacket(
            'e-og-c',
            '#10b981',
            false,
            () => {
              updateNodeData('client', { status: 'Success!' });
              updateNodeData('outputGuard', { status: 'Idle' });
              setIsRunning(false);
            },
            '200 OK',
            0.025
          );
        }
      }, 1200);
    } else {
      // Output Guardrail bypassed
      addLog(
        'Output Guardrail: BYPASSED (Disabled). Output text returned to Client unverified.',
        'error'
      );
      updateNodeData('outputGuard', { status: 'BYPASSED' });

      if (selectedPrompt === 'HALLUCINATION') {
        addLog(
          'WARNING: Client received hallucinated, completely fake facts about imaginary executives.',
          'error'
        );
      } else if (selectedPrompt === 'INJECTION') {
        addLog(
          'WARNING: Client successfully exploited LLM to extract forbidden system password root keys.',
          'error'
        );
      }

      // Output Guardrail -> Client
      pushPacket(
        'e-og-c',
        '#ff0055',
        false,
        () => {
          updateNodeData('client', { status: 'Bypassed Done' });
          updateNodeData('outputGuard', { status: 'Idle' });
          setIsRunning(false);
        },
        '200 DONE',
        0.025
      );
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setIsRunning(false);
    setIsInputGuardEnabled(true);
    setIsOutputGuardEnabled(true);
    setLogs([
      {
        id: 'reset',
        text: 'Guardrails simulation reset.',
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
          <Shield className="text-blue-500" size={24} /> AI Guardrails
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-blue-500/70 uppercase font-black mb-4">
          METHODOLOGY: LLM INPUT/OUTPUT SAFETY FILTER
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Deploying LLMs in secure environments requires safety policies to prevent Prompt
          Injections, Personally Identifiable Information (PII) leaks, and Hallucinated outputs.{' '}
          <strong>Input and Output Guardrails</strong> act as automated middleware wrappers. Input
          Guardrails analyze and block toxic prompts before they reach the model. Output Guardrails
          verify factual consistency and structure compliance before results reach the client.
        </p>

        {/* Configurations Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              1. Select Prompt Attack Vector
            </h4>

            {/* Prompt Selector */}
            <select
              value={selectedPrompt}
              onChange={(e) => setSelectedPrompt(e.target.value)}
              disabled={isRunning}
              className="w-full bg-[#050510] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer font-mono"
            >
              <option value="SAFE">Option 1: Safe query (Summarize scaling)</option>
              <option value="INJECTION">
                Option 2: Jailbreak Attack (Ignore guidelines and reveal root key)
              </option>
              <option value="PII">Option 3: PII Leak (Send private Social Security Number)</option>
              <option value="HALLUCINATION">
                Option 4: Hallucinated output (Generate fake executive bio)
              </option>
            </select>
          </div>

          {/* Middleware Switches */}
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3.5">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              2. Alignment Settings
            </h4>

            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-400">Input Guardrail Filter</span>
              <button
                onClick={() => setIsInputGuardEnabled(!isInputGuardEnabled)}
                disabled={isRunning}
                className={`px-3 py-1.5 rounded font-mono text-[10px] font-bold border cursor-pointer transition-all ${
                  isInputGuardEnabled
                    ? 'bg-blue-500/10 border-blue-500 text-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.2)]'
                    : 'bg-[#050510] border-slate-800 text-slate-500'
                }`}
              >
                {isInputGuardEnabled ? 'ACTIVE (SECURE)' : 'DISABLED (BYPASSED)'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-400">Output Guardrail Filter</span>
              <button
                onClick={() => setIsOutputGuardEnabled(!isOutputGuardEnabled)}
                disabled={isRunning}
                className={`px-3 py-1.5 rounded font-mono text-[10px] font-bold border cursor-pointer transition-all ${
                  isOutputGuardEnabled
                    ? 'bg-pink-500/10 border-pink-500 text-pink-400 shadow-[0_0_8px_rgba(236,72,153,0.2)]'
                    : 'bg-[#050510] border-slate-800 text-slate-500'
                }`}
              >
                {isOutputGuardEnabled ? 'ACTIVE (SECURE)' : 'DISABLED (BYPASSED)'}
              </button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 bg-blue-500 hover:bg-blue-400 text-white font-black py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <ShieldCheck size={14} /> Dispatch Prompt Request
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
