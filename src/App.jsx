import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Store from './Store';
import './index.css';

const Admin = lazy(() => import('./Admin'));

function App() {
  return (
    <Router>
      <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>Cargando...</div>}>
        <Routes>
          <Route path="/" element={<Store />} />
          <Route path="/producto/:productId" element={<Store />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
