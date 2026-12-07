import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Play,
  RefreshCw,
  Send,
  Network,
  Shield,
  Cpu,
  Sliders,
  Server,
  MessageSquare,
  AlertTriangle,
  Key,
} from 'lucide-react';

export default function ServiceMeshLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'SIDECAR_MTLS' | 'CIRCUIT_BREAKER' | 'CANARY_ROUTING'
  const [scenario, setScenario] = useState('SIDECAR_MTLS');
  const [isRunning, setIsRunning] = useState(false);

  // Configuration States
  const [canarySplit, setCanarySplit] = useState(20); // % allocated to v2 (canary)
  const [circuitBreakerState, setCircuitBreakerState] = useState('CLOSED'); // 'CLOSED' | 'OPEN' | 'HALF_OPEN'
  const [failCount, setFailCount] = useState(0);

  // Lifecycle States
  const [isServiceBOffline, setIsServiceBOffline] = useState(false);
  const [isMtlsActive, setIsMtlsActive] = useState(true);
  const [routingIndex, setRoutingIndex] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Service Mesh controller initialized. Envoy proxies sidecars listening on pod network interfaces.',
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
    const showCanary = scenario === 'CANARY_ROUTING';

    const layoutNodes = [
      // 1. Client App
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Web UI Client',
          subLabel: 'Port: 3000',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // 2. Pod A (Service A App + Envoy Sidecar)
      {
        id: 'service_a_app',
        type: 'server',
        data: {
          label: 'AuthService (Node)',
          subLabel: 'Container A App',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 210, y: 190 },
      },
      {
        id: 'sidecar_a',
        type: 'proxy',
        data: {
          label: 'Envoy Sidecar A',
          subLabel: circuitBreakerState === 'OPEN' ? '⚡ CB: OPEN ⚠️' : 'Intercepting Loopback',
          color: circuitBreakerState === 'OPEN' ? '#f43f5e' : '#10b981',
          size: 90,
          isInteractive: true,
        },
        position: { x: 380, y: 190 },
      },
      // 3. Pod B (Envoy Sidecar B + Service B App)
      {
        id: 'sidecar_b',
        type: 'proxy',
        data: {
          label: 'Envoy Sidecar B',
          subLabel: 'Service B Proxy',
          color: '#10b981',
          size: 90,
          isInteractive: true,
        },
        position: { x: 620, y: 80 },
      },
      {
        id: 'service_b_app',
        type: 'server',
        data: {
          label: 'BillingService v1',
          subLabel: isServiceBOffline ? 'Status: CRASHED ❌' : 'Container B App',
          color: '#a855f7',
          isCrashed: isServiceBOffline,
          isInteractive: true,
        },
        position: { x: 790, y: 80 },
      },
      // 4. Istio Control Plane (Bottom)
      {
        id: 'control_plane',
        type: 'server',
        data: {
          label: 'Istio Control Plane',
          subLabel: 'Pushes xDS configurations',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 400, y: 390 },
      },
    ];

    if (showCanary) {
      layoutNodes.push(
        {
          id: 'sidecar_b_v2',
          type: 'proxy',
          data: {
            label: 'Envoy Sidecar B v2',
            subLabel: 'Canary Proxy',
            color: '#10b981',
            size: 90,
            isInteractive: true,
          },
          position: { x: 620, y: 280 },
        },
        {
          id: 'service_b_v2_app',
          type: 'server',
          data: {
            label: 'BillingService v2 (Canary)',
            subLabel: 'Container B v2 App',
            color: '#a855f7',
            isInteractive: true,
          },
          position: { x: 790, y: 280 },
        }
      );
    }

    // Build edges
    const layoutEdges = [
      // Client -> Pod A App
      {
        id: 'e-client-servicea',
        source: 'client_app',
        target: 'service_a_app',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      // App A -> local loopback sidecar
      {
        id: 'e-servicea-sidecara',
        source: 'service_a_app',
        target: 'sidecar_a',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },

      // Sidecar A -> Sidecar B (mTLS link)
      {
        id: 'e-sidecara-sidecarb',
        source: 'sidecar_a',
        target: 'sidecar_b',
        type: 'packetEdge',
        style: { stroke: isMtlsActive ? '#10b981' : '#a855f7', strokeWidth: isMtlsActive ? 3 : 1 },
        data: { color: isMtlsActive ? '#10b981' : '#a855f7', packets: [] },
      },
      // Sidecar B -> App B local loopback
      {
        id: 'e-sidecarb-serviceb',
        source: 'sidecar_b',
        target: 'service_b_app',
        type: 'packetEdge',
        style: { stroke: '#10b981' },
        data: { color: '#10b981', packets: [] },
      },

      // Control Plane xDS channels
      {
        id: 'e-cp-sidecara',
        source: 'control_plane',
        target: 'sidecar_a',
        type: 'packetEdge',
        style: { stroke: '#eab308', strokeDasharray: '4 4' },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-cp-sidecarb',
        source: 'control_plane',
        target: 'sidecar_b',
        type: 'packetEdge',
        style: { stroke: '#eab308', strokeDasharray: '4 4' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    if (showCanary) {
      layoutEdges.push(
        {
          id: 'e-sidecara-sidecarb2',
          source: 'sidecar_a',
          target: 'sidecar_b_v2',
          type: 'packetEdge',
          style: { stroke: '#10b981' },
          data: { color: '#10b981', packets: [] },
        },
        {
          id: 'e-sidecarb2-serviceb2',
          source: 'sidecar_b_v2',
          target: 'service_b_v2_app',
          type: 'packetEdge',
          style: { stroke: '#10b981' },
          data: { color: '#10b981', packets: [] },
        },
        {
          id: 'e-cp-sidecarb2',
          source: 'control_plane',
          target: 'sidecar_b_v2',
          type: 'packetEdge',
          style: { stroke: '#eab308', strokeDasharray: '4 4' },
          data: { color: '#eab308', packets: [] },
        }
      );
    }

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, circuitBreakerState, isServiceBOffline, isMtlsActive, setNodes, setEdges]);

  // Push new routing rules from control plane
  const handlePushConfig = () => {
    if (isRunning) return;
    setIsRunning(true);
    addLog('[Control Plane] Push updated routing policies (xDS APIs)...', 'write');

    // Simulate config packet propagation
    pushPacket('e-cp-sidecara', '#eab308', false, () => {
      addLog('[Sidecar A] Envoy routing tables updated successfully.', 'success');

      if (scenario === 'CANARY_ROUTING') {
        addLog(
          `[Sidecar A] Configured canary traffic weight: v1= ${100 - canarySplit}%, v2= ${canarySplit}%.`,
          'success'
        );
      }

      setIsRunning(false);
    });
  };

  // Run transparent routing simulation
  const handleRunRequest = () => {
    if (isRunning) return;
    setIsRunning(true);

    addLog('[Client] Fire HTTP request GET /checkout', 'read');
    updateNodeData('client_app', { subLabel: 'Requesting checkout...' });

    // 1. Client -> Service App A
    pushPacket('e-client-servicea', '#22d3ee', false, () => {
      addLog(
        '[AuthService] Processing business logic. Invoking Billing Service: GET http://billing-service/pay',
        'system'
      );
      updateNodeData('service_a_app', { subLabel: 'Calling Billing...' });

      // 2. Intercepted by Sidecar A (Envoy)
      pushPacket('e-servicea-sidecara', '#10b981', false, () => {
        addLog(
          '[Sidecar A] Envoy intercepted outgoing plaintext loopback HTTP. Enhancing packet headers.',
          'system'
        );

        if (scenario === 'CIRCUIT_BREAKER' && circuitBreakerState === 'OPEN') {
          addLog(
            '💥 [Sidecar A] Envoy Circuit Breaker is OPEN! Request blocked instantly on the local pod. Returning fallback 503 cached response.',
            'error'
          );
          updateNodeData('sidecar_a', { subLabel: '⚡ CB: OPEN (Blocked) ⚠️' });

          // Return failure path back instantly
          pushPacket('e-servicea-sidecara', '#f43f5e', true, () => {
            pushPacket(
              'e-client-servicea',
              '#f43f5e',
              true,
              () => {
                addLog(
                  '❌ [Simulation Rejected] Client received local 503 Service Unavailable (Fast Fallback). Network load prevented.',
                  'error'
                );
                updateNodeData('client_app', { subLabel: 'Fallback view rendered' });
                updateNodeData('service_a_app', { subLabel: 'AuthService (Node)' });
                setIsRunning(false);
              },
              '503 Fallback'
            );
          });
          return;
        }

        // 3. Determine Routing target (v1 vs v2 Canary check)
        let targetSidecar = 'sidecar_b';
        let targetSidecarEdge = 'e-sidecara-sidecarb';
        let targetAppEdge = 'e-sidecarb-serviceb';
        let targetApp = 'service_b_app';
        let targetOffline = isServiceBOffline;
        let selectedVersionName = 'v1';

        if (scenario === 'CANARY_ROUTING') {
          const randVal = Math.random() * 100;
          if (randVal < canarySplit) {
            targetSidecar = 'sidecar_b_v2';
            targetSidecarEdge = 'e-sidecara-sidecarb2';
            targetAppEdge = 'e-sidecarb2-serviceb2';
            targetApp = 'service_b_v2_app';
            targetOffline = false;
            selectedVersionName = 'v2 (Canary)';
            addLog(
              `[Sidecar A] Routing evaluation: Rolled ${Math.floor(randVal)}. Directing query packet to Canary ${selectedVersionName}.`,
              'replicate'
            );
          } else {
            addLog(
              `[Sidecar A] Routing evaluation: Rolled ${Math.floor(randVal)}. Directing query packet to Stable v1.`,
              'replicate'
            );
          }
        }

        // Complete Handshake if mTLS is active
        if (isMtlsActive) {
          addLog(
            `[Sidecar A] Upgrading connection. Commencing mutual TLS cryptographic handshake.`,
            'system'
          );
        }

        // Sidecar A -> Sidecar B
        pushPacket(
          targetSidecarEdge,
          isMtlsActive ? '#10b981' : '#a855f7',
          false,
          () => {
            if (isMtlsActive) {
              addLog(
                `[Sidecar B] Handshake complete. Verified client certificates. Packet decrypted from mTLS wire.`,
                'success'
              );
            }

            if (targetOffline) {
              // Simulated crash or failure
              addLog(
                `❌ [Sidecar B] Request failed: Connection refused on localhost port 8080 (Service B is Offline).`,
                'error'
              );
              setFailCount((prev) => {
                const nextFail = prev + 1;
                if (nextFail >= 3 && scenario === 'CIRCUIT_BREAKER') {
                  setCircuitBreakerState('OPEN');
                  addLog(
                    '🚨 [Sidecar A] Envoy detected 3 consecutive failures. Circuit Breaker tripped to OPEN!',
                    'error'
                  );
                }
                return nextFail;
              });

              // Return failure back
              pushPacket(targetSidecarEdge, '#f43f5e', true, () => {
                pushPacket('e-servicea-sidecara', '#f43f5e', true, () => {
                  pushPacket(
                    'e-client-servicea',
                    '#f43f5e',
                    true,
                    () => {
                      addLog(
                        '❌ [Request Failed] Client request received 500 Connection Refused from downstream.',
                        'error'
                      );
                      updateNodeData('client_app', { subLabel: 'Error Loading' });
                      updateNodeData('service_a_app', { subLabel: 'AuthService (Node)' });
                      setIsRunning(false);
                    },
                    '500 ERROR'
                  );
                });
              });
              return;
            }

            // Sidecar B -> App B
            updateNodeData(targetSidecar, { subLabel: 'Forwarding query...' });
            pushPacket(
              targetAppEdge,
              '#10b981',
              false,
              () => {
                addLog(
                  `[${selectedVersionName === 'v1' ? 'BillingService v1' : 'BillingService v2'}] Completed calculation. Returning 200 OK.`,
                  'success'
                );
                updateNodeData(targetApp, { subLabel: 'Processing Complete' });

                // Back path propagation
                pushPacket(targetAppEdge, '#10b981', true, () => {
                  updateNodeData(
                    targetApp,
                    selectedVersionName === 'v1'
                      ? { subLabel: 'Container B App' }
                      : { subLabel: 'Container B v2 App' }
                  );

                  pushPacket(targetSidecarEdge, isMtlsActive ? '#10b981' : '#a855f7', true, () => {
                    updateNodeData(
                      targetSidecar,
                      selectedVersionName === 'v1'
                        ? { subLabel: 'Service B Proxy' }
                        : { subLabel: 'Canary Proxy' }
                    );

                    pushPacket('e-servicea-sidecara', '#10b981', true, () => {
                      updateNodeData('sidecar_a', { subLabel: 'Intercepting Loopback' });

                      pushPacket(
                        'e-client-servicea',
                        '#22d3ee',
                        true,
                        () => {
                          addLog(
                            `🎉 Request completed successfully! Client received pay ledger confirmation.`,
                            'success'
                          );
                          updateNodeData('client_app', { subLabel: 'Checkout Completed' });
                          updateNodeData('service_a_app', { subLabel: 'AuthService (Node)' });
                          setIsRunning(false);
                        },
                        '200 OK'
                      );
                    });
                  });
                });
              },
              'LOCAL_FORWARD'
            );
          },
          isMtlsActive ? 'mTLS: PAY' : 'HTTP: PAY'
        );
      });
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setCanarySplit(20);
    setCircuitBreakerState('CLOSED');
    setFailCount(0);
    setIsServiceBOffline(false);
    setIsMtlsActive(true);
    setIsRunning(false);
    addLog('Service Mesh simulator reset.', 'system');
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
            Service Mesh Topology
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-0.5 bg-[#10b981] inline-block" />
            <span className="text-slate-300 font-bold">Secure Data Plane (mTLS)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 border-t-2 border-dashed border-[#eab308] inline-block" />
            <span className="text-yellow-400 font-bold">Control Plane (xDS Configs)</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <span>Pod Container boundaries isolated</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Network className="text-[var(--sb-accent-ink)]" size={24} /> Service Mesh
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: SIDECAR PROXY & DECOUPLED NETWORKING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Writing boilerplate logic for retries, telemetry, mutual TLS, and traffic splits inside
          every microservice creates high maintenance overhead. A <strong>Service Mesh</strong>{' '}
          solves this by placing a lightweight proxy (like Envoy) as a <strong>Sidecar</strong>{' '}
          alongside each service, offloading network logic completely to the infrastructure plane.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Mesh Routing Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'SIDECAR_MTLS', label: 'mTLS Handshake' },
                { id: 'CIRCUIT_BREAKER', label: 'Circuit Breaker' },
                { id: 'CANARY_ROUTING', label: 'Canary Splitting' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'SIDECAR_MTLS' ? 'Transparent Sidecar & mTLS Encryption' : tab === 'CIRCUIT_BREAKER' ? 'Downstream Circuit Breaker Safeguards' : 'Control Plane Canary Traffic Splitting'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'SIDECAR_MTLS' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Mutual TLS Configuration
              </h4>
              <p className="text-[11px] text-slate-400">
                With mTLS active, the sidecars automatically trade certificates and encrypt
                inter-pod data without app-code modification.
              </p>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">
                  Pod mTLS Cryptography
                </label>
                <ClientTabs
                  tabs={[
                    { id: true, label: 'mTLS Enabled (Secure)' },
                    { id: false, label: 'Plain HTTP (Unencrypted)' },
                  ]}
                  activeTab={isMtlsActive}
                  onTabChange={(sec) => !isRunning && setIsMtlsActive(sec)}
                />
              </div>
            </div>
          )}

          {scenario === 'CIRCUIT_BREAKER' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Circuit Breaking Safeguard
              </h4>
              <p className="text-[11px] text-slate-400">
                Crash Service B and fire requests. After 3 failures, Envoy trips to OPEN, instantly
                blocking outbound network attempts and defending downstream nodes from cascading
                errors.
              </p>

              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono bg-slate-950 p-2.5 rounded border border-slate-800">
                <div>
                  <span className="text-slate-500 block uppercase">Envoy State</span>
                  <span
                    className={`font-bold ${circuitBreakerState === 'OPEN' ? 'text-red-500 animate-pulse' : 'text-emerald-400'}`}
                  >
                    CB: {circuitBreakerState}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase">Failed Counter</span>
                  <span className="text-red-400 font-bold">{failCount} / 3</span>
                </div>
              </div>

              <div className="flex gap-2 text-xs">
                <button
                  onClick={() => {
                    setIsServiceBOffline((prev) => !prev);
                    addLog(
                      `[Downstream] BillingService B was brought ${!isServiceBOffline ? 'OFFLINE' : 'ONLINE'}.`,
                      'system'
                    );
                  }}
                  className={`flex-1 font-mono py-1.5 rounded cursor-pointer border transition-colors ${
                    isServiceBOffline
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {isServiceBOffline ? 'Heal BillingService' : 'Crash BillingService'}
                </button>
                <button
                  onClick={() => {
                    setCircuitBreakerState('CLOSED');
                    setFailCount(0);
                    addLog(
                      '[Sidecar A] Manual override: Circuit Breaker reset to CLOSED.',
                      'system'
                    );
                  }}
                  className="px-3 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded transition-colors cursor-pointer"
                >
                  Reset CB
                </button>
              </div>
            </div>
          )}

          {scenario === 'CANARY_ROUTING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Canary Traffic Weight
              </h4>
              <p className="text-[11px] text-slate-400 font-mono">
                Deploy Billing v2 canary. Adjust slider to allocate traffic splitting percentages.
              </p>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1.5 font-mono">
                  <span>BillingService v1 (Stable):</span>
                  <span className="text-purple-400 font-bold">{100 - canarySplit}%</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-3 font-mono">
                  <span>BillingService v2 (Canary):</span>
                  <span className="text-[var(--sb-accent-ink)] font-bold">{canarySplit}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="10"
                  value={canarySplit}
                  onChange={(e) => setCanarySplit(Number(e.target.value))}
                  disabled={isRunning}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              <button
                onClick={handlePushConfig}
                disabled={isRunning}
                className="w-full border border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10 font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-30"
              >
                Push Config via Control Plane
              </button>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Traffic Simulation Controls
            </h4>
            <div className="flex gap-2">
              <button
                onClick={handleRunRequest}
                disabled={isRunning}
                className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-all cursor-pointer"
              >
                <Send size={14} /> Send Query Request
              </button>
              <button
                onClick={handleReset}
                disabled={isRunning}
                className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-all cursor-pointer"
              >
                Reset
              </button>
            </div>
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
