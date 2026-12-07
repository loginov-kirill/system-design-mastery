import { useState, useRef, useCallback, useEffect } from 'react';
import { getComponentVisualMeta } from './whiteboardCatalog';

const MAX_IN_FLIGHT_PACKETS = 72;
const MAX_HOPS = 7;

export function findEntryNodes(nodes = [], edges = []) {
  const activeNodes = nodes.filter(
    (n) => n.type !== 'boundary' && n.type !== 'note' && !n.data?.isCrashed
  );
  if (activeNodes.length === 0) return [];

  const outCount = new Map();
  const inCount = new Map();
  activeNodes.forEach((n) => {
    outCount.set(n.id, 0);
    inCount.set(n.id, 0);
  });

  edges.forEach((e) => {
    if (outCount.has(e.source)) outCount.set(e.source, (outCount.get(e.source) || 0) + 1);
    if (inCount.has(e.target)) inCount.set(e.target, (inCount.get(e.target) || 0) + 1);
  });

  // 1. Prefer explicit client nodes that have outgoing edges
  const clients = activeNodes.filter((n) => n.type === 'client' && (outCount.get(n.id) || 0) > 0);
  if (clients.length > 0) return clients;

  // 2. Otherwise use root nodes (in-degree 0, out-degree > 0)
  const roots = activeNodes.filter(
    (n) => (inCount.get(n.id) || 0) === 0 && (outCount.get(n.id) || 0) > 0
  );
  if (roots.length > 0) return roots;

  // 3. Cyclic graph fallback: leftmost node with outgoing edges
  const withOutgoing = activeNodes
    .filter((n) => (outCount.get(n.id) || 0) > 0)
    .sort((a, b) => a.position.x - b.position.x);
  return withOutgoing.length > 0 ? [withOutgoing[0]] : [];
}

