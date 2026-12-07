import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  RefreshCw,
  Play,
  Send,
  Plus,
  Trash,
  Database,
  Server,
  Cpu,
  Layers,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

export default function EventSourcingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'APPEND_LOG' | 'RECONSTITUTION' | 'CONCURRENCY_OCC'
  const [scenario, setScenario] = useState('APPEND_LOG');
  const [isRunning, setIsRunning] = useState(false);

  // Core Sourcing Logs/Journal State
  const [eventLog, setEventLog] = useState([
    { id: 101, type: 'AccountOpened', payload: { deposit: 100 }, version: 1 },
    { id: 102, type: 'MoneyDeposited', payload: { amount: 50 }, version: 2 },
    { id: 103, type: 'MoneyWithdrawn', payload: { amount: 30 }, version: 3 },
  ]);

  // Snapshot State
  const [snapshot, setSnapshot] = useState(null); // null or { balance: X, lastEventId: Y }

  // Interactive Simulation State
  const [activeBalance, setActiveBalance] = useState(120); // calculated current reconstituted state
  const [reconstitutingVal, setReconstitutingVal] = useState(0);
  const [reconstitutionStep, setReconstitutionStep] = useState(null); // 'idle' | 'snapshot' | 'event_fetch' | 'complete'

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Event Sourcing engine active. Ledger state is calculated by replaying events.',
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

  // Sync React Flow nodes & edges
  useEffect(() => {
    const showSnapshot = scenario === 'RECONSTITUTION';
    const isOcc = scenario === 'CONCURRENCY_OCC';

    const layoutNodes = [
      {
        id: 'client',
        type: 'client',
        data: {
          label: isOcc ? 'Client Node A' : 'Client App',
          subLabel: isOcc ? 'Version Read: v3' : `Calculated State: $${activeBalance}`,
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 40, y: isOcc ? 100 : 200 },
      },
      {
        id: 'sourcing_engine',
        type: 'server',
        data: {
          label: 'Event Sourcing Engine',
          subLabel: reconstitutionStep
            ? `Reconstitution: ${reconstitutionStep}`
            : 'Ready to accept events',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 260, y: 200 },
      },
      {
        id: 'event_store_db',
        type: 'db',
        data: {
          label: 'Event Journal (SQL)',
          subLabel: `Size: ${eventLog.length} events (v${eventLog.length})`,
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 540, y: 110 },
      },
    ];

    if (showSnapshot) {
      layoutNodes.push({
        id: 'snapshot_db',
        type: 'db',
        data: {
          label: 'Snapshot Store',
          subLabel: snapshot
            ? `Checkpoint: Event #${snapshot.lastEventId} ($${snapshot.balance})`
            : 'No Snapshot taken',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 540, y: 310 },
      });
    }

    if (isOcc) {
      layoutNodes.push({
        id: 'client_b',
        type: 'client',
        data: {
          label: 'Client Node B (Concurrent)',
          subLabel: 'Version Read: v3',
          color: '#38bdf8',
          isInteractive: true,
        },
        position: { x: 40, y: 300 },
      });
    }

    // Connect edges
    const layoutEdges = [
      {
        id: 'e-client-engine',
        source: 'client',
        target: 'sourcing_engine',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-engine-store',
        source: 'sourcing_engine',
        target: 'event_store_db',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },
    ];

    if (showSnapshot) {
      layoutEdges.push({
        id: 'e-engine-snapshot',
        source: 'sourcing_engine',
        target: 'snapshot_db',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      });
    }

    if (isOcc) {
      layoutEdges.push({
        id: 'e-client-b-engine',
        source: 'client_b',
        target: 'sourcing_engine',
        type: 'packetEdge',
        style: { stroke: '#38bdf8' },
        data: { color: '#38bdf8', packets: [] },
      });
    }

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, eventLog, snapshot, activeBalance, reconstitutionStep, setNodes, setEdges]);

  // Handle addition of events (Append-only)
  const handleAppendEvent = (type, payloadVal) => {
    if (isRunning) return;
    setIsRunning(true);

    const nextId = 101 + eventLog.length;
    const nextVer = eventLog.length + 1;
    const newEvent = { id: nextId, type, payload: payloadVal, version: nextVer };

    addLog(`[Client] Submitting action request: "${type}" to Sourcing Engine.`, 'write');
    updateNodeData('client', { subLabel: 'Sending...' });

    // Client -> Engine
    pushPacket(
      'e-client-engine',
      '#22d3ee',
      false,
      () => {
        addLog(
          `[Sourcing Engine] Processing request. Appending immutable event ID #${nextId} to journal stream.`,
          'replicate'
        );
        updateNodeData('sourcing_engine', { subLabel: `Processing event #${nextId}...` });

        // Engine -> Event Store DB
        pushPacket(
          'e-engine-store',
          '#6366f1',
          false,
          () => {
            setEventLog((prev) => [...prev, newEvent]);
            addLog(
              `[Event Journal] Appended event "${type}" (Version: ${nextVer}) safely to append-only stream.`,
              'success'
            );

            // Instantly recalculate balance to reflect in UI
            let delta = 0;
            if (type === 'MoneyDeposited') delta = payloadVal.amount;
            if (type === 'MoneyWithdrawn') delta = -payloadVal.amount;
            setActiveBalance((prev) => prev + delta);

            pushPacket('e-engine-store', '#6366f1', true, () => {
              updateNodeData('sourcing_engine', { subLabel: 'Appended event' });

              pushPacket(
                'e-client-engine',
                '#22d3ee',
                true,
                () => {
                  addLog(
                    `✅ Action completed. Balance updated in-memory via immediate stream tailing.`,
                    'success'
                  );
                  setIsRunning(false);
                  updateNodeData('sourcing_engine', { subLabel: 'Ready to accept events' });
                },
                '201 Appended'
              );
            });
          },
          `APPEND: ${type}`
        );
      },
      `POST /${type}`
    );
  };

  // Reconstitute State (Replay Log with or without Snapshot optimization)
  const handleReconstituteState = () => {
    if (isRunning) return;
    setIsRunning(true);
    setReconstitutionStep('Querying snapshot...');
    addLog(`[Sourcing Engine] Initiating state reconstitution for account stream.`, 'system');

    // 1. Fetch Snapshot first (if exists)
    pushPacket('e-engine-snapshot', '#eab308', false, () => {
      let initialVal = 0;
      let startEventId = 101;

      if (snapshot) {
        initialVal = snapshot.balance;
        startEventId = snapshot.lastEventId + 1;
        setReconstitutingVal(initialVal);
        addLog(
          `[Snapshot Store] Found checkpoint snapshot at Event #${snapshot.lastEventId}. Restored base balance immediately to $${initialVal}!`,
          'success'
        );
        updateNodeData('sourcing_engine', { subLabel: `Base State: $${initialVal}` });
      } else {
        addLog(
          `[Snapshot Store] No snapshot found. Must reconstitute from absolute scratch ($0).`,
          'replicate'
        );
      }

      // Return Snapshot to engine
      pushPacket('e-engine-snapshot', '#eab308', true, () => {
        setReconstitutionStep('Fetching events...');
        addLog(
          `[Sourcing Engine] Requesting remaining events in stream starting from ID #${startEventId}.`,
          'system'
        );

        // 2. Fetch remainder events from Event DB
        pushPacket(
          'e-engine-store',
          '#6366f1',
          false,
          () => {
            const eventsToReplay = eventLog.filter((evt) => evt.id >= startEventId);
            addLog(
              `[Event Journal] Returned ${eventsToReplay.length} events to replay: [${eventsToReplay.map((e) => '#' + e.id).join(', ')}]`,
              'replicate'
            );

            pushPacket(
              'e-engine-store',
              '#6366f1',
              true,
              () => {
                setReconstitutionStep('Replaying log...');

                // Replay events one-by-one sequentially
                let i = 0;
                let currentAccumulated = initialVal;

                const processNextEvent = () => {
                  if (i >= eventsToReplay.length) {
                    // Done replaying!
                    addLog(
                      `🎉 Reconstitution complete! Rebuilt state balance successfully to $${currentAccumulated} via ${eventsToReplay.length} journal replays.`,
                      'success'
                    );
                    setActiveBalance(currentAccumulated);
                    setReconstitutionStep(null);
                    setIsRunning(false);
                    return;
                  }

                  const currEvent = eventsToReplay[i];
                  let delta = 0;
                  if (currEvent.type === 'AccountOpened') delta = currEvent.payload.deposit;
                  if (currEvent.type === 'MoneyDeposited') delta = currEvent.payload.amount;
                  if (currEvent.type === 'MoneyWithdrawn') delta = -currEvent.payload.amount;

                  currentAccumulated += delta;
                  setReconstitutingVal(currentAccumulated);
                  addLog(
                    `[Replay Engine] Applied Event #${currEvent.id} ("${currEvent.type}") -> Running state balance: $${currentAccumulated}`,
                    'write'
                  );

                  i++;
                  setTimeout(processNextEvent, 600); // 600ms delays to visually track reconstitutions!
                };

                processNextEvent();
              },
              `STREAM_REPLY`
            );
          },
          `QUERY: >= #${startEventId}`
        );
      });
    });
  };

  // Create Checkpoint Snapshot (Saves current state into snapshot DB)
  const handleTakeSnapshot = () => {
    if (isRunning) return;
    setIsRunning(true);

    const latestEventId = eventLog[eventLog.length - 1].id;
    const checkpointData = { balance: activeBalance, lastEventId: latestEventId };

    addLog(
      `[Sourcing Engine] Creating state checkpoint snapshot at event #${latestEventId} ($${activeBalance}).`,
      'write'
    );

    pushPacket(
      'e-engine-snapshot',
      '#eab308',
      false,
      () => {
        setSnapshot(checkpointData);
        addLog(
          `[Snapshot Store] Saved serialized snapshot checkpoint: { balance: ${activeBalance}, lastEventId: ${latestEventId} }.`,
          'success'
        );

        pushPacket('e-engine-snapshot', '#eab308', true, () => {
          setIsRunning(false);
          addLog(
            `✅ Snapshot created. Future reconstitutions will bypass events <= #${latestEventId}.`,
            'success'
          );
        });
      },
      `SAVE: Event #${latestEventId}`
    );
  };

  // Simulate Optimistic Concurrency Control (OCC) conflict
  const handleSimulateOCC = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(
      `[OCC Simulation] Client A and Client B concurrently fetched stream v3 (current balance: $120).`,
      'system'
    );
    addLog(`[Client A] Sending "DEPOSIT $50" expecting version 3.`, 'write');

    // Client A sends request
    pushPacket(
      'e-client-engine',
      '#22d3ee',
      false,
      () => {
        addLog(
          `[Sourcing Engine] Received Client A write request. DB version is 3. Commit authorized!`,
          'success'
        );

        const newEventA = { id: 104, type: 'MoneyDeposited', payload: { amount: 50 }, version: 4 };
        setEventLog((prev) => [...prev, newEventA]);
        setActiveBalance(170);
        addLog(
          `[Event Journal] Appended event #104. Database stream version is now 4 (balance: $170).`,
          'success'
        );

        pushPacket('e-client-engine', '#22d3ee', true, () => {
          addLog(`✅ Client A successfully committed transaction.`, 'success');

          // Now, Client B sends concurrent write (still expecting version 3)
          addLog(`[Client B] Sending concurrent "WITHDRAW $30" expecting version 3...`, 'write');
          updateNodeData('client_b', { subLabel: 'Sending concurrent write...' });

          pushPacket(
            'e-client-b-engine',
            '#38bdf8',
            false,
            () => {
              addLog(
                `[Sourcing Engine] ERROR: Client B transaction rejected! Stream has advanced to version 4. Client version (version 3) is stale.`,
                'error'
              );
              updateNodeData('sourcing_engine', { subLabel: 'OCC Version Conflict! ❌' });

              // Return concurrent error packet (red)
              pushPacket(
                'e-client-b-engine',
                '#f43f5e',
                true,
                () => {
                  addLog(
                    `❌ [Client B Error] OptimisticConcurrencyException thrown! Retrying transaction with updated version...`,
                    'error'
                  );
                  updateNodeData('client_b', { subLabel: 'Conflict (OCC)! Retrying...' });
                  updateNodeData('sourcing_engine', { subLabel: 'Ready to accept events' });
                  setIsRunning(false);
                },
                '409 CONFLICT',
                0.025
              );
            },
            'WITHDRAW (exp v3)'
          );
        });
      },
      'DEPOSIT (exp v3)'
    );
  };

  // Error simulation for editing log
  const handleTriggerImmutabilityError = () => {
    addLog(
      "❌ [USER ERROR] SQL command: 'DELETE FROM account_journal WHERE id=102' blocked!",
      'error'
    );
    addLog(
      '🛡️ [Immutability Guard] Event Store rejection: Append-Only policy violation. You cannot edit or delete event journals!',
      'error'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setEventLog([
      { id: 101, type: 'AccountOpened', payload: { deposit: 100 }, version: 1 },
      { id: 102, type: 'MoneyDeposited', payload: { amount: 50 }, version: 2 },
      { id: 103, type: 'MoneyWithdrawn', payload: { amount: 30 }, version: 3 },
    ]);
    setSnapshot(null);
    setActiveBalance(120);
    setReconstitutingVal(0);
    setReconstitutionStep(null);
    setIsRunning(false);
    addLog('Ledger reset to initial 3 event sequence (v3).', 'system');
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

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-pink-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            Event Sourcing Engine Stats
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-pink-500 rounded-full inline-block" />
            <span className="text-slate-300">Immutable Journal Stream (v{eventLog.length})</span>
          </div>
          {scenario === 'RECONSTITUTION' && (
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
              <span className="text-yellow-400 font-bold">
                Snapshot Cache: {snapshot ? 'Active' : 'Empty'}
              </span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <span className="text-[var(--sb-accent-ink)] font-bold">
              Calculated Balance: ${activeBalance}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Database className="text-[var(--sb-accent-ink)]" size={24} /> Event Sourcing
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: APPEND-ONLY STATE RECONSTITUTION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard databases store only the <em>latest current state</em> of a row, losing crucial
          history. <strong>Event Sourcing</strong> turns this on its head by storing state as a
          sequence of immutable, append-only <strong>Domain Events</strong>. The system state is
          calculated on-demand by fetching and replaying these events from scratch.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Sourcing Concept
            </h4>
            <ClientTabs
              tabs={[
                { id: 'APPEND_LOG', label: 'Append-Only Log' },
                { id: 'RECONSTITUTION', label: 'Reconstitution & Snap' },
                { id: 'CONCURRENCY_OCC', label: 'Concurrency (OCC)' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'APPEND_LOG' ? 'Append-Only Event Store' : tab === 'RECONSTITUTION' ? 'State Reconstitution and Snapshot Optimization' : 'Optimistic Concurrency Control (OCC)'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'APPEND_LOG' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Append New Events
              </h4>
              <p className="text-[11px] text-slate-400">
                Trigger append operations to write a new event schema packet onto the end of the
                immutable ledger log.
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => handleAppendEvent('MoneyDeposited', { amount: 50 })}
                  disabled={isRunning}
                  className="flex-1 sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Plus size={12} /> Deposit $50
                </button>
                <button
                  onClick={() => handleAppendEvent('MoneyWithdrawn', { amount: 20 })}
                  disabled={isRunning}
                  className="flex-1 sb-btn-secondary font-bold py-2 rounded text-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  Withdraw $20
                </button>
              </div>

              <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                <span className="text-[10px] text-slate-500 font-mono">SQL Mutability Check:</span>
                <button
                  onClick={handleTriggerImmutabilityError}
                  className="bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-mono text-[10px] px-2.5 py-1 rounded cursor-pointer flex items-center gap-1"
                >
                  <Trash size={10} /> Test Delete Log
                </button>
              </div>
            </div>
          )}

          {scenario === 'RECONSTITUTION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Reconstitution Controls
              </h4>
              <p className="text-[11px] text-slate-400">
                Wipe the memory and rebuild the balance of $0 by fetching and replaying all logs
                sequentially. Take a checkpoint snapshot to see the performance improvement.
              </p>

              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono bg-slate-950 p-2.5 rounded border border-slate-800">
                <div>
                  <span className="text-slate-500 block uppercase">Snapshot State</span>
                  <span className={snapshot ? 'text-yellow-400 font-bold' : 'text-slate-500'}>
                    {snapshot ? `$${snapshot.balance} (#${snapshot.lastEventId})` : 'Empty'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase">Replaying Balance</span>
                  <span className="text-[var(--sb-accent-ink)] font-bold">
                    ${reconstitutingVal}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleReconstituteState}
                  disabled={isRunning}
                  className="flex-1 sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={12} className={reconstitutionStep ? 'animate-spin' : ''} />{' '}
                  Replay Logs
                </button>
                <button
                  onClick={handleTakeSnapshot}
                  disabled={isRunning}
                  className="flex-1 border border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10 font-bold py-2 rounded text-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  Save Snapshot
                </button>
              </div>
            </div>
          )}

          {scenario === 'CONCURRENCY_OCC' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Optimistic Concurrency Control
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                When two clients try to append events at the same stream version, the transaction
                log rejects the second write if its expected stream version has been bumped.
              </p>
              <button
                onClick={handleSimulateOCC}
                disabled={isRunning}
                className="w-full sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 mt-1"
              >
                Simulate Concurrent Write Conflict
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              Current Immutable Event Stream
            </h4>
            <div className="overflow-y-auto max-h-[120px] divide-y divide-slate-900/80 font-mono text-[10px] border border-slate-800/60 rounded">
              {eventLog.map((evt, idx) => (
                <div
                  key={evt.id}
                  className="p-1.5 flex justify-between items-center hover:bg-slate-950/40"
                >
                  <span className="text-slate-500">#{evt.id}</span>
                  <span className="text-pink-400 font-bold">{evt.type}</span>
                  <span className="text-slate-400 font-light text-[9px]">
                    {evt.type === 'AccountOpened'
                      ? `deposit: $${evt.payload.deposit}`
                      : `amount: $${evt.payload.amount}`}
                  </span>
                  <span className="bg-slate-800 px-1 py-0.5 rounded text-[8px] text-slate-500">
                    v{evt.version}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              disabled={isRunning}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Event Log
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
