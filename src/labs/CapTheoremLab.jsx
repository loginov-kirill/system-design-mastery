import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ShieldAlert, CheckCircle2, XCircle, Unplug, Zap } from 'lucide-react';
import { ClientTabs } from '../components/SharedUI';

// Bank Account scenario for CAP Theorem
const initialNodes = [
  { id: 'client-a', type: 'client', data: { label: 'Alice (New York)', status: 'Idle', color: '#0ff' }, position: { x: 50, y: 100 } },
  { id: 'client-b', type: 'client', data: { label: 'Bob (London)', status: 'Idle', color: '#a855f7' }, position: { x: 50, y: 350 } },
  { id: 'db-ny', type: 'db', data: { label: 'DB Node (East)', subLabel: 'Balance: $100', color: '#10b981', balance: 100 }, position: { x: 450, y: 100 } },
  { id: 'db-lon', type: 'db', data: { label: 'DB Node (West)', subLabel: 'Balance: $100', color: '#10b981', balance: 100 }, position: { x: 450, y: 350 } },
];

const initialEdges = [
  { id: 'e-a-ny', source: 'client-a', target: 'db-ny', type: 'packetEdge', data: { color: '#0ff', packets: [] } },
  { id: 'e-b-lon', source: 'client-b', target: 'db-lon', type: 'packetEdge', data: { color: '#a855f7', packets: [] } },
  { id: 'e-sync', source: 'db-ny', target: 'db-lon', type: 'packetEdge', data: { color: '#10b981', packets: [] }, style: { strokeWidth: 3, strokeDasharray: '5 5' } },
];

