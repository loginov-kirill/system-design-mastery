import { describe, it, expect, vi } from 'vitest';
import { isChunkLoadError, lazyWithRetry, triggerChunkReloadOnce } from '../chunkLoadRecovery';

describe('chunkLoadRecovery', () => {
  it('detects stale module MIME type and dynamic import errors', () => {
    expect(
      isChunkLoadError(
        new TypeError(
          "'text/html' is not a valid JavaScript MIME type for module script 'https://systemblocks.dev/assets/ScalingLab-2l6Gw4DF.js'."
        )
      )
    ).toBe(true);
    expect(
      isChunkLoadError(
        new TypeError(
          'Failed to fetch dynamically imported module: https://systemblocks.dev/assets/ScalingLab-old.js'
        )
      )
    ).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(
      isChunkLoadError(new TypeError("Cannot read properties of undefined (reading 'default')"))
    ).toBe(true);
    expect(isChunkLoadError(new Error('Normal runtime error'))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });

  it('guards missing default export in lazyWithRetry and triggers reload once', async () => {
    const store = new Map();
    const storage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, v),
    };
    const reload = vi.fn();
    let currentTime = 2_000_000;

    // 1. Missing default export triggers a one-time reload and keeps promise pending
    const brokenLazy = lazyWithRetry(() => Promise.resolve(undefined), {
      storage,
      reload,
      now: () => currentTime,
    });
    const pendingPromise = brokenLazy._payload._result();
    await new Promise((r) => setTimeout(r, 10));
    expect(reload).toHaveBeenCalledTimes(1);
    expect(pendingPromise).toBeInstanceOf(Promise);

    // 2. Within cooldown, a second missing default export rejects instead of looping
    currentTime += 1_000;
    const secondBrokenLazy = lazyWithRetry(() => Promise.resolve({}), {
      storage,
      reload,
      now: () => currentTime,
    });
    await expect(secondBrokenLazy._payload._result()).rejects.toThrow(/default/i);
    expect(reload).toHaveBeenCalledTimes(1);

    // 3. Valid module with default export resolves normally
    const DummyComponent = () => null;
    const validLazy = lazyWithRetry(() => Promise.resolve({ default: DummyComponent }), {
      storage,
      reload,
      now: () => currentTime,
    });
    const mod = await validLazy._payload._result();
    expect(mod.default).toBe(DummyComponent);
  });

  it('reloads once and enforces cooldown to prevent infinite reload loops', () => {
    const store = new Map();
    const storage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, v),
    };
    const reload = vi.fn();

    let currentTime = 1_000_000;
    const first = triggerChunkReloadOnce({ storage, reload, now: () => currentTime });
    expect(first).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);

    // Within 15s cooldown: should not reload again
    currentTime += 5_000;
    const second = triggerChunkReloadOnce({ storage, reload, now: () => currentTime });
    expect(second).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);

    // After cooldown expires: allowed to reload again
    currentTime += 20_000;
    const third = triggerChunkReloadOnce({ storage, reload, now: () => currentTime });
    expect(third).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });
});
