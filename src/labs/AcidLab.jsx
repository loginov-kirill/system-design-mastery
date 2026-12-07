import React, { useState, useEffect } from 'react';
import ReactFlow, { Background, Controls } from 'reactflow';
import 'reactflow/dist/style.css';
import { useSimulationSteps } from '../hooks/useSimulationSteps';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import {
  Database,
  Lock,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  BarChart3,
  Compass,
  Layers,
} from 'lucide-react';

const acidQueries = {
  DIRTY_READ: {
    title: 'Read Uncommitted (Dirty Read)',
    desc: 'Demonstrates a Dirty Read, where Transaction 2 reads modified data from Transaction 1 before Transaction 1 commits. If Transaction 1 aborts/rollbacks, the data Transaction 2 read is completely invalid.',
    steps: [
      {
        desc: 'Initial State: Both Transactions Idle',
        t1: 'Idle',
        t2: 'Idle',
        dbValue: 'bal: 100',
        dbColor: '#eab308',
        lock: false,
        edge1Active: false,
        edge2Active: false,
        log: 'System online. Click Next to begin Transaction 1.',
        metrics: { dirtyReads: 'No', repeatableReads: 'Yes', locking: 'None', state: 'Idle' },
      },
      {
        desc: 'Step 1: Transaction 1 Starts (BEGIN)',
        t1: 'BEGIN',
        t2: 'Idle',
        dbValue: 'bal: 100',
        dbColor: '#a855f7',
        lock: false,
        edge1Active: true,
        edge1Color: '#a855f7',
        edge2Active: false,
        log: 'Transaction 1 has issued BEGIN. Transaction session is now active.',
        metrics: {
          dirtyReads: 'No',
          repeatableReads: 'Yes',
          locking: 'None',
          state: 'Tx 1 Active',
        },
      },
      {
        desc: 'Step 2: Transaction 1 Updates Balance (Uncommitted Write)',
        t1: 'UPDATE balance = 150',
        t2: 'Idle',
        dbValue: 'bal: 150 (Uncommitted)',
        dbColor: '#6366f1',
        lock: true,
        lockType: 'exclusive',
        edge1Active: true,
        edge1Color: '#6366f1',
        edge2Active: false,
        log: 'Transaction 1 updates the row balance to 150. Under READ UNCOMMITTED, no lock blocks read queries.',
        metrics: {
          dirtyReads: 'Threat Present',
          repeatableReads: 'No',
          locking: 'No block',
          state: 'Dirty Buffer Write',
        },
      },
      {
        desc: 'Step 3: Transaction 2 Performs Dirty Read',
        t1: 'UPDATE balance = 150 (Uncommitted)',
        t2: 'SELECT balance -> 150',
        dbValue: 'bal: 150 (Uncommitted)',
        dbColor: '#6366f1',
        lock: true,
        lockType: 'exclusive',
        edge1Active: false,
        edge2Active: true,
        edge2Color: '#38bdf8',
        log: 'Transaction 2 executes a SELECT query and reads the uncommitted balance (150). This is a DIRTY READ!',
        metrics: {
          dirtyReads: 'OCCURRED ⚠️',
          repeatableReads: 'No',
          locking: 'No block',
          state: 'Dirty Read',
        },
      },
      {
        desc: 'Step 4: Transaction 1 Aborts (ROLLBACK)',
        t1: 'ROLLBACK',
        t2: 'SELECT balance -> 150',
        dbValue: 'bal: 100 (Reverted)',
        dbColor: '#ef4444',
        lock: false,
        edge1Active: true,
        edge1Color: '#ef4444',
        edge2Active: false,
        log: 'Transaction 1 crashes or issues ROLLBACK. Row state reverts to committed value 100. Transaction 2 was reading phantom data!',
        metrics: {
          dirtyReads: 'Data Invalidated ❌',
          repeatableReads: 'No',
          locking: 'None',
          state: 'Tx 1 Rollback',
        },
      },
    ],
  },
  READ_COMMITTED: {
    title: 'Read Committed (Non-Repeatable Read)',
    desc: 'Demonstrates how Read Committed prevents Dirty Reads by forcing queries to read committed snapshots, but fails to prevent Non-Repeatable Reads if data is committed mid-transaction.',
    steps: [
      {
        desc: 'Initial State: Both Transactions Idle',
        t1: 'Idle',
        t2: 'Idle',
        dbValue: 'bal: 100',
        dbColor: '#eab308',
        lock: false,
        edge1Active: false,
        edge2Active: false,
        log: 'System online. Read Committed protects against dirty reads.',
        metrics: {
          dirtyReads: 'Prevented',
          repeatableReads: 'No',
          locking: 'Write locks',
          state: 'Idle',
        },
      },
      {
        desc: 'Step 1: Transaction 1 Updates Row',
        t1: 'BEGIN & UPDATE balance = 150',
        t2: 'BEGIN',
        dbValue: 'bal: 100 (Uncommitted: 150)',
        dbColor: '#a855f7',
        lock: true,
        lockType: 'exclusive',
        edge1Active: true,
        edge1Color: '#a855f7',
        edge2Active: false,
        log: 'Tx 1 updates balance to 150, acquiring an exclusive lock. Row is locked for write changes.',
        metrics: {
          dirtyReads: 'Prevented',
          repeatableReads: 'No',
          locking: 'Write Lock Active',
          state: 'Exclusive Lock',
        },
      },
      {
        desc: 'Step 2: Transaction 2 Reads Committed MVCC Snapshot',
        t1: 'Active (Holds Write Lock)',
        t2: 'SELECT balance -> 100',
        dbValue: 'bal: 100 (Uncommitted: 150)',
        dbColor: '#a855f7',
        lock: true,
        lockType: 'exclusive',
        edge1Active: false,
        edge2Active: true,
        edge2Color: '#38bdf8',
        log: 'Tx 2 queries balance. Under Read Committed, it cannot see dirty changes, so it reads the committed snapshot (100) from undo logs. No dirty read occurs!',
        metrics: {
          dirtyReads: 'Prevented ✅',
          repeatableReads: 'Pending',
          locking: 'Write Lock Active',
          state: 'Committed Scan',
        },
      },
      {
        desc: 'Step 3: Transaction 1 Commits',
        t1: 'COMMIT',
        t2: 'Active (Holds Read Snapshot)',
        dbValue: 'bal: 150 (Committed)',
        dbColor: '#10b981',
        lock: false,
        edge1Active: true,
        edge1Color: '#10b981',
        edge2Active: false,
        log: 'Tx 1 commits successfully. Exclusive lock is released. New balance 150 is now committed.',
        metrics: {
          dirtyReads: 'Prevented',
          repeatableReads: 'Threat Present',
          locking: 'None',
          state: 'Tx 1 Committed',
        },
      },
      {
        desc: 'Step 4: Transaction 2 Suffers Non-Repeatable Read',
        t1: 'Committed',
        t2: 'SELECT balance -> 150',
        dbValue: 'bal: 150 (Committed)',
        dbColor: '#10b981',
        lock: false,
        edge1Active: false,
        edge2Active: true,
        edge2Color: '#ef4444',
        log: 'Tx 2 queries balance again inside the SAME transaction. It now sees the newly committed value of 150. Tx 2 read different values mid-transaction! (Non-Repeatable Read)',
        metrics: {
          dirtyReads: 'Prevented ✅',
          repeatableReads: 'FAILED ⚠️',
          locking: 'None',
          state: 'Non-Repeatable Read',
        },
      },
    ],
  },
  SERIALIZABLE: {
    title: 'Serializable Isolation (Two-Phase Locking)',
    desc: 'Demonstrates Serializable isolation using Two-Phase Locking (2PL). Shared read locks block exclusive write requests completely, resolving concurrency conflicts in a strict serial sequence.',
    steps: [
      {
        desc: 'Initial State: Both Transactions Idle',
        t1: 'Idle',
        t2: 'Idle',
        dbValue: 'bal: 100',
        dbColor: '#eab308',
        lock: false,
        edge1Active: false,
        edge2Active: false,
        log: 'System online. Serializable isolation guarantees absolute consistency.',
        metrics: {
          dirtyReads: 'Prevented',
          repeatableReads: 'Prevented',
          locking: '2PL Shared/Exclusive',
          state: 'Idle',
        },
      },
      {
        desc: 'Step 1: Transaction 1 Reads and Acquires Shared Lock',
        t1: 'BEGIN & SELECT balance -> 100',
        t2: 'Idle',
        dbValue: 'bal: 100',
        dbColor: '#3b82f6',
        lock: true,
        lockType: 'shared',
        edge1Active: true,
        edge1Color: '#3b82f6',
        edge2Active: false,
        log: 'Tx 1 starts and reads row. Under Serializable 2PL, a Shared Read Lock is placed. Other transactions can read, but cannot modify this row.',
        metrics: {
          dirtyReads: 'Prevented',
          repeatableReads: 'Guaranteed',
          locking: 'Shared Lock Active',
          state: 'Shared Read Lock',
        },
      },
      {
        desc: 'Step 2: Transaction 2 Attempts Update and Gets Blocked',
        t1: 'Active (Holds Shared Lock)',
        t2: 'BEGIN & UPDATE balance = 150 (BLOCKED)',
        dbValue: 'bal: 100',
        dbColor: '#3b82f6',
        lock: true,
        lockType: 'shared',
        edge1Active: false,
        edge2Active: true,
        edge2Color: '#f59e0b',
        log: 'Tx 2 begins and attempts to write/update balance to 150. Since Tx 1 holds a Shared Lock, Tx 2 is BLOCKED and put to sleep.',
        metrics: {
          dirtyReads: 'Prevented',
          repeatableReads: 'Guaranteed',
          locking: 'Write Request Blocked',
          state: 'Tx 2 Blocked',
        },
      },
      {
        desc: 'Step 3: Transaction 1 Commits and Releases Shared Lock',
        t1: 'COMMIT',
        t2: 'Active (Blocked Waiting...)',
        dbValue: 'bal: 100',
        dbColor: '#3b82f6',
        lock: false,
        edge1Active: true,
        edge1Color: '#10b981',
        edge2Active: false,
        log: 'Tx 1 commits its transaction, successfully releasing its Shared Lock. The database engine wakes up Tx 2.',
        metrics: {
          dirtyReads: 'Prevented',
          repeatableReads: 'Guaranteed',
          locking: 'Waking Up Tx 2',
          state: 'Shared Lock Released',
        },
      },
      {
        desc: 'Step 4: Transaction 2 Acquires Exclusive Lock and Updates',
        t1: 'Inactive',
        t2: 'UPDATE balance = 150 (SUCCESS)',
        dbValue: 'bal: 150 (Uncommitted)',
        dbColor: '#ef4444',
        lock: true,
        lockType: 'exclusive',
        edge1Active: false,
        edge2Active: true,
        edge2Color: '#ef4444',
        log: 'Tx 2 is unblocked, immediately acquires an Exclusive write lock on Row #1, and writes balance of 150.',
        metrics: {
          dirtyReads: 'Prevented',
          repeatableReads: 'Guaranteed',
          locking: 'Exclusive Lock Active',
          state: 'Exclusive Lock',
        },
      },
      {
        desc: 'Step 5: Transaction 2 Commits and Finishes',
        t1: 'Inactive',
        t2: 'COMMIT',
        dbValue: 'bal: 150 (Committed)',
        dbColor: '#10b981',
        lock: false,
        edge1Active: false,
        edge2Active: true,
        edge2Color: '#10b981',
        log: 'Tx 2 commits, storing the balance of 150 permanently and releasing the exclusive lock. Strict serializable sequence complete!',
        metrics: {
          dirtyReads: 'Prevented ✅',
          repeatableReads: 'Guaranteed ✅',
          locking: 'None',
          state: 'SUCCESS',
        },
      },
    ],
  },
};

