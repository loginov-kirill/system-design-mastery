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
    id: 'git_repo',
    type: 'db',
    data: { label: 'Git Repository', subLabel: 'desired_state.yaml', color: '#f59e0b' },
    position: { x: 30, y: 190 },
  },
  {
    id: 'argocd',
    type: 'proxy',
    data: {
      label: 'ArgoCD Operator',
      subLabel: 'Reconciliation: 10s • Synced',
      color: '#10b981',
      size: 100,
    },
    position: { x: 230, y: 190 },
  },
  {
    id: 'k8s',
    type: 'proxy',
    data: {
      label: 'Kubernetes Cluster',
      subLabel: 'Actual Cluster State',
      color: '#3b82f6',
      size: 90,
    },
    position: { x: 410, y: 195 },
  },
  {
    id: 'pod_1',
    type: 'service',
    data: { label: 'Pod Replica 1', subLabel: 'Running v1.0', color: '#3b82f6' },
    position: { x: 570, y: 80 },
  },
  {
    id: 'pod_2',
    type: 'service',
    data: { label: 'Pod Replica 2', subLabel: 'Running v1.0', color: '#3b82f6' },
    position: { x: 570, y: 190 },
  },
  {
    id: 'pod_3',
    type: 'service',
    data: { label: 'Pod Replica 3', subLabel: 'Running v1.0', color: '#3b82f6' },
    position: { x: 570, y: 300 },
  },
];

