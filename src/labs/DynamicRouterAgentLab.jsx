import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Brain,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  HelpCircle,
  Code,
  DollarSign,
  Database,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'User Terminal', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'router',
    type: 'proxy',
    data: {
      label: 'Dynamic Router Agent',
      subLabel: 'Semantic Intent Classifier',
      color: '#10b981',
      size: 100,
    },
    position: { x: 240, y: 190 },
  },
  {
    id: 'coder',
    type: 'server',
    data: {
      label: 'Coder Agent',
      subLabel: 'Domain specialist',
      color: '#3b82f6',
      icon: <Code size={20} />,
    },
    position: { x: 480, y: 70 },
  },
  {
    id: 'fintech',
    type: 'server',
    data: {
      label: 'Finance Agent',
      subLabel: 'Domain specialist',
      color: '#f59e0b',
      icon: <DollarSign size={20} />,
    },
    position: { x: 480, y: 190 },
  },
  {
    id: 'db_agent',
    type: 'server',
    data: {
      label: 'DB Query Agent',
      subLabel: 'Domain specialist',
      color: '#ec4899',
      icon: <Database size={20} />,
    },
    position: { x: 480, y: 310 },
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
    id: 'e-r-co',
    source: 'router',
    target: 'coder',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-r-f',
    source: 'router',
    target: 'fintech',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-r-d',
    source: 'router',
    target: 'db_agent',
    type: 'packetEdge',
    data: { color: '#ec4899', packets: [] },
  },
];