export default function AcidLab() {
  const [activeScenario, setActiveScenario] = useState('READ_COMMITTED');
  const scenarioData = acidQueries[activeScenario];

  const { currentStep, stepData, isPlaying, setIsPlaying, nextStep, prevStep, reset } =
    useSimulationSteps(scenarioData.steps, 1800);

  const [logs, setLogs] = useState([]);

  const handleScenarioChange = (scenarioId) => {
    setActiveScenario(scenarioId);
    reset();
  };

  useEffect(() => {
    if (stepData) {
      const timestamp = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setLogs((prev) => [
        {
          id: `${currentStep}-${Date.now()}-${Math.random()}`,
          text: stepData.log,
          type: stepData.lock ? 'error' : stepData.isSuccess ? 'success' : 'system',
          timestamp,
        },
        ...prev,
      ]);
    }
  }, [currentStep, stepData]);

  useEffect(() => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs([
      {
        id: 'init',
        text: `ACID Lab loaded. Scenario initialized: ${scenarioData.title}`,
        type: 'write',
        timestamp,
      },
    ]);
  }, [activeScenario, scenarioData.title]);

  const currentStepData = scenarioData.steps[currentStep];

  // Map the live database and transaction clients into flow node nodes
  const nodes = [
    {
      id: 'client1',
      type: 'client',
      position: { x: 40, y: 150 },
      data: {
        label: 'Transaction 1',
        status: currentStepData.t1,
        color: '#a855f7',
        isInteractive: false,
      },
    },
    {
      id: 'database',
      type: 'db',
      position: { x: 300, y: 150 },
      data: {
        label: 'Database Row #1',
        subLabel: currentStepData.dbValue,
        color: currentStepData.dbColor,
        isInteractive: false,
        icon: currentStepData.lock ? (
          <Lock
            size={18}
            className={
              currentStepData.lockType === 'shared'
                ? 'text-blue-400'
                : 'text-rose-500 animate-pulse'
            }
          />
        ) : undefined,
      },
    },
    {
      id: 'client2',
      type: 'client',
      position: { x: 560, y: 150 },
      data: {
        label: 'Transaction 2',
        status: currentStepData.t2,
        color: '#38bdf8',
        isInteractive: false,
      },
    },
  ];

  // Map animated connection packets
  const edges = [
    {
      id: 'e-client1-db',
      source: 'client1',
      target: 'database',
      animated: currentStepData.edge1Active,
      style: {
        stroke: currentStepData.edge1Active
          ? currentStepData.edge1Color || '#a855f7'
          : 'var(--sb-edge-idle)',
        strokeWidth: currentStepData.edge1Active ? 3 : 2,
        transition: 'all 0.3s ease',
      },
    },
    {
      id: 'e-client2-db',
      source: 'client2',
      target: 'database',
      animated: currentStepData.edge2Active,
      style: {
        stroke: currentStepData.edge2Active
          ? currentStepData.edge2Color || '#38bdf8'
          : 'var(--sb-edge-idle)',
        strokeWidth: currentStepData.edge2Active ? 3 : 2,
        transition: 'all 0.3s ease',
      },
    },
  ];

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      {/* 1. Transaction Flow Visualizer Canvas */}
      <div className="relative order-2 md:order-1 h-[40vh] shrink-0 md:flex-1 md:h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={SharedNodeTypes}
          edgeTypes={SharedEdgeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          className="sb-canvas"
          nodesDraggable={true}
          zoomOnScroll={true}
          panOnDrag={true}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* 2. Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> ACID Transactions
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCURRENCY & TRANSACTION ISOLATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          The <strong>A.C.I.D.</strong> properties guarantee that database transactions are
          processed reliably:
          <br />
          <br />• <strong>Atomicity</strong>: All operations succeed, or none do (rollback).
          <br />• <strong>Consistency</strong>: Database transitions from one valid state to
          another.
          <br />• <strong>Isolation</strong>: Concurrent transactions do not interfere, controlled
          via isolation levels.
          <br />• <strong>Durability</strong>: Committed updates survive system crashes.
          <br />
          <br />
          Adjust isolation levels to watch how locking and snapshot policies solve dirty reads,
          non-repeatable reads, and serializable block conflicts!
        </p>

        {/* Live Safety Metrics */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
            <BarChart3 size={14} className="text-[var(--sb-accent-ink)]" /> Transaction Isolation
            Metrics
          </div>

          <div className="space-y-1.5 text-slate-300">
            <div className="flex justify-between">
              <span>Dirty Reads Protection:</span>
              <span
                className={
                  currentStepData?.metrics?.dirtyReads.includes('OCCURRED')
                    ? 'text-rose-500 font-semibold'
                    : 'text-emerald-400 font-bold'
                }
              >
                {currentStepData?.metrics?.dirtyReads || 'Yes'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Repeatable Reads Isolation:</span>
              <span
                className={
                  currentStepData?.metrics?.repeatableReads.includes('FAILED')
                    ? 'text-rose-500 font-semibold'
                    : 'text-emerald-400 font-bold'
                }
              >
                {currentStepData?.metrics?.repeatableReads || 'Yes'}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Locking Policy:</span>
              <span className="text-purple-400 font-bold">
                {currentStepData?.metrics?.locking || 'None'}
              </span>
            </div>
            <div className="flex justify-between pt-1.5 text-[11px]">
              <span className="font-bold text-[var(--sb-ink)] flex items-center gap-1">
                <Compass size={14} className="text-emerald-400" /> State:
              </span>
              <span className="text-[var(--sb-accent-ink)] font-semibold">
                {currentStepData?.metrics?.state || 'Idle'}
              </span>
            </div>
          </div>
        </div>

        {/* Configuration / Scenarios */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Select Isolation Level
            </h4>

            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1.5">
                Concurrency Scenario
              </label>
              <ClientTabs
                tabs={[
                  { id: 'DIRTY_READ', label: 'Read Uncommitted' },
                  { id: 'READ_COMMITTED', label: 'Read Committed' },
                  { id: 'SERIALIZABLE', label: 'Serializable' },
                ]}
                activeTab={activeScenario}
                onTabChange={handleScenarioChange}
              />
            </div>
          </div>

          {/* Simulation Controls */}
          <div className="flex gap-2">
            <button
              onClick={prevStep}
              className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs font-bold transition-all"
            >
              Prev
            </button>
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex-1 font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors ${
                isPlaying
                  ? 'bg-rose-500 hover:bg-rose-400 text-white animate-pulse'
                  : 'sb-btn-primary'
              }`}
            >
              {isPlaying ? (
                <Pause size={14} fill="currentColor" />
              ) : (
                <Play size={14} fill="currentColor" />
              )}
              <span>{isPlaying ? 'Pause' : 'Auto Play'}</span>
            </button>
            <button
              onClick={nextStep}
              className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs font-bold transition-all"
            >
              Next
            </button>
            <button
              onClick={reset}
              title="Reset Simulation"
              className="px-3 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-all"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>

        {/* Event Logger Terminal */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-44" />
        </div>
      </div>
    </div>
  );
}
