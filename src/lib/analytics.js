import * as amplitude from '@amplitude/analytics-browser';

let isInitialized = false;

function isAutomatedBrowser() {
  return (
    typeof navigator !== 'undefined' &&
    (navigator.webdriver === true || /HeadlessChrome/i.test(navigator.userAgent || ''))
  );
}

/**
 * Initialize Amplitude Analytics for the web application.
 */
export function initAnalytics() {
  const apiKey = import.meta.env.VITE_AMPLITUDE_API_KEY;

  if (isAutomatedBrowser() && import.meta.env.VITE_AMPLITUDE_ENABLE_E2E !== 'true') {
    return;
  }

  if (import.meta.env.DEV && import.meta.env.VITE_AMPLITUDE_ENABLE_DEV !== 'true') {
    return;
  }

  if (!apiKey || apiKey.trim() === '') {
    if (import.meta.env.DEV) {
      console.warn('[Analytics] Amplitude API key is not configured. Analytics disabled.');
    }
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

    if (import.meta.env.DEV) {
      console.log(
        '[Analytics] Amplitude initialized successfully with key:',
        `${apiKey.slice(0, 6)}...`
      );
    }
  } catch (error) {
    console.error('[Analytics] Failed to initialize Amplitude:', error);
  }
}

/**
 * Send a custom analytics event to Amplitude.
 */
export function trackEvent(eventName, properties = {}) {
  if (import.meta.env.DEV) {
    console.log(`[Analytics] Track event: "${eventName}"`, properties);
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
