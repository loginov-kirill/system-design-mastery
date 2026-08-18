import React, { useCallback, useState, useRef, useEffect } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import {
  Play,
  RefreshCw,
  Send,
  Sliders,
  Database,
  Server,
  Cpu,
  Layers,
  ShieldCheck,
  Activity,
  AlertTriangle,
  ArrowRightLeft,
} from 'lucide-react';

export default function ShardingKeyRoutingLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'RANGE_ROUTING' | 'HASH_MODULO' | 'CONSISTENT_RING'
  const [scenario, setScenario] = useState('RANGE_ROUTING');
  const [isRunning, setIsRunning] = useState(false);

  // Database Sharding Keys Storage Counts
  const [shard1Keys, setShard1Keys] = useState(['user_alice']);
  const [shard2Keys, setShard2Keys] = useState(['user_john']);
  const [shard3Keys, setShard3Keys] = useState(['user_sam']);
  const [shard4Keys, setShard4Keys] = useState([]); // Scaled Shard Node 4

  // Configuration States
  const [numShards, setNumShards] = useState(3); // 3 or 4 shards
  const [rehashedCount, setRehashedCount] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Sharding Consistent Router active. Partitioning cluster on userID keys.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const packetsRef = useRef([]);
  const packetIdCounter = useRef(0);
  const requestRef = useRef();

  // Helper to append logs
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

  // Set packet state and update canvas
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

  const updateNodeData = (nodeId, newData) => {
    setNodes((nds) =>
      nds.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...newData } } : n))
    );
  };

  // Synchronize React Flow nodes & edges
  useEffect(() => {
    const isScaled = numShards === 4;

    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Query Client App',
          subLabel: 'Submitting partitioned queries',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // Sharding router proxy
      {
        id: 'sharding_router',
        type: 'proxy',
        data: {
          label: 'Sharding Router',
          subLabel: isRunning ? '⚡ Computing Hash... ⚙️' : 'Status: Ready 💤',
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Shards
      {
        id: 'shard_1',
        type: 'db',
        data: {
          label: 'Shard DB #1',
          subLabel: `Keys: [${shard1Keys.join(', ')}]`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 550, y: 40 },
      },
      {
        id: 'shard_2',
        type: 'db',
        data: {
          label: 'Shard DB #2',
          subLabel: `Keys: [${shard2Keys.join(', ')}]`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 550, y: 140 },
      },
      {
        id: 'shard_3',
        type: 'db',
        data: {
          label: 'Shard DB #3',
          subLabel: `Keys: [${shard3Keys.join(', ')}]`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 550, y: 240 },
      },
    ];

    if (isScaled) {
      layoutNodes.push({
        id: 'shard_4',
        type: 'db',
        data: {
          label: 'Shard DB #4 (Scaled)',
          subLabel: `Keys: [${shard4Keys.join(', ')}]`,
          color: '#eab308',
          isInteractive: true,
        },
        position: { x: 550, y: 340 },
      });
    }

    const layoutEdges = [
      {
        id: 'e-client-router',
        source: 'client_app',
        target: 'sharding_router',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-router-shard1',
        source: 'sharding_router',
        target: 'shard_1',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-router-shard2',
        source: 'sharding_router',
        target: 'shard_2',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-router-shard3',
        source: 'sharding_router',
        target: 'shard_3',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
    ];

    if (isScaled) {
      layoutEdges.push({
        id: 'e-router-shard4',
        source: 'sharding_router',
        target: 'shard_4',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      });
    }

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    scenario,
    shard1Keys,
    shard2Keys,
    shard3Keys,
    shard4Keys,
    numShards,
    isRunning,
    setNodes,
    setEdges,
  ]);

  // Map and route sharding key
  const handleRouteKey = (keyName) => {
    if (isRunning) return;
    setIsRunning(true);

    addLog(`[Client] Submitting query request with Sharding Key: "${keyName}"`, 'read');
    updateNodeData('client_app', { subLabel: 'Evaluating key...' });

    // Client -> Router
    pushPacket('e-client-router', '#22d3ee', false, () => {
      addLog(
        `[Sharding Router] Intercepted key: "${keyName}". Analyzing routing mapping...`,
        'system'
      );
      updateNodeData('sharding_router', { subLabel: `Routing "${keyName}"...` });

      let targetShard = 'shard_1';
      let targetEdge = 'e-router-shard1';

      if (scenario === 'RANGE_ROUTING') {
        // Range-based routing: A-H -> Shard 1, I-Q -> Shard 2, R-Z -> Shard 3
        const firstLetter = keyName.toLowerCase().charAt(5); // e.g. 'a' from 'user_alice'
        addLog(
          `[Sharding Router] Range Mode: Char '${firstLetter.toUpperCase()}' evaluated.`,
          'system'
        );

        if (firstLetter >= 'a' && firstLetter <= 'h') {
          targetShard = 'shard_1';
          targetEdge = 'e-router-shard1';
          setShard1Keys((prev) => (prev.includes(keyName) ? prev : [...prev, keyName]));
        } else if (firstLetter >= 'i' && firstLetter <= 'q') {
          targetShard = 'shard_2';
          targetEdge = 'e-router-shard2';
          setShard2Keys((prev) => (prev.includes(keyName) ? prev : [...prev, keyName]));
        } else {
          targetShard = 'shard_3';
          targetEdge = 'e-router-shard3';
          setShard3Keys((prev) => (prev.includes(keyName) ? prev : [...prev, keyName]));
        }
      } else if (scenario === 'HASH_MODULO') {
        // Hash Modulo routing: hash(userId) % total_shards
        // Mock hash function using length of key
        const hashVal = keyName.length + keyName.charCodeAt(keyName.length - 1);
        const mappedId = hashVal % numShards;

        addLog(
          `[Sharding Router] Modulo Mode: Hash(${keyName}) = ${hashVal}. Index = ${hashVal} % ${numShards} = ${mappedId}`,
          'system'
        );

        if (mappedId === 0) {
          targetShard = 'shard_1';
          targetEdge = 'e-router-shard1';
          setShard1Keys((prev) => (prev.includes(keyName) ? prev : [...prev, keyName]));
        } else if (mappedId === 1) {
          targetShard = 'shard_2';
          targetEdge = 'e-router-shard2';
          setShard2Keys((prev) => (prev.includes(keyName) ? prev : [...prev, keyName]));
        } else if (mappedId === 2) {
          targetShard = 'shard_3';
          targetEdge = 'e-router-shard3';
          setShard3Keys((prev) => (prev.includes(keyName) ? prev : [...prev, keyName]));
        } else {
          targetShard = 'shard_4';
          targetEdge = 'e-router-shard4';
          setShard4Keys((prev) => (prev.includes(keyName) ? prev : [...prev, keyName]));
        }
      } else if (scenario === 'CONSISTENT_RING') {
        // Consistent Hashing (Virtual Ring)
        // Shards positioned at 90, 180, 270, 360 degrees.
        // Mock clockwise lookup
        const hashVal = keyName.length * 30 + keyName.charCodeAt(keyName.length - 1);
        const degrees = hashVal % 360;

        let selectedNodeIndex = 1;
        if (numShards === 3) {
          // Shard 1 (120°), Shard 2 (240°), Shard 3 (360°)
          if (degrees <= 120) {
            selectedNodeIndex = 1;
            targetShard = 'shard_1';
            targetEdge = 'e-router-shard1';
          } else if (degrees <= 240) {
            selectedNodeIndex = 2;
            targetShard = 'shard_2';
            targetEdge = 'e-router-shard2';
          } else {
            selectedNodeIndex = 3;
            targetShard = 'shard_3';
            targetEdge = 'e-router-shard3';
          }
        } else {
          // Shard 1 (90°), Shard 2 (180°), Shard 3 (270°), Shard 4 (360°)
          if (degrees <= 90) {
            selectedNodeIndex = 1;
            targetShard = 'shard_1';
            targetEdge = 'e-router-shard1';
          } else if (degrees <= 180) {
            selectedNodeIndex = 2;
            targetShard = 'shard_2';
            targetEdge = 'e-router-shard2';
          } else if (degrees <= 270) {
            selectedNodeIndex = 3;
            targetShard = 'shard_3';
            targetEdge = 'e-router-shard3';
          } else {
            selectedNodeIndex = 4;
            targetShard = 'shard_4';
            targetEdge = 'e-router-shard4';
          }
        }

        addLog(
          `[Sharding Router] Consistent Hashing: Hash(${keyName}) mapped to ${degrees}° on the virtual ring. Clockwise closest node is Shard #${selectedNodeIndex}.`,
          'success'
        );

        if (selectedNodeIndex === 1)
          setShard1Keys((prev) => (prev.includes(keyName) ? prev : [...prev, keyName]));
        else if (selectedNodeIndex === 2)
          setShard2Keys((prev) => (prev.includes(keyName) ? prev : [...prev, keyName]));
        else if (selectedNodeIndex === 3)
          setShard3Keys((prev) => (prev.includes(keyName) ? prev : [...prev, keyName]));
        else setShard4Keys((prev) => (prev.includes(keyName) ? prev : [...prev, keyName]));
      }

      // Router -> Target Shard DB
      pushPacket(
        targetEdge,
        '#eab308',
        false,
        () => {
          addLog(
            `[${targetShard.toUpperCase()}] Key successfully routed and saved in local partitioned tablespace.`,
            'success'
          );

          pushPacket(targetEdge, '#eab308', true, () => {
            pushPacket(
              'e-client-router',
              '#10b981',
              true,
              () => {
                addLog(
                  `✅ Route complete. Transaction committed on ${targetShard.toUpperCase()}`,
                  'success'
                );
                updateNodeData('client_app', { subLabel: 'Submitting partitioned queries' });
                updateNodeData('sharding_router', { subLabel: 'Status: Ready 💤' });
                setIsRunning(false);
              },
              '201 Created'
            );
          });
        },
        `WRITE_${keyName.toUpperCase()}`
      );
    });
  };

  // Scaled Up Shard Node 4 (Simulating Modulo Re-mapping Outage vs Hashing ring stability)
  const handleScaleUpShards = () => {
    if (isRunning) return;
    setIsRunning(true);

    const isModulo = scenario === 'HASH_MODULO';
    addLog(
      `[Scaling controller] Provisioning Shard DB #4. Cluster size scaling 3 -> 4...`,
      'write'
    );

    setTimeout(() => {
      setNumShards(4);

      if (isModulo) {
        // Hash Modulo remapping disaster! (Every single key shifts!)
        addLog(
          "🚨 [Modulo Scale Outage] Modulo changed from '% 3' to '% 4'! All key-to-node maps invalidated.",
          'error'
        );
        addLog(
          '⚙️ [Migration Outage] System locked! Migrating 100% of rows across all shards to match new hash index. Heavy network overhead...',
          'error'
        );

        setTimeout(() => {
          // Re-distribute all keys based on % 4 mapping
          const allKeys = [...shard1Keys, ...shard2Keys, ...shard3Keys];
          const nextS1 = [];
          const nextS2 = [];
          const nextS3 = [];
          const nextS4 = [];

          allKeys.forEach((k) => {
            const hashVal = k.length + k.charCodeAt(k.length - 1);
            const mappedId = hashVal % 4;
            if (mappedId === 0) nextS1.push(k);
            else if (mappedId === 1) nextS2.push(k);
            else if (mappedId === 2) nextS3.push(k);
            else nextS4.push(k);
          });

          // Calculate migrated keys (how many changed nodes)
          setShard1Keys(nextS1);
          setShard2Keys(nextS2);
          setShard3Keys(nextS3);
          setShard4Keys(nextS4);

          addLog(
            '🎉 Modulo migration complete. Outage resolved after migrating 100% of datasets. (Massive transactional latency incurred)',
            'error'
          );
          setRehashedCount(100);
          setIsRunning(false);
        }, 3000);
      } else if (scenario === 'CONSISTENT_RING') {
        // Consistent Hashing Ring stability! (Only 1/N keys migrate, rest stay intact!)
        addLog(
          '[Consistent Ring Scale] Virtual ring node positioned at 360°. Clockwise sector boundaries split.',
          'success'
        );
        addLog(
          '[Consistent Ring Scale] Scaling completed: Only ~25% of existing keys migrate to Shard #4. Remaining 75% unaffected. Zero downtime required!',
          'success'
        );

        setTimeout(() => {
          // Mocking consistent ring migration: only keys mapping to degree > 270 shift to Shard 4!
          // Out of alice (150° - Shard 2), john (225° - Shard 2), sam (315° - Shard 3 -> now Shard 4)
          // Shard 3 sam shifts to Shard 4, alice and john stay in Shard 1 and 2!
          setShard3Keys((prev) => prev.filter((k) => k !== 'user_sam'));
          setShard4Keys(['user_sam']);
          setRehashedCount(25);
          setIsRunning(false);
        }, 1500);
      } else {
        // Range-based
        addLog(
          '[Range Scale] Shard #4 mapped to range A-D. Restructuring boundaries... requires partial migration.',
          'system'
        );
        setRehashedCount(40);
        setIsRunning(false);
      }
    }, 1000);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setShard1Keys(['user_alice']);
    setShard2Keys(['user_john']);
    setShard3Keys(['user_sam']);
    setShard4Keys([]);
    setNumShards(3);
    setRehashedCount(0);
    setIsRunning(false);
    addLog('Sharding Consistent Router simulator reset.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 bg-[#050510] text-white font-sans overflow-hidden relative flex flex-col md:flex-row">
      {/* 1. Canvas Area */}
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
          nodesDraggable={true}
          zoomOnScroll={true}
          panOnDrag={true}
        >
          <Background color="#00ffff" gap={30} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 bg-[#0a0f1e]/90 border border-cyan-500/20 rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-cyan-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            Sharding Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#eab308] rounded-full inline-block" />
            <span className="text-slate-300">Partitioned Shard Node (Holds Subset)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block animate-pulse" />
            <span className="text-emerald-400 font-bold">Sharding Router (Translates keys)</span>
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Sharding Key
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: PARTITION KEY CONSISTENT ROUTING
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          As databases scale, a single server exhausts limits. <strong>Horizontal Sharding</strong>{' '}
          partitions rows across multiple nodes. The crucial architecture is routing: a{' '}
          <strong>Sharding Router</strong> computes sharding keys (userId) to target nodes.
          Balancing this requires choosing between <strong>Modulo Hashing</strong> (outage hazard on
          scaling) or <strong>Consistent Hashing</strong>.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Sharding Scheme
            </h4>
            <ClientTabs
              tabs={[
                { id: 'RANGE_ROUTING', label: 'Range-Based' },
                { id: 'HASH_MODULO', label: 'Hash Modulo' },
                { id: 'CONSISTENT_RING', label: 'Consistent Hashing' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched sharding scheme to: ${tab === 'RANGE_ROUTING' ? 'Range-Based Sharding' : tab === 'HASH_MODULO' ? 'Hash-Based Modulo Sharding' : 'Consistent Hashing Ring'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'RANGE_ROUTING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                The Hotspotting Hazard
              </h4>
              <p className="text-[11px] text-slate-400 mb-2 leading-relaxed">
                Range-Based maps keys alphabetically (A-H to Shard 1, I-Q to Shard 2). If 95% of
                active users start with 'A', Shard 1 is overloaded (Hotspot) while others sit idle!
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => handleRouteKey('user_alan')}
                  disabled={isRunning}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer disabled:opacity-50"
                >
                  Write: user_alan (Shard 1)
                </button>
                <button
                  onClick={() => handleRouteKey('user_sammy')}
                  disabled={isRunning}
                  className="flex-1 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-bold py-1.5 rounded text-xs cursor-pointer disabled:opacity-50"
                >
                  Write: user_sammy (Shard 3)
                </button>
              </div>
            </div>
          )}

          {scenario === 'HASH_MODULO' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide flex items-center gap-1">
                <AlertTriangle size={14} /> Re-mapping Outages
              </h4>
              <p className="text-[11px] text-slate-400 leading-normal mb-2">
                Modulo sharding (`hash % nodes`) balances keys perfectly. However, when adding a new
                node, the formula changes from `% 3` to `% 4`, invalidating{' '}
                <strong>100% of key locations</strong>. This triggers complete downtime as all data
                is migrated!
              </p>

              <div className="bg-slate-950 p-2 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Active Shards:</span>
                  <span className="text-yellow-400 font-bold">{numShards} Nodes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Migrated Key Overhead:</span>
                  <span
                    className={
                      rehashedCount > 50 ? 'text-red-500 font-bold animate-pulse' : 'text-slate-400'
                    }
                  >
                    {rehashedCount ? `${rehashedCount}% of keys migrated` : '0%'}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => handleRouteKey('user_bob')}
                  disabled={isRunning}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer"
                >
                  Write user_bob
                </button>
                <button
                  onClick={handleScaleUpShards}
                  disabled={isRunning || numShards === 4}
                  className="flex-1 border border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10 font-bold py-1.5 rounded text-xs cursor-pointer disabled:opacity-50"
                >
                  Scale up: Add Shard #4
                </button>
              </div>
            </div>
          )}

          {scenario === 'CONSISTENT_RING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide flex items-center gap-1.5">
                <ArrowRightLeft size={14} /> Consistent Hash Ring Stability
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed mb-2">
                Consistent Hashing places nodes and keys on a 360° virtual ring. When adding Shard
                #4, <strong>only ~25% of keys migrate</strong> clockwise to the new node, avoiding
                global re-mapping outages entirely!
              </p>

              <div className="bg-slate-950 p-2 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Active Shards on Ring:</span>
                  <span className="text-yellow-400 font-bold">{numShards} Nodes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Migrated Key Overhead:</span>
                  <span className="text-emerald-400 font-bold">
                    {rehashedCount ? `${rehashedCount}% keys shifted` : '0%'}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleRouteKey('user_carol')}
                  disabled={isRunning}
                  className="flex-grow bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer"
                >
                  Write user_carol
                </button>
                <button
                  onClick={handleScaleUpShards}
                  disabled={isRunning || numShards === 4}
                  className="border border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10 font-bold px-3 py-1.5 rounded text-xs cursor-pointer disabled:opacity-50"
                >
                  Add Shard #4
                </button>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Sharding Cluster
            </button>
          </div>
        </div>

        {/* Live Event Logging */}
        <div className="flex-1 min-h-[150px]">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-44" />
        </div>
      </div>
    </div>
  );
}
