// Holds the Amplitude SDK. Loaded on demand by ./analytics.js so it stays out of the entry bundle.
// The file name is neutral on purpose: filter lists block script URLs that contain "amplitude"
// or "analytics".
import * as amplitude from '@amplitude/analytics-browser';

export function init(apiKey) {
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
}

export function track(eventName, properties) {
  amplitude.track(eventName, properties);
}

export function setUser(userId, traits = {}) {
  amplitude.setUserId(userId);
  const entries = Object.entries(traits || {}).filter(
    ([, value]) => value !== undefined && value !== null
  );
  if (entries.length === 0) return;
  const identify = new amplitude.Identify();
  entries.forEach(([key, value]) => identify.set(key, value));
  amplitude.identify(identify);
}

export function reset() {
  amplitude.reset();
}
