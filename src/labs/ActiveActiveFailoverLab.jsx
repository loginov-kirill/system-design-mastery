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
  Sliders,
  Server,
  Cpu,
  Database,
  HelpCircle,
  Activity,
} from 'lucide-react';

export default function ActiveActiveFailoverLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'GEO_ROUTING' | 'REGIONAL_FAILOVER'
  const [scenario, setScenario] = useState('GEO_ROUTING');
  const [isRunning, setIsRunning] = useState(false);

  // Regional States
  const [isUsCrashed, setIsUsCrashed] = useState(false);
  const [isEuCrashed, setIsEuCrashed] = useState(false);

  // States
  const [usDbValue, setUsDbValue] = useState(100);
  const [euDbValue, setEuDbValue] = useState(100);

  // Metrics
  const [totalRequests, setTotalRequests] = useState(0);
  const [routedToUs, setRoutedToUs] = useState(0);
  const [routedToEu, setRoutedToEu] = useState(0);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Active-Active Cross-Region Failover system online. Anycast DNS routing metrics ready.',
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
    const layoutNodes = [
      {
        id: 'client_app',
        type: 'client',
        data: {
          label: 'Global Clients',
          subLabel: 'Fires geo-latency writes',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      // DNS Router
      {
        id: 'dns_router',
        type: 'proxy',
        data: {
          label: 'Anycast DNS Router',
          subLabel: isUsCrashed && isEuCrashed ? 'COMPLETE OUTAGE ❌' : 'Latency-based Anycast',
          color: '#10b981',
          size: 100,
          isInteractive: true,
        },
        position: { x: 230, y: 190 },
      },
      // US East Region (Active 1)
      {
        id: 'app_us',
        type: 'server',
        data: {
          label: 'US-East Server',
          subLabel: isUsCrashed ? 'OFFLINE (Crashed) ❌' : 'Status: ACTIVE 🟢',
          color: isUsCrashed ? '#f43f5e' : '#3b82f6',
          isCrashed: isUsCrashed,
          isInteractive: true,
        },
        position: { x: 480, y: 50 },
      },
      {
        id: 'db_us',
        type: 'db',
        data: {
          label: 'Postgres US',
          subLabel: isUsCrashed ? 'OFFLINE ❌' : `State: $${usDbValue}`,
          color: isUsCrashed ? '#f43f5e' : '#eab308',
          isCrashed: isUsCrashed,
          isInteractive: true,
        },
        position: { x: 690, y: 50 },
      },
      // EU West Region (Active 2)
      {
        id: 'app_eu',
        type: 'server',
        data: {
          label: 'EU-West Server',
          subLabel: isEuCrashed ? 'OFFLINE (Crashed) ❌' : 'Status: ACTIVE 🟢',
          color: isEuCrashed ? '#f43f5e' : '#a855f7',
          isCrashed: isEuCrashed,
          isInteractive: true,
        },
        position: { x: 480, y: 310 },
      },
      {
        id: 'db_eu',
        type: 'db',
        data: {
          label: 'Postgres EU',
          subLabel: isEuCrashed ? 'OFFLINE ❌' : `State: $${euDbValue}`,
          color: isEuCrashed ? '#f43f5e' : '#eab308',
          isCrashed: isEuCrashed,
          isInteractive: true,
        },
        position: { x: 690, y: 310 },
      },
    ];

    const layoutEdges = [
      {
        id: 'e-client-dns',
        source: 'client_app',
        target: 'dns_router',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-dns-us',
        source: 'dns_router',
        target: 'app_us',
        type: 'packetEdge',
        style: { stroke: isUsCrashed ? '#f43f5e' : '#3b82f6' },
        data: { color: isUsCrashed ? '#f43f5e' : '#3b82f6', packets: [] },
      },
      {
        id: 'e-dns-eu',
        source: 'dns_router',
        target: 'app_eu',
        type: 'packetEdge',
        style: { stroke: isEuCrashed ? '#f43f5e' : '#a855f7' },
        data: { color: isEuCrashed ? '#f43f5e' : '#a855f7', packets: [] },
      },

      {
        id: 'e-appus-dbus',
        source: 'app_us',
        target: 'db_us',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },
      {
        id: 'e-appeu-dbeu',
        source: 'app_eu',
        target: 'db_eu',
        type: 'packetEdge',
        style: { stroke: '#eab308' },
        data: { color: '#eab308', packets: [] },
      },

      // Cross-region DB replication backplane
      {
        id: 'e-dbus-dbeu',
        source: 'db_us',
        target: 'db_eu',
        type: 'packetEdge',
        style: {
          stroke: '#10b981',
          strokeDasharray: '3 3',
          opacity: isUsCrashed || isEuCrashed ? 0.15 : 1,
        },
        data: { color: '#10b981', packets: [] },
      },
    ];

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, isUsCrashed, isEuCrashed, usDbValue, euDbValue, setNodes, setEdges]);

  // Execute geo routed write transaction
  const handleGeoTransaction = (regionOrigin) => {
    if (isRunning) return;
    setIsRunning(true);
    setTotalRequests((prev) => prev + 1);

    addLog(`[Client] Ingress: Request initiated from user located in ${regionOrigin}.`, 'read');
    updateNodeData('client_app', { subLabel: `Query from ${regionOrigin}...` });

    // Client -> DNS Anycast Router
    pushPacket('e-client-dns', '#22d3ee', false, () => {
      addLog('[Anycast DNS] Resolving geographical latency metrics...', 'system');

      let routeTarget = regionOrigin === 'US' ? 'US' : 'EU';

      // Check Failover override
      if (routeTarget === 'US' && isUsCrashed) {
        addLog(
          '🚨 [Anycast DNS] US-East Region is OFFLINE. Triggering Cross-Region Failover! Re-routing request to EU-West.',
          'error'
        );
        routeTarget = 'EU';
      } else if (routeTarget === 'EU' && isEuCrashed) {
        addLog(
          '🚨 [Anycast DNS] EU-West Region is OFFLINE. Triggering Cross-Region Failover! Re-routing request to US-East.',
          'error'
        );
        routeTarget = 'US';
      }

      if (routeTarget === 'US' && isUsCrashed) {
        // Complete outage
        addLog(
          '💥 [DNS Outage] Both active region endpoints are offline! Transaction aborted.',
          'error'
        );
        pushPacket('e-client-dns', '#f43f5e', true, () => {
          updateNodeData('client_app', { subLabel: 'Outage Error! ❌' });
          setIsRunning(false);
        });
        return;
      }

      // Route to chosen active server
      const isRouteUs = routeTarget === 'US';
      const targetAppEdge = isRouteUs ? 'e-dns-us' : 'e-dns-eu';
      const targetApp = isRouteUs ? 'app_us' : 'app_eu';
      const targetDbEdge = isRouteUs ? 'e-appus-dbus' : 'e-appeu-dbeu';
      const targetDb = isRouteUs ? 'db_us' : 'db_eu';
      const nextDbValue = isRouteUs ? usDbValue + 50 : euDbValue + 50;

      if (isRouteUs) setRoutedToUs((prev) => prev + 1);
      else setRoutedToEu((prev) => prev + 1);

      addLog(
        `[Anycast DNS] Routing request to active ${isRouteUs ? 'US-East' : 'EU-West'} datacenter.`,
        'system'
      );
      updateNodeData('dns_router', { subLabel: `Routing to ${isRouteUs ? 'US' : 'EU'}...` });

      // Router -> Active Server
      pushPacket(targetAppEdge, isRouteUs ? '#3b82f6' : '#a855f7', false, () => {
        addLog(
          `[${isRouteUs ? 'US-East Server' : 'EU-West Server'}] Executing write committed transaction locally...`,
          'system'
        );

        // Server -> local Database
        pushPacket(targetDbEdge, '#eab308', false, () => {
          if (isRouteUs) setUsDbValue(nextDbValue);
          else setEuDbValue(nextDbValue);

          addLog(
            `[${isRouteUs ? 'Postgres US' : 'Postgres EU'}] Transaction committed locally. State: $${nextDbValue}.`,
            'success'
          );

          // Local Sync ack back
          pushPacket(targetDbEdge, '#eab308', true, () => {
            pushPacket(targetAppEdge, isRouteUs ? '#3b82f6' : '#a855f7', true, () => {
              pushPacket('e-client-dns', '#10b981', true, () => {
                addLog(`🎉 Success! Client received commit confirmation in 45ms.`, 'success');
                updateNodeData('client_app', { subLabel: 'Global Clients' });
                updateNodeData('dns_router', { subLabel: 'Latency-based Anycast' });
                setIsRunning(false);

                // TRIGGER ASYNCHRONOUS CROSS-WAN DATABASE REPLICATION
                triggerCrossRegionReplication(isRouteUs, nextDbValue);
              });
            });
          });
        });
      });
    });

    const triggerCrossRegionReplication = (isUsSource, valToSync) => {
      if (isUsCrashed || isEuCrashed) {
        addLog(
          '[WAN Replication] Replication backplane suspended. Peer region is offline. Transactions held in local WAL.',
          'system'
        );
        return;
      }

      addLog(
        `[WAN Replication] Streaming uncommitted logs cross-WAN from ${isUsSource ? 'US to EU' : 'EU to US'} Leader...`,
        'replicate'
      );

      pushPacket(
        'e-dbus-dbeu',
        '#10b981',
        !isUsSource,
        () => {
          if (isUsSource) {
            setEuDbValue(valToSync);
            addLog(
              `[Postgres EU] Synced successfully! Reconciled regional state to $${valToSync}.`,
              'success'
            );
          } else {
            setUsDbValue(valToSync);
            addLog(
              `[Postgres US] Synced successfully! Reconciled regional state to $${valToSync}.`,
              'success'
            );
          }
        },
        'WAN_SYNC'
      );
    };
  };

  const handleReset = () => {
    packetsRef.current = [];
    setIsUsCrashed(false);
    setIsEuCrashed(false);
    setUsDbValue(100);
    setEuDbValue(100);
    setTotalRequests(0);
    setRoutedToUs(0);
    setRoutedToEu(0);
    setIsRunning(false);
    addLog('Active-Active Failover cluster state reset.', 'system');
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
          <div className="text-pink-400 font-bold uppercase tracking-wider text-[10px] mb-1">
            Active-Active Failover
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full inline-block" />
            <span className="text-slate-300">Active US-East Region (Writes/Reads)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-purple-400 font-bold">Active EU-West Region (Writes/Reads)</span>
          </div>
          <div className="flex items-center gap-2 text-rose-500 font-bold">
            {(isUsCrashed || isEuCrashed) && (
              <span>⚠️ Active-Active Failover Triggered! Re-routing...</span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[#0a0f1e] border-b md:border-b-0 md:border-l border-cyan-500/20 p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-black text-white tracking-tight mb-1 flex items-center gap-2">
          <Layers className="text-cyan-400" size={24} /> Active-Active Failover
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-cyan-500/70 uppercase font-black mb-4">
          CONCEPT: GEOGRAPHIC MULTI-MASTER FAILOVER
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard multi-region structures direct writes to a single region, lagging query speeds
          for foreign users. <strong>Active-Active Failover</strong> scales this by running fully
          active write-capable datacenters globally. An <strong>Anycast DNS Router</strong> directs
          traffic to the closest region. If a total regional crash occurs, the router immediately
          fails-over 100% of the load over the WAN to the active peer region.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-white mb-2 uppercase tracking-wide">
              1. Select Geo Routing
            </h4>
            <ClientTabs
              tabs={[
                { id: 'GEO_ROUTING', label: 'Geo-Routing Ingress' },
                { id: 'REGIONAL_FAILOVER', label: 'Regional Failover' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched scenario to: ${tab === 'GEO_ROUTING' ? 'Latency-Based Geo-Routing Ingress' : 'Total Regional Failure & Anycast DNS Failover'}.`,
                    'system'
                  );
                  handleReset();
                }
              }}
            />
          </div>

          {scenario === 'GEO_ROUTING' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-white uppercase tracking-wide">
                Latency-Based Anycast
              </h4>
              <p className="text-[11px] text-slate-400">
                Trigger writes as US or EU clients. The DNS Router maps traffic to the closest
                active Leader. Cross-WAN database replication keeps them synchronized
                asynchronously!
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => handleGeoTransaction('US')}
                  disabled={isRunning}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer disabled:opacity-50"
                >
                  Write from US Client
                </button>
                <button
                  onClick={() => handleGeoTransaction('EU')}
                  disabled={isRunning}
                  className="flex-1 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-bold py-1.5 rounded text-xs cursor-pointer disabled:opacity-50"
                >
                  Write from EU Client
                </button>
              </div>
            </div>
          )}

          {scenario === 'REGIONAL_FAILOVER' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wide">
                Disaster Recovery Failover
              </h4>
              <p className="text-[11px] text-slate-400 mb-2 leading-relaxed">
                Crash the US-East datacenter. Direct subsequent writes from US users. Notice the
                Anycast DNS router intercepts the outage and automatically fails-over US
                transactions to EU-West seamlessly!
              </p>

              <div className="bg-slate-950 p-2 rounded border border-slate-800 text-[10px] font-mono space-y-1 mb-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">US-East Region Status:</span>
                  <span
                    className={
                      isUsCrashed
                        ? 'text-red-500 font-bold animate-pulse'
                        : 'text-emerald-400 font-bold'
                    }
                  >
                    {isUsCrashed ? 'OFFLINE' : 'ACTIVE'}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 text-xs">
                <button
                  onClick={() => {
                    setIsUsCrashed((prev) => !prev);
                    addLog(
                      `[Gateway] US-East datacenter was brought ${!isUsCrashed ? 'OFFLINE' : 'ONLINE'}.`,
                      'system'
                    );
                  }}
                  className={`flex-1 font-mono text-[10px] py-1.5 rounded cursor-pointer border transition-colors ${
                    isUsCrashed
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {isUsCrashed ? 'Restore US Region' : 'Crash US Region'}
                </button>
                <button
                  onClick={() => handleGeoTransaction('US')}
                  disabled={isRunning}
                  className="flex-grow bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded text-xs cursor-pointer"
                >
                  Write from US Client
                </button>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
            <h4 className="font-bold text-xs text-white uppercase tracking-wide">
              Routing Metrics
            </h4>
            <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[10px] font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">US Datacenter Hits:</span>
                <span className="text-cyan-400 font-bold">{routedToUs} requests</span>
              </div>
              <div className="flex justify-between border-t border-slate-900 pt-1 mt-1">
                <span className="text-slate-500">EU Datacenter Hits:</span>
                <span className="text-purple-400 font-bold">{routedToEu} requests</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex gap-2">
            <button
              onClick={handleReset}
              className="w-full border border-slate-700 hover:bg-slate-800 text-slate-400 font-bold py-2 rounded text-xs transition-all cursor-pointer"
            >
              Reset Failover State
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
