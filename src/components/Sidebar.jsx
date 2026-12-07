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
  Layers,
  ArrowUpRight,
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
      icon: <Star className="w-3.5 h-3.5 text-amber-500" />,
      items: filteredItems,
    };
  }, [favoriteLabs, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;

  return (
    <>
      {/* Mobile Overlay Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-[2px] z-30 md:hidden"
          onClick={closeSidebar}
        />
      )}

      <aside
        aria-label="Course Curriculum"
        className={`absolute top-0 left-0 h-full z-40 w-72 shrink-0 border-r border-[var(--sb-border)] bg-[var(--sb-panel)] flex flex-col overflow-y-auto custom-scrollbar transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        } ${desktopVisible ? 'md:static md:translate-x-0 md:shadow-none' : 'md:hidden'}`}
      >
        <div className="p-4 pb-20 relative z-10">
          {/* Mobile Header */}
          <div className="flex justify-between items-center mb-4 md:hidden">
            <h3 className="text-[11px] font-semibold text-[var(--sb-ink-muted)] uppercase tracking-wider">
              Navigation
            </h3>
            <button
              type="button"
              onClick={closeSidebar}
              aria-label="Close navigation"
              className="text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] cursor-pointer p-1 -mr-1 rounded-md hover:bg-[var(--sb-surface-elevated)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Links (Home, Whiteboard, Challenges) */}
          <div className="flex flex-col gap-1 mb-5 pb-4 border-b border-[var(--sb-border)]">
            <NavLink
              to="/"
              end
              onClick={closeSidebar}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs transition-colors font-medium ${
                  isActive
                    ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)] border border-[var(--sb-border-strong)]'
                    : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] border border-transparent'
                }`
              }
            >
              <HomeIcon className="w-3.5 h-3.5 shrink-0" />
              <span>All Modules (Home)</span>
            </NavLink>

            <NavLink
              to="/whiteboard"
              onClick={closeSidebar}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors font-medium ${
                  isActive
                    ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)] border border-[var(--sb-border-strong)]'
                    : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] border border-transparent'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Edit3 className="w-3.5 h-3.5 shrink-0" />
                <span>Whiteboard</span>
              </span>
              <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-[var(--sb-accent-soft)] text-[var(--sb-accent-ink)] border border-[var(--sb-accent-border)] font-mono">
                Studio
              </span>
            </NavLink>

            <div
              aria-disabled="true"
              title="Architecture Challenges (Coming soon)"
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium text-[var(--sb-ink-muted)] opacity-75 cursor-not-allowed select-none md:hidden"
            >
              <span className="flex items-center gap-2.5">
                <Trophy className="w-3.5 h-3.5 shrink-0 opacity-70" />
                <span>Challenges</span>
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] text-[var(--sb-ink-muted)] border border-[var(--sb-border)] font-mono">
                Soon
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-[11px] font-semibold text-[var(--sb-ink-muted)] uppercase tracking-wider">
              Curriculum
            </h3>
          </div>

          {/* Sidebar Search Input */}
          <div className="relative mb-4">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--sb-ink-muted)] w-3.5 h-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search curriculum..."
              aria-label="Search curriculum"
              className="w-full pl-8 pr-12 py-1.5 bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] rounded-lg text-xs text-[var(--sb-ink)] placeholder-[var(--sb-ink-muted)] focus:outline-none focus:border-[var(--sb-border-strong)] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] text-[10px] bg-[var(--sb-surface)] hover:bg-[var(--sb-surface-elevated)] border border-[var(--sb-border)] px-1.5 py-0.5 rounded font-medium cursor-pointer"
              >
                <span>Clear</span>
              </button>
            )}
          </div>

          {filteredTopics.length > 0 || favoriteTopics ? (
            <div className="space-y-3.5">
              {favoriteTopics && (
                <div className="pb-3 border-b border-[var(--sb-border)]">
                  <div className="flex items-center gap-2 text-[var(--sb-ink)] font-semibold text-[11px] tracking-wide mb-1.5 uppercase">
                    {favoriteTopics.icon}
                    <span>{favoriteTopics.category}</span>
                    <span className="ml-auto text-[10px] font-mono text-[var(--sb-ink-muted)]">
                      {favoriteTopics.items.length}
                    </span>
                  </div>
                  <ul className="space-y-0.5 border-l border-[var(--sb-border)] ml-2 pl-3">
                    {favoriteTopics.items.map((item, i) => (
                      <li key={`fav-${i}`}>
                        <NavLink
                          to={item.path}
                          onClick={closeSidebar}
                          className={({ isActive }) =>
                            `flex items-center justify-between py-1 px-2 -ml-2 rounded-md text-[12.5px] transition-colors ${
                              isActive
                                ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)] font-semibold'
                                : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
                            }`
                          }
                        >
                          <span className="truncate pr-2">{item.name}</span>
                          {isLabCompleted(item.path) && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          )}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {!isSearching && (
                <div className="pb-3 border-b border-[var(--sb-border)]">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 text-[var(--sb-ink-muted)] font-semibold text-[11px] tracking-wider uppercase">
                      <Layers className="w-3.5 h-3.5 text-[var(--sb-accent-ink)] shrink-0" />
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
                      className="text-[10px] font-mono font-medium text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] bg-[var(--sb-surface-subtle)] hover:bg-[var(--sb-surface-elevated)] border border-[var(--sb-border)] px-1.5 py-0.5 rounded transition-colors cursor-pointer"
                    >
                      <span>All 29 AI</span>
                    </button>
                  </div>
                  <ul className="space-y-0.5 border-l border-[var(--sb-border)] ml-2 pl-3">
                    {SIDEBAR_FEATURED.map((item) => (
                      <li key={`feat-${item.path}`}>
                        <NavLink
                          to={item.path}
                          onClick={closeSidebar}
                          className={({ isActive }) =>
                            `flex items-center justify-between py-1 px-2 -ml-2 rounded-md text-[12.5px] transition-colors ${
                              isActive
                                ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)] font-semibold'
                                : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
                            }`
                          }
                        >
                          <span className="truncate pr-2">{item.name}</span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            {isLabCompleted(item.path) ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            ) : (
                              <span className="text-[9.5px] font-mono px-1.5 py-0.2 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink-muted)]">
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
                      className={`w-full flex items-center gap-2 text-left font-semibold text-[12px] tracking-tight py-1.5 cursor-pointer group ${
                        isModuleDisabled
                          ? 'text-[var(--sb-ink-muted)] opacity-75'
                          : 'text-[var(--sb-ink)] hover:text-[var(--sb-ink)]'
                      }`}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--sb-ink-muted)] group-hover:text-[var(--sb-ink)] shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-[var(--sb-ink-muted)] group-hover:text-[var(--sb-ink)] shrink-0" />
                      )}
                      <span
                        className={`shrink-0 ${isModuleDisabled ? 'opacity-45' : 'opacity-85'}`}
                      >
                        {module.icon}
                      </span>
                      <span className="truncate flex-1">{module.category}</span>
                      {isModuleDisabled ? (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink-muted)]">
                          Soon
                        </span>
                      ) : (
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                            completedInModule === activeItems.length && activeItems.length > 0
                              ? 'bg-emerald-500/12 text-emerald-500 border border-emerald-500/20'
                              : 'bg-[var(--sb-surface-subtle)] text-[var(--sb-ink-muted)]'
                          }`}
                        >
                          {completedInModule}/{activeItems.length}
                        </span>
                      )}
                    </button>

                    {isExpanded && (
                      <ul className="space-y-0.5 border-l border-[var(--sb-border)] ml-2.5 pl-3 mt-0.5 mb-2">
                        {module.items.map((item) => (
                          <li key={item.path}>
                            {item.disabled ? (
                              <span className="flex items-center py-1 text-[12.5px] text-[var(--sb-ink-muted)] opacity-70 cursor-not-allowed">
                                <span className="truncate">{item.name}</span>
                                <span className="ml-2 text-[9.5px] bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] text-[var(--sb-ink-muted)] px-1.5 py-0.5 rounded font-mono shrink-0">
                                  Soon
                                </span>
                              </span>
                            ) : (
                              <NavLink
                                to={item.path}
                                onClick={closeSidebar}
                                className={({ isActive }) =>
                                  `flex items-center justify-between py-1.5 px-2 -ml-2 rounded-md text-[12.5px] transition-colors ${
                                    isActive
                                      ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)] font-semibold'
                                      : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
                                  }`
                                }
                              >
                                <span className="truncate pr-2">{item.name}</span>
                                {isLabCompleted(item.path) && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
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
            <div className="py-8 text-center bg-[var(--sb-surface-subtle)] border border-dashed border-[var(--sb-border-strong)] rounded-lg">
              <p className="text-[var(--sb-ink-muted)] text-xs font-mono">No matching labs found</p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-2 text-[var(--sb-ink)] hover:underline font-medium text-xs cursor-pointer"
              >
                <span>Reset Search</span>
              </button>
            </div>
          )}

          {/* Open-Source Repo & Creator Free AI Skills Bridge */}
          <div className="mt-6 pt-4 border-t border-[var(--sb-border)] space-y-2.5">
            <a
              href="https://github.com/loginov-kirill/system-design-mastery"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open-Source GitHub Repository"
              className="group flex items-center justify-between gap-2 rounded-lg border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] bg-[var(--sb-surface-subtle)] hover:bg-[var(--sb-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <svg
                  viewBox="0 0 24 24"
                  className="w-3.5 h-3.5 fill-current shrink-0"
                  aria-hidden="true"
                >
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.4-5.26 5.68.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                <span className="truncate">Open-Source on GitHub</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[var(--sb-ink-muted)] shrink-0">
                <span>MIT</span>
                <ArrowUpRight className="w-3 h-3 group-hover:text-[var(--sb-ink)] transition-colors" />
              </span>
            </a>

            <a
              href="https://solotounicorn.com/resources?pack=starter&utm_source=systemblocks&utm_medium=sidebar&utm_campaign=free_skills"
              target="_blank"
              rel="noopener"
              className="group block rounded-lg border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] bg-[var(--sb-surface-subtle)] hover:bg-[var(--sb-surface-elevated)] p-3 transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono text-[var(--sb-ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>FREE STARTER KIT</span>
                </span>
                <ArrowUpRight className="w-3 h-3 group-hover:text-[var(--sb-ink)] transition-colors" />
              </div>
              <div className="mt-1 text-xs font-semibold text-[var(--sb-ink)]">
                12 AI Agent SKILL.md Playbooks
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--sb-ink-secondary)]">
                Production agent harnesses for Claude Code &amp; Cursor by Kirill Login.
              </p>
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}
