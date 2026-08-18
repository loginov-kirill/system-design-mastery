import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Layers, Play, RefreshCw, Send, Database, Server, Timer } from 'lucide-react';

export default function WriteThroughLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const [scenario, setScenario] = useState('WRITE_THROUGH_FLOW');
  const [isRunning, setIsRunning] = useState(false);

  const [dbVal, setDbVal] = useState(100);
  const [cacheVal, setCacheVal] = useState(100);
  const [writeLatency, setWriteLatency] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Write-Through Caching system active. Synchronous consistency enabled.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();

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

  useEffect(() => {
    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Web Client',
          subLabel: 'Triggering writes',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      {
        id: 'app_service',
        type: 'server',
        data: {
          label: 'App Server',
          subLabel: isRunning ? '⚡ Processing...' : 'Status: Standing by',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      {
        id: 'redis_cache',
        type: 'cache',
        data: { label: 'Redis Cache', subLabel: `Cached: $${cacheVal}`, color: '#ec4899' },
        position: { x: 550, y: 50 },
      },
      {
        id: 'db_node',
        type: 'db',
        data: { label: 'Primary DB', subLabel: `Disk Balance: $${dbVal}`, color: '#eab308' },
        position: { x: 550, y: 310 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-app',
        source: 'client_app',
        target: 'app_service',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-app-cache',
        source: 'app_service',
        target: 'redis_cache',
        type: 'packetEdge',
        style: { stroke: '#ec4899' },
        data: { color: '#ec4899', packets: [] },
      },
      {
        id: 'e-app-db',
        source: 'app_service',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [cacheVal, dbVal, isRunning, setNodes, setEdges]);

  const handleWriteThrough = (newVal) => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`[Client] Initiating Write-Through transaction (SET balance = $${newVal})...`, 'read');
    setWriteLatency(120); // Sync latency simulation

    pushPacket('e-client-app', '#22d3ee', false, () => {
      addLog('[App Server] Writing synchronously to Redis Cache first...', 'system');

      pushPacket(
        'e-app-cache',
        '#ec4899',
        false,
        () => {
          setCacheVal(newVal);
          addLog(
            `[Redis Cache] Memory committed: $${newVal}. Appending write synchronously to Postgres DB...`,
            'success'
          );

          pushPacket(
            'e-app-db',
            '#eab308',
            false,
            () => {
              setDbVal(newVal);
              addLog(`[Primary DB] SQL committed: balance set to $${newVal} on disk.`, 'success');

              pushPacket('e-app-db', '#eab308', true, () => {
                pushPacket('e-app-cache', '#ec4899', true, () => {
                  pushPacket(
                    'e-client-app',
                    '#10b981',
                    true,
                    () => {
                      addLog(
                        '✅ Write-Through transaction completed synchronously in 120ms (Consistently secured).',
                        'success'
                      );
                      setIsRunning(false);
                    },
                    '201 Created'
                  );
                });
              });
            },
            'SQL_WRITE'
          );
        },
        'SET_CACHE'
      );
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setDbVal(100);
    setCacheVal(100);
    setWriteLatency(0);
    setIsRunning(false);
    addLog('Write-Through Caching system reset.', 'system');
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
      </div>

      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Write-Through
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: SYNCHRONOUS CACHE PERSISTENCE
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          The <strong>Write-Through Caching</strong> pattern guarantees absolute data consistency by
          synchronously writing updates to both the cache store and the backend relational database
          before returning a success status to the client. This avoids stale cache reads but
          increases transaction latency.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              Write-Through Transaction
            </h4>
            <div className="flex gap-2">
              <button
                onClick={() => handleWriteThrough(150)}
                disabled={isRunning}
                className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Write balance = $150
              </button>
              <button
                onClick={() => handleWriteThrough(200)}
                disabled={isRunning}
                className="flex-1 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                Write balance = $200
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              Transaction Statistics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction Latency:</span>
                <span className="text-yellow-400 font-bold">
                  {writeLatency} ms (Blocking Disk I/O)
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={handleReset}
            className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
          >
            Reset State
          </button>
        </div>

        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-44" />
        </div>
      </div>
    </div>
  );
}
