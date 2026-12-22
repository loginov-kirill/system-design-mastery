// Sentry facade. The SDK is about a third of the old entry bundle, so it loads in its own chunk
// (./errorClient.js) once the page is idle. Anything reported before that is buffered and replayed.
import { importOptional } from './chunkLoadRecovery.js';
import { shouldSkipTelemetry, whenIdle } from './telemetryEnv.js';

const RELEASE = 'systemblocks@1.2.0';
const MAX_BUFFERED_CALLS = 30;

let client = null; // ./errorClient.js, set once Sentry.init has run
let enabled = false; // true from initSentry() until the SDK fails to load
let bufferedCalls = [];
const pendingTags = new Map();

function run(call) {
  if (client) {
    call(client);
    return;
  }
  if (enabled && bufferedCalls.length < MAX_BUFFERED_CALLS) {
    bufferedCalls.push(call);
  }
}

// Errors thrown before the SDK arrives would be lost, so keep them for replay.
function onEarlyError(event) {
  if (event?.error) captureError(event.error, { phase: 'before_sdk_load' });
}

function onEarlyRejection(event) {
  if (event?.reason) captureError(event.reason, { phase: 'before_sdk_load' });
}

function stopEarlyCapture() {
  window.removeEventListener('error', onEarlyError);
  window.removeEventListener('unhandledrejection', onEarlyRejection);
}

function loadClient(dsn) {
  return importOptional(() => import('./errorClient.js'))
    .then((mod) => {
      mod.init({
        dsn,
        release: RELEASE,
        environment: import.meta.env.MODE || 'development',
      });
      // From here the SDK's own global handlers report uncaught errors.
      stopEarlyCapture();
      client = mod;
      pendingTags.forEach((value, key) => mod.setTag(key, value));
      pendingTags.clear();
      const calls = bufferedCalls;
      bufferedCalls = [];
      calls.forEach((call) => {
        try {
          call(mod);
        } catch (error) {
          console.warn('[Sentry] Could not replay a buffered call:', error);
        }
      });
      if (import.meta.env.DEV) {
        console.log('[Sentry] Sentry initialized successfully.');
      }
    })
    .catch((error) => {
      enabled = false;
      bufferedCalls = [];
      pendingTags.clear();
      stopEarlyCapture();
      console.warn('[Sentry] Monitoring is off, the SDK did not load:', error);
    });
}

/**
 * Initialize Sentry for error monitoring and performance tracing.
 * Returns right away. The SDK itself loads after the first paint.
 */
export function initSentry() {
  if (enabled || client) return;

  const skip = shouldSkipTelemetry({
    allowLocal: import.meta.env.VITE_SENTRY_ENABLE_DEV === 'true',
    allowAutomated: import.meta.env.VITE_SENTRY_ENABLE_E2E === 'true',
  });
  if (skip) return;

  const dsn = (import.meta.env.VITE_SENTRY_DSN || '').trim();
  if (!dsn) {
    if (import.meta.env.DEV) {
      console.warn('[Sentry] Sentry DSN is not configured. Monitoring disabled.');
    }
    return;
  }

  enabled = true;
  window.addEventListener('error', onEarlyError);
  window.addEventListener('unhandledrejection', onEarlyRejection);
  whenIdle(() => loadClient(dsn));
}

/**
 * Manually capture an exception with additional context.
 */
export function captureError(error, context = {}) {
  if (import.meta.env.DEV) {
    console.error('[Sentry] captureError:', error, context);
  }
  run((sdk) => sdk.captureException(error, context));
}

/**
 * Report an error caught by a React error boundary, with its component stack.
 */
export function captureReactError(error, errorInfo) {
  run((sdk) => sdk.captureReactException(error, errorInfo || {}));
}

/**
 * Add a breadcrumb to the Sentry event trail.
 */
export function addBreadcrumb(category, message, data = {}) {
  run((sdk) => sdk.addBreadcrumb({ category, message, data, level: 'info' }));
}

/**
 * Tag every later event, for example with the current route.
 */
export function setSentryTag(key, value) {
  if (client) {
    client.setTag(key, value);
  } else if (enabled) {
    // Only the latest value per tag matters, so tags are not queued as calls.
    pendingTags.set(key, value);
  }
}
