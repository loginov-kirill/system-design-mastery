import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  RotateCw,
  Play,
  RotateCcw,
  AlertTriangle,
  Cpu,
  HardDrive,
  RefreshCw,
  Server,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Web Clients', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'lb',
    type: 'proxy',
    data: {
      label: 'Connection Drainer LB',
      subLabel: '3 Nodes Active',
      color: '#10b981',
      size: 90,
    },
    position: { x: 210, y: 190 },
  },
  {
    id: 'repl_1',
    type: 'server',
    data: { label: 'App Replica 1', subLabel: 'inst-01 • v1.0', color: '#3b82f6' },
    position: { x: 400, y: 60 },
  },
  {
    id: 'repl_2',
    type: 'server',
    data: { label: 'App Replica 2', subLabel: 'inst-02 • v1.0', color: '#3b82f6' },
    position: { x: 400, y: 190 },
  },
  {
    id: 'repl_3',
    type: 'server',
    data: { label: 'App Replica 3', subLabel: 'inst-03 • v1.0', color: '#3b82f6' },
    position: { x: 400, y: 320 },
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
    id: 'e-lb-r1',
    source: 'lb',
    target: 'repl_1',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-lb-r2',
    source: 'lb',
    target: 'repl_2',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-lb-r3',
    source: 'lb',
    target: 'repl_3',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
];

