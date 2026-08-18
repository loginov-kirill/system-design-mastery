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
  AlertTriangle,
  HelpCircle,
  CheckCircle2,
  Server,
  Trash,
} from 'lucide-react';

export default function MessageQueuesLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tabs: 'LOAD_LEVELING' | 'COMPETING_CONSUMERS' | 'DLQ'
  const [scenario, setScenario] = useState('LOAD_LEVELING');

  // Simulation configuration
  const [publishRate, setPublishRate] = useState(1); // auto-publish intervals
  const [workerFailureRate, setWorkerFailureRate] = useState(0); // percentage failure
  const [workerCount, setWorkerCount] = useState(2); // 1 or 2
  const [isAutoPublishing, setIsAutoPublishing] = useState(false);

  // Queues & Job state
  const [queue, setQueue] = useState([]); // main queue
  const [dlq, setDlq] = useState([]); // dead letter queue
  const [processingJobs, setProcessingJobs] = useState({}); // workerId -> job

  // Job metadata counters
  const jobCounter = useRef(1);
  const autoPublishTimer = useRef(null);
  const consumerPoller = useRef(null);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Message Queue lab loaded. Ready to buffer tasks.',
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
    const showWorker1 = true;
    const showWorker2 = workerCount >= 2;

    const layoutNodes = [
      {
        id: 'prod_a',
        type: 'client',
        data: {
          label: 'Client / Producer A',
          subLabel: 'Status: Publishing',
          color: '#0ff',
          isInteractive: true,
        },
        position: { x: 50, y: 120 },
      },
      {
        id: 'prod_b',
        type: 'client',
        data: {
          label: 'Client / Producer B',
          subLabel: 'Status: Idle',
          color: '#0ff',
          isInteractive: true,
        },
        position: { x: 50, y: 320 },
      },
      {
        id: 'queue_buffer',
        type: 'proxy',
        data: {
          label: 'Message Queue',
          subLabel: `Buffered: ${queue.length} jobs`,
          color: '#10b981',
          size: 110,
          isInteractive: true,
        },
        position: { x: 300, y: 220 },
      },
      {
        id: 'dlq_buffer',
        type: 'database',
        data: {
          label: 'Dead Letter (DLQ)',
          subLabel: `Failed: ${dlq.length} records`,
          color: '#ff0055',
          isInteractive: true,
        },
        position: { x: 305, y: 380 },
      },
    ];

    if (showWorker1) {
      const activeJob = processingJobs['worker_1'];
      layoutNodes.push({
        id: 'worker_1',
        type: 'server',
        data: {
          label: 'Worker Consumer A',
          subLabel: activeJob
            ? `⚙️ Job #${activeJob.id} (${activeJob.task})`
            : 'Status: Listening 💤',
          color: '#3b82f6',
          isInteractive: true,
          isCrashed: false,
        },
        position: { x: 600, y: 100 },
      });
    }

    if (showWorker2) {
      const activeJob = processingJobs['worker_2'];
      layoutNodes.push({
        id: 'worker_2',
        type: 'server',
        data: {
          label: 'Worker Consumer B',
          subLabel: activeJob
            ? `⚙️ Job #${activeJob.id} (${activeJob.task})`
            : 'Status: Listening 💤',
          color: '#a855f7',
          isInteractive: true,
          isCrashed: false,
        },
        position: { x: 600, y: 340 },
      });
    }

    setNodes(layoutNodes);
  }, [queue, dlq, processingJobs, workerCount, setNodes]);

  // Synchronize React Flow edges
  useEffect(() => {
    const baseEdges = [
      {
        id: 'e-proda-queue',
        source: 'prod_a',
        target: 'queue_buffer',
        type: 'packetEdge',
        data: { color: '#0ff', packets: [] },
      },
      {
        id: 'e-prodb-queue',
        source: 'prod_b',
        target: 'queue_buffer',
        type: 'packetEdge',
        data: { color: '#0ff', packets: [] },
      },
      {
        id: 'e-queue-worker1',
        source: 'queue_buffer',
        target: 'worker_1',
        type: 'packetEdge',
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-queue-dlq',
        source: 'queue_buffer',
        target: 'dlq_buffer',
        type: 'packetEdge',
        data: { color: '#ff0055', packets: [] },
      },
    ];

    if (workerCount >= 2) {
      baseEdges.push({
        id: 'e-queue-worker2',
        source: 'queue_buffer',
        target: 'worker_2',
        type: 'packetEdge',
        data: { color: '#a855f7', packets: [] },
      });
    }

    setEdges(baseEdges);
  }, [workerCount, setEdges]);

  // Publish a new Job to the queue
  const publishJob = useCallback(
    (producerId = 'prod_a') => {
      const tasks = [
        'Process Payment',
        'Generate Invoice',
        'Sync Stripe',
        'Transcode Video',
        'Send Welcome Email',
        'Purge Cache',
      ];
      const selectedTask = tasks[Math.floor(Math.random() * tasks.length)];
      const jobId = jobCounter.current++;

      const newJob = {
        id: jobId,
        task: selectedTask,
        retries: 0,
        maxRetries: 2,
      };

      addLog(
        `Producer ${producerId === 'prod_a' ? 'A' : 'B'} published Job #${jobId} ("${selectedTask}") to Queue.`,
        'write'
      );

      // Animate packet producer -> Queue
      pushPacket(
        `e-${producerId === 'prod_a' ? 'proda' : 'prodb'}-queue`,
        '#0ff',
        false,
        () => {
          setQueue((prev) => [...prev, newJob]);
          addLog(
            `Queue buffered Job #${jobId}. Total in buffer: ${queue.length + 1} tasks.`,
            'replicate'
          );
        },
        `JOB #${jobId}`
      );
    },
    [queue, pushPacket, addLog]
  );

  // Trigger high spike spike publish
  const triggerTrafficSpike = () => {
    addLog(
      `⚠️ Traffic spike detected! Generating 6 concurrent job requests in parallel...`,
      'system'
    );
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        publishJob('prod_a');
        publishJob('prod_b');
      }, i * 250);
    }
  };

  // Pull job and process it (Asynchronous Consumer Loop)
  const processNextJob = useCallback(() => {
    // Look for available idle workers
    const availableWorkers = [];
    if (!processingJobs['worker_1']) availableWorkers.push('worker_1');
    if (workerCount >= 2 && !processingJobs['worker_2']) availableWorkers.push('worker_2');

    if (availableWorkers.length === 0 || queue.length === 0) return;

    // Pull first job from queue (FIFO)
    const nextJob = queue[0];
    const targetWorker = availableWorkers[Math.floor(Math.random() * availableWorkers.length)];

    // Remove from queue state and mark worker as busy immediately
    setQueue((prev) => prev.slice(1));
    setProcessingJobs((prev) => ({
      ...prev,
      [targetWorker]: nextJob,
    }));

    const edgeId = targetWorker === 'worker_1' ? 'e-queue-worker1' : 'e-queue-worker2';
    const packetColor = targetWorker === 'worker_1' ? '#3b82f6' : '#a855f7';

    addLog(
      `Message Queue dispatched Job #${nextJob.id} to ${targetWorker === 'worker_1' ? 'Worker Consumer A' : 'Worker Consumer B'}.`,
      'replicate'
    );

    // Packet from Queue -> Worker
    pushPacket(
      edgeId,
      packetColor,
      false,
      () => {
        // Worker processes job
        addLog(
          `${targetWorker === 'worker_1' ? 'Worker A' : 'Worker B'} is executing Job #${nextJob.id} ("${nextJob.task}")...`,
          'replicate'
        );

        setTimeout(() => {
          // Simulate failure probability
          const isFailed = Math.random() * 100 < workerFailureRate;

          if (isFailed) {
            // Failure handling!
            if (nextJob.retries < nextJob.maxRetries) {
              // Re-queue the job (increment retry counter)
              const retriedJob = {
                ...nextJob,
                retries: nextJob.retries + 1,
              };
              addLog(
                `❌ Job #${nextJob.id} failed to process on ${targetWorker}. Attempt ${nextJob.retries + 1}/${nextJob.maxRetries + 1}. Re-queuing!`,
                'error'
              );

              // Push back onto main queue and clear worker slot
              setQueue((prev) => [...prev, retriedJob]);
              setProcessingJobs((prev) => {
                const copy = { ...prev };
                delete copy[targetWorker];
                return copy;
              });
            } else {
              // Sent to DLQ! (Poison pill)
              addLog(
                `🟥 Job #${nextJob.id} failed consistently after ${nextJob.maxRetries + 1} attempts. Sending poison pill to Dead Letter Queue (DLQ)!`,
                'error'
              );

              setProcessingJobs((prev) => {
                const copy = { ...prev };
                delete copy[targetWorker];
                return copy;
              });

              // Animate to DLQ database
              pushPacket(
                'e-queue-dlq',
                '#ff0055',
                false,
                () => {
                  setDlq((prev) => [...prev, nextJob]);
                  addLog(
                    `DLQ stored failed Job #${nextJob.id} for diagnostic inspection.`,
                    'error'
                  );
                },
                `DLQ: JOB #${nextJob.id}`,
                0.03
              );
            }
          } else {
            // Success!
            addLog(
              `✅ Job #${nextJob.id} processed successfully by ${targetWorker === 'worker_1' ? 'Worker A' : 'Worker B'}.`,
              'success'
            );

            setProcessingJobs((prev) => {
              const copy = { ...prev };
              delete copy[targetWorker];
              return copy;
            });
          }
        }, 1500); // 1.5s execution time
      },
      `TASK #${nextJob.id}`,
      0.025
    );
  }, [queue, processingJobs, workerCount, workerFailureRate, pushPacket, addLog]);

  // Polling loop to simulate active consuming
  useEffect(() => {
    consumerPoller.current = setInterval(() => {
      processNextJob();
    }, 400);

    return () => clearInterval(consumerPoller.current);
  }, [processNextJob]);

  // Handle auto-publishing ticks
  useEffect(() => {
    if (isAutoPublishing) {
      const interval = Math.max(800, 3000 / publishRate);
      autoPublishTimer.current = setInterval(() => {
        publishJob('prod_a');
      }, interval);
    } else {
      clearInterval(autoPublishTimer.current);
    }

    return () => clearInterval(autoPublishTimer.current);
  }, [isAutoPublishing, publishRate, publishJob]);

  const handleResetSimulation = () => {
    setQueue([]);
    setDlq([]);
    setProcessingJobs({});
    jobCounter.current = 1;
    addLog('Simulator reset and queue empty.', 'system');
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

        {/* DLQ Alert Banner */}
        {dlq.length > 0 && (
          <div className="absolute top-4 left-4 bg-rose-500/10 border border-rose-500/30 text-rose-400 font-mono text-[10px] p-3 rounded flex items-center gap-2 z-10 shadow-[0_0_15px_rgba(239,68,68,0.15)]">
            <AlertTriangle size={16} className="text-rose-500 animate-bounce shrink-0" />
            <div>
              <span className="font-bold">DLQ Alerts:</span> {dlq.length} failed jobs detected!
              Diagnostics required.
            </div>
          </div>
        )}
      </div>

      {/* 2. Educational & Controls Sidebar */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Mail className="text-emerald-400" size={24} /> Message Queues
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-emerald-500/70 uppercase font-black mb-4">
          CONCEPT: ASYNCHRONOUS DECOUPLING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Message Queues provide asynchronous decoupling. Producers push messages onto a
          point-to-point buffer, letting workers consume tasks at a stable pace.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          {/* Tab Selection */}
          <div className="space-y-1">
            <span className="text-slate-500 font-bold text-xs uppercase tracking-wider block font-mono">
              Choose Architecture Case
            </span>
            <ClientTabs
              tabs={[
                { id: 'LOAD_LEVELING', label: 'Load Leveling' },
                { id: 'COMPETING_CONSUMERS', label: 'Scaling Workers' },
                { id: 'DLQ', label: 'Retry & DLQ' },
              ]}
              activeTab={scenario}
              onTabChange={(tabId) => {
                setScenario(tabId);
                addLog(
                  `Switched architectural scenario focus to: ${tabId.replace('_', ' ')}.`,
                  'system'
                );

                // Configure presets based on scenarios to guide learning!
                if (tabId === 'LOAD_LEVELING') {
                  setWorkerCount(1);
                  setWorkerFailureRate(0);
                } else if (tabId === 'COMPETING_CONSUMERS') {
                  setWorkerCount(2);
                  setWorkerFailureRate(0);
                } else if (tabId === 'DLQ') {
                  setWorkerCount(1);
                  setWorkerFailureRate(45); // highly prompt errors!
                }
              }}
            />
          </div>

          {/* Educational Insight Card */}
          <div className="bg-slate-900/40 p-3 rounded border border-slate-800 text-[10px] text-slate-400 leading-relaxed font-mono">
            {scenario === 'LOAD_LEVELING' && (
              <span>
                💡 <b>Load Leveling:</b> Downstream servers can crash during traffic spikes. The
                queue acts as a giant sponge (buffer), absorbing traffic peaks while a single worker
                drains them safely.
                <button
                  onClick={triggerTrafficSpike}
                  className="mt-2 text-cyan-400 hover:text-cyan-300 block font-bold hover:underline cursor-pointer"
                >
                  🔥 Trigger Traffic Spike (Try Me!)
                </button>
              </span>
            )}
            {scenario === 'COMPETING_CONSUMERS' && (
              <span>
                💡 <b>Competing Consumers:</b> As your backlog grows, scale horizontally by starting
                multiple workers. The Queue guarantees each task is processed by <b>exactly one</b>{' '}
                worker, distributing load.
              </span>
            )}
            {scenario === 'DLQ' && (
              <span>
                💡 <b>Dead-Letter Queue (DLQ):</b> If workers fail, the message is retried. Bad
                "poison pills" must not loop forever; after max retries, the queue quarantines them
                inside a DLQ for developer review.
              </span>
            )}
          </div>

          {/* Publisher Card */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-cyan-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
                <Layers size={14} /> Task Producers
              </span>
              <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                Decoupled
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => publishJob('prod_a')}
                className="bg-slate-800 hover:bg-slate-700 text-white font-mono text-[10px] py-2 rounded transition-all cursor-pointer"
              >
                Publish Job (A)
              </button>

              <button
                onClick={() => publishJob('prod_b')}
                className="bg-slate-800 hover:bg-slate-700 text-white font-mono text-[10px] py-2 rounded transition-all cursor-pointer"
              >
                Publish Job (B)
              </button>
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
              <button
                onClick={() => setIsAutoPublishing(!isAutoPublishing)}
                className={`text-[10px] font-bold px-3 py-1.5 rounded flex items-center gap-1 transition-all cursor-pointer ${
                  isAutoPublishing
                    ? 'bg-rose-500/15 border border-rose-500/30 text-rose-400 hover:bg-rose-500/25'
                    : 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25'
                }`}
              >
                {isAutoPublishing ? (
                  <>
                    <Pause size={12} /> Stop Auto-Feed
                  </>
                ) : (
                  <>
                    <Play size={12} /> Auto-Feed Task Stream
                  </>
                )}
              </button>

              {isAutoPublishing && (
                <div className="flex flex-col items-end flex-1 ml-4">
                  <div className="flex justify-between text-[8px] text-slate-500 font-mono w-full mb-1">
                    <span>Task rate:</span>
                    <span>{publishRate}/sec</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={publishRate}
                    onChange={(e) => setPublishRate(parseInt(e.target.value, 10))}
                    className="w-full h-1 bg-slate-800 rounded accent-cyan-400 appearance-none cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Consumer Controls */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3.5">
            <div className="text-blue-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Server size={14} /> Worker Consumers
            </div>

            {/* Scale Workers Toggle */}
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-400">Horizontal Scaled Workers:</span>
              <div className="flex bg-black p-0.5 rounded border border-slate-800">
                <button
                  onClick={() => {
                    setWorkerCount(1);
                    addLog('De-provisioned Worker B. Remaining: 1 worker.', 'system');
                  }}
                  className={`px-2.5 py-1 text-[10px] font-bold font-mono rounded cursor-pointer ${workerCount === 1 ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  1 Worker
                </button>
                <button
                  onClick={() => {
                    setWorkerCount(2);
                    addLog(
                      'Provisioned horizontal Worker B. Competing Consumers Active.',
                      'system'
                    );
                  }}
                  className={`px-2.5 py-1 text-[10px] font-bold font-mono rounded cursor-pointer ${workerCount === 2 ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  2 Workers
                </button>
              </div>
            </div>

            {/* Error Injection Slider */}
            <div>
              <div className="flex justify-between text-[10px] text-slate-400 font-mono mb-1">
                <span>Inject Worker Failures:</span>
                <span className="text-rose-400 font-bold">{workerFailureRate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="90"
                step="15"
                value={workerFailureRate}
                onChange={(e) => setWorkerFailureRate(parseInt(e.target.value, 10))}
                className="w-full h-1 bg-slate-800 rounded accent-rose-500 appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Backlog Lists Inspectors */}
          <div className="bg-slate-900/40 border border-slate-800 rounded p-4 space-y-3">
            <div className="text-slate-400 font-bold text-[11px] uppercase tracking-wider flex justify-between items-center font-mono border-b border-slate-800 pb-1.5">
              <span className="flex items-center gap-1">
                <Layers size={14} /> Buffer Backlog
              </span>
              <span className="text-[10px] bg-slate-950 text-emerald-400 px-1.5 rounded font-bold">
                FIFO
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[10px] font-mono">
              {/* Main Queue buffer */}
              <div>
                <div className="text-emerald-400 font-bold border-b border-slate-900 pb-1.5 mb-2 flex justify-between items-center">
                  <span>Main Queue</span>
                  <span>({queue.length})</span>
                </div>

                <div className="space-y-1 h-28 overflow-y-auto custom-scrollbar pr-1">
                  {queue.length === 0 ? (
                    <div className="text-slate-600 italic text-[9px] text-center pt-8">
                      No backlog
                    </div>
                  ) : (
                    queue.map((job, idx) => (
                      <div
                        key={`${job.id}-${idx}`}
                        className="bg-emerald-950/15 border border-emerald-500/10 rounded px-1.5 py-1 text-slate-300 flex justify-between"
                      >
                        <span className="text-emerald-400 font-bold">#{job.id}</span>
                        <span className="truncate max-w-[65px]">{job.task}</span>
                        {job.retries > 0 && (
                          <span className="text-[8px] bg-yellow-500/20 text-yellow-400 px-1 rounded">
                            R{job.retries}
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* DLQ list */}
              <div>
                <div className="text-rose-400 font-bold border-b border-slate-900 pb-1.5 mb-2 flex justify-between items-center">
                  <span>DLQ Buffer</span>
                  <span>({dlq.length})</span>
                </div>

                <div className="space-y-1 h-28 overflow-y-auto custom-scrollbar pr-1">
                  {dlq.length === 0 ? (
                    <div className="text-slate-600 italic text-[9px] text-center pt-8">Empty</div>
                  ) : (
                    dlq.map((job, idx) => (
                      <div
                        key={`${job.id}-${idx}`}
                        className="bg-rose-950/15 border border-rose-500/10 rounded px-1.5 py-1 text-slate-300 flex justify-between"
                      >
                        <span className="text-rose-400 font-bold">#{job.id}</span>
                        <span className="truncate max-w-[70px] text-rose-300 italic">
                          {job.task}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Events logger */}
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />

          <div className="flex gap-2">
            <button
              onClick={handleResetSimulation}
              className="flex-1 py-1.5 border border-slate-700 text-slate-400 text-[10px] font-mono rounded hover:bg-slate-850 hover:text-white transition-colors cursor-pointer"
            >
              Reset Queue
            </button>
            {dlq.length > 0 && (
              <button
                onClick={() => {
                  setDlq([]);
                  addLog('Purged and cleared Dead-Letter Queue.', 'system');
                }}
                className="flex items-center gap-1 py-1.5 px-3 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-mono rounded hover:bg-rose-500/20 transition-all cursor-pointer"
              >
                <Trash size={12} /> Purge DLQ
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
