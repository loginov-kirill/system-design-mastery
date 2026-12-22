import React, { useState } from 'react';
import ReactFlow, { Background, Controls, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { Globe, Play, Pause, RotateCcw, Gauge } from 'lucide-react';
import { usePacketSimulation } from '../hooks/usePacketSimulation';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { status: 'Waiting...', subLabel: 'No IP yet' },
    position: { x: 50, y: 200 },
  },
  {
    id: 'dns',
    type: 'proxy',
    data: { label: 'DNS', subLabel: '8.8.8.8', color: '#a855f7', icon: <Globe size={20} /> },
    position: { x: 350, y: 50 },
  },
  {
    id: 'server',
    type: 'server',
    data: { label: 'Web Server', subLabel: '104.21.5.12', color: '#3b82f6', showSpecs: false },
    position: { x: 350, y: 320 },
  },
];

const initialEdges = [
  {
    id: 'e-c-d',
    source: 'client',
    target: 'dns',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-c-s',
    source: 'client',
    target: 'server',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
];

export default function DnsLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [simulationState, setSimulationState] = useState('idle');

  const {
    pushPacket,
    schedule,
    resetPackets,
    isPaused,
    setPaused,
    speedMultiplier,
    setSpeedMultiplier,
  } = usePacketSimulation(setEdges);

  const updateClientData = (newData) => {
    setNodes((nds) =>
      nds.map((n) => (n.id === 'client' ? { ...n, data: { ...n.data, ...newData } } : n))
    );
  };

  const isRunning = simulationState !== 'idle' && simulationState !== 'done';

  const startSimulation = () => {
    if (isRunning) return;

    resetPackets();
    updateClientData({ status: 'example.com', subLabel: 'No IP yet' });
    setSimulationState('dns-req');

    // 1. DNS Request
    pushPacket({
      id: 'p1',
      edgeId: 'e-c-d',
      reverse: false,
      label: 'Where is example.com?',
      onComplete: () => {
        setSimulationState('dns-res');
        // 2. DNS Response
        schedule(() => {
          pushPacket({
            id: 'p2',
            edgeId: 'e-c-d',
            reverse: true,
            label: '104.21.5.12',
            onComplete: () => {
              updateClientData({ subLabel: 'IP: 104.21.5.12' });
              setSimulationState('http-req');

              // 3. HTTP Request
              schedule(() => {
                pushPacket({
                  id: 'p3',
                  edgeId: 'e-c-s',
                  reverse: false,
                  label: 'GET / HTTP/1.1',
                  onComplete: () => {
                    setSimulationState('http-res');

                    // 4. HTTP Response
                    schedule(() => {
                      pushPacket({
                        id: 'p4',
                        edgeId: 'e-c-s',
                        reverse: true,
                        color: '#10b981',
                        label: '200 OK (HTML)',
                        onComplete: () => {
                          setSimulationState('done');
                          updateClientData({ status: 'Website Loaded!' });
                        },
                      });
                    }, 400);
                  },
                });
              }, 600);
            },
          });
        }, 400);
      },
    });
  };

  const resetSimulation = () => {
    resetPackets();
    setSimulationState('idle');
    updateClientData({ status: 'Waiting...', subLabel: 'No IP yet' });
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      {/* Interactive Canvas Area */}
      <div className="relative order-1 h-[42vh] shrink-0 md:flex-1 md:h-full border-b md:border-b-0 border-[var(--sb-border)]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={SharedNodeTypes}
          edgeTypes={SharedEdgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={{ padding: 0.25 }}
          className="sb-canvas"
          nodesDraggable={false}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
          <Controls showInteractive={false} position="top-left" />
        </ReactFlow>
      </div>

      {/* Educational Info Panel */}
      <div className="w-full md:w-[420px] lg:w-[450px] bg-[var(--sb-panel)] md:border-l border-[var(--sb-border)] p-5 md:p-6 flex flex-col order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar">
        <h1 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Globe className="text-purple-400 shrink-0" size={24} /> DNS &amp; Networking
        </h1>
        <p className="text-[11px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-bold mb-4">
          CONCEPT: DOMAIN NAME SYSTEM
        </p>

        <p className="text-sm text-slate-300 mb-5 leading-relaxed">
          Before a browser can connect to a server, it needs an IP address. The Domain Name System
          (DNS) translates human-readable domains into machine IP addresses.
        </p>

        {/* Run controls sit right under the intro so they are on screen without scrolling, phones included */}
        <div className="mb-5 space-y-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={startSimulation}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer flex justify-center items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play fill="currentColor" size={13} />
              <span>
                {simulationState === 'idle'
                  ? 'Visit example.com'
                  : simulationState === 'done'
                    ? 'Replay Animation'
                    : 'Simulating...'}
              </span>
            </button>

            {isRunning && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={isPaused ? 'Resume simulation' : 'Pause simulation'}
                className="px-3.5 py-2.5 rounded-lg border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {isPaused ? <Play size={13} /> : <Pause size={13} />}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5 font-mono">
              <Gauge size={13} className="text-[var(--sb-accent-ink)]" /> Speed
            </span>
            <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-lg border border-slate-800">
              {[0.5, 1, 2].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeedMultiplier(s)}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                    speedMultiplier === s
                      ? 'bg-[var(--sb-surface)] text-[var(--sb-ink)] border border-[var(--sb-border-strong)]'
                      : 'text-slate-400 hover:text-[var(--sb-ink)]'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3.5 mb-6 flex-1">
          <div
            className={`p-4 rounded-xl border ${
              simulationState === 'dns-req' || simulationState === 'dns-res'
                ? 'border-purple-500 bg-purple-500/15'
                : 'border-slate-800 bg-slate-900/50'
            } transition-all`}
          >
            <h2 className="font-bold text-xs text-[var(--sb-ink)] mb-1.5 uppercase tracking-wide flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-slate-800 text-[11px] flex items-center justify-center font-bold text-purple-300">
                1
              </span>
              DNS Resolution
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              The browser asks a DNS resolver (like Google&apos;s 8.8.8.8): &quot;What is the IP for
              example.com?&quot;
            </p>
          </div>

          <div
            className={`p-4 rounded-xl border ${
              simulationState === 'http-req' || simulationState === 'http-res'
                ? 'border-blue-500 bg-blue-500/15'
                : 'border-slate-800 bg-slate-900/50'
            } transition-all`}
          >
            <h2 className="font-bold text-xs text-[var(--sb-ink)] mb-1.5 uppercase tracking-wide flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-slate-800 text-[11px] flex items-center justify-center font-bold text-blue-300">
                2
              </span>
              HTTP Request
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Armed with the IP (104.21.5.12), the browser connects directly to the Web Server and
              fetches the HTML page.
            </p>
          </div>
        </div>

        {/* Reset */}
        {(simulationState === 'done' || isRunning) && (
          <div className="mt-auto pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={resetSimulation}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs font-bold py-2.5 rounded-lg transition-colors cursor-pointer flex justify-center items-center gap-1.5"
            >
              <RotateCcw size={13} /> Reset Environment
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
