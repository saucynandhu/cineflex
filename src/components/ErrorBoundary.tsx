import { Component, ReactNode } from 'react';
import ErrorMessage from './ErrorMessage';

/** Shows a recoverable message instead of a blank page if a page crashes or fails to download. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  declare props: { children: ReactNode };
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center">
        <ErrorMessage message="This page didn't load properly." onRetry={() => window.location.reload()} />
      </div>
    );
  }
}
