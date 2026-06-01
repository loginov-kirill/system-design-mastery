import { NavLink } from 'react-router-dom';
import { Server, Database, Activity, Cpu, X } from 'lucide-react';

const topics = [
  {
    category: 'Module 1: Basics',
    icon: <Activity className="w-4 h-4" />,
    items: [
      { name: 'Client-Server Model', path: '/learn/client-server', disabled: true },
      { name: 'DNS & IP', path: '/learn/dns', disabled: true },
    ]
  },
  {
    category: 'Module 2: Scaling',
    icon: <Server className="w-4 h-4" />,
    items: [
      { name: 'Vertical vs Horizontal', path: '/learn/scaling', disabled: true },
      { name: 'Load Balancing', path: '/learn/load-balancing', disabled: false },
      { name: 'Reverse Proxies', path: '/learn/reverse-proxies', disabled: true },
    ]
  },
  {
    category: 'Module 3: Data',
    icon: <Database className="w-4 h-4" />,
    items: [
      { name: 'Relational vs NoSQL', path: '/learn/databases', disabled: true },
      { name: 'Replication', path: '/learn/replication', disabled: true },
      { name: 'Sharding', path: '/learn/sharding', disabled: true },
    ]
  },
  {
    category: 'Module 4: Performance',
    icon: <Cpu className="w-4 h-4" />,
    items: [
      { name: 'Caching Strategies', path: '/learn/caching', disabled: true },
      { name: 'Content Delivery (CDN)', path: '/learn/cdn', disabled: true },
    ]
  },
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

      <aside className={`absolute top-0 left-0 h-full md:relative z-40 w-64 border-r border-cyan-500/20 bg-[#050510] flex flex-col overflow-y-auto custom-scrollbar transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0 shadow-[10px_0_30px_rgba(0,0,0,0.5)]' : '-translate-x-full'} md:translate-x-0 md:shadow-none`}>
        <div className="p-5 md:p-6">
          <div className="flex justify-between items-center mb-6 md:hidden">
            <h3 className="text-xs font-black text-cyan-500 uppercase tracking-widest">Menu</h3>
            <button onClick={closeSidebar} className="text-slate-400 hover:text-white cursor-pointer p-1 -mr-1 rounded-md hover:bg-white/5">
              <X className="w-5 h-5" />
            </button>
          </div>
          <h3 className="text-xs font-black text-cyan-500 uppercase tracking-widest mb-6 hidden md:block">Course Curriculum</h3>
          
          <div className="space-y-8">
            {topics.map((module, idx) => (
              <div key={idx}>
                <div className="flex items-center gap-2 text-slate-300 font-bold text-sm mb-3">
                  {module.icon}
                  <span>{module.category}</span>
                </div>
                <ul className="space-y-1 border-l border-slate-800 ml-2 pl-4">
                  {module.items.map((item, i) => (
                    <li key={i}>
                      {item.disabled ? (
                        <span className="flex items-center py-1.5 text-sm text-slate-600 cursor-not-allowed">
                          <span className="truncate">{item.name}</span>
                          <span className="ml-2 text-[9px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded shrink-0">Soon</span>
                        </span>
                      ) : (
                        <NavLink
                          to={item.path}
                          className={({ isActive }) =>
                            `block py-1.5 text-sm transition-all ${
                              isActive 
                                ? 'text-cyan-400 font-medium' 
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