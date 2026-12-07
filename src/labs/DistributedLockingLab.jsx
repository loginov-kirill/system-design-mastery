import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { Lock, Unlock, Database, Clock, Zap } from 'lucide-react';
import { TerminalLog } from '../components/SharedUI';

const initialNodes = [
  {
    id: 'clientA',
    type: 'client',
    data: { status: 'Idle', color: '#0ea5e9', label: 'Client A' },
    position: { x: 50, y: 100 },
  },
  {
    id: 'clientB',
    type: 'client',
    data: { status: 'Idle', color: '#f43f5e', label: 'Client B' },
    position: { x: 50, y: 300 },
  },
  {
    id: 'redis',
    type: 'database',
    data: { label: 'Redis (Lock Manager)', subLabel: 'Lock: FREE', color: '#eab308' },
    position: { x: 450, y: 100 },
  },
  {
    id: 'db',
    type: 'database',
    data: { label: 'Main Database', subLabel: 'Value: 100', color: '#3b82f6' },
    position: { x: 450, y: 300 },
  },
];

const initialEdges = [
  {
    id: 'edge-a-redis',
    source: 'clientA',
    target: 'redis',
    type: 'packetEdge',
    sourceHandle: 'source-right',
    targetHandle: 'target-left',
    data: { color: '#0ea5e9', packets: [] },
  },
  {
    id: 'edge-b-redis',
    source: 'clientB',
    target: 'redis',
    type: 'packetEdge',
    sourceHandle: 'source-right',
    targetHandle: 'target-left',
    data: { color: '#f43f5e', packets: [] },
  },
  {
    id: 'edge-a-db',
    source: 'clientA',
    target: 'db',
    type: 'packetEdge',
    sourceHandle: 'source-right',
    targetHandle: 'target-left',
    data: { color: '#0ea5e9', packets: [] },
  },
  {
    id: 'edge-b-db',
    source: 'clientB',
    target: 'db',
    type: 'packetEdge',
    sourceHandle: 'source-right',
    targetHandle: 'target-left',
    data: { color: '#f43f5e', packets: [] },
  },
];

