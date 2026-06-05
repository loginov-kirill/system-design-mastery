import React from 'react';
import ReactFlow, { Background, Controls, Panel } from 'reactflow';
import 'reactflow/dist/style.css';
import { useSimulationSteps } from '../hooks/useSimulationSteps';
import { Search } from 'lucide-react';

const initialNodes = [
  // Root
  { id: 'root', position: { x: 400, y: 50 }, data: { label: '[ 50 ]' } },
  // L1
  { id: 'l1-1', position: { x: 200, y: 150 }, data: { label: '[ 20, 35 ]' } },
  { id: 'l1-2', position: { x: 600, y: 150 }, data: { label: '[ 65, 80 ]' } },
  // L2 (Leafs)
  { id: 'l2-1', position: { x: 50, y: 250 }, data: { label: '[ 10, 15 ]' } },
  { id: 'l2-2', position: { x: 200, y: 250 }, data: { label: '[ 25, 30 ]' } },
  { id: 'l2-3', position: { x: 350, y: 250 }, data: { label: '[ 40, 45 ]' } },
  
  { id: 'l2-4', position: { x: 450, y: 250 }, data: { label: '[ 55, 60 ]' } },
  { id: 'l2-5', position: { x: 600, y: 250 }, data: { label: '[ 70, 75 ]' } },
  { id: 'l2-6', position: { x: 750, y: 250 }, data: { label: '[ 85, 90 ]' } },
].map(n => ({
    ...n,
    type: 'default',
    style: {
        width: 100, height: 40, borderRadius: '4px',
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        background: '#1e293b', color: '#94a3b8', border: '2px solid #334155',
        transition: 'all 0.3s ease', fontFamily: 'monospace'
    }
}));

const initialEdges = [
  { id: 'e-root-l11', source: 'root', target: 'l1-1', style: { stroke: '#334155' } },
  { id: 'e-root-l12', source: 'root', target: 'l1-2', style: { stroke: '#334155' } },
  
  { id: 'e-l11-l21', source: 'l1-1', target: 'l2-1', style: { stroke: '#334155' } },
  { id: 'e-l11-l22', source: 'l1-1', target: 'l2-2', style: { stroke: '#334155' } },
  { id: 'e-l11-l23', source: 'l1-1', target: 'l2-3', style: { stroke: '#334155' } },
  
  { id: 'e-l12-l24', source: 'l1-2', target: 'l2-4', style: { stroke: '#334155' } },
  { id: 'e-l12-l25', source: 'l1-2', target: 'l2-5', style: { stroke: '#334155' } },
  { id: 'e-l12-l26', source: 'l1-2', target: 'l2-6', style: { stroke: '#334155' } },
];

const searchSteps = [
    { desc: "Query: SELECT * FROM users WHERE id = 70;", activeNode: null, log: "Starting B-Tree search for 70" },
    { desc: "Root Node: [ 50 ]", activeNode: 'root', log: "70 > 50. Follow right pointer." },
    { desc: "Internal Node: [ 65, 80 ]", activeNode: 'l1-2', log: "65 < 70 < 80. Follow middle pointer." },
    { desc: "Leaf Node: [ 70, 75 ]", activeNode: 'l2-5', log: "Found 70! O(log N) complexity.", isSuccess: true },
];

export default function BTreeLab() {
  const { currentStep, stepData, isPlaying, setIsPlaying, nextStep, prevStep, reset } = useSimulationSteps(searchSteps, 2000);

  const nodes = initialNodes.map(node => {
      let bg = '#1e293b';
      let border = '2px solid #334155';
      let color = '#94a3b8';
      let transform = 'scale(1)';

      if (stepData.activeNode === node.id) {
          if (stepData.isSuccess) {
              bg = '#065f46'; border = '2px solid #10b981'; color = '#fff'; transform = 'scale(1.1)';
          } else {
              bg = '#b45309'; border = '2px solid #f59e0b'; color = '#fff'; transform = 'scale(1.1)';
          }
      }

      return { ...node, style: { ...node.style, background: bg, border, color, transform } };
  });

  return (
    <div className="h-full w-full bg-[#050510]">
      <ReactFlow
        nodes={nodes}
        edges={initialEdges}
        fitView
        className="bg-[#050510]"
      >
        <Background color="#1e293b" gap={16} />
        <Controls className="bg-slate-800 border-slate-700 fill-white" />
        
        <Panel position="top-right" className="bg-slate-900 p-4 border border-slate-700 rounded-lg shadow-xl w-80">
          <div className="flex items-center gap-2 mb-2">
            <Search className="text-cyan-400" size={20}/>
            <h3 className="font-bold text-lg text-cyan-400">B-Tree Index Search</h3>
          </div>
          <p className="text-xs text-slate-400 mb-4">Visualizing how databases find records without scanning the whole table.</p>

          <div className="bg-slate-950 border border-slate-800 rounded p-3 mb-2 min-h-[50px] flex items-center">
              <p className="text-sm font-mono text-purple-400">{stepData.desc}</p>
          </div>
          
          <div className="bg-black border border-slate-800 rounded p-2 mb-4 text-xs font-mono text-slate-400 h-10 truncate">
             &gt; {stepData.log}
          </div>

          <div className="flex gap-2">
            <button onClick={prevStep} className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded text-sm text-white">Prev</button>
            <button 
              onClick={() => setIsPlaying(!isPlaying)} 
              className={`flex-1 py-1 rounded text-sm font-bold ${isPlaying ? 'bg-rose-600' : 'bg-cyan-600'} text-white`}
            >
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button onClick={nextStep} className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded text-sm text-white">Next</button>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}