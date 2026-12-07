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
  Key,
  Lock,
} from 'lucide-react';

export default function MtlsHandshakeLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'MTLS_SUCCESS' | 'CLIENT_UNTRUSTED' | 'CLIENT_MISSING'
  const [scenario, setScenario] = useState('MTLS_SUCCESS');
  const [isRunning, setIsRunning] = useState(false);

  // Handshake states
  const [handshakeState, setHandshakeState] = useState('UNSECURED'); // 'UNSECURED' | 'HANDSHAKING' | 'SECURED_MTLS'
  const [clientCert, setClientCert] = useState('VALID'); // 'VALID' | 'SELF_SIGNED' | 'NONE'

  // Counters
  const [successCount, setSuccessCount] = useState(0);
  const [blockedCount, setBlockedCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'mTLS Gateway active. Handshake layer configured to require client X.509 cert validation.',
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
          label: 'Client Server',
          subLabel: `Client Cert: [${clientCert}]`,
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // mTLS Gateway Server
      {
        id: 'mtls_gateway',
        type: 'server',
        data: {
          label: 'mTLS Gateway',
          subLabel:
            handshakeState === 'SECURED_MTLS'
              ? '🟢 Connection: mTLS SECURED'
              : handshakeState === 'HANDSHAKING'
                ? '⚡ Cryptographic Handshake...'
                : 'Status: Standing by 💤',
          color: handshakeState === 'SECURED_MTLS' ? '#10b981' : '#3b82f6',
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Trusted CA Root
      {
        id: 'ca_authority',
        type: 'proxy',
        data: {
          label: 'Trusted Root CA',
          subLabel: 'Validates PKI trust chains',
          color: '#6366f1',
          size: 95,
          isInteractive: true,
        },
        position: { x: 260, y: 50 },
      },
      // Core Database
      {
        id: 'database_server',
        type: 'db',
        data: { label: 'Secure Core DB', subLabel: 'Committed state', color: '#eab308' },
        position: { x: 550, y: 190 },
      },
    ];

    const layoutEdges = [
      // Client <-> Gateway socket (turns thick green when mTLS secured)
      {
        id: 'e-client-gateway',
        source: 'client_app',
        target: 'mtls_gateway',
        type: 'packetEdge',
        style: {
          stroke: handshakeState === 'SECURED_MTLS' ? '#10b981' : '#22d3ee',
          strokeWidth: handshakeState === 'SECURED_MTLS' ? 3 : 1,
        },
        data: { color: '#22d3ee', packets: [] },
      },

      // Trust verification channels
      {
        id: 'e-client-ca',
        source: 'client_app',
        target: 'ca_authority',
        type: 'packetEdge',
        style: { stroke: '#6366f1', strokeDasharray: '3 3' },
        data: { color: '#6366f1', packets: [] },
      },
      {
        id: 'e-gateway-ca',
        source: 'mtls_gateway',
        target: 'ca_authority',
        type: 'packetEdge',
        style: { stroke: '#6366f1', strokeDasharray: '3 3' },
        data: { color: '#6366f1', packets: [] },
      },

      {
        id: 'e-gateway-db',
        source: 'mtls_gateway',
        target: 'database_server',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, clientCert, handshakeState, setNodes, setEdges]);

  // Synchronize scenario configuration properties
  useEffect(() => {
    if (scenario === 'MTLS_SUCCESS') {
      setClientCert('VALID');
    } else if (scenario === 'CLIENT_UNTRUSTED') {
      setClientCert('SELF_SIGNED');
    } else if (scenario === 'CLIENT_MISSING') {
      setClientCert('NONE');
    }
  }, [scenario]);

  // Execute mTLS Handshake Flow
  const handleExecuteHandshake = () => {
    if (isRunning) return;
    setIsRunning(true);
    setHandshakeState('HANDSHAKING');

    addLog(
      '[Client] Ingress: Initiating ClientHello. Initiating TLS 1.3 cryptographic handshake...',
      'read'
    );
    updateNodeData('client_app', { subLabel: 'ClientHello sent...' });

    // Client -> mTLS Gateway (ClientHello)
    pushPacket(
      'e-client-gateway',
      '#22d3ee',
      false,
      () => {
        addLog(
          '[mTLS Gateway] Received ClientHello. Replying ServerHello & ServerCertificate. Requesting client X.509 cert...',
          'system'
        );
        updateNodeData('mtls_gateway', { subLabel: 'ServerHello & CertRequest...' });

        // Gateway -> Client (ServerHello + CertRequest)
        pushPacket('e-client-gateway', '#3b82f6', true, () => {
          addLog('[Client] Verifying ServerCertificate against Root CA trust store...', 'system');
          updateNodeData('client_app', { subLabel: 'Verifying Server Cert...' });

          // Client verifies Server cert via CA
          pushPacket('e-client-ca', '#6366f1', false, () => {
            addLog(
              '🟢 [Client CA Store] Server cert verified successfully against trusted Root CA.',
              'success'
            );

            pushPacket('e-client-ca', '#6366f1', true, () => {
              if (clientCert === 'NONE') {
                addLog(
                  '❌ [Client] Certificate missing! Sending empty certificate payload response.',
                  'error'
                );
                updateNodeData('client_app', { subLabel: 'Sending empty Cert...' });

                // Client -> Gateway (No Cert)
                pushPacket('e-client-gateway', '#f43f5e', false, () => {
                  addLog(
                    '❌ [mTLS Gateway Error] bad_certificate alert! Client presented no certificate. Aborting handshake.',
                    'error'
                  );
                  setHandshakeState('UNSECURED');
                  setBlockedCount((prev) => prev + 1);

                  pushPacket(
                    'e-client-gateway',
                    '#f43f5e',
                    true,
                    () => {
                      updateNodeData('client_app', { subLabel: 'Connection Rejected! ❌' });
                      setIsRunning(false);
                    },
                    'TLS_ALERT: bad_certificate'
                  );
                });
                return;
              }

              // Client sends cert (valid or self-signed)
              const isSelfSigned = clientCert === 'SELF_SIGNED';
              addLog(
                `[Client] Sending ${isSelfSigned ? 'Self-Signed' : 'Valid'} ClientCertificate X.509 packet downstream...`,
                'system'
              );
              updateNodeData('client_app', { subLabel: 'Sending Client Cert...' });

              pushPacket(
                'e-client-gateway',
                isSelfSigned ? '#f43f5e' : '#22d3ee',
                false,
                () => {
                  addLog(
                    '[mTLS Gateway] Verifying ClientCertificate signature against root CA...',
                    'system'
                  );
                  updateNodeData('mtls_gateway', { subLabel: 'Verifying Client Cert...' });

                  // Gateway -> CA check
                  pushPacket('e-gateway-ca', '#6366f1', false, () => {
                    if (isSelfSigned) {
                      addLog(
                        '❌ [Root CA] Verification failed: Client certificate is self-signed/untrusted.',
                        'error'
                      );

                      pushPacket('e-gateway-ca', '#f43f5e', true, () => {
                        addLog(
                          '❌ [mTLS Gateway Error] unknown_ca alert! Handshake aborted.',
                          'error'
                        );
                        setHandshakeState('UNSECURED');
                        setBlockedCount((prev) => prev + 1);

                        pushPacket(
                          'e-client-gateway',
                          '#f43f5e',
                          true,
                          () => {
                            updateNodeData('client_app', { subLabel: 'Handshake Failed! ❌' });
                            setIsRunning(false);
                          },
                          'TLS_ALERT: unknown_ca'
                        );
                      });
                    } else {
                      // Valid Cert! Handshake success
                      addLog(
                        '🟢 [Root CA] Verification success: Client certificate signature is valid.',
                        'success'
                      );

                      pushPacket('e-gateway-ca', '#10b981', true, () => {
                        setHandshakeState('SECURED_MTLS');
                        addLog(
                          '🟢 [mTLS Gateway] Mutual TLS handshake complete. Diffie-Hellman symmetric keys generated. Connection SECURED.',
                          'success'
                        );
                        updateNodeData('mtls_gateway', { subLabel: 'Connection SECURED 🟢' });

                        // Securely forward request to DB
                        pushPacket(
                          'e-gateway-db',
                          '#eab308',
                          false,
                          () => {
                            addLog(
                              '[PostgreSQL] Transaction committed inside mTLS authenticated context.',
                              'success'
                            );

                            pushPacket('e-gateway-db', '#eab308', true, () => {
                              pushPacket(
                                'e-client-gateway',
                                '#10b981',
                                true,
                                () => {
                                  setSuccessCount((prev) => prev + 1);
                                  addLog(
                                    '🎉 Success! Secure data frame delivered. HTTP 200 OK.',
                                    'success'
                                  );
                                  updateNodeData('client_app', {
                                    subLabel: `Client Cert: [${clientCert}]`,
                                  });
                                  setHandshakeState('UNSECURED');
                                  setIsRunning(false);
                                },
                                '200 OK (SECURED)'
                              );
                            });
                          },
                          'SECURE_SELECT'
                        );
                      });
                    }
                  });
                },
                'ClientCertificate'
              );
            });
          });
        });
      },
      'ClientHello'
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setClientCert('VALID');
    setHandshakeState('UNSECURED');
    setSuccessCount(0);
    setBlockedCount(0);
    setIsRunning(false);
    addLog('mTLS Handshake engine state reset.', 'system');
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
            mTLS Gatekeeper
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300">mTLS Connection (Bidirectional secure socket)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#6366f1] rounded-full inline-block" />
            <span className="text-pink-400">Trusted Certificate Authority (Root CA check)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Lock className="text-[var(--sb-accent-ink)]" size={24} /> mTLS Handshake
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: ZERO-TRUST MUTUAL CRYPTOGRAPHIC IDENTITY
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard TLS only validates the server identity. In high-security microservice
          environments (Zero-Trust), the server must also cryptographically authenticate clients.{' '}
          <strong>Mutual TLS (mTLS)</strong> solves this. During handshakes, <strong>both</strong>{' '}
          client and server present X.509 certificates and verify them against a shared{' '}
          <strong>Root Certificate Authority (CA)</strong> trust store before opening encrypted TCP
          sockets.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Select Handshake Scenario
            </h4>
            <ClientTabs
              tabs={[
                { id: 'MTLS_SUCCESS', label: 'Match (mTLS OK)' },
                { id: 'CLIENT_UNTRUSTED', label: 'Untrusted Cert' },
                { id: 'CLIENT_MISSING', label: 'No Cert' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched signed JWT attributes scenario: "${tab === 'MTLS_SUCCESS' ? 'mTLS Handshake Success' : tab === 'CLIENT_UNTRUSTED' ? 'Untrusted Client Certificate rejection' : 'Missing Client Certificate rejection'}".`,
                    'system'
                  );
                  setHandshakeState('UNSECURED');
                }
              }}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Handshake Verification Execution
            </h4>
            <p className="text-[11px] text-slate-400">
              Trigger mTLS Handshake. In mTLS Match, both verify against root CA and establish
              secure channel. In Untrusted/None modes, the gateway throws TLS Alert
              Bad_Cert/Unknown_CA, rejecting handshakes immediately!
            </p>

            <button
              onClick={handleExecuteHandshake}
              disabled={isRunning}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} /> Execute mTLS Handshake
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              Security Metrics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">mTLS Sockets Secured:</span>
                <span className="text-emerald-400 font-bold">{successCount} OK</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                <span className="text-rose-500 font-bold">TLS Alert Handshake Aborts:</span>
                <span className="text-rose-400 font-semibold">{blockedCount} aborted</span>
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
