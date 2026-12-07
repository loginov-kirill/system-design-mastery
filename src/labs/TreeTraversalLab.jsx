import React, { useState, useMemo, useEffect, useRef } from 'react';
import ReactFlow, { Background, Controls, Handle, Position } from 'reactflow';
import 'reactflow/dist/style.css';
import { useSimulationSteps } from '../hooks/useSimulationSteps';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { GitBranch, Play, Pause, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';

const hiddenHandleStyle = { opacity: 0, width: 4, height: 4, pointerEvents: 'none' };

const TreeCircleNode = ({ data }) => {
  let bg = 'var(--sb-node-bg)';
  let fg = 'var(--sb-ink)';
  let border = '1.5px solid var(--sb-border-strong)';
  let ring = 'var(--sb-node-shadow)';

  if (data.isVisited) {
    bg = '#2563eb';
    fg = '#ffffff';
    border = '2px solid #60a5fa';
  }
  if (data.isCurrent) {
    border = '2.5px solid #f59e0b';
    ring = '0 0 0 3px rgba(245, 158, 11, 0.22), var(--sb-node-shadow)';
  }

  return (
    <div
      style={{
        width: 52,
        height: 52,
        borderRadius: '50%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: bg,
        color: fg,
        border,
        boxShadow: ring,
        fontFamily: 'var(--font-mono)',
        fontSize: '16px',
        fontWeight: 600,
        transition: 'all 0.2s ease',
      }}
    >
      <Handle id="top" type="target" position={Position.Top} style={hiddenHandleStyle} />
      <span>{data.label}</span>
      <Handle id="bottom" type="source" position={Position.Bottom} style={hiddenHandleStyle} />
    </div>
  );
};

const nodeTypes = {
  treeCircle: TreeCircleNode,
};

const baseNodes = [
  { id: '1', position: { x: 300, y: 40 }, data: { label: 'A' } },
  { id: '2', position: { x: 150, y: 150 }, data: { label: 'B' } },
  { id: '3', position: { x: 450, y: 150 }, data: { label: 'C' } },
  { id: '4', position: { x: 75, y: 265 }, data: { label: 'D' } },
  { id: '5', position: { x: 225, y: 265 }, data: { label: 'E' } },
  { id: '6', position: { x: 375, y: 265 }, data: { label: 'F' } },
  { id: '7', position: { x: 525, y: 265 }, data: { label: 'G' } },
].map((n) => ({ ...n, type: 'treeCircle' }));

const baseEdges = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e2-4', source: '2', target: '4' },
  { id: 'e2-5', source: '2', target: '5' },
  { id: 'e3-6', source: '3', target: '6' },
  { id: 'e3-7', source: '3', target: '7' },
];

const tree = {
  1: { left: '2', right: '3' },
  2: { left: '4', right: '5' },
  3: { left: '6', right: '7' },
  4: { left: null, right: null },
  5: { left: null, right: null },
  6: { left: null, right: null },
  7: { left: null, right: null },
};

const MODE_NOTES = {
  preorder: {
    order: 'Root -> Left -> Right',
    desc: 'Visits parent before children. Used to serialize/clone ASTs and directory hierarchies.',
  },
  inorder: {
    order: 'Left -> Root -> Right',
    desc: 'Visits left subtree, root, then right subtree. Produces sorted output on a Binary Search Tree.',
  },
  postorder: {
    order: 'Left -> Right -> Root',
    desc: 'Processes children before parent. Ideal for bottom-up dependency deletion and subtree aggregation.',
  },
  levelorder: {
    order: 'Breadth-First by Depth',
    desc: 'Uses a FIFO queue to visit nodes level by level from root downward.',
  },
};

function generateSteps(mode) {
  const steps = [];
  const visited = [];

  function traverse(node) {
    if (!node) return;
    steps.push({ current: node, visited: [...visited] });

    if (mode === 'preorder') {
      visited.push(node);
      steps.push({ current: node, visited: [...visited] });
    }

    if (tree[node].left) {
      traverse(tree[node].left);
      steps.push({ current: node, visited: [...visited] });
    }

    if (mode === 'inorder') {
      visited.push(node);
      steps.push({ current: node, visited: [...visited] });
    }

    if (tree[node].right) {
      traverse(tree[node].right);
      steps.push({ current: node, visited: [...visited] });
    }

    if (mode === 'postorder') {
      visited.push(node);
      steps.push({ current: node, visited: [...visited] });
    }
  }

  if (mode === 'levelorder') {
    const queue = ['1'];
    while (queue.length > 0) {
      const node = queue.shift();
      steps.push({ current: node, visited: [...visited] });
      visited.push(node);
      steps.push({ current: node, visited: [...visited] });
      if (tree[node].left) queue.push(tree[node].left);
      if (tree[node].right) queue.push(tree[node].right);
    }
  } else {
    traverse('1');
  }

  steps.push({ current: null, visited: [...visited] });
  return steps;
}

const traversals = {
  preorder: generateSteps('preorder'),
  inorder: generateSteps('inorder'),
  postorder: generateSteps('postorder'),
  levelorder: generateSteps('levelorder'),
};

