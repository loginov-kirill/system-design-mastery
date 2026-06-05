import React from 'react';
import ReactFlow, { Background, Controls, Panel } from 'reactflow';
import 'reactflow/dist/style.css';
import { useSimulationSteps } from '../hooks/useSimulationSteps';
import { SharedNodeTypes } from '../components/flow/SharedNodes';
import { SharedEdgeTypes } from '../components/flow/SharedEdges';
import { Lock, Unlock, Key, FileCheck2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const initialNodes = [
  { id: 'client', type: 'client', position: { x: 100, y: 200 }, data: { label: 'Browser Client', color: '#0ea5e9' } },
  { id: 'server', type: 'server', position: { x: 600, y: 200 }, data: { label: 'Web Server', size: 'large', color: '#8b5cf6' } },
];

const initialEdges = [
  { id: 'e-tls', source: 'client', target: 'server', type: 'animated', style: { stroke: '#475569', strokeWidth: 3 } },
];

const tlsSteps = [
    { desc: "1. TCP Handshake", log: "SYN -> SYN-ACK -> ACK (Connection Established)", packetColor: '#64748b', clientIcon: null, serverIcon: null },
    { desc: "2. Client Hello", log: "Client sends supported cipher suites and random string", packetColor: '#0ea5e9', clientIcon: null, serverIcon: null },
    { desc: "3. Server Hello & Certificate", log: "Server chooses cipher, sends its SSL Certificate and public key", packetColor: '#8b5cf6', clientIcon: null, serverIcon: <FileCheck2 size={24} className="text-yellow-400"/> },
    { desc: "4. Client Verifies Certificate", log: "Browser checks CA signature. Valid!", packetColor: '#10b981', clientIcon: <FileCheck2 size={24} className="text-emerald-400"/>, serverIcon: null },
    { desc: "5. Key Exchange (Premaster Secret)", log: "Client encrypts a premaster secret with server's public key", packetColor: '#f59e0b', clientIcon: <Key size={24} className="text-amber-400"/>, serverIcon: null },
    { desc: "6. Generate Session Keys", log: "Both independently compute the symmetric session key", packetColor: '#f43f5e', clientIcon: <Key size={24} className="text-rose-400"/>, serverIcon: <Key size={24} className="text-rose-400"/> },
    { desc: "7. Secure Connection Established", log: "Client & Server exchange 'Finished' messages using session key", packetColor: '#10b981', clientIcon: <Lock size={24} className="text-emerald-500"/>, serverIcon: <Lock size={24} className="text-emerald-500"/> },
    { desc: "8. Encrypted Data Transfer", log: "Application data (HTTP) is now symmetrically encrypted", packetColor: '#10b981', isSecure: true, clientIcon: <Lock size={24} className="text-emerald-500"/>, serverIcon: <Lock size={24} className="text-emerald-500"/> },
];

export default function TlsLab() {
  const { currentStep, stepData, isPlaying, setIsPlaying, nextStep, prevStep, reset } = useSimulationSteps(tlsSteps, 3000);

  const edges = initialEdges.map(edge => ({
      ...edge,
      style: { ...edge.style, stroke: stepData.isSecure ? '#10b981' : '#475569' },
      data: { isAnimated: isPlaying, packetColor: stepData.packetColor }
  }));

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
        
        {/* Floating Icons for Client */}
        <div className="absolute left-[120px] top-[140px] z-10 pointer-events-none">
            <AnimatePresence mode="wait">
                {stepData.clientIcon && (
                    <motion.div key={currentStep} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                        {stepData.clientIcon}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>

        {/* Floating Icons for Server */}
        <div className="absolute left-[660px] top-[140px] z-10 pointer-events-none">
            <AnimatePresence mode="wait">
                {stepData.serverIcon && (
                    <motion.div key={currentStep} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                        {stepData.serverIcon}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>

        <Panel position="top-center" className="bg-slate-900/90 p-4 border border-slate-700 rounded-lg shadow-xl w-[600px] text-center backdrop-blur">
          <h3 className="font-bold text-lg mb-1 text-teal-400">TLS 1.2 Handshake Simulation</h3>
          
          <div className="bg-slate-950 border border-slate-800 rounded p-3 mb-4 min-h-[60px] flex items-center justify-center">
              <p className="text-sm font-mono text-white font-bold">{stepData.desc}</p>
          </div>

          <div className="text-[11px] font-mono text-cyan-300 mb-4 bg-black p-2 rounded text-left border border-slate-800 h-10 truncate flex items-center">
             <span className="text-slate-500 mr-2">&gt;_</span> {stepData.log}
          </div>

          <div className="flex gap-2 justify-center">
            <button onClick={prevStep} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded text-sm text-white font-bold transition-colors">Prev Step</button>
            <button 
              onClick={() => setIsPlaying(!isPlaying)} 
              className={`px-8 py-2 rounded text-sm font-bold transition-colors ${isPlaying ? 'bg-rose-600 hover:bg-rose-500' : 'bg-teal-600 hover:bg-teal-500'} text-white`}
            >
              {isPlaying ? 'Pause Handshake' : 'Start Handshake'}
            </button>
            <button onClick={nextStep} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded text-sm text-white font-bold transition-colors">Next Step</button>
          </div>
          
          {stepData.isSecure && (
              <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="mt-4 text-emerald-400 text-xs font-bold flex items-center justify-center gap-2">
                  <Lock size={14}/> CONNECTION SECURE
              </motion.div>
          )}
        </Panel>
      </ReactFlow>
    </div>
  );
}