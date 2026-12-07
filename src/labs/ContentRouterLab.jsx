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
  Activity,
} from 'lucide-react';

export default function ContentRouterLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const [isRunning, setIsRunning] = useState(false);
  const [activePayload, setActivePayload] = useState('REGULAR'); // 'VIP' | 'REGULAR' | 'ALERT'

  // Statistics counters
  const [premiumCount, setPremiumCount] = useState(0);
  const [standardCount, setStandardCount] = useState(0);
  const [alertCount, setAlertCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Content-Based Router engine online. Inspecting JSON payload properties.',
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
          label: 'Web Publisher',
          subLabel: 'Ingesting events...',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Content-Based Router Proxy
      {
        id: 'content_router',
        type: 'proxy',
        data: {
          label: 'Content Router',
          subLabel: isRunning ? '⚡ Parsing Payload...' : 'Status: Standing by 💤',
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },

      // Target queues
      {
        id: 'premium_handler',
        type: 'server',
        data: {
          label: 'Premium Queue (VIP)',
          subLabel: `Buffered: ${premiumCount} tasks`,
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 550, y: 50 },
      },
      {
        id: 'standard_handler',
        type: 'server',
        data: {
          label: 'Standard Queue',
          subLabel: `Buffered: ${standardCount} tasks`,
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 190 },
      },
      {
        id: 'alert_handler',
        type: 'server',
        data: {
          label: 'Security Alert Bus',
          subLabel: `Active Alerts: ${alertCount}`,
          color: '#ec4899',
          isInteractive: true,
        },
        position: { x: 550, y: 330 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-router',
        source: 'client_app',
        target: 'content_router',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-router-premium',
        source: 'content_router',
        target: 'premium_handler',
        type: 'packetEdge',
        style: { stroke: '#a855f7' },
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-router-standard',
        source: 'content_router',
        target: 'standard_handler',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-router-alert',
        source: 'content_router',
        target: 'alert_handler',
        type: 'packetEdge',
        style: { stroke: '#ec4899' },
        data: { color: '#ec4899', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [premiumCount, standardCount, alertCount, isRunning, setNodes, setEdges]);

  // Execute Content-Based Routing Flow
  const handlePublishPayload = () => {
    if (isRunning) return;
    setIsRunning(true);

    const nextId = 'evt_' + (Date.now() % 1000);
    const jsonStr =
      activePayload === 'VIP'
        ? `{"id":"${nextId}","type":"VIP","amount":5000}`
        : activePayload === 'ALERT'
          ? `{"id":"${nextId}","type":"ALERT","details":"Malware_Blocked"}`
          : `{"id":"${nextId}","type":"REGULAR","amount":10}`;

    addLog(`[Client] Publishing JSON payload to routing pool: ${jsonStr}`, 'read');
    updateNodeData('client_app', { subLabel: 'Publishing packet...' });

    // Client -> Content Router
    pushPacket(
      'e-client-router',
      '#22d3ee',
      false,
      () => {
        addLog(`[Content Router] Evaluating payload metadata. Reading key 'type'...`, 'system');
        updateNodeData('content_router', { subLabel: `Checking 'type' key...` });

        let targetEdge = 'e-router-standard';
        let targetNode = 'standard_handler';
        let nodeLabel = 'Standard Queue';

        if (activePayload === 'VIP') {
          targetEdge = 'e-router-premium';
          targetNode = 'premium_handler';
          nodeLabel = 'Premium Queue (VIP)';
        } else if (activePayload === 'ALERT') {
          targetEdge = 'e-router-alert';
          targetNode = 'alert_handler';
          nodeLabel = 'Security Alert Bus';
        }

        // Router -> Target Queue
        setTimeout(() => {
          addLog(
            `[Content Router] Routing match: detected type "${activePayload}". Re-directing packet to ${nodeLabel}...`,
            'success'
          );
          updateNodeData('content_router', { subLabel: 'Routing Complete!' });

          pushPacket(
            targetEdge,
            activePayload === 'VIP' ? '#a855f7' : activePayload === 'ALERT' ? '#ec4899' : '#3b82f6',
            false,
            () => {
              if (activePayload === 'VIP') setPremiumCount((c) => c + 1);
              else if (activePayload === 'ALERT') setAlertCount((c) => c + 1);
              else setStandardCount((c) => c + 1);

              addLog(
                `[${nodeLabel}] Buffered packet "${nextId}" successfully. Transaction completed.`,
                'success'
              );

              pushPacket(targetEdge, '#10b981', true, () => {
                pushPacket(
                  'e-client-router',
                  '#10b981',
                  true,
                  () => {
                    updateNodeData('client_app', { subLabel: 'Web Publisher' });
                    updateNodeData('content_router', { subLabel: 'Status: Standing by 💤' });
                    setIsRunning(false);
                  },
                  '200 OK'
                );
              });
            },
            `ROUT_TO_${activePayload}`
          );
        }, 1000);
      },
      'JSON_PAYLOAD'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setPremiumCount(0);
    setStandardCount(0);
    setAlertCount(0);
    setIsRunning(false);
    addLog('Content-Based Router simulation state reset.', 'system');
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
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            Content-Based Routing
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">Premium Queue (High value VIP writes)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#ec4899] rounded-full inline-block" />
            <span className="text-pink-400">Security Alert Bus (Real-time alerting)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> Content Router
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: ENTERPRISE CONTENT-BASED MESSAGING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          In large enterprise systems, a single monolithic input stream quickly overflows. To scale
          individual handlers, we need to route messages dynamically. The{' '}
          <strong>Content-Based Router Pattern</strong> intercepts incoming message payloads,
          inspects their internal values (headers, keys, or metadata), and dynamically redirects
          them to isolated dedicated downstream processing queues on the fly.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Ingress Payload Type
            </h4>
            <ClientTabs
              tabs={[
                { id: 'REGULAR', label: 'Standard checkout' },
                { id: 'VIP', label: 'VIP transaction' },
                { id: 'ALERT', label: 'Security Alert log' },
              ]}
              activeTab={activePayload}
              onTabChange={(tab) => !isRunning && setActivePayload(tab)}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Routing Execution
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Payload value 'type':</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">{activePayload}</span>
              </div>
            </div>

            <button
              onClick={handlePublishPayload}
              disabled={isRunning}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Ingest & Route Payload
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
