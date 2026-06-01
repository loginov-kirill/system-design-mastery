import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import LoadBalancerLab from './labs/LoadBalancerLab';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Layout wrapper for the whole app */}
        <Route path="/" element={<Layout />}>
          
          {/* Landing Page */}
          <Route index element={<Home />} />
          
          {/* Learning Section */}
          <Route path="learn">
            <Route index element={<Navigate to="/learn/load-balancing" replace />} />
            
            <Route path="load-balancing" element={<LoadBalancerLab />} />
            
          </Route>
          
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
