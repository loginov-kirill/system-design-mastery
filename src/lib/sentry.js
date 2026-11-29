import * as Sentry from '@sentry/react';

/**
 * Initialize Sentry for error monitoring and performance tracing.
 */
export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;

  const isAutomatedBrowser =
    typeof navigator !== 'undefined' &&
    (navigator.webdriver === true || /HeadlessChrome/i.test(navigator.userAgent || ''));

  if (isAutomatedBrowser && import.meta.env.VITE_SENTRY_ENABLE_E2E !== 'true') {
    return;
  }

  if (import.meta.env.DEV && import.meta.env.VITE_SENTRY_ENABLE_DEV !== 'true') {
    return;
  }

  if (!dsn || dsn.trim() === '') {
    if (import.meta.env.DEV) {
      console.warn('[Sentry] Sentry DSN is not configured. Monitoring disabled.');
    }
    return;
  }

  try {
    Sentry.init({
      dsn,
      release: 'systemblocks@1.1.1',
      environment: import.meta.env.MODE || 'development',
      enabled: Boolean(dsn),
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

    if (import.meta.env.DEV) {
      console.log('[Sentry] Sentry initialized successfully.');
    }
  } catch (error) {
    console.error('[Sentry] Failed to initialize Sentry:', error);
  }
}

/**
 * Manually capture an exception with additional context.
 */
export function captureError(error, context = {}) {
  if (import.meta.env.DEV) {
    console.error('[Sentry] captureError:', error, context);
  }
  Sentry.captureException(error, { extra: context });
}

/**
 * Add a breadcrumb to the Sentry event trail.
 */
export function addBreadcrumb(category, message, data = {}) {
  Sentry.addBreadcrumb({
    category,
    message,
    data,
    level: 'info',
  });
}

export { Sentry };
