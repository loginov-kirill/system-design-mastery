import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Send,
  Play,
  RefreshCw,
  Layers,
  Database,
  Server,
  HelpCircle,
  Activity,
} from 'lucide-react';

export default function ThreePhaseCommitLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'THREE_PC_SUCCESS' | 'THREE_PC_NON_BLOCKING' | 'THREE_PC_EARLY_ABORT'
  const [scenario, setScenario] = useState('THREE_PC_SUCCESS');
  const [isRunning, setIsRunning] = useState(false);

  // System States
  const [coordinatorState, setCoordinatorState] = useState('INIT'); // 'INIT' | 'CAN_COMMIT' | 'PRE_COMMIT' | 'DO_COMMIT' | 'CRASHED'
  const [cohortAState, setCohortAState] = useState('INIT'); // 'INIT' | 'CAN_COMMIT_YES' | 'PRE_COMMIT_ACK' | 'COMMITTED' | 'ABORTED'
  const [cohortBState, setCohortBState] = useState('INIT'); // 'INIT' | 'CAN_COMMIT_YES' | 'PRE_COMMIT_ACK' | 'COMMITTED' | 'ABORTED'

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Three-Phase Commit (3PC) protocol engine ready. Non-blocking timeouts activated.',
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
    const isCrashed = coordinatorState === 'CRASHED';

    const layoutNodes = [
      // Coordinator Server
      {
        id: 'coordinator',
        type: 'proxy',
        data: {
          label: '3PC Coordinator',
          subLabel: isCrashed ? 'CRASHED (Offline) ❌' : `State: [${coordinatorState}]`,
          color: isCrashed ? '#f43f5e' : '#10b981',
          size: 100,
          isCrashed: isCrashed,
          isInteractive: true,
        },
        position: { x: 120, y: 190 },
      },
      // Database Cohort Node A
      {
        id: 'cohort_a',
        type: 'db',
        data: {
          label: 'Cohort DB Node A',
          subLabel: `State: [${cohortAState}] ${cohortAState === 'PRE_COMMIT_ACK' ? '🔒 LOCKED' : ''}`,
          color:
            cohortAState === 'COMMITTED'
              ? '#10b981'
              : cohortAState === 'ABORTED'
                ? '#f43f5e'
                : cohortAState === 'PRE_COMMIT_ACK'
                  ? '#eab308'
                  : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 420, y: 80 },
      },
      // Database Cohort Node B
      {
        id: 'cohort_b',
        type: 'db',
        data: {
          label: 'Cohort DB Node B',
          subLabel: `State: [${cohortBState}] ${cohortBState === 'PRE_COMMIT_ACK' ? '🔒 LOCKED' : ''}`,
          color:
            cohortBState === 'COMMITTED'
              ? '#10b981'
              : cohortBState === 'ABORTED'
                ? '#f43f5e'
                : cohortBState === 'PRE_COMMIT_ACK'
                  ? '#eab308'
                  : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 420, y: 300 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-coord-cohorta',
        source: 'coordinator',
        target: 'cohort_a',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },
      {
        id: 'e-coord-cohortb',
        source: 'coordinator',
        target: 'cohort_b',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [coordinatorState, cohortAState, cohortBState, setNodes, setEdges]);

  // Execute Three-Phase Commit distributed flow
  const handleExecute3PC = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog('[3PC Engine] Phase 1: Broadcasting CAN_COMMIT query to Cohorts.', 'system');
    setCoordinatorState('CAN_COMMIT');

    // Phase 1 Can-Commit: Coordinator -> Cohort A & B
    pushPacket(
      'e-coord-cohorta',
      '#3b82f6',
      false,
      () => {
        setCohortAState('CAN_COMMIT_YES');
        addLog('[Cohort A] Can-Commit query checked. Resources available. Voting YES.', 'success');
      },
      'CAN_COMMIT'
    );

    pushPacket(
      'e-coord-cohortb',
      '#3b82f6',
      false,
      () => {
        setCohortBState('CAN_COMMIT_YES');
        addLog('[Cohort B] Can-Commit query checked. Resources available. Voting YES.', 'success');
      },
      'CAN_COMMIT'
    );

    // Phase 1 response collection
    setTimeout(() => {
      pushPacket(
        'e-coord-cohorta',
        '#3b82f6',
        true,
        () => {
          addLog('[Coordinator] Received YES from Cohort A.', 'system');
        },
        'VOTE_YES'
      );

      pushPacket(
        'e-coord-cohortb',
        '#3b82f6',
        true,
        () => {
          addLog(
            '[Coordinator] Received YES from Cohort B. Consensus reached: All voted YES.',
            'system'
          );

          if (scenario === 'THREE_PC_EARLY_ABORT') {
            // Early Crash Scenario before pre-commit
            setCoordinatorState('CRASHED');
            addLog(
              '💥 [3PC Engine] FAULT: Coordinator crashed immediately after Phase 1 YES votes!',
              'error'
            );
            addLog(
              '[Non-Blocking] Cohorts waiting in CAN_COMMIT phase notice coordinator timeout. Since no locks are held, they autonomously abort safely.',
              'system'
            );

            setTimeout(() => {
              setCohortAState('ABORTED');
              setCohortBState('ABORTED');
              addLog(
                '[Cohorts A & B] Timeout reached in CAN_COMMIT phase. Transactions aborted autonomously. No blocking occurred!',
                'success'
              );
              setIsRunning(false);
            }, 1500);
            return;
          }

          // Phase 2: Pre-Commit Phase
          addLog('[Coordinator] Phase 2: Broadcasting PRE_COMMIT message to Cohorts.', 'system');
          setCoordinatorState('PRE_COMMIT');

          pushPacket(
            'e-coord-cohorta',
            '#eab308',
            false,
            () => {
              setCohortAState('PRE_COMMIT_ACK');
              addLog(
                '[Cohort A] Pre-Commit entered: Secured database locks, written undo/redo log to WAL on disk.',
                'success'
              );
            },
            'PRE_COMMIT'
          );

          pushPacket(
            'e-coord-cohortb',
            '#eab308',
            false,
            () => {
              setCohortBState('PRE_COMMIT_ACK');
              addLog(
                '[Cohort B] Pre-Commit entered: Secured database locks, written undo/redo log.',
                'success'
              );
            },
            'PRE_COMMIT'
          );

          // Phase 2 Response collection
          setTimeout(() => {
            pushPacket(
              'e-coord-cohorta',
              '#eab308',
              true,
              () => {
                addLog('[Coordinator] Received ACK from Cohort A.', 'system');
              },
              'ACK'
            );

            pushPacket(
              'e-coord-cohortb',
              '#eab308',
              true,
              () => {
                addLog(
                  '[Coordinator] Received ACK from Cohort B. Preparing final Phase 3 commit.',
                  'system'
                );

                if (scenario === 'THREE_PC_NON_BLOCKING') {
                  // Coordinator Crash Blocking Scenario (Non-Blocking Recovery!)
                  setCoordinatorState('CRASHED');
                  addLog(
                    '💥 [3PC Engine] FAULT: Coordinator crashed immediately after collecting Phase 2 ACKs, before broadcasting DO_COMMIT!',
                    'error'
                  );
                  addLog(
                    '[Non-Blocking] Cohorts notice coordinator timeout. Since both are in PRE_COMMIT state, they execute Cooperative Commit!',
                    'success'
                  );

                  // Replay cooperative commit packets between Node A and B
                  setTimeout(() => {
                    setCohortAState('COMMITTED');
                    setCohortBState('COMMITTED');
                    addLog(
                      '[Cohorts A & B] Cooperative Commit consensus: Both nodes reached PRE_COMMIT, meaning all voted YES in Phase 1. Transactions successfully finalized autonomously!',
                      'success'
                    );
                    setIsRunning(false);
                  }, 2000);
                  return;
                }

                // Phase 3: Do-Commit Phase
                addLog(
                  '[Coordinator] Phase 3: Broadcasting DO_COMMIT to final commit transaction.',
                  'system'
                );
                setCoordinatorState('DO_COMMIT');

                pushPacket(
                  'e-coord-cohorta',
                  '#10b981',
                  false,
                  () => {
                    setCohortAState('COMMITTED');
                    addLog(
                      '[Cohort A] Committed transaction permanently, released locks.',
                      'success'
                    );
                  },
                  'DO_COMMIT'
                );

                pushPacket(
                  'e-coord-cohortb',
                  '#10b981',
                  false,
                  () => {
                    setCohortBState('COMMITTED');
                    addLog(
                      '[Cohort B] Committed transaction permanently, released locks.',
                      'success'
                    );

                    // ACKs back
                    setTimeout(() => {
                      pushPacket('e-coord-cohorta', '#10b981', true);
                      pushPacket(
                        'e-coord-cohortb',
                        '#10b981',
                        true,
                        () => {
                          addLog(
                            '🎉 Three-Phase Commit (3PC) global transaction committed successfully across all databases!',
                            'success'
                          );
                          setIsRunning(false);
                        },
                        'ACK_COMMIT'
                      );
                    }, 800);
                  },
                  'DO_COMMIT'
                );
              },
              'ACK'
            );
          }, 1800);
        },
        'VOTE_YES'
      );
    }, 1800);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setCoordinatorState('INIT');
    setCohortAState('INIT');
    setCohortBState('INIT');
    setIsRunning(false);
    addLog('Three-Phase Commit simulation state reset.', 'system');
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
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            3PC Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full inline-block" />
            <span className="text-slate-300">CAN_COMMIT Phase (Safe check)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block animate-pulse" />
            <span className="text-yellow-400 font-bold">PRE_COMMIT Phase (Locks Secured)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block" />
            <span className="text-emerald-400 font-bold">COMMITTED Phase (Locks Released)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Three-Phase Commit
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: NON-BLOCKING DISTRIBUTED ATOMIC COMMIT
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          The Two-Phase Commit protocol is blocking, locking database rows indefinitely if the
          coordinator crashes. The <strong>Three-Phase Commit (3PC) Protocol</strong> solves this.
          It adds an intermediate <strong>Pre-Commit Phase</strong> and utilizes{' '}
          <strong>timeout-based transitions</strong>, enabling cohorts to execute cooperative
          commits or safe aborts autonomously if the coordinator goes offline.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select 3PC Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'THREE_PC_SUCCESS', label: 'Commit Success' },
                { id: 'THREE_PC_NON_BLOCKING', label: 'Non-Blocking' },
                { id: 'THREE_PC_EARLY_ABORT', label: 'Early Abort' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched 3PC scenario to: ${tab === 'THREE_PC_SUCCESS' ? 'Success (3-Phases)' : tab === 'THREE_PC_NON_BLOCKING' ? 'Coordinator crash (Non-blocking Cooperative Commit)' : 'Early coordinator crash (Safe autonomous Abort)'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Commit Protocol Controls
            </h4>
            <button
              onClick={handleExecute3PC}
              disabled={isRunning || coordinatorState === 'CRASHED'}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Run 3PC Protocol
            </button>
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