export default function CapTheoremLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  const [isPartitioned, setIsPartitioned] = useState(false);
  const [systemMode, setSystemMode] = useState('AP'); // AP or CP
  const [isRunning, setIsRunning] = useState(false);
  const [explanation, setExplanation] = useState("Welcome to the Bank of CAP. Alice and Bob share an account. Currently, the network is healthy. Try depositing money!");
  
  const packetsRef = useRef([]); 
  const requestRef = useRef();
  const packetIdCounter = useRef(0);

  // Animation Loop
  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
        const p = packetsRef.current[i];
        p.progress += p.speed || 0.015;
        
        if (p.progress >= 1) {
            stateChanged = true;
            if (p.onComplete) p.onComplete();
        } else {
            activePackets.push(p);
        }
    }

    packetsRef.current = activePackets;

    if (activePackets.length > 0 || stateChanged) {
        setEdges(eds => 
            eds.map(edge => {
                const edgePackets = activePackets.filter(p => p.edgeId === edge.id);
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

  const updateNodeData = (nodeId, newData) => {
      setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, ...newData } } : n));
  };

  const getBalance = (nodeId) => {
      const node = nodes.find(n => n.id === nodeId);
      return node ? node.data.balance : 100;
  };

  const togglePartition = () => {
      const newPartitionState = !isPartitioned;
      setIsPartitioned(newPartitionState);
      
      if (newPartitionState) {
          setExplanation("Oh no! The submarine cable between East and West broke (Partition). The databases can no longer talk to each other. Now you must choose: AP or CP?");
      } else {
          setExplanation("The network link is restored. The databases can sync again. This is a normal, healthy state (where both Consistency and Availability are possible).");
          // Auto-heal balances on network restore
          const maxBalance = Math.max(getBalance('db-ny'), getBalance('db-lon'));
          updateNodeData('db-ny', { subLabel: `Balance: $${maxBalance}`, balance: maxBalance, color: '#10b981' });
          updateNodeData('db-lon', { subLabel: `Balance: $${maxBalance}`, balance: maxBalance, color: '#10b981' });
      }
      
      setEdges(eds => eds.map(e => {
          if (e.id === 'e-sync') {
              return {
                  ...e,
                  style: newPartitionState ? { stroke: '#ff0055', strokeWidth: 1, opacity: 0.2 } : { stroke: '#10b981', strokeDasharray: '5 5', strokeWidth: 3, opacity: 1 },
                  data: { ...e.data, color: newPartitionState ? '#ff0055' : '#10b981' }
              };
          }
          return e;
      }));

      setNodes(nds => nds.map(n => {
          if (n.id === 'db-ny' || n.id === 'db-lon') {
              return { ...n, data: { ...n.data, color: newPartitionState ? '#f59e0b' : '#10b981' } };
          }
          return n;
      }));
  };

  const simulateDeposit = () => {
      if (isRunning) return;
      setIsRunning(true);
      
      const currentBalance = getBalance('db-ny');
      const newBalance = currentBalance + 50;
      
      updateNodeData('client-a', { status: `Deposit $50` });

      // Alice sends deposit to NY
      packetsRef.current.push({
          id: packetIdCounter.current++, edgeId: 'e-a-ny', progress: 0, reverse: false, color: '#0ff', speed: 0.02, label: '+$50',
          onComplete: () => {
              
              if (isPartitioned && systemMode === 'CP') {
                  // CP Mode during partition: Reject write to maintain consistency
                  updateNodeData('db-ny', { color: '#ff0055' });
                  setExplanation("CP Mode: The NY Database refuses the deposit. It knows it cannot reach London to sync, so it sacrifices Availability to ensure data remains Consistent everywhere.");
                  
                  setTimeout(() => {
                      packetsRef.current.push({
                          id: packetIdCounter.current++, edgeId: 'e-a-ny', progress: 0, reverse: true, color: '#ff0055', speed: 0.02, isError: true, label: 'ERROR',
                          onComplete: () => {
                              updateNodeData('client-a', { status: 'ERR: Sync Failed' });
                              updateNodeData('db-ny', { color: '#f59e0b' });
                              setIsRunning(false);
                          }
                      });
                  }, 500);

              } else {
                  // AP Mode (or Normal): Accept write
                  updateNodeData('db-ny', { subLabel: `Balance: $${newBalance}`, balance: newBalance, color: '#10b981' });
                  
                  if (isPartitioned && systemMode === 'AP') {
                      setExplanation("AP Mode: The NY Database accepts the deposit to remain Available. However, it cannot tell London. The databases are now out of sync (Inconsistent).");
                      // Return success immediately without syncing
                      packetsRef.current.push({
                          id: packetIdCounter.current++, edgeId: 'e-a-ny', progress: 0, reverse: true, color: '#10b981', speed: 0.02, label: 'OK',
                          onComplete: () => {
                              updateNodeData('client-a', { status: 'Success!' });
                              updateNodeData('db-ny', { color: '#f59e0b' });
                              setIsRunning(false);
                          }
                      });
                  } else {
                      // Normal Sync
                      setExplanation("Healthy Network: NY accepts the deposit and successfully synchronizes the new balance with London. Both are Consistent and Available.");
                      setTimeout(() => {
                          packetsRef.current.push({
                              id: packetIdCounter.current++, edgeId: 'e-sync', progress: 0, reverse: false, color: '#10b981', speed: 0.02, label: 'Sync $150',
                              onComplete: () => {
                                  updateNodeData('db-lon', { subLabel: `Balance: $${newBalance}`, balance: newBalance });
                                  
                                  packetsRef.current.push({
                                      id: packetIdCounter.current++, edgeId: 'e-sync', progress: 0, reverse: true, color: '#10b981', speed: 0.03, label: 'Ack',
                                      onComplete: () => {
                                          packetsRef.current.push({
                                              id: packetIdCounter.current++, edgeId: 'e-a-ny', progress: 0, reverse: true, color: '#10b981', speed: 0.02, label: 'OK',
                                              onComplete: () => {
                                                  updateNodeData('client-a', { status: 'Success!' });
                                                  updateNodeData('db-ny', { color: '#10b981' });
                                                  setIsRunning(false);
                                              }
                                          });
                                      }
                                  });
                              }
                          });
                      }, 300);
                  }
              }
          }
      });
  };

  const simulateRead = () => {
      if (isRunning) return;
      setIsRunning(true);
      
      updateNodeData('client-b', { status: 'Check Balance' });
      
      packetsRef.current.push({
          id: packetIdCounter.current++, edgeId: 'e-b-lon', progress: 0, reverse: false, color: '#a855f7', speed: 0.02, label: 'Read',
          onComplete: () => {
              
              if (isPartitioned && systemMode === 'CP') {
                  // Strict CP: Might refuse read if it knows it's partitioned and might be stale
                  updateNodeData('db-lon', { color: '#ff0055' });
                  setExplanation("CP Mode: London refuses the read. It knows the network is broken and it might have stale data. It sacrifices Availability for perfect Consistency.");
                  
                  setTimeout(() => {
                      packetsRef.current.push({
                          id: packetIdCounter.current++, edgeId: 'e-b-lon', progress: 0, reverse: true, color: '#ff0055', speed: 0.02, isError: true, label: 'ERROR',
                          onComplete: () => {
                              updateNodeData('client-b', { status: 'ERR: System Offline' });
                              updateNodeData('db-lon', { color: '#f59e0b' });
                              setIsRunning(false);
                          }
                      });
                  }, 500);

              } else {
                  // AP Mode (or Normal): Return whatever we have
                  const lonBalance = getBalance('db-lon');
                  const nyBalance = getBalance('db-ny');
                  const isStale = isPartitioned && lonBalance !== nyBalance;
                  
                  if (isStale) {
                      setExplanation(`AP Mode: London is Available and returns the balance it has ($${lonBalance}). However, it is Inconsistent with NY ($${nyBalance})! Bob sees the wrong balance.`);
                  } else if (!isPartitioned) {
                      setExplanation(`Healthy Network: London returns $${lonBalance}. Because the network is fine, we know this is perfectly Consistent with NY.`);
                  } else {
                      setExplanation(`AP Mode: London returns $${lonBalance}. It happens to be correct right now, but London has no way to guarantee it.`);
                  }

                  updateNodeData('db-lon', { color: '#3b82f6' });
                  
                  setTimeout(() => {
                      packetsRef.current.push({
                          id: packetIdCounter.current++, edgeId: 'e-b-lon', progress: 0, reverse: true, color: isStale ? '#f59e0b' : '#3b82f6', speed: 0.02, label: `$${lonBalance}`,
                          onComplete: () => {
                              updateNodeData('client-b', { status: `$${lonBalance} ${isStale ? '(STALE!)' : ''}` });
                              updateNodeData('db-lon', { color: isPartitioned ? '#f59e0b' : '#10b981' });
                              setIsRunning(false);
                          }
                      });
                  }, 400);
              }
          }
      });
  };

  const resetSimulation = () => {
      updateNodeData('client-a', { status: 'Idle' });
      updateNodeData('client-b', { status: 'Idle' });
      updateNodeData('db-ny', { subLabel: 'Balance: $100', balance: 100, color: '#10b981' });
      updateNodeData('db-lon', { subLabel: 'Balance: $100', balance: 100, color: '#10b981' });
      setIsPartitioned(false);
      setExplanation("Welcome to the Bank of CAP. Alice and Bob share an account. Currently, the network is healthy. Try depositing money!");
      
      setEdges(eds => eds.map(e => ({
          ...e,
          style: { stroke: e.id === 'e-sync' ? '#10b981' : e.data.color, strokeWidth: e.id === 'e-sync' ? 3 : 2, strokeDasharray: e.id === 'e-sync' ? '5 5' : 'none', opacity: 1 },
          data: { ...e.data, packets: [], color: e.id === 'e-sync' ? '#10b981' : e.data.color }
      })));
      packetsRef.current = [];
  };

  useEffect(() => {
      updateNodeData('client-a', { status: 'Idle' });
      updateNodeData('client-b', { status: 'Idle' });
      if (isPartitioned) {
          setExplanation(`You switched to ${systemMode} mode while Partitioned. Try depositing or reading to see how the system behaves under this rule.`);
      }
  }, [systemMode]);

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
      
      {/* Interactive Canvas Area */}
      <div className="relative order-2 md:order-1 h-[40vh] shrink-0 md:flex-1 md:h-full">
          {isPartitioned && (
              <div className="absolute inset-x-0 top-1/2 h-[4px] -translate-y-1/2 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_20px_#ff0055] z-10 pointer-events-none flex items-center justify-center">
                  <div className="flex items-center gap-2 bg-[#050510]/95 text-red-500 font-mono font-bold text-xs tracking-widest uppercase px-4 py-2 rounded-lg border-2 border-red-500 shadow-[0_0_25px_rgba(255,0,85,0.6)] backdrop-blur-md">
                      <Unplug size={16} className="animate-pulse" />
                      <span>NETWORK SPLIT (PARTITION)</span>
                      <Unplug size={16} className="animate-pulse" />
                  </div>
              </div>
          )}
          
          <ReactFlow
            nodes={nodes} edges={edges}
            nodeTypes={SharedNodeTypes} edgeTypes={SharedEdgeTypes}
            onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
            fitView fitViewOptions={{ padding: 0.25 }}
            className="bg-[#050510]"
            nodesDraggable={true} panOnDrag={true} zoomOnScroll={true}
          >
            <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
          </ReactFlow>
      </div>

      {/* Educational Info Panel */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
          <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
              <ShieldAlert className="text-red-400" size={24} /> The CAP Theorem
          </h2>
          <p className="text-[10px] font-mono tracking-widest text-red-500/70 uppercase font-black mb-4">
              CONCEPT: DISTRIBUTED SYSTEMS
          </p>

          <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
              In distributed systems, you cannot guarantee <strong>C</strong>onsistency, <strong>A</strong>vailability, and <strong>P</strong>artition Tolerance simultaneously. Since <strong>P</strong> (network failures) will always happen eventually, you must design your database to choose between <strong>AP</strong> or <strong>CP</strong>.
          </p>
          
          <div className="bg-blue-500/10 border border-blue-500/30 p-4 rounded-xl mb-6 shadow-inner min-h-[90px]">
              <div className="flex items-start gap-3">
                  <Zap className="text-blue-400 mt-1 shrink-0" size={18} />
                  <p className="text-sm text-blue-200 leading-relaxed font-medium">
                      {explanation}
                  </p>
              </div>
          </div>
          
          <div className="space-y-4 mb-6 flex-1">
              
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
                  <h4 className="font-bold text-sm text-white mb-3">1. Network Condition</h4>
                  <button
                    onClick={togglePartition}
                    disabled={isRunning}
                    className={`w-full font-bold py-3 rounded-lg transition-all flex items-center justify-center gap-2 ${
                        isPartitioned 
                            ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.4)] hover:bg-emerald-400' 
                            : 'bg-red-500/20 text-red-400 border border-red-500/50 hover:bg-red-500/30'
                    } disabled:opacity-50`}
                  >
                    {isPartitioned ? <><CheckCircle2 size={18} /> Fix Network Cable</> : <><Unplug size={18} /> Break Network Cable (P)</>}
                  </button>
              </div>

              <div className={`p-4 rounded-xl border transition-colors duration-500 ${isPartitioned ? 'border-yellow-500/50 bg-yellow-500/10' : 'border-slate-800 bg-slate-900/50 opacity-50'}`}>
                  <h4 className="font-bold text-sm text-white mb-2 flex items-center justify-between">
                      2. Choose Trade-off
                      {!isPartitioned && <span className="text-[10px] font-normal text-slate-500">(Only matters when broken)</span>}
                  </h4>
                  {isPartitioned ? (
                    <ClientTabs
                      tabs={[
                        { id: 'AP', label: 'AP (Availability)' },
                        { id: 'CP', label: 'CP (Consistency)' }
                      ]}
                      activeTab={systemMode}
                      onTabChange={(tabId) => {
                        if (!isRunning) setSystemMode(tabId);
                      }}
                    />
                  ) : (
                    <div className="flex bg-[#050510]/80 p-1 rounded-lg border border-slate-800/50 opacity-40 select-none">
                      <span className="flex-1 text-center py-1.5 text-xs text-slate-500 font-mono">AP (Availability)</span>
                      <span className="flex-1 text-center py-1.5 text-xs text-slate-500 font-mono">CP (Consistency)</span>
                    </div>
                  )}
              </div>

              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
                  <h4 className="font-bold text-sm text-white mb-3">3. User Actions</h4>
                  <div className="flex gap-2">
                      <button
                        onClick={simulateDeposit}
                        disabled={isRunning}
                        className="flex-1 bg-slate-800 text-cyan-400 font-bold py-3 rounded-lg border border-slate-700 hover:bg-slate-700 transition-colors disabled:opacity-50 text-xs flex flex-col items-center gap-1"
                      >
                        <span>Alice (NY)</span>
                        <span className="text-[10px] font-normal text-slate-400">Deposit $50</span>
                      </button>
                      <button
                        onClick={simulateRead}
                        disabled={isRunning}
                        className="flex-1 bg-slate-800 text-purple-400 font-bold py-3 rounded-lg border border-slate-700 hover:bg-slate-700 transition-colors disabled:opacity-50 text-xs flex flex-col items-center gap-1"
                      >
                        <span>Bob (London)</span>
                        <span className="text-[10px] font-normal text-slate-400">Check Balance</span>
                      </button>
                  </div>
              </div>

          </div>

          <div className="mt-auto pt-4">
              <button
                onClick={resetSimulation}
                className="w-full bg-transparent border border-slate-700 text-slate-400 text-xs font-bold py-3 rounded-lg hover:bg-slate-800 hover:text-white transition-colors"
              >
                Reset Bank Simulation
              </button>
          </div>
      </div>

    </div>
  );
}
