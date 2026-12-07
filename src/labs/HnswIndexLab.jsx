import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Compass,
  RotateCcw,
  BarChart3,
  HelpCircle,
  GitBranch,
  Zap,
  Layers,
  Play,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Client (Vector Query)', status: 'Idle', color: '#22d3ee' },
    position: { x: 30, y: 180 },
  },
  {
    id: 'searchEngine',
    type: 'proxy',
    data: { label: 'Query Engine', subLabel: 'Selects Index', color: '#10b981', size: 95 },
    position: { x: 220, y: 180 },
  },
  {
    id: 'layer2',
    type: 'service',
    data: { label: 'HNSW Layer 2', subLabel: 'Coarse Hop (Entry)', color: '#ec4899' },
    position: { x: 440, y: 30 },
  },
  {
    id: 'layer1',
    type: 'service',
    data: { label: 'HNSW Layer 1', subLabel: 'Medium Hop', color: '#a855f7' },
    position: { x: 440, y: 175 },
  },
  {
    id: 'layer0',
    type: 'service',
    data: { label: 'HNSW Layer 0', subLabel: 'Dense (Exact ANN)', color: '#3b82f6' },
    position: { x: 440, y: 320 },
  },
  {
    id: 'flatIndex',
    type: 'db',
    data: { label: 'Flat Vector Index', subLabel: 'O(N) Brute-Force Array', color: '#eab308' },
    position: { x: 670, y: 180 },
  },
];

