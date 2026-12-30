import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  errorDetails: string;
}

export class ErrorBoundary extends React.Component<React.PropsWithChildren, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '', errorDetails: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    // Log the error to console for debugging
    console.error('ErrorBoundary caught an error:', error);
    console.error('Error stack:', error.stack);
    
    // Check if this is a network/API error - don't show recovery mode for these
    const isNetworkError = 
      error.message?.includes('Network') ||
      error.message?.includes('fetch') ||
      error.message?.includes('Failed to fetch') ||
      error.message?.includes('Unable to initialize request security') ||
      error.message?.includes('CSRF') ||
      error.message?.includes('backend');
    
    if (isNetworkError) {
      // Don't trigger recovery mode for network/API errors - let the app handle them gracefully
      return { hasError: false, errorMessage: '', errorDetails: '' };
    }
    
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering interruption.',
      errorDetails: error?.stack || '',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '', errorDetails: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <main style={{ minHeight: '72svh', display: 'grid', placeItems: 'center', padding: '24px' }}>
          <div className="glass-panel" style={{ maxWidth: '520px', padding: '30px', textAlign: 'center', display: 'grid', gap: '14px' }}>
            <span className="pill-badge" style={{ marginInline: 'auto' }}>Safe Recovery Mode</span>
            <h1 style={{ fontFamily: 'var(--serif)', margin: 0, fontSize: 'clamp(1.5rem, 3vw, 2rem)' }}>
              Something interrupted this page.
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              {this.state.errorMessage}
            </p>
            {this.state.errorDetails && (
              <details style={{ textAlign: 'left', marginTop: '10px' }}>
                <summary style={{ cursor: 'pointer', marginBottom: '8px' }}>Error details (for debugging)</summary>
                <pre style={{ 
                  fontSize: '11px', 
                  background: 'rgba(0,0,0,0.1)', 
                  padding: '10px', 
                  borderRadius: '4px',
                  overflow: 'auto',
                  maxHeight: '200px',
                  margin: 0
                }}>
                  {this.state.errorDetails}
                </pre>
              </details>
            )}
            <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
              Your account, notifications, and saved bookings remain intact. You can retry rendering or reload the platform.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '6px' }}>
              <button type="button" className="button button-coral" onClick={this.handleReset}>
                Try again
              </button>
              <button type="button" className="button button-quiet" onClick={() => window.location.reload()}>
                Reload website
              </button>
            </div>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
