import React from 'react';
import { captureReactError } from '../lib/sentry';

/**
 * Top-level error boundary. Shows a reload screen and reports the crash to Sentry
 * without pulling the Sentry SDK into the entry bundle.
 */
export default class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, errorInfo) {
    captureReactError(error, errorInfo);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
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
    );
  }
}
