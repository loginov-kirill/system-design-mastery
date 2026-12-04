import { describe, it, expect, vi } from 'vitest';
import { isChunkLoadError, triggerChunkReloadOnce } from '../chunkLoadRecovery';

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
    expect(isChunkLoadError(new Error('Normal runtime error'))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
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
