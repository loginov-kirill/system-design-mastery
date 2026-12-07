import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Layers,
  Play,
  RefreshCw,
  Send,
  Sliders,
  Server,
  Cpu,
  Database,
  HelpCircle,
  Activity,
} from 'lucide-react';

export default function GraphQlFederationLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'QUERY_AST_PLAN' | 'CASCADING_JOINS'
  const [scenario, setScenario] = useState('QUERY_AST_PLAN');
  const [isRunning, setIsRunning] = useState(false);

  // Statistics counters
  const [resolvedQueries, setResolvedQueries] = useState(0);
  const [subgraphCalls, setSubgraphCalls] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Apollo Federation Router online. Subgraph schema registration registry updated successfully.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();

  // Helper to append logs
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

  // Set packet state and update canvas
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.025;

      if (p.progress >= 1) {
        stateChanged = true;
        if (p.onComplete) {
          try {
            p.onComplete();
          } catch (e) {
            console.error(e);
          }
        }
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
    (edgeId, color, reverse = false, onComplete = null, label = '', speed = 0.025) => {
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

  // Synchronize React Flow nodes & edges
  useEffect(() => {
    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Web/Mobile Client',
          subLabel: 'Submitting unified query',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Apollo Router
      {
        id: 'fed_gateway',
        type: 'proxy',
        data: {
          label: 'Apollo Router',
          subLabel: isRunning ? '⚡ Compiling Query Plan...' : 'Composed Subgraphs: 3',
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },

      // Subgraph services
      {
        id: 'users_subgraph',
        type: 'server',
        data: {
          label: 'Users Subgraph',
          subLabel: 'Query: user(id)',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 50 },
      },
      {
        id: 'products_subgraph',
        type: 'server',
        data: {
          label: 'Products Subgraph',
          subLabel: 'Query: product(id)',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 190 },
      },
      {
        id: 'reviews_subgraph',
        type: 'server',
        data: {
          label: 'Reviews Subgraph',
          subLabel: 'Query: review(id)',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 330 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-gw',
        source: 'client_app',
        target: 'fed_gateway',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-gw-users',
        source: 'fed_gateway',
        target: 'users_subgraph',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-gw-products',
        source: 'fed_gateway',
        target: 'products_subgraph',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-gw-reviews',
        source: 'fed_gateway',
        target: 'reviews_subgraph',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [isRunning, setNodes, setEdges]);

  // Execute Federation Query Plan Flow
  const handleExecuteFederatedQuery = () => {
    if (isRunning) return;
    setIsRunning(true);

    if (scenario === 'QUERY_AST_PLAN') {
      addLog(
        '[Client] POST /graphql: `query GetProduct { user(id:101){name} product(id:404){title} }`',
        'read'
      );
      updateNodeData('client_app', { subLabel: 'Querying Gateway...' });

      // Client -> Gateway
      pushPacket('e-client-gw', '#22d3ee', false, () => {
        addLog(
          '[Apollo Router] Parsing query AST. Compiled optimal parallel execution plan.',
          'system'
        );
        updateNodeData('fed_gateway', { subLabel: 'Parallel fetch: [Users, Products]' });

        // Parallel fetch queries to Users Subgraph and Products Subgraph concurrently
        setSubgraphCalls((c) => c + 2);

        pushPacket(
          'e-gw-users',
          '#3b82f6',
          false,
          () => {
            addLog("[Users Subgraph] Resolved user fields: {user: {name: 'Alice'}}", 'success');
            pushPacket('e-gw-users', '#3b82f6', true);
          },
          'user(id:101)'
        );

        pushPacket(
          'e-gw-products',
          '#3b82f6',
          false,
          () => {
            addLog(
              "[Products Subgraph] Resolved product fields: {product: {title: 'Vite Laptop'}}",
              'success'
            );

            pushPacket('e-gw-products', '#3b82f6', true, () => {
              // Once both parallel queries finish, join and reply
              addLog(
                '[Apollo Router] Merged sub-payloads into unified GraphQL response schema.',
                'system'
              );
              updateNodeData('fed_gateway', { subLabel: 'Resolving response...' });

              setTimeout(() => {
                pushPacket(
                  'e-client-gw',
                  '#10b981',
                  true,
                  () => {
                    setResolvedQueries((q) => q + 1);
                    addLog(
                      '🎉 Success! Client received unified JSON response in a single HTTP roundtrip.',
                      'success'
                    );
                    updateNodeData('client_app', { subLabel: 'Web/Mobile Client' });
                    updateNodeData('fed_gateway', { subLabel: 'Composed Subgraphs: 3' });
                    setIsRunning(false);
                  },
                  '{data: {user, product}}'
                );
              }, 800);
            });
          },
          'product(id:404)'
        );
      });
    } else if (scenario === 'CASCADING_JOINS') {
      addLog(
        '[Client] POST /graphql: `query { review(id:99){comment author{name}} }` (Cascading Join!)',
        'read'
      );
      updateNodeData('client_app', { subLabel: 'Querying Gateway...' });

      // Client -> Gateway
      pushPacket('e-client-gw', '#22d3ee', false, () => {
        addLog(
          '[Apollo Router] Compiled sequential join plan. Step 1: Fetch review parent from Reviews Subgraph.',
          'system'
        );
        updateNodeData('fed_gateway', { subLabel: '1. Fetch Review Parent...' });

        // Step 1: Gateway -> Reviews Subgraph
        setSubgraphCalls((c) => c + 1);
        pushPacket(
          'e-gw-reviews',
          '#3b82f6',
          false,
          () => {
            addLog(
              "[Reviews Subgraph] Resolved review fields: {review: {comment: 'Excellent!', authorId: 101}}",
              'success'
            );

            // Step 1 Response back to Gateway
            pushPacket('e-gw-reviews', '#3b82f6', true, () => {
              addLog(
                "[Apollo Router] Step 1 finished. Step 2: Fetch nested author entity from Users Subgraph by reference key 'authorId: 101'.",
                'system'
              );
              updateNodeData('fed_gateway', { subLabel: '2. Fetch Author reference...' });

              // Step 2: Gateway -> Users Subgraph
              setSubgraphCalls((c) => c + 1);
              pushPacket(
                'e-gw-users',
                '#3b82f6',
                false,
                () => {
                  addLog(
                    "[Users Subgraph] Resolved reference User entity: {user: {name: 'Alice'}}",
                    'success'
                  );

                  pushPacket('e-gw-users', '#3b82f6', true, () => {
                    addLog(
                      '[Apollo Router] Step 2 complete. Merging nested author into review block.',
                      'system'
                    );
                    updateNodeData('fed_gateway', { subLabel: 'Resolving response...' });

                    setTimeout(() => {
                      pushPacket(
                        'e-client-gw',
                        '#10b981',
                        true,
                        () => {
                          setResolvedQueries((q) => q + 1);
                          addLog(
                            '🎉 Success! Consolidated cascading joined response delivered to client.',
                            'success'
                          );
                          updateNodeData('client_app', { subLabel: 'Web/Mobile Client' });
                          updateNodeData('fed_gateway', { subLabel: 'Composed Subgraphs: 3' });
                          setIsRunning(false);
                        },
                        '{data: {review: {comment, author}}}'
                      );
                    }, 800);
                  });
                },
                'user(id:101)'
              );
            });
          },
          'review(id:99)'
        );
      });
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setResolvedQueries(0);
    setSubgraphCalls(0);
    setIsRunning(false);
    addLog('Apollo Federation Gateway reset.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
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
          nodesDraggable
          zoomOnScroll
          panOnDrag
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            Federation Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">Apollo Gateway Router (Schema Compositions)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full inline-block" />
            <span className="text-blue-400 font-bold">Independent Subgraph Microservice</span>
          </div>
        </div>
      </div>

      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> GraphQL Federation
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: SUBGRAPH DECOUPLED COMPOSITION
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Centralized monolithic API gateways create tight code coupling and scaling bottlenecks.{' '}
          <strong>GraphQL Federation</strong> resolves this. Every microservice exposes an
          independent schema (<strong>subgraph</strong>). A central{' '}
          <strong>Federation Router (Apollo)</strong> composes them into a single virtual schema on
          startup, parsing client queries into optimized parallel execution plans.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Query Complexity
            </h4>
            <ClientTabs
              tabs={[
                { id: 'QUERY_AST_PLAN', label: 'Parallel AST Plan' },
                { id: 'CASCADING_JOINS', label: 'Cascading Joined Query' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched query complexity to: ${tab === 'QUERY_AST_PLAN' ? 'Parallel AST Query Plan' : 'Sequential Cascading Entity Joins'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Federated Schema Statistics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Unified Queries Resolved:</span>
                <span className="text-emerald-400 font-bold">{resolvedQueries} transactions</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                <span className="text-slate-500">Internal Subgraph Calls:</span>
                <span className="text-purple-400 font-bold">{subgraphCalls} fetch RPCs</span>
              </div>
            </div>

            <button
              onClick={handleExecuteFederatedQuery}
              disabled={isRunning}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Execute Federated Query
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Gateway State
            </button>
          </div>
        </div>

        {/* Live Event Logging */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-44" />
        </div>
      </div>
    </div>
  );
}
