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
  Timer,
  Activity,
} from 'lucide-react';

export default function SseStreamLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'SSE_STREAMING_FLOW' | 'SSE_RECONNECT'
  const [scenario, setScenario] = useState('SSE_STREAMING_FLOW');
  const [isRunning, setIsRunning] = useState(false);

  // Connection states
  const [connectionState, setConnectionState] = useState('DISCONNECTED'); // 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'RECONNECTING'
  const [isServerCrashed, setIsServerCrashed] = useState(false);
  const [streamCount, setStreamCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'SSE Streaming Engine ready. Client EventSource waiting to connect.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const streamIntervalRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const isServerCrashedRef = useRef(false);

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
    return () => {
      cancelAnimationFrame(requestRef.current);
      clearInterval(streamIntervalRef.current);
      clearTimeout(reconnectTimeoutRef.current);
    };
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
          label: 'Browser Client',
          subLabel: `EventSource: [${connectionState}]`,
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // SSE Server
      {
        id: 'sse_server',
        type: 'server',
        data: {
          label: 'SSE Streamer',
          subLabel: isServerCrashed ? 'CRASHED (Offline) ❌' : 'text/event-stream socket open',
          color: isServerCrashed ? '#f43f5e' : '#3b82f6',
          isCrashed: isServerCrashed,
          isInteractive: true,
        },
        position: { x: 300, y: 190 },
      },
      // PostgreSQL event source database
      {
        id: 'db_node',
        type: 'db',
        data: { label: 'PostgreSQL DB', subLabel: 'Transactional Event log', color: '#eab308' },
        position: { x: 570, y: 190 },
      },
    ];

    const layoutEdges = [
      // Persistent Connection representation
      {
        id: 'e-client-server',
        source: 'client_app',
        target: 'sse_server',
        type: 'packetEdge',
        style: {
          stroke: connectionState === 'CONNECTED' ? '#10b981' : '#22d3ee',
          strokeWidth: connectionState === 'CONNECTED' ? 3 : 1,
        },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-db-server',
        source: 'db_node',
        target: 'sse_server',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, connectionState, isServerCrashed, setNodes, setEdges]);

  // Execute SSE client eventSource stream connection
  const handleConnectStream = () => {
    if (isRunning || connectionState === 'CONNECTED') return;
    setIsRunning(true);
    setConnectionState('CONNECTING');

    addLog(
      "[Client] Initializing EventSource: `const source = new EventSource('/live-ticker')`",
      'read'
    );
    updateNodeData('client_app', { subLabel: 'Requesting stream...' });

    // Client -> Server (Establish connection)
    pushPacket(
      'e-client-server',
      '#22d3ee',
      false,
      () => {
        if (isServerCrashedRef.current) {
          addLog('❌ [SSE Server] Connection failed: Server is offline.', 'error');
          setConnectionState('RECONNECTING');

          pushPacket('e-client-server', '#f43f5e', true, () => {
            setIsRunning(false);
          });
          return;
        }

        setConnectionState('CONNECTED');
        addLog(
          '🟢 [Client] Connection established! Server replied with headers: `Content-Type: text/event-stream`.',
          'success'
        );

        // Start asynchronous streaming loop
        let count = 0;
        clearInterval(streamIntervalRef.current);
        streamIntervalRef.current = setInterval(() => {
          if (isServerCrashedRef.current) {
            clearInterval(streamIntervalRef.current);
            return;
          }

          count++;
          const price = (100 + Math.sin(count) * 10).toFixed(2);
          const rawFrame = `data: {"price": ${price}}\n\n`;

          addLog(`[SSE Server] Pushing logical frame to socket: ${rawFrame.trim()}`, 'success');

          // DB -> Server (Pull update)
          pushPacket(
            'e-db-server',
            '#eab308',
            false,
            () => {
              if (isServerCrashedRef.current) return;
              // Server -> Client (Unidirectional streaming)
              pushPacket(
                'e-client-server',
                '#10b981',
                true,
                () => {
                  addLog(`🟢 [Client] Received stream event: {"price": ${price}}`, 'replicate');
                  setStreamCount((prev) => prev + 1);
                },
                `data: ${price}`
              );
            },
            'FETCH_TICKER'
          );

          if (count >= 5) {
            clearInterval(streamIntervalRef.current);
            setIsRunning(false);
            addLog(
              '[SSE Server] Completed streaming 5 tickers. Connection maintained open/idle.',
              'system'
            );
          }
        }, 3000);
      },
      'GET_STREAM'
    );
  };

  const handleCrashServer = () => {
    clearInterval(streamIntervalRef.current);
    clearTimeout(reconnectTimeoutRef.current);
    isServerCrashedRef.current = true;
    setIsServerCrashed(true);
    setIsRunning(false);
    setConnectionState('RECONNECTING');
    addLog(
      '💥 [Server Crash] Outage: SSE Server crashed abruptly! Persistent connection terminated.',
      'error'
    );
    addLog(
      '[Client] Browser EventSource immediately enters RECONNECTING state, attempting automatic re-connect loop...',
      'error'
    );

    // Timeout loop to auto-heal server after 6s
    reconnectTimeoutRef.current = setTimeout(() => {
      isServerCrashedRef.current = false;
      setIsServerCrashed(false);
      addLog('[Orchestrator] Server healed and restarted. Downstream active.', 'system');
      addLog(
        '[Client] Browser EventSource automatically reconnected to healed server endpoint! Stream resumed.',
        'success'
      );
      setConnectionState('CONNECTED');
    }, 6000);
  };

  const handleReset = () => {
    packetsRef.current = [];
    clearInterval(streamIntervalRef.current);
    clearTimeout(reconnectTimeoutRef.current);
    isServerCrashedRef.current = false;
    setConnectionState('DISCONNECTED');
    setIsServerCrashed(false);
    setStreamCount(0);
    setIsRunning(false);
    addLog('SSE stream handler reset.', 'system');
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
          nodesDraggable
          zoomOnScroll
          panOnDrag
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            SSE Stream Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">Persistent HTTP socket (Unidirectional, green)</span>
          </div>
          <div className="flex items-center gap-2 text-rose-500 font-bold">
            {isServerCrashed && (
              <span>⚠️ Connection dropped. Browser automatic reconnect active...</span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Activity className="text-[var(--sb-accent-ink)]" size={24} /> Server-Sent Events
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: UNIDIRECTIONAL HTTP STREAMING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Polling databases continuously creates expensive HTTP connection sockets on every request,
          overloading databases. <strong>Server-Sent Events (SSE)</strong> solves this. The browser
          opens a single persistent HTTP connection (
          <code>const source = new EventSource('/stream')</code>). Once open, the server streams
          real-time updates unidirectionally over the same TCP socket. SSE features automatic
          browser reconnection on failures out-of-the-box.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select SSE Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'SSE_STREAMING_FLOW', label: 'Unidirectional Stream' },
                { id: 'SSE_RECONNECT', label: 'Auto-Reconnection' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'SSE_STREAMING_FLOW' ? 'Unidirectional Stream Processing' : 'Automatic Reconnection on Failures'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Stream Diagnostics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
              <div className="flex justify-between">
                <span className="text-slate-500">EventSource State:</span>
                <span
                  className={`font-bold ${connectionState === 'CONNECTED' ? 'text-emerald-400' : connectionState === 'RECONNECTING' ? 'text-yellow-400 animate-pulse' : 'text-red-400'}`}
                >
                  {connectionState}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Received Stream Events:</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">{streamCount} updates</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleConnectStream}
                disabled={isRunning || connectionState === 'CONNECTED'}
                className="flex-grow sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={12} className={isRunning ? 'animate-spin' : ''} /> Establish
                EventSource Link
              </button>

              {scenario === 'SSE_RECONNECT' && (
                <button
                  onClick={handleCrashServer}
                  disabled={isServerCrashed || connectionState !== 'CONNECTED'}
                  className="px-3 border border-red-500/20 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded text-xs transition-colors cursor-pointer"
                >
                  Crash Server
                </button>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Protocol State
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
