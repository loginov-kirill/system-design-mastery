import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Layers, Play, RefreshCw, Send, Database, Server, Timer, Activity } from 'lucide-react';

export default function WebSocketsLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'FULL_DUPLEX_CHAT' | 'WS_HANDSHAKE'
  const [scenario, setScenario] = useState('FULL_DUPLEX_CHAT');
  const [isRunning, setIsRunning] = useState(false);

  // WebSocket Connection state: 'DISCONNECTED' | 'HANDSHAKING' | 'CONNECTED'
  const [wsState, setWsState] = useState('DISCONNECTED');
  const [chatMessages, setChatMessages] = useState([]);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'WebSocket server ready. Client browser waiting to Switch Protocols.',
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
          label: 'Browser Client',
          subLabel: `WS State: [${wsState}]`,
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // WebSocket Gateway Node
      {
        id: 'ws_server',
        type: 'server',
        data: {
          label: 'WebSocket Server',
          subLabel:
            wsState === 'CONNECTED' ? '🟢 Sockets: 1 Persistent TCP' : 'Status: Standing by 💤',
          color: wsState === 'CONNECTED' ? '#10b981' : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 300, y: 190 },
      },
      // Redis Ticker Bus
      {
        id: 'redis_node',
        type: 'db',
        data: { label: 'Redis Pub/Sub', subLabel: 'Pub/Sub Stream channels', color: '#ec4899' },
        position: { x: 570, y: 190 },
      },
    ];

    const layoutEdges = [
      // Persistent full duplex TCP edge (thick green when connected)
      {
        id: 'e-client-server',
        source: 'client_app',
        target: 'ws_server',
        type: 'packetEdge',
        style: {
          stroke: wsState === 'CONNECTED' ? '#10b981' : '#22d3ee',
          strokeWidth: wsState === 'CONNECTED' ? 3 : 1,
        },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-redis-server',
        source: 'redis_node',
        target: 'ws_server',
        type: 'packetEdge',
        style: { stroke: '#ec4899' },
        data: { color: '#ec4899', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, wsState, setNodes, setEdges]);

  // Execute Switch protocols handshake
  const handleConnectWebSocket = () => {
    if (isRunning || wsState === 'CONNECTED') return;
    setIsRunning(true);
    setWsState('HANDSHAKING');

    addLog(
      '[Client] Initiating WebSocket Handshake: `GET ws://realtime.app/stream` with headers: `Upgrade: websocket`, `Connection: Upgrade`',
      'read'
    );
    updateNodeData('client_app', { subLabel: 'Handshaking...' });

    // Client -> Server (HTTP Upgrade Handshake request)
    pushPacket(
      'e-client-server',
      '#22d3ee',
      false,
      () => {
        addLog(
          '[WebSocket Server] Handshake received. Validating connection. Replying HTTP 101 Switching Protocols...',
          'system'
        );
        updateNodeData('ws_server', { subLabel: '101 Switching Protocols...' });

        // Server -> Client (HTTP 101 Upgrade ACK response)
        pushPacket(
          'e-client-server',
          '#10b981',
          true,
          () => {
            setWsState('CONNECTED');
            addLog(
              '🟢 [WebSocket Client] Connection switched successfully! Persistent TCP full-duplex socket is now OPEN.',
              'success'
            );
            setIsRunning(false);
          },
          '101 SWITCH_PROTO'
        );
      },
      'UPGRADE_WS'
    );
  };

  // Dispatch full duplex bidirection chat transfers
  const handleSendChatMessage = (textVal) => {
    if (wsState !== 'CONNECTED' || isRunning) return;
    setIsRunning(true);

    addLog(`[Client] Sending chat message packet: "${textVal}"`, 'read');
    updateNodeData('client_app', { subLabel: 'Sending message...' });

    // Client -> WS Server (Upstream stream write)
    pushPacket(
      'e-client-server',
      '#22d3ee',
      false,
      () => {
        addLog(`[WebSocket Server] Broadcasted message to Redis Pub/Sub room topic...`, 'system');

        // WS Server -> Redis Node
        pushPacket('e-redis-server', '#ec4899', false, () => {
          addLog(`[Redis Pub/Sub] Published event to all subscriber worker processes.`, 'success');

          // Redis -> WS Server (Replication pull back)
          pushPacket('e-redis-server', '#ec4899', true, () => {
            // Concurrently push downstream back to Client (Bidirectional!)
            addLog(
              '[WebSocket Server] Pushing message downstream to browser client persistently...',
              'system'
            );

            pushPacket(
              'e-client-server',
              '#10b981',
              true,
              () => {
                setChatMessages((prev) => [...prev, { from: 'Self', text: textVal }]);
                addLog(
                  `🟢 [Client] Received downstream chat feed update: "Self: ${textVal}".`,
                  'replicate'
                );
                updateNodeData('client_app', { subLabel: 'WS State: [CONNECTED]' });
                setIsRunning(false);
              },
              `feed: "${textVal}"`
            );
          });
        });
      },
      `text: "${textVal}"`
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setWsState('DISCONNECTED');
    setChatMessages([]);
    setIsRunning(false);
    addLog('WebSocket full-duplex connection reset.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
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
          className="bg-[#050510]"
          nodesDraggable
          zoomOnScroll
          panOnDrag
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 bg-[#0a0f1e]/90 border border-cyan-500/20 rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-cyan-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            WebSocket Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">TCP Socket Open (Full-Duplex stream)</span>
          </div>
        </div>
      </div>

      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> WebSockets
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: FULL-DUPLEX PERSISTENT CONNECTION
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard HTTP requests are unidirectional and short-lived, forcing expensive headers on
          every polling loop. <strong>WebSockets</strong> solve this by performing a single initial
          HTTP upgrade handshake, establishing a long-lived, persistent{' '}
          <strong>Full-Duplex TCP Connection</strong>. This enables sub-millisecond bidirectional
          communication, perfect for live chat and collaborative workspaces.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Handshake Configuration
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1.5 mb-2">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Connection State:</span>
                <span
                  className={`font-bold ${wsState === 'CONNECTED' ? 'text-emerald-400 animate-pulse' : wsState === 'HANDSHAKING' ? 'text-yellow-400 animate-pulse' : 'text-red-400'}`}
                >
                  {wsState}
                </span>
              </div>
            </div>

            <button
              onClick={handleConnectWebSocket}
              disabled={isRunning || wsState === 'CONNECTED'}
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={12} className={wsState === 'HANDSHAKING' ? 'animate-spin' : ''} />{' '}
              SWITCH PROTOCOLS (Handshake)
            </button>
          </div>

          {wsState === 'CONNECTED' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Full-Duplex Bidirectional Chat
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal">
                Persistent link active! Click write options below to send upstream chat frames and
                see them immediately replicated downstream.
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => handleSendChatMessage('Hello Team!')}
                  disabled={isRunning}
                  className="flex-grow bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer disabled:opacity-50"
                >
                  Send: "Hello Team!"
                </button>
                <button
                  onClick={() => handleSendChatMessage('Any Updates?')}
                  disabled={isRunning}
                  className="flex-grow border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-bold py-1.5 rounded text-xs cursor-pointer disabled:opacity-50"
                >
                  Send: "Any Updates?"
                </button>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Connection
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
