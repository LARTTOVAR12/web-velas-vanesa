import { Component, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Store from './Store';

const lazyWithRetry = (importer) =>
  lazy(() =>
    importer().catch((err) => {
      const reloadedKey = 'velas_chunk_reloaded';
      const hasReloaded = (() => {
        try {
          return sessionStorage.getItem(reloadedKey) === '1';
        } catch {
          return false;
        }
      })();
      if (!hasReloaded && typeof window !== 'undefined') {
        try {
          sessionStorage.setItem(reloadedKey, '1');
        } catch {
          // ignore
        }
        window.location.reload();
        return new Promise(() => {});
      }
      throw err;
    })
  );

const Admin = lazyWithRetry(() => import('./Admin'));

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      console.error('Error capturado por AppErrorBoundary:', error);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center', backgroundColor: '#fcf9f8', color: '#1c1b1b' }}>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.75rem' }}>Ocurrió un problema inesperado</h1>
          <p style={{ color: '#51443b', marginBottom: '1.5rem', maxWidth: '420px' }}>
            No te preocupes, puedes recargar la página para continuar navegando en Velitas Vanesa.
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => window.location.reload()}
          >
            Recargar página
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  return (
    <AppErrorBoundary>
      <Router>
        <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>Cargando...</div>}>
          <Routes>
            <Route path="/" element={<Store />} />
            <Route path="/producto/:productId" element={<Store />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Router>
    </AppErrorBoundary>
  );
}

export default App;
