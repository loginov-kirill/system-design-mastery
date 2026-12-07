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
  LayoutGrid,
  CpuIcon,
  CheckSquare,
} from 'lucide-react';

export default function MicroFrontendsLab() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Active scenario/tab: 'RUNTIME_FEDERATION' | 'BUILD_TIME_NPM' | 'SERVER_SIDE_SSI'
  const [scenario, setScenario] = useState('RUNTIME_FEDERATION');
  const [isRunning, setIsRunning] = useState(false);

  // Configuration States
  const [isUpdatingMicroApp, setIsUpdatingMicroApp] = useState(false);
  const [checkoutVersion, setCheckoutVersion] = useState('v1.0.0');
  const [compositionState, setCompositionState] = useState('idle'); // 'idle' | 'fetching' | 'assembled'

  // Counters
  const [shellBuildCount, setShellBuildCount] = useState(1);
  const [totalDeploys, setTotalDeploys] = useState(1);

  const [logs, setLogs] = useState([
    {
      id: 'init',
      text: 'Micro-Frontends Composition Lab active. Host container waiting for composition triggers.',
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
    const isRtf = scenario === 'RUNTIME_FEDERATION';
    const isSsi = scenario === 'SERVER_SIDE_SSI';

    const layoutNodes = [
      {
        id: 'client_browser',
        type: 'client',
        data: {
          label: 'Web Browser Client',
          subLabel: 'User loading screen',
          color: '#22d3ee',
          isInteractive: true,
        },
        position: { x: 30, y: 190 },
      },
      {
        id: 'shell_app',
        type: 'server',
        data: {
          label: isSsi ? 'Nginx Gateway (SSI)' : 'Host Shell Container',
          subLabel: isSsi ? 'Injects edge blocks' : `Shell Version: v${shellBuildCount}.0.0`,
          color: '#a855f7',
          isInteractive: true,
        },
        position: { x: 260, y: 190 },
      },
      // Micro apps
      {
        id: 'nav_micro',
        type: 'service',
        data: {
          label: 'HeaderApp (Nav)',
          subLabel: isSsi ? 'Returns HTML fragment' : 'Remote Javascript Bundle',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 50 },
      },
      {
        id: 'catalog_micro',
        type: 'service',
        data: {
          label: 'CatalogApp',
          subLabel: isSsi ? 'Returns HTML fragment' : 'Remote Javascript Bundle',
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 190 },
      },
      {
        id: 'checkout_micro',
        type: 'service',
        data: {
          label: 'CheckoutApp',
          subLabel: isSsi ? 'Returns HTML fragment' : `Version: ${checkoutVersion}`,
          color: '#3b82f6',
          isInteractive: true,
        },
        position: { x: 550, y: 330 },
      },
    ];

    if (isRtf) {
      layoutNodes.push({
        id: 'cdn_registry',
        type: 'proxy',
        data: {
          label: 'S3 CDN / Unpkg Registry',
          subLabel: 'Hosts federated remotelEntry.js',
          color: '#10b981',
          size: 95,
          isInteractive: true,
        },
        position: { x: 810, y: 190 },
      });
    }

    const layoutEdges = [
      {
        id: 'e-client-shell',
        source: 'client_browser',
        target: 'shell_app',
        type: 'packetEdge',
        style: { stroke: '#22d3ee' },
        data: { color: '#22d3ee', packets: [] },
      },

      {
        id: 'e-shell-nav',
        source: 'shell_app',
        target: 'nav_micro',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-shell-catalog',
        source: 'shell_app',
        target: 'catalog_micro',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
      {
        id: 'e-shell-checkout',
        source: 'shell_app',
        target: 'checkout_micro',
        type: 'packetEdge',
        style: { stroke: '#3b82f6' },
        data: { color: '#3b82f6', packets: [] },
      },
    ];

    if (isRtf) {
      layoutEdges.push(
        {
          id: 'e-cdn-nav',
          source: 'cdn_registry',
          target: 'nav_micro',
          type: 'packetEdge',
          style: { stroke: '#10b981', strokeDasharray: '3 3' },
          data: { color: '#10b981', packets: [] },
        },
        {
          id: 'e-cdn-catalog',
          source: 'cdn_registry',
          target: 'catalog_micro',
          type: 'packetEdge',
          style: { stroke: '#10b981', strokeDasharray: '3 3' },
          data: { color: '#10b981', packets: [] },
        },
        {
          id: 'e-cdn-checkout',
          source: 'cdn_registry',
          target: 'checkout_micro',
          type: 'packetEdge',
          style: { stroke: '#10b981', strokeDasharray: '3 3' },
          data: { color: '#10b981', packets: [] },
        }
      );
    }

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [scenario, checkoutVersion, shellBuildCount, setNodes, setEdges]);

  // Handle Microfrontend composition
  const handleComposeFrontends = () => {
    if (isRunning) return;
    setIsRunning(true);
    setCompositionState('fetching');

    addLog(`[Client] Initializing webpage query. Fetching Host container Shell...`, 'read');
    updateNodeData('client_browser', { subLabel: 'Requesting page...' });

    // Client -> Shell App
    pushPacket('e-client-shell', '#22d3ee', false, () => {
      addLog(`[Host Shell] Initialized. Analyzing composition strategy...`, 'system');

      if (scenario === 'RUNTIME_FEDERATION') {
        addLog(
          `[Module Federation] Asynchronously fetching chunk remoteEntry.js files from CDN...`,
          'system'
        );
        updateNodeData('shell_app', { subLabel: 'Resolving remotes dynamically...' });

        // Trigger remote entries downloads from CDN
        pushPacket('e-cdn-nav', '#10b981', true, () => {
          addLog(`[Module Federation] HeaderApp Remote successfully resolved.`, 'success');

          pushPacket('e-cdn-catalog', '#10b981', true, () => {
            addLog(`[Module Federation] CatalogApp Remote successfully resolved.`, 'success');

            pushPacket('e-cdn-checkout', '#10b981', true, () => {
              addLog(
                `[Module Federation] CheckoutApp (${checkoutVersion}) Remote resolved.`,
                'success'
              );
              assembleFederationOnClient();
            });
          });
        });
      } else if (scenario === 'BUILD_TIME_NPM') {
        addLog(
          `[Build-Time Composition] Resolving packaged dependencies in node_modules locally.`,
          'system'
        );
        updateNodeData('shell_app', { subLabel: 'Reading node_modules packages...' });

        // Direct concurrent queries to local mock module code
        pushPacket('e-shell-nav', '#3b82f6', false, () => {
          pushPacket('e-shell-catalog', '#3b82f6', false, () => {
            pushPacket('e-shell-checkout', '#3b82f6', false, () => {
              // Return all modules local
              pushPacket('e-shell-nav', '#3b82f6', true, () => {
                pushPacket('e-shell-catalog', '#3b82f6', true, () => {
                  pushPacket('e-shell-checkout', '#3b82f6', true, () => {
                    assembleNPMOnServer();
                  });
                });
              });
            });
          });
        });
      } else if (scenario === 'SERVER_SIDE_SSI') {
        addLog(
          `[Server-Side Includes] Nginx executing SSI sub-request fragment queries in parallel...`,
          'system'
        );
        updateNodeData('shell_app', { subLabel: 'Parsing index.html SSI blocks...' });

        // Concurrently call micro-app HTML fragment servers
        pushPacket('e-shell-nav', '#3b82f6', false, () => {
          addLog(`[HeaderApp Service] Rendered HTML fragment string back to Gateway.`, 'replicate');
          pushPacket('e-shell-nav', '#3b82f6', true);
        });

        pushPacket('e-shell-catalog', '#3b82f6', false, () => {
          addLog(
            `[CatalogApp Service] Rendered HTML fragment string back to Gateway.`,
            'replicate'
          );
          pushPacket('e-shell-catalog', '#3b82f6', true);
        });

        pushPacket('e-shell-checkout', '#3b82f6', false, () => {
          addLog(
            `[CheckoutApp Service] Rendered HTML fragment string back to Gateway.`,
            'replicate'
          );
          pushPacket('e-shell-checkout', '#3b82f6', true, () => {
            setTimeout(() => {
              addLog(
                '[Nginx Gateway] Assembling fragments: Injected Header, Catalog, and Checkout HTML blocks.',
                'success'
              );
              updateNodeData('shell_app', { subLabel: 'Streaming assembled index.html...' });

              // Send compiled HTML page stream to browser
              pushPacket(
                'e-client-shell',
                '#10b981',
                true,
                () => {
                  addLog(
                    '🎉 Success! Browser parsed and rendered pre-assembled Server-Side HTML page.',
                    'success'
                  );
                  updateNodeData('client_browser', { subLabel: 'Page Rendered (SSI)' });
                  updateNodeData('shell_app', { subLabel: 'Nginx Gateway (SSI)' });
                  setCompositionState('assembled');
                  setIsRunning(false);
                },
                'HTML_STREAM'
              );
            }, 800);
          });
        });
      }
    });

    const assembleFederationOnClient = () => {
      updateNodeData('shell_app', { subLabel: 'Assembling remotes in-memory...' });

      setTimeout(() => {
        // Return completed dynamic module tree to browser
        pushPacket(
          'e-client-shell',
          '#10b981',
          true,
          () => {
            addLog(
              '🎉 Success! Host shell successfully composed all micro-apps at runtime in-memory.',
              'success'
            );
            updateNodeData('client_browser', { subLabel: 'Dynamic App Rendered!' });
            updateNodeData('shell_app', { subLabel: `Shell Version: v${shellBuildCount}.0.0` });
            setCompositionState('assembled');
            setIsRunning(false);
          },
          'REMOTES_READY'
        );
      }, 1000);
    };

    const assembleNPMOnServer = () => {
      setTimeout(() => {
        pushPacket(
          'e-client-shell',
          '#10b981',
          true,
          () => {
            addLog('🎉 Success! Browser rendered compiled static NPM monolith bundle.', 'success');
            updateNodeData('client_browser', { subLabel: 'Monolith Bundle Rendered' });
            setCompositionState('assembled');
            setIsRunning(false);
          },
          'STATIC_BUNDLE'
        );
      }, 800);
    };
  };

  // Deploy Hot-Fix to Checkout app
  const handleDeployHotFix = () => {
    if (isRunning || isUpdatingMicroApp) return;
    setIsUpdatingMicroApp(true);

    const nextVer = checkoutVersion === 'v1.0.0' ? 'v1.1.0' : 'v2.0.0';

    addLog(`[Checkout CI/CD] Rebuilding and transpiling CheckoutApp standalone module...`, 'write');

    setTimeout(() => {
      addLog(
        `[Checkout CI/CD] Module compiled. Uploading entry chunks to S3 CDN bucket...`,
        'system'
      );

      setTimeout(() => {
        setCheckoutVersion(nextVer);
        setTotalDeploys((prev) => prev + 1);
        addLog(
          `🎉 CheckoutApp successfully updated on CDN CDN registry to version: ${nextVer}! Shell and other micro-apps remained untouched.`,
          'success'
        );
        setIsUpdatingMicroApp(false);
      }, 1200);
    }, 1200);
  };

  // Re-build shell monolith (Needed for Build-Time composition)
  const handleRebuildShell = () => {
    if (isRunning || isUpdatingMicroApp) return;
    setIsUpdatingMicroApp(true);

    addLog(
      '[Host Shell CI/CD] Triggering full host re-compilation. Compiling Webpack bundle from npm dependencies...',
      'write'
    );

    setTimeout(() => {
      setShellBuildCount((prev) => prev + 1);
      setTotalDeploys((prev) => prev + 1);
      addLog(
        `🎉 Host shell rebuilt successfully to v${shellBuildCount + 1}.0.0. New production assets deployed to hosting provider.`,
        'success'
      );
      setIsUpdatingMicroApp(false);
    }, 2000);
  };

  const handleReset = () => {
    packetsRef.current = [];
    setCheckoutVersion('v1.0.0');
    setShellBuildCount(1);
    setTotalDeploys(1);
    setCompositionState('idle');
    setIsRunning(false);
    setIsUpdatingMicroApp(false);
    addLog('Micro-Frontends composition engine reset.', 'system');
  };

  return (
    <div className="w-full h-full flex-1 min-h-0 sb-canvas font-sans overflow-hidden relative flex flex-col md:flex-row">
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
          className="sb-canvas"
          nodesDraggable={true}
          zoomOnScroll={true}
          panOnDrag={true}
        >
          <Background gap={22} size={1.25} color="var(--sb-grid-dot)" />
        </ReactFlow>

        {/* Dynamic visual overlay */}
        <div className="absolute top-4 left-4 sb-hud-overlay border border-[var(--sb-border)] rounded p-3 text-xs space-y-1.5 z-10 font-mono">
          <div className="text-[var(--sb-accent-ink)] font-bold uppercase tracking-wider text-[10px] mb-1">
            Composition Diagnostics
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#a855f7] rounded-full inline-block animate-pulse" />
            <span className="text-slate-300 font-bold">Host Shell Container (Integrator)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full inline-block" />
            <span className="text-purple-400 font-bold">Micro-Apps (Independent Sub-systems)</span>
          </div>
          {scenario === 'RUNTIME_FEDERATION' && (
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block" />
              <span className="text-emerald-400">
                Asynchronous Module CDN registry (Warm Registry)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Educational Info Panel (Takes style of right sidebar in AI engineering pages) */}
      <div className="w-full md:w-[450px] bg-[var(--sb-panel)] border-b md:border-b-0 md:border-l border-[var(--sb-border)] p-6 flex flex-col order-1 md:order-2 z-10 flex-1 min-h-0 md:flex-none md:shrink-0 md:h-full overflow-y-auto custom-scrollbar [&>*]:shrink-0">
        <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight mb-1 flex items-center gap-2">
          <LayoutGrid className="text-[var(--sb-accent-ink)]" size={24} /> Micro-Frontends
        </h2>
        <p className="text-[10px] font-mono tracking-widest text-[var(--sb-ink-muted)] uppercase font-semibold mb-4">
          CONCEPT: FRONTEND MODULAR COMPOSITION PATTERNS
        </p>

        <p className="text-[12px] text-slate-400 mb-6 leading-relaxed">
          Standard web architectures use monolithic frontends, where a small edit in one feature
          requires rebuilding the entire client bundle. <strong>Micro-Frontends</strong> decompose
          frontends into autonomous, pluggable sub-apps, allowing individual features (like Shopping
          Carts or Catalog Details) to be developed, tested, and deployed in isolation.
        </p>

        {/* Control Section */}
        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] mb-2 uppercase tracking-wide">
              1. Composition Strategy
            </h4>
            <ClientTabs
              tabs={[
                { id: 'RUNTIME_FEDERATION', label: 'Module Federation' },
                { id: 'BUILD_TIME_NPM', label: 'Build-Time npm' },
                { id: 'SERVER_SIDE_SSI', label: 'Server-Side SSI' },
              ]}
              activeTab={scenario}
              onTabChange={(tab) => {
                if (!isRunning) {
                  setScenario(tab);
                  addLog(
                    `Switched composition strategy to: ${tab === 'RUNTIME_FEDERATION' ? 'Run-Time Webpack Module Federation' : tab === 'BUILD_TIME_NPM' ? 'Build-Time NPM Package Bundling' : 'Server-Side Edge Includes (SSI)'}.`,
                    'system'
                  );
                }
              }}
            />
          </div>

          {scenario === 'RUNTIME_FEDERATION' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Dynamic Module Federation
              </h4>
              <p className="text-[11px] text-slate-400">
                The host app queries isolated remoteEntry.js scripts from a CDN registry and
                executes them in-memory. Trigger a hot-fix to deploy changes instantly with zero
                host rebuilds!
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[11px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Checkout App Release:</span>
                  <span className="text-[var(--sb-accent-ink)] font-bold">{checkoutVersion}</span>
                </div>
                <div className="flex justify-between border-t border-slate-900 pt-1.5 mt-1">
                  <span className="text-slate-500">Total CI/CD Deploys:</span>
                  <span className="text-purple-400 font-bold">{totalDeploys} builds</span>
                </div>
              </div>

              <button
                onClick={handleDeployHotFix}
                disabled={isRunning || isUpdatingMicroApp}
                className="w-full sb-btn-primary py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={12} className={isUpdatingMicroApp ? 'animate-spin' : ''} /> Deploy
                Checkout Hot-Fix (v1.1.0)
              </button>
            </div>
          )}

          {scenario === 'BUILD_TIME_NPM' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-3">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Build-Time NPM Bundling
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Sub-apps are compiled as individual npm packages. A change in one sub-app requires
                re-building and re-deploying the entire monolithic Shell App container.
              </p>

              <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[11px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Host Container Release:</span>
                  <span className="text-purple-400 font-bold">v{shellBuildCount}.0.0</span>
                </div>
              </div>

              <button
                onClick={handleRebuildShell}
                disabled={isRunning || isUpdatingMicroApp}
                className="w-full border border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10 font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={12} className={isUpdatingMicroApp ? 'animate-spin' : ''} /> Trigger
                Shell Package Rebuild
              </button>
            </div>
          )}

          {scenario === 'SERVER_SIDE_SSI' && (
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-1">
              <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
                Server Edge SSI Integration
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed font-mono">
                An edge proxy (Nginx) intercepts request queries, polls fragments concurrently from
                individual server rendering pipelines, parses virtual placeholder tags, and returns
                a single fully assembled HTML string.
              </p>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2">
            <h4 className="font-bold text-xs text-[var(--sb-ink)] uppercase tracking-wide">
              2. Composition Simulation
            </h4>
            <div className="flex gap-2">
              <button
                onClick={handleComposeFrontends}
                disabled={isRunning || isUpdatingMicroApp}
                className="flex-1 sb-btn-primary py-2.5 rounded text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-all cursor-pointer"
              >
                <Send size={14} /> Compose & Render Page
              </button>
              <button
                onClick={handleReset}
                disabled={isRunning || isUpdatingMicroApp}
                className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-400 rounded text-xs transition-all cursor-pointer"
              >
                Reset
              </button>
            </div>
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
