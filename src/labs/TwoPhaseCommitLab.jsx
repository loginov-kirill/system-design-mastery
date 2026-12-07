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
  ShieldAlert,
} from 'lucide-react';

export default function TwoPhaseCommitLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'TWO_PC_SUCCESS' | 'TWO_PC_ABORT' | 'TWO_PC_BLOCKING'
  const [scenario, setScenario] = useState('TWO_PC_SUCCESS');
  const [isRunning, setIsRunning] = useState(false);

  // System States
  const [coordinatorState, setCoordinatorState] = useState('INIT'); // 'INIT' | 'PREPARING' | 'DECIDING' | 'COMMITTED' | 'ABORTED' | 'CRASHED'
  const [cohortAState, setCohortAState] = useState('INIT'); // 'INIT' | 'READY' | 'COMMITTED' | 'ABORTED'
  const [cohortBState, setCohortBState] = useState('INIT'); // 'INIT' | 'READY' | 'COMMITTED' | 'ABORTED'

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Two-Phase Commit (2PC) protocol initialized. Coordinator waiting for distributed commits.',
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
          label: '2PC Coordinator',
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
          subLabel: `State: [${cohortAState}] ${cohortAState === 'READY' ? '🔒 LOCKED' : ''}`,
          color:
            cohortAState === 'COMMITTED'
              ? '#10b981'
              : cohortAState === 'ABORTED'
                ? '#f43f5e'
                : cohortAState === 'READY'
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
          subLabel: `State: [${cohortBState}] ${cohortBState === 'READY' ? '🔒 LOCKED' : ''}`,
          color:
            cohortBState === 'COMMITTED'
              ? '#10b981'
              : cohortBState === 'ABORTED'
                ? '#f43f5e'
                : cohortBState === 'READY'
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

  // Execute Two-Phase Commit transaction flow
  const handleExecute2PC = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(
      '[2PC Engine] Phase 1 initiated: Coordinator broadcasting PREPARE to Cohorts.',
      'system'
    );
    setCoordinatorState('PREPARING');

    // Phase 1 Prepare: Coordinator -> Cohort A & B
    pushPacket(
      'e-coord-cohorta',
      '#10b981',
      false,
      () => {
        setCohortAState('READY');
        addLog(
          '[Cohort A] Prepared: Locked ticket rows, saved transaction changes inside WAL on disk.',
          'success'
        );
      },
      'PREPARE'
    );

    pushPacket(
      'e-coord-cohortb',
      '#10b981',
      false,
      () => {
        if (scenario === 'TWO_PC_ABORT') {
          setCohortBState('ABORTED');
          addLog(
            '❌ [Cohort B] Abort: Unique index constraint violation. Cannot commit transaction.',
            'error'
          );
        } else {
          setCohortBState('READY');
          addLog('[Cohort B] Prepared: Locked ticket rows, saved changes inside WAL.', 'success');
        }
      },
      'PREPARE'
    );

    // Await Cohorts voting responses back to coordinator
    setTimeout(() => {
      // Cohort A replies VOTE_COMMIT
      pushPacket(
        'e-coord-cohorta',
        '#10b981',
        true,
        () => {
          addLog('[Coordinator] Received VOTE_COMMIT from Cohort A.', 'system');
        },
        'VOTE_COMMIT'
      );

      // Cohort B replies VOTE_COMMIT / VOTE_ABORT
      const bColor = scenario === 'TWO_PC_ABORT' ? '#f43f5e' : '#10b981';
      const bVote = scenario === 'TWO_PC_ABORT' ? 'VOTE_ABORT' : 'VOTE_COMMIT';

      pushPacket(
        'e-coord-cohortb',
        bColor,
        true,
        () => {
          addLog(`[Coordinator] Received ${bVote} from Cohort B. All votes collected.`, 'system');

          if (scenario === 'TWO_PC_BLOCKING') {
            // Coordinator Crash Blocking Scenario
            setCoordinatorState('CRASHED');
            addLog(
              '💥 [2PC Engine] CRITICAL FAULT: Coordinator crashed immediately after collecting prepared votes, before broadcasting decision!',
              'error'
            );
            addLog(
              '🔒 [Blocking Alert] Both Cohorts are left frozen in the READY state, holding database row locks indefinite because the coordinator is offline!',
              'error'
            );
            setIsRunning(false);
            return;
          }

          // Phase 2: Final decision
          if (scenario === 'TWO_PC_ABORT') {
            addLog(
              '[Coordinator] Phase 2 initiated: Consensus is ABORT. Broadcasting GLOBAL_ABORT.',
              'error'
            );
            setCoordinatorState('ABORTED');

            pushPacket(
              'e-coord-cohorta',
              '#f43f5e',
              false,
              () => {
                setCohortAState('ABORTED');
                addLog(
                  '[Cohort A] Global Abort processed: Rolled back transaction modifications, released locked rows.',
                  'success'
                );
              },
              'GLOBAL_ABORT'
            );

            pushPacket(
              'e-coord-cohortb',
              '#f43f5e',
              false,
              () => {
                setCohortBState('ABORTED');
                addLog(
                  '[Cohort B] Local transaction aborted, cleaned transaction records.',
                  'success'
                );

                finish2PCCycle(false);
              },
              'GLOBAL_ABORT'
            );
          } else {
            // Success Happy path
            addLog(
              '[Coordinator] Phase 2 initiated: All cohorts prepared. Broadcasting GLOBAL_COMMIT.',
              'system'
            );
            setCoordinatorState('COMMITTED');

            pushPacket(
              'e-coord-cohorta',
              '#10b981',
              false,
              () => {
                setCohortAState('COMMITTED');
                addLog(
                  '[Cohort A] Global Commit processed: Written commit tag to disk, released locks.',
                  'success'
                );
              },
              'GLOBAL_COMMIT'
            );

            pushPacket(
              'e-coord-cohortb',
              '#10b981',
              false,
              () => {
                setCohortBState('COMMITTED');
                addLog(
                  '[Cohort B] Global Commit processed: Written commit tag, released locks.',
                  'success'
                );

                finish2PCCycle(true);
              },
              'GLOBAL_COMMIT'
            );
          }
        },
        bVote
      );
    }, 1800);

    const finish2PCCycle = (isSuccess) => {
      setTimeout(() => {
        // Return ACKs
        pushPacket('e-coord-cohorta', '#10b981', true);
        pushPacket(
          'e-coord-cohortb',
          '#10b981',
          true,
          () => {
            addLog(
              `🎉 Two-Phase Commit transaction finished: ${isSuccess ? 'GLOBAL_COMMIT finalized' : 'GLOBAL_ABORT rolled back'} cleanly.`,
              'success'
            );
            setIsRunning(false);
          },
          'ACK'
        );
      }, 800);
    };
  };

  const handleReset = () => {
    packetsRef.current = [];
    setCoordinatorState('INIT');
    setCohortAState('INIT');
    setCohortBState('INIT');
    setIsRunning(false);
    addLog('Two-Phase Commit simulation state reset.', 'system');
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
            2PC Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block" />
            <span className="text-slate-300">Cohort committed successfully</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block animate-pulse" />
            <span className="text-yellow-400 font-bold">READY state: Locks held in DB!</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block" />
            <span className="text-rose-400 font-bold">Consensus abort / Blocked</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Two-Phase Commit
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: ATOMIC DISTRIBUTED COMMIT PROTOCOL
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Sagas are eventually consistent, but some transactions require strict, immediate ACID
          consistency across multiple databases. The{' '}
          <strong>Two-Phase Commit (2PC) Protocol</strong> guarantees this. It operates in two
          phases: the <strong>Prepare Phase</strong> (cohorts vote and secure locks) and the{' '}
          <strong>Commit Phase</strong> (coordinator enforces global commit or rollback).
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select 2PC Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'TWO_PC_SUCCESS', label: 'Commit Success' },
                { id: 'TWO_PC_ABORT', label: 'One Node Aborts' },
                { id: 'TWO_PC_BLOCKING', label: 'Blocking Fail' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched 2PC scenario to: ${tab === 'TWO_PC_SUCCESS' ? 'Atomic Success' : tab === 'TWO_PC_ABORT' ? 'One Node Aborted rollback' : 'Coordinator Crash Blocking vulnerability'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'TWO_PC_BLOCKING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-1">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1.5">
                <ShieldAlert size={14} /> The Blocking Vulnerability
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                If the Coordinator crashes during the commit phase, cohorts cannot resolve the state
                autonomously because they lack information. They are stuck <strong>blocking</strong>
                , holding lock resources indefinitely!
              </p>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Commit Protocol Controls
            </h4>
            <button
              onClick={handleExecute2PC}
              disabled={isRunning || coordinatorState === 'CRASHED'}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Run 2PC Protocol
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
