import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Layers, Play, RefreshCw, Send, Database, Server, Timer, ShieldAlert } from 'lucide-react';

export default function ClaimCheckLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'CLAIM_CHECK_FLOW' | 'QUEUE_BLOAT_HAZARD'
  const [scenario, setScenario] = useState('CLAIM_CHECK_FLOW');
  const [isRunning, setIsRunning] = useState(false);

  // States
  const [s3Storage, setS3Storage] = useState([]); // large files stored on S3
  const [brokerQueue, setBrokerQueue] = useState([]); // tiny claim check pointers
  const [processedPayloads, setProcessedPayloads] = useState([]);

  // Metrics
  const [brokerBandwidthSaved, setBrokerBandwidthSaved] = useState(0); // MBs saved
  const [brokerLatency, setBrokerLatency] = useState(0); // ms

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Claim Check Engine online. Broker payload ceiling enforced at 256KB.',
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
    const isDirectMode = scenario === 'QUEUE_BLOAT_HAZARD';

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Web Publisher',
          subLabel: 'Ingesting heavy documents',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // S3 blob storage
      {
        id: 's3_storage',
        type: 'db',
        data: {
          label: 'AWS S3 Storage',
          subLabel: isDirectMode ? 'Bypassed (Off)' : `Files: ${s3Storage.length} payloads`,
          color: isDirectMode ? '#64748b' : '#eab308',
        },
        position: { x: 260, y: 50 },
      },
      // Message queue broker
      {
        id: 'msg_broker',
        type: 'proxy',
        data: {
          label: 'SQS Broker',
          subLabel: `Queue Size: ${brokerQueue.length} msgs • Ceiling: 256KB`,
          color: '#ec4899',
          size: 95,
          isInteractive: true,
        },
        position: { x: 260, y: 310 },
      },
      // Downstream worker
      {
        id: 'image_consumer',
        type: 'server',
        data: {
          label: 'Document Processor',
          subLabel: isRunning ? '⚡ Processing payload...' : 'Status: Standing by 💤',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 550, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-s3',
        source: 'client_app',
        target: 's3_storage',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: isDirectMode ? 0.05 : 1 },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-client-broker',
        source: 'client_app',
        target: 'msg_broker',
        type: 'packetEdge',
        style: { stroke: '#ec4899' },
        data: { color: '#ec4899', packets: [] },
      },
      {
        id: 'e-broker-consumer',
        source: 'msg_broker',
        target: 'image_consumer',
        type: 'packetEdge',
        style: { stroke: '#ec4899' },
        data: { color: '#ec4899', packets: [] },
      },
      {
        id: 'e-consumer-s3',
        source: 'image_consumer',
        target: 's3_storage',
        type: 'packetEdge',
        style: { stroke: '#eab308', opacity: isDirectMode ? 0.05 : 1 },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, s3Storage, brokerQueue, isRunning, setNodes, setEdges]);

  // Execute Claim Check transaction flow
  const handleIngestLargePayload = () => {
    if (isRunning) return;
    setIsRunning(true);

    const nextId = 'doc_' + (Date.now() % 1000);
    const isDirectMode = scenario === 'QUEUE_BLOAT_HAZARD';

    addLog(`[Client] Ingress: Triggered upload of 50MB heavy PDF document (${nextId}).`, 'read');
    updateNodeData('client_app', { subLabel: 'Preparing upload...' });

    if (isDirectMode) {
      // Direct Queue Bloat: attempts to write 50MB directly to SQS broker
      addLog(
        '[Client] Direct Mode: Attempting to send 50MB raw binary directly through SQS broker...',
        'system'
      );
      updateNodeData('client_app', { subLabel: 'Sending 50MB directly...' });
      setBrokerLatency(3500); // very slow

      pushPacket(
        'e-client-broker',
        '#f43f5e',
        false,
        () => {
          addLog(
            '💥 [SQS Error] PayloadSizeLimitExceededException! SQS rejected message: 50MB exceeds the broker limit ceiling of 256KB.',
            'error'
          );
          updateNodeData('msg_broker', { subLabel: 'Payload Overflow Outage! ❌' });

          pushPacket(
            'e-client-broker',
            '#f43f5e',
            true,
            () => {
              updateNodeData('client_app', { subLabel: 'Upload Failed ❌' });
              updateNodeData('msg_broker', { subLabel: 'Queue Size: 0 msgs • Ceiling: 256KB' });
              setIsRunning(false);
            },
            '400_PAYLOAD_TOO_LARGE'
          );
        },
        '50MB_PAYLOAD'
      );
      return;
    }

    // Claim Check Success Path
    setBrokerLatency(8); // extremely fast metadata broker delivery
    setBrokerBandwidthSaved((prev) => prev + 50);

    // 1. Upload 50MB raw payload to S3 Storage
    pushPacket(
      'e-client-s3',
      '#eab308',
      false,
      () => {
        const claimCheckUrl = `s3://bucket/${nextId}.pdf`;
        setS3Storage((prev) => [...prev, { id: nextId, path: claimCheckUrl }]);
        addLog(
          `[S3 Storage] Saved raw 50MB payload. Returned Claim Check token reference: "${claimCheckUrl}".`,
          'success'
        );
        updateNodeData('client_app', { subLabel: 'Sending Claim Check...' });

        // 2. Publish tiny metadata (120 bytes) with Claim Check to SQS Broker
        const tinyMessage = { claim_check: claimCheckUrl, user: 'Admin' };
        addLog(
          `[Client] Published tiny metadata message (120 bytes) containing Claim Check reference to SQS broker.`,
          'success'
        );

        pushPacket(
          'e-client-broker',
          '#ec4899',
          false,
          () => {
            setBrokerQueue((prev) => [...prev, tinyMessage]);
            addLog(
              `[SQS Broker] Buffered reference message. Forwarding to Document Processor worker.`,
              'system'
            );

            setTimeout(() => {
              setBrokerQueue((prev) => prev.filter((m) => m.claim_check !== claimCheckUrl));

              // 3. Forward tiny message to Consumer
              pushPacket(
                'e-broker-consumer',
                '#ec4899',
                false,
                () => {
                  addLog(
                    `[Document Processor] Received Claim Check: "${claimCheckUrl}". Direct downloading raw 50MB payload from S3...`,
                    'system'
                  );
                  updateNodeData('image_consumer', { subLabel: 'Downloading from S3...' });

                  // 4. Consumer downloads 50MB payload from S3 directly
                  pushPacket(
                    'e-consumer-s3',
                    '#eab308',
                    false,
                    () => {
                      addLog(
                        `[S3 Storage] Data stream established. Transferred 50MB payload to Consumer in 110ms.`,
                        'success'
                      );

                      pushPacket('e-consumer-s3', '#eab308', true, () => {
                        setProcessedPayloads((prev) => [...prev, nextId]);
                        addLog(
                          `🎉 [Document Processor] Successfully completed transaction for ${nextId} from Claim Check.`,
                          'success'
                        );
                        updateNodeData('image_consumer', { subLabel: 'Status: Standing by 💤' });

                        pushPacket(
                          'e-broker-consumer',
                          '#10b981',
                          true,
                          () => {
                            updateNodeData('client_app', { subLabel: 'Web Publisher' });
                            setIsRunning(false);
                          },
                          'ACK_OK'
                        );
                      });
                    },
                    'DOWNLOAD_RAW'
                  );
                },
                'CLAIM_CHECK_MSG'
              );
            }, 1200);
          },
          'TINY_MSG'
        );
      },
      '50MB_UPLOAD'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setS3Storage([]);
    setBrokerQueue([]);
    setProcessedPayloads([]);
    setBrokerBandwidthSaved(0);
    setBrokerLatency(0);
    setIsRunning(false);
    addLog('Claim Check pattern simulation state reset.', 'system');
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
          nodesDraggable
          zoomOnScroll
          panOnDrag
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-pink-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            Claim Check Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-slate-300">AWS S3 / Blob Storage (High capacity store)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#ec4899] rounded-full inline-block animate-pulse" />
            <span className="text-pink-400 font-bold">
              Message Queue Broker (Low capacity, fast)
            </span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Claim Check
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: BIG PAYLOAD MESSAGING DESIGN PATTERN
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Message brokers (Kafka/RabbitMQ/SQS) enforce strict message size ceilings (typically 256KB
          or 1MB) to protect memory performance. Attempting to write heavy binaries (like 50MB PDFs
          or images) triggers direct outages. The <strong>Claim Check Pattern</strong> resolves this
          by uploading raw payloads to high-capacity cloud stores (S3) first, routing only a tiny
          metadata "Claim Check" token reference through the broker, which the consumer redeems
          asynchronously.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Ingestion Method
            </h4>
            <ClientTabs
              tabs={[
                { id: 'CLAIM_CHECK_FLOW', label: 'Claim Check Pattern' },
                { id: 'QUEUE_BLOAT_HAZARD', label: 'Bypass (Hazard)' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'CLAIM_CHECK_FLOW' ? 'Claim Check Pattern Ingestion' : 'Direct Ingestion Queue Bloat Outage Hazard'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Broker Diagnostics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Broker Bandwidth Saved:</span>
                <span className="text-emerald-400 font-bold">{brokerBandwidthSaved} MBs</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1 mt-1">
                <span className="text-slate-500">Broker Dispatch Latency:</span>
                <span
                  className={`font-bold ${brokerLatency > 500 ? 'text-red-500' : 'text-emerald-400'}`}
                >
                  {brokerLatency ? `${brokerLatency} ms` : 'N/A'}
                </span>
              </div>
            </div>

            <button
              onClick={handleIngestLargePayload}
              disabled={isRunning}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Publish 50MB PDF Document
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Protocol State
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
