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

export default function AbacEngineLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'ABAC_ALLOW' | 'ABAC_ENV_BLOCK' | 'ABAC_DEPT_BLOCK'
  const [scenario, setScenario] = useState('ABAC_ALLOW');
  const [isRunning, setIsRunning] = useState(false);

  // Subject Attributes
  const [userRole, setUserRole] = useState('DOCTOR'); // 'DOCTOR' | 'NURSE'
  const [userDept, setUserDept] = useState('ONCOLOGY'); // 'ONCOLOGY' | 'CARDIOLOGY'

  // Resource Attributes
  const [recordDept, setRecordDept] = useState('ONCOLOGY');

  // Environment Attributes
  const [requestTime, setRequestTime] = useState('14:00'); // '14:00' (business) | '02:00' (after hours)
  const [requestDevice, setRequestDevice] = useState('LAPTOP'); // 'LAPTOP' (managed) | 'PHONE' (unmanaged)

  const [verificationResult, setVerificationResult] = useState('INIT');

  // Counters
  const [successCount, setSuccessCount] = useState(0);
  const [blockedCount, setBlockedCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'ABAC Gatekeeper online. Parsing Subject, Resource, and Environment attributes.',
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
          label: 'User Terminal',
          subLabel: `Context: [${userRole} • ${userDept}]`,
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // ABAC Policy Decision Point (PDP) proxy
      {
        id: 'abac_gateway',
        type: 'proxy',
        data: {
          label: 'ABAC PDP Gateway',
          subLabel:
            verificationResult === 'ALLOWED'
              ? '🟢 ALLOWED'
              : verificationResult === 'DENIED_403'
                ? '🔴 DENIED_403'
                : 'Status: Standing by 💤',
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // XACML Policy Store
      {
        id: 'policy_db',
        type: 'db',
        data: { label: 'XACML Policies', subLabel: 'Attributes Rule schema', color: '#6366f1' },
        position: { x: 260, y: 50 },
      },
      // Protected Medical service
      {
        id: 'medical_service',
        type: 'server',
        data: {
          label: 'Medical Service',
          subLabel: `Target Dept: [${recordDept}]`,
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 530, y: 190 },
      },
      // Database
      {
        id: 'database_server',
        type: 'db',
        data: { label: 'Ledger database', subLabel: 'Medical records', color: '#eab308' },
        position: { x: 760, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-proxy',
        source: 'client_app',
        target: 'abac_gateway',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-proxy-cache',
        source: 'abac_gateway',
        target: 'policy_db',
        type: 'packetEdge',
        style: { stroke: '#6366f1' },
        data: { color: '#6366f1', packets: [] },
      },
      {
        id: 'e-proxy-service',
        source: 'abac_gateway',
        target: 'medical_service',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-service-db',
        source: 'medical_service',
        target: 'database_server',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    userRole,
    userDept,
    recordDept,
    requestTime,
    requestDevice,
    verificationResult,
    setNodes,
    setEdges,
  ]);

  // Synchronize scenario configurations
  useEffect(() => {
    if (scenario === 'ABAC_ALLOW') {
      setUserRole('DOCTOR');
      setUserDept('ONCOLOGY');
      setRecordDept('ONCOLOGY');
      setRequestTime('14:00');
      setRequestDevice('LAPTOP');
    } else if (scenario === 'ABAC_ENV_BLOCK') {
      setUserRole('DOCTOR');
      setUserDept('ONCOLOGY');
      setRecordDept('ONCOLOGY');
      setRequestTime('02:00'); // after hours
      setRequestDevice('PHONE'); // unmanaged
    } else if (scenario === 'ABAC_DEPT_BLOCK') {
      setUserRole('DOCTOR');
      setUserDept('CARDIOLOGY'); // department mismatch
      setRecordDept('ONCOLOGY');
      setRequestTime('14:00');
      setRequestDevice('LAPTOP');
    }
  }, [scenario]);

  // Execute ABAC evaluation flow
  const handleExecuteABAC = () => {
    if (isRunning) return;
    setIsRunning(true);
    setVerificationResult('INIT');

    addLog(`[Client] Ingress: Request initiated. Action: "READ Patient Record #99"`, 'read');
    updateNodeData('client_app', { subLabel: 'Submitting request...' });

    // Client -> PDP Gateway
    pushPacket('e-client-proxy', '#22d3ee', false, () => {
      addLog(
        `[PDP Gateway] Intercepted. Extracting attributes. Subject: [Role: ${userRole}, Dept: ${userDept}], Environment: [Time: ${requestTime}, Device: ${requestDevice}].`,
        'system'
      );
      updateNodeData('abac_gateway', { subLabel: 'Extracting attributes...' });

      // Gateway -> Policy Database
      pushPacket(
        'e-proxy-cache',
        '#6366f1',
        false,
        () => {
          addLog(
            '[XACML Policy Store] Evaluating XACML schema rules against attributes...',
            'system'
          );

          // Compute rule verification
          const isRoleOk = userRole === 'DOCTOR';
          const isDeptOk = userDept === recordDept;
          const isTimeOk = requestTime === '14:00';
          const isDeviceOk = requestDevice === 'LAPTOP';

          const isAllowed = isRoleOk && isDeptOk && isTimeOk && isDeviceOk;

          pushPacket('e-proxy-cache', '#6366f1', true, () => {
            if (isAllowed) {
              setVerificationResult('ALLOWED');
              addLog(
                '🟢 [PDP Gateway] ACCESS GRANTED! All subject, resource, and environment attributes match criteria.',
                'success'
              );
              updateNodeData('abac_gateway', { subLabel: 'Allowed (Forwarding) 🟢' });

              // Forward to service and database
              pushPacket('e-proxy-service', '#3b82f6', false, () => {
                updateNodeData('medical_service', { subLabel: 'Authorized Reading...' });

                pushPacket(
                  'e-service-db',
                  '#eab308',
                  false,
                  () => {
                    addLog('[PostgreSQL] Record #99 read committed.', 'success');

                    pushPacket('e-service-db', '#eab308', true, () => {
                      pushPacket('e-proxy-service', '#3b82f6', true, () => {
                        updateNodeData('medical_service', {
                          subLabel: `Target Dept: [${recordDept}]`,
                        });

                        pushPacket(
                          'e-client-proxy',
                          '#10b981',
                          true,
                          () => {
                            setSuccessCount((prev) => prev + 1);
                            addLog(
                              '🎉 Success! Client retrieved Patient Record #99 successfully.',
                              'success'
                            );
                            setVerificationResult('INIT');
                            setIsRunning(false);
                          },
                          '200 OK'
                        );
                      });
                    });
                  },
                  'SELECT'
                );
              });
            } else {
              // REJECTED!
              setBlockedCount((prev) => prev + 1);
              setVerificationResult('DENIED_403');
              addLog(`❌ [PDP Gateway] ACCESS DENIED! Policy rule violation detected.`, 'error');

              if (!isDeptOk) {
                addLog(
                  `- Reason: Department mismatch (Subject: ${userDept} vs Resource: ${recordDept}).`,
                  'error'
                );
              }
              if (!isTimeOk) {
                addLog(
                  `- Reason: Out of business hours constraint (Request Time: ${requestTime} AM).`,
                  'error'
                );
              }
              if (!isDeviceOk) {
                addLog(
                  `- Reason: Unmanaged device security posture violation (Request Device: ${requestDevice}).`,
                  'error'
                );
              }

              updateNodeData('abac_gateway', { subLabel: '403 Forbidden 🔴' });

              // Return 403 back to client
              pushPacket(
                'e-client-proxy',
                '#f43f5e',
                true,
                () => {
                  addLog(
                    '❌ [Client] Received HTTP 403 Forbidden. Core backend service was insulated from access.',
                    'error'
                  );
                  setVerificationResult('INIT');
                  setIsRunning(false);
                },
                '403 FORBIDDEN'
              );
            }
          });
        },
        'EVAL_RULES'
      );
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setUserRole('DOCTOR');
    setUserDept('ONCOLOGY');
    setRecordDept('ONCOLOGY');
    setRequestTime('14:00');
    setRequestDevice('LAPTOP');
    setVerificationResult('INIT');
    setSuccessCount(0);
    setBlockedCount(0);
    setIsRunning(false);
    addLog('ABAC Gatekeeper state reset.', 'system');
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
            ABAC PDP Gatekeeper
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">ABAC Policy Decision Point (Gateway)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#6366f1] rounded-full inline-block" />
            <span className="text-pink-400">XACML Policy Information Point (PIP)</span>
          </div>
        </div>
      </div>

      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Lock className="text-[var(--sb-accent-ink)]" size={24} /> ABAC Engine
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: ATTRIBUTE-BASED ACCESS CONTROL
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Static roles (RBAC) lack fine-grained, contextual awareness.{' '}
          <strong>Attribute-Based Access Control (ABAC)</strong> solves this. Decision points (PDP)
          evaluate access requests by combining attributes from the <strong>Subject</strong> (role,
          department), the <strong>Resource</strong> (confidentiality, department), and the{' '}
          <strong>Environment</strong> (request time, device posture), offering ultimate security
          granularity.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Attribute Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'ABAC_ALLOW', label: 'Match (Allow)' },
                { id: 'ABAC_ENV_BLOCK', label: 'Env Block (Time/Device)' },
                { id: 'ABAC_DEPT_BLOCK', label: 'Dept Block' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched signed JWT attributes scenario: "${tab === 'ABAC_ALLOW' ? 'Attribute Alignment Match' : tab === 'ABAC_ENV_BLOCK' ? 'Environmental Constraint Violation' : 'Subject-Resource Department Mismatch'}".`,
                    'system'
                  );
                  setVerificationResult('INIT');
                }
              }}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Dynamic Attribute Evaluation
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Subject Dept:</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">{userDept}</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1">
                <span className="text-slate-500">Resource Dept:</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">{recordDept}</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1">
                <span className="text-slate-500">Request Time:</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">{requestTime}</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1">
                <span className="text-slate-500">Request Device:</span>
                <span className="text-[var(--sb-accent-ink)] font-bold">{requestDevice}</span>
              </div>
            </div>

            <button
              onClick={handleExecuteABAC}
              disabled={isRunning}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Execute ABAC Evaluation
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Security Metrics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Authorized Accesses:</span>
                <span className="text-emerald-400 font-bold">{successCount} OK</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                <span className="text-rose-500 font-bold">Policy Rejections (403):</span>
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
