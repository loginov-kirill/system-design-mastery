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
  Network,
  ShieldCheck,
  Database,
  Server,
  GitMerge,
} from 'lucide-react';

export default function DddBoundedContextsLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'MONOLITH_VS_DDD' | 'CONTEXT_MAPPING' | 'ACL_PATTERN'
  const [scenario, setScenario] = useState('MONOLITH_VS_DDD');
  // In Monolith vs DDD, whether we are in 'MONOLITH' or 'BOUNDED_CONTEXTS' mode
  const [mode, setMode] = useState('MONOLITH');
  const [isRunning, setIsRunning] = useState(false);

  // Simulation states
  const [orderCount, setOrderCounter] = useState(1);
  const [stockLevel, setStockLevel] = useState(10);
  const [billingTotal, setBillingTotal] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'DDD Bounded Contexts Lab loaded. Select a scenario tab to explore domain architecture.',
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

  const updateNodeData = (nodeId, newData) => {
    setNodes((nds) =>
      nds.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...newData } } : n))
    );
  };

  // Synchronize React Flow nodes and edges based on scenario and configuration
  useEffect(() => {
    let layoutNodes = [];
    let layoutEdges = [];

    if (scenario === 'MONOLITH_VS_DDD') {
      if (mode === 'MONOLITH') {
        layoutNodes = [
          {
            id: 'client',
            type: 'client',
            data: {
              label: 'Web Browser',
              subLabel: 'Submitting request',
              color: '#22d3ee',
              isInteractive: true,
            },
            position: { x: 50, y: 180 },
          },
          {
            id: 'monolith_app',
            type: 'server',
            data: {
              label: 'Monolithic App',
              subLabel: 'Handles Auth, Orders, Inv, Billing',
              color: '#eab308',
              size: 'large',
              showSpecs: true,
              isInteractive: true,
            },
            position: { x: 260, y: 110 },
          },
          {
            id: 'shared_db',
            type: 'db',
            data: {
              label: 'Shared DB',
              subLabel: 'Coupled Tables / Spaghetti Schemas',
              color: '#eab308',
              isInteractive: true,
            },
            position: { x: 550, y: 180 },
          },
        ];

        layoutEdges = [
          {
            id: 'e-client-monolith',
            source: 'client',
            target: 'monolith_app',
            type: 'packetEdge',
            style: { stroke: '#eab308' },
            data: { color: '#22d3ee', packets: [] },
          },
          {
            id: 'e-monolith-db',
            source: 'monolith_app',
            target: 'shared_db',
            type: 'packetEdge',
            style: { stroke: '#eab308' },
            data: { color: '#eab308', packets: [] },
          },
        ];
      } else {
        // Bounded Contexts mode
        layoutNodes = [
          {
            id: 'client',
            type: 'client',
            data: {
              label: 'Web Browser',
              subLabel: 'Submitting request',
              color: '#22d3ee',
              isInteractive: true,
            },
            position: { x: 40, y: 180 },
          },
          {
            id: 'order_service',
            type: 'service',
            data: {
              label: 'Order Microservice',
              subLabel: 'Ubiquitous: "Order/Customer"',
              color: '#3b82f6',
              isInteractive: true,
            },
            position: { x: 250, y: 70 },
          },
          {
            id: 'order_db',
            type: 'db',
            data: {
              label: 'Order DB',
              subLabel: 'Schema: Orders only',
              color: '#3b82f6',
              isInteractive: true,
            },
            position: { x: 480, y: 50 },
          },
          {
            id: 'inventory_service',
            type: 'service',
            data: {
              label: 'Inventory Service',
              subLabel: 'Ubiquitous: "SKU/Warehouse"',
              color: '#a855f7',
              isInteractive: true,
            },
            position: { x: 250, y: 270 },
          },
          {
            id: 'inventory_db',
            type: 'db',
            data: {
              label: 'Inventory DB',
              subLabel: 'Schema: SKU/Stock',
              color: '#a855f7',
              isInteractive: true,
            },
            position: { x: 480, y: 290 },
          },
        ];

        layoutEdges = [
          {
            id: 'e-client-order',
            source: 'client',
            target: 'order_service',
            type: 'packetEdge',
            style: { stroke: '#3b82f6' },
            data: { color: '#22d3ee', packets: [] },
          },
          {
            id: 'e-order-db',
            source: 'order_service',
            target: 'order_db',
            type: 'packetEdge',
            style: { stroke: '#3b82f6' },
            data: { color: '#3b82f6', packets: [] },
          },
          {
            id: 'e-client-inv',
            source: 'client',
            target: 'inventory_service',
            type: 'packetEdge',
            style: { stroke: '#a855f7' },
            data: { color: '#22d3ee', packets: [] },
          },
          {
            id: 'e-inv-db',
            source: 'inventory_service',
            target: 'inventory_db',
            type: 'packetEdge',
            style: { stroke: '#a855f7' },
            data: { color: '#a855f7', packets: [] },
          },
        ];
      }
    } else if (scenario === 'CONTEXT_MAPPING') {
      layoutNodes = [
        {
          id: 'client',
          type: 'client',
          data: {
            label: 'Client App',
            subLabel: 'Triggers Checkout',
            color: '#22d3ee',
            isInteractive: true,
          },
          position: { x: 30, y: 180 },
        },
        {
          id: 'order_context',
          type: 'service',
          data: {
            label: 'Order Context',
            subLabel: 'Aggregate Root: Order',
            color: '#3b82f6',
            isInteractive: true,
          },
          position: { x: 220, y: 160 },
        },
        {
          id: 'inventory_context',
          type: 'service',
          data: {
            label: 'Inventory Context',
            subLabel: `Stock Left: ${stockLevel}`,
            color: '#a855f7',
            isInteractive: true,
          },
          position: { x: 500, y: 50 },
        },
        {
          id: 'billing_context',
          type: 'service',
          data: {
            label: 'Billing Context',
            subLabel: `Revenue: $${billingTotal}`,
            color: '#ec4899',
            isInteractive: true,
          },
          position: { x: 500, y: 270 },
        },
      ];

      layoutEdges = [
        {
          id: 'e-client-order',
          source: 'client',
          target: 'order_context',
          type: 'packetEdge',
          style: { stroke: '#3b82f6' },
          data: { color: '#22d3ee', packets: [] },
        },
        {
          id: 'e-order-inv',
          source: 'order_context',
          target: 'inventory_context',
          type: 'packetEdge',
          style: { stroke: '#a855f7', strokeDasharray: '4 4' },
          data: { color: '#a855f7', packets: [] },
        },
        {
          id: 'e-order-bill',
          source: 'order_context',
          target: 'billing_context',
          type: 'packetEdge',
          style: { stroke: '#ec4899', strokeDasharray: '4 4' },
          data: { color: '#ec4899', packets: [] },
        },
      ];
    } else if (scenario === 'ACL_PATTERN') {
      layoutNodes = [
        {
          id: 'order_context',
          type: 'service',
          data: {
            label: 'Order Context',
            subLabel: 'Status: Modern Domain',
            color: '#3b82f6',
            isInteractive: true,
          },
          position: { x: 50, y: 160 },
        },
        {
          id: 'acl_node',
          type: 'proxy',
          data: {
            label: 'Anti-Corruption Layer',
            subLabel: 'Translation Adapter',
            color: '#10b981',
            size: 95,
            isInteractive: true,
          },
          position: { x: 300, y: 130 },
        },
        {
          id: 'legacy_mainframe',
          type: 'server',
          data: {
            label: 'Legacy Mainframe',
            subLabel: 'COBOL System / Flat Tables',
            color: '#eab308',
            isInteractive: true,
          },
          position: { x: 540, y: 140 },
        },
      ];

      layoutEdges = [
        {
          id: 'e-order-acl',
          source: 'order_context',
          target: 'acl_node',
          type: 'packetEdge',
          style: { stroke: '#10b981' },
          data: { color: '#3b82f6', packets: [] },
        },
        {
          id: 'e-acl-legacy',
          source: 'acl_node',
          target: 'legacy_mainframe',
          type: 'packetEdge',
          style: { stroke: '#eab308' },
          data: { color: '#eab308', packets: [] },
        },
      ];
    }

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, mode, stockLevel, billingTotal, setNodes, setEdges]);

  // Run the selected simulation scenario
  const handleRunSimulation = () => {
    if (isRunning) return;
    setIsRunning(true);

    if (scenario === 'MONOLITH_VS_DDD') {
      if (mode === 'MONOLITH') {
        addLog('Monolith Scenario: Client sending POST /orders request...', 'read');
        updateNodeData('client', { subLabel: 'Sending order...' });

        pushPacket(
          'e-client-monolith',
          '#22d3ee',
          false,
          () => {
            addLog(
              'Monolithic App received order request. Authenticating user, locking tables, processing payment, and saving.',
              'system'
            );
            updateNodeData('monolith_app', { subLabel: 'Processing (Heavy Lock) ⚙️' });

            pushPacket(
              'e-monolith-db',
              '#eab308',
              false,
              () => {
                addLog(
                  'Database: Order inserted, payment row inserted, stock decremented. High-risk cross-boundary JOIN committed.',
                  'write'
                );
                updateNodeData('shared_db', { subLabel: 'Tables Locked! commit transaction' });

                setTimeout(() => {
                  updateNodeData('shared_db', { subLabel: 'Idle' });
                  pushPacket(
                    'e-monolith-db',
                    '#eab308',
                    true,
                    () => {
                      updateNodeData('monolith_app', { subLabel: 'Formatting response' });

                      pushPacket(
                        'e-client-monolith',
                        '#22d3ee',
                        true,
                        () => {
                          addLog(
                            'Success! Order placed in 120ms (Spaghetti schema updated directly).',
                            'success'
                          );
                          updateNodeData('client', { subLabel: 'Order Completed' });
                          updateNodeData('monolith_app', {
                            subLabel: 'Handles Auth, Orders, Inv, Billing',
                          });
                          setIsRunning(false);
                        },
                        '200 OK'
                      );
                    },
                    'RESULT'
                  );
                }, 1000);
              },
              'INSERT/UPDATE'
            );
          },
          'POST /orders'
        );
      } else {
        // Bounded Contexts
        addLog('DDD Scenario: Client sending POST /orders request...', 'read');
        updateNodeData('client', { subLabel: 'Sending...' });

        // Trigger both in parallel or sequence
        pushPacket(
          'e-client-order',
          '#22d3ee',
          false,
          () => {
            addLog(
              'Order Bounded Context: Received request. Appending to isolated Order database schema.',
              'system'
            );
            updateNodeData('order_service', { subLabel: 'Writing Order...' });

            pushPacket(
              'e-order-db',
              '#3b82f6',
              false,
              () => {
                updateNodeData('order_db', { subLabel: 'Order Committed' });

                setTimeout(() => {
                  updateNodeData('order_db', { subLabel: 'Schema: Orders only' });
                  pushPacket(
                    'e-order-db',
                    '#3b82f6',
                    true,
                    () => {
                      updateNodeData('order_service', {
                        subLabel: 'Completed Order Context Write',
                      });

                      pushPacket(
                        'e-client-order',
                        '#3b82f6',
                        true,
                        () => {
                          addLog(
                            'Success! Order Context processed request safely inside isolated boundary.',
                            'success'
                          );
                          updateNodeData('client', { subLabel: 'Order Placed!' });
                          updateNodeData('order_service', {
                            subLabel: 'Ubiquitous: "Order/Customer"',
                          });
                          setIsRunning(false);
                        },
                        '201 Created'
                      );
                    },
                    'ORDER_ID: ' + orderCount
                  );
                }, 800);
              },
              'SAVE_ORDER'
            );
          },
          'POST /orders'
        );
      }
    } else if (scenario === 'CONTEXT_MAPPING') {
      if (stockLevel <= 0) {
        addLog('Simulation aborted: Inventory is out of stock!', 'error');
        setIsRunning(false);
        return;
      }

      addLog(
        `Event-Driven Domain Integration: Client checkout for order #${orderCount} (price: $49.00)`,
        'read'
      );
      updateNodeData('client', { subLabel: 'Checkout...' });

      // Client -> Order Context
      pushPacket(
        'e-client-order',
        '#22d3ee',
        false,
        () => {
          addLog('Order Context: Saved order with state = PLACED.', 'success');
          updateNodeData('order_context', {
            subLabel: `Saved Order #${orderCount} (State: PLACED)`,
          });

          // Order Context publishes "OrderPlaced" Domain Event asynchronously to other contexts
          addLog(
            `Order Context: Broadcasted Domain Event "OrderPlaced(ID: ${orderCount})" into the event backbone.`,
            'system'
          );

          // Broadcast packets in parallel
          pushPacket(
            'e-order-inv',
            '#a855f7',
            false,
            () => {
              addLog(
                "Inventory Context: Received 'OrderPlaced'. Translating to local SKU model to reserve stock.",
                'replicate'
              );
              setStockLevel((prev) => Math.max(0, prev - 1));
              updateNodeData('inventory_context', { subLabel: 'Stock Decremented (-1) ✅' });
              setTimeout(() => {
                updateNodeData('inventory_context', { subLabel: `Stock Left: ${stockLevel - 1}` });
              }, 1500);
            },
            'OrderPlaced'
          );

          pushPacket(
            'e-order-bill',
            '#ec4899',
            false,
            () => {
              addLog(
                "Billing Context: Received 'OrderPlaced'. Creating invoice and initiating payment authorization.",
                'replicate'
              );
              setBillingTotal((prev) => prev + 49);
              updateNodeData('billing_context', { subLabel: 'Payment Authorized (+$49) 💳' });
              setTimeout(() => {
                updateNodeData('billing_context', { subLabel: `Revenue: $${billingTotal + 49}` });
              }, 1500);
            },
            'OrderPlaced'
          );

          // Complete the client request instantly (Asynchronous Event integration makes client response fast!)
          pushPacket(
            'e-client-order',
            '#3b82f6',
            true,
            () => {
              addLog(
                'Success! Client received fast check-out confirmation. Other contexts are handling eventual consistency.',
                'success'
              );
              updateNodeData('client', { subLabel: `Order #${orderCount} Placed` });
              setOrderCounter((prev) => prev + 1);
              setIsRunning(false);
            },
            '202 Accepted'
          );
        },
        'POST /checkout'
      );
    } else if (scenario === 'ACL_PATTERN') {
      addLog('Modern Order Context needs legacy customer profile. Sending domain query...', 'read');
      updateNodeData('order_context', { subLabel: 'Requesting Customer v1.2' });

      // Order Context -> ACL
      pushPacket(
        'e-order-acl',
        '#3b82f6',
        false,
        () => {
          addLog(
            'Anti-Corruption Layer (ACL): Translating domain query: `GetCustomerInfo(id: 409)` into COBOL-friendly RPC call.',
            'system'
          );
          updateNodeData('acl_node', { subLabel: 'Translating -> Legacy' });

          // ACL -> Legacy Mainframe
          pushPacket(
            'e-acl-legacy',
            '#eab308',
            false,
            () => {
              addLog(
                'Legacy Mainframe: Executing raw SELECT query against flat CUST_MSTR ledger.',
                'system'
              );
              updateNodeData('legacy_mainframe', { subLabel: 'Querying CUST_MSTR Table...' });

              setTimeout(() => {
                updateNodeData('legacy_mainframe', { subLabel: 'COBOL Response Generated' });

                // Legacy Mainframe -> ACL (with flat raw schema)
                pushPacket(
                  'e-acl-legacy',
                  '#eab308',
                  true,
                  () => {
                    addLog(
                      "ACL: Received raw COBOL payload: { CUST_NM_V2: 'Jane Doe', ADDR_STR_TXT: '456 Cyber St', BL_FLG: 1 }",
                      'replicate'
                    );
                    updateNodeData('acl_node', {
                      subLabel: 'Translating Raw -> Clean Domain Model',
                    });

                    setTimeout(() => {
                      addLog(
                        "ACL: Translating payload to unified Domain Model: { id: 409, name: 'Jane Doe', address: '456 Cyber St', isEligible: true }",
                        'success'
                      );
                      updateNodeData('acl_node', { subLabel: 'Adaptation Complete ✨' });

                      // ACL -> Order Context (with clean domain model)
                      pushPacket(
                        'e-order-acl',
                        '#10b981',
                        true,
                        () => {
                          addLog(
                            'Success! Order Context received clean modern object, completely insulated from legacy spaghetti code.',
                            'success'
                          );
                          updateNodeData('order_context', {
                            subLabel: 'Customer: Jane Doe (Insulated!)',
                          });
                          updateNodeData('acl_node', { subLabel: 'Translation Adapter' });
                          updateNodeData('legacy_mainframe', {
                            subLabel: 'COBOL System / Flat Tables',
                          });
                          setIsRunning(false);
                        },
                        'Customer(id: 409)'
                      );
                    }, 1200);
                  },
                  'RAW_DATA'
                );
              }, 800);
            },
            'RPC:GET_CUST'
          );
        },
        'GetCustomerInfo'
      );
    }
  };

  const handleReset = () => {
    packetsRef.current = [];
    setStockLevel(10);
    setBillingTotal(0);
    setOrderCounter(1);
    setIsRunning(false);
    addLog('Simulator reset. Choose scenario to simulate.', 'system');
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
            Bounded Contexts Legand
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-blue-500 rounded-full inline-block" />
            <span className="text-slate-300">Order Context Boundary (Ubiquitous Language A)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-purple-500 rounded-full inline-block" />
            <span className="text-slate-300">
              Inventory Context Boundary (Ubiquitous Language B)
            </span>
          </div>
          {scenario === 'CONTEXT_MAPPING' && (
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-pink-500 rounded-full inline-block" />
              <span className="text-slate-300">
                Billing Context Boundary (Ubiquitous Language C)
              </span>
            </div>
          )}
          {scenario === 'ACL_PATTERN' && (
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block" />
              <span className="text-emerald-400">Anti-Corruption Translation Shield (ACL)</span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Bounded Contexts
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: DOMAIN-DRIVEN DESIGN (DDD)
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          In complex enterprise architectures, monolithic models fall apart because terms mean
          different things to different divisions. <strong>Domain-Driven Design (DDD)</strong>{' '}
          solves this by defining strict <strong>Bounded Contexts</strong>, where each context has
          its own isolated <strong>Ubiquitous Language</strong>, data stores, and services.
          Inter-context communication is explicitly mapped.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select DDD Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'MONOLITH_VS_DDD', label: 'Monolith vs Bounded' },
                { id: 'CONTEXT_MAPPING', label: 'Context Mapping' },
                { id: 'ACL_PATTERN', label: 'ACL (Legacy)' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'MONOLITH_VS_DDD' ? 'Monolith vs Bounded Contexts' : tab === 'CONTEXT_MAPPING' ? 'Context Mapping & Domain Events' : 'Anti-Corruption Layer Pattern'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'MONOLITH_VS_DDD' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
                Boundary Selection
              </h4>
              <p className="text-[11px] text-slate-400 mb-3">
                Contrast a highly coupled Monolith sharing a single DB versus decoupled Bounded
                Contexts containing isolated models.
              </p>
              <ClientTabs
                tabs={[
                  { id: 'MONOLITH', label: 'Monolithic Shared DB' },
                  { id: 'BOUNDED_CONTEXTS', label: 'DDD Bounded Contexts' },
                ]}
                activeTab={mode}
                onTabChange={(m) => !isRunning && setMode(m)}
              />
            </div>
          )}

          {scenario === 'CONTEXT_MAPPING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Event Integration State
              </h4>
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="bg-slate-950 p-2 rounded border border-slate-800">
                  <span className="text-slate-500 text-[10px] block uppercase">
                    Inventory Stock
                  </span>
                  <span className="text-purple-400 font-bold text-sm">{stockLevel} items</span>
                </div>
                <div className="bg-slate-950 p-2 rounded border border-slate-800">
                  <span className="text-slate-500 text-[10px] block uppercase">Billing Income</span>
                  <span className="text-pink-400 font-bold text-sm">${billingTotal}.00</span>
                </div>
              </div>
            </div>
          )}

          {scenario === 'ACL_PATTERN' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-1 uppercase tracking-wide">
                The Anti-Corruption Shield
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                The <strong>Anti-Corruption Layer (ACL)</strong> translates request payloads on the
                fly, ensuring modern domain logic is not polluted by archaic database schemas or
                deprecated mainframe protocols.
              </p>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Simulation Controls
            </h4>
            <div className="flex gap-2">
              <button
                onClick={handleRunSimulation}
                disabled={isRunning}
                className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-all cursor-pointer"
              >
                <Send size={14} /> Run Simulation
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
        <div className="flex-1 min-h-[180px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-52" />
        </div>
      </div>
    </div>
  );
}