export function useWhiteboardSimulation({ nodes, edges, setNodes, setEdges }) {
  const [isLiveRunning, setIsLiveRunning] = useState(false);
  const [isBurstActive, setIsBurstActive] = useState(false);
  const [trafficRate, setTrafficRate] = useState(2); // 1 = Low, 2 = Normal, 4 = Spike
  const [metrics, setMetrics] = useState({
    inFlight: 0,
    reqPerSec: 0,
    avgLatencyMs: 0,
    errorRatePct: 0,
    delivered: 0,
    errors: 0,
    failoverActive: false,
    lastIncident: null,
  });

  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);
  useEffect(() => {
    edgesRef.current = edges;
  }, [edges]);

  const packetsRef = useRef([]);
  const packetSeqRef = useRef(1);
  const rafRef = useRef(null);
  const stepFrameRef = useRef(null);
  const liveIntervalRef = useRef(null);

  const rrCounterRef = useRef(new Map());
  const cacheCounterRef = useRef(new Map());
  const simLoadRef = useRef(new Map());
  const activeUntilRef = useRef(new Map());
  const lastFrameTsRef = useRef(0);
  const lastUiSyncTsRef = useRef(0);

  const statsRef = useRef({
    delivered: 0,
    errors: 0,
    recentTimestamps: [],
    recentLatencies: [],
    failoverUntil: 0,
    lastIncident: null,
  });

  const ensureLoop = useCallback(() => {
    if (rafRef.current == null && stepFrameRef.current) {
      lastFrameTsRef.current = performance.now();
      rafRef.current = requestAnimationFrame(stepFrameRef.current);
    }
  }, []);

  const spawnOnEdge = useCallback((edge, opts = {}) => {
    if (!edge || packetsRef.current.length >= MAX_IN_FLIGHT_PACKETS) return;
    packetsRef.current.push({
      id: packetSeqRef.current++,
      edgeId: edge.id,
      sourceId: edge.source,
      targetId: edge.target,
      progress: 0,
      speed: opts.speed || (opts.reverse ? 0.024 : 0.017),
      reverse: Boolean(opts.reverse),
      isError: Boolean(opts.isError),
      type: opts.type || 'request',
      color: opts.color || edge.data?.color || edge.style?.stroke || '#3b82f6',
      label: opts.label !== undefined ? opts.label : edge.data?.label || '',
      hop: opts.hop || 0,
      startedAt: opts.startedAt || performance.now(),
      visited: opts.visited || [edge.source],
    });
  }, []);

  const emitFromNode = useCallback(
    (sourceNodeId, hop = 0, visitedList = [], startedAt = performance.now()) => {
      if (hop >= MAX_HOPS) return false;
      const curNodes = nodesRef.current;
      const curEdges = edgesRef.current;
      const nodeMap = new Map(curNodes.map((n) => [n.id, n]));
      const sourceNode = nodeMap.get(sourceNodeId);
      if (!sourceNode || sourceNode.data?.isCrashed) return false;

      const outEdges = curEdges.filter((e) => e.source === sourceNodeId);
      if (outEdges.length === 0) return false;

      const meta = getComponentVisualMeta(sourceNode.type, sourceNode.data);
      const nextVisited = [...visitedList, sourceNodeId];

      // Load Balancer / Gateway with Round-Robin & Automatic Healthy Failover
      if (sourceNode.type === 'loadBalancer' || (meta.isCircular && outEdges.length > 1)) {
        const healthyEdges = outEdges.filter((e) => !nodeMap.get(e.target)?.data?.isCrashed);
        if (healthyEdges.length > 0 && healthyEdges.length < outEdges.length) {
          statsRef.current.failoverUntil = performance.now() + 3500;
        }
        const pool = healthyEdges.length > 0 ? healthyEdges : outEdges;
        const rr = rrCounterRef.current.get(sourceNodeId) || 0;
        rrCounterRef.current.set(sourceNodeId, rr + 1);
        const chosenEdge = pool[rr % pool.length];
        spawnOnEdge(chosenEdge, {
          hop,
          startedAt,
          visited: nextVisited,
        });
        return true;
      }

      // Standard fan-out (avoid immediate cycle bounce when alternatives exist)
      const nonCycle = outEdges.filter((e) => !visitedList.includes(e.target));
      const targets = nonCycle.length > 0 ? nonCycle : hop === 0 ? outEdges : [];

      targets.forEach((edge) => {
        const isWrite =
          /write|commit|insert|sync|post/i.test(edge.data?.label || '') ||
          nodeMap.get(edge.target)?.type === 'leaderDb';
        spawnOnEdge(edge, {
          hop,
          startedAt,
          visited: nextVisited,
          type: isWrite ? 'write' : 'request',
        });
      });

      return targets.length > 0;
    },
    [spawnOnEdge]
  );

  const handleArrival = useCallback(
    (pkt, now) => {
      const curNodes = nodesRef.current;
      const curEdges = edgesRef.current;
      const nodeMap = new Map(curNodes.map((n) => [n.id, n]));
      const edge = curEdges.find((e) => e.id === pkt.edgeId);

      // Reverse response/error packet finished returning to caller
      if (pkt.reverse) {
        return;
      }

      const targetNode = nodeMap.get(pkt.targetId);
      if (!targetNode) return;

      // 1. Target is OFFLINE / CRASHED -> bounce 503 Error back!
      if (targetNode.data?.isCrashed) {
        statsRef.current.errors += 1;
        statsRef.current.recentTimestamps.push(now);
        statsRef.current.lastIncident = {
          nodeId: targetNode.id,
          label: targetNode.data?.label || targetNode.type,
          code: '503 Offline',
          ts: now,
        };
        if (edge) {
          spawnOnEdge(edge, {
            reverse: true,
            isError: true,
            type: 'error',
            color: '#ef4444',
            label: '503 ERR',
            speed: 0.025,
          });
        }
        return;
      }

      // Mark target active & increment dynamic load
      activeUntilRef.current.set(targetNode.id, now + 380);
      const maxLoad = Number(targetNode.data?.maxLoad) || 0;
      const prevSim = simLoadRef.current.get(targetNode.id) || 0;
      const nextSim = Math.min(prevSim + (maxLoad > 20 ? 8 : 1.45), Math.max(maxLoad, 12));
      simLoadRef.current.set(targetNode.id, nextSim);

      // 2. Check overload saturation (shed excess requests with 429)
      if (maxLoad > 0 && (Number(targetNode.data?.load) || 0) + nextSim > maxLoad * 1.05) {
        if (pkt.id % 3 === 0) {
          statsRef.current.errors += 1;
          statsRef.current.recentTimestamps.push(now);
          statsRef.current.lastIncident = {
            nodeId: targetNode.id,
            label: targetNode.data?.label || targetNode.type,
            code: '429 Saturated',
            ts: now,
          };
          if (edge) {
            spawnOnEdge(edge, {
              reverse: true,
              isError: true,
              type: 'error',
              color: '#ef4444',
              label: '429 BUSY',
              speed: 0.026,
            });
          }
          return;
        }
      }

      // 3. Cache / CDN Hit vs Miss Logic
      if (targetNode.type === 'cache' || targetNode.type === 'cdn') {
        const hitPct = Number(targetNode.data?.cacheHitRate ?? 65);
        const cnt = (cacheCounterRef.current.get(targetNode.id) || 0) + 1;
        cacheCounterRef.current.set(targetNode.id, cnt);
        const isHit = (cnt * 37) % 100 < hitPct;
        const hasDownstream = curEdges.some((e) => e.source === targetNode.id);

        if (isHit || !hasDownstream) {
          statsRef.current.delivered += 1;
          statsRef.current.recentTimestamps.push(now);
          statsRef.current.recentLatencies.push(Math.max(4, Math.round(8 + pkt.hop * 6)));
          if (edge) {
            spawnOnEdge(edge, {
              reverse: true,
              type: 'response',
              color: '#10b981',
              label: isHit ? 'HIT' : '200 OK',
              speed: 0.028,
            });
          }
          return;
        }
      }

      // 4. Forward causally to downstream tier, or complete trace at terminal node
      const forwarded = emitFromNode(targetNode.id, pkt.hop + 1, pkt.visited || [], pkt.startedAt);

      if (!forwarded) {
        statsRef.current.delivered += 1;
        statsRef.current.recentTimestamps.push(now);
        const lagPenalty = Number(targetNode.data?.lag || 0) * 12;
        const simulatedMs = Math.round(18 + (pkt.hop + 1) * 16 + lagPenalty);
        statsRef.current.recentLatencies.push(simulatedMs);

        if (edge && edge.data?.lineStyle !== 'dashed') {
          spawnOnEdge(edge, {
            reverse: true,
            type: 'response',
            color: '#10b981',
            label: '200 OK',
            speed: 0.026,
          });
        }
      }
    },
    [emitFromNode, spawnOnEdge]
  );

  useEffect(() => {
    stepFrameRef.current = (now) => {
      const dtSec = Math.min(Math.max((now - (lastFrameTsRef.current || now)) / 1000, 0.008), 0.08);
      lastFrameTsRef.current = now;

      const currentPackets = packetsRef.current;
      const survivors = [];
      const arrived = [];

      for (let i = 0; i < currentPackets.length; i++) {
        const p = currentPackets[i];
        p.progress += (p.speed || 0.018) * (dtSec * 60);
        if (p.progress >= 1) {
          arrived.push(p);
        } else {
          survivors.push(p);
        }
      }

      packetsRef.current = survivors;

      // Process arrivals outside any React setState updater!
      for (let i = 0; i < arrived.length; i++) {
        handleArrival(arrived[i], now);
      }

      // Decay dynamic simLoad smoothly
      let hasActiveNodeState = false;
      simLoadRef.current.forEach((val, nodeId) => {
        const decayed = Math.max(0, val - dtSec * 2.1);
        if (decayed <= 0.04) {
          simLoadRef.current.delete(nodeId);
        } else {
          simLoadRef.current.set(nodeId, decayed);
          hasActiveNodeState = true;
        }
      });

      activeUntilRef.current.forEach((untilTs, nodeId) => {
        if (now >= untilTs) {
          activeUntilRef.current.delete(nodeId);
        } else {
          hasActiveNodeState = true;
        }
      });

      const finalPackets = packetsRef.current;
      const byEdge = new Map();
      for (let i = 0; i < finalPackets.length; i++) {
        const p = finalPackets[i];
        if (!byEdge.has(p.edgeId)) byEdge.set(p.edgeId, []);
        byEdge.get(p.edgeId).push({ ...p });
      }

      setEdges((eds) =>
        eds.map((edge) => {
          const nextPkts = byEdge.get(edge.id) || [];
          const prevLen = edge.data?.packets?.length || 0;
          if (nextPkts.length === 0 && prevLen === 0) return edge;
          return {
            ...edge,
            data: { ...edge.data, packets: nextPkts },
          };
        })
      );

      // Sync node visual simLoad / activePulse + HUD telemetry at ~6Hz
      if (
        now - lastUiSyncTsRef.current >= 160 ||
        (finalPackets.length === 0 && !hasActiveNodeState)
      ) {
        lastUiSyncTsRef.current = now;

        setNodes((nds) =>
          nds.map((n) => {
            const simVal = Number((simLoadRef.current.get(n.id) || 0).toFixed(2));
            const pulse = activeUntilRef.current.has(n.id);
            if ((n.data?.simLoad || 0) === simVal && Boolean(n.data?.activePulse) === pulse) {
              return n;
            }
            return {
              ...n,
              data: {
                ...n.data,
                simLoad: simVal,
                activePulse: pulse,
              },
            };
          })
        );

        const cutoff = now - 3000;
        statsRef.current.recentTimestamps = statsRef.current.recentTimestamps.filter(
          (ts) => ts >= cutoff
        );
        if (statsRef.current.recentLatencies.length > 24) {
          statsRef.current.recentLatencies = statsRef.current.recentLatencies.slice(-24);
        }
        const lats = statsRef.current.recentLatencies;
        const avgLat =
          lats.length > 0 ? Math.round(lats.reduce((a, b) => a + b, 0) / lats.length) : 0;
        const totalOps = statsRef.current.delivered + statsRef.current.errors;
        const errPct = totalOps > 0 ? Math.round((statsRef.current.errors / totalOps) * 100) : 0;

        setMetrics({
          inFlight: finalPackets.length,
          reqPerSec: Number((statsRef.current.recentTimestamps.length / 3).toFixed(1)),
          avgLatencyMs: avgLat,
          errorRatePct: errPct,
          delivered: statsRef.current.delivered,
          errors: statsRef.current.errors,
          failoverActive: now < statsRef.current.failoverUntil,
          lastIncident: statsRef.current.lastIncident,
        });
      }

      if (packetsRef.current.length > 0 || hasActiveNodeState) {
        rafRef.current = requestAnimationFrame(stepFrameRef.current);
      } else {
        rafRef.current = null;
        setIsBurstActive(false);
      }
    };
  }, [handleArrival, setEdges, setNodes]);

  const injectFromNode = useCallback(
    (nodeId) => {
      if (!nodeId) return false;
      const now = performance.now();
      activeUntilRef.current.set(nodeId, now + 350);
      const emitted = emitFromNode(nodeId, 0, [], now);
      if (emitted) {
        setIsBurstActive(true);
        ensureLoop();
      }
      return emitted;
    },
    [emitFromNode, ensureLoop]
  );

  const triggerBurst = useCallback(() => {
    const curNodes = nodesRef.current;
    const curEdges = edgesRef.current;
    if (curEdges.length === 0) return;

    const entries = findEntryNodes(curNodes, curEdges);
    const now = performance.now();
    let anyEmitted = false;

    if (entries.length > 0) {
      entries.forEach((entry) => {
        activeUntilRef.current.set(entry.id, now + 350);
        if (emitFromNode(entry.id, 0, [], now)) {
          anyEmitted = true;
        }
      });
    }

    // Fallback: if all entry nodes are offline, fire on first edge so user sees 503 / movement
    if (!anyEmitted && curEdges.length > 0) {
      spawnOnEdge(curEdges[0], { hop: 0, startedAt: now });
      anyEmitted = true;
    }

    if (anyEmitted) {
      setIsBurstActive(true);
      ensureLoop();
    }
  }, [emitFromNode, ensureLoop, spawnOnEdge]);

  // Manage continuous Live Traffic interval
  useEffect(() => {
    if (!isLiveRunning) {
      if (liveIntervalRef.current) {
        clearInterval(liveIntervalRef.current);
        liveIntervalRef.current = null;
      }
      return undefined;
    }

    const intervalMs = trafficRate >= 4 ? 280 : trafficRate >= 2 ? 620 : 1100;
    liveIntervalRef.current = setInterval(() => {
      if (edgesRef.current.length === 0) return;
      const entries = findEntryNodes(nodesRef.current, edgesRef.current);
      const now = performance.now();
      entries.forEach((entry) => {
        activeUntilRef.current.set(entry.id, now + 320);
        emitFromNode(entry.id, 0, [], now);
      });
      ensureLoop();
    }, intervalMs);

    return () => {
      if (liveIntervalRef.current) {
        clearInterval(liveIntervalRef.current);
        liveIntervalRef.current = null;
      }
    };
  }, [isLiveRunning, trafficRate, emitFromNode, ensureLoop]);

  const toggleLiveStream = useCallback(() => {
    setIsLiveRunning((prev) => {
      const next = !prev;
      if (next) {
        // Kick off first wave immediately
        setTimeout(() => triggerBurst(), 0);
      }
      return next;
    });
  }, [triggerBurst]);

  const stopAndClearPackets = useCallback(() => {
    setIsLiveRunning(false);
    setIsBurstActive(false);
    if (liveIntervalRef.current) {
      clearInterval(liveIntervalRef.current);
      liveIntervalRef.current = null;
    }
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    packetsRef.current = [];
    simLoadRef.current.clear();
    activeUntilRef.current.clear();
    statsRef.current = {
      delivered: 0,
      errors: 0,
      recentTimestamps: [],
      recentLatencies: [],
      failoverUntil: 0,
      lastIncident: null,
    };
    setMetrics({
      inFlight: 0,
      reqPerSec: 0,
      avgLatencyMs: 0,
      errorRatePct: 0,
      delivered: 0,
      errors: 0,
      failoverActive: false,
      lastIncident: null,
    });
  }, []);

  useEffect(() => {
    return () => {
      if (liveIntervalRef.current) clearInterval(liveIntervalRef.current);
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return {
    isLiveRunning,
    isSimulating: isLiveRunning || isBurstActive,
    trafficRate,
    setTrafficRate,
    metrics,
    triggerBurst,
    toggleLiveStream,
    injectFromNode,
    stopAndClearPackets,
  };
}
