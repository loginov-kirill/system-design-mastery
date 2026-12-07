import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Bomb,
  Play,
  RotateCcw,
  AlertTriangle,
  ShieldCheck,
  Cpu,
  HardDrive,
  RefreshCw,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Web Client App', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'lb',
    type: 'proxy',
    data: {
      label: 'Load Balancer',
      subLabel: 'Round-Robin Health Probe',
      color: '#10b981',
      size: 90,
    },
    position: { x: 190, y: 190 },
  },
  {
    id: 'replica_a',
    type: 'server',
    data: { label: 'Web Replica A', subLabel: 'inst-01 • Healthy', color: '#3b82f6' },
    position: { x: 380, y: 70 },
  },
  {
    id: 'replica_b',
    type: 'server',
    data: { label: 'Web Replica B', subLabel: 'inst-02 • Healthy', color: '#3b82f6' },
    position: { x: 380, y: 190 },
  },
  {
    id: 'replica_c',
    type: 'server',
    data: { label: 'Web Replica C', subLabel: 'inst-03 • Healthy', color: '#3b82f6' },
    position: { x: 380, y: 310 },
  },
  {
    id: 'chaos',
    type: 'client',
    data: { label: 'Chaos Monkey', subLabel: 'Active Disruption', color: '#f43f5e' },
    position: { x: 570, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-c-lb',
    source: 'client',
    target: 'lb',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-lb-ra',
    source: 'lb',
    target: 'replica_a',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-lb-rb',
    source: 'lb',
    target: 'replica_b',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-lb-rc',
    source: 'lb',
    target: 'replica_c',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
];

export default function ChaosMonkeyLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [replicaAUp, setReplicaAUp] = useState(true);
  const [replicaBUp, setReplicaBUp] = useState(true);
  const [replicaCUp, setReplicaCUp] = useState(true);

  const [isRunning, setIsRunning] = useState(false);
  const [rrIndex, setRrIndex] = useState(0); // Round-Robin pointer

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Chaos Monkey Active Failure Injection environment online. Launch traffic or trigger random terminations.',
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

  // Sync state changes with visually crashed overlays
  useEffect(() => {
    updateNodeData('replica_a', {
      isCrashed: !replicaAUp,
      subLabel: replicaAUp ? 'inst-01 • Healthy' : 'inst-01 • OFFLINE',
      color: replicaAUp ? '#3b82f6' : '#ef4444',
    });
  }, [replicaAUp]);

  useEffect(() => {
    updateNodeData('replica_b', {
      isCrashed: !replicaBUp,
      subLabel: replicaBUp ? 'inst-02 • Healthy' : 'inst-02 • OFFLINE',
      color: replicaBUp ? '#3b82f6' : '#ef4444',
    });
  }, [replicaBUp]);

  useEffect(() => {
    updateNodeData('replica_c', {
      isCrashed: !replicaCUp,
      subLabel: replicaCUp ? 'inst-03 • Healthy' : 'inst-03 • OFFLINE',
      color: replicaCUp ? '#3b82f6' : '#ef4444',
    });
  }, [replicaCUp]);

  // Round-robin selection of a healthy replica, or block if all dead
  const getNextHealthyReplica = () => {
    const list = [
      { id: 'replica_a', edge: 'e-lb-ra', state: replicaAUp },
      { id: 'replica_b', edge: 'e-lb-rb', state: replicaBUp },
      { id: 'replica_c', edge: 'e-lb-rc', state: replicaCUp },
    ];

    for (let i = 0; i < 3; i++) {
      const idx = (rrIndex + i) % 3;
      if (list[idx].state) {
        setRrIndex((idx + 1) % 3);
        return list[idx];
      }
    }
    return null;
  };

  const handleSendTraffic = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`Client dispatched HTTP web traffic request.`, 'info');
    updateNodeData('client', { status: 'Routing request...' });

    // Client -> Load Balancer
    pushPacket(
      'e-c-lb',
      '#22d3ee',
      false,
      () => {
        updateNodeData('lb', { status: 'Selecting replica...' });

        const target = getNextHealthyReplica();

        if (target) {
          addLog(
            `[Load Balancer] Server checks OK. Routing to healthy replica: ${target.id === 'replica_a' ? 'inst-01' : target.id === 'replica_b' ? 'inst-02' : 'inst-03'}.`,
            'success'
          );
          updateNodeData('lb', {
            status: `Forwarding: ${target.id === 'replica_a' ? 'inst-01' : target.id === 'replica_b' ? 'inst-02' : 'inst-03'}`,
          });

          // LB -> target Replica
          pushPacket(
            target.edge,
            '#10b981',
            false,
            () => {
              updateNodeData(target.id, { status: 'HTTP 200 OK' });
              setTimeout(() => {
                updateNodeData(target.id, { status: 'Idle' });
                updateNodeData('client', { status: 'Idle' });
                updateNodeData('lb', { status: 'Idle' });
                setIsRunning(false);
              }, 600);
            },
            'GET REQUEST',
            0.03
          );
        } else {
          // All replicas down!
          addLog(
            `[CRITICAL] Load Balancer: All replicas are DOWN. No healthy upstream targets available. returning 502!`,
            'error'
          );
          updateNodeData('lb', { status: 'HTTP 502 GATEWAY ERROR' });

          // Bounce back packet as red error
          pushPacket(
            'e-c-lb',
            '#f43f5e',
            true,
            () => {
              updateNodeData('client', { status: 'HTTP 502 Error' });
              setTimeout(() => {
                updateNodeData('client', { status: 'Idle' });
                updateNodeData('lb', { status: 'Idle' });
                setIsRunning(false);
              }, 800);
            },
            '502 ERROR',
            0.03
          );
        }
      },
      'GET /',
      0.03
    );
  };

  // Chaos Monkey triggers a random termination!
  const triggerChaosAttack = () => {
    if (isRunning) return;
    setIsRunning(true);

    const activeList = [];
    if (replicaAUp) activeList.push('replica_a');
    if (replicaBUp) activeList.push('replica_b');
    if (replicaCUp) activeList.push('replica_c');

    if (activeList.length === 0) {
      addLog(
        `Chaos Monkey: No active replicas left to attack. Everything is already broken!`,
        'warn'
      );
      setIsRunning(false);
      return;
    }

    const randomTarget = activeList[Math.floor(Math.random() * activeList.length)];
    const targetLabel =
      randomTarget === 'replica_a'
        ? 'inst-01'
        : randomTarget === 'replica_b'
          ? 'inst-02'
          : 'inst-03';

    addLog(
      `[CHAOS MONKEY] Disruptor targeted container instance: ${targetLabel}. Executing SIGKILL termination!`,
      'error'
    );
    updateNodeData('chaos', { status: `Killing ${targetLabel}!` });

    // Simulate laser/strike visually with a quick custom animation!
    // Since there are no visual edges from Chaos node, let's trigger it after timeout
    setTimeout(() => {
      if (randomTarget === 'replica_a') setReplicaAUp(false);
      if (randomTarget === 'replica_b') setReplicaBUp(false);
      if (randomTarget === 'replica_c') setReplicaCUp(false);

      addLog(`[CHAOS MONKEY] Instance ${targetLabel} has been terminated.`, 'error');
      updateNodeData('chaos', { status: 'Mission complete' });

      setTimeout(() => {
        updateNodeData('chaos', { status: 'Idle' });
        setIsRunning(false);
      }, 800);
    }, 1000);
  };

  // Auto-healing recreates instances
  const triggerAutoHealing = () => {
    if (isRunning) return;
    setIsRunning(true);

    const brokenList = [];
    if (!replicaAUp) brokenList.push('replica_a');
    if (!replicaBUp) brokenList.push('replica_b');
    if (!replicaCUp) brokenList.push('replica_c');

    if (brokenList.length === 0) {
      addLog(
        `Auto-Scaling Group (ASG): All replicas are currently healthy. No healing required.`,
        'success'
      );
      setIsRunning(false);
      return;
    }

    addLog(
      `[ASG] Launch probe detected degraded replica count. Launching new container replica.`,
      'system'
    );

    setTimeout(() => {
      // Heal all broken replicas
      setReplicaAUp(true);
      setReplicaBUp(true);
      setReplicaCUp(true);
      addLog(
        `[ASG] Node auto-healing completed. Rebuilt replacement instances. Cluster state RESTORED.`,
        'success'
      );
      setIsRunning(false);
    }, 1500);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setReplicaAUp(true);
    setReplicaBUp(true);
    setReplicaCUp(true);
    setLogs([
      {
        id: 'reset',
        text: 'Chaos Monkey environment reset.',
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

        {/* Live health status indicators */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1 z-10 font-mono">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            ASG Cluster Health
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-slate-400">inst-01:</span>
            <span className={replicaAUp ? 'text-emerald-400 font-bold' : 'text-rose-500 font-bold'}>
              {replicaAUp ? 'ACTIVE' : 'TERMINATED'}
            </span>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-slate-400">inst-02:</span>
            <span className={replicaBUp ? 'text-emerald-400 font-bold' : 'text-rose-500 font-bold'}>
              {replicaBUp ? 'ACTIVE' : 'TERMINATED'}
            </span>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-slate-400">inst-03:</span>
            <span className={replicaCUp ? 'text-emerald-400 font-bold' : 'text-rose-500 font-bold'}>
              {replicaCUp ? 'ACTIVE' : 'TERMINATED'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Bomb className="text-[var(--sb-accent-ink)]" size={24} /> Chaos Monkey
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: ACTIVE FAILURE INJECTION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          How do we guarantee that our high-availability microservices can survive real-world
          container crashes and network partitions?
          <br />
          <br />
          The industry-standard approach is <strong>Active Chaos Engineering</strong> (e.g. Netflix
          Chaos Monkey). By deliberately terminating server instances and microservice replicas
          randomly in production, we pressure-test our <strong>Load Balancers</strong> (to verify
          they remove dead nodes instantly via health checks) and our{' '}
          <strong>Auto-Scaling Groups</strong> (to ensure they automatically spin up replacement
          nodes without human intervention).
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Chaos Operations
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={triggerChaosAttack}
                disabled={isRunning}
                className="bg-red-500 hover:bg-red-400 text-white font-bold py-2 px-1 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Bomb size={12} /> Inject Outage
              </button>

              <button
                onClick={triggerAutoHealing}
                disabled={isRunning}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-1 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <RefreshCw size={12} className="animate-spin" style={{ animationDuration: '3s' }} />{' '}
                ASG Heal Pool
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Test Resiliency
            </h4>
            <button
              onClick={handleSendTraffic}
              disabled={isRunning}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Route HTTP Web Traffic
            </button>
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-1.5 rounded text-xs transition-all cursor-pointer"
            >
              Reset Sim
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
