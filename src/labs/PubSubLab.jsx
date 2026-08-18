import React, { useCallback, useState, useRef, useEffect, useMemo } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import LabControlPanel from '../components/LabControlPanel';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Mail,
  Play,
  Pause,
  RefreshCw,
  Layers,
  Radio,
  Share2,
  HelpCircle,
  Server,
  CheckSquare,
  Square,
} from 'lucide-react';

export default function PubSubLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tabs: 'FAN_OUT' | 'EXTENSIBILITY'
  const [scenario, setScenario] = useState('FAN_OUT');
  const [isSending, setIsSending] = useState(false);

  // Dynamic Subscription States: SubscriberId -> Array of TopicIds
  const [subscriptions, setSubscriptions] = useState({
    sub_email: ['topic_orders', 'topic_auth'],
    sub_analytics: ['topic_orders'],
    sub_inventory: ['topic_orders'],
  });

  // Data count received by each subscriber
  const [subscriberCounts, setSubscriberCounts] = useState({
    sub_email: 0,
    sub_analytics: 0,
    sub_inventory: 0,
  });

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Pub/Sub Message Broker active. Publishers decoupled from Subscribers.',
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

  // Push packets onto canvas edges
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

  // Animation Loop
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

  // Synchronize React Flow nodes with state
  useEffect(() => {
    const layoutNodes = [
      // Publishers
      {
        id: 'pub_order',
        type: 'client',
        data: {
          label: 'Order Service',
          subLabel: 'Event Publisher',
          color: '#0ff',
          isInteractive: true,
        },
        position: { x: 50, y: 120 },
      },
      {
        id: 'pub_auth',
        type: 'client',
        data: {
          label: 'Auth Service',
          subLabel: 'Event Publisher',
          color: '#0ff',
          isInteractive: true,
        },
        position: { x: 50, y: 320 },
      },

      // Message Broker Topics (Proxy type)
      {
        id: 'topic_orders',
        type: 'proxy',
        data: {
          label: 'Topic: "orders"',
          subLabel: 'Broadcast Event Channel',
          color: '#10b981',
          size: 110,
          isInteractive: true,
        },
        position: { x: 300, y: 110 },
      },
      {
        id: 'topic_auth',
        type: 'proxy',
        data: {
          label: 'Topic: "auth"',
          subLabel: 'Broadcast Event Channel',
          color: '#10b981',
          size: 110,
          isInteractive: true,
        },
        position: { x: 300, y: 310 },
      },

      // Subscribers (Server type)
      {
        id: 'sub_email',
        type: 'server',
        data: {
          label: 'Email Service',
          subLabel: `Processed: ${subscriberCounts.sub_email} events`,
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 600, y: 80 },
      },
      {
        id: 'sub_analytics',
        type: 'server',
        data: {
          label: 'Analytics Service',
          subLabel: `Processed: ${subscriberCounts.sub_analytics} events`,
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 600, y: 220 },
      },
      {
        id: 'sub_inventory',
        type: 'server',
        data: {
          label: 'Inventory Service',
          subLabel: `Processed: ${subscriberCounts.sub_inventory} events`,
          color: '#f97316',
          isInteractive: true,
        },
        position: { x: 600, y: 360 },
      },
    ];

    setNodes(layoutNodes);
  }, [subscriberCounts, setNodes]);

  // Synchronize React Flow edges (dim edge if subscription is inactive!)
  useEffect(() => {
    const isSub = (subId, topicId) => subscriptions[subId]?.includes(topicId);

    const baseEdges = [
      // Publishers -> Topics
      {
        id: 'e-puborder-orders',
        source: 'pub_order',
        target: 'topic_orders',
        type: 'packetEdge',
        data: { color: '#0ff', packets: [] },
      },
      {
        id: 'e-pubauth-auth',
        source: 'pub_auth',
        target: 'topic_auth',
        type: 'packetEdge',
        data: { color: '#0ff', packets: [] },
      },

      // Topic "orders" -> Subscribers
      {
        id: 'e-orders-email',
        source: 'topic_orders',
        target: 'sub_email',
        type: 'packetEdge',
        style: {
          opacity: isSub('sub_email', 'topic_orders') ? 1 : 0.1,
          strokeDasharray: isSub('sub_email', 'topic_orders') ? undefined : '5 5',
        },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-orders-analytics',
        source: 'topic_orders',
        target: 'sub_analytics',
        type: 'packetEdge',
        style: {
          opacity: isSub('sub_analytics', 'topic_orders') ? 1 : 0.1,
          strokeDasharray: isSub('sub_analytics', 'topic_orders') ? undefined : '5 5',
        },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-orders-inventory',
        source: 'topic_orders',
        target: 'sub_inventory',
        type: 'packetEdge',
        style: {
          opacity: isSub('sub_inventory', 'topic_orders') ? 1 : 0.1,
          strokeDasharray: isSub('sub_inventory', 'topic_orders') ? undefined : '5 5',
        },
        data: { color: '#f97316', packets: [] },
      },

      // Topic "auth" -> Subscribers
      {
        id: 'e-auth-email',
        source: 'topic_auth',
        target: 'sub_email',
        type: 'packetEdge',
        style: {
          opacity: isSub('sub_email', 'topic_auth') ? 1 : 0.1,
          strokeDasharray: isSub('sub_email', 'topic_auth') ? undefined : '5 5',
        },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-auth-analytics',
        source: 'topic_auth',
        target: 'sub_analytics',
        type: 'packetEdge',
        style: {
          opacity: isSub('sub_analytics', 'topic_auth') ? 1 : 0.1,
          strokeDasharray: isSub('sub_analytics', 'topic_auth') ? undefined : '5 5',
        },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-auth-inventory',
        source: 'topic_auth',
        target: 'sub_inventory',
        type: 'packetEdge',
        style: {
          opacity: isSub('sub_inventory', 'topic_auth') ? 1 : 0.1,
          strokeDasharray: isSub('sub_inventory', 'topic_auth') ? undefined : '5 5',
        },
        data: { color: '#f97316', packets: [] },
      },
    ];

    setEdges(baseEdges);
  }, [subscriptions, setEdges]);

  // Handle Event Publishing
  const publishEvent = (topicId) => {
    if (isSending) return;
    setIsSending(true);

    const isOrders = topicId === 'topic_orders';
    const publisherId = isOrders ? 'pub_order' : 'pub_auth';
    const edgeId = isOrders ? 'e-puborder-orders' : 'e-pubauth-auth';
    const eventName = isOrders ? 'Order_Created' : 'User_Signed_Up';
    const topicLabel = isOrders ? 'orders' : 'auth';

    addLog(
      `Publisher [${isOrders ? 'Order Service' : 'Auth Service'}] publishing event "${eventName}" to Topic [${topicLabel}].`,
      'write'
    );

    // 1. Publisher -> Topic Node
    pushPacket(
      edgeId,
      '#0ff',
      false,
      () => {
        // Identify active subscribers for this topic
        const activeSubscribers = Object.keys(subscriptions).filter((subId) =>
          subscriptions[subId].includes(topicId)
        );

        if (activeSubscribers.length === 0) {
          addLog(
            `[Topic: ${topicLabel}] Event "${eventName}" dropped. Zero active subscriptions found.`,
            'system'
          );
          setIsSending(false);
          return;
        }

        addLog(
          `[Topic: ${topicLabel}] Fan-out broadcasting event "${eventName}" to ${activeSubscribers.length} active subscribers: ${activeSubscribers.map((s) => (s === 'sub_email' ? 'Email' : s === 'sub_analytics' ? 'Analytics' : 'Inventory')).join(', ')}.`,
          'replicate'
        );

        let completedCount = 0;

        // 2. Topic Node -> Subscribers (Simultaneous fan-out broadcast!)
        activeSubscribers.forEach((subId) => {
          const subscriberEdgeId = `e-${isOrders ? 'orders' : 'auth'}-${subId === 'sub_email' ? 'email' : subId === 'sub_analytics' ? 'analytics' : 'inventory'}`;
          const packetColor =
            subId === 'sub_email' ? '#3b82f6' : subId === 'sub_analytics' ? '#a855f7' : '#f97316';

          pushPacket(
            subscriberEdgeId,
            packetColor,
            false,
            () => {
              // Increment event count on arrival
              setSubscriberCounts((prev) => ({
                ...prev,
                [subId]: prev[subId] + 1,
              }));

              const subLabel =
                subId === 'sub_email'
                  ? 'Email Service'
                  : subId === 'sub_analytics'
                    ? 'Analytics Service'
                    : 'Inventory Service';
              addLog(
                `[${subLabel}] Received broadcast event "${eventName}". Executed asynchronous processing logic.`,
                'success'
              );

              completedCount++;
              if (completedCount === activeSubscribers.length) {
                setIsSending(false);
              }
            },
            eventName,
            0.025
          );
        });
      },
      eventName,
      0.03
    );
  };

  // Toggle dynamic subscriptions
  const toggleSubscription = (subscriberId, topicId) => {
    if (isSending) return;

    setSubscriptions((prev) => {
      const active = prev[subscriberId] || [];
      const isSubscribed = active.includes(topicId);
      const nextActive = isSubscribed
        ? active.filter((id) => id !== topicId)
        : [...active, topicId];

      const subName =
        subscriberId === 'sub_email'
          ? 'Email'
          : subscriberId === 'sub_analytics'
            ? 'Analytics'
            : 'Inventory';
      const topicName = topicId === 'topic_orders' ? 'orders' : 'auth';

      addLog(
        `[Broker] ${isSubscribed ? 'Unsubscribed' : 'Subscribed'} [${subName} Service] to/from topic [${topicName}].`,
        'system'
      );

      return {
        ...prev,
        [subscriberId]: nextActive,
      };
    });
  };

  const handleReset = () => {
    if (isSending) return;
    setSubscriptions({
      sub_email: ['topic_orders', 'topic_auth'],
      sub_analytics: ['topic_orders'],
      sub_inventory: ['topic_orders'],
    });
    setSubscriberCounts({
      sub_email: 0,
      sub_analytics: 0,
      sub_inventory: 0,
    });
    addLog('Broker reset. Seeding default subscription channels.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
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
          className="bg-[#050510]"
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>

        {/* Dynamic visual indicator for Pub/Sub decoupling */}
        <div className="absolute top-4 left-4 bg-[#0a0f1e]/90 border border-emerald-500/20 rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-emerald-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            Fan-out Decoupling
          </div>
          <div className="text-[10px] text-slate-400 leading-normal max-w-[200px]">
            Unlike simple point-to-point queues, events published here are duplicated and
            broadcasted to <b>all active subscriptions</b> in parallel.
          </div>
        </div>
      </div>

      {/* 2. Educational Control Panel */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Radio className="text-yellow-500" size={24} /> Pub/Sub Systems
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-yellow-500/70 uppercase font-black mb-4">
          CONCEPT: FAN-OUT MESSAGING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Publish-Subscribe is a messaging pattern where publishers broadcast events to named{' '}
          <strong>Topics</strong>. The Broker duplicates and pushes those events to all active{' '}
          <strong>Subscribers</strong> in parallel.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          {/* Client scenarios */}
          <div className="space-y-1">
            <span className="text-slate-500 font-bold text-xs uppercase tracking-wider block font-mono">
              Select Architecture Focus
            </span>
            <ClientTabs
              tabs={[
                { id: 'FAN_OUT', label: 'One-to-Many Fan-Out' },
                { id: 'EXTENSIBILITY', label: 'Decoupled Extensibility' },
              ]}
              activeTab={scenario}
              onTabChange={(tabId) => {
                setScenario(tabId);
                addLog(
                  `Switched focus to: ${tabId === 'FAN_OUT' ? 'One-to-Many Fan-out broadcasting' : 'Decoupled system extensibility'}.`,
                  'system'
                );
              }}
            />
          </div>

          {/* Educational descriptions */}
          <div className="bg-slate-900/40 p-3 rounded border border-slate-800 text-[10px] text-slate-400 leading-relaxed font-mono">
            {scenario === 'FAN_OUT' ? (
              <span>
                📢 <b>Event Fan-Out:</b> Order Service doesn't call other microservices directly. It
                publishes an <code>Order_Created</code> event, and the broker fans it out
                simultaneously to Email, Analytics, and Inventory services!
              </span>
            ) : (
              <span>
                🚀 <b>Extensibility:</b> Need to add a new "Fraud Analytics" service? Just subscribe
                it to the <code>orders</code> topic! Publishers don't need any code changes,
                achieving total architectural decoupling.
              </span>
            )}
          </div>

          {/* Trigger Event Publishing */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="text-cyan-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Share2 size={14} /> Publish System Events
            </div>

            <p className="text-[10px] text-slate-400">
              Publish an event and watch the broker broadcast it in parallel to active subscribers.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => publishEvent('topic_orders')}
                disabled={isSending}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-mono text-[10px] py-2 rounded font-bold transition-all shadow-[0_0_10px_rgba(16,185,129,0.15)] cursor-pointer"
              >
                Publish on "orders"
              </button>

              <button
                onClick={() => publishEvent('topic_auth')}
                disabled={isSending}
                className="bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-mono text-[10px] py-2 rounded font-bold transition-all shadow-[0_0_10px_rgba(168,85,247,0.15)] cursor-pointer"
              >
                Publish on "auth"
              </button>
            </div>
          </div>

          {/* Subscription Manager Grid */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="text-yellow-500 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Radio size={14} /> Topic Subscription Manager
            </div>

            <p className="text-[10px] text-slate-400">
              Subscribe or unsubscribe services dynamically and watch how future publishes adapt!
            </p>

            <div className="space-y-2 text-[11px] font-mono">
              {/* Email Service */}
              <div className="flex justify-between items-center border-b border-slate-800/60 pb-1.5">
                <span className="text-slate-300 font-bold">Email Service:</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => toggleSubscription('sub_email', 'topic_orders')}
                    disabled={isSending}
                    className={`px-1.5 py-0.5 rounded text-[9px] flex items-center gap-1 border cursor-pointer ${
                      subscriptions.sub_email?.includes('topic_orders')
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-slate-800/40 border-slate-700 text-slate-500'
                    }`}
                  >
                    orders
                  </button>
                  <button
                    onClick={() => toggleSubscription('sub_email', 'topic_auth')}
                    disabled={isSending}
                    className={`px-1.5 py-0.5 rounded text-[9px] flex items-center gap-1 border cursor-pointer ${
                      subscriptions.sub_email?.includes('topic_auth')
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-slate-800/40 border-slate-700 text-slate-500'
                    }`}
                  >
                    auth
                  </button>
                </div>
              </div>

              {/* Analytics Service */}
              <div className="flex justify-between items-center border-b border-slate-800/60 pb-1.5">
                <span className="text-slate-300 font-bold">Analytics Service:</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => toggleSubscription('sub_analytics', 'topic_orders')}
                    disabled={isSending}
                    className={`px-1.5 py-0.5 rounded text-[9px] flex items-center gap-1 border cursor-pointer ${
                      subscriptions.sub_analytics?.includes('topic_orders')
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-slate-800/40 border-slate-700 text-slate-500'
                    }`}
                  >
                    orders
                  </button>
                  <button
                    onClick={() => toggleSubscription('sub_analytics', 'topic_auth')}
                    disabled={isSending}
                    className={`px-1.5 py-0.5 rounded text-[9px] flex items-center gap-1 border cursor-pointer ${
                      subscriptions.sub_analytics?.includes('topic_auth')
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-slate-800/40 border-slate-700 text-slate-500'
                    }`}
                  >
                    auth
                  </button>
                </div>
              </div>

              {/* Inventory Service */}
              <div className="flex justify-between items-center pb-1">
                <span className="text-slate-300 font-bold">Inventory Service:</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => toggleSubscription('sub_inventory', 'topic_orders')}
                    disabled={isSending}
                    className={`px-1.5 py-0.5 rounded text-[9px] flex items-center gap-1 border cursor-pointer ${
                      subscriptions.sub_inventory?.includes('topic_orders')
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-slate-800/40 border-slate-700 text-slate-500'
                    }`}
                  >
                    orders
                  </button>
                  <button
                    onClick={() => toggleSubscription('sub_inventory', 'topic_auth')}
                    disabled={isSending}
                    className={`px-1.5 py-0.5 rounded text-[9px] flex items-center gap-1 border cursor-pointer ${
                      subscriptions.sub_inventory?.includes('topic_auth')
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-slate-800/40 border-slate-700 text-slate-500'
                    }`}
                  >
                    auth
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Real-time System Event Terminal */}
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />

          <button
            onClick={handleReset}
            disabled={isSending}
            className="w-full py-2 border border-slate-700 text-slate-400 text-[10px] font-mono rounded hover:bg-slate-850 hover:text-white transition-colors cursor-pointer"
          >
            Reset Lab Simulation
          </button>
        </div>
      </div>
    </div>
  );
}
