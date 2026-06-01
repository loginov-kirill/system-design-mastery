import { NavLink } from 'react-router-dom';
import { Server, Database, Activity, GitMerge, ShieldAlert, Cpu } from 'lucide-react';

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

export default function Sidebar() {
  return (
    <aside className="w-64 border-r border-cyan-500/20 bg-[#050510] hidden md:flex flex-col h-full overflow-y-auto custom-scrollbar">
      <div className="p-6">
        <h3 className="text-xs font-black text-cyan-500 uppercase tracking-widest mb-6">Course Curriculum</h3>
        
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
                      <span className="block py-1.5 text-sm text-slate-600 cursor-not-allowed">
                        {item.name}
                        <span className="ml-2 text-[10px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded">Soon</span>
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
  );
}
