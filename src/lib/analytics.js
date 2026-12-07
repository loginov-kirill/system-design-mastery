import * as amplitude from '@amplitude/analytics-browser';

let isInitialized = false;
let pixelsInitialized = false;

function isAutomatedBrowser() {
  return (
    typeof navigator !== 'undefined' &&
    (navigator.webdriver === true || /HeadlessChrome/i.test(navigator.userAgent || ''))
  );
}

function shouldSkipTelemetry() {
  if (typeof window === 'undefined') return true;
  if (isAutomatedBrowser() && import.meta.env.VITE_AMPLITUDE_ENABLE_E2E !== 'true') {
    return true;
  }
  if (import.meta.env.DEV && import.meta.env.VITE_AMPLITUDE_ENABLE_DEV !== 'true') {
    return true;
  }
  return false;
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
 */
export function initAnalytics() {
  if (shouldSkipTelemetry()) {
    return;
  }

  if (!pixelsInitialized) {
    pixelsInitialized = true;
    initGoogleAnalytics();
    initMetaPixel();
    initCloudflareBeacon();
    initOptionalPixels();
  }

  const apiKey = import.meta.env.VITE_AMPLITUDE_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    return;
  }

  try {
    amplitude.init(apiKey, undefined, {
      autocapture: {
        attribution: true,
        pageViews: true,
        sessions: true,
        formInteractions: true,
        fileDownloads: true,
        elementInteractions: true,
      },
      minIdLength: 1,
    });
    isInitialized = true;
  } catch (error) {
    console.error('[Analytics] Failed to initialize Amplitude:', error);
  }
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

  if (!isInitialized) return;

  try {
    amplitude.track(eventName, properties);
  } catch (error) {
    console.warn(`[Analytics] Failed to track event "${eventName}":`, error);
  }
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
  if (!isInitialized) return;

  try {
    amplitude.setUserId(userId);
    if (traits && Object.keys(traits).length > 0) {
      const identifyObj = new amplitude.Identify();
      Object.entries(traits).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          identifyObj.set(key, value);
        }
      });
      amplitude.identify(identifyObj);
    }
  } catch (error) {
    console.warn('[Analytics] Failed to set user:', error);
  }
}

/**
 * Reset analytics user session on sign-out.
 */
export function resetAnalyticsUser() {
  if (!isInitialized) return;

  try {
    amplitude.reset();
  } catch (error) {
    console.warn('[Analytics] Failed to reset user:', error);
  }
}

export { amplitude };
