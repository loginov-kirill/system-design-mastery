import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { isLocalHostname, shouldSkipTelemetry } from '../telemetryEnv';

const eventsClient = vi.hoisted(() => ({
  init: vi.fn(),
  track: vi.fn(),
  setUser: vi.fn(),
  reset: vi.fn(),
}));
const errorClient = vi.hoisted(() => ({
  init: vi.fn(),
  captureException: vi.fn(),
  captureReactException: vi.fn(),
  addBreadcrumb: vi.fn(),
  setTag: vi.fn(),
}));

vi.mock('../eventsClient.js', () => eventsClient);
vi.mock('../errorClient.js', () => errorClient);

// Runs the idle task that loads an SDK chunk, then lets the dynamic import settle.
async function flushIdleLoad() {
  await vi.runAllTimersAsync();
  await vi.dynamicImportSettled();
}

describe('telemetryEnv', () => {
  it('treats loopback, .localhost, .local and private LAN hosts as local', () => {
    const local = [
      'localhost',
      '127.0.0.1',
      '127.0.0.53',
      '0.0.0.0',
      '[::1]',
      'app.localhost',
      'macbook.local',
      '10.0.0.12',
      '192.168.1.40',
      '172.16.0.1',
      '172.31.255.255',
      '',
    ];
    local.forEach((host) => expect(isLocalHostname(host), host).toBe(true));

    const publicHosts = ['systemblocks.dev', 'www.systemblocks.dev', '172.32.0.1', '11.0.0.1'];
    publicHosts.forEach((host) => expect(isLocalHostname(host), host).toBe(false));
  });

  it('keeps telemetry off locally unless the build opts in', () => {
    // Vitest runs with DEV=true on http://localhost, the same as `vite dev`.
    expect(shouldSkipTelemetry()).toBe(true);
    expect(shouldSkipTelemetry({ allowLocal: true })).toBe(false);
  });

  it('keeps telemetry off in webdriver browsers unless the build opts in', () => {
    Object.defineProperty(navigator, 'webdriver', { value: true, configurable: true });
    try {
      expect(shouldSkipTelemetry({ allowLocal: true })).toBe(true);
      expect(shouldSkipTelemetry({ allowLocal: true, allowAutomated: true })).toBe(false);
    } finally {
      delete navigator.webdriver;
    }
  });
});

describe('analytics facade', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    Object.values(eventsClient).forEach((fn) => fn.mockReset());
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('never loads Amplitude on a local host without the opt-in flag', async () => {
    vi.stubEnv('VITE_AMPLITUDE_API_KEY', 'test-key');
    const { initAnalytics, trackEvent } = await import('../analytics');

    initAnalytics();
    trackEvent('page_viewed', { path: '/' });
    await flushIdleLoad();

    expect(eventsClient.init).not.toHaveBeenCalled();
    expect(eventsClient.track).not.toHaveBeenCalled();
  });

  it('queues events tracked before the SDK chunk loads and sends them in order', async () => {
    vi.stubEnv('VITE_AMPLITUDE_API_KEY', 'test-key');
    vi.stubEnv('VITE_AMPLITUDE_ENABLE_DEV', 'true');
    const { initAnalytics, trackEvent, trackLabEvent } = await import('../analytics');

    initAnalytics();
    trackEvent('page_viewed', { path: '/learn/dns' });
    trackLabEvent('/learn/dns', 'simulation_control', { control: 'Start' });

    // Nothing reaches the SDK until the idle task has loaded it.
    expect(eventsClient.init).not.toHaveBeenCalled();
    expect(eventsClient.track).not.toHaveBeenCalled();

    await flushIdleLoad();

    expect(eventsClient.init).toHaveBeenCalledTimes(1);
    expect(eventsClient.init).toHaveBeenCalledWith('test-key');
    expect(eventsClient.track.mock.calls).toEqual([
      ['page_viewed', { path: '/learn/dns' }],
      [
        'lab_interaction',
        { lab_name: '/learn/dns', action: 'simulation_control', control: 'Start' },
      ],
    ]);

    // Once loaded, events go straight through.
    trackEvent('search_performed', { query: 'raft' });
    expect(eventsClient.track).toHaveBeenCalledTimes(3);
  });

  it('stays silent when no API key is configured', async () => {
    vi.stubEnv('VITE_AMPLITUDE_API_KEY', '');
    vi.stubEnv('VITE_AMPLITUDE_ENABLE_DEV', 'true');
    const { initAnalytics, trackEvent } = await import('../analytics');

    initAnalytics();
    trackEvent('page_viewed', { path: '/' });
    await flushIdleLoad();

    expect(eventsClient.init).not.toHaveBeenCalled();
    expect(eventsClient.track).not.toHaveBeenCalled();
  });
});

describe('sentry facade', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    Object.values(errorClient).forEach((fn) => fn.mockReset());
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('never loads Sentry on a local host without the opt-in flag', async () => {
    vi.stubEnv('VITE_SENTRY_DSN', 'https://public@example.ingest.sentry.io/1');
    const { initSentry, captureError } = await import('../sentry');

    initSentry();
    captureError(new Error('local crash'));
    await flushIdleLoad();

    expect(errorClient.init).not.toHaveBeenCalled();
    expect(errorClient.captureException).not.toHaveBeenCalled();
  });

  it('replays errors, tags and early uncaught errors once the SDK chunk loads', async () => {
    vi.stubEnv('VITE_SENTRY_DSN', 'https://public@example.ingest.sentry.io/1');
    vi.stubEnv('VITE_SENTRY_ENABLE_DEV', 'true');
    const { initSentry, captureError, captureReactError, setSentryTag } = await import('../sentry');

    initSentry();

    const handled = new Error('handled before load');
    const boundary = new Error('render crash');
    const uncaught = new Error('uncaught before load');
    captureError(handled, { step: 1 });
    captureReactError(boundary, { componentStack: '\n    in Lab' });
    setSentryTag('current_page', '/');
    setSentryTag('current_page', '/learn/dns');
    window.dispatchEvent(new ErrorEvent('error', { error: uncaught }));

    expect(errorClient.init).not.toHaveBeenCalled();

    await flushIdleLoad();

    expect(errorClient.init).toHaveBeenCalledTimes(1);
    expect(errorClient.init.mock.calls[0][0]).toMatchObject({
      dsn: 'https://public@example.ingest.sentry.io/1',
    });
    // Only the latest value of a tag is applied.
    expect(errorClient.setTag.mock.calls).toEqual([['current_page', '/learn/dns']]);
    expect(errorClient.captureException.mock.calls).toEqual([
      [handled, { step: 1 }],
      [uncaught, { phase: 'before_sdk_load' }],
    ]);
    expect(errorClient.captureReactException).toHaveBeenCalledWith(boundary, {
      componentStack: '\n    in Lab',
    });

    // After load the SDK owns uncaught errors, so the early listener is gone.
    // The no-op listener keeps Vitest from treating the synthetic event as a real crash.
    const swallow = () => {};
    window.addEventListener('error', swallow);
    window.dispatchEvent(new ErrorEvent('error', { error: new Error('after load') }));
    window.removeEventListener('error', swallow);
    expect(errorClient.captureException).toHaveBeenCalledTimes(2);
  });
});
