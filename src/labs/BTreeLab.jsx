import React, { useState, useEffect } from 'react';
import ReactFlow, { Background, Controls, Handle, Position } from 'reactflow';
import 'reactflow/dist/style.css';
import { useSimulationSteps } from '../hooks/useSimulationSteps';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Search,
  Database,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  BarChart3,
  Compass,
  Layers,
} from 'lucide-react';

// Define the static tree positions
const initialNodes = [
  // Root
  { id: 'root', position: { x: 380, y: 30 } },
  // Level 1 Nodes
  { id: 'l1-1', position: { x: 190, y: 130 } },
  { id: 'l1-2', position: { x: 570, y: 130 } },
  // Level 2 Nodes (Leafs)
  { id: 'l2-1', position: { x: 40, y: 230 } },
  { id: 'l2-2', position: { x: 170, y: 230 } },
  { id: 'l2-3', position: { x: 300, y: 230 } },
  { id: 'l2-4', position: { x: 460, y: 230 } },
  { id: 'l2-5', position: { x: 590, y: 230 } },
  { id: 'l2-6', position: { x: 720, y: 230 } },
];

const baseEdges = [
  // Vertical branch connections (Parent to Children)
  { id: 'e-root-l11', source: 'root', target: 'l1-1' },
  { id: 'e-root-l12', source: 'root', target: 'l1-2' },

  { id: 'e-l11-l21', source: 'l1-1', target: 'l2-1' },
  { id: 'e-l11-l22', source: 'l1-1', target: 'l2-2' },
  { id: 'e-l11-l23', source: 'l1-1', target: 'l2-3' },

  { id: 'e-l12-l24', source: 'l1-2', target: 'l2-4' },
  { id: 'e-l12-l25', source: 'l1-2', target: 'l2-5' },
  { id: 'e-l12-l26', source: 'l1-2', target: 'l2-6' },

  // Leaf sibling chain (B+ Tree horizontal connections)
  { id: 'e-leaf-1-2', source: 'l2-1', target: 'l2-2', isSibling: true },
  { id: 'e-leaf-2-3', source: 'l2-2', target: 'l2-3', isSibling: true },
  { id: 'e-leaf-3-4', source: 'l2-3', target: 'l2-4', isSibling: true },
  { id: 'e-leaf-4-5', source: 'l2-4', target: 'l2-5', isSibling: true },
  { id: 'e-leaf-5-6', source: 'l2-5', target: 'l2-6', isSibling: true },
];

