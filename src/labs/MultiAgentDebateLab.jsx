import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Play,
  RotateCcw,
  AlertTriangle,
  ShieldAlert,
  Cpu,
  Heart,
  Check,
  Users,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'User Terminal', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 190 },
  },
  {
    id: 'agent_tech',
    type: 'server',
    data: { label: 'Tech Lead Agent', subLabel: 'Focus: Performance', color: '#3b82f6' },
    position: { x: 260, y: 70 },
  },
  {
    id: 'agent_cfo',
    type: 'server',
    data: { label: 'CFO Agent', subLabel: 'Focus: Cloud Costs', color: '#f59e0b' },
    position: { x: 260, y: 310 },
  },
  {
    id: 'agent_ciso',
    type: 'server',
    data: { label: 'CISO Agent', subLabel: 'Focus: Sec & Compliance', color: '#6366f1' },
    position: { x: 490, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-c-tech',
    source: 'client',
    target: 'agent_tech',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-t-ciso',
    source: 'agent_tech',
    target: 'agent_ciso',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-ciso-cfo',
    source: 'agent_ciso',
    target: 'agent_cfo',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-cfo-tech',
    source: 'agent_cfo',
    target: 'agent_tech',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
];

export default function MultiAgentDebateLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [topic, setTopic] = useState('DATABASE_MIGRATION'); // 'DATABASE_MIGRATION' | 'MONOLITH_MICRO'
  const [isRunning, setIsRunning] = useState(false);
  const [debateRounds, setDebateRounds] = useState([]);
  const [activeRound, setActiveRound] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Multi-Agent Debate and Consensus loop loaded. Choose a topic and initiate the debate.',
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

  const getTopicPrompt = () => {
    if (topic === 'DATABASE_MIGRATION')
      return 'Should we migrate core platform databases to a managed Serverless cloud DB?';
    return 'Should we immediately break down our core monolith into 20 microservices?';
  };

  const startDebateSim = () => {
    if (isRunning) return;
    setIsRunning(true);
    setDebateRounds([]);
    setActiveRound(1);

    addLog(`Initiating multi-agent debate session: "${getTopicPrompt()}"`, 'read');
    updateNodeData('client', { status: 'Awaiting debate...' });

    // Client -> Tech Lead
    pushPacket(
      'e-c-tech',
      '#22d3ee',
      false,
      () => {
        runRound(1);
      },
      'PROMPT',
      0.025
    );
  };

  const runRound = (round) => {
    addLog(`[Round ${round}] Executing perspective generation...`, 'system');

    // Tech Lead speaking
    updateNodeData('agent_tech', { status: 'Speaking...' });
    let techArg = '';
    let cfoArg = '';
    let cisoArg = '';
    let consensus = '';

    if (topic === 'DATABASE_MIGRATION') {
      if (round === 1) {
        techArg = 'YES. Serverless eliminates database patching & partition auto-scaling overhead.';
        cfoArg =
          'NO. Idle compute is cheap, but un-indexed random bursts will spike monthly costs.';
        cisoArg =
          'HOLD. Managed DB streamlines data backups, but introduces multi-tenant access hazards.';
      } else {
        techArg =
          'REFINED: We will deploy Redis write-behind caching to throttle downstream DB query counts.';
        cfoArg = 'APPROVED: Caching keeps cloud costs predictable. Under budget thresholds.';
        cisoArg =
          "APPROVED: Let's enforce TLS, column-level KMS encryption, and IAM VPC endpoints.";
        consensus = 'Consensus: Migrate to serverless DB with Redis cache & VPC endpoints.';
      }
    } else {
      // MONOLITH vs MICRO
      if (round === 1) {
        techArg = 'YES. Microservices unlock isolated deploys and clean domain bounding.';
        cfoArg = 'NO. Running 20 clusters increases cross-network egress transit costs.';
        cisoArg =
          'HOLD. Dispersing endpoints broadens compliance surface area and security audits.';
      } else {
        techArg =
          "REFINED: Let's do a Modular Monolith inside a single cluster. Clean boundaries, low egress.";
        cfoArg = 'APPROVED: Low compute overhead, no cross-network egress egress billing.';
        cisoArg = 'APPROVED: Single cluster makes security hardening and logging straightforward.';
        consensus = 'Consensus: Reject microservices; implement Modular Monolith.';
      }
    }

    setTimeout(() => {
      addLog(`[Tech Lead] ${techArg}`, 'info');
      updateNodeData('agent_tech', { status: 'Idle' });

      // CISO speaking (cross edge)
      updateNodeData('agent_ciso', { status: 'Speaking...' });
      pushPacket(
        'e-t-ciso',
        '#3b82f6',
        false,
        () => {
          addLog(`[CISO] ${cisoArg}`, 'info');
          updateNodeData('agent_ciso', { status: 'Idle' });

          // CFO speaking (cross edge)
          updateNodeData('agent_cfo', { status: 'Speaking...' });
          pushPacket(
            'e-ciso-cfo',
            '#6366f1',
            false,
            () => {
              addLog(`[CFO] ${cfoArg}`, 'info');
              updateNodeData('agent_cfo', { status: 'Idle' });

              // Cross back to Tech Lead to evaluate consensus
              pushPacket(
                'e-cfo-tech',
                '#f59e0b',
                false,
                () => {
                  if (round === 1) {
                    const roundData = {
                      title: 'Round 1: Open Perspectives',
                      tech: techArg,
                      cfo: cfoArg,
                      ciso: cisoArg,
                      consensus: null,
                    };
                    setDebateRounds((prev) => [...prev, roundData]);
                    setActiveRound(2);
                    runRound(2);
                  } else {
                    const roundData = {
                      title: 'Round 2: Consensus Achieved',
                      tech: techArg,
                      cfo: cfoArg,
                      ciso: cisoArg,
                      consensus: consensus,
                    };
                    setDebateRounds((prev) => [...prev, roundData]);
                    addLog(`[Debate Engine] Consensus successfully reached in Round 2!`, 'success');

                    // Success back to client
                    pushPacket(
                      'e-c-tech',
                      '#10b981',
                      true,
                      () => {
                        updateNodeData('client', { status: 'Consensus Achieved!' });
                        setIsRunning(false);
                      },
                      'CONSENSUS',
                      0.025
                    );
                  }
                },
                'EVALUATING',
                0.03
              );
            },
            'SECURITY_PROBE',
            0.03
          );
        },
        'TECH_PROBE',
        0.03
      );
    }, 800);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setDebateRounds([]);
    setActiveRound(0);
    setLogs([
      {
        id: 'reset',
        text: 'Debate simulator reset.',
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

        {/* Floating debate round transcript viewer */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[320px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Users size={12} className={isRunning ? 'animate-pulse' : ''} /> Debate Transcript &
            Agreements
          </div>

          <div className="space-y-2.5 max-h-[160px] overflow-y-auto custom-scrollbar font-mono text-[9px] leading-normal">
            {debateRounds.length === 0 ? (
              <span className="text-slate-600 italic block py-4 text-center">
                No active debate rounds initiated.
              </span>
            ) : (
              debateRounds.map((r, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950 p-2.5 rounded border border-slate-800 space-y-1.5"
                >
                  <span className="text-[var(--sb-accent-ink)] font-bold block border-b border-slate-900 pb-1 uppercase">
                    {r.title}
                  </span>
                  <div className="space-y-1">
                    <div>
                      <strong className="text-blue-400">Tech Lead:</strong> {r.tech}
                    </div>
                    <div>
                      <strong className="text-pink-500">CISO:</strong> {r.ciso}
                    </div>
                    <div>
                      <strong className="text-yellow-400">CFO:</strong> {r.cfo}
                    </div>
                    {r.consensus && (
                      <div className="mt-1.5 pt-1.5 border-t border-dashed border-slate-800 text-emerald-400 font-semibold">
                        {r.consensus}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Users className="text-[var(--sb-accent-ink)]" size={24} /> Multi-Agent Debate
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: DEBATE & CONSENSUS LOOPS
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Single-agent queries often suffer from domain bias or logical hallucinations. The{' '}
          <strong>Multi-Agent Debate and Consensus Loop</strong> leverages collective intelligence
          to forge aligned conclusions.
          <br />
          <br />
          Multiple specialized agents (e.g., <strong>Tech Lead</strong>, <strong>CISO</strong>,{' '}
          <strong>CFO</strong>) represent orthogonal goals. During sequential rounds, they debate
          from their unique perspective, review other agents' arguments, and dynamically adjust
          their own reasoning. The debate converges automatically into a consensus-driven final
          architecture decision.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Select Debate Topic
            </h4>
            <ClientTabs
              tabs={[
                { id: 'DATABASE_MIGRATION', label: 'Serverless Cloud DB' },
                { id: 'MONOLITH_MICRO', label: 'Break Monolith' },
              ]}
              activeTab={topic}
              onTabChange={(tab) => !isRunning && setTopic(tab)}
            />
            <div className="sb-canvas p-2.5 border border-slate-800 rounded font-mono text-[10px] text-slate-400 leading-relaxed">
              <strong>Question:</strong> {getTopicPrompt()}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={startDebateSim}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Begin Debate Loop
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
