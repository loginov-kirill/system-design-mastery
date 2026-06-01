import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import LoadBalancerLab from './labs/LoadBalancerLab';

// Temporary placeholder for missing labs
const Placeholder = ({ title }) => (
  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-[#050510]">
    <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
    <p>This interactive lab is currently under construction.</p>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Layout wrapper for the whole app */}
        <Route path="/" element={<Layout />}>
          
          {/* Landing Page */}
          <Route index element={<Home />} />
          
          {/* Learning Section (Has Sidebar via Layout, but renders specific labs in Outlet) */}
          <Route path="learn">
            <Route index element={<Navigate to="/learn/load-balancing" replace />} />
            
            <Route path="load-balancing" element={<LoadBalancerLab />} />
            
            {/* Placeholders for links that exist in Sidebar but aren't built yet */}
            <Route path="client-server" element={<Placeholder title="Client-Server Model" />} />
            <Route path="dns" element={<Placeholder title="DNS & IP" />} />
            <Route path="scaling" element={<Placeholder title="Vertical vs Horizontal" />} />
            <Route path="reverse-proxies" element={<Placeholder title="Reverse Proxies" />} />
            <Route path="databases" element={<Placeholder title="Relational vs NoSQL" />} />
            <Route path="replication" element={<Placeholder title="Replication" />} />
            <Route path="sharding" element={<Placeholder title="Sharding" />} />
            <Route path="caching" element={<Placeholder title="Caching Strategies" />} />
            <Route path="cdn" element={<Placeholder title="Content Delivery Network" />} />
          </Route>
          
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