const btreeQueries = {
  POINT_LOOKUP: {
    title: 'SELECT * FROM users WHERE id = 70',
    steps: [
      {
        desc: 'Starting point lookup for ID = 70',
        activeNode: 'root',
        highlightedKeys: [],
        edgeId: null,
        log: 'Dispatched point lookup. Seeking key 70 starting at root node [ 50 ].',
        isSuccess: false,
        metrics: { complexity: 'O(log N)', io: '1 Page', state: 'Root Search' },
      },
      {
        desc: 'Compare 70 with root key 50',
        activeNode: 'root',
        highlightedKeys: [50],
        edgeId: 'e-root-l12',
        log: '70 >= 50. Root points right. Loading internal node page from disk.',
        isSuccess: false,
        metrics: { complexity: 'O(log N)', io: '1 Page', state: 'Descending Right' },
      },
      {
        desc: 'Check Internal Node [ 65 | 80 ]',
        activeNode: 'l1-2',
        highlightedKeys: [],
        edgeId: null,
        log: 'Internal Node [ 65 | 80 ] loaded. Comparing search key 70.',
        isSuccess: false,
        metrics: { complexity: 'O(log N)', io: '2 Pages', state: 'Internal Node Search' },
      },
      {
        desc: 'Traverse to matching leaf partition',
        activeNode: 'l1-2',
        highlightedKeys: [65, 80],
        edgeId: 'e-l12-l25',
        log: 'Since 65 < 70 < 80, we follow the middle child pointer.',
        isSuccess: false,
        metrics: { complexity: 'O(log N)', io: '2 Pages', state: 'Descending Middle' },
      },
      {
        desc: 'Match found in Leaf Node [ 70 | 75 ]',
        activeNode: 'l2-5',
        highlightedKeys: [70],
        edgeId: null,
        log: 'Leaf Node [ 70 | 75 ] loaded. Key 70 found! Returning user row.',
        isSuccess: true,
        metrics: { complexity: 'O(log N)', io: '3 Pages', state: 'SUCCESS' },
      },
    ],
  },
  RANGE_SCAN: {
    title: 'SELECT * FROM users WHERE id >= 30 AND id <= 60',
    steps: [
      {
        desc: 'Starting Range Scan (30 to 60)',
        activeNode: 'root',
        highlightedKeys: [],
        edgeId: null,
        log: 'Dispatched range scan. Finding lower bound key (30) starting at root [ 50 ].',
        isSuccess: false,
        metrics: { complexity: 'O(log N) + Leaf Scan', io: '1 Page', state: 'Root Search' },
      },
      {
        desc: 'Root compare for lower bound 30',
        activeNode: 'root',
        highlightedKeys: [50],
        edgeId: 'e-root-l11',
        log: '30 < 50. Lower bound is in left subtree. Traversing down left pointer.',
        isSuccess: false,
        metrics: { complexity: 'O(log N) + Leaf Scan', io: '1 Page', state: 'Descending Left' },
      },
      {
        desc: 'Check Internal Node [ 20 | 35 ]',
        activeNode: 'l1-1',
        highlightedKeys: [],
        edgeId: null,
        log: 'Internal Node [ 20 | 35 ] loaded. Searching partition containing 30.',
        isSuccess: false,
        metrics: {
          complexity: 'O(log N) + Leaf Scan',
          io: '2 Pages',
          state: 'Internal Node Search',
        },
      },
      {
        desc: 'Traverse to target starting leaf',
        activeNode: 'l1-1',
        highlightedKeys: [20, 35],
        edgeId: 'e-l11-l22',
        log: 'Since 20 < 30 < 35, descending to the middle leaf node.',
        isSuccess: false,
        metrics: { complexity: 'O(log N) + Leaf Scan', io: '2 Pages', state: 'Descending Middle' },
      },
      {
        desc: 'Locate lower bound key 30',
        activeNode: 'l2-2',
        highlightedKeys: [30],
        edgeId: null,
        log: 'Leaf [ 25 | 30 ] loaded. Found lower bound key 30. Adding to results.',
        isSuccess: true,
        metrics: { complexity: 'O(log N) + Leaf Scan', io: '3 Pages', state: 'Scanning Leaf' },
      },
      {
        desc: 'Follow horizontal sibling pointer',
        activeNode: 'l2-2',
        highlightedKeys: [30],
        edgeId: 'e-leaf-2-3',
        log: 'Using B+ Tree sibling chain to scan next leaf page sequentially without re-traversing the root.',
        isSuccess: true,
        metrics: { complexity: 'O(log N) + Leaf Scan', io: '4 Pages', state: 'Sibling Traversal' },
      },
      {
        desc: 'Scan next leaf page [ 40 | 45 ]',
        activeNode: 'l2-3',
        highlightedKeys: [40, 45],
        edgeId: null,
        log: 'Leaf [ 40 | 45 ] contains keys 40 and 45. Both are <= 60. Adding to results.',
        isSuccess: true,
        metrics: { complexity: 'O(log N) + Leaf Scan', io: '4 Pages', state: 'Scanning Leaf' },
      },
      {
        desc: 'Follow horizontal sibling pointer',
        activeNode: 'l2-3',
        highlightedKeys: [40, 45],
        edgeId: 'e-leaf-3-4',
        log: 'Moving to next sibling page in contiguous disk layout.',
        isSuccess: true,
        metrics: { complexity: 'O(log N) + Leaf Scan', io: '5 Pages', state: 'Sibling Traversal' },
      },
      {
        desc: 'Scan next leaf page [ 55 | 60 ]',
        activeNode: 'l2-4',
        highlightedKeys: [55, 60],
        edgeId: null,
        log: 'Leaf [ 55 | 60 ] contains keys 55 and 60. Both are <= 60. Adding to results.',
        isSuccess: true,
        metrics: { complexity: 'O(log N) + Leaf Scan', io: '5 Pages', state: 'Scanning Leaf' },
      },
      {
        desc: 'Follow horizontal sibling pointer',
        activeNode: 'l2-4',
        highlightedKeys: [55, 60],
        edgeId: 'e-leaf-4-5',
        log: 'Moving to next sibling page to check for any remaining matches.',
        isSuccess: true,
        metrics: { complexity: 'O(log N) + Leaf Scan', io: '6 Pages', state: 'Sibling Traversal' },
      },
      {
        desc: 'Scan next leaf page [ 70 | 75 ]',
        activeNode: 'l2-5',
        highlightedKeys: [70],
        edgeId: null,
        log: 'Leaf [ 70 | 75 ] contains key 70. Since 70 > upper bound 60, range scan terminates successfully.',
        isSuccess: true,
        metrics: { complexity: 'O(log N) + Leaf Scan', io: '6 Pages', state: 'SUCCESS' },
      },
    ],
  },
  EMPTY_RESULT: {
    title: 'SELECT * FROM users WHERE id = 42',
    steps: [
      {
        desc: 'Starting point lookup for ID = 42',
        activeNode: 'root',
        highlightedKeys: [],
        edgeId: null,
        log: 'Dispatched point lookup. Comparing search key 42 at root [ 50 ].',
        isSuccess: false,
        metrics: { complexity: 'O(log N)', io: '1 Page', state: 'Root Search' },
      },
      {
        desc: 'Root compare for key 42',
        activeNode: 'root',
        highlightedKeys: [50],
        edgeId: 'e-root-l11',
        log: '42 < 50. Lower bound in left branch. Loading left internal node.',
        isSuccess: false,
        metrics: { complexity: 'O(log N)', io: '1 Page', state: 'Descending Left' },
      },
      {
        desc: 'Check Internal Node [ 20 | 35 ]',
        activeNode: 'l1-1',
        highlightedKeys: [],
        edgeId: null,
        log: 'Internal Node [ 20 | 35 ] loaded. Comparing key 42.',
        isSuccess: false,
        metrics: { complexity: 'O(log N)', io: '2 Pages', state: 'Internal Node Search' },
      },
      {
        desc: 'Traverse to rightmost child partition',
        activeNode: 'l1-1',
        highlightedKeys: [20, 35],
        edgeId: 'e-l11-l23',
        log: 'Since 42 > 35, follow rightmost pointer of internal node.',
        isSuccess: false,
        metrics: { complexity: 'O(log N)', io: '2 Pages', state: 'Descending Right' },
      },
      {
        desc: 'Search leaf page [ 40 | 45 ]',
        activeNode: 'l2-3',
        highlightedKeys: [40, 45],
        edgeId: null,
        log: 'Leaf Node [ 40 | 45 ] loaded. Search range would fall between 40 and 45. Key 42 is absent.',
        isSuccess: false,
        metrics: { complexity: 'O(log N)', io: '3 Pages', state: 'NOT FOUND' },
      },
    ],
  },
};