export default function TreeTraversalLab() {
  const [mode, setMode] = useState('inorder');
  const [logs, setLogs] = useState([]);
  const lastLoggedKeyRef = useRef('');
  const steps = traversals[mode];
  const { currentStep, stepData, isPlaying, setIsPlaying, nextStep, prevStep, reset } =
    useSimulationSteps(steps, 650);

  const handleModeChange = (newMode) => {
    lastLoggedKeyRef.current = '';
    setMode(newMode);
    reset();
    setLogs([]);
  };

  const safeStepData = stepData || steps[0];

  useEffect(() => {
    const key = `${mode}:${currentStep}`;
    if (lastLoggedKeyRef.current === key) return;
    lastLoggedKeyRef.current = key;

    const currentLabel = baseNodes.find((n) => n.id === safeStepData.current)?.data.label;
    const visitedLabels = safeStepData.visited
      .map((id) => baseNodes.find((n) => n.id === id)?.data.label)
      .filter(Boolean);

    let text = `Initialized ${mode} traversal at root A.`;
    let type = 'system';
    if (!safeStepData.current && visitedLabels.length === baseNodes.length) {
      text = `Traversal complete: [${visitedLabels.join(', ')}].`;
      type = 'success';
    } else if (currentLabel) {
      const justVisited =
        safeStepData.visited[safeStepData.visited.length - 1] === safeStepData.current;
      text = justVisited
        ? `Recorded node ${currentLabel} -> [${visitedLabels.join(', ')}]`
        : `Inspecting stack frame at node ${currentLabel}`;
      type = justVisited ? 'info' : 'system';
    }

    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs((prev) =>
      [
        {
          id: `${key}-${Date.now()}`,
          text,
          type,
          timestamp,
        },
        ...prev,
      ].slice(0, 30)
    );
  }, [mode, currentStep, safeStepData]);

  const nodes = baseNodes.map((node) => ({
    ...node,
    data: {
      ...node.data,
      isVisited: safeStepData.visited.includes(node.id),
      isCurrent: safeStepData.current === node.id,
    },
  }));

  const edges = baseEdges.map((edge) => {
    const active = safeStepData.current === edge.target;
    return {
      ...edge,
      sourceHandle: 'bottom',
      targetHandle: 'top',
      animated: active,
      style: {
        stroke: active ? '#f59e0b' : 'var(--sb-edge-idle)',
        strokeWidth: active ? 2.5 : 1.5,
      },
    };
  });

  const resultLabels = useMemo(
    () =>
      safeStepData.visited
        .map((id) => baseNodes.find((n) => n.id === id)?.data.label)
        .filter(Boolean),
    [safeStepData.visited]
  );

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      {/* 1. Interactive Tree Canvas */}
      <div className="relative order-2 md:order-1 h-[42vh] shrink-0 md:flex-1 md:h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.22 }}
          className="sb-canvas"
          nodesDraggable={false}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* 2. Educational Info & Control Panel */}
      <div className="w-full md:w-[430px] lg:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <GitBranch className="text-[var(--sb-accent-ink)]" size={22} />
          <span>Tree Traversals</span>
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          ALGORITHM: DFS CALL STACK VS BFS QUEUE
        </p>

        <p className="text-xs text-[var(--sb-ink-secondary)] mb-5 leading-relaxed">
          Tree traversal defines the exact visiting sequence across hierarchical data structures
          such as query execution plans, B-Trees, and compiler syntax trees.
        </p>

        {/* Traversal Mode Tabs */}
        <div className="bg-[var(--sb-surface)] border border-[var(--sb-border)] rounded-xl p-4 space-y-3 mb-5">
          <div className="text-[11px] font-semibold text-[var(--sb-ink)] uppercase tracking-wider font-mono">
            1. Select Traversal Strategy
          </div>
          <ClientTabs
            tabs={[
              { id: 'preorder', label: 'Pre-order' },
              { id: 'inorder', label: 'In-order' },
              { id: 'postorder', label: 'Post-order' },
              { id: 'levelorder', label: 'Level-order' },
            ]}
            activeTab={mode}
            onTabChange={handleModeChange}
          />
          <div className="bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] rounded-lg p-3 text-xs space-y-1">
            <div className="font-mono font-semibold text-[var(--sb-accent-ink)] text-[11px]">
              {MODE_NOTES[mode].order}
            </div>
            <p className="text-[var(--sb-ink-secondary)] text-[11.5px] leading-relaxed">
              {MODE_NOTES[mode].desc}
            </p>
          </div>
        </div>

        {/* Result Array Readout */}
        <div className="bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] rounded-xl p-4 mb-5 font-mono">
          <div className="flex items-center justify-between text-[10.5px] text-[var(--sb-ink-muted)] uppercase font-semibold mb-2">
            <span>Result Array</span>
            <span>
              Step {currentStep + 1} / {steps.length}
            </span>
          </div>
          <div className="min-h-10 bg-[var(--sb-surface)] border border-[var(--sb-border-strong)] rounded-lg flex items-center px-3 py-2 text-[var(--sb-accent-ink)] tracking-wider text-sm font-semibold">
            [{resultLabels.join(', ')}]
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex gap-2 mb-5">
          <button
            type="button"
            onClick={prevStep}
            className="sb-btn-secondary px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft size={14} />
            <span>Prev</span>
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className={`flex-1 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              isPlaying ? 'bg-red-600 hover:bg-red-500 text-white' : 'sb-btn-primary'
            }`}
          >
            {isPlaying ? (
              <Pause size={13} fill="currentColor" />
            ) : (
              <Play size={13} fill="currentColor" />
            )}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={nextStep}
            className="sb-btn-secondary px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight size={14} />
          </button>
          <button
            type="button"
            onClick={() => {
              lastLoggedKeyRef.current = '';
              reset();
              setLogs([]);
            }}
            title="Reset Traversal"
            aria-label="Reset"
            className="sb-btn-secondary px-3 py-2.5 rounded-lg text-xs flex items-center justify-center cursor-pointer"
          >
            <RotateCcw size={14} />
          </button>
        </div>

        <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-36" />
      </div>
    </div>
  );
}
