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
      environment: import.meta.env.MODE || 'development',
      // Включаем трекинг в проде, а в dev можно тестировать при необходимости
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
      ],
      denyUrls: [/beacon\.min\.js/i, /cloudflareinsights\.com/i, /extensions\//i],
      // Настройки сэмплирования для экономии квот бесплатного тарифа
      tracesSampleRate: 0.05, // 5% транзакций производительности
      replaysSessionSampleRate: 0.0, // Обычные сессии не записываем (экономия квоты)
      replaysOnErrorSampleRate: 0.1, // 10% сессий с ошибками
    });

    if (import.meta.env.DEV) {
      console.log('[Sentry] Sentry initialized successfully.');
    }
  } catch (error) {
    console.error('[Sentry] Failed to initialize Sentry:', error);
  }
}

export { Sentry };
