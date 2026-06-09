import { useState, useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { X, CheckCircle2, Search, Home as HomeIcon, Edit3, Star } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { topics } from './topics';

export default function Sidebar({ isOpen, closeSidebar }) {
  const { isLabCompleted, favoriteLabs } = useAppContext();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTopics = useMemo(() => {
    if (!searchQuery.trim()) return topics;
    
    const query = searchQuery.toLowerCase().trim();
    return topics
      .map(topic => {
        // Filter items within this topic
        const filteredItems = topic.items.filter(item => 
          item.name.toLowerCase().includes(query)
        );
        // If the category itself matches the query, keep all its items
        const isCategoryMatch = topic.category.toLowerCase().includes(query);
        const finalItems = isCategoryMatch ? topic.items : filteredItems;

        if (finalItems.length > 0) {
          return {
            ...topic,
            items: finalItems
          };
        }
        return null;
      })
      .filter(Boolean);
  }, [searchQuery]);

  const favoriteTopics = useMemo(() => {
    if (favoriteLabs.length === 0) return null;
    const items = [];
    topics.forEach((topic) => {
      topic.items.forEach((item) => {
        if (favoriteLabs.includes(item.path)) {
          items.push(item);
        }
      });
    });
    if (items.length === 0) return null;
    
    // Apply search filter to favorites too
    const filteredItems = searchQuery.trim() 
      ? items.filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase().trim()))
      : items;

    if (filteredItems.length === 0) return null;

    return {
      category: 'Favorites',
      icon: <Star className="w-4 h-4 text-amber-400" />,
      items: filteredItems
    };
  }, [favoriteLabs, searchQuery]);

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
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">Navigation</h3>
            <button onClick={closeSidebar} className="text-slate-400 hover:text-white cursor-pointer p-1 -mr-1 rounded-md hover:bg-white/5">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mobile Main Navigation */}
          <div className="flex flex-col gap-2 mb-8 md:hidden">
            <NavLink 
              to="/" 
              onClick={closeSidebar}
              className={({ isActive }) => `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-all font-bold ${isActive ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-[0_0_15px_rgba(0,255,255,0.15)]' : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'}`}
            >
              <HomeIcon className="w-4 h-4" />
              <span>Home</span>
            </NavLink>
            <NavLink 
              to="/whiteboard" 
              onClick={closeSidebar}
              className={({ isActive }) => `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-all font-bold ${isActive ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-[0_0_15px_rgba(0,255,255,0.15)]' : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'}`}
            >
              <Edit3 className="w-4 h-4" />
              <span>Whiteboard</span>
              <span className="ml-auto text-[9px] bg-amber-500/20 text-amber-500 border border-amber-500/30 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider shrink-0">WIP</span>
            </NavLink>
          </div>

          <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-6 hidden md:block">Course Curriculum</h3>
          <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-6 md:hidden">Course Curriculum</h3>
          
          {/* Sidebar Search Input */}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search curriculum..."
              className="w-full pl-9 pr-8 py-2 bg-black/40 border border-slate-800/80 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white text-[10px] bg-slate-800/60 hover:bg-slate-700/80 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider"
              >
                Clear
              </button>
            )}
          </div>

          {filteredTopics.length > 0 || favoriteTopics ? (
            <div className="space-y-8">
              {favoriteTopics && (
                <div>
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-[13px] tracking-wide mb-3 uppercase">
                    {favoriteTopics.icon}
                    <span>{favoriteTopics.category}</span>
                  </div>
                  <ul className="space-y-1 border-l border-amber-500/20 ml-2 pl-4">
                    {favoriteTopics.items.map((item, i) => (
                      <li key={`fav-${i}`}>
                        <NavLink
                          to={item.path}
                          className={({ isActive }) =>
                            `flex items-center justify-between py-1.5 text-[13px] transition-all ${
                              isActive 
                                ? 'text-cyan-400 font-bold' 
                                : 'text-slate-400 hover:text-white'
                            }`
                          }
                        >
                          <span className="truncate pr-2">{item.name}</span>
                          {isLabCompleted(item.path) && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          )}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              {filteredTopics.map((module, idx) => (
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
                              `flex items-center justify-between py-1.5 text-[13px] transition-all ${
                                isActive 
                                  ? 'text-cyan-400 font-bold' 
                                  : 'text-slate-400 hover:text-white'
                              }`
                            }
                          >
                            <span className="truncate pr-2">{item.name}</span>
                            {isLabCompleted(item.path) && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            )}
                          </NavLink>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center bg-[#0a0f1e]/20 border border-dashed border-slate-800/60 rounded-xl">
              <p className="text-slate-500 text-xs font-mono">No matching labs found</p>
              <button 
                onClick={() => setSearchQuery('')}
                className="mt-2 text-cyan-400 hover:text-cyan-300 font-bold text-xs underline cursor-pointer"
              >
                Reset Search
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
