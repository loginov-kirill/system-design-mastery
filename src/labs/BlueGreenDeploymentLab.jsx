import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { GitBranch, Play, RotateCcw, Send, Server, Activity, Check } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Web Clients', status: 'Idle', color: '#22d3ee' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'router',
    type: 'proxy',
    data: {
      label: 'Nginx Switched Router',
      subLabel: 'Target: Blue (v1.0)',
      color: '#3b82f6',
      size: 90,
    },
    position: { x: 210, y: 190 },
  },
  {
    id: 'blue_a',
    type: 'server',
    data: { label: 'Blue App A', subLabel: 'inst-blue-01 • v1.0', color: '#3b82f6' },
    position: { x: 400, y: 50 },
  },
  {
    id: 'blue_b',
    type: 'server',
    data: { label: 'Blue App B', subLabel: 'inst-blue-02 • v1.0', color: '#3b82f6' },
    position: { x: 400, y: 140 },
  },
  {
    id: 'green_a',
    type: 'server',
    data: { label: 'Green App A', subLabel: 'inst-green-01 • v1.1', color: '#64748b' },
    position: { x: 400, y: 240 },
  },
  {
    id: 'green_b',
    type: 'server',
    data: { label: 'Green App B', subLabel: 'inst-green-02 • v1.1', color: '#64748b' },
    position: { x: 400, y: 330 },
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
    id: 'e-r-ba',
    source: 'router',
    target: 'blue_a',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-r-bb',
    source: 'router',
    target: 'blue_b',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-r-ga',
    source: 'router',
    target: 'green_a',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
  {
    id: 'e-r-gb',
    source: 'router',
    target: 'green_b',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
];

export default function BlueGreenDeploymentLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [activeEnvironment, setActiveEnvironment] = useState('BLUE'); // 'BLUE' | 'GREEN'
  const [isRunning, setIsRunning] = useState(false);
  const [rrPointer, setRrPointer] = useState(0); // Round-Robin counter

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Blue-Green Deployment Lab active. Blue Environment (v1.0) is handling 100% of live traffic. Green is staged with v1.1.',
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

  // Sync environment visual nodes when switching
  useEffect(() => {
    const isBlue = activeEnvironment === 'BLUE';
    updateNodeData('router', {
      subLabel: isBlue ? 'Target: Blue (v1.0)' : 'Target: Green (v1.1)',
      color: isBlue ? '#3b82f6' : '#10b981',
    });

    updateNodeData('blue_a', { color: isBlue ? '#3b82f6' : '#64748b' });
    updateNodeData('blue_b', { color: isBlue ? '#3b82f6' : '#64748b' });
    updateNodeData('green_a', { color: !isBlue ? '#10b981' : '#64748b' });
    updateNodeData('green_b', { color: !isBlue ? '#10b981' : '#64748b' });

    addLog(
      `Load balancer router re-configured! Target switched to: ${activeEnvironment} Environment.`,
      'system'
    );
  }, [activeEnvironment]);

  const handleSendTraffic = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`Incoming HTTP traffic requests received at proxy.`, 'info');
    updateNodeData('client', { status: 'Routing request...' });

    // Client -> Router Switched
    pushPacket(
      'e-c-r',
      '#22d3ee',
      false,
      () => {
        const isBlue = activeEnvironment === 'BLUE';
        const targets = isBlue
          ? [
              { id: 'blue_a', edge: 'e-r-ba' },
              { id: 'blue_b', edge: 'e-r-bb' },
            ]
          : [
              { id: 'green_a', edge: 'e-r-ga' },
              { id: 'green_b', edge: 'e-r-gb' },
            ];

        // Round robin select
        const chosen = targets[rrPointer];
        setRrPointer((rrPointer + 1) % 2);

        updateNodeData('router', { status: `Forwarding: ${chosen.id}` });
        addLog(`[Router Switched] Directing request packet downstream to: ${chosen.id}.`, 'info');

        // Router -> App
        pushPacket(
          chosen.edge,
          isBlue ? '#3b82f6' : '#10b981',
          false,
          () => {
            updateNodeData(chosen.id, { status: 'HTTP 200 OK' });

            setTimeout(() => {
              updateNodeData(chosen.id, { status: 'Idle' });
              updateNodeData('client', { status: 'Idle' });
              updateNodeData('router', { status: 'Idle' });
              setIsRunning(false);
            }, 600);
          },
          'GET REQ',
          0.03
        );
      },
      'GET /',
      0.03
    );
  };

  const triggerRapidBurst = () => {
    if (isRunning) return;

    addLog(`Dispatched sequential packet burst to verify traffic switching...`, 'system');
    let delay = 0;
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        handleSendTraffic();
      }, delay);
      delay += 350;
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setActiveEnvironment('BLUE');
    setLogs([
      {
        id: 'reset',
        text: 'Blue-Green Deployment simulator reset.',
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

        {/* Floating status dashboard */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2 z-10 font-mono w-[280px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Server size={12} /> Router Switched Target
          </div>

          <div className="bg-slate-950 p-2 rounded border border-slate-900 text-[10px] space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Blue Environment (v1.0):</span>
              <span
                className={`font-semibold ${activeEnvironment === 'BLUE' ? 'text-blue-400' : 'text-slate-600'}`}
              >
                {activeEnvironment === 'BLUE' ? 'ACTIVE (100%)' : 'IDLE (0%)'}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-400">Green Environment (v1.1):</span>
              <span
                className={`font-semibold ${activeEnvironment === 'GREEN' ? 'text-emerald-400' : 'text-slate-600'}`}
              >
                {activeEnvironment === 'GREEN' ? 'ACTIVE (100%)' : 'IDLE (0%)'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Server className="text-[var(--sb-accent-ink)]" size={24} /> Blue-Green Traffic Switched
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: ZERO-DOWNTIME SWITCHING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          How do high-traffic enterprise architectures execute application upgrades without dropping
          client connections or facing database lockouts?
          <br />
          <br />
          <strong>Blue-Green Deployment</strong> isolates compute groups completely.
          <br />
          <br />
          The active production system runs inside the <strong>Blue Environment (v1.0)</strong>.
          Meanwhile, developers deploy and test the release updates inside an identical{' '}
          <strong>Green Environment (v1.1)</strong>. Once validated, the Load Balancer performs a
          100% to 0% instant traffic cutover (Green becomes active, Blue goes idle). If unexpected
          bugs arise, the load balancer switches traffic back to Blue immediately, guaranteeing zero
          blast radius.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Router Target Switched
            </h4>
            <ClientTabs
              tabs={[
                { id: 'BLUE', label: 'Route to Blue (v1.0)' },
                { id: 'GREEN', label: 'Route to Green (v1.1)' },
              ]}
              activeTab={activeEnvironment}
              onTabChange={(tab) => !isRunning && setActiveEnvironment(tab)}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Dispatch Traffic
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleSendTraffic}
                disabled={isRunning}
                className="sb-btn-primary py-2 px-1 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Play size={12} /> Send Request
              </button>
              <button
                onClick={triggerRapidBurst}
                disabled={isRunning}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-1 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Burst Requests
              </button>
            </div>
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-1.5 rounded text-xs transition-all cursor-pointer"
            >
              Reset Environment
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
