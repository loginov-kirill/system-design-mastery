import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { AppProvider } from './context/AppContext.jsx';
import { initAnalytics } from './lib/analytics.js';
import { installVitePreloadErrorGuard } from './lib/chunkLoadRecovery.js';
import { installDomTranslateGuard } from './lib/domTranslateGuard.js';
import { initSentry, Sentry } from './lib/sentry.js';
import './index.css';

// Protect React DOM reconciliation from browser auto-translate (<font> wrappers) and extensions
installDomTranslateGuard();

// Auto-reload once if a stale index.html requests a replaced hashed Vite asset after deploy
installVitePreloadErrorGuard();

// Initialize Sentry error monitoring and Amplitude analytics
initSentry();
initAnalytics();

// Suppress benign ResizeObserver loop warnings in development to prevent Vite error overlay crashes
window.addEventListener('error', (e) => {
  if (
    e.message === 'ResizeObserver loop completed with undelivered notifications.' ||
    e.message === 'ResizeObserver loop limit exceeded' ||
    e.message?.includes('ResizeObserver')
  ) {
    const resizeObserverErr =
      document.getElementById('vite-error-overlay') || document.querySelector('vite-error-overlay');
    if (resizeObserverErr) {
      resizeObserverErr.style.display = 'none';
    }
    e.stopImmediatePropagation();
    e.preventDefault();
  }
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Sentry.ErrorBoundary
      fallback={({ error }) => (
        <div className="flex flex-col items-center justify-center min-h-screen bg-[var(--sb-bg)] text-[var(--sb-ink)] p-6">
          <h1 className="text-xl font-semibold text-red-500 mb-2">Something went wrong</h1>
          <p className="text-sm text-[var(--sb-ink-secondary)] mb-4">
            {error?.message || 'An unexpected error occurred.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 sb-btn-primary rounded-lg text-sm cursor-pointer"
          >
            <span>Reload page</span>
          </button>
        </div>
      )}
    >
      <AppProvider>
        <App />
      </AppProvider>
    </Sentry.ErrorBoundary>
  </React.StrictMode>
);