const initialEdges = [
  {
    id: 'e-c-se',
    source: 'client',
    target: 'searchEngine',
    type: 'packetEdge',
    data: { color: '#22d3ee', packets: [] },
  },
  {
    id: 'e-se-l2',
    source: 'searchEngine',
    target: 'layer2',
    type: 'packetEdge',
    data: { color: '#ec4899', packets: [] },
  },
  {
    id: 'e-l2-l1',
    source: 'layer2',
    target: 'layer1',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-l1-l0',
    source: 'layer1',
    target: 'layer0',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-se-flat',
    source: 'searchEngine',
    target: 'flatIndex',
    type: 'packetEdge',
    data: { color: '#eab308', packets: [] },
  },
  {
    id: 'e-l0-se',
    source: 'layer0',
    target: 'searchEngine',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
  {
    id: 'e-flat-se',
    source: 'flatIndex',
    target: 'searchEngine',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
];

export default function HnswIndexLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Scenarios: 'HNSW_GRAPH' | 'FLAT_BRUTE'
  const [indexMode, setIndexMode] = useState('HNSW_GRAPH');
  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Vector Search Indexing Lab online. Choose an indexing methodology and run queries.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [searchMetrics, setSearchMetrics] = useState({
    complexity: '?',
    comparisons: '0',
    latency: '?',
  });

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

  const runFlatBruteMode = () => {
    addLog(
      'Flat Index Query: Dispatched exact nearest neighbor (KNN) query. Total vectors N=10,000.',
      'system'
    );
    updateNodeData('client', { status: 'Dispatched query...' });

    // Client -> Query Engine
    pushPacket(
      'e-c-se',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Computing...' });
        updateNodeData('searchEngine', { status: 'Routing to Flat Index' });
        addLog(
          'Query Engine: Bypassing indexing structures. Querying flat array database sequentially.',
          'system'
        );

        // Query Engine -> Flat Index
        pushPacket(
          'e-se-flat',
          '#eab308',
          false,
          () => {
            updateNodeData('flatIndex', { status: 'Sequential Scan O(N)...' });
            addLog(
              'Flat Index: Scanning and computing cosine distance for all 10,000 vector floating arrays.',
              'replicate'
            );

            setTimeout(() => {
              updateNodeData('flatIndex', { status: 'Scanned 10,000 arrays' });
              addLog(
                'Flat Index: Computed 10,000 comparisons. Found exact closest vector (Doc #9832, Similarity: 0.989).',
                'success'
              );

              // Flat Index -> Query Engine (reverse)
              pushPacket(
                'e-flat-se',
                '#10b981',
                false,
                () => {
                  updateNodeData('searchEngine', { status: 'Formatting exact match' });
                  setSearchMetrics({
                    complexity: 'O(N) - Linear',
                    comparisons: '10,000',
                    latency: '42.5 ms',
                  });

                  // Query Engine -> Client (reverse)
                  pushPacket(
                    'e-c-se',
                    '#10b981',
                    true,
                    () => {
                      updateNodeData('client', { status: 'Exact KNN Done' });
                      updateNodeData('searchEngine', { status: 'Idle' });
                      updateNodeData('flatIndex', { status: 'Idle' });
                      setIsRunning(false);
                      addLog(
                        'Success! Client received exact nearest neighbor results (Latency: 42.5ms, High CPU cost).',
                        'success'
                      );
                    },
                    'Doc #9832',
                    0.025
                  );
                },
                'Doc #9832',
                0.025
              );
            }, 2500);
          },
          'QUERY',
          0.025
        );
      },
      'REQ',
      0.025
    );
  };

  const runHnswGraphMode = () => {
    addLog(
      'HNSW Index Query: Dispatched Approximate Nearest Neighbor (ANN) query. Total vectors N=10,000.',
      'system'
    );
    updateNodeData('client', { status: 'Dispatched query...' });

    // Client -> Query Engine
    pushPacket(
      'e-c-se',
      '#22d3ee',
      false,
      () => {
        updateNodeData('client', { status: 'Computing...' });
        updateNodeData('searchEngine', { status: 'Routing to Layer 2' });
        addLog(
          'Query Engine: Beginning hierarchical skip-graph traversal. Querying Layer 2 entry point.',
          'system'
        );

        // Query Engine -> HNSW Layer 2
        pushPacket(
          'e-se-l2',
          '#ec4899',
          false,
          () => {
            updateNodeData('layer2', { status: 'Coarse graph hop...' });
            addLog(
              'Layer 2: Navigated coarse graph connections. Found closest macro-node (Node #40, similarity: 0.52). Dropping down to Layer 1.',
              'success'
            );

            setTimeout(() => {
              updateNodeData('layer2', { status: 'Completed Layer 2' });

              // HNSW Layer 2 -> HNSW Layer 1
              pushPacket(
                'e-l2-l1',
                '#a855f7',
                false,
                () => {
                  updateNodeData('layer1', { status: 'Medium graph hop...' });
                  addLog(
                    'Layer 1: Navigated localized graph neighbors. Found closer sub-node (Node #402, similarity: 0.81). Dropping down to Layer 0.',
                    'success'
                  );

                  setTimeout(() => {
                    updateNodeData('layer1', { status: 'Completed Layer 1' });

                    // HNSW Layer 1 -> HNSW Layer 0
                    pushPacket(
                      'e-l1-l0',
                      '#3b82f6',
                      false,
                      () => {
                        updateNodeData('layer0', { status: 'Dense graph hop...' });
                        addLog(
                          'Layer 0: Navigated dense similarity clusters. Found nearest neighbor vector (Node #9832, similarity: 0.988).',
                          'success'
                        );

                        setTimeout(() => {
                          updateNodeData('layer0', { status: 'Completed Layer 0' });

                          // HNSW Layer 0 -> Query Engine
                          pushPacket(
                            'e-l0-se',
                            '#10b981',
                            false,
                            () => {
                              updateNodeData('searchEngine', {
                                status: 'Formatting approximate match',
                              });
                              setSearchMetrics({
                                complexity: 'O(log N) - Logarithmic',
                                comparisons: '15',
                                latency: '1.2 ms',
                              });

                              // Query Engine -> Client (reverse)
                              pushPacket(
                                'e-c-se',
                                '#10b981',
                                true,
                                () => {
                                  updateNodeData('client', { status: 'Approx ANN Done!' });
                                  updateNodeData('searchEngine', { status: 'Idle' });
                                  updateNodeData('layer2', { status: 'Idle' });
                                  updateNodeData('layer1', { status: 'Idle' });
                                  updateNodeData('layer0', { status: 'Idle' });
                                  setIsRunning(false);
                                  addLog(
                                    'Success! Client received approximate nearest neighbor results (Latency: 1.2ms, Logarithmic CPU cost).',
                                    'success'
                                  );
                                },
                                'Node #9832',
                                0.025
                              );
                            },
                            'ANN_RES',
                            0.025
                          );
                        }, 1200);
                      },
                      'HOPS',
                      0.025
                    );
                  }, 1000);
                },
                'HOPS',
                0.025
              );
            }, 1000);
          },
          'QUERY',
          0.025
        );
      },
      'REQ',
      0.025
    );
  };

  const handleRun = () => {
    if (isRunning) return;
    setIsRunning(true);
    setSearchMetrics({ complexity: '?', comparisons: '0', latency: 'Evaluating...' });

    if (indexMode === 'FLAT_BRUTE') {
      runFlatBruteMode();
    } else {
      runHnswGraphMode();
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setSearchMetrics({ complexity: '?', comparisons: '0', latency: '?' });
    setIsRunning(false);
    setLogs([
      {
        id: 'reset',
        text: 'Vector indexing simulation reset.',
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
          <Layers className="text-pink-500" size={24} /> Vector Indexing
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          METHODOLOGY: BRUTE-FORCE VS HNSW GRAPH
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Vector databases search dense embeddings using similarity metrics (like cosine distance).
          However, computing exact distances across millions of high-dimensional vectors (Flat
          Index) is computationally expensive and slow (<code className="text-pink-400">O(N)</code>{' '}
          linear complexity). <strong>HNSW (Hierarchical Navigable Small World)</strong> optimizes
          search by partitioning vectors into a multi-layered skip-graph. Search coarse-zooms on top
          sparse layers, and drop-hops down to lower dense layers, resolving searches in logarithmic
          (<code className="text-pink-400">O(log N)</code>) time!
        </p>

        {/* Live Search Solver Dashboard */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
            <BarChart3 size={14} className="text-pink-500" /> Vector Indexing Benchmarks
          </div>

          <div className="space-y-1.5 text-slate-300">
            <div className="flex justify-between">
              <span>Time Complexity:</span>
              <span className="text-blue-400 font-bold">{searchMetrics.complexity}</span>
            </div>
            <div className="flex justify-between">
              <span>Distance Comparisons:</span>
              <span className="text-purple-400 font-bold">{searchMetrics.comparisons} vectors</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Query Execution Latency:</span>
              <span className="text-pink-400 font-bold">{searchMetrics.latency}</span>
            </div>
            <div className="flex justify-between pt-1.5 text-[11px]">
              <span className="font-bold text-[var(--sb-ink)] flex items-center gap-1">
                <Compass size={14} className="text-emerald-400" /> HNSW Speedup:
              </span>
              <span className="text-emerald-400 font-semibold">~ 35x Speed Gain</span>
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
                Indexing Architecture
              </label>
              <ClientTabs
                tabs={[
                  { id: 'HNSW_GRAPH', label: 'HNSW Graph (ANN)' },
                  { id: 'FLAT_BRUTE', label: 'Flat Array (Exact KNN)' },
                ]}
                activeTab={indexMode}
                onTabChange={(tab) => !isRunning && setIndexMode(tab)}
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
              <Play size={14} fill="black" /> Trigger Index Query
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
