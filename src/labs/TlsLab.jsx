import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import LabControlPanel from '../components/LabControlPanel';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { Lock, Unlock, Key, FileCheck2, Zap, RefreshCw, Eye } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function TlsLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Current active step of the TLS Handshake (0 to 7)
  const [activeStep, setActiveStep] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [sessionKeyGenerated, setSessionKeyGenerated] = useState(false);
  const [isSecure, setIsSecure] = useState(false);

  // Verification icons states
  const [clientIcon, setClientIcon] = useState(null);
  const [serverIcon, setServerIcon] = useState(null);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: "TLS 1.2 Handshake simulator ready. Click 'Step 1' to start the TCP negotiation.",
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
      p.progress += p.speed || 0.02;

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
        id: 'client',
        type: 'client',
        data: {
          label: 'Client Browser',
          subLabel: isSecure
            ? '🔐 HTTPS Secure!'
            : sessionKeyGenerated
              ? 'Status: Symmetric Key Ready'
              : 'Status: Negotiating TLS',
          color: isSecure ? '#10b981' : '#0ea5e9',
          isInteractive: true,
        },
        position: { x: 50, y: 220 },
      },
      {
        id: 'server',
        type: 'server',
        data: {
          label: 'Web Server',
          subLabel: isSecure
            ? '🔐 HTTPS Secure!'
            : sessionKeyGenerated
              ? 'Status: Symmetric Key Ready'
              : 'Status: Negotiating TLS',
          color: isSecure ? '#10b981' : '#8b5cf6',
          isInteractive: true,
          size: 'large',
        },
        position: { x: 580, y: 210 },
      },
    ];

    setNodes(layoutNodes);
  }, [sessionKeyGenerated, isSecure, setNodes]);

  // Synchronize React Flow edges
  useEffect(() => {
    setEdges([
      {
        id: 'e-tls',
        source: 'client',
        target: 'server',
        type: 'packetEdge',
        data: { color: isSecure ? '#10b981' : '#475569', packets: [] },
      },
    ]);
  }, [isSecure, setEdges]);

  // Execute TLS step
  const executeStep = (stepNum) => {
    if (isSending) return;
    setIsSending(true);

    if (stepNum === 1) {
      // Step 1: TCP Handshake (Syn -> SynAck -> Ack)
      addLog(
        `[Step 1] Initiating standard TCP 3-way handshake to establish transport session...`,
        'write'
      );

      pushPacket(
        'e-tls',
        '#64748b',
        false,
        () => {
          addLog(`[Server] Received SYN. Returning SYN-ACK packet...`, 'replicate');

          pushPacket(
            'e-tls',
            '#64748b',
            true,
            () => {
              addLog(`[Client] Received SYN-ACK. Sending final ACK back...`, 'replicate');

              pushPacket(
                'e-tls',
                '#64748b',
                false,
                () => {
                  setActiveStep(1);
                  addLog(
                    `✅ TCP Connection established between Client and Server. Ready for TLS handshake!`,
                    'success'
                  );
                  setIsSending(false);
                },
                'ACK'
              );
            },
            'SYN-ACK'
          );
        },
        'SYN'
      );
    } else if (stepNum === 2) {
      // Step 2: Client Hello
      addLog(
        `[Step 2] Client sending "Client Hello" (Supported Ciphers, Client Random String, SSL Version)...`,
        'write'
      );

      pushPacket(
        'e-tls',
        '#0ea5e9',
        false,
        () => {
          setActiveStep(2);
          addLog(
            `[Server] Received Client Hello. Parsed compatible ciphers and random seed.`,
            'system'
          );
          setIsSending(false);
        },
        'Client Hello'
      );
    } else if (stepNum === 3) {
      // Step 3: Server Hello & Certificate
      addLog(
        `[Step 3] Server sending "Server Hello" (Selected Cipher), SSL Certificate, and Server Public Key...`,
        'write'
      );

      setServerIcon(<FileCheck2 size={24} className="text-yellow-400 animate-pulse" />);
      pushPacket(
        'e-tls',
        '#8b5cf6',
        true,
        () => {
          setActiveStep(3);
          addLog(
            `[Client] Received Server Hello. Validating server SSL certificate authority signature...`,
            'system'
          );
          setIsSending(false);
        },
        'Server Hello + Cert'
      );
    } else if (stepNum === 4) {
      // Step 4: Verify Certificate
      addLog(
        `[Step 4] Client verifying SSL certificate. CA Signature checked -> Certificate is VALID!`,
        'write'
      );
      setClientIcon(<FileCheck2 size={24} className="text-emerald-400" />);

      setTimeout(() => {
        setActiveStep(4);
        addLog(
          `[Client] Certificate approved! Generating a 48-byte Premaster Secret...`,
          'success'
        );
        setIsSending(false);
      }, 1000);
    } else if (stepNum === 5) {
      // Step 5: Client Key Exchange
      addLog(
        `[Step 5] Client encrypts Premaster Secret with server's RSA Public Key and sends "Client Key Exchange"`,
        'write'
      );
      setClientIcon(<Key size={24} className="text-amber-400" />);

      pushPacket(
        'e-tls',
        '#f59e0b',
        false,
        () => {
          setActiveStep(5);
          addLog(
            `[Server] Decrypted Premaster Secret locally using its private RSA key. Key exchanged safely!`,
            'success'
          );
          setIsSending(false);
        },
        'Client Key Exchange'
      );
    } else if (stepNum === 6) {
      // Step 6: Generate Session Keys
      addLog(
        `[Step 6] Both nodes independently compute the symmetric Session Key from the Premaster Secret.`,
        'write'
      );

      setTimeout(() => {
        setSessionKeyGenerated(true);
        setClientIcon(<Key size={24} className="text-rose-400" />);
        setServerIcon(<Key size={24} className="text-rose-400" />);
        setActiveStep(6);
        addLog(
          `✅ Symmetric Session Keys derived on Client and Server. Future traffic is fully encrypted.`,
          'success'
        );
        setIsSending(false);
      }, 1200);
    } else if (stepNum === 7) {
      // Step 7: Finished (Symmetric Verification)
      addLog(
        `[Step 7] Client & Server exchange encrypted "Finished" verification handshakes to confirm cipher success...`,
        'write'
      );
      setClientIcon(<Lock size={24} className="text-emerald-500 animate-bounce" />);

      pushPacket(
        'e-tls',
        '#10b981',
        false,
        () => {
          setServerIcon(<Lock size={24} className="text-emerald-500 animate-bounce" />);

          pushPacket(
            'e-tls',
            '#10b981',
            true,
            () => {
              setIsSecure(true);
              setActiveStep(7);
              addLog(
                `🎉 Handshake Complete! Secure HTTPS session successfully established.`,
                'success'
              );
              setIsSending(false);
            },
            'Finished (Server)'
          );
        },
        'Finished (Client)'
      );
    } else if (stepNum === 8) {
      // Step 8: Encrypted App Data transfer
      addLog(
        `[Step 8] Client requesting index page via symmetrically encrypted channel: GET /index.html`,
        'write'
      );

      pushPacket(
        'e-tls',
        '#10b981',
        false,
        () => {
          addLog(
            `[Server] Decrypted query, fetched page, and returning symmetrically encrypted webpage byte stream.`,
            'replicate'
          );

          pushPacket(
            'e-tls',
            '#10b981',
            true,
            () => {
              addLog(
                `🎉 SUCCESS! Browser received and decrypted "index.html" payload in 12ms.`,
                'success'
              );
              setIsSending(false);
            },
            'Encrypted HTML',
            0.03
          );
        },
        'Encrypted HTTP GET',
        0.03
      );
    }
  };

  const resetLab = () => {
    if (isSending) return;
    setActiveStep(0);
    setSessionKeyGenerated(false);
    setIsSecure(false);
    setClientIcon(null);
    setServerIcon(null);
    addLog('TLS handshake reset to base state.', 'system');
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

        {/* Floating Icons for Client */}
        <div className="absolute left-[130px] top-[140px] z-10 pointer-events-none">
          <AnimatePresence mode="wait">
            {clientIcon && (
              <motion.div
                key={activeStep}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                {clientIcon}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Floating Icons for Server */}
        <div className="absolute right-[130px] top-[140px] z-10 pointer-events-none">
          <AnimatePresence mode="wait">
            {serverIcon && (
              <motion.div
                key={activeStep}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                {serverIcon}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Secure Handshake Overlay Status */}
        <div className="absolute top-4 left-4 bg-[#0a0f1e]/95 border border-pink-500/20 rounded p-4 text-xs space-y-1.5 z-10 font-mono w-[280px]">
          <div className="text-pink-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            Session Encryption
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${activeStep >= 1 ? 'bg-emerald-400 animate-pulse' : 'bg-slate-700'}`}
            />
            <span>TCP Handshake: {activeStep >= 1 ? 'Established' : 'Idle'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${sessionKeyGenerated ? 'bg-emerald-400 animate-pulse' : 'bg-slate-700'}`}
            />
            <span>Symmetric Session Keys: {sessionKeyGenerated ? 'Generated' : 'null'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${isSecure ? 'bg-emerald-400 animate-pulse' : 'bg-slate-700'}`}
            />
            <span>Channel Security: {isSecure ? '🔐 HTTPS Secure!' : '🔓 Unencrypted'}</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Control Panel */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Lock className="text-emerald-400" size={24} /> TLS Handshake
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-emerald-500/70 uppercase font-black mb-4">
          CONCEPT: TRANSPORT LAYER SECURITY
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Transport Layer Security (TLS) establishes an encrypted transport layer session over TCP.
          It uses asymmetric cryptography to safely exchange a pre-master secret, which is then used
          to derive symmetric keys for ultra-fast session encryption.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          {/* Active Flow description block */}
          <div className="bg-slate-900/40 p-3 rounded border border-slate-800 text-[10px] text-slate-400 leading-relaxed font-mono">
            <span>
              💡 <b>Interactive Handshake:</b> Click each step in numerical order. Watch the packets
              travel across nodes and carry critical cryptographic payloads (Public keys,
              Certificates, secrets, and symmetric data) back and forth.
            </span>
          </div>

          {/* Handshake step buttons */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-2.5">
            <div className="text-cyan-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Lock size={14} /> TLS Handshake Protocol Steps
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
                <span>Step 1: TCP Handshake</span>
                <span>(Client ↔ Server)</span>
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
                <span>Step 2: Client Hello</span>
                <span>(Client → Server)</span>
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
                <span>Step 3: Server Hello & Cert</span>
                <span>(Server → Client)</span>
              </button>

              <button
                onClick={() => executeStep(4)}
                disabled={isSending || activeStep !== 3}
                className={`w-full py-1.5 px-3 rounded text-left flex justify-between ${
                  activeStep === 3 && !isSending
                    ? 'bg-cyan-600 text-white font-bold cursor-pointer'
                    : activeStep > 4 // step 4 is client-only verification
                      ? 'bg-slate-950 text-slate-500 line-through'
                      : 'bg-slate-900/40 text-slate-600 cursor-not-allowed'
                }`}
              >
                <span>Step 4: Verify Certificate</span>
                <span>(Client CA Validation)</span>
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
                <span>Step 5: Client Key Exchange</span>
                <span>(Client → Server)</span>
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
                <span>Step 6: Derive Session Keys</span>
                <span>(Symmetric Creation)</span>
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
                <span>Step 7: Finished Handshake</span>
                <span>(Client ↔ Server)</span>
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
                <span>Step 8: Encrypted App Data</span>
                <span>(HTTPS Request ↔ Response)</span>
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
