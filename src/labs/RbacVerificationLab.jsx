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
  Database,
  Server,
  Timer,
  ShieldCheck,
  Lock,
} from 'lucide-react';

export default function RbacVerificationLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'ADMIN_COMMIT' | 'STAFF_COMMIT' | 'GUEST_BLOCK'
  const [scenario, setScenario] = useState('ADMIN_COMMIT');
  const [isRunning, setIsRunning] = useState(false);

  // States
  const [userRole, setUserLocation] = useState('ADMIN'); // 'ADMIN' | 'STAFF' | 'GUEST'
  const [verificationResult, setVerificationResult] = useState('INIT'); // 'INIT' | 'ALLOWED' | 'DENIED_403'

  // Counters
  const [successCount, setSuccessCount] = useState(0);
  const [blockedCount, setBlockedCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'RBAC Security Interceptor active. Validating JSON Web Tokens on API gateway routes.',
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
          label: 'Client Connection',
          subLabel: `Signed JWT: [Role: ${userRole}]`,
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // RBAC Gatekeeper Interceptor proxy
      {
        id: 'rbac_gateway',
        type: 'proxy',
        data: {
          label: 'RBAC Interceptor',
          subLabel:
            verificationResult === 'ALLOWED'
              ? '🟢 Verification: ALLOW'
              : verificationResult === 'DENIED_403'
                ? '🔴 Verification: DENIED_403'
                : 'Status: Standing by 💤',
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Permission Rule Table cache
      {
        id: 'rule_table',
        type: 'db',
        data: {
          label: 'RBAC Rules Cache',
          subLabel: 'Roles: [Guest, Staff, Admin]',
          color: '#6366f1',
        },
        position: { x: 260, y: 50 },
      },
      // Downstream billing write service
      {
        id: 'billing_service',
        type: 'server',
        data: {
          label: 'Billing Service',
          subLabel: 'Role authorization secured',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 530, y: 190 },
      },
      // Accounting ledger SQL DB
      {
        id: 'database_server',
        type: 'db',
        data: { label: 'PostgreSQL DB', subLabel: 'Transactional Ledger', color: '#eab308' },
        position: { x: 760, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-proxy',
        source: 'client_app',
        target: 'rbac_gateway',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-proxy-cache',
        source: 'rbac_gateway',
        target: 'rule_table',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },
      {
        id: 'e-proxy-service',
        source: 'rbac_gateway',
        target: 'billing_service',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-service-db',
        source: 'billing_service',
        target: 'database_server',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, userRole, verificationResult, setNodes, setEdges]);

  // Synchronize scenario configuration properties
  useEffect(() => {
    if (scenario === 'ADMIN_COMMIT') {
      setUserLocation('ADMIN');
    } else if (scenario === 'STAFF_COMMIT') {
      setUserLocation('STAFF');
    } else if (scenario === 'GUEST_BLOCK') {
      setUserLocation('GUEST');
    }
  }, [scenario]);

  // Execute RBAC Transaction Auth Flow
  const handleExecuteRBAC = (operationType = 'DELETE') => {
    if (isRunning) return;
    setIsRunning(true);
    setVerificationResult('INIT');

    addLog(
      `[Client] Ingress: Request initiated. Operation: "${operationType} /charges/id-109".`,
      'read'
    );
    updateNodeData('client_app', { subLabel: `HTTP ${operationType}...` });

    // Client -> Gateway
    pushPacket('e-client-proxy', '#22d3ee', false, () => {
      addLog(
        `[RBAC Interceptor] Intercepted request. Extracting role claim from signed JWT: "${userRole}".`,
        'system'
      );
      updateNodeData('rbac_gateway', { subLabel: 'Extracting JWT claims...' });

      // Gateway -> Rules Cache check
      pushPacket(
        'e-proxy-cache',
        '#6366f1',
        false,
        () => {
          addLog(`[RBAC Rules Cache] Querying role permissions mapping: "${userRole}".`, 'system');

          // Check permission match
          // Rules: ADMIN gets READ/WRITE/DELETE, STAFF gets READ/WRITE, GUEST gets READ only!
          let isAuthorized = false;
          if (userRole === 'ADMIN') isAuthorized = true;
          else if (userRole === 'STAFF' && operationType !== 'DELETE') isAuthorized = true;
          else if (userRole === 'GUEST' && operationType === 'GET') isAuthorized = true;

          pushPacket('e-proxy-cache', '#6366f1', true, () => {
            if (isAuthorized) {
              setVerificationResult('ALLOWED');
              addLog(
                `🟢 [RBAC Interceptor] AUTHORIZED! Role "${userRole}" possesses permission "${operationType}". Forwarding downstream.`,
                'success'
              );
              updateNodeData('rbac_gateway', { subLabel: 'Allowed (Proxying) 🟢' });

              // Forward downstream to Billing -> Postgres
              pushPacket('e-proxy-service', '#3b82f6', false, () => {
                addLog(
                  '[Billing Service] Received authorized transaction. Commiting ledger SQL changes...',
                  'system'
                );
                updateNodeData('billing_service', { subLabel: 'Executing SQL...' });

                pushPacket(
                  'e-service-db',
                  '#eab308',
                  false,
                  () => {
                    addLog('[PostgreSQL DB] Committed rows successfully.', 'success');

                    pushPacket('e-service-db', '#eab308', true, () => {
                      pushPacket('e-proxy-service', '#3b82f6', true, () => {
                        updateNodeData('billing_service', {
                          subLabel: 'Role authorization secured',
                        });

                        pushPacket(
                          'e-client-proxy',
                          '#10b981',
                          true,
                          () => {
                            setSuccessCount((prev) => prev + 1);
                            addLog(
                              `🎉 Success! Client transaction executed successfully. HTTP 200 OK.`,
                              'success'
                            );
                            updateNodeData('client_app', {
                              subLabel: `Signed JWT: [Role: ${userRole}]`,
                            });
                            setVerificationResult('INIT');
                            setIsRunning(false);
                          },
                          '200 OK'
                        );
                      });
                    });
                  },
                  'SQL_COMMIT'
                );
              });
            } else {
              // UNAUTHORIZED! Block instantly at Gateway
              setBlockedCount((prev) => prev + 1);
              setVerificationResult('DENIED_403');
              addLog(
                `❌ [RBAC Interceptor] ACCESS DENIED! Role "${userRole}" lacks mandatory permission "${operationType}". Request rejected.`,
                'error'
              );
              updateNodeData('rbac_gateway', { subLabel: '403 Forbidden 🔴' });

              pushPacket(
                'e-client-proxy',
                '#f43f5e',
                true,
                () => {
                  addLog(
                    '❌ [Client] Received HTTP 403 Forbidden. Core billing microservice remained isolated and untouched.',
                    'error'
                  );
                  updateNodeData('client_app', { subLabel: `Access Denied ❌` });
                  setVerificationResult('INIT');
                  setIsRunning(false);
                },
                '403 FORBIDDEN'
              );
            }
          });
        },
        `role:${userRole}`
      );
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setUserLocation('ADMIN');
    setVerificationResult('INIT');
    setSuccessCount(0);
    setBlockedCount(0);
    setIsRunning(false);
    addLog('RBAC Security Interceptor state reset.', 'system');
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
            RBAC Gatekeeper
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">RBAC Gateway Interceptor (Enforces policy)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#6366f1] rounded-full inline-block" />
            <span className="text-pink-400 font-bold">In-Memory Permission Schema Cache</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Lock className="text-[var(--sb-accent-ink)]" size={24} /> RBAC Verification
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: GATEWAY ROLE-BASED ACCESS CONTROL
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Allowing unauthorized client transactions to reach core backend microservices compromises
          system security and wastes server resources.{' '}
          <strong>Role-Based Access Control (RBAC)</strong> secures API gateways. An{' '}
          <strong>RBAC Interceptor</strong> extracts signed JWT role claims, verifies permission
          mappings inside an in-memory cache, and rejects unauthorized requests instantly before
          they touch backend nodes.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Signed JWT Role
            </h4>
            <ClientTabs
              tabs={[
                { id: 'ADMIN_COMMIT', label: 'Admin (Full access)' },
                { id: 'STAFF_COMMIT', label: 'Staff (Partial write)' },
                { id: 'GUEST_BLOCK', label: 'Guest (Read only)' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched signed JWT client role token to: "${tab === 'ADMIN_COMMIT' ? 'ADMIN' : tab === 'STAFF_COMMIT' ? 'STAFF' : 'GUEST'}".`,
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
              Trigger a DELETE ledger operation. Admin will proceed successfully. Staff has write
              but lacks delete, and Guest has read-only. Un-authorized queries are blocked
              instantly!
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => handleExecuteRBAC('DELETE')}
                disabled={isRunning}
                className="flex-1 bg-red-500 hover:bg-red-400 text-white font-bold py-1.5 rounded text-xs cursor-pointer disabled:opacity-50 font-mono"
              >
                DELETE /charges
              </button>
              <button
                onClick={() => handleExecuteRBAC('POST')}
                disabled={isRunning}
                className="flex-1 sb-btn-primary py-1.5 rounded text-xs cursor-pointer disabled:opacity-50 font-mono"
              >
                POST /charges
              </button>
            </div>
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
                <span className="text-rose-500 font-bold">Unauthorized Rejections (403):</span>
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
