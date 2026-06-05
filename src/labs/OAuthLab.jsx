import React from 'react';
import ReactFlow, { Background, Controls, Panel } from 'reactflow';
import 'reactflow/dist/style.css';
import { useSimulationSteps } from '../hooks/useSimulationSteps';
import { SharedNodeTypes } from '../components/flow/SharedNodes';
import { SharedEdgeTypes } from '../components/flow/SharedEdges';
import { Shield, Key, User } from 'lucide-react';

const initialNodes = [
  { id: 'user', type: 'client', position: { x: 50, y: 150 }, data: { label: 'Resource Owner', icon: <User size={20} /> } },
  { id: 'client', type: 'service', position: { x: 300, y: 150 }, data: { label: 'Frontend Client (App)', color: '#a855f7' } },
  { id: 'auth', type: 'server', position: { x: 600, y: 50 }, data: { label: 'Auth Server', icon: <Shield size={20}/>, color: '#f59e0b' } },
  { id: 'api', type: 'server', position: { x: 600, y: 250 }, data: { label: 'Resource Server (API)', color: '#3b82f6' } },
];

const initialEdges = [
  { id: 'e-user-client', source: 'user', target: 'client', type: 'animated', style: { stroke: '#475569' } },
  { id: 'e-client-auth', source: 'client', target: 'auth', type: 'animated', style: { stroke: '#475569' } },
  { id: 'e-client-api', source: 'client', target: 'api', type: 'animated', style: { stroke: '#475569' } },
];

const oauthSteps = [
    { desc: "1. User clicks 'Login with Google/Auth0'", activeEdge: 'e-user-client', packetColor: '#fff', log: "Initiate Login" },
    { desc: "2. Client redirects to Auth Server", activeEdge: 'e-client-auth', packetColor: '#f59e0b', log: "Redirecting to /authorize?client_id=123..." },
    { desc: "3. User authenticates & grants permission", activeEdge: 'e-client-auth', packetColor: '#fff', log: "User enters credentials" },
    { desc: "4. Auth Server returns Authorization Code", activeEdge: 'e-client-auth', packetColor: '#10b981', log: "Redirect back with ?code=xyz789" },
    { desc: "5. Client exchanges Code for Access Token", activeEdge: 'e-client-auth', packetColor: '#f59e0b', log: "POST /token {code: xyz789, client_secret: ...}" },
    { desc: "6. Auth Server issues Access Token", activeEdge: 'e-client-auth', packetColor: '#a855f7', log: "Returns {access_token: 'ey...', expires_in: 3600}" },
    { desc: "7. Client requests data with Access Token", activeEdge: 'e-client-api', packetColor: '#a855f7', log: "GET /api/profile Header: Authorization: Bearer ey..." },
    { desc: "8. API returns protected data", activeEdge: 'e-client-api', packetColor: '#3b82f6', log: "200 OK {name: 'Alice', email: '...'} " },
];

export default function OAuthLab() {
  const { currentStep, stepData, isPlaying, setIsPlaying, nextStep, prevStep, reset } = useSimulationSteps(oauthSteps, 2500);

  const edges = initialEdges.map(edge => {
      const isActive = edge.id === stepData.activeEdge;
      return {
          ...edge,
          style: { ...edge.style, stroke: isActive ? stepData.packetColor : '#334155', opacity: isActive ? 1 : 0.3 },
          data: { ...edge.data, isAnimated: isPlaying && isActive, packetColor: stepData.packetColor }
      };
  });

  return (
    <div className="h-full w-full bg-[#050510]">
      <ReactFlow
        nodes={initialNodes}
        edges={edges}
        nodeTypes={SharedNodeTypes}
        edgeTypes={SharedEdgeTypes}
        fitView
        className="bg-[#050510]"
      >
        <Background color="#1e293b" gap={16} />
        <Controls className="bg-slate-800 border-slate-700 fill-white" />
        
        <Panel position="top-center" className="bg-slate-900/90 p-4 border border-slate-700 rounded-lg shadow-xl w-[500px] text-center backdrop-blur">
          <h3 className="font-bold text-lg mb-1 text-teal-400">OAuth 2.0 Authorization Code Flow</h3>
          
          <div className="bg-slate-950 border border-slate-800 rounded p-3 mb-4 min-h-[60px] flex items-center justify-center">
              <p className="text-sm font-mono text-cyan-300">{stepData.desc}</p>
          </div>

          <div className="text-xs font-mono text-slate-500 mb-4 bg-black p-2 rounded text-left border border-slate-800 h-10 truncate">
             &gt; {stepData.log}
          </div>

          <div className="flex gap-2 justify-center">
            <button onClick={prevStep} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded text-sm text-white font-bold transition-colors">Previous</button>
            <button 
              onClick={() => setIsPlaying(!isPlaying)} 
              className={`px-8 py-2 rounded text-sm font-bold transition-colors ${isPlaying ? 'bg-rose-600 hover:bg-rose-500' : 'bg-teal-600 hover:bg-teal-500'} text-white`}
            >
              {isPlaying ? 'Pause Flow' : 'Auto Play'}
            </button>
            <button onClick={nextStep} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded text-sm text-white font-bold transition-colors">Next</button>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}