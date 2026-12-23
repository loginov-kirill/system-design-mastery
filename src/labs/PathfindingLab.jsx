import React, { useMemo, useState, useEffect, useRef } from 'react';
import ReactFlow, { Background, Controls, Handle, Position } from 'reactflow';
import 'reactflow/dist/style.css';
import { useSimulationSteps } from '../hooks/useSimulationSteps';
import { TerminalLog } from '../components/SharedUI';
import {
  Compass,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  BarChart3,
} from 'lucide-react';

const GRID_SIZE = 5;
const NODE_SPACING = 96;

const hiddenHandleStyle = { opacity: 0, width: 4, height: 4, pointerEvents: 'none' };

const GridCellNode = ({ data }) => {
  let bg = 'var(--sb-node-bg)';
  let fg = 'var(--sb-ink-secondary)';
  let border = '1.5px solid var(--sb-border-strong)';

  if (data.state === 'path') {
    bg = '#059669';
    fg = '#ffffff';
    border = '2px solid #10b981';
  } else if (data.state === 'visited') {
    bg = '#2563eb';
    fg = '#ffffff';
    border = '2px solid #60a5fa';
  } else if (data.state === 'frontier') {
    bg = '#d97706';
    fg = '#ffffff';
    border = '2px solid #fbbf24';
  }

  if (data.isStart && data.state !== 'path') {
    border = '2.5px solid #10b981';
    if (data.state === 'idle') fg = 'var(--sb-ink)';
  } else if (data.isEnd && data.state !== 'path') {
    border = '2.5px solid #ef4444';
    if (data.state === 'idle') fg = 'var(--sb-ink)';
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
        boxShadow: 'var(--sb-node-shadow)',
        fontFamily: 'var(--font-mono)',
        fontSize: data.isStart || data.isEnd ? '10.5px' : '11px',
        fontWeight: 600,
        transition: 'background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease',
      }}
    >
      <Handle id="top" type="target" position={Position.Top} style={hiddenHandleStyle} />
      <Handle id="left" type="target" position={Position.Left} style={hiddenHandleStyle} />
      <span>{data.label}</span>
      <Handle id="right" type="source" position={Position.Right} style={hiddenHandleStyle} />
      <Handle id="bottom" type="source" position={Position.Bottom} style={hiddenHandleStyle} />
    </div>
  );
};

const nodeTypes = {
  gridCell: GridCellNode,
};

function buildBfsSimulation() {
  const start = 'n-0-0';
  const goal = `n-${GRID_SIZE - 1}-${GRID_SIZE - 1}`;
  const neighbors = (id) => {
    const [, rStr, cStr] = id.split('-');
    const r = Number(rStr);
    const c = Number(cStr);
    const out = [];
    if (c + 1 < GRID_SIZE) out.push(`n-${r}-${c + 1}`);
    if (r + 1 < GRID_SIZE) out.push(`n-${r + 1}-${c}`);
    if (c - 1 >= 0) out.push(`n-${r}-${c - 1}`);
    if (r - 1 >= 0) out.push(`n-${r - 1}-${c}`);
    return out;
  };

  const queue = [start];
  const seen = new Set([start]);
  const parent = new Map();
  const visitedOrder = [];
  const steps = [];

  while (queue.length > 0) {
    const cur = queue.shift();
    visitedOrder.push(cur);

    if (cur === goal) {
      const shortestPath = [];
      let p = goal;
      while (p) {
        shortestPath.unshift(p);
        p = parent.get(p);
      }
      steps.push({
        current: cur,
        visited: [...visitedOrder],
        queue: [],
        path: shortestPath,
        log: `Reached target (${GRID_SIZE - 1},${GRID_SIZE - 1})! Reconstructed shortest unweighted path (${shortestPath.length - 1} hops).`,
      });
      break;
    }

    for (const nxt of neighbors(cur)) {
      if (!seen.has(nxt)) {
        seen.add(nxt);
        parent.set(nxt, cur);
        queue.push(nxt);
      }
    }

    const coords = cur.replace('n-', '').replace('-', ',');
    steps.push({
      current: cur,
      visited: [...visitedOrder],
      queue: [...queue],
      path: [],
      log: `Dequeued cell (${coords}). Frontier queue depth: ${queue.length} nodes.`,
    });
  }

  return steps;
}

const bfsSteps = buildBfsSimulation();