export default function RollingDeploymentLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [isRunning, setIsRunning] = useState(false);
  const [rollingProgress, setRollingProgress] = useState(0); // 0 to 100
  const [replicaStates, setReplicaStates] = useState({ r1: 'v1.0', r2: 'v1.0', r3: 'v1.0' });
  const [activeTrafficIndex, setActiveTrafficIndex] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Rolling Deployment Node Progression Lab ready. Click Trigger Rolling Update to step through replicas sequentially.',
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

  // Sync node labels and colors dynamically as they update in the rolling loops
  useEffect(() => {
    const syncReplicaNode = (id, stateKey, instName) => {
      const state = replicaStates[stateKey];
      let color = '#3b82f6';
      let subLabel = `${instName} • v1.0`;

      if (state === 'v1.1') {
        color = '#10b981';
        subLabel = `${instName} • v1.1`;
      } else if (state === 'UPDATING') {
        color = '#f59e0b';
        subLabel = `${instName} • UPDATING...`;
      }

      updateNodeData(id, { color, subLabel });
    };

    syncReplicaNode('repl_1', 'r1', 'inst-01');
    syncReplicaNode('repl_2', 'r2', 'inst-02');
    syncReplicaNode('repl_3', 'r3', 'inst-03');
  }, [replicaStates]);

  const triggerRollingUpdate = () => {
    if (isRunning) return;
    setIsRunning(true);
    setRollingProgress(0);

    addLog(`Initiating Rolling Node Progression (k8s replica set model)...`, 'read');
    updateNodeData('lb', { status: 'Draining inst-01...' });

    // Step 1: Update Replica 1
    setTimeout(() => {
      setReplicaStates((prev) => ({ ...prev, r1: 'UPDATING' }));
      addLog(`[ASG Rolling] Draining active connection pool from inst-01. Taking offline.`, 'warn');

      setTimeout(() => {
        setReplicaStates((prev) => ({ ...prev, r1: 'v1.1' }));
        setRollingProgress(33);
        addLog(
          `[ASG Rolling] inst-01 upgraded to v1.1. Health probe passed. Registering back into LB.`,
          'success'
        );
        updateNodeData('lb', { status: 'Draining inst-02...' });

        // Step 2: Update Replica 2
        setTimeout(() => {
          setReplicaStates((prev) => ({ ...prev, r2: 'UPDATING' }));
          addLog(
            `[ASG Rolling] Draining active connection pool from inst-02. Taking offline.`,
            'warn'
          );

          setTimeout(() => {
            setReplicaStates((prev) => ({ ...prev, r2: 'v1.1' }));
            setRollingProgress(66);
            addLog(
              `[ASG Rolling] inst-02 upgraded to v1.1. Health probe passed. Registering back into LB.`,
              'success'
            );
            updateNodeData('lb', { status: 'Draining inst-03...' });

            // Step 3: Update Replica 3
            setTimeout(() => {
              setReplicaStates((prev) => ({ ...prev, r3: 'UPDATING' }));
              addLog(
                `[ASG Rolling] Draining active connection pool from inst-03. Taking offline.`,
                'warn'
              );

              setTimeout(() => {
                setReplicaStates((prev) => ({ ...prev, r3: 'v1.1' }));
                setRollingProgress(100);
                addLog(
                  `[ASG Rolling] inst-03 upgraded to v1.1. Health probe passed. Rolling progression COMPLETE.`,
                  'success'
                );
                updateNodeData('lb', { status: '3 Nodes Active (v1.1)' });
                setIsRunning(false);
              }, 1200);
            }, 1000);
          }, 1200);
        }, 1000);
      }, 1200);
    }, 1000);
  };

  const handleSendTraffic = () => {
    // Determine which node is currently healthy/available to take traffic
    const availableTargets = [];
    if (replicaStates.r1 !== 'UPDATING')
      availableTargets.push({
        id: 'repl_1',
        edge: 'e-lb-r1',
        color: replicaStates.r1 === 'v1.1' ? '#10b981' : '#3b82f6',
      });
    if (replicaStates.r2 !== 'UPDATING')
      availableTargets.push({
        id: 'repl_2',
        edge: 'e-lb-r2',
        color: replicaStates.r2 === 'v1.1' ? '#10b981' : '#3b82f6',
      });
    if (replicaStates.r3 !== 'UPDATING')
      availableTargets.push({
        id: 'repl_3',
        edge: 'e-lb-r3',
        color: replicaStates.r3 === 'v1.1' ? '#10b981' : '#3b82f6',
      });

    if (availableTargets.length === 0) {
      addLog(`[LB Error] No replicas available to route traffic!`, 'error');
      return;
    }

    const chosen = availableTargets[Math.floor(Math.random() * availableTargets.length)];
    addLog(`LB directed client request to healthy replica: ${chosen.id}.`, 'info');

    pushPacket(
      'e-c-lb',
      '#22d3ee',
      false,
      () => {
        pushPacket(
          chosen.edge,
          chosen.color,
          false,
          () => {
            updateNodeData(chosen.id, { status: 'HTTP 200 OK' });
            setTimeout(() => {
              updateNodeData(chosen.id, { status: 'Idle' });
            }, 500);
          },
          'GET REQ',
          0.035
        );
      },
      'GET /',
      0.035
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setRollingProgress(0);
    setReplicaStates({ r1: 'v1.0', r2: 'v1.0', r3: 'v1.0' });
    setLogs([
      {
        id: 'reset',
        text: 'Rolling deployment simulator reset.',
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

        {/* Floating rolling progress view */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[280px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <RefreshCw size={12} className={isRunning ? 'animate-spin' : ''} /> Rolling Progress
            Monitor
          </div>

          <div className="space-y-2 text-[10px] font-mono">
            <div className="flex justify-between font-bold">
              <span>Overall Progress:</span>
              <span className="text-[var(--sb-accent-ink)]">{rollingProgress}%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-950 border border-slate-900 rounded overflow-hidden">
              <div
                style={{ width: `${rollingProgress}%` }}
                className="h-full bg-[var(--sb-accent)] transition-all duration-500"
              />
            </div>

            <div className="space-y-1 pt-1.5 border-t border-slate-900 mt-1">
              <div className="flex justify-between">
                <span>Replica inst-01:</span>
                <span
                  className={
                    replicaStates.r1 === 'v1.1'
                      ? 'text-emerald-400 font-bold'
                      : replicaStates.r1 === 'UPDATING'
                        ? 'text-yellow-400 font-bold animate-pulse'
                        : 'text-blue-400 font-bold'
                  }
                >
                  {replicaStates.r1}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Replica inst-02:</span>
                <span
                  className={
                    replicaStates.r2 === 'v1.1'
                      ? 'text-emerald-400 font-bold'
                      : replicaStates.r2 === 'UPDATING'
                        ? 'text-yellow-400 font-bold animate-pulse'
                        : 'text-blue-400 font-bold'
                  }
                >
                  {replicaStates.r2}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Replica inst-03:</span>
                <span
                  className={
                    replicaStates.r3 === 'v1.1'
                      ? 'text-emerald-400 font-bold'
                      : replicaStates.r3 === 'UPDATING'
                        ? 'text-yellow-400 font-bold animate-pulse'
                        : 'text-blue-400 font-bold'
                  }
                >
                  {replicaStates.r3}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <RotateCw className="text-[var(--sb-accent-ink)]" size={24} /> Rolling Deployment
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: SEQUENTIAL NODE UPGRADE
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          How do standard container orchestration clusters (like Kubernetes ReplicaSets) safely roll
          out code updates while keeping the application fully available under live load?
          <br />
          <br />
          The <strong>Rolling Deployment</strong> pattern upgrades container replicas sequentially
          one-by-one (or in batch steps configured via `maxSurge` and `maxUnavailable`).
          <br />
          <br />
          The cluster controller drains active connections from the first target replica (inst-01),
          takes it offline, updates it to v1.1, executes its health check probes, and returns it to
          active load balancer service. It then proceeds to upgraded inst-02, and finally inst-03.
          This preserves client uptime without requiring duplicated infrastructure budgets.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Update Parameters
            </h4>
            <div className="text-[10px] font-mono text-slate-400 leading-normal space-y-1">
              <div>
                Max Surge: <strong>1 (allows 1 extra container)</strong>
              </div>
              <div>
                Max Unavailable: <strong>1 (1 node down at a time)</strong>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={triggerRollingUpdate}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Play size={12} /> Trigger Rolling Update
            </button>
            <button
              onClick={handleSendTraffic}
              className="px-4 border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2.5 rounded text-xs transition-all cursor-pointer"
            >
              Test Live Traffic
            </button>
          </div>
          <button
            onClick={handleReset}
            className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-1.5 rounded text-xs transition-all cursor-pointer"
          >
            Reset Environment
          </button>
        </div>

        {/* Live Event Logging */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />
        </div>
      </div>
    </div>
  );
}
