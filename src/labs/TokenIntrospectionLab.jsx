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
  Database,
  Server,
  Cpu,
  ShieldCheck,
  Lock,
} from 'lucide-react';

export default function TokenIntrospectionLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'INTROSPECT_VALID' | 'INTROSPECT_REVOKED'
  const [scenario, setScenario] = useState('INTROSPECT_VALID');
  const [isRunning, setIsRunning] = useState(false);

  // States
  const [isTokenActive, setIsTokenActive] = useState(true);
  const [verificationResult, setVerificationResult] = useState('INIT'); // 'INIT' | 'ACTIVE' | 'REVOKED'

  // Counters
  const [successCount, setSuccessCount] = useState(0);
  const [blockedCount, setBlockedCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Token Introspection Engine active. Authorization Server listening on RFC 7662 /introspect endpoint.',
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
          label: 'Web Client',
          subLabel: 'Opaque Key: "ref_abc123"',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Resource Server (Billing)
      {
        id: 'resource_server',
        type: 'server',
        data: {
          label: 'Resource Server',
          subLabel:
            verificationResult === 'ACTIVE'
              ? '🟢 Token Verified: ACTIVE'
              : verificationResult === 'REVOKED'
                ? '🔴 Token Denied: EXPIRED'
                : 'Status: Standing by 💤',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 300, y: 190 },
      },
      // Authorization Server (Okta/Keycloak)
      {
        id: 'auth_server',
        type: 'proxy',
        data: {
          label: 'Auth Server (Okta)',
          subLabel: isTokenActive
            ? 'Session state: ref_abc123 [ACTIVE]'
            : 'Session state: ref_abc123 [REVOKED]',
          color: isTokenActive ? '#10b981' : '#f43f5e',
          size: 95,
          isInteractive: true,
        },
        position: { x: 300, y: 50 },
      },
      // Database
      {
        id: 'database_server',
        type: 'db',
        data: { label: 'Ledger database', subLabel: 'Committed ledger', color: '#eab308' },
        position: { x: 580, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-resource',
        source: 'client_app',
        target: 'resource_server',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-resource-auth',
        source: 'resource_server',
        target: 'auth_server',
        type: 'packetEdge',
        style: { stroke: '#ec4899', strokeDasharray: '3 3' },
        data: { color: '#ec4899', packets: [] },
      },
      {
        id: 'e-service-db',
        source: 'resource_server',
        target: 'database_server',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, isTokenActive, verificationResult, setNodes, setEdges]);

  // Synchronize scenario configuration properties
  useEffect(() => {
    if (scenario === 'INTROSPECT_VALID') {
      setIsTokenActive(true);
    } else {
      setIsTokenActive(false);
    }
  }, [scenario]);

  // Execute Token Introspection Flow
  const handleExecuteIntrospection = () => {
    if (isRunning) return;
    setIsRunning(true);
    setVerificationResult('INIT');

    addLog(
      "[Client] Ingress: Request initiated. Authorization: Bearer 'ref_abc123' (Opaque Reference Token)",
      'read'
    );
    updateNodeData('client_app', { subLabel: 'Querying Resource Server...' });

    // Client -> Resource Server
    pushPacket('e-client-resource', '#22d3ee', false, () => {
      addLog(
        '[Resource Server] Opaque token detected. Querying Authorization Server via RFC 7662 POST /introspect...',
        'system'
      );
      updateNodeData('resource_server', { subLabel: 'Introspecting Opaque Token...' });

      // Resource Server -> Auth Server
      pushPacket(
        'e-resource-auth',
        '#ec4899',
        false,
        () => {
          addLog(
            `[Auth Server] Introspect query: Checking session DB for "ref_abc123". Active: ${isTokenActive.toString()}`,
            'system'
          );

          pushPacket('e-resource-auth', '#ec4899', true, () => {
            if (isTokenActive) {
              setVerificationResult('ACTIVE');
              addLog(
                "🟢 [Resource Server] Introspection success: { active: true, scope: 'write', sub: 'john_doe' }.",
                'success'
              );
              updateNodeData('resource_server', { subLabel: 'Token Active (Allowed) 🟢' });

              // Forward to DB
              pushPacket(
                'e-service-db',
                '#eab308',
                false,
                () => {
                  addLog('[PostgreSQL DB] Transaction committed successfully.', 'success');

                  pushPacket('e-service-db', '#eab308', true, () => {
                    pushPacket(
                      'e-client-resource',
                      '#10b981',
                      true,
                      () => {
                        setSuccessCount((prev) => prev + 1);
                        addLog(
                          '🎉 Success! Client transaction executed successfully. HTTP 200 OK.',
                          'success'
                        );
                        updateNodeData('client_app', { subLabel: 'Opaque Key: "ref_abc123"' });
                        setVerificationResult('INIT');
                        setIsRunning(false);
                      },
                      '200 OK'
                    );
                  });
                },
                'SQL_COMMIT'
              );
            } else {
              // Token is REVOKED/EXPIRED
              setBlockedCount((prev) => prev + 1);
              setVerificationResult('REVOKED');
              addLog(
                '❌ [Resource Server] Introspection failed: { active: false }. Reference token is invalid or has been revoked.',
                'error'
              );
              updateNodeData('resource_server', { subLabel: '401 Unauthorized 🔴' });

              // Return 401 back to client
              pushPacket(
                'e-client-resource',
                '#f43f5e',
                true,
                () => {
                  addLog('❌ [Client] Received HTTP 401 Unauthorized. Access denied.', 'error');
                  updateNodeData('client_app', { subLabel: 'Opaque Key: "ref_abc123"' });
                  setVerificationResult('INIT');
                  setIsRunning(false);
                },
                '401 UNAUTHORIZED'
              );
            }
          });
        },
        'POST /introspect'
      );
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setIsTokenActive(true);
    setVerificationResult('INIT');
    setSuccessCount(0);
    setBlockedCount(0);
    setIsRunning(false);
    addLog('Token Introspection Engine state reset.', 'system');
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

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            Token Introspection
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#ec4899] rounded-full inline-block animate-pulse" />
            <span className="text-pink-400">Introspect Back-channel queries (Pink)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block" />
            <span className="text-emerald-400 font-bold">Session State: ref_abc123 [ACTIVE]</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block" />
            <span className="text-rose-500 font-bold">Session State: ref_abc123 [REVOKED]</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Lock className="text-[var(--sb-accent-ink)]" size={24} /> Introspection
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: RFC 7662 REFERENCE TOKEN VERIFICATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Self-contained JWT tokens cannot be revoked instantly without complex distributed
          blacklists. <strong>Token Introspection (RFC 7662)</strong> solves this by using opaque
          reference tokens (random keys). The Resource Server cannot decode the key locally.
          Instead, on every request, it queries the <strong>Authorization Server</strong>{' '}
          back-channel, checking session states and retrieving scopes dynamically.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Token Status
            </h4>
            <ClientTabs
              tabs={[
                { id: 'INTROSPECT_VALID', label: 'Active Token' },
                { id: 'INTROSPECT_REVOKED', label: 'Revoked Token' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched reference token session state: "${tab === 'INTROSPECT_VALID' ? 'ACTIVE' : 'REVOKED/EXPIRED'}".`,
                    'system'
                  );
                  setVerificationResult('INIT');
                }
              }}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Commit Operations
            </h4>
            <p className="text-[11px] text-slate-400">
              Trigger a write query. In Active Token mode, Okta confirms validity and transaction
              commits. In Revoked Token mode, the gatekeeper blocks the query at the API edge!
            </p>

            <button
              onClick={handleExecuteIntrospection}
              disabled={isRunning}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Execute Introspect Verification
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Security Metrics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Authorized Commits:</span>
                <span className="text-emerald-400 font-bold">{successCount} OK</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                <span className="text-rose-500 font-bold">Unauthorized Rejections (401):</span>
                <span className="text-rose-400 font-semibold">{blockedCount} blocked</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Security State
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