const initialEdges = [
  {
    id: 'e-g-ar',
    source: 'git_repo',
    target: 'argocd',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-ar-k8s',
    source: 'argocd',
    target: 'k8s',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
  {
    id: 'e-k8s-p1',
    source: 'k8s',
    target: 'pod_1',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-k8s-p2',
    source: 'k8s',
    target: 'pod_2',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
  {
    id: 'e-k8s-p3',
    source: 'k8s',
    target: 'pod_3',
    type: 'packetEdge',
    data: { color: '#3b82f6', packets: [] },
  },
];

export default function GitOpsSyncLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [gitReplicas, setGitReplicas] = useState(2); // desired count: 2 or 3
  const [clusterReplicas, setClusterReplicas] = useState(2); // actual count in cluster
  const [syncStatus, setSyncStatus] = useState('SYNCED'); // 'SYNCED' | 'OUT_OF_SYNC' | 'RECONCILING'

  const [isRunning, setIsRunning] = useState(false);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'GitOps Reconciliation Loop loaded. Git desired state is 2 replicas, Cluster actual state is 2 replicas. Status: Synced.',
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

  // Sync Node visibility dynamically based on replica counts
  useEffect(() => {
    updateNodeData('pod_1', {
      isCrashed: clusterReplicas < 1,
      color: clusterReplicas >= 1 ? '#3b82f6' : '#64748b',
    });
    updateNodeData('pod_2', {
      isCrashed: clusterReplicas < 2,
      color: clusterReplicas >= 2 ? '#3b82f6' : '#64748b',
    });
    updateNodeData('pod_3', {
      isCrashed: clusterReplicas < 3,
      color: clusterReplicas >= 3 ? '#3b82f6' : '#64748b',
    });
  }, [clusterReplicas]);

  // Keep Sync Status on ArgoCD operator Node updated
  useEffect(() => {
    let color = '#10b981';
    let label = 'Synced';

    if (syncStatus === 'OUT_OF_SYNC') {
      color = '#f59e0b';
      label = 'Out of Sync!';
    } else if (syncStatus === 'RECONCILING') {
      color = '#a855f7';
      label = 'Reconciling...';
    }

    updateNodeData('argocd', {
      color,
      subLabel: `Reconciliation: 10s • ${label}`,
    });
  }, [syncStatus]);

  // Scenario 1: Commit Scale Up to Git repo!
  const commitScaleUp = () => {
    if (isRunning) return;
    setIsRunning(true);
    setGitReplicas(3);
    setSyncStatus('OUT_OF_SYNC');

    addLog(`User committed scale-up to Git: "replicas: 3". Git desidered state updated.`, 'read');
    updateNodeData('git_repo', { status: 'desired_state: replicas: 3' });

    // Step 1: Git Polling detects Desdesired change
    setTimeout(() => {
      addLog(
        `[ArgoCD] Polled Git repository. Detected configuration drift! Desdesired: 3, Actual: ${clusterReplicas}.`,
        'warn'
      );
      pushPacket(
        'e-g-ar',
        '#f59e0b',
        false,
        () => {
          setSyncStatus('RECONCILING');
          addLog(`[ArgoCD] Triggering automated synchronization reconciliation loop...`, 'system');

          // Step 2: ArgoCD reconciles with Kubernetes Cluster
          pushPacket(
            'e-ar-k8s',
            '#a855f7',
            false,
            () => {
              updateNodeData('k8s', { status: 'Deploying Pod 3...' });
              addLog(
                `[Kubernetes API] Received replicas scale-up patch directive. Provisioning pod Replica 3...`,
                'info'
              );

              setTimeout(() => {
                setClusterReplicas(3);
                setSyncStatus('SYNCED');
                addLog(
                  `[Kubernetes API] Replica 3 online. Cluster matches desired Git state. Sync RESTORED.`,
                  'success'
                );
                updateNodeData('k8s', { status: 'Idle' });
                setIsRunning(false);
              }, 1200);
            },
            'PATCH REPLICAS: 3',
            0.025
          );
        },
        'OUT_OF_SYNC_ALERT',
        0.025
      );
    }, 1000);
  };

  // Scenario 2: Cluster Drift / Manual kubectl delete pod!
  const triggerClusterDriftDelete = () => {
    if (isRunning) return;
    setIsRunning(true);

    if (clusterReplicas === 2) {
      setClusterReplicas(1);
    } else {
      setClusterReplicas(2);
    }

    setSyncStatus('OUT_OF_SYNC');
    addLog(
      `User executed manual out-of-band edit: "kubectl delete pod". Cluster actual state changed!`,
      'read'
    );
    updateNodeData('k8s', { status: 'Drift detected (Pod deleted)' });

    // ArgoCD continuously runs reconciliation polling, detects drift
    setTimeout(() => {
      addLog(
        `[ArgoCD] Active cluster health probe detected drift! Git desires ${gitReplicas} replicas, but only found ${clusterReplicas} active.`,
        'warn'
      );
      pushPacket(
        'e-ar-k8s',
        '#f59e0b',
        true,
        () => {
          setSyncStatus('RECONCILING');
          addLog(
            `[ArgoCD] Automated self-healing active! Reconciliation scaling patch triggered on cluster.`,
            'system'
          );

          pushPacket(
            'e-ar-k8s',
            '#a855f7',
            false,
            () => {
              updateNodeData('k8s', { status: 'Auto-healing pod...' });
              addLog(
                `[Kubernetes API] Scaling replica set to restore desired state configurations...`,
                'info'
              );

              setTimeout(() => {
                setClusterReplicas(gitReplicas);
                setSyncStatus('SYNCED');
                addLog(
                  `[ArgoCD] Self-healing complete. Actual cluster state matches Git source of truth. Synced.`,
                  'success'
                );
                updateNodeData('k8s', { status: 'Idle' });
                setIsRunning(false);
              }, 1200);
            },
            'REBUILD_POD',
            0.025
          );
        },
        'DRIFT_ALERT',
        0.025
      );
    }, 1000);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setNodes(initialNodes);
    setEdges(initialEdges);
    setGitReplicas(2);
    setClusterReplicas(2);
    setSyncStatus('SYNCED');
    setLogs([
      {
        id: 'reset',
        text: 'GitOps reconciliation loop reset.',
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

        {/* Floating status dashboard */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded-lg p-3.5 text-xs space-y-2.5 z-10 font-mono w-[280px]">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <GitBranch size={12} /> Desdesired vs Actual State
          </div>

          <div className="bg-slate-950 p-2 rounded border border-slate-900 text-[10px] space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Git Desdesired State:</span>
              <span className="text-yellow-400 font-bold">{gitReplicas} replicas</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">K8s Actual State:</span>
              <span className="text-blue-400 font-bold">{clusterReplicas} pods running</span>
            </div>

            <div className="flex justify-between border-t border-slate-900 pt-1 mt-1">
              <span className="text-slate-500">Cluster Sync Status:</span>
              <span
                className={`font-semibold ${syncStatus === 'SYNCED' ? 'text-emerald-400' : syncStatus === 'OUT_OF_SYNC' ? 'text-yellow-500 animate-pulse' : 'text-purple-400'}`}
              >
                {syncStatus}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <GitBranch className="text-[var(--sb-accent-ink)]" size={24} /> GitOps Sync Loop
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: DECLARATIVE DESIRED STATE
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          In cloud-native DevOps architectures, manually making infrastructure changes using kubectl
          or dashboard consoles is a major hazard (introducing "configuration drift").
          <br />
          <br />
          <strong>GitOps</strong> solves this by enforcing Git as the{' '}
          <strong>Single Source of Truth</strong>. All cluster configurations are defined
          declaratively in yaml manifests inside Git.
          <br />
          <br />
          An in-cluster continuous reconciliation operator (like <strong>ArgoCD</strong>) polls Git.
          If a developer pushes a change to Git (e.g. scales replicas), ArgoCD detects the
          out-of-sync configuration and reconciles the cluster actual state. Conversely, if an
          operator manually deletes a pod, ArgoCD detects the drift and <strong>Self-Heals</strong>,
          spinning up replacements automatically.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Declarative Scale-Up
            </h4>
            <p className="text-[11px] text-slate-400 mb-1 leading-normal">
              Commit a change directly to Git (scaling replicas to 3) to witness how ArgoCD
              reconciles the cluster automatically.
            </p>
            <button
              onClick={commitScaleUp}
              disabled={isRunning || gitReplicas === 3}
              className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              Commit Scale to 3 Replicas
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Sim Drifting Failure (Self-Heal)
            </h4>
            <p className="text-[11px] text-slate-400 mb-1 leading-normal">
              Manually delete a cluster container pod using kubectl to see ArgoCD detect drift and
              auto-heal back to Synced desired state.
            </p>
            <button
              onClick={triggerClusterDriftDelete}
              disabled={isRunning}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              Kubectl Delete App Pod
            </button>
          </div>

          <button
            onClick={handleReset}
            className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-1.5 rounded text-xs transition-all cursor-pointer"
          >
            Reset Reconciliation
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
