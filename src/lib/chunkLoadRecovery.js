import { lazy } from 'react';

const RELOAD_STORAGE_KEY = 'systemblocks_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 15_000;

// Optional chunks (telemetry SDKs) that are being fetched right now.
let optionalImportsInFlight = 0;

const CHUNK_ERROR_PATTERNS = [
  /not a valid javascript mime type/i,
  /failed to fetch dynamically imported module/i,
  /importing a module script failed/i,
  /error loading dynamically imported module/i,
  /loading chunk [\d\w-]+ failed/i,
  /chunkloaderror/i,
  /cannot read properties of undefined \(reading ['"]default['"]\)/i,
  /undefined is not an object \(evaluating '.*\.default'\)/i,
  /can't access property ["']default["']/i,
];

/**
 * Returns true if the error looks like a stale hashed JS chunk or module-script
 * load failure (for example, when Cloudflare SPA fallback serves text/html for
 * an old hashed /assets/*.js filename after a new deploy).
 */
export function isChunkLoadError(error) {
  if (!error) return false;
  const name = typeof error === 'object' && error.name ? String(error.name) : '';
  const message =
    typeof error === 'string'
      ? error
      : typeof error === 'object' && error.message
        ? String(error.message)
        : '';
  const combined = `${name} ${message}`;
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(combined));
}

/**
 * Reloads the page at most once per cooldown window to fetch the latest index.html
 * and updated Vite asset manifest without risking an infinite reload loop.
 */
export function triggerChunkReloadOnce({
  storage = typeof window !== 'undefined' ? window.sessionStorage : null,
  reload = () => window.location.reload(),
  now = () => Date.now(),
} = {}) {
  try {
    const current = now();
    if (storage) {
      const lastReloadRaw = storage.getItem(RELOAD_STORAGE_KEY);
      const lastReload = lastReloadRaw ? Number(lastReloadRaw) : 0;
      if (Number.isFinite(lastReload) && current - lastReload < RELOAD_COOLDOWN_MS) {
        return false;
      }
      storage.setItem(RELOAD_STORAGE_KEY, String(current));
    }
    reload();
    return true;
  } catch {
    return false;
  }
}

/**
 * Drop-in replacement for React.lazy that automatically reloads the page once
 * when a lazy route chunk fails to load due to a post-deploy asset hash mismatch.
 */
export function lazyWithRetry(importer, options) {
  return lazy(() =>
    importer()
      .then((mod) => {
        if (mod && typeof mod === 'object' && 'default' in mod && mod.default) {
          return mod;
        }
        if (triggerChunkReloadOnce(options)) {
          // Keep Suspense fallback visible while the browser navigates to the fresh page.
          return new Promise(() => {});
        }
        throw new TypeError("Chunk resolved without a valid 'default' export");
      })
      .catch((error) => {
        if (isChunkLoadError(error) && triggerChunkReloadOnce(options)) {
          // Keep Suspense fallback visible while the browser navigates to the fresh page.
          return new Promise(() => {});
        }
        throw error;
      })
  );
}

/**
 * Imports a chunk the page works without, such as a telemetry SDK.
 * Ad blockers and stale deploys can make this import fail. The caller handles the rejection,
 * and the stale-chunk guard below stays quiet instead of reloading the page for it.
 */
export function importOptional(importer) {
  optionalImportsInFlight += 1;
  return Promise.resolve()
    .then(importer)
    .finally(() => {
      optionalImportsInFlight -= 1;
    });
}

/**
 * Handles Vite's native `vite:preloadError` event for CSS/JS preload failures
 * after a new deployment replaces hashed files in /assets/.
 */
export function installVitePreloadErrorGuard(options) {
  if (typeof window === 'undefined' || window.__vitePreloadErrorGuarded) {
    return;
  }

  window.addEventListener('vite:preloadError', (event) => {
    // A blocked or missing optional chunk must never reload the page.
    if (optionalImportsInFlight > 0) return;
    if (triggerChunkReloadOnce(options)) {
      event.preventDefault();
    }
  });

  Object.defineProperty(window, '__vitePreloadErrorGuarded', {
    value: true,
    configurable: true,
  });
}
