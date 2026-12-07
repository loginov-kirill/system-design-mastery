import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Play,
  RefreshCw,
  Send,
  HelpCircle,
  Server,
  Database,
  Shield,
  Zap,
  Code,
  Cpu,
} from 'lucide-react';

export default function HexagonalArchitectureLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'PORTS_AND_ADAPTERS' | 'PLUGGABLE_ADAPTERS' | 'MOCK_TESTING'
  const [scenario, setScenario] = useState('PORTS_AND_ADAPTERS');
  const [isRunning, setIsRunning] = useState(false);

  // Configuration States
  const [activeDriver, setActiveDriver] = useState('WEB'); // 'WEB' | 'CLI'
  const [activeDbAdapter, setActiveDbAdapter] = useState('POSTGRES'); // 'POSTGRES' | 'IN_MEMORY'
  const [isTestRunning, setIsTestRunning] = useState(false);

  // Simulation States
  const [recordsCount, setRecordsCount] = useState(3);
  const [isDbOffline, setIsDbOffline] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Hexagonal Ports & Adapters engine active. Core business logic is isolated inside the hexagon.',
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
    const isPostgres = activeDbAdapter === 'POSTGRES';
    const isMock = scenario === 'MOCK_TESTING';

    const layoutNodes = [
      // 1. Driving/Primary Clients
      {
        id: 'client_web',
        type: 'client',
        data: {
          label: 'Web Browser Client',
          subLabel: 'Port: 443 HTTPS',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 60 },
      },
      {
        id: 'client_cli',
        type: 'client',
        data: {
          label: 'SSH CLI Terminal',
          subLabel: 'Admin command',
          color: '#38bdf8',
          isInteractive: true,
        },
        position: { x: 30, y: 320 },
      },
      // 2. Driving Adapters
      {
        id: 'adapter_web',
        type: 'server',
        data: {
          label: 'REST Controller',
          subLabel: 'Driving Adapter A',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 220, y: 60 },
      },
      {
        id: 'adapter_cli',
        type: 'server',
        data: {
          label: 'CLI Console Adapter',
          subLabel: 'Driving Adapter B',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 220, y: 320 },
      },
      // 3. Inbound/Driving Port (Boundary)
      {
        id: 'port_in',
        type: 'proxy',
        data: {
          label: 'OrderInPort (Interface)',
          subLabel: 'Driving Interface',
          color: '#10b981',
          size: 90,
          isInteractive: true,
        },
        position: { x: 420, y: 190 },
      },
      // 4. Hexagon Core (Service)
      {
        id: 'hexagon_core',
        type: 'server',
        data: {
          label: 'OrderServiceCore',
          subLabel: 'Domain business logic',
          color: '#6366f1',
          isInteractive: true,
        },
        position: { x: 570, y: 190 },
      },
      // 5. Outbound/Driven Port (Boundary)
      {
        id: 'port_out',
        type: 'proxy',
        data: {
          label: 'OrderOutPort (Interface)',
          subLabel: 'Driven Interface',
          color: '#10b981',
          size: 90,
          isInteractive: true,
        },
        position: { x: 740, y: 190 },
      },
      // 6. Driven Adapters (Pluggable)
      {
        id: 'adapter_db_postgres',
        type: 'server',
        data: {
          label: 'PostgresDbAdapter',
          subLabel: 'Driven SQL Adapter',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 910, y: 60 },
      },
      {
        id: 'adapter_db_inmem',
        type: 'server',
        data: {
          label: 'InMemoryDbAdapter',
          subLabel: 'Stub/Mock Adapter',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 910, y: 320 },
      },
      // 7. Driven Target (External Resource)
      {
        id: 'db_node',
        type: 'db',
        data: {
          label: 'PostgreSQL DB',
          subLabel: `Orders: ${recordsCount}`,
          color: '#eab308',
          isCrashed: isDbOffline,
          isInteractive: true,
        },
        position: { x: 1080, y: 60 },
      },
    ];

    // Edges
    const layoutEdges = [
      // Driving side
      {
        id: 'e-web-client-adapter',
        source: 'client_web',
        target: 'adapter_web',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-cli-client-adapter',
        source: 'client_cli',
        target: 'adapter_cli',
        type: 'packetEdge',
        style: { stroke: '#38bdf8' },
        data: { color: '#38bdf8', packets: [] },
      },

      {
        id: 'e-adapter-web-port',
        source: 'adapter_web',
        target: 'port_in',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-adapter-cli-port',
        source: 'adapter_cli',
        target: 'port_in',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },

      // Inside hexagon core
      {
        id: 'e-port-core',
        source: 'port_in',
        target: 'hexagon_core',
        type: 'packetEdge',
        style: { stroke: '#6366f1', strokeWidth: 3 },
        data: { color: '#6366f1', packets: [] },
      },
      {
        id: 'e-core-outport',
        source: 'hexagon_core',
        target: 'port_out',
        type: 'packetEdge',
        style: { stroke: '#6366f1', strokeWidth: 3 },
        data: { color: '#6366f1', packets: [] },
      },

      // Driven side
      {
        id: 'e-port-postgres',
        source: 'port_out',
        target: 'adapter_db_postgres',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: isPostgres && !isMock ? 1 : 0.15 },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-port-inmem',
        source: 'port_out',
        target: 'adapter_db_inmem',
        type: 'packetEdge',
        style: { stroke: '#a855f7', opacity: !isPostgres || isMock ? 1 : 0.15 },
        data: { color: '#a855f7', packets: [] },
      },

      {
        id: 'e-adapter-db-real',
        source: 'adapter_db_postgres',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: isPostgres && !isMock ? 1 : 0.15 },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, activeDbAdapter, recordsCount, isDbOffline, setNodes, setEdges]);

  // Execute Core Port request simulation
  const handleRunSimulation = () => {
    if (isRunning) return;
    setIsRunning(true);

    const isWeb = activeDriver === 'WEB';
    const isPostgres = activeDbAdapter === 'POSTGRES';
    const isMock = scenario === 'MOCK_TESTING';

    const clientNode = isWeb ? 'client_web' : 'client_cli';
    const adapterNode = isWeb ? 'adapter_web' : 'adapter_cli';
    const clientEdge = isWeb ? 'e-web-client-adapter' : 'e-cli-client-adapter';
    const adapterEdge = isWeb ? 'e-adapter-web-port' : 'e-adapter-cli-port';

    const inputDataLabel = isWeb ? 'POST /order {qty: 1}' : 'cli: create-order --qty=1';

    addLog(`[Client] Initiating order request via ${activeDriver} driving channel...`, 'read');
    updateNodeData(clientNode, { subLabel: 'Triggering Adapter...' });

    // 1. Client -> Driving Adapter
    pushPacket(
      clientEdge,
      isWeb ? '#22d3ee' : '#38bdf8',
      false,
      () => {
        addLog(
          `[Adapter: ${isWeb ? 'REST Controller' : 'CLI Console'}] Intercepted request. Mapping transport payload into unified Port command object: OrderCommand(qty=1)`,
          'system'
        );
        updateNodeData(adapterNode, { subLabel: 'Mapping payload...' });

        // 2. Driving Adapter -> In Port
        pushPacket(
          adapterEdge,
          '#a855f7',
          false,
          () => {
            addLog(
              `[Port: OrderInPort] Received command invocation. Enforcing interface parameter contracts.`,
              'system'
            );
            updateNodeData('port_in', { subLabel: 'Port Invoked' });

            // 3. Port -> Hexagon Core logic
            pushPacket('e-port-core', '#6366f1', false, () => {
              addLog(
                `[Hexagon: OrderServiceCore] Core business rules running inside isolation context. Executing checkout logic.`,
                'replicate'
              );
              updateNodeData('hexagon_core', { subLabel: 'Running Domain Logic ⚙️' });

              // 4. Hexagon Core logic -> Out Port
              pushPacket('e-core-outport', '#6366f1', false, () => {
                addLog(
                  `[Port: OrderOutPort] Core logic requested persistence storage. Invoking DB Adapter interface.`,
                  'system'
                );
                updateNodeData('port_out', { subLabel: 'OutPort Invoked' });

                if (isMock) {
                  // Replay to stub adapter (no real database connected)
                  addLog(
                    `[Port Out] Redirecting persistence call to Stub InMemoryDbAdapter (Testing Environment).`,
                    'replicate'
                  );
                  pushPacket('e-port-inmem', '#a855f7', false, () => {
                    addLog(
                      `[Adapter: InMemoryDbAdapter] Saved mock stub order instantly inside in-memory Javascript hashmap in <1ms!`,
                      'success'
                    );
                    updateNodeData('adapter_db_inmem', { subLabel: 'Mock Saved!' });

                    setTimeout(() => {
                      updateNodeData('adapter_db_inmem', { subLabel: 'Stub/Mock Adapter' });
                      // Reverse propagation
                      pushPacket('e-port-inmem', '#a855f7', true, () => {
                        pushPacket('e-core-outport', '#6366f1', true, () => {
                          pushPacket('e-port-core', '#6366f1', true, () => {
                            pushPacket(
                              adapterEdge,
                              '#a855f7',
                              true,
                              () => {
                                pushPacket(clientEdge, isWeb ? '#22d3ee' : '#38bdf8', true, () => {
                                  addLog(
                                    `🎉 Mock test simulation completed successfully! Total execution speed: 0.1ms.`,
                                    'success'
                                  );
                                  setIsRunning(false);
                                  updateNodeData('port_in', { subLabel: 'Driving Interface' });
                                  updateNodeData('port_out', { subLabel: 'Driven Interface' });
                                  updateNodeData('hexagon_core', {
                                    subLabel: 'Domain business logic',
                                  });
                                });
                              },
                              'STUB_SUCCESS'
                            );
                          });
                        });
                      });
                    }, 800);
                  });
                  return;
                }

                // Real adapters choice
                if (isPostgres) {
                  addLog(
                    `[Port Out] Directing persistence call to concrete PostgreSQL driven adapter.`,
                    'system'
                  );

                  pushPacket('e-port-postgres', '#eab308', false, () => {
                    updateNodeData('adapter_db_postgres', { subLabel: 'Preparing SQL...' });

                    if (isDbOffline) {
                      addLog(
                        `❌ [Adapter Error] PostgresDbAdapter failed to connect to PostgreSQL database server! Exception thrown.`,
                        'error'
                      );
                      updateNodeData('adapter_db_postgres', {
                        subLabel: 'DB Connection Error! ❌',
                      });

                      // Return red failure packets
                      pushPacket('e-port-postgres', '#f43f5e', true, () => {
                        pushPacket('e-core-outport', '#f43f5e', true, () => {
                          pushPacket('e-port-core', '#f43f5e', true, () => {
                            pushPacket(adapterEdge, '#f43f5e', true, () => {
                              pushPacket(clientEdge, '#f43f5e', true, () => {
                                addLog(
                                  `❌ [Simulation Failed] Client received 500 Connection Timeout. Hexagon core was insulated from crash, but persistence failed.`,
                                  'error'
                                );
                                setIsRunning(false);
                                updateNodeData('port_in', { subLabel: 'Driving Interface' });
                                updateNodeData('port_out', { subLabel: 'Driven Interface' });
                                updateNodeData('hexagon_core', {
                                  subLabel: 'Domain business logic',
                                });
                                updateNodeData('adapter_db_postgres', {
                                  subLabel: 'Driven SQL Adapter',
                                });
                              });
                            });
                          });
                        });
                      });
                      return;
                    }

                    // Adapter -> Postgres DB
                    pushPacket(
                      'e-adapter-db-real',
                      '#eab308',
                      false,
                      () => {
                        setRecordsCount((prev) => prev + 1);
                        addLog(
                          `[PostgreSQL DB] Executed row insert inside table: 'orders'. Order record successfully created.`,
                          'success'
                        );
                        updateNodeData('db_node', { subLabel: `Orders: ${recordsCount + 1}` });

                        pushPacket('e-adapter-db-real', '#eab308', true, () => {
                          updateNodeData('adapter_db_postgres', { subLabel: 'Query Finished' });

                          pushPacket('e-port-postgres', '#eab308', true, () => {
                            pushPacket('e-core-outport', '#6366f1', true, () => {
                              pushPacket('e-port-core', '#6366f1', true, () => {
                                pushPacket(
                                  adapterEdge,
                                  '#a855f7',
                                  true,
                                  () => {
                                    pushPacket(
                                      clientEdge,
                                      isWeb ? '#22d3ee' : '#38bdf8',
                                      true,
                                      () => {
                                        addLog(
                                          `🎉 Hexagonal simulation successfully completed. Business transaction committed.`,
                                          'success'
                                        );
                                        setIsRunning(false);
                                        updateNodeData('port_in', {
                                          subLabel: 'Driving Interface',
                                        });
                                        updateNodeData('port_out', {
                                          subLabel: 'Driven Interface',
                                        });
                                        updateNodeData('hexagon_core', {
                                          subLabel: 'Domain business logic',
                                        });
                                        updateNodeData('adapter_db_postgres', {
                                          subLabel: 'Driven SQL Adapter',
                                        });
                                      }
                                    );
                                  },
                                  '201_CREATED'
                                );
                              });
                            });
                          });
                        });
                      },
                      'INSERT INTO orders'
                    );
                  });
                } else {
                  // Pluggable In Memory Adapter
                  addLog(
                    `[Port Out] Swapped! Directing persistence call to pluggable InMemoryDbAdapter.`,
                    'system'
                  );

                  pushPacket('e-port-inmem', '#a855f7', false, () => {
                    updateNodeData('adapter_db_inmem', { subLabel: 'Writing HashMap...' });
                    addLog(
                      `[Adapter: InMemoryDbAdapter] Appended to runtime ConcurrentHashMap array. SQL overhead bypassed!`,
                      'success'
                    );

                    setTimeout(() => {
                      updateNodeData('adapter_db_inmem', { subLabel: 'Stub/Mock Adapter' });

                      pushPacket('e-port-inmem', '#a855f7', true, () => {
                        pushPacket('e-core-outport', '#6366f1', true, () => {
                          pushPacket('e-port-core', '#6366f1', true, () => {
                            pushPacket(
                              adapterEdge,
                              '#a855f7',
                              true,
                              () => {
                                pushPacket(clientEdge, isWeb ? '#22d3ee' : '#38bdf8', true, () => {
                                  addLog(
                                    `🎉 Pluggable InMemory transaction successful. Swap adapter confirmed zero impact on core order service code!`,
                                    'success'
                                  );
                                  setIsRunning(false);
                                  updateNodeData('port_in', { subLabel: 'Driving Interface' });
                                  updateNodeData('port_out', { subLabel: 'Driven Interface' });
                                  updateNodeData('hexagon_core', {
                                    subLabel: 'Domain business logic',
                                  });
                                });
                              },
                              'MEM_SUCCESS'
                            );
                          });
                        });
                      });
                    }, 800);
                  });
                }
              });
            });
          },
          inputDataLabel
        );
      },
      'Trigger Request'
    );
  };

  const handleRunMockTest = () => {
    if (isRunning || isTestRunning) return;
    setIsTestRunning(true);
    addLog(
      `[Unit Test Suite] Starting isolated unit test: 'OrderServiceCoreTest().shouldCreateOrder()' `,
      'system'
    );

    // Simulate instantaneous test run
    setTimeout(() => {
      addLog(
        `[Unit Test Suite] Mock adapter successfully stubbed OrderOutPort calls. Mock result validated.`,
        'replicate'
      );
      addLog(
        `🧪 Unit Test: PASS (Time: 0.8ms). Zero DB dependencies or network listeners required!`,
        'success'
      );
      setIsTestRunning(false);
    }, 1000);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setRecordsCount(3);
    setIsDbOffline(false);
    setIsRunning(false);
    setIsTestRunning(false);
    addLog('Ports and Adapters engine reset.', 'system');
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
            Ports & Adapters Boundary
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block" />
            <span className="text-slate-300">Ports Layer (Standardized Interfaces)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#6366f1] rounded-full inline-block animate-pulse" />
            <span className="text-pink-400 font-bold">Hexagon Core (Pure Domain Logic)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block" />
            <span className="text-slate-300">Pluggable Adapters (Concrete Bindings)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Code className="text-[var(--sb-accent-ink)]" size={24} /> Hexagonal Engine
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: PORTS & ADAPTERS ARCHITECTURE
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Coupling business rules directly with framework servers or SQL drivers makes software
          brittle, untestable, and hard to modify. <strong>Hexagonal Architecture</strong>{' '}
          completely isolates the Core application. External elements plug in through{' '}
          <strong>Adapters</strong> matching abstract, defined interfaces called{' '}
          <strong>Ports</strong>.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Hexagonal Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'PORTS_AND_ADAPTERS', label: 'Ports & Adapters' },
                { id: 'PLUGGABLE_ADAPTERS', label: 'Pluggable DBs' },
                { id: 'MOCK_TESTING', label: 'Unit testing' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'PORTS_AND_ADAPTERS' ? 'Decoupled Ports and Adapters' : tab === 'PLUGGABLE_ADAPTERS' ? 'Pluggable Database Adapters' : 'Mock Testing Isolation'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'PORTS_AND_ADAPTERS' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Primary Driver Trigger
              </h4>
              <p className="text-[11px] text-slate-400">
                Trigger request as Web client or CLI script to see how the Core business logic
                reuses the exact same port regardless of entry channel!
              </p>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Active Driver Adapter
                </label>
                <ClientTabs
                  tabs={[
                    { id: 'WEB', label: 'Web REST Controller' },
                    { id: 'CLI', label: 'SSH CLI Terminal' },
                  ]}
                  activeTab={activeDriver}
                  onTabChange={(drv) => !isRunning && setActiveDriver(drv)}
                />
              </div>
            </div>
          )}

          {scenario === 'PLUGGABLE_ADAPTERS' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Database Pluggability
              </h4>
              <p className="text-[11px] text-slate-400">
                Swap driven adapters on the fly. Notice that switching the DB adapter has zero
                impact on the Hexagonal core domain!
              </p>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Driven Persistence Adapter
                </label>
                <ClientTabs
                  tabs={[
                    { id: 'POSTGRES', label: 'PostgreSQL Adapter' },
                    { id: 'IN_MEMORY', label: 'InMemory Adapter' },
                  ]}
                  activeTab={activeDbAdapter}
                  onTabChange={(db) => !isRunning && setActiveDbAdapter(db)}
                />
              </div>

              {activeDbAdapter === 'POSTGRES' && (
                <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                  <span className="text-[10px] text-slate-500 font-mono">Simulate DB Crash:</span>
                  <button
                    onClick={() => setIsDbOffline((prev) => !prev)}
                    className={`font-mono text-[10px] px-2.5 py-1 rounded cursor-pointer border transition-colors ${
                      isDbOffline
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                        : 'bg-red-500/10 border-red-500/20 text-red-500'
                    }`}
                  >
                    {isDbOffline ? 'Bring DB ONLINE' : 'Crash Postgres DB'}
                  </button>
                </div>
              )}
            </div>
          )}

          {scenario === 'MOCK_TESTING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Mock Isolation Testing
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                By stubbing our OrderOutPort with a mock class, we verify core calculations in
                microseconds. No SQL connection overhead, port collisions, or schema setups
                required!
              </p>

              <button
                onClick={handleRunMockTest}
                disabled={isTestRunning || isRunning}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2.5 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isTestRunning ? 'Running Unit Tests...' : 'Execute Suite: npm test'}
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Simulation Trigger
            </h4>
            <div className="flex gap-2">
              <button
                onClick={handleRunSimulation}
                disabled={isRunning || isTestRunning}
                className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-all cursor-pointer"
              >
                <Send size={14} /> Run Path Request
              </button>
              <button
                onClick={handleReset}
                disabled={isRunning || isTestRunning}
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
