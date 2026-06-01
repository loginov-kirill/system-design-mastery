import { NavLink } from 'react-router-dom';
import { Server, Database, Globe, Cpu, X, Mail, Shield, LayoutGrid } from 'lucide-react';

const topics = [
  {
    category: '1. Foundations',
    icon: <Globe className="w-4 h-4 text-blue-400" />,
    items: [
      { name: 'DNS & Networking', path: '/learn/dns', disabled: false },
      { name: 'Client-Server Model', path: '/learn/client-server', disabled: false },
      { name: 'Monolith to Microservices', path: '/learn/microservices', disabled: false },
    ]
  },
  {
    category: '2. Compute & Scaling',
    icon: <Server className="w-4 h-4 text-cyan-400" />,
    items: [
      { name: 'Vertical vs Horizontal', path: '/learn/scaling', disabled: false },
      { name: 'Load Balancing', path: '/learn/load-balancing', disabled: false },
      { name: 'Reverse Proxy', path: '/learn/reverse-proxies', disabled: false },
      { name: 'API Gateway', path: '/learn/api-gateway', disabled: false },
    ]
  },
  {
    category: '3. Data & Storage',
    icon: <Database className="w-4 h-4 text-purple-400" />,
    items: [
      { name: 'SQL vs NoSQL', path: '/learn/databases', disabled: false },
      { name: 'CAP Theorem', path: '/learn/cap-theorem', disabled: false },
      { name: 'Replication', path: '/learn/replication', disabled: true },
      { name: 'Sharding & Partitioning', path: '/learn/sharding', disabled: true },
    ]
  },
  {
    category: '4. Performance',
    icon: <Cpu className="w-4 h-4 text-yellow-400" />,
    items: [
      { name: 'Caching Strategies', path: '/learn/caching', disabled: true },
      { name: 'Content Delivery (CDN)', path: '/learn/cdn', disabled: true },
    ]
  },
  {
    category: '5. Messaging & Events',
    icon: <Mail className="w-4 h-4 text-emerald-400" />,
    items: [
      { name: 'Message Queues', path: '/learn/message-queues', disabled: true },
      { name: 'Pub/Sub Systems', path: '/learn/pub-sub', disabled: true },
      { name: 'Event-Driven Design', path: '/learn/event-driven', disabled: true },
    ]
  },
  {
      category: '6. Advanced Concepts',
      icon: <Shield className="w-4 h-4 text-rose-400" />,
      items: [
        { name: 'Rate Limiting', path: '/learn/rate-limiting', disabled: false },
        { name: 'Consistent Hashing', path: '/learn/consistent-hashing', disabled: false },
        { name: 'Distributed Locking', path: '/learn/distributed-locking', disabled: false },
    ]
  },
  {
    category: '7. System Cases',
    icon: <LayoutGrid className="w-4 h-4 text-indigo-400" />,
    items: [
      { name: 'URL Shortener', path: '/learn/case-url-shortener', disabled: false },
      { name: 'Chat Application', path: '/learn/case-chat-app', disabled: false },
    ]
  }
];

export default function Sidebar({ isOpen, closeSidebar }) {
  return (
    <>
      {/* Mobile Overlay Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-[#050510]/80 backdrop-blur-sm z-30 md:hidden"
          onClick={closeSidebar}
        />
      )}

      <aside className={`absolute top-0 left-0 h-full md:relative z-40 w-64 md:w-72 border-r border-cyan-500/20 bg-[#050510] flex flex-col overflow-y-auto custom-scrollbar transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0 shadow-[10px_0_30px_rgba(0,0,0,0.5)]' : '-translate-x-full'} md:translate-x-0 md:shadow-none`}>
        <div className="p-5 md:p-6 pb-20">
          <div className="flex justify-between items-center mb-6 md:hidden">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">Curriculum</h3>
            <button onClick={closeSidebar} className="text-slate-400 hover:text-white cursor-pointer p-1 -mr-1 rounded-md hover:bg-white/5">
              <X className="w-5 h-5" />
            </button>
          </div>
          <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-6 hidden md:block">Course Curriculum</h3>
          
          <div className="space-y-8">
            {topics.map((module, idx) => (
              <div key={idx}>
                <div className="flex items-center gap-2 text-white font-bold text-[13px] tracking-wide mb-3 uppercase">
                  {module.icon}
                  <span>{module.category}</span>
                </div>
                <ul className="space-y-1 border-l border-slate-800 ml-2 pl-4">
                  {module.items.map((item, i) => (
                    <li key={i}>
                      {item.disabled ? (
                        <span className="flex items-center py-1.5 text-[13px] text-slate-600 cursor-not-allowed">
                          <span className="truncate">{item.name}</span>
                          <span className="ml-2 text-[9px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider shrink-0">Soon</span>
                        </span>
                      ) : (
                        <NavLink
                          to={item.path}
                          className={({ isActive }) =>
                            `block py-1.5 text-[13px] transition-all ${
                              isActive 
                                ? 'text-cyan-400 font-bold' 
                                : 'text-slate-400 hover:text-white'
                            }`
                          }
                        >
                          {item.name}
                        </NavLink>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </>
  );
}
