import { useState, useMemo, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  X,
  CheckCircle2,
  Search,
  Home as HomeIcon,
  Edit3,
  Star,
  ChevronDown,
  ChevronRight,
  Trophy,
  Sparkles,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { topics } from './topics';

const SIDEBAR_FEATURED = [
  { name: 'RAG Pipeline', path: '/learn/rag-pipeline', tag: 'AI' },
  { name: 'Agentic ReAct', path: '/learn/agent-react', tag: 'AI' },
  { name: 'Agent Swarm', path: '/learn/agent-swarm', tag: 'AI' },
  { name: 'Raft Consensus', path: '/learn/raft-consensus', tag: 'Core' },
];

export default function Sidebar({ isOpen, closeSidebar, desktopVisible = true }) {
  const { isLabCompleted, favoriteLabs } = useAppContext();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');

  const activeCategoryName = useMemo(() => {
    const match = topics.find((topic) =>
      topic.items.some((item) => item.path === location.pathname)
    );
    return match ? match.category : '1. Foundations';
  }, [location.pathname]);

  const [expandedCategories, setExpandedCategories] = useState(() => ({
    '1. Foundations': true,
    [activeCategoryName]: true,
  }));

  // Auto-expand category containing the currently active lab
  useEffect(() => {
    setExpandedCategories((prev) =>
      prev[activeCategoryName] ? prev : { ...prev, [activeCategoryName]: true }
    );
  }, [activeCategoryName]);

  const toggleCategory = (categoryName) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryName]: !prev[categoryName],
    }));
  };

  const filteredTopics = useMemo(() => {
    if (!searchQuery.trim()) return topics;

    const query = searchQuery.toLowerCase().trim();
    return topics
      .map((topic) => {
        const filteredItems = topic.items.filter((item) => item.name.toLowerCase().includes(query));
        const isCategoryMatch = topic.category.toLowerCase().includes(query);
        const finalItems = isCategoryMatch ? topic.items : filteredItems;

        if (finalItems.length > 0) {
          return {
            ...topic,
            items: finalItems,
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
        if (!item.disabled && favoriteLabs.includes(item.path)) {
          items.push(item);
        }
      });
    });
    if (items.length === 0) return null;

    const filteredItems = searchQuery.trim()
      ? items.filter((item) => item.name.toLowerCase().includes(searchQuery.toLowerCase().trim()))
      : items;

    if (filteredItems.length === 0) return null;

    return {
      category: 'Favorites',
      icon: <Star className="w-4 h-4 text-amber-400" />,
      items: filteredItems,
    };
  }, [favoriteLabs, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;

  return (
    <>
      {/* Mobile Overlay Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-[#050510]/80 backdrop-blur-sm z-30 md:hidden"
          onClick={closeSidebar}
        />
      )}

      <aside
        aria-label="Course Curriculum"
        className={`absolute top-0 left-0 h-full z-40 w-72 shrink-0 border-r border-cyan-500/20 bg-gradient-to-b from-[#0d1424]/95 via-[#070b15]/95 to-[#090e1c]/95 backdrop-blur-md flex flex-col overflow-y-auto custom-scrollbar transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0 shadow-[10px_0_30px_rgba(0,0,0,0.6)]' : '-translate-x-full'
        } ${desktopVisible ? 'md:static md:translate-x-0 md:shadow-none' : 'md:hidden'}`}
      >
        <div className="p-5 pb-20 relative z-10">
          {/* Mobile Header */}
          <div className="flex justify-between items-center mb-5 md:hidden">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
              Navigation
            </h3>
            <button
              type="button"
              onClick={closeSidebar}
              aria-label="Close navigation"
              className="text-slate-400 hover:text-white cursor-pointer p-1 -mr-1 rounded-md hover:bg-white/5"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Links (Home, Whiteboard, Challenges) */}
          <div className="flex flex-col gap-1.5 mb-6 pb-5 border-b border-slate-800/80">
            <NavLink
              to="/"
              end
              onClick={closeSidebar}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all font-semibold ${
                  isActive
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/25'
                    : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`
              }
            >
              <HomeIcon className="w-4 h-4 shrink-0" />
              <span>All Modules (Home)</span>
            </NavLink>

            <div
              aria-disabled="true"
              title="Whiteboard Sandbox (Coming soon)"
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 border border-transparent cursor-not-allowed select-none"
            >
              <span className="flex items-center gap-2.5">
                <Edit3 className="w-4 h-4 shrink-0 text-slate-600" />
                <span>Whiteboard</span>
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-500 border border-slate-700/50 font-mono uppercase tracking-wider">
                Soon
              </span>
            </div>

            <div
              aria-disabled="true"
              title="Architecture Challenges (Coming soon)"
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 border border-transparent cursor-not-allowed select-none md:hidden"
            >
              <span className="flex items-center gap-2.5">
                <Trophy className="w-4 h-4 shrink-0 text-slate-600" />
                <span>Challenges</span>
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-500 border border-slate-700/50 font-mono uppercase tracking-wider">
                Soon
              </span>
            </div>
          </div>

          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">
            Course Curriculum
          </h3>

          {/* Sidebar Search Input */}
          <div className="relative mb-5">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search curriculum..."
              aria-label="Search curriculum"
              className="w-full pl-9 pr-12 py-2 bg-black/40 border border-slate-800/80 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-[10px] bg-slate-800/80 hover:bg-slate-700 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {filteredTopics.length > 0 || favoriteTopics ? (
            <div className="space-y-4">
              {favoriteTopics && (
                <div className="pb-2 border-b border-amber-500/15">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-xs tracking-wide mb-2 uppercase">
                    {favoriteTopics.icon}
                    <span>{favoriteTopics.category}</span>
                    <span className="ml-auto text-[11px] font-mono text-amber-400/70">
                      {favoriteTopics.items.length}
                    </span>
                  </div>
                  <ul className="space-y-1 border-l border-amber-500/20 ml-2 pl-3">
                    {favoriteTopics.items.map((item, i) => (
                      <li key={`fav-${i}`}>
                        <NavLink
                          to={item.path}
                          onClick={closeSidebar}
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

              {!isSearching && (
                <div className="pb-3 border-b border-emerald-500/15">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 text-emerald-400 font-bold text-[11px] tracking-wider uppercase">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Featured &amp; AI</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedCategories((prev) => ({ ...prev, '13. AI Engineering': true }));
                        setTimeout(() => {
                          document
                            .getElementById('sidebar-cat-ai-engineering')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 40);
                      }}
                      className="text-[10px] font-mono font-semibold text-emerald-400/85 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 px-1.5 py-0.5 rounded transition-colors cursor-pointer"
                    >
                      <span>All 29 AI →</span>
                    </button>
                  </div>
                  <ul className="space-y-0.5 border-l border-emerald-500/20 ml-2 pl-3">
                    {SIDEBAR_FEATURED.map((item) => (
                      <li key={`feat-${item.path}`}>
                        <NavLink
                          to={item.path}
                          onClick={closeSidebar}
                          className={({ isActive }) =>
                            `flex items-center justify-between py-1 px-2 -ml-2 rounded-md text-[13px] transition-all ${
                              isActive
                                ? 'bg-cyan-500/10 text-cyan-400 font-bold'
                                : 'text-slate-300 hover:text-white hover:bg-white/5'
                            }`
                          }
                        >
                          <span className="truncate pr-2">{item.name}</span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            {isLabCompleted(item.path) ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            ) : (
                              <span
                                className={`text-[9px] font-mono uppercase px-1 py-0.2 rounded border ${
                                  item.tag === 'AI'
                                    ? 'text-emerald-400/90 bg-emerald-500/10 border-emerald-500/20'
                                    : 'text-cyan-400/80 bg-cyan-500/10 border-cyan-500/20'
                                }`}
                              >
                                {item.tag}
                              </span>
                            )}
                          </span>
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {filteredTopics.map((module) => {
                const isExpanded = isSearching || Boolean(expandedCategories[module.category]);
                const activeItems = module.items.filter((it) => !it.disabled);
                const isModuleDisabled = activeItems.length === 0;
                const completedInModule = activeItems.filter((it) =>
                  isLabCompleted(it.path)
                ).length;
                const isAiModule = module.category === '13. AI Engineering';

                return (
                  <div
                    key={module.category}
                    id={isAiModule ? 'sidebar-cat-ai-engineering' : undefined}
                  >
                    <button
                      type="button"
                      onClick={() => toggleCategory(module.category)}
                      aria-expanded={isExpanded}
                      className={`w-full flex items-center gap-2 text-left font-bold text-[12px] tracking-wide py-1.5 uppercase cursor-pointer group ${
                        isModuleDisabled
                          ? 'text-slate-500 hover:text-slate-400'
                          : 'text-slate-200 hover:text-white'
                      }`}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 shrink-0" />
                      )}
                      <span className={`shrink-0 ${isModuleDisabled ? 'opacity-45' : ''}`}>
                        {module.icon}
                      </span>
                      <span className="truncate flex-1">{module.category}</span>
                      {isModuleDisabled ? (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 bg-slate-800/80 text-slate-500 uppercase tracking-wider">
                          Soon
                        </span>
                      ) : (
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                            completedInModule === activeItems.length && activeItems.length > 0
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-slate-800/80 text-slate-400'
                          }`}
                        >
                          {completedInModule}/{activeItems.length}
                        </span>
                      )}
                    </button>

                    {isExpanded && (
                      <ul className="space-y-0.5 border-l border-slate-800 ml-3 pl-3 mt-1 mb-2">
                        {module.items.map((item) => (
                          <li key={item.path}>
                            {item.disabled ? (
                              <span className="flex items-center py-1.5 text-[13px] text-slate-600 cursor-not-allowed">
                                <span className="truncate">{item.name}</span>
                                <span className="ml-2 text-[10px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider shrink-0">
                                  Soon
                                </span>
                              </span>
                            ) : (
                              <NavLink
                                to={item.path}
                                onClick={closeSidebar}
                                className={({ isActive }) =>
                                  `flex items-center justify-between py-1.5 px-2 -ml-2 rounded-md text-[13px] transition-all ${
                                    isActive
                                      ? 'bg-cyan-500/10 text-cyan-400 font-bold'
                                      : 'text-slate-400 hover:text-white hover:bg-white/5'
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
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center bg-[#0a0f1e]/20 border border-dashed border-slate-800/60 rounded-xl">
              <p className="text-slate-500 text-xs font-mono">No matching labs found</p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-2 text-cyan-400 hover:text-cyan-300 font-bold text-xs underline cursor-pointer"
              >
                Reset Search
              </button>
            </div>
          )}

          {/* Creator & Community Attribution */}
          <div className="mt-8 pt-5 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-mono text-[10px] uppercase tracking-wider">
                100% Free &amp; Ad-Free
              </span>
              <a
                href="https://solotounicorn.com"
                target="_blank"
                rel="noreferrer"
                className="text-cyan-400/90 hover:text-cyan-300 font-medium transition-colors"
              >
                solotounicorn.com
              </a>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Built by{' '}
              <a
                href="https://x.com/solotounicorn"
                target="_blank"
                rel="noreferrer"
                className="text-slate-200 hover:text-cyan-400 font-semibold transition-colors"
              >
                Kirill Login
              </a>
              . New architecture &amp; AI engineering deep dives every week:
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <a
                href="https://x.com/solotounicorn"
                target="_blank"
                rel="noreferrer"
                className="px-2 py-1 rounded-md bg-white/[0.04] hover:bg-cyan-500/15 border border-slate-800 hover:border-cyan-500/35 text-slate-300 hover:text-cyan-300 font-mono text-[10px] transition-all"
              >
                X @solotounicorn
              </a>
              <a
                href="https://www.threads.com/@solotounicorn"
                target="_blank"
                rel="noreferrer"
                className="px-2 py-1 rounded-md bg-white/[0.04] hover:bg-white/10 border border-slate-800 text-slate-400 hover:text-white font-mono text-[10px] transition-all"
              >
                Threads
              </a>
              <a
                href="https://www.linkedin.com/in/loginov-kirill/"
                target="_blank"
                rel="noreferrer"
                className="px-2 py-1 rounded-md bg-white/[0.04] hover:bg-white/10 border border-slate-800 text-slate-400 hover:text-white font-mono text-[10px] transition-all"
              >
                LinkedIn
              </a>
              <a
                href="https://www.instagram.com/solotounicorn/"
                target="_blank"
                rel="noreferrer"
                className="px-2 py-1 rounded-md bg-white/[0.04] hover:bg-white/10 border border-slate-800 text-slate-400 hover:text-white font-mono text-[10px] transition-all"
              >
                IG
              </a>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
