import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * On-demand packet animation engine for ReactFlow labs.
 * - Starts requestAnimationFrame ONLY when packets are active (0% idle CPU).
 * - Supports pause/resume and playback speed multiplier (0.5x, 1x, 2x).
 * - Tracks and automatically cleans up scheduled timeouts on reset or unmount.
 */
export function usePacketSimulation(setEdges) {
  const packetsRef = useRef([]);
  const rafRef = useRef(null);
  const timersRef = useRef(new Set());
  const packetIdRef = useRef(0);
  const pausedRef = useRef(false);
  const speedRef = useRef(1);

  const [isPaused, setIsPausedState] = useState(false);
  const [speedMultiplier, setSpeedMultiplierState] = useState(1);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current.clear();
  }, []);

  const schedule = useCallback((fn, delayMs) => {
    const adjusted = Math.max(50, Math.round(delayMs / speedRef.current));
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, adjusted);
    timersRef.current.add(id);
    return id;
  }, []);

  const stepFrame = useCallback(() => {
    if (pausedRef.current) {
      rafRef.current = null;
      return;
    }

    let stateChanged = false;
    const activePackets = [];
    const completedCallbacks = [];

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      p.progress += (p.speed || 0.015) * speedRef.current;

      if (p.progress >= 1) {
        stateChanged = true;
        if (p.onComplete) completedCallbacks.push(p.onComplete);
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

    completedCallbacks.forEach((cb) => cb());

    if (packetsRef.current.length > 0 && !pausedRef.current) {
      rafRef.current = requestAnimationFrame(stepFrame);
    } else {
      rafRef.current = null;
    }
  }, [setEdges]);

  const ensureLoopRunning = useCallback(() => {
    if (rafRef.current == null && !pausedRef.current && packetsRef.current.length > 0) {
      rafRef.current = requestAnimationFrame(stepFrame);
    }
  }, [stepFrame]);

  const pushPacket = useCallback(
    (packet) => {
      packetsRef.current.push({
        id: packet.id ?? `pkt-${packetIdRef.current++}`,
        progress: 0,
        speed: 0.015,
        reverse: false,
        ...packet,
      });
      ensureLoopRunning();
    },
    [ensureLoopRunning]
  );

  const setPaused = useCallback(
    (next) => {
      const val = typeof next === 'function' ? next(pausedRef.current) : Boolean(next);
      pausedRef.current = val;
      setIsPausedState(val);
      if (val && rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      } else if (!val) {
        ensureLoopRunning();
      }
    },
    [ensureLoopRunning]
  );

  const setSpeedMultiplier = useCallback((nextSpeed) => {
    speedRef.current = nextSpeed;
    setSpeedMultiplierState(nextSpeed);
  }, []);

  const resetPackets = useCallback(() => {
    clearScheduledTimers();
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    packetsRef.current = [];
    pausedRef.current = false;
    setIsPausedState(false);
    setEdges((eds) => eds.map((e) => ({ ...e, data: { ...e.data, packets: [] } })));
  }, [clearScheduledTimers, setEdges]);

  useEffect(() => {
    return () => {
      clearScheduledTimers();
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [clearScheduledTimers]);

  return {
    pushPacket,
    schedule,
    resetPackets,
    isPaused,
    setPaused,
    speedMultiplier,
    setSpeedMultiplier,
  };
}
