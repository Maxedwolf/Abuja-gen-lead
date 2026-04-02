import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let errorMessage = 'Something went wrong.';
      try {
        const firestoreError = JSON.parse(this.state.error?.message || '{}');
        if (firestoreError.error) {
          errorMessage = `Firestore Error: ${firestoreError.error} during ${firestoreError.operationType} on ${firestoreError.path}`;
        }
      } catch (e) {
        errorMessage = this.state.error?.message || errorMessage;
      }

      return (
        <div style={{ padding: 40, textAlign: 'center', background: 'var(--bg)', color: 'var(--text)', height: '100vh' }}>
          <h2 style={{ color: 'var(--gold)', marginBottom: 16 }}>Application Error</h2>
          <p style={{ color: 'var(--text-dim)', marginBottom: 24 }}>{errorMessage}</p>
          <button 
            onClick={() => window.location.reload()}
            style={{ background: 'var(--gold)', color: '#000', border: 'none', padding: '10px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}
          >
            Reload Application
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
