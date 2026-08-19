import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import AppRoutes from './routes';
import { trackEvent } from './lib/analytics';
import * as Sentry from '@sentry/react';

function AnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    trackEvent('page_viewed', {
      path: location.pathname,
      search: location.search,
    });
    Sentry.setTag('current_page', location.pathname);
  }, [location.pathname, location.search]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <AnalyticsTracker />
      <Suspense
        fallback={
          <div className="flex items-center justify-center w-full h-full min-h-[50vh] text-cyan-500 font-mono">
            Loading lab...
          </div>
        }
      >
        <AppRoutes />
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
