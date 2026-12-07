import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Layers, Play, RefreshCw, Send, Database, Server, Cpu, Activity } from 'lucide-react';

export default function SerializationLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'SERIALIZATION_COMPARE' | 'VARINT_COMPRESSION'
  const [scenario, setScenario] = useState('SERIALIZATION_COMPARE');
  const [isRunning, setIsRunning] = useState(false);

  // Configuration States
  const [format, setFormat] = useState('JSON'); // 'JSON' | 'PROTOBUF'
  const [varintValue, setVarintValue] = useState(150);

  // Analytics Metrics
  const [byteSize, setByteSize] = useState(0);
  const [latency, setLatency] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Serialization Analyzer online. Standing by for payload parsing.',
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
    const isProto = format === 'PROTOBUF';

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Web Client App',
          subLabel: 'Query Dispatcher',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      {
        id: 'serializer',
        type: 'proxy',
        data: {
          label: isProto ? 'Protobuf Encoder' : 'JSON Parser',
          subLabel: isProto ? 'Binary Stream Packing' : 'UTF-8 String Parsing',
          color: isProto ? '#10b981' : '#f43f5e',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      {
        id: 'app_service',
        type: 'server',
        data: {
          label: 'Inventory API',
          subLabel: 'Ingests mapped DTOs',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 530, y: 190 },
      },
      {
        id: 'db_node',
        type: 'db',
        data: { label: 'PostgreSQL DB', subLabel: 'Storage space', color: '#eab308' },
        position: { x: 760, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-serializer',
        source: 'client_app',
        target: 'serializer',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-serializer-service',
        source: 'serializer',
        target: 'app_service',
        type: 'packetEdge',
        style: { stroke: isProto ? '#10b981' : '#f43f5e' },
        data: { color: isProto ? '#10b981' : '#f43f5e', packets: [] },
      },
      {
        id: 'e-service-db',
        source: 'app_service',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, format, isRunning, setNodes, setEdges]);

  // Execute serialization flow
  const handleExecuteSerialization = () => {
    if (isRunning) return;
    setIsRunning(true);

    const isProto = format === 'PROTOBUF';
    const payloadLabel = isProto ? 'PROT_BIN: 125B' : 'JSON_TXT: 480B';
    const finalSize = isProto ? 125 : 480;
    const finalLatency = isProto ? 3 : 50;

    addLog(`[Client] Dispatching payload with schema layout format: "${format}"...`, 'read');
    updateNodeData('client_app', { subLabel: `Serializing ${format}...` });

    // Client -> Serializer
    pushPacket(
      'e-client-serializer',
      '#22d3ee',
      false,
      () => {
        addLog(`[Serializer] Received stream. Parsing payload with format: ${format}.`, 'system');
        updateNodeData('serializer', { subLabel: 'Mapping tags...' });

        // Serializer -> App Service
        pushPacket(
          'e-serializer-service',
          isProto ? '#10b981' : '#f43f5e',
          false,
          () => {
            setByteSize(finalSize);
            setLatency(finalLatency);

            if (isProto) {
              addLog(
                '🟢 [Protobuf Engine] Protobuf parsed in 3ms. Bypassed text string char scanning. Compacted fields using tag indices.',
                'success'
              );
            } else {
              addLog(
                '❌ [JSON Engine] JSON parsed in 50ms. Required expensive character UTF-8 string scanning and key redundancy.',
                'error'
              );
            }

            // App -> DB
            pushPacket(
              'e-service-db',
              '#eab308',
              false,
              () => {
                updateNodeData('db_node', { subLabel: 'Committed!' });

                setTimeout(() => {
                  updateNodeData('db_node', { subLabel: 'Storage space' });

                  // Return back
                  pushPacket('e-service-db', '#eab308', true, () => {
                    pushPacket(
                      'e-serializer-service',
                      isProto ? '#10b981' : '#f43f5e',
                      true,
                      () => {
                        pushPacket('e-client-serializer', '#10b981', true, () => {
                          addLog(
                            `🎉 [Client] Response received. Total payload weight: ${finalSize} bytes. Parse Duration: ${finalLatency}ms.`,
                            'success'
                          );
                          updateNodeData('client_app', { subLabel: 'Query Dispatcher' });
                          updateNodeData(
                            'serializer',
                            isProto
                              ? { subLabel: 'Binary Stream Packing' }
                              : { subLabel: 'UTF-8 String Parsing' }
                          );
                          setIsRunning(false);
                        });
                      }
                    );
                  });
                }, 800);
              },
              'SQL_WRITE'
            );
          },
          'MAP_DTO'
        );
      },
      payloadLabel
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setFormat('JSON');
    setByteSize(0);
    setLatency(0);
    setVarintValue(150);
    setIsRunning(false);
    addLog('Serialization analyzer reset.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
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
      </div>

      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Serialization
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: PROTOBUF VS JSON BINARY PACKING
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard REST APIs use text-based <strong>JSON</strong> format for transactions. JSON is
          verbose because it repeats key-value strings on every list item, and slow because
          character parsing consumes heavy CPU resources.{' '}
          <strong>Protocol Buffers (Protobuf)</strong> compress payloads into dense binary streams
          using integer tags and Varint packing, improving network speeds and cutting bandwidth.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Serialization format
            </h4>
            <ClientTabs
              tabs={[
                { id: 'JSON', label: 'JSON (Text-String)' },
                { id: 'PROTOBUF', label: 'Protobuf (Binary)' },
              ]}
              activeTab={format}
              onTabChange={(fmt) => !isRunning && setFormat(fmt)}
            />
          </div>

          {scenario === 'SERIALIZATION_COMPARE' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Dynamic Compression metrics
              </h4>
              <p className="text-[11px] text-slate-400">
                Submit user profile list payload. Observe how binary Protobuf cuts payload size by
                over 70% and runs 15x faster than string-based JSON parsing!
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Payload Byte Size:</span>
                  <span
                    className={
                      format === 'PROTOBUF'
                        ? 'text-emerald-400 font-bold'
                        : 'text-red-400 font-bold'
                    }
                  >
                    {byteSize ? `${byteSize} Bytes` : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-900 pt-1 mt-1">
                  <span className="text-slate-500">CPU Parse Duration:</span>
                  <span
                    className={
                      format === 'PROTOBUF'
                        ? 'text-emerald-400 font-bold animate-pulse'
                        : 'text-yellow-400'
                    }
                  >
                    {latency ? `${latency} ms` : 'N/A'}
                  </span>
                </div>
              </div>

              <button
                onClick={handleExecuteSerialization}
                disabled={isRunning}
                className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send size={12} /> Dispatch Serialization Ingest
              </button>
            </div>
          )}

          <button
            onClick={handleReset}
            className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
          >
            Reset State
          </button>
        </div>

        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-44" />
        </div>
      </div>
    </div>
  );
}
