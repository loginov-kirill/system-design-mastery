import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ShieldAlert, Activity, GitFork } from 'lucide-react';

const initialNodes = [
  { id: 'client-a', type: 'client', data: { label: 'Client A', status: 'Idle', color: '#0ff' }, position: { x: 50, y: 100 } },
  { id: 'client-b', type: 'client', data: { label: 'Client B', status: 'Idle', color: '#a855f7' }, position: { x: 50, y: 300 } },
  { id: 'db-1', type: 'db', data: { label: 'DB Node 1', subLabel: 'Data: V=1', color: '#10b981', val: 1 }, position: { x: 450, y: 100 } },
  { id: 'db-2', type: 'db', data: { label: 'DB Node 2', subLabel: 'Data: V=1', color: '#10b981', val: 1 }, position: { x: 450, y: 300 } },
];

const initialEdges = [
  { id: 'e-ca-db1', source: 'client-a', target: 'db-1', type: 'packetEdge', data: { color: '#0ff', packets: [] } },
  { id: 'e-cb-db2', source: 'client-b', target: 'db-2', type: 'packetEdge', data: { color: '#a855f7', packets: [] } },
  { id: 'e-db1-db2', source: 'db-1', target: 'db-2', type: 'packetEdge', data: { color: '#10b981', packets: [] } },
];

