import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import LabControlPanel from '../components/LabControlPanel';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Layers,
  Play,
  RefreshCw,
  Zap,
  Server,
  Database,
  Plus,
  Minus,
  RotateCcw,
} from 'lucide-react';

export default function EventDrivenLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tabs: 'CQRS_FLOW' | 'REPLAY_LOG'
  const [scenario, setScenario] = useState('CQRS_FLOW');
  const [isSending, setIsSending] = useState(false);

  // States
  const [eventLog, setEventLog] = useState([
    { id: 101, type: 'AccountOpened', payload: { owner: 'Alice', balance: 100 } },
  ]);
  const [readDbBalance, setReadDbBalance] = useState(100);
  const [isReplaying, setIsReplaying] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Event-Driven Ledger active. Event Store holds immutable stream of events.',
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

  // Push packets onto canvas edges
  const pushPacket = useCallback(
    (edgeId, color, reverse = false, onComplete = null, label = '', speed = 0.02) => {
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

  // Animation Loop
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.02;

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

  // Synchronize React Flow nodes with state
  useEffect(() => {
    const layoutNodes = [
      {
        id: 'client',
        type: 'client',
        data: {
          label: 'Client App',
          subLabel: `Read Balance: $${readDbBalance}`,
          color: '#0ff',
          isInteractive: true,
        },
        position: { x: 50, y: 220 },
      },
      {
        id: 'event_store',
        type: 'database',
        data: {
          label: 'Event Store (Ledger)',
          subLabel: `Log size: ${eventLog.length} events`,
          color: '#ec4899',
          isInteractive: true,
        },
        position: { x: 340, y: 90 },
      },
      {
        id: 'read_db',
        type: 'database',
        data: {
          label: 'Read View DB',
          subLabel: `Cached Balance: $${readDbBalance}`,
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 340, y: 350 },
      },
      {
        id: 'projector_service',
        type: 'server',
        data: {
          label: 'Projection Engine',
          subLabel: isReplaying ? 'Replaying Log... ⚙️' : 'Status: Tailing Log 💤',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 620, y: 220 },
      },
    ];

    setNodes(layoutNodes);
  }, [eventLog, readDbBalance, isReplaying, setNodes]);

  // Synchronize React Flow edges (split Command & Query paths!)
  useEffect(() => {
    setEdges([
      // Command Write Path (Client -> Event Store)
      {
        id: 'e-client-command',
        source: 'client',
        target: 'event_store',
        type: 'packetEdge',
        style: { stroke: '#ec4899' },
        data: { color: '#ec4899', packets: [] },
      },

      // Async Projection Stream (Event Store -> Projector -> Read DB)
      {
        id: 'e-log-projector',
        source: 'event_store',
        target: 'projector_service',
        type: 'packetEdge',
        style: { stroke: '#a855f7', strokeDasharray: '3 3' },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-projector-view',
        source: 'projector_service',
        target: 'read_db',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#3b82f6', packets: [] },
      },

      // Query Read Path (Client -> Read DB)
      {
        id: 'e-client-query',
        source: 'client',
        target: 'read_db',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
    ]);
  }, [setEdges]);

  // Execute a banking operation (Command)
  const handleBankingCommand = (type, amount) => {
    if (isSending || isReplaying) return;
    setIsSending(true);

    const eventId = 101 + eventLog.length;
    const newEvent = {
      id: eventId,
      type: type === 'deposit' ? 'MoneyDeposited' : 'MoneyWithdrawn',
      payload: { amount },
    };

    addLog(
      `[CQRS Command] Client sending "${type.toUpperCase()} $${amount}" transaction request.`,
      'write'
    );

    // 1. Send Command (Client -> Event Store)
    pushPacket(
      'e-client-command',
      '#ec4899',
      false,
      () => {
        // Event Store registers immutable event
        setEventLog((prev) => [...prev, newEvent]);
        addLog(
          `[Event Store] Appended immutable event "${newEvent.type} (ID: ${eventId})" to journal log.`,
          'write'
        );

        // 2. Event Log broadcasted to Projection Worker
        addLog(
          `[Projection Engine] Detected event log update. Processing event ID: ${eventId}...`,
          'replicate'
        );

        pushPacket(
          'e-log-projector',
          '#a855f7',
          false,
          () => {
            // Projector resolves math and updates Read View DB
            const delta = type === 'deposit' ? amount : -amount;
            const targetBalance = readDbBalance + delta;
            addLog(
              `[Projection Engine] Solved balance math. Committing updated Projection view state to Read DB: balance = $${targetBalance}.`,
              'replicate'
            );

            pushPacket(
              'e-projector-view',
              '#3b82f6',
              false,
              () => {
                setReadDbBalance(targetBalance);
                addLog(
                  `[Read DB] Projection updated! Read View DB balance is now $${targetBalance}.`,
                  'success'
                );
                setIsSending(false);
              },
              `SET $${targetBalance}`
            );
          },
          `${newEvent.type}`
        );
      },
      `${type.toUpperCase()}`
    );
  };

  // Replay Event Log from scratch (Rebuild state!)
  const handleReplayLog = () => {
    if (isSending || isReplaying) return;
    setIsReplaying(true);

    addLog(
      `🔄 Replay Triggered! Wiping Read View DB state to $0 to rebuild balance from journal logs.`,
      'system'
    );
    setReadDbBalance(0);

    let idx = 0;
    let computedBalance = 0;

    const processNextReplayEvent = () => {
      if (idx >= eventLog.length) {
        addLog(
          `🎉 State restoration complete! Rebuilt balance successfully to $${computedBalance} via replaying ${eventLog.length} events.`,
          'success'
        );
        setIsReplaying(false);
        return;
      }

      const current = eventLog[idx];
      let delta = 0;
      if (current.type === 'AccountOpened') {
        delta = current.payload.balance;
      } else if (current.type === 'MoneyDeposited') {
        delta = current.payload.amount;
      } else if (current.type === 'MoneyWithdrawn') {
        delta = -current.payload.amount;
      }

      computedBalance += delta;
      const currentBalance = computedBalance;

      addLog(`[Replay Log] Replaying event #${current.id}: "${current.type}" ...`, 'replicate');

      // Push Replay packet from Log -> Projector -> Read DB
      pushPacket(
        'e-log-projector',
        '#a855f7',
        false,
        () => {
          pushPacket(
            'e-projector-view',
            '#3b82f6',
            false,
            () => {
              setReadDbBalance(currentBalance);
              idx++;
              setTimeout(processNextReplayEvent, 500); // delay between events
            },
            `SET $${currentBalance}`
          );
        },
        `${current.type}`
      );
    };

    setTimeout(processNextReplayEvent, 800);
  };

  // Client queries the Read DB (Read query path)
  const handleClientQuery = () => {
    if (isSending || isReplaying) return;
    setIsSending(true);

    addLog(`[CQRS Query] Client querying Read View DB: GET /balance`, 'read');

    // Client -> Read DB (Query path)
    pushPacket(
      'e-client-query',
      '#3b82f6',
      false,
      () => {
        addLog(
          `[Read DB] Returned read-optimized balance directly: $${readDbBalance}. (No heavy journal math needed!)`,
          'read'
        );

        pushPacket(
          'e-client-query',
          '#3b82f6',
          true,
          () => {
            addLog(`✅ Query complete! Client read current balance: $${readDbBalance}.`, 'success');
            setIsSending(false);
          },
          `$${readDbBalance}`
        );
      },
      'GET /balance'
    );
  };

  const handleReset = () => {
    if (isSending || isReplaying) return;
    setEventLog([{ id: 101, type: 'AccountOpened', payload: { owner: 'Alice', balance: 100 } }]);
    setReadDbBalance(100);
    addLog('Event log wiped and reset to initial state.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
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
          className="bg-[#050510]"
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 bg-[#0a0f1e]/90 border border-pink-500/20 rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-pink-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            CQRS Pipeline Paths
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-0.5 bg-[#ec4899] inline-block" />
            <span className="text-pink-400">Command (Write) Path</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-0.5 bg-[#3b82f6] inline-block" />
            <span className="text-blue-400">Query (Read) Path</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-0.5 border-t border-dashed border-[#a855f7] inline-block" />
            <span className="text-purple-400">Asynchronous Projection</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Control Panel */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Zap className="text-pink-400" size={24} /> Event-Driven Design
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-pink-500/70 uppercase font-black mb-4">
          CONCEPT: CQRS & EVENT SOURCING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Event Sourcing logs every state change as an immutable journal of events. CQRS separates
          your Write (Command) path from your Read (Query) path to maximize transaction performance
          and consistency.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          {/* Tab Selection */}
          <div className="space-y-1">
            <span className="text-slate-500 font-bold text-xs uppercase tracking-wider block font-mono">
              Select Architecture Concept
            </span>
            <ClientTabs
              tabs={[
                { id: 'CQRS_FLOW', label: 'Command & Query split' },
                { id: 'REPLAY_LOG', label: 'Journal Log Replay' },
              ]}
              activeTab={scenario}
              onTabChange={(tabId) => {
                setScenario(tabId);
                addLog(
                  `Switched architectural scenario focus to: ${tabId === 'CQRS_FLOW' ? 'CQRS Path Separation' : 'Event log state replay'}.`,
                  'system'
                );
              }}
            />
          </div>

          {/* Educational Insights */}
          <div className="bg-slate-900/40 p-3 rounded border border-slate-800 text-[10px] text-slate-400 leading-relaxed font-mono">
            {scenario === 'CQRS_FLOW' ? (
              <span>
                💡 <b>CQRS Split:</b> Notice how writes bypass the Read DB completely. They register
                inside the high-performance Event Store. Background projectors then tail the event
                stream and asynchronously assemble read-optimized views inside the Read DB.
              </span>
            ) : (
              <span>
                💡 <b>Log Replaying:</b> Because the event store is a complete, immutable history of
                state mutations, we can reconstruct the final balance at any moment from scratch, or
                replay past timelines to backfill new reporting views!
              </span>
            )}
          </div>

          {/* User commands */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="text-pink-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Zap size={14} /> Send Command (Writes)
            </div>

            <p className="text-[10px] text-slate-400 leading-normal">
              These commands write exclusively to the immutable Event Store journal.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleBankingCommand('deposit', 50)}
                disabled={isSending || isReplaying}
                className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-pink-400 border border-pink-500/20 py-2 rounded text-xs font-mono font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus size={12} /> Deposit $50
              </button>

              <button
                onClick={() => handleBankingCommand('withdraw', 20)}
                disabled={isSending || isReplaying || readDbBalance < 20}
                className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-pink-400 border border-pink-500/20 py-2 rounded text-xs font-mono font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Minus size={12} /> Withdraw $20
              </button>
            </div>
          </div>

          {/* Query operations & replay */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="text-blue-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Database size={14} /> Query View or Rebuild State
            </div>

            <button
              onClick={handleClientQuery}
              disabled={isSending || isReplaying}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-mono text-xs py-2 rounded font-bold transition-all shadow-[0_0_10px_rgba(59,130,246,0.15)] cursor-pointer"
            >
              Query Balance View (GET /balance)
            </button>

            {scenario === 'REPLAY_LOG' && (
              <button
                onClick={handleReplayLog}
                disabled={isSending || isReplaying || eventLog.length <= 1}
                className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-mono text-xs py-2 rounded font-bold flex items-center justify-center gap-1.5 transition-all mt-1 shadow-[0_0_10px_rgba(168,85,247,0.15)] cursor-pointer"
              >
                <RotateCcw size={12} /> Replay Logs & Rebuild State
              </button>
            )}
          </div>

          {/* Immutable ledger log inspector */}
          <div className="bg-slate-900/40 border border-slate-800 rounded p-4 space-y-2.5">
            <div className="text-slate-400 font-bold text-[11px] uppercase tracking-wider flex justify-between items-center font-mono border-b border-slate-800 pb-1.5">
              <span className="flex items-center gap-1">
                <Layers size={14} /> Event Store Journal
              </span>
              <span className="text-[10px] bg-pink-500/10 border border-pink-500/20 text-pink-400 px-2 rounded font-bold">
                APPEND-ONLY
              </span>
            </div>

            <div className="space-y-1 max-h-32 overflow-y-auto pr-1 font-mono text-[9px] custom-scrollbar">
              {eventLog.map((event, idx) => (
                <div
                  key={`${event.id}-${idx}`}
                  className="bg-pink-950/10 border border-pink-500/10 rounded p-1.5 text-slate-300 flex justify-between items-center"
                >
                  <div>
                    <span className="text-pink-400 font-bold">#{event.id}</span>
                    <span className="ml-2 font-black text-slate-300">{event.type}</span>
                  </div>
                  <span className="text-slate-500 text-[8px] italic">
                    {event.type === 'AccountOpened'
                      ? `owner:"${event.payload.owner}"`
                      : `amount: $${event.payload.amount}`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Real-time System Event Terminal */}
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />

          <button
            onClick={handleReset}
            disabled={isSending || isReplaying}
            className="w-full py-2 border border-slate-700 text-slate-400 text-[10px] font-mono rounded hover:bg-slate-850 hover:text-white transition-colors cursor-pointer"
          >
            Reset Event Store
          </button>
        </div>
      </div>
    </div>
  );
}
