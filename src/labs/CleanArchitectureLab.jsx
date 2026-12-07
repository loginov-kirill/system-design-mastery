import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Shield,
  Play,
  RefreshCw,
  Send,
  ShieldCheck,
  Database,
  Layers,
  GitMerge,
  FileCode,
  CheckSquare,
} from 'lucide-react';

export default function CleanArchitectureLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'DEPENDENCY_RULE' | 'DEPENDENCY_INVERSION' | 'BOUNDARY_ISOLATION'
  const [scenario, setScenario] = useState('DEPENDENCY_RULE');
  const [isRunning, setIsRunning] = useState(false);

  // Configuration States
  const [isInsulated, setIsInsulated] = useState(true);
  const [isDInverted, setIsDInverted] = useState(true);

  // Stats Counters
  const [successfulRegistrations, setSuccessfulRegistrations] = useState(0);
  const [compilationStatus, setCompilationStatus] = useState('STABLE'); // 'STABLE' | 'COMPILE_ERROR'

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Clean Architecture engine online. Golden Rule: Source dependencies must point strictly INWARD.',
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
      // Layer 1: Frameworks & Drivers (Outer Ring - Blue/Yellow)
      {
        id: 'web_controller',
        type: 'server',
        data: {
          label: 'WebController (Express)',
          subLabel: 'Layer 1 (Frameworks)',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 40, y: 70 },
      },
      {
        id: 'db_postgres',
        type: 'db',
        data: {
          label: 'Postgres DB Server',
          subLabel: 'Layer 1 (Drivers)',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 40, y: 310 },
      },
      // Layer 2: Interface Adapters (Middle-Outer - Green/Purple)
      {
        id: 'user_presenter',
        type: 'server',
        data: {
          label: 'UserResponsePresenter',
          subLabel: 'Layer 2 (Presenters)',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 260, y: 70 },
      },
      {
        id: 'repo_gateway',
        type: 'proxy',
        data: {
          label: isDInverted ? 'UserRepoGateway' : 'PostgresRepositoryDirect',
          subLabel: isDInverted
            ? 'Layer 2 Adapter (Inward dependency)'
            : 'Violating Outward dependency! ⚠️',
          color: isDInverted ? '#10b981' : '#f43f5e',
          size: 95,
          isInteractive: true,
        },
        position: { x: 260, y: 300 },
      },
      // Layer 3: Use Cases / Application Business Rules (Middle-Inner - Red)
      {
        id: 'usecase_core',
        type: 'service',
        data: {
          label: 'RegisterUserUseCase',
          subLabel: 'Layer 3 (Application Rules)',
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 500, y: 190 },
      },
      // Layer 4: Entities / Enterprise Business Rules (Inner Ring - Cyan)
      {
        id: 'user_entity',
        type: 'service',
        data: {
          label: 'UserEntity (Core)',
          subLabel: 'Layer 4 (Business Rules)',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 740, y: 190 },
      },
    ];

    // Build connections reflecting direction of dependencies
    const layoutEdges = [
      // Web -> Use Case
      {
        id: 'e-web-usecase',
        source: 'web_controller',
        target: 'usecase_core',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },

      // Use Case -> Entity
      {
        id: 'e-usecase-entity',
        source: 'usecase_core',
        target: 'user_entity',
        type: 'packetEdge',
        style: { stroke: '#22d3ee', strokeWidth: 3 },
        data: { color: '#22d3ee', packets: [] },
      },

      // Use Case -> Repository Gateway (Boundary interaction)
      {
        id: 'e-usecase-gateway',
        source: 'usecase_core',
        target: 'repo_gateway',
        type: 'packetEdge',
        style: { stroke: isDInverted ? '#10b981' : '#f43f5e' },
        data: { color: isDInverted ? '#10b981' : '#f43f5e', packets: [] },
      },

      // Gateway -> Database
      {
        id: 'e-gateway-db',
        source: 'repo_gateway',
        target: 'db_postgres',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },

      // Presenter connections
      {
        id: 'e-usecase-presenter',
        source: 'usecase_core',
        target: 'user_presenter',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-presenter-web',
        source: 'user_presenter',
        target: 'web_controller',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, isDInverted, isInsulated, setNodes, setEdges]);

  // Execute clean architecture request path
  const handleRunRequest = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog('[WebController] Received HTTP POST /users (Register User Request).', 'read');
    updateNodeData('web_controller', { subLabel: 'Handling HTTP Request...' });

    // 1. Web -> Use Case Core
    pushPacket('e-web-usecase', '#6366f1', false, () => {
      addLog('[RegisterUserUseCase] Triggered! Use Case initiates core orchestration.', 'system');
      updateNodeData('usecase_core', { subLabel: 'Orchestrating checkout v1.0...' });

      // 2. Use Case validates rules on Entities (Layer 4)
      addLog(
        '[RegisterUserUseCase] Instantiating and invoking UserEntity to enforce enterprise rules (e.g. email must be valid).',
        'replicate'
      );
      pushPacket(
        'e-usecase-entity',
        '#22d3ee',
        false,
        () => {
          addLog(
            '[UserEntity] Running pure entity logic. Validation passed: email is valid & password hash matches requirements.',
            'success'
          );
          updateNodeData('user_entity', { subLabel: 'UserEntity validated! ✅' });

          pushPacket('e-usecase-entity', '#22d3ee', true, () => {
            updateNodeData('user_entity', { subLabel: 'Layer 4 (Business Rules)' });

            // 3. Save User using gateway adapter
            addLog(`[RegisterUserUseCase] Preparing record persistence...`, 'system');

            if (!isDInverted) {
              // Direct coupling - failure simulation
              addLog(
                '⚠️ [Dependency Warning] RegisterUserUseCase is directly importing concrete SQL database drivers! Clean boundaries breached.',
                'error'
              );
            }

            // Use Case -> Gateway
            pushPacket('e-usecase-gateway', isDInverted ? '#10b981' : '#f43f5e', false, () => {
              addLog(
                `[Repository Gateway] Intercepted repository call. Serializing domain entity into SQL parameters.`,
                'system'
              );
              updateNodeData('repo_gateway', { subLabel: 'Query parameters constructed' });

              // Gateway -> Database
              pushPacket(
                'e-gateway-db',
                '#eab308',
                false,
                () => {
                  if (scenario === 'BOUNDARY_ISOLATION' && !isInsulated) {
                    addLog(
                      "💥 [Insulation Failure] PostgreSQL 'CUST_MSTR' schema changed: 'tel_num' renamed to 'tel_id'. Raw SQL Entity rows directly polluted Use Case! Compilation failed.",
                      'error'
                    );
                    setCompilationStatus('COMPILE_ERROR');
                    triggerDirectFail();
                    return;
                  }

                  addLog(
                    '[Postgres DB Server] Completed row insert: INSERT INTO USERS values (username, password).',
                    'success'
                  );
                  updateNodeData('db_postgres', { subLabel: 'Committed: User John' });

                  pushPacket('e-gateway-db', '#eab308', true, () => {
                    updateNodeData('repo_gateway', { subLabel: 'Returning query rows' });

                    pushPacket(
                      'e-usecase-gateway',
                      isDInverted ? '#10b981' : '#f43f5e',
                      true,
                      () => {
                        updateNodeData(
                          'repo_gateway',
                          isDInverted
                            ? { subLabel: 'Layer 2 Adapter (Inward dependency)' }
                            : { subLabel: 'Violating Outward dependency! ⚠️' }
                        );

                        // 4. Return results through Presenter (Layer 2)
                        addLog(
                          '[RegisterUserUseCase] Registration successful. Forwarding clean domain DTO to UserResponsePresenter.',
                          'replicate'
                        );

                        pushPacket('e-usecase-presenter', '#a855f7', false, () => {
                          addLog(
                            '[UserResponsePresenter] Structuring domain DTO into clean JSON view-model.',
                            'system'
                          );
                          updateNodeData('user_presenter', { subLabel: 'Compiling ViewModel...' });

                          pushPacket('e-usecase-presenter', '#a855f7', true, () => {
                            updateNodeData('user_presenter', { subLabel: 'Layer 2 (Presenters)' });

                            pushPacket('e-presenter-web', '#3b82f6', false, () => {
                              updateNodeData('web_controller', { subLabel: 'JSON constructed' });

                              pushPacket(
                                'e-web-usecase',
                                '#6366f1',
                                true,
                                () => {
                                  setSuccessfulRegistrations((prev) => prev + 1);
                                  addLog(
                                    '🎉 Success! Client received 201 Created directly from WebController. Clean Architecture loop complete.',
                                    'success'
                                  );
                                  updateNodeData('web_controller', {
                                    subLabel: 'WebController (Express)',
                                  });
                                  updateNodeData('usecase_core', {
                                    subLabel: 'RegisterUserUseCase',
                                  });
                                  setIsRunning(false);
                                },
                                '201 Created'
                              );
                            });
                          });
                        });
                      }
                    );
                  });
                },
                'SQL:INSERT_USER'
              );
            });
          });
        },
        'VALIDATE'
      );
    });

    const triggerDirectFail = () => {
      // Trigger error packet flow back
      pushPacket('e-usecase-gateway', '#f43f5e', true, () => {
        pushPacket(
          'e-web-usecase',
          '#f43f5e',
          true,
          () => {
            setIsRunning(false);
            updateNodeData('web_controller', { subLabel: 'WebController (Express)' });
            updateNodeData('usecase_core', { subLabel: 'COMPILE_ERROR ❌' });
          },
          '500 ERROR'
        );
      });
    };
  };

  // Test Compilation recovery after insulation toggle
  const handleToggleInsulation = () => {
    if (isRunning) return;
    const newVal = !isInsulated;
    setIsInsulated(newVal);

    if (newVal) {
      setCompilationStatus('STABLE');
      addLog(
        '[Boundary Insulation] DTO Mappers activated! Insulated Use Cases from raw SQL entity changes. Compilation restored to STABLE.',
        'success'
      );
    } else {
      addLog(
        '[Boundary Insulation] Warning: DTO Mapper bypassed. Database schema changes now directly affect use cases.',
        'system'
      );
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setIsDInverted(true);
    setIsInsulated(true);
    setSuccessfulRegistrations(0);
    setCompilationStatus('STABLE');
    setIsRunning(false);
    addLog('Clean Architecture simulator reset.', 'system');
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
            Clean Architecture Rings
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full inline-block" />
            <span className="text-slate-300">Ring 1 (Outer): Frameworks & Drivers</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block" />
            <span className="text-slate-300">Ring 2: Interface Presenters & Gateways</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#6366f1] rounded-full inline-block" />
            <span className="text-slate-300">Ring 3: Use Cases (Application Core)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#22d3ee] rounded-full inline-block animate-pulse" />
            <span className="text-[var(--sb-accent-ink)] font-bold">
              Ring 4 (Inner): Entities (Enterprise Core)
            </span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Clean Layers
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: THE DEPENDENCY RULE & CORE INSULATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Clean Architecture organizes code into concentric layers. The strict{' '}
          <strong>Dependency Rule</strong> dictates that source code dependencies can only point{' '}
          <strong>inwards</strong>. Business models (Entities/Use Cases) inside the center must
          remain completely ignorant of database schemas, UI frameworks, or HTTP servers.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Clean Layer Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'DEPENDENCY_RULE', label: 'Dependency Flow' },
                { id: 'DEPENDENCY_INVERSION', label: 'Inversion (DIP)' },
                { id: 'BOUNDARY_ISOLATION', label: 'DTO Insulation' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'DEPENDENCY_RULE' ? 'Inward Dependency Flow' : tab === 'DEPENDENCY_INVERSION' ? 'Dependency Inversion Pattern' : 'Data Boundary DTO Insulation'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'DEPENDENCY_RULE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-1">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Strict Inward Rule
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Watch how requests travel from Ring 1 (WebController) to Ring 3 (UseCase) to Ring 4
                (Entities). The entities never know about HTTP endpoints or SQL queries.
              </p>
            </div>
          )}

          {scenario === 'DEPENDENCY_INVERSION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Dependency Inversion Principle (DIP)
              </h4>
              <p className="text-[11px] text-slate-400">
                To prevent the Use Case from directly importing outer DB drivers, it defines an
                interface repository. Toggle to view structural code changes.
              </p>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  DIP Architecture Configuration
                </label>
                <ClientTabs
                  tabs={[
                    { id: true, label: 'DIP Active (Clean)' },
                    { id: false, label: 'Direct Import (Breach)' },
                  ]}
                  activeTab={isDInverted}
                  onTabChange={(inverted) => !isRunning && setIsDInverted(inverted)}
                />
              </div>
            </div>
          )}

          {scenario === 'BOUNDARY_ISOLATION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                DTO boundary Insulation
              </h4>
              <p className="text-[11px] text-slate-400">
                A database change should never break use cases. Activating insulation ensures
                Database Mappers translate database schemas into clean domain DTOs.
              </p>

              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono bg-slate-950 p-2.5 rounded border border-slate-800 mb-1">
                <div>
                  <span className="text-slate-500 block uppercase">Insulation Shield</span>
                  <span
                    className={
                      isInsulated ? 'text-emerald-400 font-bold' : 'text-rose-500 font-bold'
                    }
                  >
                    {isInsulated ? 'ACTIVE' : 'BYPASS/DISABLED'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase">Compiler Health</span>
                  <span
                    className={
                      compilationStatus === 'STABLE'
                        ? 'text-emerald-400 font-bold animate-pulse'
                        : 'text-red-500 font-bold'
                    }
                  >
                    {compilationStatus}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Insulation Shield Status
                </label>
                <ClientTabs
                  tabs={[
                    { id: true, label: 'Insulate via DTO' },
                    { id: false, label: 'Row Direct Leaks' },
                  ]}
                  activeTab={isInsulated}
                  onTabChange={handleToggleInsulation}
                />
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Simulation Trigger
            </h4>
            <div className="flex gap-2">
              <button
                onClick={handleRunRequest}
                disabled={isRunning}
                className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-all cursor-pointer"
              >
                <Send size={14} /> Send User Request
              </button>
              <button
                onClick={handleReset}
                disabled={isRunning}
                className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-all cursor-pointer"
              >
                Reset
              </button>
            </div>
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
