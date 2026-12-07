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

export default function SagaChoreographyLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'CHOREO_SUCCESS' | 'CHOREO_COMPENSATE_PAYMENT' | 'CHOREO_COMPENSATE_INVENTORY'
  const [scenario, setScenario] = useState('CHOREO_SUCCESS');
  const [isRunning, setIsRunning] = useState(false);

  // Participant States
  const [orderState, setOrderState] = useState('EMPTY'); // 'EMPTY' | 'PENDING' | 'CONFIRMED' | 'CANCELLED'
  const [paymentState, setPaymentState] = useState('UNPAID'); // 'UNPAID' | 'PAID' | 'REFUNDED' | 'FAILED'
  const [inventoryState, setInventoryState] = useState('IN_STOCK'); // 'IN_STOCK' | 'RESERVED' | 'RESTORED' | 'OUT_OF_STOCK'

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Saga Choreography engine online. Participant services listening on Event Bus topics.',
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
          label: 'User Browser',
          subLabel: 'Checkout submitter',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Order Service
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
        position: { x: 230, y: 50 },
      },
      // Decentralized Message Event Broker (Kafka)
      {
        id: 'event_broker',
        type: 'proxy',
        data: {
          label: 'Apache Kafka Broker',
          subLabel: 'Saga Event Bus',
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 420, y: 190 },
      },
      // Payment Service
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
        position: { x: 610, y: 310 },
      },
      // Inventory Service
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
        position: { x: 610, y: 50 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-order',
        source: 'client_app',
        target: 'order_service',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      // Order Service <-> Broker
      {
        id: 'e-order-broker',
        source: 'order_service',
        target: 'event_broker',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },

      // Broker <-> Payment Service
      {
        id: 'e-broker-payment',
        source: 'event_broker',
        target: 'payment_service',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },

      // Broker <-> Inventory Service
      {
        id: 'e-broker-inventory',
        source: 'event_broker',
        target: 'inventory_service',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [orderState, paymentState, inventoryState, setNodes, setEdges]);

  // Execute Saga Choreography Transaction Reactive Flow
  const handleChoreographySaga = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog('[Client] Submitted POST /orders checkout trigger.', 'read');
    updateNodeData('client_app', { subLabel: 'Checkout submitted...' });

    // 1. Client -> Order Service
    pushPacket('e-client-order', '#22d3ee', false, () => {
      setOrderState('PENDING');
      addLog(
        "[Order Service] Created pending order locally. Publishing 'OrderCreated' event.",
        'success'
      );
      updateNodeData('order_service', { subLabel: 'Saved pending order' });

      // 2. Order Service -> Broker (Publish OrderCreated)
      pushPacket(
        'e-order-broker',
        '#3b82f6',
        false,
        () => {
          addLog(
            "[Event Bus] Topic 'orders': Appended event 'OrderCreated' (ID: #109). Broadcasting to subscribers.",
            'system'
          );

          // 3. Broker -> Payment Service (Subscribed to OrderCreated)
          pushPacket('e-broker-payment', '#a855f7', false, () => {
            addLog(
              "[Payment Service] Detected 'OrderCreated'. Charging customer card balance ($49.00)...",
              'system'
            );
            updateNodeData('payment_service', { subLabel: 'Processing payment...' });

            if (scenario === 'CHOREO_COMPENSATE_PAYMENT') {
              // Payment failure path
              setTimeout(() => {
                setPaymentState('FAILED');
                addLog(
                  "❌ [Payment Service] Transaction Failed: Insufficient funds. Publishing 'PaymentFailed' event.",
                  'error'
                );

                // Payment -> Broker (Publish PaymentFailed)
                pushPacket(
                  'e-broker-payment',
                  '#f43f5e',
                  true,
                  () => {
                    addLog(
                      "[Event Bus] Topic 'payments': Appended 'PaymentFailed'. Fanout broadcasting to subscribers.",
                      'system'
                    );

                    // Broker -> Order Service (Subscribed to PaymentFailed)
                    pushPacket('e-order-broker', '#f43f5e', true, () => {
                      setOrderState('CANCELLED');
                      addLog(
                        "[Order Service] Detected 'PaymentFailed'. Compensation: Cancelled local order #109 safely.",
                        'success'
                      );
                      updateNodeData('order_service', { subLabel: 'Order CANCELLED' });

                      // Confirm back to client
                      pushPacket(
                        'e-client-order',
                        '#f43f5e',
                        true,
                        () => {
                          updateNodeData('client_app', { subLabel: 'Checkout Aborted' });
                          setIsRunning(false);
                        },
                        '400 PAY_FAIL'
                      );
                    });
                  },
                  'PAY_FAILED'
                );
              }, 1000);
              return;
            }

            // Payment Success Path
            setTimeout(() => {
              setPaymentState('PAID');
              addLog(
                "[Payment Service] Charged successfully! Publishing 'PaymentProcessed' event.",
                'success'
              );
              updateNodeData('payment_service', { subLabel: 'Payment PAID' });

              // Payment -> Broker (Publish PaymentProcessed)
              pushPacket(
                'e-broker-payment',
                '#10b981',
                true,
                () => {
                  addLog(
                    "[Event Bus] Topic 'payments': Appended 'PaymentProcessed'. Broadcasting to subscribers.",
                    'system'
                  );

                  // Broker -> Inventory Service (Subscribed to PaymentProcessed)
                  pushPacket('e-broker-inventory', '#6366f1', false, () => {
                    addLog(
                      "[Inventory Service] Detected 'PaymentProcessed'. Reserving 1x stock item...",
                      'system'
                    );
                    updateNodeData('inventory_service', { subLabel: 'Reserving stock...' });

                    if (scenario === 'CHOREO_COMPENSATE_INVENTORY') {
                      // Inventory Out Of Stock Path
                      setTimeout(() => {
                        setInventoryState('OUT_OF_STOCK');
                        addLog(
                          "❌ [Inventory Service] Reservation Failed: Item out of stock. Publishing 'StockReservationFailed' event.",
                          'error'
                        );
                        updateNodeData('inventory_service', { subLabel: 'Stock OUT_OF_STOCK' });

                        // Inventory -> Broker (Publish StockReservationFailed)
                        pushPacket(
                          'e-broker-inventory',
                          '#f43f5e',
                          true,
                          () => {
                            addLog(
                              "[Event Bus] Topic 'inventory': Appended 'StockReservationFailed'. Broadcasting parallel compensations.",
                              'system'
                            );

                            // Parallel Compensations: Broker -> Payment Service & Order Service
                            // 1. Broker -> Payment Service (Compensate: Refund card)
                            pushPacket(
                              'e-broker-payment',
                              '#f43f5e',
                              false,
                              () => {
                                setPaymentState('REFUNDED');
                                addLog(
                                  "[Payment Service] Detected 'StockReservationFailed'. Compensation: Refunding $49.00.",
                                  'success'
                                );
                                updateNodeData('payment_service', { subLabel: 'Refunded PAID' });
                              },
                              'REFUND_CARD'
                            );

                            // 2. Broker -> Order Service (Compensate: Cancel Order)
                            pushPacket('e-order-broker', '#f43f5e', true, () => {
                              setOrderState('CANCELLED');
                              addLog(
                                "[Order Service] Detected 'StockReservationFailed'. Compensation: Cancelling order.",
                                'success'
                              );
                              updateNodeData('order_service', { subLabel: 'Order CANCELLED' });

                              // Return back failure
                              pushPacket(
                                'e-client-order',
                                '#f43f5e',
                                true,
                                () => {
                                  updateNodeData('client_app', { subLabel: 'Checkout Failed' });
                                  setIsRunning(false);
                                },
                                '400 NO_STOCK'
                              );
                            });
                          },
                          'STOCK_FAILED'
                        );
                      }, 1000);
                      return;
                    }

                    // Inventory Success
                    setTimeout(() => {
                      setInventoryState('RESERVED');
                      addLog(
                        "[Inventory Service] Reserved 1x item. Publishing 'StockReserved' event.",
                        'success'
                      );
                      updateNodeData('inventory_service', { subLabel: 'Stock RESERVED' });

                      // Inventory -> Broker (Publish StockReserved)
                      pushPacket(
                        'e-broker-inventory',
                        '#10b981',
                        true,
                        () => {
                          addLog(
                            "[Event Bus] Topic 'inventory': Appended 'StockReserved'. Broadcasting to subscribers.",
                            'system'
                          );

                          // Broker -> Order Service (Subscribed to StockReserved)
                          pushPacket('e-order-broker', '#10b981', true, () => {
                            setOrderState('CONFIRMED');
                            addLog(
                              "[Order Service] Detected 'StockReserved'. Local order status committed to CONFIRMED.",
                              'success'
                            );
                            updateNodeData('order_service', { subLabel: 'Order CONFIRMED' });

                            // Reply success back to client
                            pushPacket(
                              'e-client-order',
                              '#10b981',
                              true,
                              () => {
                                updateNodeData('client_app', { subLabel: 'Checkout Successful!' });
                                setIsRunning(false);
                              },
                              '201 Created'
                            );
                          });
                        },
                        'STOCK_RESERVED'
                      );
                    }, 1000);
                  });
                },
                'PAY_PROCESSED'
              );
            }, 1000);
          });
        },
        'ORDER_CREATED'
      );
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setOrderState('EMPTY');
    setPaymentState('UNPAID');
    setInventoryState('IN_STOCK');
    setIsRunning(false);
    addLog('Saga Choreography state reset.', 'system');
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
            Saga Choreography
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-emerald-400 font-bold">
              Pub/Sub Broker Event Bus (Loose Coupling)
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <span>Decentralized: Nodes trigger dynamically on event topics</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Activity className="text-[var(--sb-accent-ink)]" size={24} /> Saga Choreography
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: DECENTRALIZED REACTIVE TRANSACTION CHAIN
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Centralized orchestrators introduce a single point of dependency. The{' '}
          <strong>Saga Choreography Pattern</strong> solves this by using decentralized reactive
          integration. Participants publish and subscribe to topics on a central{' '}
          <strong>Event Bus (Kafka/RabbitMQ)</strong>, triggering local transactions or parallel
          compensations entirely reactively.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Choreography Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'CHOREO_SUCCESS', label: 'Reactive Success' },
                { id: 'CHOREO_COMPENSATE_PAYMENT', label: 'Payment Fail' },
                { id: 'CHOREO_COMPENSATE_INVENTORY', label: 'Inventory Fail' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched Choreography scenario to: ${tab === 'CHOREO_SUCCESS' ? 'Decentralized Success' : tab === 'CHOREO_COMPENSATE_PAYMENT' ? 'Payment failure (Single compensation)' : 'Inventory failure (Parallel compensations)'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Choreography Execution Diagnostics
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
              onClick={handleChoreographySaga}
              disabled={isRunning}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Execute Choreography Saga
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
