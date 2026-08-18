import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import LabControlPanel from '../components/LabControlPanel';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Shield, Key, User, Zap, RefreshCw, Layers } from 'lucide-react';

export default function OAuthLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Current active step of the OAuth process (0 to 8)
  const [activeStep, setActiveStep] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [authCode, setAuthCode] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [profileData, setProfileData] = useState(null);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: "OAuth 2.0 Authorization Code Flow ready. Click 'Step 1' to begin.",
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

  // Synchronize React Flow nodes with state
  useEffect(() => {
    const layoutNodes = [
      {
        id: 'user',
        type: 'client',
        data: {
          label: 'User (Resource Owner)',
          subLabel: activeStep >= 3 ? 'Status: Logged In & Approved' : 'Status: Idle',
          color: '#0ff',
          isInteractive: true,
        },
        position: { x: 50, y: 120 },
      },
      {
        id: 'client_app',
        type: 'service',
        data: {
          label: 'Client App (Frontend)',
          subLabel: accessToken
            ? `Token: ${accessToken.substring(0, 8)}...`
            : authCode
              ? `Auth Code: "${authCode}"`
              : 'Status: Waiting Login',
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 260, y: 240 },
      },
      {
        id: 'auth_server',
        type: 'server',
        data: {
          label: 'Authorization Server',
          subLabel: 'Host of OAuth Auth0/Google',
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 580, y: 80 },
      },
      {
        id: 'api_server',
        type: 'server',
        data: {
          label: 'Resource Server (API)',
          subLabel: profileData ? `Protected Data: Alice Profile` : 'Status: Guarded with Bearer',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 580, y: 360 },
      },
    ];

    setNodes(layoutNodes);
  }, [activeStep, authCode, accessToken, profileData, setNodes]);

  // Synchronize React Flow edges
  useEffect(() => {
    setEdges([
      {
        id: 'e-user-client',
        source: 'user',
        target: 'client_app',
        type: 'packetEdge',
        data: { color: '#0ff', packets: [] },
      },
      {
        id: 'e-client-auth',
        source: 'client_app',
        target: 'auth_server',
        type: 'packetEdge',
        data: { color: '#a855f7', packets: [] },
      },
      {
        id: 'e-client-api',
        source: 'client_app',
        target: 'api_server',
        type: 'packetEdge',
        data: { color: '#3b82f6', packets: [] },
      },
    ]);
  }, [setEdges]);

  // Execute interactive packet steps on user click!
  const executeStep = (stepNum) => {
    if (isSending) return;
    setIsSending(true);

    if (stepNum === 1) {
      // Step 1: User -> Client App
      addLog(`[Step 1] User clicks 'Login with Auth0'. Initiating oauth handshake...`, 'write');
      pushPacket(
        'e-user-client',
        '#0ff',
        false,
        () => {
          setActiveStep(1);
          addLog(
            `Client App received login request. Redirecting user to Authorization Server...`,
            'system'
          );
          setIsSending(false);
        },
        'GET /login'
      );
    } else if (stepNum === 2) {
      // Step 2: Client App -> Auth Server
      addLog(
        `[Step 2] Client App redirecting browser to /authorize with client_id=9902...`,
        'write'
      );
      pushPacket(
        'e-client-auth',
        '#a855f7',
        false,
        () => {
          setActiveStep(2);
          addLog(
            `[Auth Server] Displaying credentials login form and consent scope page.`,
            'system'
          );
          setIsSending(false);
        },
        'Redirect /authorize'
      );
    } else if (stepNum === 3) {
      // Step 3: User approves credentials and scope
      addLog(`[Step 3] User enters password and clicks 'Authorize/Approve Permissions'.`, 'write');
      pushPacket(
        'e-user-client',
        '#0ff',
        false,
        () => {
          setActiveStep(3);
          addLog(
            `[Auth Server] Login accepted. Generating unique Authorization Code...`,
            'replicate'
          );
          setIsSending(false);
        },
        'APPROVE SCOPE'
      );
    } else if (stepNum === 4) {
      // Step 4: Auth Server -> Client App (with Authorization Code)
      const code = 'code_auth_xyz123';
      addLog(
        `[Step 4] Auth Server redirects user back to Client App redirect_uri with ?code=${code}`,
        'write'
      );
      pushPacket(
        'e-client-auth',
        '#10b981',
        true,
        () => {
          setAuthCode(code);
          setActiveStep(4);
          addLog(
            `Client App extracted Authorization Code "${code}" successfully. Preparing token exchange...`,
            'success'
          );
          setIsSending(false);
        },
        `Code: ${code}`
      );
    } else if (stepNum === 5) {
      // Step 5: Client App -> Auth Server (Exchange Code for Token)
      addLog(
        `[Step 5] Client App sends background POST /token { code: "${authCode}", client_secret: "shhh_secret" }`,
        'write'
      );
      pushPacket(
        'e-client-auth',
        '#a855f7',
        false,
        () => {
          setActiveStep(5);
          addLog(
            `[Auth Server] Secret & Code verified. Generating secure Access Token...`,
            'replicate'
          );
          setIsSending(false);
        },
        'POST /token'
      );
    } else if (stepNum === 6) {
      // Step 6: Auth Server -> Client App (Return Access Token)
      const token = 'access_token_bearer_ey9802';
      addLog(
        `[Step 6] Auth Server returns symmetric symmetric Access Token response: Bearer ey9802...`,
        'write'
      );
      pushPacket(
        'e-client-auth',
        '#10b981',
        true,
        () => {
          setAccessToken(token);
          setActiveStep(6);
          addLog(`🎉 Client App received and cached Access Token in secure memory!`, 'success');
          setIsSending(false);
        },
        'Access Token'
      );
    } else if (stepNum === 7) {
      // Step 7: Client App -> API Server (Fetch protected resource)
      addLog(
        `[Step 7] Client App requesting Alice's profile from Resource Server: Header [Authorization: Bearer ${accessToken}]`,
        'write'
      );
      pushPacket(
        'e-client-api',
        '#3b82f6',
        false,
        () => {
          setActiveStep(7);
          addLog(
            `[Resource Server] Verifying Access Token signature... validated! Reading data.`,
            'replicate'
          );
          setIsSending(false);
        },
        'GET /api/profile'
      );
    } else if (stepNum === 8) {
      // Step 8: API Server -> Client App (Return data)
      addLog(
        `[Step 8] Resource Server returns Alice's profile dataset: { name: "Alice", role: "ADMIN" }`,
        'write'
      );
      pushPacket(
        'e-client-api',
        '#10b981',
        true,
        () => {
          setProfileData({ name: 'Alice', email: 'alice@google.com' });
          setActiveStep(8);
          addLog(
            `🎉 Handshake complete! Client App successfully rendered profile of Alice.`,
            'success'
          );
          setIsSending(false);
        },
        'HTTP 200 OK'
      );
    }
  };

  const resetLab = () => {
    if (isSending) return;
    setActiveStep(0);
    setAuthCode(null);
    setAccessToken(null);
    setProfileData(null);
    addLog('OAuth flow reset to base state.', 'system');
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

        {/* Legend Overlay */}
        <div className="absolute top-4 left-4 bg-[#0a0f1e]/90 border border-purple-500/20 rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-purple-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            Authorization State
          </div>
          <div>
            🔑 Code:{' '}
            <span className="text-emerald-400 font-bold">{authCode ? 'RESOLVED' : 'null'}</span>
          </div>
          <div>
            🎟️ Token:{' '}
            <span className="text-purple-400 font-bold">{accessToken ? 'GRANTED' : 'null'}</span>
          </div>
          <div>
            👤 Profile:{' '}
            <span className="text-blue-400 font-bold">
              {profileData ? 'Alice (ADMIN)' : 'Locked'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Educational Control Panel */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Shield className="text-purple-400" size={24} /> OAuth 2.0 Flow
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-purple-500/70 uppercase font-black mb-4">
          CONCEPT: AUTHORIZATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          OAuth 2.0 is an authorization framework that enables third-party applications (Client App)
          to obtain limited access to user account resources on an API service on behalf of the
          user.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          {/* Active Flow description block */}
          <div className="bg-slate-900/40 p-3 rounded border border-slate-800 text-[10px] text-slate-400 leading-relaxed font-mono">
            <span>
              💡 <b>Interactive Handshake:</b> Click each step in numerical order. Watch the packets
              travel across nodes and carry critical cryptographic payloads (Codes, secrets, and
              Tokens) back and forth.
            </span>
          </div>

          {/* Interactive Steps Control Box */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-2.5">
            <div className="text-cyan-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Zap size={14} /> Interactive Handshake Steps
            </div>

            <div className="space-y-1.5 font-mono text-[10px]">
              <button
                onClick={() => executeStep(1)}
                disabled={isSending || activeStep !== 0}
                className={`w-full py-1.5 px-3 rounded text-left flex justify-between ${
                  activeStep === 0 && !isSending
                    ? 'bg-cyan-600 text-white font-bold cursor-pointer'
                    : activeStep > 0
                      ? 'bg-slate-950 text-slate-500 line-through'
                      : 'bg-slate-900/40 text-slate-600 cursor-not-allowed'
                }`}
              >
                <span>Step 1: Initiate Login</span>
                <span>(User → App)</span>
              </button>

              <button
                onClick={() => executeStep(2)}
                disabled={isSending || activeStep !== 1}
                className={`w-full py-1.5 px-3 rounded text-left flex justify-between ${
                  activeStep === 1 && !isSending
                    ? 'bg-cyan-600 text-white font-bold cursor-pointer'
                    : activeStep > 1
                      ? 'bg-slate-950 text-slate-500 line-through'
                      : 'bg-slate-900/40 text-slate-600 cursor-not-allowed'
                }`}
              >
                <span>Step 2: Redirect /authorize</span>
                <span>(App → Auth Server)</span>
              </button>

              <button
                onClick={() => executeStep(3)}
                disabled={isSending || activeStep !== 2}
                className={`w-full py-1.5 px-3 rounded text-left flex justify-between ${
                  activeStep === 2 && !isSending
                    ? 'bg-cyan-600 text-white font-bold cursor-pointer'
                    : activeStep > 2
                      ? 'bg-slate-950 text-slate-500 line-through'
                      : 'bg-slate-900/40 text-slate-600 cursor-not-allowed'
                }`}
              >
                <span>Step 3: Approve Scope</span>
                <span>(User → Auth Server)</span>
              </button>

              <button
                onClick={() => executeStep(4)}
                disabled={isSending || activeStep !== 3}
                className={`w-full py-1.5 px-3 rounded text-left flex justify-between ${
                  activeStep === 3 && !isSending
                    ? 'bg-cyan-600 text-white font-bold cursor-pointer'
                    : activeStep > 3
                      ? 'bg-slate-950 text-slate-500 line-through'
                      : 'bg-slate-900/40 text-slate-600 cursor-not-allowed'
                }`}
              >
                <span>Step 4: Return Auth Code</span>
                <span>(Auth Server → App)</span>
              </button>

              <button
                onClick={() => executeStep(5)}
                disabled={isSending || activeStep !== 4}
                className={`w-full py-1.5 px-3 rounded text-left flex justify-between ${
                  activeStep === 4 && !isSending
                    ? 'bg-cyan-600 text-white font-bold cursor-pointer'
                    : activeStep > 4
                      ? 'bg-slate-950 text-slate-500 line-through'
                      : 'bg-slate-900/40 text-slate-600 cursor-not-allowed'
                }`}
              >
                <span>Step 5: Exchange Token</span>
                <span>(App → Auth Server)</span>
              </button>

              <button
                onClick={() => executeStep(6)}
                disabled={isSending || activeStep !== 5}
                className={`w-full py-1.5 px-3 rounded text-left flex justify-between ${
                  activeStep === 5 && !isSending
                    ? 'bg-cyan-600 text-white font-bold cursor-pointer'
                    : activeStep > 5
                      ? 'bg-slate-950 text-slate-500 line-through'
                      : 'bg-slate-900/40 text-slate-600 cursor-not-allowed'
                }`}
              >
                <span>Step 6: Return Token</span>
                <span>(Auth Server → App)</span>
              </button>

              <button
                onClick={() => executeStep(7)}
                disabled={isSending || activeStep !== 6}
                className={`w-full py-1.5 px-3 rounded text-left flex justify-between ${
                  activeStep === 6 && !isSending
                    ? 'bg-cyan-600 text-white font-bold cursor-pointer'
                    : activeStep > 6
                      ? 'bg-slate-950 text-slate-500 line-through'
                      : 'bg-slate-900/40 text-slate-600 cursor-not-allowed'
                }`}
              >
                <span>Step 7: Query Profile</span>
                <span>(App → API Server)</span>
              </button>

              <button
                onClick={() => executeStep(8)}
                disabled={isSending || activeStep !== 7}
                className={`w-full py-1.5 px-3 rounded text-left flex justify-between ${
                  activeStep === 7 && !isSending
                    ? 'bg-cyan-600 text-white font-bold cursor-pointer'
                    : activeStep > 7
                      ? 'bg-slate-950 text-slate-500 line-through'
                      : 'bg-slate-900/40 text-slate-600 cursor-not-allowed'
                }`}
              >
                <span>Step 8: Deliver Profile</span>
                <span>(API Server → App)</span>
              </button>
            </div>
          </div>

          {/* Real-time System Event Terminal */}
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />

          <button
            onClick={resetLab}
            disabled={isSending}
            className="w-full py-2 border border-slate-700 text-slate-400 text-[10px] font-mono rounded hover:bg-slate-850 hover:text-white transition-colors cursor-pointer"
          >
            Reset Handshake Flow
          </button>
        </div>
      </div>
    </div>
  );
}
