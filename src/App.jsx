import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Store from './Store';
import Admin from './Admin';
import './index.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Store />} />
        <Route path="/producto/:productId" element={<Store />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </Router>
  );
}

export default App;
