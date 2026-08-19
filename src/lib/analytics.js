import * as amplitude from '@amplitude/analytics-browser';

let isInitialized = false;

/**
 * Инициализация Amplitude Analytics для веб-приложения.
 */
export function initAnalytics() {
  const apiKey = import.meta.env.VITE_AMPLITUDE_API_KEY;

  if (!apiKey || apiKey.trim() === '') {
    if (import.meta.env.DEV) {
      console.warn('[Analytics] Amplitude API key is not configured. Analytics disabled.');
    }
    return;
  }

  try {
    amplitude.init(apiKey, undefined, {
      defaultTracking: {
        pageViews: true,
        sessions: true,
        formInteractions: true,
        fileDownloads: true,
      },
      autocapture: true,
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
 * Отправка кастомного события в Amplitude.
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
 * Отправка события взаимодействия с интерактивной лабораторией.
 */
export function trackLabEvent(labName, action, metadata = {}) {
  trackEvent('lab_interaction', {
    lab_name: labName,
    action,
    ...metadata,
  });
}

/**
 * Отправка события поиска в палитре команд.
 */
export function trackSearch(query, resultCount = 0) {
  if (!query || query.trim().length === 0) return;
  trackEvent('search_performed', {
    query,
    result_count: resultCount,
  });
}

/**
 * Привязка пользователя и его свойств к сессии аналитики.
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
 * Сброс сессии пользователя при выходе.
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