export default function DynamicRouterAgentLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [selectedPrompt, setSelectedPrompt] = useState('CODE'); // 'CODE' | 'FINANCE' | 'DATABASE'
  const [isRunning, setIsRunning] = useState(false);
  const [confidenceScores, setConfidenceScores] = useState({ coder: 0, finance: 0, db: 0 });

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Dynamic Router Agent Lab loaded. Dispatch prompts to witness real-time semantic query classification & specialized routing.',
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

  const getPromptText = () => {
    if (selectedPrompt === 'CODE') return 'Write a fast Python script to scrape HTML logs.';
    if (selectedPrompt === 'FINANCE') return 'Forecast our Q3 AWS server cloud bill margins.';
    return 'Query all users who logged in from Tokyo database.';
  };

  const handleRouteQuery = () => {
    if (isRunning) return;
    setIsRunning(true);
    setConfidenceScores({ coder: 0, finance: 0, db: 0 });

    const promptText = getPromptText();
    addLog(`User submitted prompt: "${promptText}"`, 'read');
    updateNodeData('client', { status: 'Dispatched query...' });

    // Client -> Router
    pushPacket(
      'e-c-r',
      '#22d3ee',
      false,
      () => {
        updateNodeData('router', { status: 'Classifying intent...' });
        addLog(`[Router Agent] Analyzing query embeddings & lexical structure...`, 'system');

        setTimeout(() => {
          let scores = { coder: 1, finance: 5, db: 4 };
          let targetAgent = '';
          let targetEdge = '';
          let color = '#3b82f6';

          if (selectedPrompt === 'CODE') {
            scores = { coder: 98, finance: 1, db: 1 };
            targetAgent = 'coder';
            targetEdge = 'e-r-co';
            color = '#3b82f6';
          } else if (selectedPrompt === 'FINANCE') {
            scores = { coder: 2, finance: 95, db: 3 };
            targetAgent = 'fintech';
            targetEdge = 'e-r-f';
            color = '#f59e0b';
          } else {
            scores = { coder: 4, finance: 1, db: 95 };
            targetAgent = 'db_agent';
            targetEdge = 'e-r-d';
            color = '#ec4899';
          }

          setConfidenceScores(scores);
          addLog(
            `[Router Agent] Classification complete! Scores -> Coder: ${scores.coder}%, Finance: ${scores.finance}%, DB: ${scores.db}%`,
            'success'
          );
          updateNodeData('router', { status: `Routed to ${targetAgent}` });

          // Forward to the specialized agent
          pushPacket(
            targetEdge,
            color,
            false,
            () => {
              updateNodeData(targetAgent, { status: 'Synthesizing response...' });
              addLog(
                `[${targetAgent === 'coder' ? 'Coder Agent' : targetAgent === 'fintech' ? 'Finance Agent' : 'DB Agent'}] Processing domain logic...`,
                'info'
              );

              setTimeout(() => {
                addLog(
                  `[${targetAgent === 'coder' ? 'Coder Agent' : targetAgent === 'fintech' ? 'Finance Agent' : 'DB Agent'}] Task complete. Sending structured payload back to client.`,
                  'success'
                );
                updateNodeData(targetAgent, { status: 'Idle' });
                updateNodeData('client', { status: 'Received answer!' });
                updateNodeData('router', { status: 'Idle' });
                setIsRunning(false);
              }, 1200);
            },
            'specialist_task',
            0.025
          );
        }, 1200);
      },
      'USER_PROMPT',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setConfidenceScores({ coder: 0, finance: 0, db: 0 });
    setLogs([
      {
        id: 'reset',
        text: 'Dynamic Router Agent environment reset.',
        type: 'system',
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
    setIsRunning(false);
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
          fitViewOptions={{ padding: 0.15 }}
          className="bg-[#050510]"
          nodesDraggable={true}
          zoomOnScroll={true}
          panOnDrag={true}
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>

        {/* Live classifier confidence overlay */}
        <div className="absolute top-4 left-4 bg-[#0a0f1e]/95 border border-cyan-500/20 rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[280px]">
          <div className="text-cyan-400 font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Sparkles size={12} /> Semantic Router Confidence
          </div>

          <div className="space-y-1.5 text-[10px]">
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Coder Specialist:</span>
                <span className="text-blue-400 font-bold">{confidenceScores.coder}%</span>
              </div>
              <div className="w-full h-1 bg-slate-900 rounded-sm">
                <div
                  style={{ width: `${confidenceScores.coder}%` }}
                  className="h-full bg-blue-500 transition-all duration-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Finance Specialist:</span>
                <span className="text-yellow-400 font-bold">{confidenceScores.finance}%</span>
              </div>
              <div className="w-full h-1 bg-slate-900 rounded-sm">
                <div
                  style={{ width: `${confidenceScores.finance}%` }}
                  className="h-full bg-yellow-500 transition-all duration-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">DB Schema Specialist:</span>
                <span className="text-pink-500 font-bold">{confidenceScores.db}%</span>
              </div>
              <div className="w-full h-1 bg-slate-900 rounded-sm">
                <div
                  style={{ width: `${confidenceScores.db}%` }}
                  className="h-full bg-pink-500 transition-all duration-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Brain className="text-cyan-400 animate-pulse" size={24} /> Router Agent
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: DYNAMIC ROUTER AGENT
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          In advanced multi-agent orchestrations, generic Large Language Models (LLMs) often
          struggle when tasked with diverse, domain-heavy problems.
          <br />
          <br />
          The <strong>Dynamic Router Agent Pattern</strong> solves this. It acts as an intelligent
          semantic dispatcher. When a prompt arrives, the Router runs classification (lexical or
          vector-similarity matching) to dynamically identify the specialized domain agent (e.g.
          Coder, Accountant, SQL Writer) best suited for the query, routing the prompt instantly
          with maximum confidence.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              1. Choose User Prompt
            </h4>
            <div className="space-y-2">
              <ClientTabs
                tabs={[
                  { id: 'CODE', label: 'Code Prompt' },
                  { id: 'FINANCE', label: 'Finance Prompt' },
                ]}
                activeTab={selectedPrompt}
                onTabChange={(tab) => !isRunning && setSelectedPrompt(tab)}
              />
              <ClientTabs
                tabs={[{ id: 'DATABASE', label: 'Database Prompt' }]}
                activeTab={selectedPrompt}
                onTabChange={(tab) => !isRunning && setSelectedPrompt(tab)}
              />
            </div>

            <div className="bg-[#050510] p-2.5 border border-slate-800 rounded font-mono text-[10px] text-slate-400 select-none overflow-x-auto whitespace-pre leading-relaxed">
              {getPromptText()}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleRouteQuery}
              disabled={isRunning}
              className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send size={12} /> Dispatch Router Agent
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
