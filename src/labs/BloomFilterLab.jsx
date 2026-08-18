import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Layers,
  Play,
  RefreshCw,
  Send,
  Database,
  Server,
  Timer,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';

export default function BloomFilterLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const [scenario, setScenario] = useState('CACHE_PENETRATION');
  const [isRunning, setIsRunning] = useState(false);

  // States
  const [isBloomActive, setIsBloomActive] = useState(true);
  const [bitArray, setBitArray] = useState([1, 0, 1, 0, 0, 1, 0, 1, 0, 0]); // mock indices
  const [dbKeys, setDbKeys] = useState(['user_101', 'user_102']);

  // Analytics
  const [shieldedQueries, setShieldedQueries] = useState(0);
  const [dbDiskReads, setDbDiskReads] = useState(0);
  const [queryLatency, setQueryLatency] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: "Bloom Filter Shield active. Current trained keys: ['user_101', 'user_102']. Bit array pre-loaded.",
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();

  const addLog = useCallback((text, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs((prev) =>
      [{ id: Date.now() + Math.random().toString(), text, type, timestamp }, ...prev].slice(0, 50)
    );
  }, []);

  const animate = useCallback(() => {
    let stateChanged = false;
    const activePackets = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += p.speed || 0.025;

      if (p.progress >= 1) {
        stateChanged = true;
        if (p.onComplete) {
          try {
            p.onComplete();
          } catch (e) {
            console.error(e);
          }
        }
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

  const pushPacket = useCallback(
    (edgeId, color, reverse = false, onComplete = null, label = '', speed = 0.025) => {
      packetsRef.current.push({
        id: packetIdCounter.current++,
        edgeId,
        progress: 0,
        color,
        reverse,
        onComplete,
        label,
        speed,
      });
    },
    []
  );

  useEffect(() => {
    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Web Client',
          subLabel: 'Querying keys',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      {
        id: 'bloom_filter',
        type: 'proxy',
        data: {
          label: 'Bloom Filter',
          subLabel: isBloomActive
            ? `Shield Active • BitMap: [${bitArray.join(',')}]`
            : 'Bypassed (Off)',
          color: isBloomActive ? '#10b981' : '#f43f5e',
          size: 100,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      {
        id: 'db_node',
        type: 'db',
        data: {
          label: 'PostgreSQL DB',
          subLabel: `Keys on disk: [${dbKeys.join(', ')}] • Disk Reads: ${dbDiskReads}`,
          color: '#eab308',
        },
        position: { x: 550, y: 190 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-bloom',
        source: 'client_app',
        target: 'bloom_filter',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },
      {
        id: 'e-bloom-db',
        source: 'bloom_filter',
        target: 'db_node',
        type: 'packetEdge',
        style: { stroke: isBloomActive ? '#10b981' : '#f43f5e', opacity: isBloomActive ? 1 : 0.4 },
        data: { color: isBloomActive ? '#10b981' : '#f43f5e', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [isBloomActive, bitArray, dbKeys, dbDiskReads, isRunning, setNodes, setEdges]);

  // Execute lookup
  const handleLookup = (keyName) => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`[Client] Initiating lookup: GET /users/${keyName}...`, 'read');

    pushPacket('e-client-bloom', '#22d3ee', false, () => {
      if (!isBloomActive) {
        // Bloom Filter Bypassed: always queries Database directly (expensive!)
        addLog('[Bloom Filter] Bypassed! Forwarding query directly to PostgreSQL...', 'system');
        setDbDiskReads((r) => r + 1);
        setQueryLatency(100);

        pushPacket(
          'e-bloom-db',
          '#f43f5e',
          false,
          () => {
            const exists = dbKeys.includes(keyName);
            addLog(
              `[PostgreSQL DB] Table/index scanned. Row ${exists ? 'FOUND' : 'NOT FOUND'} on disk.`,
              exists ? 'success' : 'error'
            );

            pushPacket('e-bloom-db', '#f43f5e', true, () => {
              pushPacket(
                'e-client-bloom',
                exists ? '#10b981' : '#f43f5e',
                true,
                () => {
                  setIsRunning(false);
                },
                exists ? '200 OK' : '404 NOT_FOUND'
              );
            });
          },
          `SELECT_${keyName.toUpperCase()}`
        );
        return;
      }

      // Bloom Filter Active Check
      addLog(`[Bloom Filter] Hashing key "${keyName}" and checking bit array indices...`, 'system');

      // Mock lookup:
      // user_101/user_102/user_202 -> 100% Yes
      // user_777 -> Collision False Positive (Yes)
      // user_999 -> 100% No (Not in set)
      let bloomVerdict = 'YES';
      if (keyName === 'user_999') bloomVerdict = 'NO';

      if (bloomVerdict === 'NO') {
        // Guaranteed NOT in set: reject instantly!
        setShieldedQueries((s) => s + 1);
        setQueryLatency(1);
        addLog(
          `🟢 [Bloom Filter] DEFINITELY NOT IN SET! (All hash bits do not map). Rejecting request instantly in 1ms.`,
          'success'
        );

        pushPacket(
          'e-client-bloom',
          '#f43f5e',
          true,
          () => {
            addLog(
              '✅ Query rejected in 1ms. Database disk sectors saved from useless seeking!',
              'success'
            );
            setIsRunning(false);
          },
          '404 NOT_FOUND'
        );
      } else {
        // 'YES': Might be in set (must query database)
        addLog(`[Bloom Filter] Key might exist. Redirecting to PostgreSQL to verify...`, 'system');
        setDbDiskReads((r) => r + 1);
        setQueryLatency(100);

        pushPacket(
          'e-bloom-db',
          '#10b981',
          false,
          () => {
            const exists = dbKeys.includes(keyName);

            if (exists) {
              addLog(`[PostgreSQL DB] Verified! Row found on disk: "${keyName}".`, 'success');
            } else {
              // FALSE POSITIVE!
              addLog(
                `❌ [PostgreSQL DB] FALSE POSITIVE! Row actually NOT FOUND on disk for "${keyName}".`,
                'error'
              );
            }

            pushPacket('e-bloom-db', exists ? '#10b981' : '#f43f5e', true, () => {
              pushPacket(
                'e-client-bloom',
                exists ? '#10b981' : '#f43f5e',
                true,
                () => {
                  setIsRunning(false);
                },
                exists ? '200 OK' : '404 NOT_FOUND'
              );
            });
          },
          `SELECT_${keyName.toUpperCase()}`
        );
      }
    });
  };

  // Insert & Train Bloom Filter
  const handleTrainKey = () => {
    if (isRunning) return;
    setIsRunning(true);

    const nextId = 'user_202';
    addLog(`[Client] Creating new user: "${nextId}". Writing to database...`, 'read');

    pushPacket('e-client-bloom', '#22d3ee', false, () => {
      pushPacket(
        'e-bloom-db',
        '#eab308',
        false,
        () => {
          setDbKeys((prev) => [...prev, nextId]);
          addLog(`[PostgreSQL DB] Committed: Inserted row "${nextId}" into tablespace.`, 'success');

          pushPacket('e-bloom-db', '#eab308', true, () => {
            addLog(
              `[Bloom Filter] Training: Hashing key "${nextId}". Flipping bit indices 1 and 4 to '1'...`,
              'replicate'
            );

            setBitArray((prev) => {
              const nextArray = [...prev];
              nextArray[1] = 1;
              nextArray[4] = 1;
              return nextArray;
            });

            addLog(
              `[Bloom Filter] Trained successfully! BitMap updated. Key "${nextId}" is now shielded.`,
              'success'
            );

            pushPacket('e-client-bloom', '#10b981', true, () => {
              setIsRunning(false);
            });
          });
        },
        'INSERT_ROW'
      );
    });
  };

  const handleReset = () => {
    packetsRef.current = [];
    setDbKeys(['user_101', 'user_102']);
    setBitArray([1, 0, 1, 0, 0, 1, 0, 1, 0, 0]);
    setIsBloomActive(true);
    setShieldedQueries(0);
    setDbDiskReads(0);
    setQueryLatency(0);
    setIsRunning(false);
    addLog('Bloom Filter database shield reset.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
      <div className="relative order-2 md:order-1 h-[40vh] shrink-0 md:flex-1 md:h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={SharedNodeTypes}
          edgeTypes={SharedEdgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          className="bg-[#050510]"
          nodesDraggable
          zoomOnScroll
          panOnDrag
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>
      </div>

      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Bloom Filters
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: PROBABILISTIC DB SEARCH SHIELD
        </p>
        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Querying non-existent records forces slow relational databases to perform exhaustive index
          sweeps on disk. Hackers capitalize on this via <strong>Cache Penetration</strong> attacks.
          A <strong>Bloom Filter</strong> is a space-efficient probabilistic data structure that
          shields databases by verifying if a key is 100% NOT in the set, rejecting useless lookups
          instantly.
        </p>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Configuration
            </h4>
            <div>
              <label className="text-[10px] text-slate-500 font-mono block mb-1">
                Database Shield Status
              </label>
              <ClientTabs
                tabs={[
                  { id: true, label: 'Bloom Filter ON' },
                  { id: false, label: 'Bypass (Off)' },
                ]}
                activeTab={isBloomActive}
                onTabChange={(st) => !isRunning && setIsBloomActive(st)}
              />
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              2. Simulation Controls
            </h4>
            <div className="flex gap-2">
              <button
                onClick={() => handleLookup('user_999')}
                disabled={isRunning}
                className="flex-grow bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer"
              >
                Query 'user_999' (Non-Existent)
              </button>
              <button
                onClick={() => handleLookup('user_777')}
                disabled={isRunning}
                className="flex-grow border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-bold py-1.5 rounded text-xs cursor-pointer"
              >
                Query 'user_777' (Collision)
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleTrainKey}
                disabled={isRunning || dbKeys.includes('user_202')}
                className="flex-1 border border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10 font-bold py-1.5 rounded text-xs cursor-pointer disabled:opacity-40"
              >
                Train 'user_202'
              </button>
              <button
                onClick={() => handleLookup('user_101')}
                disabled={isRunning}
                className="flex-1 border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-1.5 rounded text-xs cursor-pointer"
              >
                Query 'user_101'
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              Shield Statistics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Query Latency:</span>
                <span
                  className={`font-bold ${queryLatency > 50 ? 'text-yellow-400' : 'text-emerald-400'}`}
                >
                  {queryLatency ? `${queryLatency} ms` : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Queries Shielded:</span>
                <span className="text-emerald-400 font-bold">{shieldedQueries}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">PostgreSQL Disk Reads:</span>
                <span className="text-yellow-400 font-bold">{dbDiskReads}</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleReset}
            className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
          >
            Reset State
          </button>
        </div>

        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-44" />
        </div>
      </div>
    </div>
  );
}
