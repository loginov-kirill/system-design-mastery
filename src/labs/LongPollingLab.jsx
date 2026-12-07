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
  AlertTriangle,
} from 'lucide-react';

export default function LongPollingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'LONG_POLL_CYCLE' | 'SHORT_POLLING'
  const [scenario, setScenario] = useState('LONG_POLL_CYCLE');
  const [isRunning, setIsRunning] = useState(false);

  // States
  const [dbDataCount, setDbDataCount] = useState(0);
  const [pollCount, setPollCount] = useState(0);
  const [cpuLoad, setCpuLoad] = useState(5); // % CPU load on Database

  // Long Poll holding timeout
  const [holdRemaining, setHoldRemaining] = useState(20); // 20s max hold

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Long Polling Server online. Ready to hold HTTP request sockets.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const pollTimerRef = useRef(null);
  const holdRemainingRef = useRef(20);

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
          subLabel: isRunning ? `HTTP poll request open` : 'Status: Standing by 💤',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Long Poll Server Node
      {
        id: 'web_server',
        type: 'server',
        data: {
          label: 'Long Poll Server',
          subLabel: isRunning ? `Holding request (${holdRemaining}s left)` : 'Holding sockets: 0',
          color: isRunning ? '#10b981' : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 300, y: 190 },
      },
      // PostgreSQL database Node
      {
        id: 'db_node',
        type: 'db',
        data: {
          label: 'PostgreSQL DB',
          subLabel: `CPU Load: ${cpuLoad}% • Records: ${dbDataCount}`,
          color: '#eab308',
        },
        position: { x: 550, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-server',
        source: 'client_app',
        target: 'web_server',
        type: 'packetEdge',
        style: { stroke: isRunning ? '#10b981' : '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-server-db',
        source: 'web_server',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, isRunning, holdRemaining, dbDataCount, cpuLoad, setNodes, setEdges]);

  // Dynamic Polling timers
  useEffect(() => {
    if (scenario === 'SHORT_POLLING' && isRunning) {
      clearInterval(pollTimerRef.current);

      // Short Polling active loop: fire request every 1.5 seconds
      pollTimerRef.current = setInterval(() => {
        setPollCount((p) => p + 1);
        setCpuLoad(35); // high DB load
        addLog('[Client] Short Poll: GET /updates?since=10:04:02', 'read');

        pushPacket('e-client-server', '#f43f5e', false, () => {
          pushPacket(
            'e-client-server',
            '#f43f5e',
            true,
            () => {
              addLog(
                '[Long Poll Server] Short Poll reply: HTTP 200 OK (No new data). Connection closed.',
                'system'
              );
              setCpuLoad(5);
            },
            '304_NOT_MODIFIED'
          );
        });
      }, 1500);
    } else if (scenario === 'LONG_POLL_CYCLE' && isRunning) {
      clearInterval(pollTimerRef.current);

      // Long Polling countdown timer
      pollTimerRef.current = setInterval(() => {
        if (holdRemainingRef.current <= 1) {
          // Timeout reached: close connection, return empty and immediately reopen!
          holdRemainingRef.current = 20;
          setHoldRemaining(20);
          addLog(
            '⏳ [Long Poll Timeout] 20s elapsed with no new database updates. Returning HTTP 304 (Not Modified). Connection closed.',
            'system'
          );

          pushPacket('e-client-server', '#22d3ee', true, () => {
            addLog(
              '[Client] Browser automatically re-opened fresh Long Poll HTTP request socket...',
              'replicate'
            );
            holdRemainingRef.current = 20;
            setHoldRemaining(20);
          });
        } else {
          holdRemainingRef.current -= 1;
          setHoldRemaining(holdRemainingRef.current);
        }
      }, 1000);
    } else {
      clearInterval(pollTimerRef.current);
    }

    return () => clearInterval(pollTimerRef.current);
  }, [scenario, isRunning]);

  // Start Long Polling sequence
  const handleStartLongPoll = () => {
    if (isRunning) return;
    setIsRunning(true);
    holdRemainingRef.current = 20;
    setHoldRemaining(20);
    setPollCount(1);

    addLog(
      '[Client] Initializing Long Poll: `GET /dashboard/updates` HTTP request socket opened.',
      'read'
    );

    // Client -> Server (Open and hold request)
    pushPacket(
      'e-client-server',
      '#22d3ee',
      false,
      () => {
        addLog(
          '[Long Poll Server] Request received. No new updates. Suspending thread, keeping socket OPEN.',
          'system'
        );
      },
      'GET_LONG_POLL'
    );
  };

  // Insert database write to resolve/flush long poll request
  const handleInsertRecord = () => {
    if (!isRunning || scenario === 'SHORT_POLLING') return;

    addLog('[Developer] Manually committed write transaction: INSERT INTO invoices...', 'write');
    updateNodeData('web_server', { subLabel: 'Event Detected! Flushing...' });

    // Server -> DB (Write SQL)
    pushPacket(
      'e-server-db',
      '#eab308',
      false,
      () => {
        setDbDataCount((c) => c + 1);
        addLog(
          '[PostgreSQL DB] Commited row successfully. Triggering notification listener...',
          'success'
        );

        // DB -> Server -> Client (Flush held socket)
        pushPacket('e-server-db', '#eab308', true, () => {
          addLog(
            '[Long Poll Server] Event detected! Resolving held socket. Returning data payload immediately.',
            'success'
          );

          pushPacket(
            'e-client-server',
            '#10b981',
            true,
            () => {
              addLog(
                '🟢 [Client] Received long-poll response payload. Connection closed.',
                'success'
              );

              // Browser immediately opens a new long-poll request to maintain real-time sync!
              addLog(
                '[Client] Browser immediately re-opens a fresh Long Poll HTTP socket.',
                'replicate'
              );
              setPollCount((p) => p + 1);
              holdRemainingRef.current = 20;
              setHoldRemaining(20);

              pushPacket('e-client-server', '#22d3ee', false, () => {
                addLog(
                  '[Long Poll Server] Held fresh socket. Standing by for next database event...',
                  'system'
                );
              });
            },
            'DATA_PAYLOAD'
          );
        });
      },
      'INSERT_ROW'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    clearInterval(pollTimerRef.current);
    setDbDataCount(0);
    setPollCount(0);
    setCpuLoad(5);
    holdRemainingRef.current = 20;
    setHoldRemaining(20);
    setIsRunning(false);
    addLog('Long Polling lifecycle simulator reset.', 'system');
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
            Polling Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">HTTP Connection held OPEN by server (Long Poll)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block animate-pulse" />
            <span className="text-rose-500 font-bold">
              Continuous rapid query hits (Short Poll CPU spike)
            </span>
          </div>
        </div>
      </div>

      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Long Polling
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: SUSPENDED HTTP SOCKET REAL-TIME SYNC
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Short polling hammers databases with redundant queries, wasting thread counts and
          networking bandwidth. <strong>Long Polling</strong> solves this. The client opens an HTTP
          socket, but the server suspends the request, keeping the socket <strong>OPEN</strong>{' '}
          until a database update occurs. Once data arrives, the server flushes the payload, closing
          the connection, and the client browser immediately opens a fresh long-poll request.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Polling Strategy
            </h4>
            <ClientTabs
              tabs={[
                { id: 'LONG_POLL_CYCLE', label: 'Long Polling (Hold)' },
                { id: 'SHORT_POLLING', label: 'Short Polling (Spike)' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
          </div>

          {scenario === 'LONG_POLL_CYCLE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Suspended Connection Lifecycle
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal mb-1">
                Click Launch. Client opens a single HTTP request held by the server. Click 'Insert
                Record' to trigger a database update: watch the server immediately resolve the held
                socket and the browser instantly reopen a new one!
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Long Poll Sockets Opened:</span>
                  <span className="text-[var(--sb-accent-ink)] font-bold">{pollCount} sockets</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Socket Holding TTL:</span>
                  <span className="text-yellow-400 font-bold animate-pulse">
                    {isRunning ? `${holdRemaining}s left` : 'CLOSED'}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleStartLongPoll}
                  disabled={isRunning}
                  className="flex-1 sb-btn-primary py-1.5 rounded text-xs cursor-pointer disabled:opacity-50"
                >
                  Launch Long Poll
                </button>
                <button
                  onClick={handleInsertRecord}
                  disabled={!isRunning}
                  className="flex-1 border border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10 font-mono py-1.5 rounded text-xs cursor-pointer disabled:opacity-30"
                >
                  Insert DB Record
                </button>
              </div>
            </div>
          )}

          {scenario === 'SHORT_POLLING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1.5">
                <AlertTriangle size={14} /> Short Polling Resource Exhaustion
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed mb-2">
                Click Launch. Watch the client relentlessly flood the server with HTTP GET requests
                every 1.5 seconds. Notice the Database CPU load spike continuously to 35% despite no
                new data being generated!
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">HTTP Queries Fired:</span>
                  <span className="text-red-400 font-bold">{pollCount} requests</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Postgre CPU Load:</span>
                  <span
                    className={`font-semibold ${cpuLoad > 30 ? 'text-red-500 animate-pulse font-bold' : 'text-slate-400'}`}
                  >
                    {cpuLoad}% CPU
                  </span>
                </div>
              </div>

              <button
                onClick={() => setIsRunning(true)}
                disabled={isRunning}
                className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                Launch Short Polling Loop
              </button>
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
