import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import LabControlPanel from '../components/LabControlPanel';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  GitCommit,
  Wrench,
  TestTube2,
  Rocket,
  Zap,
  RefreshCw,
  Layers,
  ShieldCheck,
  Play,
} from 'lucide-react';

export default function CiCdLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Pipeline Phase State: 0 (idle/start), 1 (building), 2 (testing), 3 (deploying), 4 (deployed)
  const [activeStep, setActiveStep] = useState(0);
  const [isSending, setIsSending] = useState(false);

  // Failure Injection
  const [failBuild, setFailBuild] = useState(false);
  const [failTest, setFailTest] = useState(false);

  // Phase statuses: 'idle' | 'running' | 'success' | 'failed'
  const [phases, setPhaseStatuses] = useState({
    build: 'idle',
    test: 'idle',
    deploy: 'idle',
  });

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'CI/CD Pipeline idle. Ready to trigger pipeline runs on git push.',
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
    const getBorderColor = (phase) => {
      const status = phases[phase];
      if (status === 'running') return '#eab308'; // yellow
      if (status === 'success') return '#10b981'; // green
      if (status === 'failed') return '#ff0055'; // red
      return '#475569'; // slate
    };

    const getGlowStyle = (phase) => {
      const status = phases[phase];
      if (status === 'running') return `0 0 15px #eab30860`;
      if (status === 'success') return `0 0 15px #10b98140`;
      if (status === 'failed') return `0 0 15px #ff005540`;
      return 'none';
    };

    const layoutNodes = [
      {
        id: 'git',
        type: 'client',
        data: {
          label: 'GitHub Repository',
          subLabel: activeStep > 0 ? 'Code Pushed!' : 'Status: Idle 💤',
          color: '#0ff',
          isInteractive: true,
        },
        position: { x: 50, y: 220 },
      },
      {
        id: 'build_phase',
        type: 'service',
        data: {
          label: 'Build Phase',
          subLabel:
            phases.build === 'idle'
              ? 'Pending'
              : phases.build === 'running'
                ? 'Compiling npm build...'
                : phases.build === 'success'
                  ? 'Build Success!'
                  : 'Build Failed! ❌',
          color: getBorderColor('build'),
          isInteractive: true,
        },
        position: { x: 240, y: 220 },
        style: { boxShadow: getGlowStyle('build') },
      },
      {
        id: 'test_phase',
        type: 'service',
        data: {
          label: 'Test Phase',
          subLabel:
            phases.test === 'idle'
              ? 'Pending'
              : phases.test === 'running'
                ? 'Running Jest coverage...'
                : phases.test === 'success'
                  ? 'Tests Passed!'
                  : 'Tests Failed! ❌',
          color: getBorderColor('test'),
          isInteractive: true,
        },
        position: { x: 430, y: 220 },
        style: { boxShadow: getGlowStyle('test') },
      },
      {
        id: 'deploy_phase',
        type: 'server',
        data: {
          label: 'Production Server',
          subLabel:
            phases.deploy === 'idle'
              ? 'Status: Live (Stable)'
              : phases.deploy === 'running'
                ? 'Deploying artifacts...'
                : phases.deploy === 'success'
                  ? 'Successfully Deployed! 🚀'
                  : 'Deployment Rolled back! ❌',
          color: getBorderColor('deploy'),
          isInteractive: true,
        },
        position: { x: 620, y: 220 },
        style: { boxShadow: getGlowStyle('deploy') },
      },
    ];

    setNodes(layoutNodes);
  }, [phases, activeStep, setNodes]);

  // Synchronize React Flow edges
  useEffect(() => {
    setEdges([
      {
        id: 'e-git-build',
        source: 'git',
        target: 'build_phase',
        type: 'packetEdge',
        data: { color: '#0ff', packets: [] },
      },
      {
        id: 'e-build-test',
        source: 'build_phase',
        target: 'test_phase',
        type: 'packetEdge',
        data: { color: '#ec4899', packets: [] },
      },
      {
        id: 'e-test-deploy',
        source: 'test_phase',
        target: 'deploy_phase',
        type: 'packetEdge',
        data: { color: '#10b981', packets: [] },
      },
    ]);
  }, [setEdges]);

  // Execute Pipeline step by step
  const executePipeline = () => {
    if (isSending) return;
    setIsSending(true);

    // Initial Trigger (from GitHub to Build Phase)
    addLog(
      `[Pipeline Trigger] Code push detected on branch "main". Initializing webhook...`,
      'write'
    );
    setPhaseStatuses({ build: 'idle', test: 'idle', deploy: 'idle' });
    setActiveStep(1);

    pushPacket(
      'e-git-build',
      '#0ff',
      false,
      () => {
        // 1. Enter Build Phase
        addLog(
          `[Build Phase] Webhook received. Spawning runner virtual machine. Running npm ci...`,
          'replicate'
        );
        setPhaseStatuses((prev) => ({ ...prev, build: 'running' }));

        setTimeout(() => {
          if (failBuild) {
            // Failure injected in Build
            setPhaseStatuses((prev) => ({ ...prev, build: 'failed' }));
            addLog(
              `❌ [Build Phase] Compilation Error: Failed to resolve module dependencies. Pipeline aborted!`,
              'error'
            );
            setIsSending(false);
            return;
          }

          // Build Success!
          setPhaseStatuses((prev) => ({ ...prev, build: 'success' }));
          addLog(
            `✅ [Build Phase] Build Successful. Generated distributable bundle artifact.`,
            'success'
          );

          // 2. Pass Artifact to Test Phase
          addLog(`[Pipeline] Transferring build artifact to testing stage runner...`, 'system');

          pushPacket(
            'e-build-test',
            '#ec4899',
            false,
            () => {
              addLog(
                `[Test Phase] Artifact received. Launching Jest runner. Executing unit and integration test coverage...`,
                'replicate'
              );
              setPhaseStatuses((prev) => ({ ...prev, test: 'running' }));
              setActiveStep(2);

              setTimeout(() => {
                if (failTest) {
                  // Failure injected in testing
                  setPhaseStatuses((prev) => ({ ...prev, test: 'failed' }));
                  addLog(
                    `❌ [Test Phase] Assertion Failure: test suite "user_auth.test.js" failed! Pipeline aborted.`,
                    'error'
                  );
                  setIsSending(false);
                  return;
                }

                // Test Success!
                setPhaseStatuses((prev) => ({ ...prev, test: 'success' }));
                addLog(
                  `✅ [Test Phase] All 152 test suites passed successfully! Coverage is 94% (Target: 80%).`,
                  'success'
                );

                // 3. Move to Deploy Phase
                addLog(
                  `[Pipeline] Signing build artifact. Deploying release to Production...`,
                  'system'
                );

                pushPacket(
                  'e-test-deploy',
                  '#10b981',
                  false,
                  () => {
                    addLog(
                      `[Deploy Phase] Connection established via secure SSH. Restarting web servers...`,
                      'replicate'
                    );
                    setPhaseStatuses((prev) => ({ ...prev, deploy: 'running' }));
                    setActiveStep(3);

                    setTimeout(() => {
                      // Deployment succeeds
                      setPhaseStatuses((prev) => ({ ...prev, deploy: 'success' }));
                      setActiveStep(4);
                      addLog(
                        `🚀 [Deploy Phase] Web Server successfully restarted. Assets copied. New release is LIVE!`,
                        'success'
                      );
                      setIsSending(false);
                    }, 1500);
                  },
                  'DEPLOY ARTIFACT'
                );
              }, 1500);
            },
            'BUILD ARTIFACT'
          );
        }, 1500);
      },
      'WEBHOOK TRIGGER'
    );
  };

  const resetPipeline = () => {
    if (isSending) return;
    setActiveStep(0);
    setPhaseStatuses({ build: 'idle', test: 'idle', deploy: 'idle' });
    addLog('Pipeline state reset to idle.', 'system');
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
        <div className="absolute top-4 left-4 bg-[#0a0f1e]/90 border border-fuchsia-500/20 rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-fuchsia-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            Pipeline Status
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full bg-yellow-500 ${phases.build === 'running' || phases.test === 'running' || phases.deploy === 'running' ? 'animate-ping' : ''}`}
            />
            <span>
              Active VM:{' '}
              <span className="font-bold text-yellow-500 uppercase">
                {phases.build === 'running'
                  ? 'Build VM'
                  : phases.test === 'running'
                    ? 'Test VM'
                    : phases.deploy === 'running'
                      ? 'Production VM'
                      : 'Idle'}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${phases.deploy === 'success' ? 'bg-emerald-400' : 'bg-slate-700'}`}
            />
            <span>
              Production Version:{' '}
              <span className="font-bold text-emerald-400">
                {phases.deploy === 'success' ? 'v1.4.2 (New)' : 'v1.4.1 (Stable)'}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. Educational Control Panel */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <GitCommit className="text-cyan-400" size={24} /> CI/CD Pipelines
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: AUTOMATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Continuous Integration (CI) and Continuous Delivery (CD) automate the build, test, and
          release processes, ensuring all commits are thoroughly verified before getting shipped to
          production.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          {/* Information banner */}
          <div className="bg-slate-900/40 p-3 rounded border border-slate-800 text-[10px] text-slate-400 leading-relaxed font-mono">
            <span>
              💡 <b>Interactive Handshake:</b> Click "Trigger Pipeline Run" below to watch code
              travel through automated gates. Inject compilation or assertion test errors on the fly
              to see how the system halts!
            </span>
          </div>

          {/* Trigger box */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="text-cyan-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Zap size={14} /> Git Webhook Triggers
            </div>

            <button
              onClick={executePipeline}
              disabled={isSending}
              className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-mono text-xs font-bold py-2.5 rounded transition-all shadow-[0_0_10px_rgba(6,182,212,0.15)] hover:shadow-[0_0_15px_rgba(6,182,212,0.3)] cursor-pointer"
            >
              {isSending ? 'Pipeline Running...' : 'Trigger Pipeline Run (git push)'}
            </button>
          </div>

          {/* Fault injection */}
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <div className="text-rose-500 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <ShieldCheck size={14} /> Fault Injection Panel
            </div>

            <p className="text-[10px] text-slate-400">
              Force build VM compile errors or Jest testing assertion failures.
            </p>

            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
              <button
                onClick={() => setFailBuild(!failBuild)}
                className={`py-1.5 rounded transition-all border font-bold cursor-pointer ${
                  failBuild
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                    : 'bg-slate-800/40 border-slate-700 text-slate-500'
                }`}
              >
                {failBuild ? '🔴 Injected: Build Error' : '⚪ Inject Build Error'}
              </button>

              <button
                onClick={() => setFailTest(!failTest)}
                className={`py-1.5 rounded transition-all border font-bold cursor-pointer ${
                  failTest
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                    : 'bg-slate-800/40 border-slate-700 text-slate-500'
                }`}
              >
                {failTest ? '🔴 Injected: Test Fail' : '⚪ Inject Test Fail'}
              </button>
            </div>
          </div>

          {/* Real-time System Event Terminal */}
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />

          <button
            onClick={resetPipeline}
            disabled={isSending}
            className="w-full py-2 border border-slate-700 text-slate-400 text-[10px] font-mono rounded hover:bg-slate-850 hover:text-white transition-colors cursor-pointer"
          >
            Reset Pipeline Environment
          </button>
        </div>
      </div>
    </div>
  );
}
