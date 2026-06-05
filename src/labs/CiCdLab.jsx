import React from 'react';
import ReactFlow, { Background, Controls, Panel } from 'reactflow';
import 'reactflow/dist/style.css';
import { useSimulationSteps } from '../hooks/useSimulationSteps';
import { SharedNodeTypes } from '../components/flow/SharedNodes';
import { SharedEdgeTypes } from '../components/flow/SharedEdges';
import { GitCommit, Wrench, TestTube2, Rocket } from 'lucide-react';

const initialNodes = [
  { id: 'git', type: 'client', position: { x: 50, y: 150 }, data: { label: 'GitHub (Push)', icon: <GitCommit size={20} /> } },
  { id: 'build', type: 'service', position: { x: 250, y: 150 }, data: { label: 'Build Phase', icon: <Wrench size={20}/>, color: '#f59e0b' } },
  { id: 'test', type: 'service', position: { x: 450, y: 150 }, data: { label: 'Test Phase', icon: <TestTube2 size={20}/>, color: '#8b5cf6' } },
  { id: 'deploy', type: 'server', position: { x: 650, y: 150 }, data: { label: 'Prod Server', icon: <Rocket size={20}/>, color: '#10b981' } },
];

const initialEdges = [
  { id: 'e1', source: 'git', target: 'build', type: 'animated', style: { stroke: '#475569' } },
  { id: 'e2', source: 'build', target: 'test', type: 'animated', style: { stroke: '#475569' } },
  { id: 'e3', source: 'test', target: 'deploy', type: 'animated', style: { stroke: '#475569' } },
];

const cicdSteps = [
    { activeNode: 'git', activeEdge: null, desc: "Developer pushes code to main branch.", log: "git push origin main", status: 'running' },
    { activeNode: null, activeEdge: 'e1', desc: "Webhook triggers CI/CD pipeline.", log: "Triggering pipeline #402", packetColor: '#0ea5e9' },
    { activeNode: 'build', activeEdge: null, desc: "Building application...", log: "npm ci && npm run build", status: 'running' },
    { activeNode: 'build', activeEdge: null, desc: "Build successful.", log: "Build artifact generated.", status: 'success' },
    { activeNode: null, activeEdge: 'e2', desc: "Moving to test phase...", log: "Passing artifact to test runner", packetColor: '#f59e0b' },
    { activeNode: 'test', activeEdge: null, desc: "Running Unit & Integration Tests...", log: "jest --coverage", status: 'running' },
    { activeNode: 'test', activeEdge: null, desc: "All tests passed!", log: "Coverage: 92%. OK.", status: 'success' },
    { activeNode: null, activeEdge: 'e3', desc: "Deploying to Production...", log: "Copying artifact to server", packetColor: '#8b5cf6' },
    { activeNode: 'deploy', activeEdge: null, desc: "Deployment successful.", log: "App restarted. Serving traffic.", status: 'success' },
];

export default function CiCdLab() {
  const { currentStep, stepData, isPlaying, setIsPlaying, nextStep, prevStep, reset } = useSimulationSteps(cicdSteps, 1500);

  const edges = initialEdges.map(edge => ({
      ...edge,
      style: { ...edge.style, opacity: edge.id === stepData.activeEdge ? 1 : 0.3 },
      data: { isAnimated: edge.id === stepData.activeEdge, packetColor: stepData.packetColor }
  }));

  const nodes = initialNodes.map(node => {
      let borderColor = node.data.color || '#3b82f6';
      let isPulsing = false;

      if (node.id === stepData.activeNode) {
          if (stepData.status === 'running') {
              borderColor = '#eab308'; // yellow
              isPulsing = true;
          } else if (stepData.status === 'success') {
              borderColor = '#10b981'; // green
          }
      }

      return {
          ...node,
          style: {
              ...node.style,
              boxShadow: isPulsing ? `0 0 20px ${borderColor}` : 'none',
              transition: 'all 0.3s'
          },
          data: { ...node.data, color: borderColor }
      }
  });

  return (
    <div className="h-full w-full bg-[#050510]">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={SharedNodeTypes}
        edgeTypes={SharedEdgeTypes}
        fitView
        className="bg-[#050510]"
      >
        <Background color="#1e293b" gap={16} />
        <Controls className="bg-slate-800 border-slate-700 fill-white" />
        
        <Panel position="top-center" className="bg-slate-900/90 p-4 border border-slate-700 rounded-lg shadow-xl w-[500px] text-center backdrop-blur">
          <h3 className="font-bold text-lg mb-1 text-fuchsia-400">CI/CD Pipeline Simulation</h3>
          
          <div className="bg-slate-950 border border-slate-800 rounded p-3 mb-4 min-h-[50px] flex items-center justify-center">
              <p className="text-sm font-bold text-white">{stepData.desc}</p>
          </div>

          <div className="text-xs font-mono text-cyan-300 mb-4 bg-black p-2 rounded text-left border border-slate-800 h-10 truncate flex items-center">
             <span className="text-slate-500 mr-2">&gt;_</span> {stepData.log}
          </div>

          <div className="flex gap-2 justify-center">
            <button onClick={prevStep} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded text-sm text-white font-bold transition-colors">Prev</button>
            <button 
              onClick={() => setIsPlaying(!isPlaying)} 
              className={`px-8 py-2 rounded text-sm font-bold transition-colors ${isPlaying ? 'bg-rose-600 hover:bg-rose-500' : 'bg-cyan-600 hover:bg-cyan-500'} text-white`}
            >
              {isPlaying ? 'Pause Pipeline' : 'Run Pipeline'}
            </button>
            <button onClick={nextStep} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded text-sm text-white font-bold transition-colors">Next</button>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}