export default function CapTheoremLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  const [isPartitioned, setIsPartitioned] = useState(false);
  const [systemMode, setSystemMode] = useState('AP'); // AP or CP
  const [isRunning, setIsRunning] = useState(false);
  const [globalVal, setGlobalVal] = useState(1);
  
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

  const getDbVal = (nodeId) => {
      const node = nodes.find(n => n.id === nodeId);
      return node ? node.data.val : 1;
  };

  const togglePartition = () => {
      const newPartitionState = !isPartitioned;
      setIsPartitioned(newPartitionState);
      
      setEdges(eds => eds.map(e => {
          if (e.id === 'e-db1-db2') {
              return {
                  ...e,
                  style: newPartitionState ? { stroke: '#ff0055', strokeDasharray: '5 5', strokeWidth: 3 } : { stroke: '#10b981', strokeWidth: 2 },
                  data: { ...e.data, color: newPartitionState ? '#ff0055' : '#10b981' }
              };
          }
          return e;
      }));

      // Set DB colors based on mode if partitioned
      setNodes(nds => nds.map(n => {
          if (n.id === 'db-1' || n.id === 'db-2') {
              if (!newPartitionState) {
                  return { ...n, data: { ...n.data, color: '#10b981' } };
              } else {
                  return { ...n, data: { ...n.data, color: '#f59e0b' } }; // Warning color when partitioned
              }
          }
          return n;
      }));
  };

  const simulateWrite = () => {
      if (isRunning) return;
      setIsRunning(true);
      
      const nextVal = globalVal + 1;
      setGlobalVal(nextVal);
      
      updateNodeData('client-a', { status: `WRITE V=${nextVal}` });
      updateNodeData('db-1', { color: '#0ff' });

      // Client A -> DB1
      packetsRef.current.push({
          id: packetIdCounter.current++, edgeId: 'e-ca-db1', progress: 0, reverse: false, color: '#0ff', speed: 0.02,
          onComplete: () => {
              
              if (isPartitioned && systemMode === 'CP') {
                  // CP Mode during partition: Write fails to maintain consistency
                  updateNodeData('db-1', { color: '#ff0055' });
                  
                  setTimeout(() => {
                      packetsRef.current.push({
                          id: packetIdCounter.current++, edgeId: 'e-ca-db1', progress: 0, reverse: true, color: '#ff0055', speed: 0.02, isError: true,
                          onComplete: () => {
                              updateNodeData('client-a', { status: 'ERR: No Quorum' });
                              updateNodeData('db-1', { color: '#f59e0b' });
                              setIsRunning(false);
                          }
                      });
                  }, 500);

              } else {
                  // AP Mode (or Normal): Write succeeds on DB1
                  updateNodeData('db-1', { subLabel: `Data: V=${nextVal}`, val: nextVal, color: '#10b981' });
                  
                  // DB1 -> DB2 Replication attempt
                  setTimeout(() => {
                      if (isPartitioned) {
                          // Replication fails halfway
                          packetsRef.current.push({
                              id: packetIdCounter.current++, edgeId: 'e-db1-db2', progress: 0, reverse: false, color: '#ff0055', speed: 0.02, isError: true,
                              onComplete: () => {
                                  // Packet vanishes
                              }
                          });
                          
                          // Return success to Client A anyway (AP mode sacrifices consistency)
                          packetsRef.current.push({
                              id: packetIdCounter.current++, edgeId: 'e-ca-db1', progress: 0, reverse: true, color: '#10b981', speed: 0.02,
                              onComplete: () => {
                                  updateNodeData('client-a', { status: 'Success (Unsynced)' });
                                  updateNodeData('db-1', { color: '#f59e0b' });
                                  setIsRunning(false);
                              }
                          });
                      } else {
                          // Normal Replication
                          packetsRef.current.push({
                              id: packetIdCounter.current++, edgeId: 'e-db1-db2', progress: 0, reverse: false, color: '#10b981', speed: 0.02,
                              onComplete: () => {
                                  updateNodeData('db-2', { subLabel: `Data: V=${nextVal}`, val: nextVal });
                                  
                                  // Ack to DB1
                                  packetsRef.current.push({
                                      id: packetIdCounter.current++, edgeId: 'e-db1-db2', progress: 0, reverse: true, color: '#10b981', speed: 0.02,
                                      onComplete: () => {
                                          // Ack to Client A
                                          packetsRef.current.push({
                                              id: packetIdCounter.current++, edgeId: 'e-ca-db1', progress: 0, reverse: true, color: '#10b981', speed: 0.02,
                                              onComplete: () => {
                                                  updateNodeData('client-a', { status: 'Success (Synced)' });
                                                  updateNodeData('db-1', { color: '#10b981' });
                                                  setIsRunning(false);
                                              }
                                          });
                                      }
                                  });
                              }
                          });
                      }
                  }, 400);
              }
          }
      });
  };

  const simulateRead = () => {
      if (isRunning) return;
      setIsRunning(true);
      
      updateNodeData('client-b', { status: 'READ V' });
      
      packetsRef.current.push({
          id: packetIdCounter.current++, edgeId: 'e-cb-db2', progress: 0, reverse: false, color: '#a855f7', speed: 0.02,
          onComplete: () => {
              
              if (isPartitioned && systemMode === 'CP') {
                  // CP Mode during partition: Read fails to prevent stale data
                  updateNodeData('db-2', { color: '#ff0055' });
                  
                  setTimeout(() => {
                      packetsRef.current.push({
                          id: packetIdCounter.current++, edgeId: 'e-cb-db2', progress: 0, reverse: true, color: '#ff0055', speed: 0.02, isError: true,
                          onComplete: () => {
                              updateNodeData('client-b', { status: 'ERR: Partitioned' });
                              updateNodeData('db-2', { color: '#f59e0b' });
                              setIsRunning(false);
                          }
                      });
                  }, 500);

              } else {
                  // AP Mode (or Normal): Read succeeds, returning whatever DB2 has
                  const val = getDbVal('db-2');
                  const db1Val = getDbVal('db-1');
                  const isStale = val !== db1Val;
                  
                  updateNodeData('db-2', { color: '#3b82f6' });
                  
                  setTimeout(() => {
                      packetsRef.current.push({
                          id: packetIdCounter.current++, edgeId: 'e-cb-db2', progress: 0, reverse: true, color: '#3b82f6', speed: 0.02,
                          onComplete: () => {
                              updateNodeData('client-b', { status: `V=${val} ${isStale ? '(STALE)' : ''}` });
                              updateNodeData('db-2', { color: isPartitioned ? '#f59e0b' : '#10b981' });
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
      updateNodeData('db-1', { subLabel: 'Data: V=1', val: 1, color: '#10b981' });
      updateNodeData('db-2', { subLabel: 'Data: V=1', val: 1, color: '#10b981' });
      setIsPartitioned(false);
      setGlobalVal(1);
      
      setEdges(eds => eds.map(e => ({
          ...e,
          style: { stroke: e.id === 'e-db1-db2' ? '#10b981' : e.data.color, strokeWidth: 2 },
          data: { ...e.data, packets: [], color: e.id === 'e-db1-db2' ? '#10b981' : e.data.color }
      })));
      packetsRef.current = [];
  };

  // Sync mode changes immediately visually
  useEffect(() => {
      updateNodeData('client-a', { status: 'Idle' });
      updateNodeData('client-b', { status: 'Idle' });
  }, [systemMode]);

  return (
    <div className="w-full h-full bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
      
      {/* Interactive Canvas Area */}
      <div className="flex-1 relative order-2 md:order-1 h-[50vh] md:h-full">
          {isPartitioned && (
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-0 flex flex-col items-center opacity-50 pointer-events-none">
                  <GitFork size={100} className="text-red-500 mb-4" />
                  <div className="text-red-500 font-bold text-2xl tracking-widest uppercase bg-black/50 px-4 py-1 rounded border border-red-500">Network Partitioned</div>
              </div>
          )}
          
          <ReactFlow
            nodes={nodes} edges={edges}
            nodeTypes={SharedNodeTypes} edgeTypes={SharedEdgeTypes}
            onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
            fitView fitViewOptions={{ padding: 0.2 }}
            className="bg-[#050510]"
            nodesDraggable={false} panOnDrag={true} zoomOnScroll={true}
          >
            <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
          </ReactFlow>
      </div>

      {/* Educational Info Panel */}
      <div className="w-full md:w-[400px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 shrink-0 md:h-full overflow-y-auto custom-scrollbar">
          <h2 className="text-2xl font-black text-white tracking-tight mb-2">CAP Theorem</h2>
          <p className="text-[13px] text-slate-400 mb-6 leading-relaxed">
              In a distributed data store, you can only guarantee two of three things: <strong>Consistency</strong>, <strong>Availability</strong>, and <strong>Partition Tolerance</strong>. Since network partitions (P) are inevitable, you must choose between <strong>CP</strong> or <strong>AP</strong>.
          </p>
          
          <div className="space-y-4 mb-6 flex-1">
              
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
                  <h4 className="font-bold text-sm text-white mb-3">1. Network State</h4>
                  <button
                    onClick={togglePartition}
                    disabled={isRunning}
                    className={`w-full font-bold py-3 rounded border transition-colors flex items-center justify-center gap-2 ${
                        isPartitioned 
                            ? 'bg-red-500/20 text-red-400 border-red-500/50 hover:bg-red-500/30' 
                            : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 hover:bg-emerald-500/30'
                    } disabled:opacity-50`}
                  >
                    <ShieldAlert size={18} />
                    {isPartitioned ? 'Heal Partition (Restore Network)' : 'Simulate Network Partition'}
                  </button>
              </div>

              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
                  <h4 className="font-bold text-sm text-white mb-3">2. System Mode</h4>
                  <div className="flex bg-black/50 p-1 rounded-lg border border-slate-800">
                      <button
                          onClick={() => setSystemMode('AP')}
                          disabled={isRunning}
                          className={`flex-1 py-2 text-xs font-bold rounded-md transition-colors ${systemMode === 'AP' ? 'bg-cyan-500 text-black' : 'text-slate-400 hover:text-white'}`}
                      >
                          AP (Availability)
                      </button>
                      <button
                          onClick={() => setSystemMode('CP')}
                          disabled={isRunning}
                          className={`flex-1 py-2 text-xs font-bold rounded-md transition-colors ${systemMode === 'CP' ? 'bg-purple-500 text-black' : 'text-slate-400 hover:text-white'}`}
                      >
                          CP (Consistency)
                      </button>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-3 text-center">
                      {systemMode === 'AP' ? 'Prefers returning data (even if stale).' : 'Prefers errors over returning stale data.'}
                  </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
                  <h4 className="font-bold text-sm text-white mb-3">3. Operations</h4>
                  <div className="flex gap-2">
                      <button
                        onClick={simulateWrite}
                        disabled={isRunning}
                        className="flex-1 bg-cyan-500/20 text-cyan-400 font-bold py-2 rounded border border-cyan-500/30 hover:bg-cyan-500/40 transition-colors disabled:opacity-50 text-xs"
                      >
                        Write (Client A)
                      </button>
                      <button
                        onClick={simulateRead}
                        disabled={isRunning}
                        className="flex-1 bg-purple-500/20 text-purple-400 font-bold py-2 rounded border border-purple-500/30 hover:bg-purple-500/40 transition-colors disabled:opacity-50 text-xs"
                      >
                        Read (Client B)
                      </button>
                  </div>
              </div>

          </div>

          <div className="mt-auto pt-4 border-t border-slate-800">
              <button
                onClick={resetSimulation}
                className="w-full bg-transparent border border-slate-700 text-slate-400 text-xs font-bold py-3 rounded-lg hover:bg-slate-800 hover:text-white transition-colors"
              >
                Reset Environment
              </button>
          </div>
      </div>

    </div>
  );
}
