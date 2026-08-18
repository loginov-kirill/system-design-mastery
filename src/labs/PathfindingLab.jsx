import React, { useMemo } from 'react';
import ReactFlow, { Background, Controls, Panel } from 'reactflow';
import 'reactflow/dist/style.css';
import { useSimulationSteps } from '../hooks/useSimulationSteps';

const GRID_SIZE = 5;
const NODE_SPACING = 100;

// Generate Grid Nodes
const generateGridNodes = () => {
  const nodes = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      nodes.push({
        id: `n-${r}-${c}`,
        type: 'default',
        position: { x: c * NODE_SPACING + 100, y: r * NODE_SPACING + 100 },
        data: { label: `${r},${c}` },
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
        },
      });
    }
  }
  // Start and End nodes
  nodes.find((n) => n.id === 'n-0-0').style.border = '3px solid #10b981'; // Green start
  nodes.find((n) => n.id === 'n-0-0').data.label = 'Start';
  nodes.find((n) => n.id === `n-${GRID_SIZE - 1}-${GRID_SIZE - 1}`).style.border =
    '3px solid #ef4444'; // Red end
  nodes.find((n) => n.id === `n-${GRID_SIZE - 1}-${GRID_SIZE - 1}`).data.label = 'End';
  return nodes;
};

// Generate Grid Edges
const generateGridEdges = () => {
  const edges = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (c < GRID_SIZE - 1) {
        // Right neighbor
        edges.push({
          id: `e-${r}-${c}-r`,
          source: `n-${r}-${c}`,
          target: `n-${r}-${c + 1}`,
          style: { stroke: '#334155' },
        });
      }
      if (r < GRID_SIZE - 1) {
        // Bottom neighbor
        edges.push({
          id: `e-${r}-${c}-b`,
          source: `n-${r}-${c}`,
          target: `n-${r + 1}-${c}`,
          style: { stroke: '#334155' },
        });
      }
    }
  }
  return edges;
};

// Extremely simplified hardcoded BFS steps for visualization purposes
// In a real app, you'd run the actual algorithm to generate these steps
const bfsSteps = [
  { visited: ['n-0-0'], queue: ['n-0-1', 'n-1-0'], path: [] },
  { visited: ['n-0-0', 'n-0-1'], queue: ['n-1-0', 'n-0-2', 'n-1-1'], path: [] },
  { visited: ['n-0-0', 'n-0-1', 'n-1-0'], queue: ['n-0-2', 'n-1-1', 'n-2-0'], path: [] },
  {
    visited: ['n-0-0', 'n-0-1', 'n-1-0', 'n-0-2'],
    queue: ['n-1-1', 'n-2-0', 'n-0-3', 'n-1-2'],
    path: [],
  },
  {
    visited: ['n-0-0', 'n-0-1', 'n-1-0', 'n-0-2', 'n-1-1'],
    queue: ['n-2-0', 'n-0-3', 'n-1-2', 'n-2-1'],
    path: [],
  },
  {
    visited: ['n-0-0', 'n-0-1', 'n-1-0', 'n-0-2', 'n-1-1', 'n-2-0'],
    queue: ['n-0-3', 'n-1-2', 'n-2-1', 'n-3-0'],
    path: [],
  },
  // ... fast forward to end for brevity
  {
    visited: [
      'n-0-0',
      'n-0-1',
      'n-1-0',
      'n-0-2',
      'n-1-1',
      'n-2-0',
      'n-0-3',
      'n-1-2',
      'n-2-1',
      'n-3-0',
      'n-0-4',
      'n-1-3',
      'n-2-2',
      'n-3-1',
      'n-4-0',
      'n-1-4',
      'n-2-3',
      'n-3-2',
      'n-4-1',
      'n-2-4',
      'n-3-3',
      'n-4-2',
      'n-3-4',
      'n-4-3',
    ],
    queue: ['n-4-4'],
    path: [],
  },
  {
    visited: [
      'n-0-0',
      'n-0-1',
      'n-1-0',
      'n-0-2',
      'n-1-1',
      'n-2-0',
      'n-0-3',
      'n-1-2',
      'n-2-1',
      'n-3-0',
      'n-0-4',
      'n-1-3',
      'n-2-2',
      'n-3-1',
      'n-4-0',
      'n-1-4',
      'n-2-3',
      'n-3-2',
      'n-4-1',
      'n-2-4',
      'n-3-3',
      'n-4-2',
      'n-3-4',
      'n-4-3',
      'n-4-4',
    ],
    queue: [],
    path: ['n-0-0', 'n-0-1', 'n-0-2', 'n-1-2', 'n-2-2', 'n-3-2', 'n-4-2', 'n-4-3', 'n-4-4'],
  },
];

export default function PathfindingLab() {
  const initialNodes = useMemo(() => generateGridNodes(), []);
  const initialEdges = useMemo(() => generateGridEdges(), []);

  const { currentStep, stepData, isPlaying, setIsPlaying, nextStep, prevStep, reset } =
    useSimulationSteps(bfsSteps, 800);

  const nodes = initialNodes.map((node) => {
    let bg = '#1e293b';
    let color = '#94a3b8';
    let border = '2px solid #334155';

    if (stepData.path.includes(node.id)) {
      bg = '#065f46'; // path green
      color = '#fff';
      border = '2px solid #10b981';
    } else if (stepData.visited.includes(node.id)) {
      bg = '#3b82f6'; // visited blue
      color = '#fff';
      border = '2px solid #60a5fa';
    } else if (stepData.queue.includes(node.id)) {
      bg = '#b45309'; // queue yellow/orange
      color = '#fff';
      border = '2px solid #f59e0b';
    }

    if (node.id === 'n-0-0') border = '3px solid #10b981';
    if (node.id === `n-${GRID_SIZE - 1}-${GRID_SIZE - 1}`) border = '3px solid #ef4444';

    return {
      ...node,
      style: { ...node.style, background: bg, color, border },
    };
  });

  return (
    <div className="h-full w-full bg-[#050510]">
      <ReactFlow nodes={nodes} edges={initialEdges} fitView className="bg-[#050510]">
        <Background color="#1e293b" gap={16} />
        <Controls className="bg-slate-800 border-slate-700 fill-white" />

        <Panel
          position="top-right"
          className="bg-slate-900 p-4 border border-slate-700 rounded-lg shadow-xl w-72"
        >
          <h3 className="font-bold text-lg mb-2 text-cyan-400">Breadth-First Search (BFS)</h3>
          <p className="text-xs text-slate-400 mb-4">
            Guarantees shortest path on unweighted graphs.
          </p>

          <div className="flex flex-col gap-2 mb-4">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <div className="w-4 h-4 bg-orange-600 border border-orange-400 rounded"></div> In
              Queue (Frontier)
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <div className="w-4 h-4 bg-blue-600 border border-blue-400 rounded"></div> Visited
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <div className="w-4 h-4 bg-emerald-800 border border-emerald-500 rounded"></div>{' '}
              Shortest Path
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={prevStep}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded text-sm text-white"
            >
              Prev
            </button>
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex-1 py-1 rounded text-sm font-bold ${isPlaying ? 'bg-rose-600' : 'bg-cyan-600'} text-white`}
            >
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              onClick={nextStep}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded text-sm text-white"
            >
              Next
            </button>
          </div>
          <div className="mt-3 flex justify-between">
            <button onClick={reset} className="text-xs text-slate-500 hover:text-white">
              Reset
            </button>
            <div className="text-xs text-slate-500">
              Step: {currentStep + 1} / {bfsSteps.length}
            </div>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}