export default function DistributedLockingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const [isRunning, setIsRunning] = useState(false);
  const [dbValue, setDbValue] = useState(100);
  const [logs, setLogs] = useState([]);

  const packetsRef = useRef([]);
  const requestRef = useRef();

  const addLog = (text, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs((prev) =>
      [{ id: Date.now() + Math.random().toString(), text, type, timestamp }, ...prev].slice(0, 50)
    );
  };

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
      setEdges((eds) =>
        eds.map((edge) => {
          const edgePackets = activePackets.filter((p) => p.edgeId === edge.id);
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
    setNodes((nds) =>
      nds.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...newData } } : n))
    );
  };

  const simulateConflict = () => {
    if (isRunning) return;
    setIsRunning(true);
    setLogs([]);
    setDbValue(100);
    updateNodeData('db', { subLabel: 'Value: 100', color: '#ef4444' }); // Highlight issue

    addLog('Both clients reading DB simultaneously...');
    updateNodeData('clientA', { status: 'Reading DB...' });
    updateNodeData('clientB', { status: 'Reading DB...' });

    packetsRef.current.push({
      id: 'rA',
      edgeId: 'edge-a-db',
      progress: 0,
      label: 'GET /value',
      color: '#0ea5e9',
      onComplete: () => {
        packetsRef.current.push({
          id: 'resA',
          edgeId: 'edge-a-db',
          progress: 0,
          reverse: true,
          label: '100',
          color: '#0ea5e9',
          onComplete: () => {
            updateNodeData('clientA', { status: 'Val=100. Adding 10...' });
            setTimeout(() => {
              packetsRef.current.push({
                id: 'wA',
                edgeId: 'edge-a-db',
                progress: 0,
                label: 'SET /value 110',
                color: '#0ea5e9',
                onComplete: () => {
                  setDbValue(110);
                  updateNodeData('db', { subLabel: 'Value: 110' });
                  updateNodeData('clientA', { status: 'Done!' });
                },
              });
            }, 600);
          },
        });
      },
    });

    setTimeout(() => {
      packetsRef.current.push({
        id: 'rB',
        edgeId: 'edge-b-db',
        progress: 0,
        label: 'GET /value',
        color: '#f43f5e',
        onComplete: () => {
          packetsRef.current.push({
            id: 'resB',
            edgeId: 'edge-b-db',
            progress: 0,
            reverse: true,
            label: '100',
            color: '#f43f5e',
            onComplete: () => {
              updateNodeData('clientB', { status: 'Val=100. Adding 20...' });
              setTimeout(() => {
                packetsRef.current.push({
                  id: 'wB',
                  edgeId: 'edge-b-db',
                  progress: 0,
                  label: 'SET /value 120',
                  color: '#f43f5e',
                  onComplete: () => {
                    setDbValue(120);
                    updateNodeData('db', { subLabel: 'Value: 120' });
                    updateNodeData('clientB', { status: 'Done!' });
                    addLog('Conflict! Final value is 120, should be 130.');
                    setTimeout(() => setIsRunning(false), 1000);
                  },
                });
              }, 800); // B writes slightly later, overwriting A
            },
          });
        },
      });
    }, 200);
  };

  const simulateLocked = () => {
    if (isRunning) return;
    setIsRunning(true);
    setLogs([]);
    setDbValue(100);
    updateNodeData('db', { subLabel: 'Value: 100', color: '#3b82f6' });
    updateNodeData('redis', { subLabel: 'Lock: FREE', color: '#eab308' });

    addLog('Client A attempting to acquire lock...');
    updateNodeData('clientA', { status: 'Acquiring lock...' });
    updateNodeData('clientB', { status: 'Idle' });

    // A gets lock
    packetsRef.current.push({
      id: 'lockA',
      edgeId: 'edge-a-redis',
      progress: 0,
      label: 'SETNX lock',
      color: '#0ea5e9',
      onComplete: () => {
        updateNodeData('redis', { subLabel: 'Lock: CLIENT_A', color: '#0ea5e9' });
        packetsRef.current.push({
          id: 'lockResA',
          edgeId: 'edge-a-redis',
          progress: 0,
          reverse: true,
          label: 'OK',
          color: '#0ea5e9',
          onComplete: () => {
            addLog('Client A acquired lock.');
            updateNodeData('clientA', { status: 'Lock OK. Reading DB...' });

            // B tries to get lock while A has it
            setTimeout(() => {
              updateNodeData('clientB', { status: 'Acquiring lock...' });
              packetsRef.current.push({
                id: 'lockB',
                edgeId: 'edge-b-redis',
                progress: 0,
                label: 'SETNX lock',
                color: '#f43f5e',
                onComplete: () => {
                  packetsRef.current.push({
                    id: 'lockResB',
                    edgeId: 'edge-b-redis',
                    progress: 0,
                    reverse: true,
                    label: 'FAIL',
                    color: '#ef4444',
                    onComplete: () => {
                      addLog('Client B failed to acquire lock (busy).');
                      updateNodeData('clientB', { status: 'Lock Failed. Waiting...' });
                    },
                  });
                },
              });
            }, 300);

            // A does its work
            packetsRef.current.push({
              id: 'rA2',
              edgeId: 'edge-a-db',
              progress: 0,
              label: 'GET',
              color: '#0ea5e9',
              onComplete: () => {
                packetsRef.current.push({
                  id: 'resA2',
                  edgeId: 'edge-a-db',
                  progress: 0,
                  reverse: true,
                  label: '100',
                  color: '#0ea5e9',
                  onComplete: () => {
                    setTimeout(() => {
                      packetsRef.current.push({
                        id: 'wA2',
                        edgeId: 'edge-a-db',
                        progress: 0,
                        label: 'SET 110',
                        color: '#0ea5e9',
                        onComplete: () => {
                          setDbValue(110);
                          updateNodeData('db', { subLabel: 'Value: 110' });
                          updateNodeData('clientA', { status: 'Releasing lock...' });

                          // A releases lock
                          packetsRef.current.push({
                            id: 'delA',
                            edgeId: 'edge-a-redis',
                            progress: 0,
                            label: 'DEL lock',
                            color: '#0ea5e9',
                            onComplete: () => {
                              updateNodeData('redis', { subLabel: 'Lock: FREE', color: '#eab308' });
                              updateNodeData('clientA', { status: 'Done!' });
                              addLog('Client A released lock.');

                              // B retries and gets lock
                              setTimeout(() => {
                                addLog('Client B retrying lock...');
                                updateNodeData('clientB', { status: 'Retrying lock...' });
                                packetsRef.current.push({
                                  id: 'lockB2',
                                  edgeId: 'edge-b-redis',
                                  progress: 0,
                                  label: 'SETNX lock',
                                  color: '#f43f5e',
                                  onComplete: () => {
                                    updateNodeData('redis', {
                                      subLabel: 'Lock: CLIENT_B',
                                      color: '#f43f5e',
                                    });
                                    packetsRef.current.push({
                                      id: 'lockResB2',
                                      edgeId: 'edge-b-redis',
                                      progress: 0,
                                      reverse: true,
                                      label: 'OK',
                                      color: '#f43f5e',
                                      onComplete: () => {
                                        addLog('Client B acquired lock.');
                                        updateNodeData('clientB', {
                                          status: 'Lock OK. Reading DB...',
                                        });
                                        packetsRef.current.push({
                                          id: 'rB2',
                                          edgeId: 'edge-b-db',
                                          progress: 0,
                                          label: 'GET',
                                          color: '#f43f5e',
                                          onComplete: () => {
                                            packetsRef.current.push({
                                              id: 'resB2',
                                              edgeId: 'edge-b-db',
                                              progress: 0,
                                              reverse: true,
                                              label: '110',
                                              color: '#f43f5e',
                                              onComplete: () => {
                                                setTimeout(() => {
                                                  packetsRef.current.push({
                                                    id: 'wB2',
                                                    edgeId: 'edge-b-db',
                                                    progress: 0,
                                                    label: 'SET 130',
                                                    color: '#f43f5e',
                                                    onComplete: () => {
                                                      setDbValue(130);
                                                      updateNodeData('db', {
                                                        subLabel: 'Value: 130',
                                                      });
                                                      updateNodeData('clientB', {
                                                        status: 'Releasing lock...',
                                                      });

                                                      packetsRef.current.push({
                                                        id: 'delB',
                                                        edgeId: 'edge-b-redis',
                                                        progress: 0,
                                                        label: 'DEL lock',
                                                        color: '#f43f5e',
                                                        onComplete: () => {
                                                          updateNodeData('redis', {
                                                            subLabel: 'Lock: FREE',
                                                            color: '#eab308',
                                                          });
                                                          updateNodeData('clientB', {
                                                            status: 'Done!',
                                                          });
                                                          addLog(
                                                            'Client B released lock. Data is consistent!'
                                                          );
                                                          setIsRunning(false);
                                                        },
                                                      });
                                                    },
                                                  });
                                                }, 500);
                                              },
                                            });
                                          },
                                        });
                                      },
                                    });
                                  },
                                });
                              }, 400);
                            },
                          });
                        },
                      });
                    }, 500);
                  },
                });
              },
            });
          },
        });
      },
    });
  };

  const reset = () => {
    if (isRunning) return;
    setNodes(initialNodes);
    setEdges(initialEdges);
    setDbValue(100);
    setLogs([]);
    packetsRef.current = [];
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      <div className="relative order-2 md:order-1 h-[40vh] shrink-0 md:flex-1 md:h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={SharedNodeTypes}
          edgeTypes={SharedEdgeTypes}
          fitView
          attributionPosition="bottom-right"
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>
      </div>

      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Lock className="text-yellow-400" size={24} /> Distributed Locking
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: CONCURRENCY CONTROL
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          When multiple clients modify the same data concurrently, race conditions occur. A
          distributed lock (often using Redis) ensures only one client accesses the resource at a
          time.
        </p>

        <div className="space-y-4 mb-6 flex-1">
          <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
            <button
              onClick={simulateConflict}
              disabled={isRunning}
              className="w-full flex items-center justify-between bg-slate-800 hover:bg-slate-700 text-[var(--sb-ink)] py-2.5 px-4 rounded text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
            >
              <span>Simulate Race Condition</span>
              <Zap className="w-4 h-4 text-red-400" />
            </button>

            <button
              onClick={simulateLocked}
              disabled={isRunning}
              className="w-full flex items-center justify-between bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 py-2.5 px-4 rounded text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
            >
              <span>Simulate with Redis Lock</span>
              <Lock className="w-4 h-4" />
            </button>
          </div>

          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-32" />

          <button
            onClick={reset}
            disabled={isRunning}
            className="w-full py-2 border border-slate-700 text-slate-400 text-[10px] font-mono rounded hover:bg-slate-850 hover:text-[var(--sb-ink)] transition-colors cursor-pointer"
          >
            Reset Simulation
          </button>
        </div>
      </div>
    </div>
  );
}
