// Shared guards for Sentry and Amplitude: where telemetry must stay off, and when to load it.

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]']);

/**
 * True for Playwright, Puppeteer and other headless or webdriver-controlled browsers.
 */
export function isAutomatedBrowser() {
  return (
    typeof navigator !== 'undefined' &&
    (navigator.webdriver === true || /HeadlessChrome/i.test(navigator.userAgent || ''))
  );
}

/**
 * True for loopback, *.localhost, *.local and private LAN addresses.
 * A production build opened through `vite preview` or `wrangler dev` runs on one of these,
 * and must not report into the production projects.
 */
export function isLocalHostname(hostname) {
  const host = String(hostname || '')
    .trim()
    .toLowerCase();
  if (!host) return true;
  if (LOCAL_HOSTNAMES.has(host)) return true;
  if (host.endsWith('.localhost') || host.endsWith('.local')) return true;
  if (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  return false;
}

/**
 * Decides whether a telemetry SDK must stay off in the current browser.
 * `allowLocal` and `allowAutomated` are the explicit opt-ins read from VITE_* flags.
 */
export function shouldSkipTelemetry({ allowLocal = false, allowAutomated = false } = {}) {
  if (typeof window === 'undefined') return true;
  if (isAutomatedBrowser() && !allowAutomated) return true;
  const isLocal = import.meta.env.DEV || isLocalHostname(window.location?.hostname);
  if (isLocal && !allowLocal) return true;
  return false;
}

/**
 * Runs a task once the main thread is free, so SDK chunks never compete with first paint.
 * Safari has no requestIdleCallback, so it gets a short timer instead.
 */
export function whenIdle(task, { timeout = 2000, fallbackDelay = 200 } = {}) {
  if (typeof window === 'undefined') return;
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(() => task(), { timeout });
    return;
  }
  window.setTimeout(task, fallbackDelay);
}
