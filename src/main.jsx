import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import AppErrorBoundary from './components/AppErrorBoundary.jsx';
import { AppProvider } from './context/AppContext.jsx';
import { initAnalytics } from './lib/analytics.js';
import { installVitePreloadErrorGuard } from './lib/chunkLoadRecovery.js';
import { installDomTranslateGuard } from './lib/domTranslateGuard.js';
import { initSentry } from './lib/sentry.js';
import './index.css';

// Protect React DOM reconciliation from browser auto-translate (<font> wrappers) and extensions
installDomTranslateGuard();

// Auto-reload once if a stale index.html requests a replaced hashed Vite asset after deploy
installVitePreloadErrorGuard();

// Schedule Sentry error monitoring and Amplitude analytics. Both SDKs load after the first paint.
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
    <AppErrorBoundary>
      <AppProvider>
        <App />
      </AppProvider>
    </AppErrorBoundary>
  </React.StrictMode>
);
