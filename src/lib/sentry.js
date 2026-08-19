import * as Sentry from '@sentry/react';

/**
 * Инициализация Sentry для мониторинга ошибок и производительности.
 */
export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;

  if (!dsn || dsn.trim() === '') {
    if (import.meta.env.DEV) {
      console.warn('[Sentry] Sentry DSN is not configured. Monitoring disabled.');
    }
    return;
  }

  try {
    Sentry.init({
      dsn,
      release: 'system-design-mastery@1.0.0',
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
      // Настройки сэмплирования для экономии квот бесплатного тарифа
      tracesSampleRate: 0.05, // 5% транзакций производительности
      replaysSessionSampleRate: 0.0, // Обычные сессии не записываем (экономия квоты)
      replaysOnErrorSampleRate: 0.1, // 10% сессий с ошибками
      beforeSend(event, hint) {
        // Очищаем чувствительные данные, если они попадут в URL или заголовки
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
 * Ручной захват ошибки с дополнительным контекстом.
 */
export function captureError(error, context = {}) {
  if (import.meta.env.DEV) {
    console.error('[Sentry] captureError:', error, context);
  }
  Sentry.captureException(error, { extra: context });
}

/**
 * Добавление breadcrumb в цепочку событий Sentry.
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
