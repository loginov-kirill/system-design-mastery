import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  RefreshCw,
  Play,
  RotateCcw,
  AlertTriangle,
  ShieldCheck,
  Database,
  Server,
  GitBranch,
  Cpu,
  HardDrive,
} from 'lucide-react';

const initialNodes = [
  {
    id: 'tf_config',
    type: 'db',
    data: { label: 'main.tf Config', subLabel: 'Desired IaC code: port_80=open', color: '#a855f7' },
    position: { x: 30, y: 190 },
  },
  {
    id: 'tf_state',
    type: 'db',
    data: { label: 'terraform.tfstate', subLabel: 'State file mapping', color: '#10b981' },
    position: { x: 230, y: 190 },
  },
  {
    id: 'aws_cloud',
    type: 'proxy',
    data: {
      label: 'Active AWS VPC',
      subLabel: 'Actual Deployment state',
      color: '#10b981',
      size: 100,
    },
    position: { x: 440, y: 190 },
  },
];

const initialEdges = [
  {
    id: 'e-c-st',
    source: 'tf_config',
    target: 'tf_state',
    type: 'packetEdge',
    data: { color: '#a855f7', packets: [] },
  },
  {
    id: 'e-st-aws',
    source: 'tf_state',
    target: 'aws_cloud',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
];

export default function IacDriftLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [driftStatus, setDriftStatus] = useState('SYNCED'); // 'SYNCED' | 'DRIFTED' | 'SCANNING' | 'RECONCILING'
  const [isRunning, setIsRunning] = useState(false);
  const [awsSecurityRules, setAwsSecurityRules] = useState(['Allow Port 80 (HTTP)']);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Infrastructure as Code (IaC) Drifting Detector online. main.tf, state, and AWS VPC are synchronized.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const requestRef = useRef();
  const packetIdCounter = useRef(0);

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

  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.022;

      if (p.progress >= 1) {
        stateChanged = true;
        if (p.onComplete) p.onComplete();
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
    (edgeId, color, reverse = false, onComplete = null, label = '', speed = 0.022) => {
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

  // Keep AWS VPC Node status updated visually based on drift
  useEffect(() => {
    let color = '#10b981';
    let subLabel = 'Actual state synced';

    if (driftStatus === 'DRIFTED') {
      color = '#ef4444';
      subLabel = 'DRIFTED: Port 22 Open (Alert!)';
    } else if (driftStatus === 'SCANNING') {
      color = '#f59e0b';
      subLabel = 'Scanning cloud resources...';
    } else if (driftStatus === 'RECONCILING') {
      color = '#a855f7';
      subLabel = 'Overwriting out-of-band edits...';
    }

    updateNodeData('aws_cloud', { color, subLabel });
  }, [driftStatus]);

  // Scenario 1: Inject Out-of-band Drift manual edit!
  const triggerManualDrift = () => {
    if (isRunning) return;
    setIsRunning(true);
    setDriftStatus('DRIFTED');
    setAwsSecurityRules(['Allow Port 80 (HTTP)', 'Allow Port 22 (SSH) - OUT OF BAND']);

    addLog(
      `Administrator manually logged into AWS Console and created an ingress rule opening Port 22 (SSH).`,
      'read'
    );
    updateNodeData('aws_cloud', { status: 'Security Group Modified' });

    setTimeout(() => {
      addLog(
        `WARNING: Configuration drift detected! AWS Security Group ingress contains manual modifications not declared in main.tf.`,
        'error'
      );
      setIsRunning(false);
    }, 1000);
  };

  // Scenario 2: Execute Terraform Plan Drift scan
  const executeDriftScan = () => {
    if (isRunning) return;
    setIsRunning(true);
    setDriftStatus('SCANNING');

    addLog(`Initiating 'terraform plan' drift scanner...`, 'info');
    updateNodeData('tf_state', { status: 'Reading tfstate mapping...' });

    // State -> Config
    pushPacket(
      'e-c-st',
      '#a855f7',
      true,
      () => {
        addLog(`[Terraform Planner] Refreshing current state file from AWS API...`, 'system');

        // State -> AWS Cloud
        pushPacket(
          'e-st-aws',
          '#f59e0b',
          false,
          () => {
            updateNodeData('aws_cloud', { status: 'Comparing configuration...' });

            setTimeout(() => {
              // Return comparison packet back
              pushPacket(
                'e-st-aws',
                '#f59e0b',
                true,
                () => {
                  if (driftStatus === 'DRIFTED' || awsSecurityRules.length > 1) {
                    setDriftStatus('DRIFTED');
                    addLog(
                      `Drift Scan completed. Discrepancy found! actual AWS has ingress rule: 'port_22' which is missing from main.tf definition.`,
                      'error'
                    );
                  } else {
                    setDriftStatus('SYNCED');
                    addLog(
                      `Drift Scan completed. Desired state matches AWS actual deployment. Sync state: HEALTHY.`,
                      'success'
                    );
                  }

                  updateNodeData('tf_state', { status: 'Idle' });
                  updateNodeData('aws_cloud', { status: 'Idle' });
                  setIsRunning(false);
                },
                'REFRESH_COMPLETE',
                0.025
              );
            }, 800);
          },
          'QUERY_CLOUD',
          0.025
        );
      },
      'LOAD_STATE',
      0.025
    );
  };

  // Scenario 3: Terraform Apply (Reconcile state back to code)
  const executeReconcile = () => {
    if (isRunning) return;
    setIsRunning(true);
    setDriftStatus('RECONCILING');

    addLog(`Initiating 'terraform apply' automatic drift reconciliation loop...`, 'info');
    updateNodeData('tf_config', { status: 'Compiling plan...' });

    // Config -> State
    pushPacket(
      'e-c-st',
      '#a855f7',
      false,
      () => {
        updateNodeData('tf_state', { status: 'Writing tfstate lock...' });

        // State -> AWS Cloud
        pushPacket(
          'e-st-aws',
          '#a855f7',
          false,
          () => {
            addLog(
              `[Terraform Applier] Reconciling AWS VPC state. Revoking manual port 22 security group rule...`,
              'system'
            );

            setTimeout(() => {
              setAwsSecurityRules(['Allow Port 80 (HTTP)']);
              setDriftStatus('SYNCED');
              addLog(
                `[AWS VPC] Revoke ingress rule completed. Actual cloud layout restored. Sync:Synched.`,
                'success'
              );

              updateNodeData('tf_config', { status: 'Idle' });
              updateNodeData('tf_state', { status: 'Idle' });
              updateNodeData('aws_cloud', { status: 'Idle' });
              setIsRunning(false);
            }, 1200);
          },
          'REVOKE INGRESS 22',
          0.025
        );
      },
      'WRITE_LOCK',
      0.025
    );
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setDriftStatus('SYNCED');
    setAwsSecurityRules(['Allow Port 80 (HTTP)']);
    setLogs([
      {
        id: 'reset',
        text: 'IaC drift detector environment reset.',
        type: 'system',
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
    setIsRunning(false);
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

        {/* Floating security group config viewer */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[300px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Database size={12} /> AWS Security Group: "web_sg"
          </div>

          <div className="bg-slate-950 p-2.5 rounded border border-slate-900 text-[10px] space-y-1.5">
            <span className="text-slate-500 block mb-1 font-mono">
              Ingress Rules (Actual Cloud):
            </span>
            {awsSecurityRules.map((rule, idx) => (
              <div
                key={idx}
                className={`p-1.5 rounded border text-[9px] font-mono leading-normal ${
                  rule.includes('OUT OF BAND')
                    ? 'bg-red-500/10 border-red-500/30 text-red-400 font-bold animate-pulse'
                    : 'bg-slate-900/80 border-slate-800 text-slate-300'
                }`}
              >
                {rule}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <GitBranch className="text-[var(--sb-accent-ink)] animate-pulse" size={24} /> IaC Drifting
          Detector
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: IAC STATE RECONCILIATION
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          When cloud architectures are defined declaratively using Infrastructure as Code (IaC)
          tools like <strong>Terraform</strong>, all infrastructure modifications must go through
          Git pull requests.
          <br />
          <br />
          However, administrators occasionally bypass IaC and execute direct, out-of-band edits in
          the cloud console (e.g. manually opening Port 22 SSH for debugging, then forgetting to
          close it). This creates <strong>Configuration Drift</strong>, leaving state files out of
          sync with real-world deployments.
          <br />
          <br />A <strong>Drifting Detector</strong> regularly parses real cloud configurations
          against IaC state files. Running `terraform plan` uncovers these drifts and triggers
          alerts. Subsequently, executing `terraform apply` overwrites the unauthorized out-of-band
          edits, bringing the cluster back into a clean synced desired state.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Inject Console Modification
            </h4>
            <p className="text-[11px] text-slate-400 mb-1 leading-normal">
              Simulate an administrator logging into the AWS web portal and manually adding a
              high-risk security ingress rule (Port 22 Open).
            </p>
            <button
              onClick={triggerManualDrift}
              disabled={isRunning || driftStatus === 'DRIFTED'}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer font-mono"
            >
              Simulate AWS Out-of-band Edit (Drift!)
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Scan & Reconcile Cloud
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={executeDriftScan}
                disabled={isRunning}
                className="sb-btn-primary py-2 px-1 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Execute Plan Scan
              </button>

              <button
                onClick={executeReconcile}
                disabled={isRunning || driftStatus !== 'DRIFTED'}
                className="bg-purple-600 hover:bg-purple-500 text-white font-bold py-2 px-1 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Apply Reconcile
              </button>
            </div>
          </div>

          <button
            onClick={handleReset}
            className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-1.5 rounded text-xs transition-all cursor-pointer"
          >
            Reset IaC State
          </button>
        </div>

        {/* Live Event Logging */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />
        </div>
      </div>
    </div>
  );
}
