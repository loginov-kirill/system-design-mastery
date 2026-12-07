import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Play,
  RotateCcw,
  AlertTriangle,
  ShieldCheck,
  Database,
  Server,
  Cpu,
  HardDrive,
  Zap,
  Check,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Query Vector', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 190 },
  },
  {
    id: 'ivf_router',
    type: 'proxy',
    data: {
      label: 'IVF Index Router',
      subLabel: 'K-Means Centroid Map',
      color: '#10b981',
      size: 100,
    },
    position: { x: 210, y: 190 },
  },
  {
    id: 'centroid_a',
    type: 'db',
    data: { label: 'Cluster Centroid 1', subLabel: '330 vectors', color: '#3b82f6' },
    position: { x: 440, y: 70 },
  },
  {
    id: 'centroid_b',
    type: 'db',
    data: { label: 'Cluster Centroid 2', subLabel: '330 vectors', color: '#f59e0b' },
    position: { x: 440, y: 190 },
  },
  {
    id: 'centroid_c',
    type: 'db',
    data: { label: 'Cluster Centroid 3', subLabel: '340 vectors', color: '#6366f1' },
    position: { x: 440, y: 310 },
  },
];

const initialEdges = [
  {
    id: 'e-c-ivr',
    source: 'client',
    target: 'ivf_router',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-ivr-ca',
    source: 'ivf_router',
    target: 'centroid_a',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-ivr-cb',
    source: 'ivf_router',
    target: 'centroid_b',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-ivr-cc',
    source: 'ivf_router',
    target: 'centroid_c',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
];

export default function IvfVectorAccelerationLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [searchMethod, setSearchMethod] = useState('IVF_ACCELERATED'); // 'EXHAUSTIVE_FLAT' | 'IVF_ACCELERATED'
  const [nprobe, setNprobe] = useState(1); // Probe depth
  const [isRunning, setIsRunning] = useState(false);

  // Speed metrics
  const [simMetrics, setSimMetrics] = useState({ itemsChecked: 0, speedMs: 0, accuracy: 0 });

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Inverted File Index (IVF) vector search accelerator online. Choose search method to simulate.',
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

  const handleSearch = () => {
    if (isRunning) return;
    setIsRunning(true);
    setSimMetrics({ itemsChecked: 0, speedMs: 0, accuracy: 0 });

    addLog(`Client dispatched high-dimensional vector search request.`, 'read');
    updateNodeData('client', { status: 'Dispatched query vector' });

    // Client -> IVF Router
    pushPacket(
      'e-c-ivr',
      '#22d3ee',
      false,
      () => {
        if (searchMethod === 'EXHAUSTIVE_FLAT') {
          updateNodeData('ivf_router', { status: 'FLAT search active...' });
          addLog(
            `[IVF Index Router] Flat search bypasses index centroids. Scanning all 1,000 vectors sequentially.`,
            'warn'
          );

          let finished = 0;
          const completeCentroid = (centroidId) => {
            finished++;
            updateNodeData(centroidId, { status: 'Finished' });
            if (finished === 3) {
              addLog(
                `Flat search complete. Scanned 1,000/1,000 items. Search latency: 1.25ms. Accuracy: 100%`,
                'success'
              );
              setSimMetrics({ itemsChecked: 1000, speedMs: 1.25, accuracy: 100 });
              updateNodeData('client', { status: 'Search Complete' });
              updateNodeData('ivf_router', { status: 'Idle' });
              setIsRunning(false);
            }
          };

          updateNodeData('centroid_a', { status: 'Scanning 330/330...' });
          updateNodeData('centroid_b', { status: 'Scanning 330/330...' });
          updateNodeData('centroid_c', { status: 'Scanning 340/340...' });

          pushPacket(
            'e-ivr-ca',
            '#3b82f6',
            false,
            () => completeCentroid('centroid_a'),
            'FLAT SCAN',
            0.035
          );
          pushPacket(
            'e-ivr-cb',
            '#f59e0b',
            false,
            () => completeCentroid('centroid_b'),
            'FLAT SCAN',
            0.035
          );
          pushPacket(
            'e-ivr-cc',
            '#6366f1',
            false,
            () => completeCentroid('centroid_c'),
            'FLAT SCAN',
            0.035
          );
        } else {
          // IVF ACCELERATED
          updateNodeData('ivf_router', { status: 'Probing nearest centroids...' });
          addLog(
            `[IVF Router] Computing closest centroids. Identifying nearest centroid to query vector: Centroid 2.`,
            'system'
          );

          setTimeout(() => {
            let targetsToProbe = [];
            if (nprobe === 1) {
              targetsToProbe = [
                {
                  id: 'centroid_b',
                  edge: 'e-ivr-cb',
                  color: '#f59e0b',
                  items: 330,
                  label: 'Centroid 2',
                },
              ];
            } else {
              targetsToProbe = [
                {
                  id: 'centroid_b',
                  edge: 'e-ivr-cb',
                  color: '#f59e0b',
                  items: 330,
                  label: 'Centroid 2',
                },
                {
                  id: 'centroid_a',
                  edge: 'e-ivr-ca',
                  color: '#3b82f6',
                  items: 330,
                  label: 'Centroid 1',
                },
              ];
            }

            addLog(
              `[IVF Router] nprobe parameter is ${nprobe}. Probing target cluster(s): ${targetsToProbe.map((t) => t.label).join(', ')}`,
              'info'
            );

            let finished = 0;
            const completeProbing = () => {
              finished++;
              if (finished === targetsToProbe.length) {
                const totalChecked = targetsToProbe.reduce((acc, t) => acc + t.items, 0);
                const latency = nprobe === 1 ? 0.06 : 0.12;
                const accuracy = nprobe === 1 ? 94 : 99;

                addLog(
                  `IVF accelerated search complete. Scanned only ${totalChecked}/1,000 items. Search latency: ${latency}ms. Accuracy: ${accuracy}%`,
                  'success'
                );
                setSimMetrics({ itemsChecked: totalChecked, speedMs: latency, accuracy });
                updateNodeData('client', { status: 'Search Complete' });
                updateNodeData('ivf_router', { status: 'Idle' });
                targetsToProbe.forEach((t) => updateNodeData(t.id, { status: 'Idle' }));
                setIsRunning(false);
              }
            };

            targetsToProbe.forEach((t) => {
              updateNodeData(t.id, { status: `Probing ${t.items} items...` });
              pushPacket(t.edge, t.color, false, completeProbing, 'IVF PROBE', 0.035);
            });
          }, 1000);
        }
      },
      'VEC SEARCH',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setSimMetrics({ itemsChecked: 0, speedMs: 0, accuracy: 0 });
    setLogs([
      {
        id: 'reset',
        text: 'IVF index simulator reset.',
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

        {/* Floating statistics dashboard */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[280px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Zap size={12} className="animate-bounce" /> Vector Index Performance
          </div>

          <div className="space-y-1.5 text-[10px]">
            <div className="flex justify-between items-center bg-slate-950 p-1.5 rounded border border-slate-900">
              <span className="text-slate-400">Total checked:</span>
              <span className="text-[var(--sb-accent-ink)] font-bold">
                {simMetrics.itemsChecked} / 1,000 vectors
              </span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-1.5 rounded border border-slate-900">
              <span className="text-slate-400">Search Latency:</span>
              <span className="text-yellow-400 font-bold">
                {simMetrics.speedMs > 0 ? `${simMetrics.speedMs} ms` : '-'}
              </span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-1.5 rounded border border-slate-900">
              <span className="text-slate-400">Recall Accuracy:</span>
              <span className="text-pink-500 font-bold">
                {simMetrics.accuracy > 0 ? `${simMetrics.accuracy}%` : '-'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Zap className="text-[var(--sb-accent-ink)]" size={24} /> IVF Vector Acceleration
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: INVERTED FILE INDEXING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Searching through millions of high-dimensional vector embeddings exhaustively (called{' '}
          <strong>Flat/Exhaustive Search</strong>) represents an{' '}
          <code className="text-[var(--sb-accent-ink)]">O(N)</code> bottleneck, causing substantial
          query lag during high-throughput RAG retrieval.
          <br />
          <br />
          An <strong>Inverted File Index (IVF)</strong> accelerates vector retrieval. It uses
          K-Means clustering to partition the vector space into{' '}
          <code className="text-[var(--sb-accent-ink)]">K</code> distinct clusters (Voronoi cells).
          <br />
          <br />
          When a query vector arrives, the router computes the closest cluster centroid. The
          parameter <strong>nprobe</strong> configures how many of the nearest clusters are
          searched. This shrinks the search space from millions to a tiny fraction of items,
          accelerating search speeds by up to 25x with negligible recall accuracy loss.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Search Mode
            </h4>
            <ClientTabs
              tabs={[
                { id: 'IVF_ACCELERATED', label: 'IVF (Accelerated)' },
                { id: 'EXHAUSTIVE_FLAT', label: 'Flat (Exhaustive)' },
              ]}
              activeTab={searchMethod}
              onTabChange={(tab) => !isRunning && setSearchMethod(tab)}
            />
          </div>

          {searchMethod === 'IVF_ACCELERATED' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                2. IVF Probing strictness (nprobe)
              </h4>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono">
                  <span className="text-slate-400">Probes (nprobe):</span>
                  <span className="text-[var(--sb-accent-ink)] font-bold">{nprobe} centroid</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="2"
                  step="1"
                  value={nprobe}
                  onChange={(e) => setNprobe(parseInt(e.target.value))}
                  disabled={isRunning}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
                <div className="flex justify-between text-[9px] text-slate-500">
                  <span>Fast Search (nprobe=1)</span>
                  <span>Accurate (nprobe=2)</span>
                </div>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleSearch}
              disabled={isRunning}
              className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Zap size={12} /> Execute Vector Search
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
