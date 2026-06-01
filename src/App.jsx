import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import LoadBalancerLab from './labs/LoadBalancerLab';
import ReverseProxyLab from './labs/ReverseProxyLab';
import ApiGatewayLab from './labs/ApiGatewayLab';
import CapTheoremLab from './labs/CapTheoremLab';
import DnsLab from './labs/DnsLab';
import ClientServerLab from './labs/ClientServerLab';
import MicroservicesLab from './labs/MicroservicesLab';
import ScalingLab from './labs/ScalingLab';
import SqlVsNoSqlLab from './labs/SqlVsNoSqlLab';
import ChatAppLab from './labs/ChatAppLab';
import ConsistentHashingLab from './labs/ConsistentHashingLab';
import DistributedLockingLab from './labs/DistributedLockingLab';
import RateLimitingLab from './labs/RateLimitingLab';
import UrlShortenerLab from './labs/UrlShortenerLab';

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
            <Route index element={<Navigate to="/learn/dns" replace />} />
            
            <Route path="dns" element={<DnsLab />} />
            <Route path="client-server" element={<ClientServerLab />} />
            <Route path="microservices" element={<MicroservicesLab />} />
            <Route path="scaling" element={<ScalingLab />} />
            <Route path="load-balancing" element={<LoadBalancerLab />} />
            <Route path="reverse-proxies" element={<ReverseProxyLab />} />
            <Route path="api-gateway" element={<ApiGatewayLab />} />
            <Route path="cap-theorem" element={<CapTheoremLab />} />
            <Route path="databases" element={<SqlVsNoSqlLab />} />
            <Route path="rate-limiting" element={<RateLimitingLab />} />
            <Route path="consistent-hashing" element={<ConsistentHashingLab />} />
            <Route path="distributed-locking" element={<DistributedLockingLab />} />
            <Route path="case-url-shortener" element={<UrlShortenerLab />} />
            <Route path="case-chat-app" element={<ChatAppLab />} />
            
          </Route>
          
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
