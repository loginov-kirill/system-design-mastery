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
  Activity,
} from 'lucide-react';

export default function CompetingConsumersLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'SINGLE_BOTTLENECK' | 'COMPETING_SCALED'
  const [scenario, setScenario] = useState('SINGLE_BOTTLENECK');
  const [isRunning, setIsRunning] = useState(false);

  // Buffer Queue States
  const [queue, setQueue] = useState([]);
  const [consumer1Status, setConsumer1Status] = useState('IDLE');
  const [consumer2Status, setConsumer2Status] = useState('IDLE');
  const [consumer3Status, setConsumer3Status] = useState('IDLE');

  // Analytics Metrics
  const [totalProcessed, setTotalProcessed] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Competing Consumers engine active. Message Queue waiting for transactional task bursts.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();
  const timersRef = useRef(new Set());
  const roundRobinRef = useRef(0);
  const consumerStatusRef = useRef({
    consumer_1: 'IDLE',
    consumer_2: 'IDLE',
    consumer_3: 'IDLE',
  });

  const scheduleTimer = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
    return id;
  }, []);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current.clear();
  }, []);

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
    return () => {
      cancelAnimationFrame(requestRef.current);
      clearAllTimers();
    };
  }, [animate, clearAllTimers]);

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
    const showAll = scenario === 'COMPETING_SCALED';

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Task Publisher',
          subLabel: 'Saves transactions',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Broker
      {
        id: 'msg_queue',
        type: 'proxy',
        data: {
          label: 'Task Queue (Broker)',
          subLabel: `Buffered: ${queue.length} tasks`,
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },

      // Consumer A
      {
        id: 'consumer_1',
        type: 'server',
        data: {
          label: 'Consumer Worker A',
          subLabel: `Status: [${consumer1Status}]`,
          color: consumer1Status === 'ACTIVE' ? '#a855f7' : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 50 },
      },
    ];

    if (showAll) {
      layoutNodes.push(
        // Consumer B & C
        {
          id: 'consumer_2',
          type: 'server',
          data: {
            label: 'Consumer Worker B',
            subLabel: `Status: [${consumer2Status}]`,
            color: consumer2Status === 'ACTIVE' ? '#a855f7' : '#3b82f6',
            isInteractive: true,
          },
          position: { x: 550, y: 190 },
        },
        {
          id: 'consumer_3',
          type: 'server',
          data: {
            label: 'Consumer Worker C',
            subLabel: `Status: [${consumer3Status}]`,
            color: consumer3Status === 'ACTIVE' ? '#a855f7' : '#3b82f6',
            isInteractive: true,
          },
          position: { x: 550, y: 330 },
        }
      );
    }

    const layoutEdges = [
      {
        id: 'e-client-queue',
        source: 'client_app',
        target: 'msg_queue',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-queue-consumer1',
        source: 'msg_queue',
        target: 'consumer_1',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
    ];

    if (showAll) {
      layoutEdges.push(
        {
          id: 'e-queue-consumer2',
          source: 'msg_queue',
          target: 'consumer_2',
          type: 'packetEdge',
          style: { stroke: '#a855f7' },
          data: { color: '#a855f7', packets: [] },
        },
        {
          id: 'e-queue-consumer3',
          source: 'msg_queue',
          target: 'consumer_3',
          type: 'packetEdge',
          style: { stroke: '#a855f7' },
          data: { color: '#a855f7', packets: [] },
        }
      );
    }

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, queue, consumer1Status, consumer2Status, consumer3Status, setNodes, setEdges]);

  const setWorkerStatus = (workerId, status) => {
    consumerStatusRef.current[workerId] = status;
    if (workerId === 'consumer_1') setConsumer1Status(status);
    else if (workerId === 'consumer_2') setConsumer2Status(status);
    else setConsumer3Status(status);
  };

  // Execute Competing Consumers stream flow
  const handlePublishTask = (isBurst = false) => {
    if (isRunning && !isBurst) return;
    setIsRunning(true);

    const nextId = 'task_' + ((Date.now() + packetIdCounter.current) % 1000);
    const isScaled = scenario === 'COMPETING_SCALED';

    addLog(
      `[Publisher] Ingestion: published transaction task ${nextId} to Ingestion Queue.`,
      'read'
    );
    updateNodeData('client_app', { subLabel: 'Publishing task...' });

    // Client -> Queue
    pushPacket(
      'e-client-queue',
      '#22d3ee',
      false,
      () => {
        setQueue((prev) => [...prev, { id: nextId }]);
        addLog(`[Task Queue] Buffered task ${nextId}.`, 'system');

        scheduleTimer(() => {
          // Dequeue and dispatch to consumers
          setQueue((prev) => prev.filter((t) => t.id !== nextId));

          if (isScaled) {
            // Distributed Competing Consumers load-balancing: pick first IDLE worker, or round-robin
            let picked = null;
            if (consumerStatusRef.current.consumer_1 === 'IDLE') picked = 'consumer_1';
            else if (consumerStatusRef.current.consumer_2 === 'IDLE') picked = 'consumer_2';
            else if (consumerStatusRef.current.consumer_3 === 'IDLE') picked = 'consumer_3';
            else {
              const order = ['consumer_1', 'consumer_2', 'consumer_3'];
              picked = order[roundRobinRef.current % 3];
              roundRobinRef.current += 1;
            }

            const edgeMap = {
              consumer_1: 'e-queue-consumer1',
              consumer_2: 'e-queue-consumer2',
              consumer_3: 'e-queue-consumer3',
            };
            setWorkerStatus(picked, 'ACTIVE');
            dispatchToConsumer(picked, edgeMap[picked], nextId);
          } else {
            // Single consumer bottleneck: always routes to Consumer 1
            setWorkerStatus('consumer_1', 'ACTIVE');
            dispatchToConsumer('consumer_1', 'e-queue-consumer1', nextId);
          }
        }, 800);
      },
      'TASK'
    );

    const dispatchToConsumer = (targetConsumerId, edgeId, tId) => {
      const consumerLabel =
        targetConsumerId === 'consumer_1'
          ? 'Consumer A'
          : targetConsumerId === 'consumer_2'
            ? 'Consumer B'
            : 'Consumer C';
      addLog(`[Task Queue] Dispatching task ${tId} to ${consumerLabel}.`, 'system');

      pushPacket(edgeId, '#a855f7', false, () => {
        addLog(
          `[${consumerLabel}] Received task ${tId}. Commencing slow processing (1000ms)...`,
          'system'
        );

        scheduleTimer(() => {
          setWorkerStatus(targetConsumerId, 'IDLE');
          setTotalProcessed((p) => p + 1);
          addLog(
            `[${consumerLabel}] Completed processing task ${tId}. Acknowledgment sent back.`,
            'success'
          );

          pushPacket(
            edgeId,
            '#10b981',
            true,
            () => {
              updateNodeData('client_app', { subLabel: 'Task Publisher' });
              setIsRunning(false);
            },
            'ACK'
          );
        }, 1200); // 1.2s delay representing database writes
      });
    };
  };

  // Simulate High Volume Task Surge
  const handleTriggerTaskSpike = () => {
    if (isRunning) return;
    addLog(
      '🚨 [Load Generator] Flooding cluster: dispatching 4 rapid task queries concurrently...',
      'write'
    );

    handlePublishTask(true);
    scheduleTimer(() => handlePublishTask(true), 150);
    scheduleTimer(() => handlePublishTask(true), 300);
    scheduleTimer(() => handlePublishTask(true), 450);
  };

  const handleReset = () => {
    clearAllTimers();
    packetsRef.current = [];
    setQueue([]);
    consumerStatusRef.current = {
      consumer_1: 'IDLE',
      consumer_2: 'IDLE',
      consumer_3: 'IDLE',
    };
    setConsumer1Status('IDLE');
    setConsumer2Status('IDLE');
    setConsumer3Status('IDLE');
    setTotalProcessed(0);
    setIsRunning(false);
    addLog('Competing Consumers simulator reset.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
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
          nodesDraggable
          zoomOnScroll
          panOnDrag
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>
      </div>

      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Competing Consumers
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: HORIZONTAL MESSAGE CONSUMPTION SCALE
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Surging transactional message volumes saturate a single consumer thread, causing massive
          queue lag and eventual broker timeout crashes. The{' '}
          <strong>Competing Consumers Pattern</strong> scales this horizontally by running multiple
          concurrent consumer workers. The queue broker load-balances incoming tasks round-robin so
          each is handled by exactly one active worker, multiplying throughput!
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Consumer Pool Scale
            </h4>
            <ClientTabs
              tabs={[
                { id: 'SINGLE_BOTTLENECK', label: 'Single Consumer' },
                { id: 'COMPETING_SCALED', label: 'Competing Pool (3x)' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => !isRunning && setScenario(tab)}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              2. Traffic Simulation Controls
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Tasks Completed:</span>
                <span className="text-emerald-400 font-bold">{totalProcessed} transactions</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handlePublishTask(false)}
                disabled={isRunning}
                className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 font-mono"
              >
                Publish Task
              </button>
              <button
                onClick={handleTriggerTaskSpike}
                disabled={isRunning}
                className="flex-grow border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                Trigger Task Surge (4x)
              </button>
            </div>
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Consumer Pool
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-44" />
        </div>
      </div>
    </div>
  );
}
