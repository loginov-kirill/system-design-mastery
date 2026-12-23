import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { TerminalLog } from '../components/SharedUI';
import { Database, RotateCcw } from 'lucide-react';

const initialNodes = [
  {
    id: 'app',
    type: 'server',
    data: { label: 'Application Server', subLabel: 'Reading legacy schema', color: '#3b82f6' },
    position: { x: 40, y: 190 },
  },
  {
    id: 'migrator',
    type: 'proxy',
    data: {
      label: 'Flyway Migration Engine',
      subLabel: 'v1.0 Baseline',
      color: '#10b981',
      size: 95,
    },
    position: { x: 230, y: 190 },
  },
  {
    id: 'db',
    type: 'db',
    data: { label: 'PostgreSQL DB', subLabel: 'Columns: id, name, phone_legacy', color: '#eab308' },
    position: { x: 440, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-a-m',
    source: 'app',
    target: 'migrator',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-m-d',
    source: 'migrator',
    target: 'db',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
];

export default function DbMigrationLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [migrationPhase, setMigrationPhase] = useState('v1_INITIAL'); // 'v1_INITIAL' | 'v2_EXPAND' | 'v2_BACKFILL' | 'v2_CONTRACT'
  const [isRunning, setIsRunning] = useState(false);

  // Table schema display helper
  const [tableColumns, setTableColumns] = useState(['id', 'name', 'phone_legacy']);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Database Migration Schema Lab loaded. Database currently running v1.0 Baseline schema.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const requestRef = useRef();
  const packetIdCounter = useRef(0);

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
      p.progress += p.speed || 0.022;

      if (p.progress >= 1) {
        stateChanged = true;
        if (p.onComplete) p.onComplete();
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
    (edgeId, color, reverse = false, onComplete = null, label = '', speed = 0.022) => {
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

  // Sync columns & labels based on phases
  useEffect(() => {
    let cols = [];
    let appText = '';
    let migratorText = '';
    let color = '#eab308';

    if (migrationPhase === 'v1_INITIAL') {
      cols = ['id', 'name', 'phone_legacy'];
      appText = 'Running v1.0 • Reads legacy phone';
      migratorText = 'Schema v1.0 • Synced';
      color = '#eab308';
    } else if (migrationPhase === 'v2_EXPAND') {
      cols = ['id', 'name', 'phone_legacy', 'phone_new (Null)'];
      appText = 'Release v1.1 • Writes to BOTH columns';
      migratorText = 'Schema v1.1 • Expanded';
      color = '#3b82f6';
    } else if (migrationPhase === 'v2_BACKFILL') {
      cols = ['id', 'name', 'phone_legacy', 'phone_new (Backfilled)'];
      appText = 'Executing Backfill Script...';
      migratorText = 'Schema v1.1 • Backfilling data';
      color = '#f59e0b';
    } else {
      // CONTRACT
      cols = ['id', 'name', 'phone_new'];
      appText = 'Release v1.2 • Reads new column';
      migratorText = 'Schema v1.2 • Contracted (Clean)';
      color = '#10b981';
    }

    setTableColumns(cols);
    updateNodeData('app', { subLabel: appText });
    updateNodeData('migrator', { subLabel: migratorText });
    updateNodeData('db', {
      subLabel: `Columns: ${cols.join(', ')}`,
      color: color,
    });
  }, [migrationPhase]);

  // Expand migration step (Rollforward)
  const triggerExpandStep = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`[Rollforward] Triggering Phase 1: Expand Column Migration...`, 'read');
    updateNodeData('app', { status: 'Preparing blue-green release...' });

    // Step 1: App -> Migrator
    pushPacket(
      'e-a-m',
      '#3b82f6',
      false,
      () => {
        updateNodeData('migrator', { status: 'Executing ADD COLUMN...' });
        addLog(
          `[Flyway Engine] Running migration v1.1_add_new_phone.sql. Adding 'phone_new' column as nullable.`,
          'system'
        );

        // Step 2: Migrator -> DB
        pushPacket(
          'e-m-d',
          '#10b981',
          false,
          () => {
            setMigrationPhase('v2_EXPAND');
            addLog(
              `[PostgreSQL DB] ALTER TABLE ADD COLUMN complete. Legacy columns preserved. Zero-locks.`,
              'success'
            );

            setTimeout(() => {
              updateNodeData('migrator', { status: 'Idle' });
              updateNodeData('app', { status: 'Idle' });
              setIsRunning(false);
            }, 600);
          },
          'ALTER TABLE',
          0.025
        );
      },
      'MIGRATION_V1.1',
      0.025
    );
  };

  // Backfill step
  const triggerBackfillStep = () => {
    if (isRunning) return;
    setIsRunning(true);
    setMigrationPhase('v2_BACKFILL');

    addLog(`[Rollforward] Triggering Phase 2: Staged Data Backfilling...`, 'read');
    updateNodeData('migrator', { status: 'Backfilling records...' });

    // Background job packets crawling from migrator to DB
    pushPacket(
      'e-m-d',
      '#f59e0b',
      false,
      () => {
        addLog(
          `[Background Job] copying 'phone_legacy' values into 'phone_new' in batch steps of 500 records.`,
          'info'
        );

        setTimeout(() => {
          addLog(
            `[Background Job] Backfill task successful! All 10,000 legacy records copied.`,
            'success'
          );
          updateNodeData('migrator', { status: 'Idle' });
          setIsRunning(false);
        }, 1200);
      },
      'BATCH COPY',
      0.025
    );
  };

  // Contract step (Cleanup)
  const triggerContractStep = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`[Rollforward] Triggering Phase 3: Contract (Cleanup) Migration...`, 'read');
    updateNodeData('app', { status: 'Releasing v1.2 codebase...' });

    // App -> Migrator
    pushPacket(
      'e-a-m',
      '#3b82f6',
      false,
      () => {
        updateNodeData('migrator', { status: 'Executing DROP COLUMN...' });
        addLog(
          `[Flyway Engine] Running migration v1.2_drop_legacy_phone.sql. Dropping old column.`,
          'system'
        );

        // Migrator -> DB
        pushPacket(
          'e-m-d',
          '#10b981',
          false,
          () => {
            setMigrationPhase('v2_CONTRACT');
            addLog(
              `[PostgreSQL DB] ALTER TABLE DROP COLUMN 'phone_legacy' complete. Database clean.`,
              'success'
            );

            setTimeout(() => {
              updateNodeData('migrator', { status: 'Idle' });
              updateNodeData('app', { status: 'Idle' });
              setIsRunning(false);
            }, 600);
          },
          'DROP COLUMN',
          0.025
        );
      },
      'MIGRATION_V1.2',
      0.025
    );
  };

  // Rollback Action (If issue detected in Phase 1)
  const triggerRollback = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`[Rollback] Triggering immediate schema Rollback...`, 'error');
    updateNodeData('app', { status: 'Emergency Rollback...' });

    // App -> Migrator
    pushPacket(
      'e-a-m',
      '#ef4444',
      false,
      () => {
        updateNodeData('migrator', { status: 'Rolling back v1.1...' });
        addLog(`[Flyway Engine] Executing undo_v1.1_add_new_phone.sql schema rollback.`, 'system');

        // Migrator -> DB
        pushPacket(
          'e-m-d',
          '#ef4444',
          false,
          () => {
            setMigrationPhase('v1_INITIAL');
            addLog(
              `[PostgreSQL DB] Rollback complete. Schema restored to v1.0 Baseline state.`,
              'success'
            );

            setTimeout(() => {
              updateNodeData('migrator', { status: 'Idle' });
              updateNodeData('app', { status: 'Idle' });
              setIsRunning(false);
            }, 600);
          },
          'ROLLBACK',
          0.025
        );
      },
      'UNDO_MIGRATION',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setMigrationPhase('v1_INITIAL');
    setIsRunning(false);
    addLog('Database Migration Schema Lab reset to v1.0 Baseline.', 'system');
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

        {/* Floating Table Schema Viewer */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[300px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Database size={12} /> Live DB Schema: "users" table
          </div>

          <div className="bg-slate-950 p-2.5 rounded border border-slate-900 text-[10px] space-y-1">
            <span className="text-slate-500 block mb-1 font-mono">Active Database Columns:</span>
            {tableColumns.map((col, idx) => (
              <div
                key={idx}
                className="flex justify-between bg-slate-900/80 p-1.5 rounded border border-slate-800 text-[10px] font-mono"
              >
                <span className="text-slate-300">Column [{idx + 1}]</span>
                <span className="text-yellow-400 font-bold">{col}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h1 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Database className="text-[var(--sb-accent-ink)]" size={24} /> Schema Migrations
        </h1>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: EXPAND & CONTRACT SCHEMA
        </p>

        <p className="text-[12px] text-slate-400 mb-4 leading-relaxed">
          A direct <code>ALTER</code> on a busy table takes heavy write locks and causes an outage.
          The <strong>Expand and Contract Pattern (Parallel Run)</strong> changes the schema in
          three safe steps with zero downtime. Run them in order.
        </p>

        {/* Run controls sit right under the intro so they are on screen without scrolling, phones included */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Execute Rollforward Steps
            </h4>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <button
                  onClick={triggerExpandStep}
                  disabled={isRunning || migrationPhase !== 'v1_INITIAL'}
                  className="w-full sb-btn-primary py-1.5 rounded text-xs disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Step 1: Expand Schema (Add phone_new)
                </button>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Add <code>phone_new</code> as a nullable column. Code v1.1 writes to both the old
                  and the new column, so older code keeps working.
                </p>
              </div>
              <div className="space-y-1.5">
                <button
                  onClick={triggerBackfillStep}
                  disabled={isRunning || migrationPhase !== 'v2_EXPAND'}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-1.5 rounded text-xs disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Step 2: Run Background Backfill
                </button>
                <p className="text-[10px] text-slate-400 leading-normal">
                  A background worker copies old rows into the new column in batches, without
                  locking the table.
                </p>
              </div>
              <div className="space-y-1.5">
                <button
                  onClick={triggerContractStep}
                  disabled={isRunning || migrationPhase !== 'v2_BACKFILL'}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1.5 rounded text-xs disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Step 3: Contract Schema (Drop phone_legacy)
                </button>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Code v1.2 reads only <code>phone_new</code>, then a last migration drops{' '}
                  <code>phone_legacy</code>.
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Emergency Rollback
            </h4>
            <p className="text-[11px] text-slate-400 mb-1 leading-normal">
              If an error is discovered immediately post-Expand phase, trigger an automated schema
              undo/rollback back to v1.0.
            </p>
            <button
              onClick={triggerRollback}
              disabled={isRunning || migrationPhase !== 'v2_EXPAND'}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <RotateCcw size={12} /> Rollback to v1.0 Baseline
            </button>
          </div>

          <button
            onClick={handleReset}
            className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-1.5 rounded text-xs transition-all cursor-pointer"
          >
            Reset Database Schema
          </button>
        </div>

        {/* Live Event Logging */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />
        </div>
      </div>
    </div>
  );
}
