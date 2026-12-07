import React from 'react';
import ReactFlow, { Background, Controls, Panel } from 'reactflow';
import 'reactflow/dist/style.css';
import { useSimulationSteps } from '../hooks/useSimulationSteps';

const initialNodes = [
  { id: '1', position: { x: 300, y: 50 }, data: { label: 'A' }, style: {} },
  { id: '2', position: { x: 150, y: 150 }, data: { label: 'B' }, style: {} },
  { id: '3', position: { x: 450, y: 150 }, data: { label: 'C' }, style: {} },
  { id: '4', position: { x: 75, y: 250 }, data: { label: 'D' }, style: {} },
  { id: '5', position: { x: 225, y: 250 }, data: { label: 'E' }, style: {} },
  { id: '6', position: { x: 375, y: 250 }, data: { label: 'F' }, style: {} },
  { id: '7', position: { x: 525, y: 250 }, data: { label: 'G' }, style: {} },
].map((n) => ({
  ...n,
  type: 'default',
  style: {
    width: 50,
    height: 50,
    borderRadius: '50%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    background: '#1e293b',
    color: '#94a3b8',
    border: '2px solid #334155',
    transition: 'all 0.3s ease',
    fontSize: '18px',
    fontWeight: 'bold',
  },
}));

const initialEdges = [
  { id: 'e1-2', source: '1', target: '2', style: { stroke: '#334155' } },
  { id: 'e1-3', source: '1', target: '3', style: { stroke: '#334155' } },
  { id: 'e2-4', source: '2', target: '4', style: { stroke: '#334155' } },
  { id: 'e2-5', source: '2', target: '5', style: { stroke: '#334155' } },
  { id: 'e3-6', source: '3', target: '6', style: { stroke: '#334155' } },
  { id: 'e3-7', source: '3', target: '7', style: { stroke: '#334155' } },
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
  const [mode, setMode] = React.useState('inorder');
  const steps = traversals[mode];
  const { currentStep, stepData, isPlaying, setIsPlaying, nextStep, prevStep, reset } =
    useSimulationSteps(steps, 800);

  const handleModeChange = (newMode) => {
    setMode(newMode);
    reset();
  };

  const safeStepData = stepData || steps[0];

  const nodes = initialNodes.map((node) => {
    let bg = 'var(--sb-node-bg)';
    let color = 'var(--sb-ink-secondary)';
    let border = '1.5px solid var(--sb-border-strong)';

    if (safeStepData.visited.includes(node.id)) {
      bg = '#2563eb';
      color = '#fff';
      border = '2px solid #60a5fa';
    }

    if (safeStepData.current === node.id) {
      border = '3px solid #f59e0b';
      color = safeStepData.visited.includes(node.id) ? '#fff' : 'var(--sb-ink)';
    }

    return {
      ...node,
      style: { ...node.style, background: bg, color, border, boxShadow: 'var(--sb-card-shadow)' },
    };
  });

  return (
    <div className="h-full w-full sb-canvas">
      <ReactFlow nodes={nodes} edges={initialEdges} fitView className="sb-canvas">
        <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        <Controls />

        <Panel position="top-right" className="sb-hud-overlay p-4 rounded-xl w-72">
          <h3 className="font-bold text-lg mb-2 text-[var(--sb-accent-ink)]">Tree Traversals</h3>

          <div className="flex flex-col gap-2 mb-4">
            <div className="flex gap-2 bg-slate-800 p-1 rounded">
              <button
                onClick={() => handleModeChange('preorder')}
                className={`flex-1 py-1 text-xs rounded ${mode === 'preorder' ? 'bg-slate-600 text-white' : 'text-slate-400'}`}
              >
                Pre-order
              </button>
              <button
                onClick={() => handleModeChange('inorder')}
                className={`flex-1 py-1 text-xs rounded ${mode === 'inorder' ? 'bg-slate-600 text-white' : 'text-slate-400'}`}
              >
                In-order
              </button>
            </div>
            <div className="flex gap-2 bg-slate-800 p-1 rounded">
              <button
                onClick={() => handleModeChange('postorder')}
                className={`flex-1 py-1 text-xs rounded ${mode === 'postorder' ? 'bg-slate-600 text-white' : 'text-slate-400'}`}
              >
                Post-order
              </button>
              <button
                onClick={() => handleModeChange('levelorder')}
                className={`flex-1 py-1 text-xs rounded ${mode === 'levelorder' ? 'bg-slate-600 text-white' : 'text-slate-400'}`}
              >
                Level-order
              </button>
            </div>
          </div>

          <div className="mb-4">
            <div className="text-xs text-slate-400 mb-1">Result Array:</div>
            <div className="h-8 bg-slate-950 border border-slate-800 rounded flex items-center px-2 font-mono text-[var(--sb-accent-ink)] tracking-widest text-sm">
              [
              {safeStepData.visited
                .map((id) => {
                  const node = initialNodes.find((n) => n.id === id);
                  return node ? node.data.label : '';
                })
                .filter(Boolean)
                .join(', ')}
              ]
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={prevStep}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded text-sm text-[var(--sb-ink)]"
            >
              Prev
            </button>
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex-1 py-1 rounded text-sm font-bold ${isPlaying ? 'bg-red-600 text-white' : 'sb-btn-primary'}`}
            >
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              onClick={nextStep}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded text-sm text-[var(--sb-ink)]"
            >
              Next
            </button>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}
