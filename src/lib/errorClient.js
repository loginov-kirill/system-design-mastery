// Holds the Sentry SDK. Loaded on demand by ./sentry.js so it stays out of the entry bundle.
// The file name is neutral on purpose: filter lists block script URLs that contain "sentry".
import * as Sentry from '@sentry/react';

export function init({ dsn, release, environment }) {
  Sentry.init({
    dsn,
    release,
    environment,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        maskAllText: false,
        blockAllMedia: false,
      }),
    ],
    ignoreErrors: [
      /ResizeObserver loop/i,
      /ResizeObserver loop completed with undelivered notifications/i,
      /ResizeObserver loop limit exceeded/i,
      /.*\.at is not a function/i,
      /NetworkError/i,
      /Failed to fetch/i,
    ],
    denyUrls: [
      /beacon\.min\.js/i,
      /cloudflareinsights\.com/i,
      /extensions\//i,
      /^chrome-extension:\/\//i,
    ],
    // Sampling settings tuned for free-tier quotas
    tracesSampleRate: 0.05,
    replaysSessionSampleRate: 0.0,
    replaysOnErrorSampleRate: 0.1,
    beforeSend(event) {
      // Redact sensitive query parameters if present in URLs
      if (event.request?.url) {
        event.request.url = event.request.url.replace(
          /([?&](token|key|secret)=)[^&]+/gi,
          '$1[REDACTED]'
        );
      }
      return event;
    },
  });
}

export function captureException(error, context = {}) {
  Sentry.captureException(error, { extra: context });
}

/**
 * Reports an error caught by a React error boundary and keeps the component stack attached.
 */
export function captureReactException(error, errorInfo) {
  Sentry.captureReactException(error, errorInfo, { mechanism: { handled: true } });
}

export function addBreadcrumb(breadcrumb) {
  Sentry.addBreadcrumb(breadcrumb);
}

export function setTag(key, value) {
  Sentry.setTag(key, value);
}