// Beautiful Custom B-Tree Node Component
const BTreeNode = ({ data }) => {
  const keys = data.keys || [];
  return (
    <div
      style={{
        background: 'var(--sb-node-bg)',
        color: 'var(--sb-ink)',
        border: `1.5px solid ${data.borderColor || 'var(--sb-border-strong)'}`,
        borderRadius: '8px',
        padding: '8px 12px',
        fontSize: '12px',
        fontFamily: 'var(--font-mono)',
        boxShadow: data.boxShadow || 'var(--sb-node-shadow)',
        display: 'flex',
        alignItems: 'center',
        gap: '2px',
        transition: 'all 0.25s ease-in-out',
        transform: data.transform,
        position: 'relative',
      }}
    >
      {!data.isRoot && (
        <Handle
          id="parent-in"
          type="target"
          position={Position.Top}
          style={{ background: '#38bdf8', width: 6, height: 6 }}
        />
      )}
      {data.isLeaf && (
        <Handle
          id="sibling-in"
          type="target"
          position={Position.Left}
          style={{ background: '#8b5cf6', width: 5, height: 5 }}
        />
      )}

      <span className="text-slate-500 font-bold mr-1">[</span>
      {keys.map((key, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 && <span className="text-slate-500 px-1 font-bold">|</span>}
          <span
            className={`px-1.5 py-0.5 rounded font-semibold transition-all duration-300 ${
              data.highlightedKeys && data.highlightedKeys.includes(key)
                ? data.isSuccess
                  ? 'bg-emerald-600 text-white'
                  : 'bg-amber-600 text-white'
                : 'text-[var(--sb-accent-ink)]'
            }`}
          >
            {key}
          </span>
        </React.Fragment>
      ))}
      <span className="text-slate-500 font-bold ml-1">]</span>

      {!data.isLeaf && (
        <Handle
          id="child-out"
          type="source"
          position={Position.Bottom}
          style={{ background: '#38bdf8', width: 6, height: 6 }}
        />
      )}
      {data.isLeaf && (
        <Handle
          id="sibling-out"
          type="source"
          position={Position.Right}
          style={{ background: '#8b5cf6', width: 5, height: 5 }}
        />
      )}
    </div>
  );
};

