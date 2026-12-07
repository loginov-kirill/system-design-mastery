import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Lock, Zap, Shield, Key, RefreshCw, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function JwtLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tabs: 'STATELESS_AUTH' | 'TAMPER_TEST'
  const [scenario, setScenario] = useState('STATELESS_AUTH');
  const [isSending, setIsSending] = useState(false);

  // States
  const [username, setUsername] = useState('Alice');
  const [role, setRole] = useState('USER'); // 'USER' | 'ADMIN'
  const [secretKey, setSecretKey] = useState('prod-hmac-key-256');

  // JWT Token Parts
  const [jwt, setJwt] = useState({
    header: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9', // Alg: HS256, Type: JWT
    payload: '', // base64 encoded user info
    signature: '', // signed hash
    raw: '', // Header.Payload.Signature
  });

  // Client stored token state
  const [clientToken, setClientToken] = useState(null); // holds active token
  const [tamperValue, setTamperValue] = useState(false); // whether payload was tampered in transit

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: "JWT Stateless Auth simulator ready. Click 'Login' to generate a token.",
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();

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

  // Animation Loop for packet flow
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

  // Helper to Encode Base64
  const base64Encode = (str) => {
    try {
      return btoa(str).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
    } catch (e) {
      return 'encoded_payload';
    }
  };

  // Generate cryptographic signature hash mock
  const generateSignatureMock = useCallback((header, payload, key) => {
    const dataCombined = `${header}.${payload}`;
    // Simple deterministically generated hash string based on secret key + content length
    let hash = 0;
    const combinedStr = dataCombined + key;
    for (let i = 0; i < combinedStr.length; i++) {
      hash = (hash << 5) - hash + combinedStr.charCodeAt(i);
      hash |= 0;
    }
    return base64Encode(`sha256-signature-hash-${Math.abs(hash)}`);
  }, []);

  // Generate JWT based on parameters
  const generateToken = useCallback(
    (user, userRole, key) => {
      const headerStr = JSON.stringify({ alg: 'HS256', typ: 'JWT' });
      const payloadStr = JSON.stringify({
        username: user,
        role: userRole,
        exp: Math.floor(Date.now() / 1000) + 3600,
      });

      const hEncoded = base64Encode(headerStr);
      const pEncoded = base64Encode(payloadStr);
      const signature = generateSignatureMock(hEncoded, pEncoded, key);

      return {
        header: hEncoded,
        payload: pEncoded,
        signature: signature,
        raw: `${hEncoded}.${pEncoded}.${signature}`,
      };
    },
    [generateSignatureMock]
  );

  // Handle Login and Token Signing
  const handleLogin = () => {
    if (isSending) return;
    setIsSending(true);

    addLog(
      `Client sending Login Request to Auth Server: { username: "${username}", password: "password123" }`,
      'write'
    );

    // 1. Client -> Auth Server
    pushPacket(
      'e-client-auth',
      '#0ea5e9',
      false,
      () => {
        addLog(
          `[Auth Server] Credentials validated. Signing stateless JWT using local HMAC secret key...`,
          'replicate'
        );

        const tokenObj = generateToken(username, role, secretKey);

        pushPacket(
          'e-client-auth',
          '#10b981',
          true,
          () => {
            setClientToken(tokenObj.raw);
            setJwt(tokenObj);
            setTamperValue(false);
            addLog(
              `🎉 Login Success! Client received and saved JWT in localStorage: "${tokenObj.raw.substring(0, 20)}..."`,
              'success'
            );
            setIsSending(false);
          },
          'JWT TOKEN',
          0.025
        );
      },
      'LOGIN'
    );
  };

  // Handle Querying Protected Resource Server
  const handleQueryApi = () => {
    if (isSending || !clientToken) return;
    setIsSending(true);

    if (scenario === 'STATEFUL_SESSION') {
      addLog(`Client sending Stateful Session Request: Cookie [session_id = sess_9901...]`, 'read');

      // 1. Client -> API Server
      pushPacket(
        'e-client-api',
        '#0ea5e9',
        false,
        () => {
          addLog(
            `[API Server] Session ID received. Querying Auth Server (Session DB) across the datacenter network...`,
            'replicate'
          );

          // 2. Server-to-server lookup: API Server -> Auth Server
          pushPacket(
            'e-api-auth',
            '#eab308',
            false,
            () => {
              addLog(
                `[Auth Server] Session DB lookup success. Session is valid. Returning User Claims...`,
                'replicate'
              );

              pushPacket(
                'e-api-auth',
                '#10b981',
                true,
                () => {
                  addLog(
                    `[API Server] User claims verified: username="${username}", role="${role}". Returning data to client...`,
                    'success'
                  );

                  // 3. API Server -> Client
                  pushPacket(
                    'e-client-api',
                    '#10b981',
                    true,
                    () => {
                      addLog(
                        `🎉 SUCCESS! Client received dashboard data. Hello ${username} (${role})! (Completed in 2 network hops).`,
                        'success'
                      );
                      setIsSending(false);
                    },
                    `Data (Session: ${role})`
                  );
                },
                'Claims Payload'
              );
            },
            'Verify Session'
          );
        },
        'GET /dashboard'
      );
      return;
    }

    addLog(
      `Client requesting protected endpoint with Authorization Header: Bearer ${clientToken.substring(0, 15)}...`,
      'read'
    );

    // 1. Client -> API Server
    pushPacket(
      'e-client-api',
      '#0ea5e9',
      false,
      () => {
        addLog(
          `[API Server] Received request. Parsing Header, Payload, and Signature from JWT...`,
          'replicate'
        );

        // Decrypt/Parse token parts
        const parts = clientToken.split('.');
        if (parts.length !== 3) {
          addLog(`❌ [API Server] Authentication Failed! Invalid token format.`, 'error');
          pushFailurePacket();
          return;
        }

        const [header, payload, signature] = parts;

        // Verify signature locally with our Secret Key! (Stateless verification)
        const expectedSignature = generateSignatureMock(header, payload, secretKey);

        addLog(
          `[API Server] Verifying Signature: computed expected signature against received signature.`,
          'replicate'
        );

        if (signature !== expectedSignature) {
          // Tampered!
          addLog(
            `❌ [API Server] SIGNATURE VALIDATION FAILED! Token was tampered with or signed with an incorrect secret key. Access Denied!`,
            'error'
          );
          pushFailurePacket();
        } else {
          // Valid! Decrypt claims
          try {
            const decryptedPayload = JSON.parse(
              atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
            );
            addLog(
              `✅ [API Server] SIGNATURE VALIDATED! Claims decrypted without database lookup: user="${decryptedPayload.username}", role="${decryptedPayload.role}".`,
              'success'
            );

            pushPacket(
              'e-client-api',
              '#10b981',
              true,
              () => {
                addLog(
                  `🎉 SUCCESS! Client received protected data. Hello ${decryptedPayload.username} (${decryptedPayload.role})! (Stateless 1 network hop).`,
                  'success'
                );
                setIsSending(false);
              },
              `Data (Role: ${decryptedPayload.role})`
            );
          } catch (e) {
            addLog(
              `❌ [API Server] Authentication Failed! Unable to decode claims payload.`,
              'error'
            );
            pushFailurePacket();
          }
        }
      },
      'GET /dashboard'
    );
  };

  const pushFailurePacket = () => {
    pushPacket(
      'e-client-api',
      '#ef4444',
      true,
      () => {
        addLog(`❌ Client received Response: HTTP 401 Unauthorized. Access Denied!`, 'error');
        setIsSending(false);
      },
      '401 Unauthorized'
    );
  };

  // Simulates transit tampering of JWT payload claims
  const handleTamperToken = () => {
    if (!clientToken) return;

    // Decrypt current payload
    const parts = clientToken.split('.');
    const decodedPayloadStr = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    const payloadObj = JSON.parse(decodedPayloadStr);

    // Modify payload (elevation of privilege!)
    const tamperedPayloadObj = {
      ...payloadObj,
      role: 'ADMIN', // Elevated privilege from USER to ADMIN!
    };

    const tamperedPayloadStr = JSON.stringify(tamperedPayloadObj);
    const tamperedPayloadEncoded = base64Encode(tamperedPayloadStr);

    // Reassemble token with the OLD signature (simulating attacker tampering)
    const tamperedRawToken = `${parts[0]}.${tamperedPayloadEncoded}.${parts[2]}`;

    setClientToken(tamperedRawToken);
    setTamperValue(true);
    addLog(
      `🟥 ATTACK SIMULATED: Tampered claims payload in localStorage: role modified from "USER" to "ADMIN". Old signature retained.`,
      'error'
    );
  };

  // Reset simulator
  const handleReset = () => {
    setClientToken(null);
    setTamperValue(false);
    setJwt({
      header: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
      payload: '',
      signature: '',
      raw: '',
    });
    addLog('Simulator reset. Client localStorage token deleted.', 'system');
  };

  // Set up React Flow nodes layout
  useEffect(() => {
    const layoutNodes = [
      {
        id: 'client',
        type: 'client',
        data: {
          label: 'Client Browser',
          subLabel: clientToken
            ? `localStorage: JWT Token Present ${tamperValue ? '(⚠️ TAMPERED)' : '✅'}`
            : 'localStorage: EMPTY (Guest)',
          color: tamperValue ? '#ef4444' : clientToken ? '#10b981' : '#0ea5e9',
          isInteractive: true,
        },
        position: { x: 50, y: 220 },
      },
      {
        id: 'auth_server',
        type: 'server',
        data: {
          label: 'Auth Server',
          subLabel: `Secret HMAC Key: "${secretKey}"`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 420, y: 100 },
      },
      {
        id: 'api_server',
        type: 'server',
        data: {
          label: 'API Resource Server',
          subLabel: `Secret HMAC Key: "${secretKey}"`,
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 420, y: 340 },
      },
    ];

    setNodes(layoutNodes);
  }, [clientToken, tamperValue, secretKey, setNodes]);

  // Set up React Flow edges
  useEffect(() => {
    const isStateful = scenario === 'STATEFUL_SESSION';
    setEdges([
      {
        id: 'e-client-auth',
        source: 'client',
        target: 'auth_server',
        type: 'packetEdge',
        data: { color: '#0ea5e9', packets: [] },
      },
      {
        id: 'e-client-api',
        source: 'client',
        target: 'api_server',
        type: 'packetEdge',
        data: { color: '#0ea5e9', packets: [] },
      },
      {
        id: 'e-api-auth',
        source: 'api_server',
        target: 'auth_server',
        type: 'packetEdge',
        style: { opacity: isStateful ? 1 : 0.05, strokeDasharray: isStateful ? undefined : '5 5' },
        data: { color: '#eab308', packets: [] },
      },
    ]);
  }, [scenario, setEdges]);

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
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>

        {/* JWT Structure Breakdown Overlay */}
        {clientToken && (
          <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-4 text-xs space-y-2.5 z-10 font-mono w-[310px]">
            <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1 flex justify-between items-center">
              <span>Token Decomposition</span>
              <span className={tamperValue ? 'text-rose-500 font-semibold' : 'text-emerald-400'}>
                {tamperValue ? 'Tampered' : 'Valid'}
              </span>
            </div>

            <div className="space-y-1 text-[9px] break-all leading-normal">
              <div>
                <span className="text-rose-500 font-bold">Header: </span>
                <span className="text-rose-300">{jwt.header}</span>
              </div>
              <div className="border-t border-slate-900 my-1" />
              <div>
                <span className="text-purple-500 font-bold">Payload (Claims): </span>
                <span className="text-purple-300">{clientToken.split('.')[1]}</span>
              </div>
              <div className="border-t border-slate-900 my-1" />
              <div>
                <span className="text-[var(--sb-accent-ink)] font-bold">Signature: </span>
                <span className="text-[var(--sb-accent-ink)]">{jwt.signature}</span>
              </div>
            </div>

            <div className="text-[9px] text-slate-500 italic mt-2 bg-[var(--sb-surface-subtle)] p-2 rounded leading-relaxed border border-slate-900">
              Claim content in Payload:
              <br />
              <code>{`{ "username": "${username}", "role": "${tamperValue ? 'ADMIN' : role}" }`}</code>
            </div>
          </div>
        )}
      </div>

      {/* 2. Educational Control Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Lock className="text-emerald-400" size={24} /> JSON Web Tokens (JWT)
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: STATELESS AUTHENTICATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          JSON Web Tokens (JWT) are open, standard tokens used to securely transmit information
          statelessly. Because they are cryptographically signed, the API server can trust the
          claims without querying a database.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          {/* Active Tab Scenario */}
          <div className="space-y-1">
            <span className="text-slate-500 font-bold text-xs uppercase tracking-wider block font-mono">
              Authentication Context
            </span>
            <ClientTabs
              tabs={[
                { id: 'STATELESS_AUTH', label: 'Stateless (JWT)' },
                { id: 'STATEFUL_SESSION', label: 'Stateful (Sessions)' },
                { id: 'TAMPER_TEST', label: 'Privilege Tamper Test' },
              ]}
              activeTab={scenario}
              onTabChange={(tabId) => {
                setScenario(tabId);
                addLog(
                  `Switched focus context to: ${tabId === 'STATELESS_AUTH' ? 'Stateless Verification Flow' : tabId === 'STATEFUL_SESSION' ? 'Stateful Session Database lookup' : 'Cryptographic Security & Tamper-test'}.`,
                  'system'
                );
              }}
            />
          </div>

          {/* Educational description box */}
          <div className="bg-slate-900/40 p-3 rounded border border-slate-800 text-[10px] text-slate-400 leading-relaxed font-mono">
            {scenario === 'STATELESS_AUTH' && (
              <span>
                🔒 <b>Stateless Verification:</b> Log in to receive a signed token. When querying
                the API server, the API server recalculates the signature locally using its Secret
                Key. If they match, the token is validated with{' '}
                <b>zero database or server network calls needed! (1 hop).</b>
              </span>
            )}
            {scenario === 'STATEFUL_SESSION' && (
              <span>
                🔄 <b>Stateful Session Lookup:</b> Traditional sessions require a database lookup.
                When querying, the API server <b>must query the Auth Server (Session DB)</b> across
                the network to locate the session ID. <b>Double network hop penalty! (2 hops).</b>
              </span>
            )}
            {scenario === 'TAMPER_TEST' && (
              <span>
                💥 <b>Tampering Security:</b> Attackers can decode the payload and change claims
                (e.g. changing <code>role: "USER"</code> to <code>"ADMIN"</code>). However, because
                they don't know the Server's Secret Key, they cannot sign it. The server immediately
                catches this and rejects the query!
              </span>
            )}
          </div>

          {/* Token config form */}
          {!clientToken && (
            <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
              <div className="text-yellow-500 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
                <Key size={14} /> Identity Configurations
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] text-slate-500 uppercase font-bold mb-1 block font-mono">
                    Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] rounded px-2 py-1 text-xs font-mono text-[var(--sb-ink)] focus:outline-none focus:border-[var(--sb-accent)]"
                  />
                </div>

                <div>
                  <label className="text-[9px] text-slate-500 uppercase font-bold mb-1 block font-mono">
                    Assigned Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] rounded px-2 py-1 text-xs font-mono text-[var(--sb-ink)] focus:outline-none focus:border-[var(--sb-accent)]"
                  >
                    <option value="USER">USER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[9px] text-slate-500 uppercase font-bold mb-1 block font-mono">
                  Server HMAC Secret Key
                </label>
                <input
                  type="text"
                  value={secretKey}
                  onChange={(e) => setSecretKey(e.target.value)}
                  className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] rounded px-2 py-1.5 text-xs font-mono text-[var(--sb-ink)] focus:outline-none focus:border-[var(--sb-accent)]"
                />
              </div>
            </div>
          )}

          {/* Action Triggers */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-2.5">
            <div className="text-[var(--sb-accent-ink)] font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Zap size={14} /> Client Authentication Actions
            </div>

            {!clientToken ? (
              <button
                onClick={handleLogin}
                disabled={isSending}
                className="w-full sb-btn-primary font-mono text-xs font-bold py-2 rounded transition-all cursor-pointer"
              >
                Log In & Sign Token (POST /login)
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  onClick={handleQueryApi}
                  disabled={isSending}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold py-2 rounded transition-all cursor-pointer"
                >
                  Query Dashboard (GET /dashboard)
                </button>

                {scenario === 'TAMPER_TEST' && !tamperValue && (
                  <button
                    onClick={handleTamperToken}
                    disabled={isSending}
                    className="w-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 font-mono text-xs font-bold py-2 rounded transition-all cursor-pointer"
                  >
                    Tamper Claims Payload (Elevate Role)
                  </button>
                )}
              </div>
            )}
          </div>

          {/* System events log */}
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />

          <button
            onClick={handleReset}
            disabled={isSending}
            className="w-full py-2 border border-[var(--sb-border-strong)] text-[var(--sb-ink-secondary)] text-[10px] font-mono rounded hover:bg-[var(--sb-surface-elevated)] hover:text-[var(--sb-ink)] transition-colors cursor-pointer"
          >
            Clear / Reset Token
          </button>
        </div>
      </div>
    </div>
  );
}
