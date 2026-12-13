import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './styles/futura.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Keep error handling generic without logging sensitive user state
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="onboarding-shell">
          <div className="pixel-card empty-state" style={{ maxWidth: 420 }}>
            <h1 className="empty-state-title">Something went wrong</h1>
            <p className="empty-state-copy">
              Futura hit an unexpected error while loading your view. Reload to recover safely.
            </p>
            <button type="button" className="btn-primary" onClick={this.handleReload}>
              Reload Futura
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

// Recover cleanly if a newly deployed Vite bundle invalidates an older lazy chunk
window.addEventListener('vite:preloadError', () => {
  window.location.reload();
});

try {
  registerSW({
    immediate: true,
    onRegisterError() {
      // Offline SW registration failure should never block app startup
    },
  });
} catch {
  // Continue booting even if service workers are unavailable
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </StrictMode>
  );
}