export default function PathfindingLab() {
  const baseNodes = useMemo(() => {
    const list = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const isStart = r === 0 && c === 0;
        const isEnd = r === GRID_SIZE - 1 && c === GRID_SIZE - 1;
        list.push({
          id: `n-${r}-${c}`,
          type: 'gridCell',
          position: { x: c * NODE_SPACING + 60, y: r * NODE_SPACING + 60 },
          data: {
            label: isStart ? 'Start' : isEnd ? 'End' : `${r},${c}`,
            isStart,
            isEnd,
            state: 'idle',
          },
        });
      }
    }
    return list;
  }, []);

  const baseEdges = useMemo(() => {
    const list = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (c < GRID_SIZE - 1) {
          list.push({
            id: `e-${r}-${c}-r`,
            source: `n-${r}-${c}`,
            sourceHandle: 'right',
            target: `n-${r}-${c + 1}`,
            targetHandle: 'left',
          });
        }
        if (r < GRID_SIZE - 1) {
          list.push({
            id: `e-${r}-${c}-b`,
            source: `n-${r}-${c}`,
            sourceHandle: 'bottom',
            target: `n-${r + 1}-${c}`,
            targetHandle: 'top',
          });
        }
      }
    }
    return list;
  }, []);

  const { currentStep, stepData, isPlaying, setIsPlaying, nextStep, prevStep, reset } =
    useSimulationSteps(bfsSteps, 320);

  const safeStep = stepData || bfsSteps[0];
  const [logs, setLogs] = useState([]);
  const lastLoggedStepRef = useRef(-1);

  useEffect(() => {
    if (!safeStep?.log || lastLoggedStepRef.current === currentStep) return;
    lastLoggedStepRef.current = currentStep;
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs((prev) =>
      [
        {
          id: `step-${currentStep}-${Date.now()}`,
          text: safeStep.log,
          type: safeStep.path.length > 0 ? 'success' : 'system',
          timestamp,
        },
        ...prev,
      ].slice(0, 35)
    );
  }, [currentStep, safeStep]);

  const pathPairSet = useMemo(() => {
    const set = new Set();
    for (let i = 0; i < safeStep.path.length - 1; i++) {
      const a = safeStep.path[i];
      const b = safeStep.path[i + 1];
      set.add(`${a}->${b}`);
      set.add(`${b}->${a}`);
    }
    return set;
  }, [safeStep.path]);

  const nodes = baseNodes.map((node) => {
    let state = 'idle';
    if (safeStep.path.includes(node.id)) state = 'path';
    else if (safeStep.visited.includes(node.id)) state = 'visited';
    else if (safeStep.queue.includes(node.id)) state = 'frontier';

    return {
      ...node,
      data: { ...node.data, state },
    };
  });

  const edges = baseEdges.map((edge) => {
    const onShortestPath = pathPairSet.has(`${edge.source}->${edge.target}`);
    return {
      ...edge,
      animated: onShortestPath,
      style: {
        stroke: onShortestPath ? '#10b981' : 'var(--sb-edge-idle)',
        strokeWidth: onShortestPath ? 2.75 : 1.5,
      },
    };
  });

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      {/* 1. Interactive Graph Canvas */}
      <div className="relative order-2 md:order-1 h-[42vh] shrink-0 md:flex-1 md:h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.18 }}
          className="sb-canvas"
          nodesDraggable={false}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* 2. Educational Info & Control Panel */}
      <div className="w-full md:w-[430px] lg:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h1 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Compass className="text-[var(--sb-accent-ink)]" size={22} />
          <span>Breadth-First Search (BFS)</span>
        </h1>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          ALGORITHM: UNWEIGHTED SHORTEST PATH
        </p>

        <p className="text-xs text-[var(--sb-ink-secondary)] mb-5 leading-relaxed">
          <strong>Breadth-First Search</strong> explores a graph layer by layer using a{' '}
          <code>FIFO</code> frontier queue. Because every edge has equal weight, the first time BFS
          reaches the destination node is mathematically guaranteed to be a{' '}
          <strong>shortest path</strong> in <code>O(V + E)</code> time.
        </p>

        {/* Run controls sit right under the intro so they are on screen without scrolling, phones included */}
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
              lastLoggedStepRef.current = -1;
              reset();
              setLogs([]);
            }}
            title="Reset BFS"
            aria-label="Reset"
            className="sb-btn-secondary px-3 py-2.5 rounded-lg text-xs flex items-center justify-center cursor-pointer"
          >
            <RotateCcw size={14} />
          </button>
        </div>

        {/* Legend & Live Step Metrics */}
        <div className="bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] rounded-lg p-3.5 mb-5 font-mono text-[11px] space-y-3">
          <div className="text-[var(--sb-ink-muted)] font-semibold text-[10px] uppercase tracking-wider border-b border-[var(--sb-border)] pb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <BarChart3 size={13} className="text-[var(--sb-accent-ink)]" />
              <span>Traversal Telemetry</span>
            </span>
            <span>
              Step {currentStep + 1} / {bfsSteps.length}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-[var(--sb-surface)] border border-[var(--sb-border)] rounded p-2">
              <div className="text-[9.5px] text-[var(--sb-ink-muted)]">VISITED</div>
              <div className="text-sm font-semibold text-blue-500 mt-0.5">
                {safeStep.visited.length}
              </div>
            </div>
            <div className="bg-[var(--sb-surface)] border border-[var(--sb-border)] rounded p-2">
              <div className="text-[9.5px] text-[var(--sb-ink-muted)]">FRONTIER</div>
              <div className="text-sm font-semibold text-amber-500 mt-0.5">
                {safeStep.queue.length}
              </div>
            </div>
            <div className="bg-[var(--sb-surface)] border border-[var(--sb-border)] rounded p-2">
              <div className="text-[9.5px] text-[var(--sb-ink-muted)]">PATH HOPS</div>
              <div className="text-sm font-semibold text-emerald-500 mt-0.5">
                {safeStep.path.length > 0 ? safeStep.path.length - 1 : '-'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-[10.5px] text-[var(--sb-ink-secondary)]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
              <span>In Queue (Frontier)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
              <span>Visited</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
              <span>Shortest Path</span>
            </span>
          </div>
        </div>

        <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-40" />
      </div>
    </div>
  );
}
