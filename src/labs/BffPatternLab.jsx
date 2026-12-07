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
  Database,
  Server,
  Timer,
  Cpu,
  Activity,
} from 'lucide-react';

export default function BffPatternLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'BFF_PAYLOAD_OPTIMIZE' | 'BFF_PROTOCOL'
  const [scenario, setScenario] = useState('BFF_PAYLOAD_OPTIMIZE');
  const [isRunning, setIsRunning] = useState(false);

  // States
  const [activeClient, setActiveClient] = useState('WEB'); // 'WEB' | 'MOBILE'
  const [byteSizeResult, setByteSizeResult] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Backend-For-Frontend (BFF) edge controllers active. Web and Mobile custom proxies online.',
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
      // Web and Mobile Clients
      {
        id: 'client_web',
        type: 'client',
        data: {
          label: 'Web Client',
          subLabel: 'Connection: Fiber WiFi',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 50 },
      },
      {
        id: 'client_mobile',
        type: 'client',
        data: {
          label: 'Mobile Client',
          subLabel: 'Connection: 4G Cellular',
          color: '#38bdf8',
          isInteractive: true,
        },
        position: { x: 30, y: 330 },
      },

      // Web and Mobile BFF Gateways
      {
        id: 'bff_web',
        type: 'proxy',
        data: {
          label: 'Web BFF Gateway',
          subLabel: 'Pre-aggregating views',
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 260, y: 50 },
      },
      {
        id: 'bff_mobile',
        type: 'proxy',
        data: {
          label: 'Mobile BFF Gateway',
          subLabel: 'Trimming & compressing',
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 260, y: 330 },
      },

      // Core Backend Microservice
      {
        id: 'backend_service',
        type: 'server',
        data: {
          label: 'Product Service',
          subLabel: isRunning ? '⚡ Fetching DB...' : 'Status: Standing by 💤',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 530, y: 190 },
      },

      // Core Database
      {
        id: 'db_node',
        type: 'db',
        data: { label: 'PostgreSQL DB', subLabel: 'Storage state', color: '#eab308' },
        position: { x: 760, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-clientweb-bffweb',
        source: 'client_web',
        target: 'bff_web',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-clientmobile-bffmobile',
        source: 'client_mobile',
        target: 'bff_mobile',
        type: 'packetEdge',
        style: { stroke: '#38bdf8' },
        data: { color: '#38bdf8', packets: [] },
      },

      {
        id: 'e-bffweb-service',
        source: 'bff_web',
        target: 'backend_service',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },
      {
        id: 'e-bffmobile-service',
        source: 'bff_mobile',
        target: 'backend_service',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },

      {
        id: 'e-service-db',
        source: 'backend_service',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, activeClient, isRunning, setNodes, setEdges]);

  // Execute BFF Query pipeline
  const handleExecuteBffQuery = () => {
    if (isRunning) return;
    setIsRunning(true);

    const isWeb = activeClient === 'WEB';
    const clientNode = isWeb ? 'client_web' : 'client_mobile';
    const bffNode = isWeb ? 'bff_web' : 'bff_mobile';
    const clientBffEdge = isWeb ? 'e-clientweb-bffweb' : 'e-clientmobile-bffmobile';
    const bffServiceEdge = isWeb ? 'e-bffweb-service' : 'e-bffmobile-service';

    const clientLabel = isWeb ? 'WEB_GET_FULL' : 'MOB_GET_OPTIM';

    addLog(
      `[Client] Dispatching request query to ${isWeb ? 'Web' : 'Mobile'} BFF Gateway...`,
      'read'
    );
    updateNodeData(clientNode, { subLabel: 'Querying BFF...' });

    // Client -> BFF Gateway
    pushPacket(
      clientBffEdge,
      isWeb ? '#22d3ee' : '#38bdf8',
      false,
      () => {
        addLog(
          `[${isWeb ? 'Web' : 'Mobile'} BFF Gateway] Intercepted. Preparing backend API query plan...`,
          'system'
        );
        updateNodeData(bffNode, { subLabel: 'Compiling API sub-calls...' });

        // BFF Gateway -> Core Service
        pushPacket(bffServiceEdge, '#10b981', false, () => {
          addLog('[Product Service] Processing backend aggregate lookup...', 'system');
          updateNodeData('backend_service', { subLabel: 'Querying DB...' });

          // Service -> DB
          pushPacket(
            'e-service-db',
            '#eab308',
            false,
            () => {
              updateNodeData('db_node', { subLabel: 'Committed!' });

              // Replay back
              pushPacket('e-service-db', '#eab308', true, () => {
                updateNodeData('db_node', { subLabel: 'Storage state' });

                pushPacket(bffServiceEdge, '#10b981', true, () => {
                  updateNodeData('backend_service', { subLabel: 'Status: Standing by 💤' });

                  if (isWeb) {
                    // Web BFF: returns full, un-trimmed, uncompressed dataset (480KB)
                    setByteSizeResult(480);
                    addLog(
                      '[Web BFF Gateway] Received core payload. Merging detailed descriptions and full Reviews... (Size: 480KB)',
                      'replicate'
                    );
                    updateNodeData(bffNode, { subLabel: 'Formatting Web View...' });

                    pushPacket(
                      clientBffEdge,
                      '#22d3ee',
                      true,
                      () => {
                        addLog(
                          '🎉 Success! Web Client received rich full payload (480KB). Perfect for large screens on desktop fiber WiFi.',
                          'success'
                        );
                        updateNodeData(clientNode, { subLabel: 'Connection: Fiber WiFi' });
                        updateNodeData(bffNode, { subLabel: 'Pre-aggregating views' });
                        setIsRunning(false);
                      },
                      'data: 480KB'
                    );
                  } else {
                    // Mobile BFF: trims out reviews, compresses images to webp thumbnails (12KB!)
                    setByteSizeResult(12);
                    addLog(
                      '[Mobile BFF Gateway] Received core payload. Trimming review comments, compressing PNGs to WebP, and encoding GZIP... (Size: 12KB)',
                      'success'
                    );
                    updateNodeData(bffNode, { subLabel: 'Filtering Mobile View...' });

                    pushPacket(
                      clientBffEdge,
                      '#38bdf8',
                      true,
                      () => {
                        addLog(
                          '🎉 Success! Mobile Client received highly optimized lightweight payload (12KB). Saves 97% cellular plan bandwidth!',
                          'success'
                        );
                        updateNodeData(clientNode, { subLabel: 'Connection: 4G Cellular' });
                        updateNodeData(bffNode, { subLabel: 'Trimming & compressing' });
                        setIsRunning(false);
                      },
                      'data: 12KB'
                    );
                  }
                });
              });
            },
            'SELECT_ALL'
          );
        });
      },
      clientLabel
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setActiveClient('WEB');
    setByteSizeResult(0);
    setIsRunning(false);
    addLog('BFF Pattern cluster reset.', 'system');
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
            BFF Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">Dedicated BFF Gateway (Interface customizer)</span>
          </div>
        </div>
      </div>

      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> BFF Pattern
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: BACKEND FOR FRONTEND GATEWAYS
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Sharing a single monolithic API Gateway across both Web Browsers and Mobile Apps
          introduces performance issues. Browsers on WiFi can handle heavy, un-trimmed payloads,
          while Mobile Apps on cellular networks need lightweight, trimmed, compressed payloads. The{' '}
          <strong>Backend-For-Frontend (BFF)</strong> pattern resolves this by dedicating a custom
          gateway proxy tailored specifically to each frontend.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Frontend Client
            </h4>
            <ClientTabs
              tabs={[
                { id: 'WEB', label: 'Web Browser (Rich view)' },
                { id: 'MOBILE', label: 'Mobile App (Cellular)' },
              ]}
              activeTab={activeClient}
              onTabChange={(tab) => !isRunning && setActiveClient(tab)}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Payload Optimization metrics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
              <div className="flex justify-between">
                <span className="text-slate-500">BFF Output Payload Size:</span>
                <span
                  className={
                    activeClient === 'MOBILE'
                      ? 'text-emerald-400 font-bold'
                      : 'text-[var(--sb-accent-ink)] font-bold'
                  }
                >
                  {byteSizeResult ? `${byteSizeResult} KB` : 'N/A'}
                </span>
              </div>
              {byteSizeResult === 12 && (
                <div className="text-[9px] text-emerald-400 flex flex-col gap-0.5 pt-1.5 border-t border-slate-900 mt-1">
                  <span>✨ 97% Bandwidth saved by Mobile BFF!</span>
                </div>
              )}
            </div>

            <button
              onClick={handleExecuteBffQuery}
              disabled={isRunning}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Dispatch BFF Ingress Query
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Pattern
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
