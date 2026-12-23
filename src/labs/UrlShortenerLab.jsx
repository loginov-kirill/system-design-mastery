import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactFlow, { Background, Controls, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { SharedNodeTypes, SharedEdgeTypes } from '../components/flow';
import { ClientTabs, TerminalLog } from '../components/SharedUI';
import { usePacketSimulation } from '../hooks/usePacketSimulation';
import { Link2, Zap, RotateCcw, BarChart3, Search } from 'lucide-react';

const initialNodes = [
  {
    id: 'client',
    type: 'client',
    data: { label: 'Browser Client', status: 'Idle', color: '#0ea5e9' },
    position: { x: 40, y: 185 },
  },
  {
    id: 'lb',
    type: 'proxy',
    data: { label: 'Load Balancer', subLabel: 'Round-Robin', color: '#10b981', size: 92 },
    position: { x: 245, y: 185 },
  },
  {
    id: 'app-1',
    type: 'server',
    data: {
      label: 'API Node 01',
      subLabel: 'Base62 Encoder',
      load: 0,
      maxLoad: 10,
      color: '#3b82f6',
    },
    position: { x: 430, y: 65 },
  },
  {
    id: 'app-2',
    type: 'server',
    data: {
      label: 'API Node 02',
      subLabel: 'Base62 Encoder',
      load: 0,
      maxLoad: 10,
      color: '#3b82f6',
    },
    position: { x: 430, y: 295 },
  },
  {
    id: 'cache',
    type: 'cache',
    data: { label: 'Redis Cache', subLabel: 'Hot Redirects', color: '#6366f1' },
    position: { x: 675, y: 75 },
  },
  {
    id: 'db',
    type: 'db',
    data: { label: 'Primary DB', subLabel: 'PostgreSQL', color: '#f59e0b' },
    position: { x: 675, y: 305 },
  },
];

const initialEdges = [
  {
    id: 'e-c-lb',
    source: 'client',
    target: 'lb',
    type: 'packetEdge',
    data: { color: '#0ea5e9', packets: [] },
  },
  {
    id: 'e-lb-a1',
    source: 'lb',
    target: 'app-1',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
  {
    id: 'e-lb-a2',
    source: 'lb',
    target: 'app-2',
    type: 'packetEdge',
    data: { color: '#10b981', packets: [] },
  },
  {
    id: 'e-a1-cache',
    source: 'app-1',
    target: 'cache',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-a2-cache',
    source: 'app-2',
    target: 'cache',
    type: 'packetEdge',
    data: { color: '#6366f1', packets: [] },
  },
  {
    id: 'e-a1-db',
    source: 'app-1',
    target: 'db',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
  {
    id: 'e-a2-db',
    source: 'app-2',
    target: 'db',
    type: 'packetEdge',
    data: { color: '#f59e0b', packets: [] },
  },
];

const SHORT_SLUGS = ['ty3aX', 'k9Pq2', 'm7Vz1', 'r4Bn8'];

export default function UrlShortenerLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const { pushPacket, schedule, resetPackets } = usePacketSimulation(setEdges);

  const [cacheMode, setCacheMode] = useState('AUTO'); // 'AUTO' | 'FORCE_MISS'
  const [metrics, setMetrics] = useState({ urlsCreated: 0, cacheHits: 0, cacheMisses: 0 });
  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'URL Shortener ready. Create a Base62 short link or resolve an existing slug.',
      type: 'system',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const roundRobinRef = useRef(0);
  const cachedSlugsRef = useRef(new Set(['ty3aX']));
  const slugCounterRef = useRef(0);
  const logIdRef = useRef(0);

  const addLog = useCallback((text, type = 'system') => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs((prev) =>
      [{ id: `log-${logIdRef.current++}`, text, type, timestamp }, ...prev].slice(0, 40)
    );
  }, []);

  useEffect(() => {
    const drainInterval = setInterval(() => {
      setNodes((nds) => {
        const hasLoad = nds.some((n) => n.type === 'server' && n.data.load > 0);
        if (!hasLoad) return nds;
        return nds.map((node) =>
          node.type === 'server' && node.data.load > 0
            ? { ...node, data: { ...node.data, load: Math.max(0, node.data.load - 0.5) } }
            : node
        );
      });
    }, 250);
    return () => clearInterval(drainInterval);
  }, [setNodes]);

  const bumpServerLoad = useCallback(
    (appId, delta = 2) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === appId
            ? { ...n, data: { ...n.data, load: Math.min(10, (n.data.load || 0) + delta) } }
            : n
        )
      );
    },
    [setNodes]
  );

  const updateNodeStatus = useCallback(
    (id, fields) => {
      setNodes((nds) =>
        nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...fields } } : n))
      );
    },
    [setNodes]
  );

  const triggerShorten = () => {
    const idx = roundRobinRef.current++;
    const isFirstNode = idx % 2 === 0;
    const appId = isFirstNode ? 'app-1' : 'app-2';
    const lbEdge = isFirstNode ? 'e-lb-a1' : 'e-lb-a2';
    const dbEdge = isFirstNode ? 'e-a1-db' : 'e-a2-db';
    const cacheEdge = isFirstNode ? 'e-a1-cache' : 'e-a2-cache';
    const slug = SHORT_SLUGS[slugCounterRef.current++ % SHORT_SLUGS.length];

    updateNodeStatus('client', { status: `POST /shorten` });
    addLog(`Client dispatched POST /api/v1/shorten -> generating Base62 key "${slug}".`, 'write');

    pushPacket({
      edgeId: 'e-c-lb',
      speed: 0.025,
      color: '#0ea5e9',
      label: 'POST /shorten',
      onComplete: () => {
        pushPacket({
          edgeId: lbEdge,
          speed: 0.028,
          color: '#10b981',
          label: 'Route',
          onComplete: () => {
            bumpServerLoad(appId, 3);
            pushPacket({
              edgeId: dbEdge,
              speed: 0.026,
              color: '#f59e0b',
              label: `INSERT ${slug}`,
              onComplete: () => {
                cachedSlugsRef.current.add(slug);
                setMetrics((m) => ({ ...m, urlsCreated: m.urlsCreated + 1 }));
                updateNodeStatus('db', { subLabel: `Stored /${slug}` });
                addLog(
                  `PostgreSQL persisted mapping for /${slug} and warmed Redis cache.`,
                  'success'
                );

                pushPacket({
                  edgeId: cacheEdge,
                  speed: 0.03,
                  color: '#6366f1',
                  label: `SET ${slug}`,
                });

                schedule(() => {
                  pushPacket({
                    edgeId: lbEdge,
                    reverse: true,
                    speed: 0.03,
                    color: '#10b981',
                    label: '201',
                    onComplete: () => {
                      pushPacket({
                        edgeId: 'e-c-lb',
                        reverse: true,
                        speed: 0.03,
                        color: '#10b981',
                        label: `/${slug}`,
                        onComplete: () => {
                          updateNodeStatus('client', { status: `201: /${slug}` });
                        },
                      });
                    },
                  });
                }, 150);
              },
            });
          },
        });
      },
    });
  };

  const triggerResolve = () => {
    const idx = roundRobinRef.current++;
    const isFirstNode = idx % 2 === 0;
    const appId = isFirstNode ? 'app-1' : 'app-2';
    const lbEdge = isFirstNode ? 'e-lb-a1' : 'e-lb-a2';
    const cacheEdge = isFirstNode ? 'e-a1-cache' : 'e-a2-cache';
    const dbEdge = isFirstNode ? 'e-a1-db' : 'e-a2-db';
    const slug = 'ty3aX';
    const isCacheHit = cacheMode === 'AUTO' && cachedSlugsRef.current.has(slug);

    updateNodeStatus('client', { status: `GET /${slug}` });
    addLog(`Client requested redirect GET /${slug}. Checking Redis read-aside cache...`, 'read');

    pushPacket({
      edgeId: 'e-c-lb',
      speed: 0.025,
      color: '#0ea5e9',
      label: `GET /${slug}`,
      onComplete: () => {
        pushPacket({
          edgeId: lbEdge,
          speed: 0.028,
          color: '#10b981',
          label: `GET /${slug}`,
          onComplete: () => {
            bumpServerLoad(appId, 2);
            pushPacket({
              edgeId: cacheEdge,
              speed: 0.028,
              color: '#6366f1',
              label: `GET ${slug}`,
              onComplete: () => {
                if (isCacheHit) {
                  setMetrics((m) => ({ ...m, cacheHits: m.cacheHits + 1 }));
                  updateNodeStatus('cache', { subLabel: `HIT /${slug} (1ms)` });
                  addLog(
                    `Redis CACHE HIT for /${slug} in 1.2ms. Returning HTTP 301 Redirect.`,
                    'success'
                  );

                  pushPacket({
                    edgeId: cacheEdge,
                    reverse: true,
                    speed: 0.03,
                    color: '#10b981',
                    label: 'HIT',
                    onComplete: () => {
                      pushPacket({
                        edgeId: lbEdge,
                        reverse: true,
                        speed: 0.03,
                        color: '#10b981',
                        label: '301',
                        onComplete: () => {
                          pushPacket({
                            edgeId: 'e-c-lb',
                            reverse: true,
                            speed: 0.03,
                            color: '#10b981',
                            label: '301 Redirect',
                            onComplete: () => {
                              updateNodeStatus('client', { status: '301 Redirect (1ms)' });
                            },
                          });
                        },
                      });
                    },
                  });
                } else {
                  setMetrics((m) => ({ ...m, cacheMisses: m.cacheMisses + 1 }));
                  updateNodeStatus('cache', { subLabel: `MISS /${slug}` });
                  addLog(
                    `Redis CACHE MISS for /${slug}. Falling back to PostgreSQL primary.`,
                    'error'
                  );

                  pushPacket({
                    edgeId: cacheEdge,
                    reverse: true,
                    speed: 0.03,
                    color: '#ef4444',
                    isError: true,
                    label: 'MISS',
                    onComplete: () => {
                      pushPacket({
                        edgeId: dbEdge,
                        speed: 0.026,
                        color: '#f59e0b',
                        label: `SELECT ${slug}`,
                        onComplete: () => {
                          cachedSlugsRef.current.add(slug);
                          addLog(
                            `PostgreSQL resolved /${slug} (18ms). Backfilling Redis TTL and returning 301.`,
                            'replicate'
                          );
                          pushPacket({
                            edgeId: cacheEdge,
                            speed: 0.03,
                            color: '#6366f1',
                            label: 'Backfill',
                          });
                          pushPacket({
                            edgeId: dbEdge,
                            reverse: true,
                            speed: 0.028,
                            color: '#10b981',
                            label: 'Row OK',
                            onComplete: () => {
                              pushPacket({
                                edgeId: lbEdge,
                                reverse: true,
                                speed: 0.03,
                                color: '#10b981',
                                label: '301',
                                onComplete: () => {
                                  pushPacket({
                                    edgeId: 'e-c-lb',
                                    reverse: true,
                                    speed: 0.03,
                                    color: '#10b981',
                                    label: '301 Redirect',
                                    onComplete: () => {
                                      updateNodeStatus('client', { status: '301 Redirect (18ms)' });
                                    },
                                  });
                                },
                              });
                            },
                          });
                        },
                      });
                    },
                  });
                }
              },
            });
          },
        });
      },
    });
  };

  const handleReset = () => {
    resetPackets();
    cachedSlugsRef.current = new Set(['ty3aX']);
    setMetrics({ urlsCreated: 0, cacheHits: 0, cacheMisses: 0 });
    setNodes(initialNodes);
    setEdges(initialEdges);
    addLog('Reset URL Shortener topology, counters, and cache state.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
      {/* 1. Interactive Architecture Canvas */}
      <div className="relative order-2 md:order-1 h-[42vh] shrink-0 md:flex-1 md:h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={SharedNodeTypes}
          edgeTypes={SharedEdgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          className="sb-canvas"
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* 2. Educational & Simulation Control Panel */}
      <div className="w-full md:w-[430px] lg:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h1 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <Link2 className="text-[var(--sb-accent-ink)]" size={22} />
          <span>URL Shortener</span>
        </h1>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CASE STUDY: READ-HEAVY BASE62 REDIRECTION
        </p>

        <p className="text-xs text-[var(--sb-ink-secondary)] mb-5 leading-relaxed">
          Production URL shorteners serve a <strong>100:1 read-to-write ratio</strong>. Stateless
          API nodes encode unique 64-bit IDs into compact <strong>Base62</strong> keys, persist
          mappings to PostgreSQL, and absorb viral redirect spikes through a read-aside{' '}
          <strong>Redis Cache</strong>.
        </p>

        {/* Run controls sit right under the intro so they are on screen without scrolling, phones included */}
        <div className="grid grid-cols-2 gap-2 mb-5">
          <button
            type="button"
            onClick={triggerShorten}
            className="sb-btn-primary py-2.5 px-3 rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Zap size={13} />
            <span>Create Short URL</span>
          </button>
          <button
            type="button"
            onClick={triggerResolve}
            className="sb-btn-secondary py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Resolve URL</span>
          </button>
        </div>

        {/* Cache Resolution Scenario */}
        <div className="bg-[var(--sb-surface)] border border-[var(--sb-border)] rounded-xl p-4 space-y-3.5 mb-5">
          <div className="text-[11px] font-semibold text-[var(--sb-ink)] uppercase tracking-wider font-mono flex items-center gap-1.5">
            <Search size={13} className="text-[var(--sb-accent-ink)]" />
            <span>Cache Lookup Mode</span>
          </div>

          <ClientTabs
            tabs={[
              { id: 'AUTO', label: 'Warm Cache (Hit)' },
              { id: 'FORCE_MISS', label: 'Cold Cache (DB Fallback)' },
            ]}
            activeTab={cacheMode}
            onTabChange={(id) => {
              setCacheMode(id);
              if (id === 'FORCE_MISS') {
                cachedSlugsRef.current.delete('ty3aX');
              } else {
                cachedSlugsRef.current.add('ty3aX');
              }
            }}
          />
        </div>

        {/* Live Telemetry Counters */}
        <div className="bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] rounded-lg p-3.5 mb-5 font-mono">
          <div className="text-[var(--sb-ink-muted)] font-semibold text-[10px] uppercase tracking-wider border-b border-[var(--sb-border)] pb-2 mb-3 flex items-center gap-1.5">
            <BarChart3 size={13} className="text-[var(--sb-accent-ink)]" />
            <span>Live Throughput Telemetry</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-[var(--sb-surface)] border border-[var(--sb-border)] rounded-md py-2 px-1">
              <div className="text-[9.5px] text-[var(--sb-ink-muted)]">URLS CREATED</div>
              <div className="text-base font-semibold text-[var(--sb-accent-ink)] mt-0.5">
                {metrics.urlsCreated}
              </div>
            </div>
            <div className="bg-[var(--sb-surface)] border border-[var(--sb-border)] rounded-md py-2 px-1">
              <div className="text-[9.5px] text-[var(--sb-ink-muted)]">CACHE HITS</div>
              <div className="text-base font-semibold text-emerald-500 mt-0.5">
                {metrics.cacheHits}
              </div>
            </div>
            <div className="bg-[var(--sb-surface)] border border-[var(--sb-border)] rounded-md py-2 px-1">
              <div className="text-[9.5px] text-[var(--sb-ink-muted)]">CACHE MISSES</div>
              <div className="text-base font-semibold text-rose-500 mt-0.5">
                {metrics.cacheMisses}
              </div>
            </div>
          </div>
        </div>

        {/* Event Trace */}
        <div className="mb-4">
          <TerminalLog logs={logs} onClear={() => setLogs([])} maxH="h-36" />
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="mt-auto w-full sb-btn-secondary py-2 rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw size={13} />
          <span>Reset Simulator</span>
        </button>
      </div>
    </div>
  );
}