const nodeTypes = {
  btreeNode: BTreeNode,
};

export default function BTreeLab() {
  const [activeScenario, setActiveScenario] = useState('POINT_LOOKUP');
  const scenarioData = btreeQueries[activeScenario];

  const { currentStep, stepData, isPlaying, setIsPlaying, nextStep, prevStep, reset } =
    useSimulationSteps(scenarioData.steps, 1500);

  const [logs, setLogs] = useState([]);

  // Auto-reset whenever the query/scenario changes
  const handleScenarioChange = (scenarioId) => {
    setActiveScenario(scenarioId);
    reset();
  };

  // Push new event logs whenever step transitions
  useEffect(() => {
    if (stepData) {
      const timestamp = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setLogs((prev) => [
        {
          id: `${currentStep}-${Date.now()}-${Math.random()}`,
          text: stepData.log,
          type: stepData.isSuccess ? 'success' : 'system',
          timestamp,
        },
        ...prev,
      ]);
    }
  }, [currentStep, stepData]);

  // Set an initialization log on scenario swap
  useEffect(() => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs([
      {
        id: 'init',
        text: `B-Tree Lab loaded. Initialized query scenario: ${scenarioData.title}`,
        type: 'write',
        timestamp,
      },
    ]);
  }, [activeScenario, scenarioData.title]);

  // Dynamically map base node positions with active step states
  const nodes = initialNodes.map((node) => {
    const isRoot = node.id === 'root';
    const isLeaf = node.id.startsWith('l2-');

    let keys = [];
    if (node.id === 'root') keys = [50];
    else if (node.id === 'l1-1') keys = [20, 35];
    else if (node.id === 'l1-2') keys = [65, 80];
    else if (node.id === 'l2-1') keys = [10, 15];
    else if (node.id === 'l2-2') keys = [25, 30];
    else if (node.id === 'l2-3') keys = [40, 45];
    else if (node.id === 'l2-4') keys = [55, 60];
    else if (node.id === 'l2-5') keys = [70, 75];
    else if (node.id === 'l2-6') keys = [85, 90];

    const isActive = stepData && stepData.activeNode === node.id;
    const isSuccess = stepData && stepData.isSuccess;
    const highlightedKeys = isActive ? stepData.highlightedKeys || [] : [];

    let borderColor = 'var(--sb-border-strong)';
    let boxShadow = 'var(--sb-node-shadow)';
    let transform = 'scale(1)';

    if (isActive) {
      if (isSuccess) {
        borderColor = '#10b981';
        boxShadow = '0 0 0 2px rgba(16, 185, 129, 0.2), var(--sb-node-shadow)';
        transform = 'scale(1.08)';
      } else {
        borderColor = '#f59e0b';
        boxShadow = '0 0 0 2px rgba(245, 158, 11, 0.2), var(--sb-node-shadow)';
        transform = 'scale(1.08)';
      }
    }

    return {
      id: node.id,
      position: node.position,
      type: 'btreeNode',
      draggable: true,
      data: {
        isRoot,
        isLeaf,
        keys,
        highlightedKeys,
        borderColor,
        boxShadow,
        transform,
        isSuccess,
      },
    };
  });

  // Dynamically map base edges with dynamic highlights & sibling paths
  const edges = baseEdges.map((edge) => {
    const isActive = stepData && stepData.edgeId === edge.id;

    let stroke = edge.isSibling ? '#8b5cf6' : 'var(--sb-edge-idle)';
    let strokeWidth = edge.isSibling ? 1.5 : 2;
    let strokeDasharray = edge.isSibling ? '4,4' : '0';
    let animated = isActive;

    if (isActive) {
      stroke = '#f59e0b';
      strokeWidth = 3;
      animated = true;
    }

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.isSibling ? 'sibling-out' : 'child-out',
      targetHandle: edge.isSibling ? 'sibling-in' : 'parent-in',
      animated,
      style: {
        stroke,
        strokeWidth,
        strokeDasharray,
        transition: 'all 0.3s ease',
      },
      label: edge.isSibling && isActive ? 'scan next leaf' : '',
      labelStyle: { fill: '#f59e0b', fontSize: 9, fontFamily: 'var(--font-mono)', fontWeight: 600 },
    };
  });

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      {/* 1. Interactive Simulation Canvas */}
      <div className="relative order-2 md:order-1 h-[40vh] shrink-0 md:flex-1 md:h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          className="sb-canvas"
          nodesDraggable={true}
          zoomOnScroll={true}
          panOnDrag={true}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* 2. Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-[var(--sb-accent-ink)]" size={24} /> B-Tree Indexing
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          STRUCTURE: BALANCED MULTI-WAY SEARCH TREES
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Relational databases store records on physical disk blocks. Without an index, finding a
          row forces a full table scan (<code className="text-[var(--sb-accent-ink)]">O(N)</code>{' '}
          pages loaded).
          <strong> B-Trees and B+ Trees</strong> construct a balanced search tree of contiguous
          blocks (pages). Traversal starts at the root, compares keys, and jumps down child pointers
          to retrieve targets in logarithmic (
          <code className="text-[var(--sb-accent-ink)]">O(log N)</code>) search time. In a B+ Tree,
          leaf nodes also link horizontally as a sibling chain, allowing contiguous range queries to
          scan pages sequentially without backtracking!
        </p>

        {/* Live Benchmarks Dashboard */}
        <div className="bg-[var(--sb-surface-subtle)] border border-slate-800 rounded-lg p-4 mb-6 font-mono text-[10px] space-y-3 select-none">
          <div className="text-slate-500 font-bold uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
            <BarChart3 size={14} className="text-[var(--sb-accent-ink)]" /> B-Tree Performance
            Metrics
          </div>

          <div className="space-y-1.5 text-slate-300">
            <div className="flex justify-between">
              <span>Time Complexity:</span>
              <span className="text-blue-400 font-bold">
                {stepData?.metrics?.complexity || 'O(log N)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Disk page access (I/O):</span>
              <span className="text-purple-400 font-bold">{stepData?.metrics?.io || '1 Page'}</span>
            </div>
            <div className="flex justify-between border-b border-slate-900/60 pb-1.5">
              <span>Traversal State:</span>
              <span className="text-[var(--sb-accent-ink)] font-bold">
                {stepData?.metrics?.state || 'Idle'}
              </span>
            </div>
            <div className="flex justify-between pt-1.5 text-[11px]">
              <span className="font-bold text-[var(--sb-ink)] flex items-center gap-1">
                <Compass size={14} className="text-emerald-400" /> Index Speedup:
              </span>
              <span className="text-emerald-400 font-semibold">
                {activeScenario === 'RANGE_SCAN' ? '~ 4x Over Scan' : '~ 12x Over Scan'}
              </span>
            </div>
          </div>
        </div>

        {/* Configuration / Scenarios */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-4">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              1. Select Query Scenario
            </h4>

            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1.5">
                Query Operation
              </label>
              <ClientTabs
                tabs={[
                  { id: 'POINT_LOOKUP', label: 'Point Lookup (ID = 70)' },
                  { id: 'RANGE_SCAN', label: 'Range Scan (30 to 60)' },
                  { id: 'EMPTY_RESULT', label: 'Empty (ID = 42)' },
                ]}
                activeTab={activeScenario}
                onTabChange={handleScenarioChange}
              />
            </div>
          </div>

          {/* Simulation Controls */}
          <div className="flex gap-2">
            <button
              onClick={prevStep}
              className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs font-bold transition-all"
            >
              Prev
            </button>
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex-1 font-semibold py-2.5 rounded text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors ${
                isPlaying
                  ? 'bg-rose-500 hover:bg-rose-400 text-white animate-pulse'
                  : 'sb-btn-primary'
              }`}
            >
              {isPlaying ? (
                <Pause size={14} fill="currentColor" />
              ) : (
                <Play size={14} fill="currentColor" />
              )}
              <span>{isPlaying ? 'Pause' : 'Auto Play'}</span>
            </button>
            <button
              onClick={nextStep}
              className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs font-bold transition-all"
            >
              Next
            </button>
            <button
              onClick={reset}
              title="Reset Simulation"
              className="px-3 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-all"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>

        {/* Event Logger Terminal */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-44" />
        </div>
      </div>
    </div>
  );
}
