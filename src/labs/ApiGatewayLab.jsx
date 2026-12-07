import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { Server, Play } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Mobile App', status: 'Idle', color: '#0ea5e9' },
    position: { x: 50, y: 250 },
  },
  {
    id: 'gateway',
    type: 'proxy',
    data: {
      label: 'API Gateway',
      subLabel: 'Routing, Auth & Rate Limiting',
      color: '#a855f7',
      size: 120,
    },
    position: { x: 300, y: 250 },
  },
  {
    id: 'user-svc',
    type: 'service',
    data: { label: 'User Service', load: 0, maxLoad: 20, color: '#3b82f6' },
    position: { x: 600, y: 100 },
  },
  {
    id: 'prod-svc',
    type: 'service',
    data: { label: 'Product Service', load: 0, maxLoad: 20, color: '#10b981' },
    position: { x: 600, y: 250 },
  },
  {
    id: 'order-svc',
    type: 'service',
    data: { label: 'Order Service', load: 0, maxLoad: 20, color: '#f59e0b' },
    position: { x: 600, y: 400 },
  },
];

const initialEdges = [
  {
    id: 'e-c-gw',
    source: 'client',
    target: 'gateway',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-gw-user',
    source: 'gateway',
    target: 'user-svc',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-gw-prod',
    source: 'gateway',
    target: 'prod-svc',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
  {
    id: 'e-gw-order',
    source: 'gateway',
    target: 'order-svc',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
];

export default function ApiGatewayLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [activeStep, setActiveStep] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  const packetsRef = useRef([]);
  const requestRef = useRef();
  const packetIdCounter = useRef(0);

  // System tick to drain load
  useEffect(() => {
    const drainInterval = setInterval(() => {
      setNodes((nds) =>
        nds.map((node) => {
          if (node.type === 'service' && node.data.load > 0) {
            return { ...node, data: { ...node.data, load: Math.max(0, node.data.load - 1) } };
          }
          return node;
        })
      );
    }, 150);
    return () => clearInterval(drainInterval);
  }, [setNodes]);

  // Animation Loop
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.015;

      if (p.progress >= 1) {
        stateChanged = true;
        if (p.onComplete) p.onComplete();

        // Add load to target services
        if (p.target && p.target.endsWith('-svc')) {
          setNodes((nds) =>
            nds.map((n) =>
              n.id === p.target
                ? {
                    ...n,
                    data: {
                      ...n.data,
                      load: Math.min(n.data.maxLoad * 1.2, (n.data.load || 0) + 5),
                    },
                  }
                : n
            )
          );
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
  }, [setNodes, setEdges]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [animate]);

  const updateNodeData = (nodeId, newData) => {
    setNodes((nds) =>
      nds.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...newData } } : n))
    );
  };

  const simulateRouting = () => {
    if (isRunning) return;
    setIsRunning(true);
    setActiveStep(1);

    updateNodeData('client', { status: 'GET /products' });

    setTimeout(() => {
      packetsRef.current.push({
        id: packetIdCounter.current++,
        edgeId: 'e-c-gw',
        progress: 0,
        reverse: false,
        color: '#0ea5e9',
        target: 'gateway',
        speed: 0.02,
        onComplete: () => {
          updateNodeData('gateway', { subLabel: 'Routing to Product Svc', color: '#10b981' });

          setTimeout(() => {
            packetsRef.current.push({
              id: packetIdCounter.current++,
              edgeId: 'e-gw-prod',
              progress: 0,
              reverse: false,
              color: '#10b981',
              target: 'prod-svc',
              speed: 0.02,
              onComplete: () => {
                updateNodeData('prod-svc', { label: 'Fetching DB...' });

                setTimeout(() => {
                  updateNodeData('prod-svc', { label: 'Product Service' });
                  packetsRef.current.push({
                    id: packetIdCounter.current++,
                    edgeId: 'e-gw-prod',
                    progress: 0,
                    reverse: true,
                    color: '#10b981',
                    target: 'gateway',
                    speed: 0.02,
                    onComplete: () => {
                      updateNodeData('gateway', {
                        subLabel: 'Forwarding Response',
                        color: '#a855f7',
                      });
                      packetsRef.current.push({
                        id: packetIdCounter.current++,
                        edgeId: 'e-c-gw',
                        progress: 0,
                        reverse: true,
                        color: '#10b981',
                        target: 'client',
                        speed: 0.02,
                        onComplete: () => {
                          updateNodeData('client', { status: 'Products loaded!' });
                          setTimeout(() => {
                            updateNodeData('gateway', {
                              subLabel: 'Routing & Auth',
                              color: '#a855f7',
                            });
                            setIsRunning(false);
                          }, 1000);
                        },
                      });
                    },
                  });
                }, 600);
              },
            });
          }, 400);
        },
      });
    }, 300);
  };

  const simulateSecurity = () => {
    if (isRunning) return;
    setIsRunning(true);
    setActiveStep(2);

    updateNodeData('client', { status: 'POST /orders (No Token)' });

    setTimeout(() => {
      packetsRef.current.push({
        id: packetIdCounter.current++,
        edgeId: 'e-c-gw',
        progress: 0,
        reverse: false,
        color: '#0ea5e9',
        target: 'gateway',
        speed: 0.02,
        onComplete: () => {
          updateNodeData('gateway', { subLabel: 'Validating Token...', color: '#f59e0b' });

          setTimeout(() => {
            updateNodeData('gateway', { subLabel: 'BLOCKED: 401 Unauthorized', color: '#ef4444' });

            // Immediate return, NO backend hit
            packetsRef.current.push({
              id: packetIdCounter.current++,
              edgeId: 'e-c-gw',
              progress: 0,
              reverse: true,
              color: '#ef4444',
              target: 'client',
              speed: 0.02,
              isError: true,
              onComplete: () => {
                updateNodeData('client', { status: 'Error 401: Unauthorized' });
                setTimeout(() => {
                  updateNodeData('gateway', { subLabel: 'Routing & Auth', color: '#a855f7' });
                  setIsRunning(false);
                }, 1500);
              },
            });
          }, 600);
        },
      });
    }, 300);
  };

  const simulateAggregation = () => {
    if (isRunning) return;
    setIsRunning(true);
    setActiveStep(3);

    updateNodeData('client', { status: 'GET /dashboard' });

    setTimeout(() => {
      packetsRef.current.push({
        id: packetIdCounter.current++,
        edgeId: 'e-c-gw',
        progress: 0,
        reverse: false,
        color: '#0ea5e9',
        target: 'gateway',
        speed: 0.02,
        onComplete: () => {
          updateNodeData('gateway', { subLabel: 'Aggregating Data...', color: '#3b82f6' });

          // Fire to User Svc AND Order Svc simultaneously
          setTimeout(() => {
            let completed = 0;
            const checkCompletion = () => {
              completed++;
              if (completed === 2) {
                updateNodeData('gateway', { subLabel: 'Merging JSON...', color: '#a855f7' });
                setTimeout(() => {
                  packetsRef.current.push({
                    id: packetIdCounter.current++,
                    edgeId: 'e-c-gw',
                    progress: 0,
                    reverse: true,
                    color: '#10b981',
                    target: 'client',
                    speed: 0.02,
                    onComplete: () => {
                      updateNodeData('client', { status: 'Dashboard loaded!' });
                      setTimeout(() => {
                        updateNodeData('gateway', { subLabel: 'Routing & Auth', color: '#a855f7' });
                        setIsRunning(false);
                      }, 1000);
                    },
                  });
                }, 500);
              }
            };

            packetsRef.current.push({
              id: packetIdCounter.current++,
              edgeId: 'e-gw-user',
              progress: 0,
              reverse: false,
              color: '#3b82f6',
              target: 'user-svc',
              speed: 0.025,
              onComplete: () => {
                setTimeout(() => {
                  packetsRef.current.push({
                    id: packetIdCounter.current++,
                    edgeId: 'e-gw-user',
                    progress: 0,
                    reverse: true,
                    color: '#3b82f6',
                    target: 'gateway',
                    speed: 0.025,
                    onComplete: checkCompletion,
                  });
                }, 400);
              },
            });

            packetsRef.current.push({
              id: packetIdCounter.current++,
              edgeId: 'e-gw-order',
              progress: 0,
              reverse: false,
              color: '#f59e0b',
              target: 'order-svc',
              speed: 0.02,
              onComplete: () => {
                setTimeout(() => {
                  packetsRef.current.push({
                    id: packetIdCounter.current++,
                    edgeId: 'e-gw-order',
                    progress: 0,
                    reverse: true,
                    color: '#f59e0b',
                    target: 'gateway',
                    speed: 0.02,
                    onComplete: checkCompletion,
                  });
                }, 600); // Order takes slightly longer
              },
            });
          }, 400);
        },
      });
    }, 300);
  };

  const resetSimulation = () => {
    setActiveStep(0);
    updateNodeData('client', { status: 'Idle' });
    updateNodeData('gateway', { subLabel: 'Routing & Auth', color: '#a855f7' });
    packetsRef.current = [];
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      {/* Interactive Canvas Area */}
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
          nodesDraggable={false}
          panOnDrag={true}
          zoomOnScroll={true}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>
      </div>

      {/* Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Server className="text-purple-400" size={24} /> API Gateway
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: SINGLE ENTRY POINT & ROUTING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          In a microservices architecture, clients shouldn't talk directly to dozens of different
          services. An <strong>API Gateway</strong> acts as a single entry point, handling routing,
          security, and payload aggregation.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          <div
            className={`p-4 rounded-xl border ${activeStep === 1 ? 'border-[var(--sb-accent)] bg-[var(--sb-accent-soft)]' : 'border-slate-800 bg-slate-900/50'} transition-all`}
          >
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Dynamic Routing
            </h4>
            <p className="text-[11px] text-slate-400 mb-3">
              The Gateway inspects the URL path (e.g. `/products`) and routes the request to the
              correct internal microservice.
            </p>
            <button
              onClick={simulateRouting}
              disabled={isRunning}
              className="w-full sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-all cursor-pointer"
            >
              <Play fill="currentColor" size={12} /> Simulate Route to Product
            </button>
          </div>

          <div
            className={`p-4 rounded-xl border ${activeStep === 2 ? 'border-rose-500 bg-rose-500/10' : 'border-slate-800 bg-slate-900/50'} transition-all`}
          >
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              2. Security & Auth
            </h4>
            <p className="text-[11px] text-slate-400 mb-3">
              If a user is unauthorized or spamming requests, the Gateway drops the connection
              immediately, protecting the backend.
            </p>
            <button
              onClick={simulateSecurity}
              disabled={isRunning}
              className="w-full bg-rose-500 hover:bg-rose-400 text-white font-bold py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-all cursor-pointer"
            >
              <Play fill="currentColor" size={12} /> Simulate Unauthorized Request
            </button>
          </div>

          <div
            className={`p-4 rounded-xl border ${activeStep === 3 ? 'border-purple-500 bg-purple-500/10' : 'border-slate-800 bg-slate-900/50'} transition-all`}
          >
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              3. Data Aggregation (BFF)
            </h4>
            <p className="text-[11px] text-slate-400 mb-3">
              A client requests a Dashboard. The Gateway fetches User Data AND Order Data, merging
              them into a single response to save client battery/bandwidth.
            </p>
            <button
              onClick={simulateAggregation}
              disabled={isRunning}
              className="w-full bg-purple-500 hover:bg-purple-400 text-white font-bold py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-all cursor-pointer"
            >
              <Play fill="currentColor" size={12} /> Simulate Dashboard Request
            </button>
          </div>
        </div>

        <div className="mt-auto pt-4 border-t border-slate-800">
          <button
            onClick={resetSimulation}
            className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 text-xs font-bold py-2.5 rounded-lg transition-colors cursor-pointer"
          >
            Reset Environment
          </button>
        </div>
      </div>
    </div>
  );
}
