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
  Sliders,
  Server,
  Cpu,
  Database,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react';

export default function SagaOrchestrationLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'SAGA_SUCCESS' | 'SAGA_COMPENSATE_PAYMENT' | 'SAGA_COMPENSATE_INVENTORY'
  const [scenario, setScenario] = useState('SAGA_SUCCESS');
  const [isRunning, setIsRunning] = useState(false);

  // Participant States
  const [orderState, setOrderState] = useState('EMPTY'); // 'EMPTY' | 'PENDING' | 'CONFIRMED' | 'CANCELLED'
  const [paymentState, setPaymentState] = useState('UNPAID'); // 'UNPAID' | 'PAID' | 'REFUNDED' | 'FAILED'
  const [inventoryState, setInventoryState] = useState('IN_STOCK'); // 'IN_STOCK' | 'RESERVED' | 'RESTORED' | 'OUT_OF_STOCK'

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Saga Orchestration engine active. Central coordinator waiting for client orders.',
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
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Web Checkout Client',
          subLabel: 'Triggering Order Checkout',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 40, y: 190 },
      },
      // Central Saga Orchestrator Coordinator
      {
        id: 'orchestrator',
        type: 'proxy',
        data: {
          label: 'Saga Orchestrator',
          subLabel: isRunning ? '⚡ Managing Workflow... ⚙️' : 'Status: Listening 💤',
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Participant microservices
      {
        id: 'order_service',
        type: 'server',
        data: {
          label: 'Order Service',
          subLabel: `State: [${orderState}]`,
          color:
            orderState === 'CONFIRMED'
              ? '#10b981'
              : orderState === 'CANCELLED'
                ? '#f43f5e'
                : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 50 },
      },
      {
        id: 'payment_service',
        type: 'server',
        data: {
          label: 'Payment Service',
          subLabel: `State: [${paymentState}]`,
          color:
            paymentState === 'PAID' ? '#10b981' : paymentState === 'FAILED' ? '#f43f5e' : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 190 },
      },
      {
        id: 'inventory_service',
        type: 'server',
        data: {
          label: 'Inventory Service',
          subLabel: `State: [${inventoryState}]`,
          color:
            inventoryState === 'RESERVED'
              ? '#10b981'
              : inventoryState === 'OUT_OF_STOCK'
                ? '#f43f5e'
                : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 330 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-orch',
        source: 'client_app',
        target: 'orchestrator',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-orch-order',
        source: 'orchestrator',
        target: 'order_service',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },
      {
        id: 'e-orch-payment',
        source: 'orchestrator',
        target: 'payment_service',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },
      {
        id: 'e-orch-inventory',
        source: 'orchestrator',
        target: 'inventory_service',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [orderState, paymentState, inventoryState, isRunning, setNodes, setEdges]);

  // Execute Saga Orchestration Transaction Flow
  const handleCheckoutSaga = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog('[Client] Initiated POST /orders checkout request.', 'read');
    updateNodeData('client_app', { subLabel: 'Submitting...' });

    // Client -> Orchestrator
    pushPacket('e-client-orch', '#22d3ee', false, () => {
      addLog(
        '[Orchestrator] Core Saga workflow started. Step 1: Request Order Service to create order.',
        'system'
      );
      updateNodeData('orchestrator', { subLabel: '1. CreateOrder (pending)' });

      // Step 1: Orchestrator -> Order Service (Create Pending Order)
      pushPacket(
        'e-orch-order',
        '#10b981',
        false,
        () => {
          setOrderState('PENDING');
          addLog('[Order Service] Created pending order record #109 (unpaid).', 'success');

          // Order Service -> Orchestrator response
          pushPacket('e-orch-order', '#10b981', true, () => {
            addLog(
              '[Orchestrator] Step 1 successful. Step 2: Request Payment Service to process payment.',
              'system'
            );
            updateNodeData('orchestrator', { subLabel: '2. ProcessPayment ($49)' });

            if (scenario === 'SAGA_COMPENSATE_PAYMENT') {
              // Payment Failure Path
              setTimeout(() => {
                pushPacket(
                  'e-orch-payment',
                  '#10b981',
                  false,
                  () => {
                    setPaymentState('FAILED');
                    addLog(
                      '❌ [Payment Service] Payment failed: Insufficient funds ($0.00 balance).',
                      'error'
                    );

                    pushPacket('e-orch-payment', '#f43f5e', true, () => {
                      addLog(
                        '[Orchestrator] Step 2 FAILED! Initiating compensating rollback transaction...',
                        'error'
                      );
                      updateNodeData('orchestrator', {
                        subLabel: '⚠️ Failure! Compensating... ⚠️',
                      });

                      // Compensate: Orchestrator -> Order Service (Cancel Order)
                      pushPacket(
                        'e-orch-order',
                        '#f43f5e',
                        false,
                        () => {
                          setOrderState('CANCELLED');
                          addLog(
                            '[Order Service] Compensation: Cancelled order #109 safely.',
                            'success'
                          );

                          pushPacket('e-orch-order', '#10b981', true, () => {
                            addLog(
                              '[Orchestrator] Saga compensating rollback successfully executed. Transaction aborted.',
                              'error'
                            );

                            pushPacket(
                              'e-client-orch',
                              '#f43f5e',
                              true,
                              () => {
                                updateNodeData('client_app', { subLabel: 'Checkout Failed' });
                                setIsRunning(false);
                              },
                              '400 PAYMENT_FAILED'
                            );
                          });
                        },
                        'CANCEL_ORDER'
                      );
                    });
                  },
                  'AUTHORIZE_CARD'
                );
              }, 800);
              return;
            }

            // Happy Path for Payment
            pushPacket(
              'e-orch-payment',
              '#10b981',
              false,
              () => {
                setPaymentState('PAID');
                addLog(
                  '[Payment Service] Payment authorized successfully. Charged $49.00.',
                  'success'
                );

                pushPacket('e-orch-payment', '#10b981', true, () => {
                  addLog(
                    '[Orchestrator] Step 2 successful. Step 3: Request Inventory Service to reserve stock.',
                    'system'
                  );
                  updateNodeData('orchestrator', { subLabel: '3. ReserveStock (1x)' });

                  if (scenario === 'SAGA_COMPENSATE_INVENTORY') {
                    // Inventory Out Of Stock Path
                    pushPacket(
                      'e-orch-inventory',
                      '#10b981',
                      false,
                      () => {
                        setInventoryState('OUT_OF_STOCK');
                        addLog(
                          '❌ [Inventory Service] Reservation failed: Item is out of stock.',
                          'error'
                        );

                        pushPacket('e-orch-inventory', '#f43f5e', true, () => {
                          addLog(
                            '[Orchestrator] Step 3 FAILED! Initiating cascading compensating rollbacks...',
                            'error'
                          );
                          updateNodeData('orchestrator', {
                            subLabel: '⚠️ Failure! Rolling back Payment... ⚠️',
                          });

                          // Rollback Step 1: Refund Payment
                          pushPacket(
                            'e-orch-payment',
                            '#f43f5e',
                            false,
                            () => {
                              setPaymentState('REFUNDED');
                              addLog(
                                '[Payment Service] Compensation: Refunded $49.00 payment.',
                                'success'
                              );

                              pushPacket('e-orch-payment', '#10b981', true, () => {
                                updateNodeData('orchestrator', {
                                  subLabel: '⚠️ Rolling back Order... ⚠️',
                                });

                                // Rollback Step 2: Cancel Order
                                pushPacket(
                                  'e-orch-order',
                                  '#f43f5e',
                                  false,
                                  () => {
                                    setOrderState('CANCELLED');
                                    addLog(
                                      '[Order Service] Compensation: Cancelled order #109 safely.',
                                      'success'
                                    );

                                    pushPacket('e-orch-order', '#10b981', true, () => {
                                      addLog(
                                        '[Orchestrator] Saga cascading rollback completed. System state consistent.',
                                        'error'
                                      );

                                      pushPacket(
                                        'e-client-orch',
                                        '#f43f5e',
                                        true,
                                        () => {
                                          updateNodeData('client_app', {
                                            subLabel: 'Checkout Failed',
                                          });
                                          setIsRunning(false);
                                        },
                                        '400 OUT_OF_STOCK'
                                      );
                                    });
                                  },
                                  'CANCEL_ORDER'
                                );
                              });
                            },
                            'REFUND_CARD'
                          );
                        });
                      },
                      'RESERVE_1x'
                    );
                    return;
                  }

                  // Step 3 Happy Path: Reserve Stock
                  pushPacket(
                    'e-orch-inventory',
                    '#10b981',
                    false,
                    () => {
                      setInventoryState('RESERVED');
                      addLog('[Inventory Service] Reserved 1x item in stock.', 'success');

                      pushPacket('e-orch-inventory', '#10b981', true, () => {
                        addLog(
                          '[Orchestrator] Step 3 successful. Step 4: Request Order Service to confirm order.',
                          'system'
                        );
                        updateNodeData('orchestrator', { subLabel: '4. ConfirmOrder' });

                        // Step 4: Confirm Order
                        pushPacket(
                          'e-orch-order',
                          '#10b981',
                          false,
                          () => {
                            setOrderState('CONFIRMED');
                            addLog(
                              '[Order Service] Order status committed to CONFIRMED. Transaction complete.',
                              'success'
                            );

                            pushPacket('e-orch-order', '#10b981', true, () => {
                              addLog(
                                '[Orchestrator] Saga transaction committed successfully across all microservices!',
                                'success'
                              );

                              pushPacket(
                                'e-client-orch',
                                '#10b981',
                                true,
                                () => {
                                  updateNodeData('client_app', { subLabel: 'Checkout Complete!' });
                                  setIsRunning(false);
                                },
                                '201 Created'
                              );
                            });
                          },
                          'CONFIRM_ORDER'
                        );
                      });
                    },
                    'RESERVE_1x'
                  );
                });
              },
              'AUTHORIZE_CARD'
            );
          });
        },
        'CREATE_ORDER'
      );
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setOrderState('EMPTY');
    setPaymentState('UNPAID');
    setInventoryState('IN_STOCK');
    setIsRunning(false);
    addLog('Saga Orchestration state reset.', 'system');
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
            Saga Orchestration
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block" />
            <span className="text-slate-300">Central Orchestrator (Coordinates flow)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">Isolated Microservice (Saga Participant)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Saga Orchestrator
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: CENTRALIZED SAGA TRANSACTION COORDINATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Distributed transactions cannot use standard database locks across networks (which
          violates microservice autonomy). The <strong>Saga Orchestration Pattern</strong> solves
          this by using a centralized <strong>Orchestrator</strong> that commands participants
          sequentially. If a step fails, the orchestrator triggers{' '}
          <strong>compensating rollback transactions</strong> in reverse order to restore
          consistency.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Saga Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'SAGA_SUCCESS', label: 'Happy Path' },
                { id: 'SAGA_COMPENSATE_PAYMENT', label: 'Payment Fail' },
                { id: 'SAGA_COMPENSATE_INVENTORY', label: 'Inventory Fail' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched Saga scenario to: ${tab === 'SAGA_SUCCESS' ? 'Success (Happy Path)' : tab === 'SAGA_COMPENSATE_PAYMENT' ? 'Payment failure (1-step compensation)' : 'Inventory failure (multi-step cascading compensation)'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Saga Execution Diagnostics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Order Service state:</span>
                <span
                  className={`font-bold ${orderState === 'CONFIRMED' ? 'text-emerald-400' : orderState === 'CANCELLED' ? 'text-rose-500' : 'text-blue-400'}`}
                >
                  {orderState}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Service state:</span>
                <span
                  className={`font-bold ${paymentState === 'PAID' ? 'text-emerald-400' : paymentState === 'FAILED' ? 'text-rose-500' : 'text-blue-400'}`}
                >
                  {paymentState}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Inventory Service state:</span>
                <span
                  className={`font-bold ${inventoryState === 'RESERVED' ? 'text-emerald-400' : inventoryState === 'OUT_OF_STOCK' ? 'text-rose-500' : 'text-blue-400'}`}
                >
                  {inventoryState}
                </span>
              </div>
            </div>

            <button
              onClick={handleCheckoutSaga}
              disabled={isRunning}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Execute Orchestration Saga
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              disabled={isRunning}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Saga State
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
