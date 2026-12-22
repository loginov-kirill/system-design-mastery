import React, { Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import AppRoutes from './routes';
import { trackEvent } from './lib/analytics';
import { getLabMetaByPath } from './data/labsData';
import { useAppContext } from './context/AppContext';
import { setSentryTag } from './lib/sentry';
import {
  DEFAULT_TITLE,
  DEFAULT_DESC,
  WHITEBOARD_TITLE,
  WHITEBOARD_DESC,
  labPageTitle,
  canonicalUrl,
} from './lib/seo';

function RouteEffects() {
  const location = useLocation();
  const appCtx = useAppContext();
  const setLastVisitedLab = appCtx?.setLastVisitedLab;
  const lastTrackedUrlRef = useRef(null);

  useEffect(() => {
    const path = location.pathname;
    const fullUrl = `${path}${location.search}`;

    if (lastTrackedUrlRef.current !== fullUrl) {
      lastTrackedUrlRef.current = fullUrl;
      const labMeta = path.startsWith('/learn/') ? getLabMetaByPath(path) : null;
      const params = new URLSearchParams(location.search);
      trackEvent('page_viewed', {
        path,
        search: location.search,
        lab_title: labMeta?.title || undefined,
        utm_source: params.get('utm_source') || undefined,
        utm_medium: params.get('utm_medium') || undefined,
        utm_campaign: params.get('utm_campaign') || undefined,
        referrer:
          typeof document !== 'undefined' && document.referrer ? document.referrer : undefined,
      });
    }
    setSentryTag('current_page', path);

    if (path.startsWith('/learn/') && setLastVisitedLab) {
      setLastVisitedLab(path);
    }

    // Dynamic SEO title, meta description & canonical URL
    let pageTitle = DEFAULT_TITLE;
    let pageDesc = DEFAULT_DESC;

    if (path === '/whiteboard') {
      pageTitle = WHITEBOARD_TITLE;
      pageDesc = WHITEBOARD_DESC;
    } else if (path.startsWith('/learn/')) {
      const lab = getLabMetaByPath(path);
      if (lab) {
        pageTitle = labPageTitle(lab.title);
        pageDesc = lab.desc;
      }
    }

    document.title = pageTitle;

    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) {
      descTag.setAttribute('content', pageDesc);
    }

    const canonicalTag = document.querySelector('link[rel="canonical"]');
    if (canonicalTag) {
      canonicalTag.setAttribute('href', canonicalUrl(path));
    }
  }, [location.pathname, location.search, setLastVisitedLab]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <RouteEffects />
      <Suspense
        fallback={
          <div className="flex items-center justify-center w-full h-full min-h-[50vh] text-[var(--sb-ink-secondary)] font-mono text-xs gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[var(--sb-accent)] animate-pulse" />
            <span>Loading simulator...</span>
          </div>
        }
      >
        <AppRoutes />
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
