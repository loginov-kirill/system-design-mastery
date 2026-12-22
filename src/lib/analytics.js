// Analytics facade. The Amplitude SDK is about a fifth of the old entry bundle, so it loads in
// its own chunk (./eventsClient.js) once the page is idle. Events tracked before that are queued
// in order and sent as soon as the SDK is ready.
import { importOptional } from './chunkLoadRecovery.js';
import { shouldSkipTelemetry, whenIdle } from './telemetryEnv.js';

const MAX_QUEUED_CALLS = 200;

let client = null; // ./eventsClient.js, set once amplitude.init has run
let enabled = false; // true from initAnalytics() until the SDK fails to load
let queuedCalls = [];
let pixelsInitialized = false;

function run(call) {
  if (client) {
    try {
      call(client);
    } catch (error) {
      console.warn('[Analytics] Amplitude call failed:', error);
    }
    return;
  }
  if (enabled && queuedCalls.length < MAX_QUEUED_CALLS) {
    queuedCalls.push(call);
  }
}

function loadClient(apiKey) {
  return importOptional(() => import('./eventsClient.js'))
    .then((mod) => {
      mod.init(apiKey);
      client = mod;
      const calls = queuedCalls;
      queuedCalls = [];
      calls.forEach((call) => run(call));
    })
    .catch((error) => {
      enabled = false;
      queuedCalls = [];
      console.warn('[Analytics] Amplitude is off, the SDK did not load:', error);
    });
}

function initGoogleAnalytics() {
  const gaId = (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();
  if (!gaId) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function gtag() {
      window.dataLayer.push(arguments);
    };

  if (!document.querySelector('script[data-gtag-loader="1"]')) {
    const script = document.createElement('script');
    script.async = true;
    script.dataset.gtagLoader = '1';
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);
  }

  window.gtag('js', new Date());
  window.gtag('config', gaId, { send_page_view: true });
}

function initMetaPixel() {
  const pixelId = (import.meta.env.VITE_META_PIXEL_ID || '').trim();
  if (!pixelId) return;

  if (!window.fbq) {
    const n = function (...args) {
      if (n.callMethod) n.callMethod.apply(n, args);
      else n.queue.push(args);
    };
    if (!window._fbq) window._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
    window.fbq = n;

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }

  window.fbq('init', pixelId);
  window.fbq('track', 'PageView');
}

function initCloudflareBeacon() {
  const token = (import.meta.env.VITE_CF_BEACON_TOKEN || '').trim();
  if (!token) return;
  if (document.querySelector('script[src*="cloudflareinsights.com/beacon.min.js"]')) return;

  const script = document.createElement('script');
  script.defer = true;
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  script.setAttribute('data-cf-beacon', JSON.stringify({ token }));
  document.head.appendChild(script);
}

function initOptionalPixels() {
  const xPixelId = (import.meta.env.VITE_X_PIXEL_ID || '').trim();
  if (xPixelId && !window.twq) {
    const s = function (...args) {
      if (s.exe) s.exe.apply(s, args);
      else s.queue.push(args);
    };
    s.version = '1.1';
    s.queue = [];
    window.twq = s;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://static.ads-twitter.com/uwt.js';
    document.head.appendChild(script);
    window.twq('config', xPixelId);
  }

  const clarityId = (import.meta.env.VITE_CLARITY_PROJECT_ID || '').trim();
  if (clarityId && !window.clarity) {
    window.clarity = function (...args) {
      (window.clarity.q = window.clarity.q || []).push(args);
    };
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`;
    document.head.appendChild(script);
  }
}

/**
 * Initialize Amplitude, GA4, Meta Pixel, and Cloudflare RUM for SystemBlocks.dev.
 * Returns right away. The Amplitude SDK itself loads after the first paint.
 */
export function initAnalytics() {
  const skip = shouldSkipTelemetry({
    allowLocal: import.meta.env.VITE_AMPLITUDE_ENABLE_DEV === 'true',
    allowAutomated: import.meta.env.VITE_AMPLITUDE_ENABLE_E2E === 'true',
  });
  if (skip) return;

  if (!pixelsInitialized) {
    pixelsInitialized = true;
    initGoogleAnalytics();
    initMetaPixel();
    initCloudflareBeacon();
    initOptionalPixels();
  }

  const apiKey = (import.meta.env.VITE_AMPLITUDE_API_KEY || '').trim();
  if (!apiKey || enabled || client) return;

  enabled = true;
  whenIdle(() => loadClient(apiKey));
}

/**
 * Send a custom analytics event to Amplitude and GA4.
 */
export function trackEvent(eventName, properties = {}) {
  if (import.meta.env.DEV) {
    console.log(`[Analytics] Track event: "${eventName}"`, properties);
  }

  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', eventName, properties);
  }

  if (
    eventName === 'page_viewed' &&
    typeof window !== 'undefined' &&
    typeof window.fbq === 'function'
  ) {
    window.fbq('track', 'ViewContent', {
      content_name: properties.path || window.location.pathname,
      content_category: 'system_design_lab',
    });
  }

  run((sdk) => sdk.track(eventName, properties));
}

/**
 * Track user interaction inside an interactive lab.
 */
export function trackLabEvent(labName, action, metadata = {}) {
  trackEvent('lab_interaction', {
    lab_name: labName,
    action,
    ...metadata,
  });
}

/**
 * Track search queries performed in the command palette or home filter.
 */
export function trackSearch(query, resultCount = 0) {
  if (!query || query.trim().length === 0) return;
  trackEvent('search_performed', {
    query,
    result_count: resultCount,
  });
}

/**
 * Bind user identity and traits to the analytics session.
 */
export function setAnalyticsUser(userId, traits = {}) {
  run((sdk) => sdk.setUser(userId, traits));
}

/**
 * Reset analytics user session on sign-out.
 */
export function resetAnalyticsUser() {
  run((sdk) => sdk.reset());
}
