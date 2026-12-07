import { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Star,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Server,
  Database,
  Brain,
  Trophy,
  Play,
} from 'lucide-react';
import { categories, labsData, getLabMetaByPath } from '../data/labsData';
import { useAppContext } from '../context/AppContext';
import { trackSearch } from '../lib/analytics';

const LEARNING_TRACKS = [
  {
    title: 'Backend Foundations',
    desc: 'DNS, Client-Server, Load Balancers, Caching & CDN.',
    category: 'Foundations',
    startPath: '/learn/dns',
    icon: <Server className="w-5 h-5 text-cyan-400" />,
    accent: 'border-cyan-500/25 hover:border-cyan-400/50 from-cyan-500/10 to-transparent',
  },
  {
    title: 'AI Systems Engineering',
    desc: 'RAG Pipelines, Agent Swarms, ReAct Loops, MoE & Semantic Cache.',
    category: 'AI Engineering',
    startPath: '/learn/rag-pipeline',
    icon: <Brain className="w-5 h-5 text-emerald-400" />,
    accent: 'border-emerald-500/30 hover:border-emerald-400/60 from-emerald-500/12 to-transparent',
    highlightBadge: '2026 Focus',
  },
  {
    title: 'Distributed Data & Resilience',
    desc: 'CAP Theorem, Replication, Sharding, Raft & Circuit Breakers.',
    category: 'Data & Storage',
    startPath: '/learn/cap-theorem',
    icon: <Database className="w-5 h-5 text-purple-400" />,
    accent: 'border-purple-500/25 hover:border-purple-400/50 from-purple-500/10 to-transparent',
  },
  {
    title: 'Sandbox & Challenges',
    desc: 'Build architectures from scratch and fix production SPOFs.',
    category: 'Challenges',
    startPath: '/whiteboard',
    icon: <Trophy className="w-5 h-5 text-slate-500" />,
    accent: 'border-slate-800/80 from-slate-900/40 to-transparent',
    disabled: true,
  },
];

const FEATURED_SIMULATIONS = [
  {
    path: '/learn/rag-pipeline',
    tag: 'AI Architecture',
    badge: 'Vector + LLM',
    accent: 'hover:border-emerald-500/45 from-emerald-500/[0.07] via-[#0a0f1e]/90 to-[#0a0f1e]/90',
  },
  {
    path: '/learn/agent-swarm',
    tag: 'Multi-Agent',
    badge: 'Handoff Graph',
    accent: 'hover:border-cyan-500/45 from-cyan-500/[0.07] via-[#0a0f1e]/90 to-[#0a0f1e]/90',
  },
  {
    path: '/learn/agent-react',
    tag: 'Agentic Loop',
    badge: 'Reason + Tool',
    accent: 'hover:border-emerald-500/45 from-emerald-500/[0.07] via-[#0a0f1e]/90 to-[#0a0f1e]/90',
  },
  {
    path: '/learn/semantic-cache',
    tag: 'LLM Infra',
    badge: 'Sub-10ms Hit',
    accent: 'hover:border-sky-500/45 from-sky-500/[0.07] via-[#0a0f1e]/90 to-[#0a0f1e]/90',
  },
  {
    path: '/learn/raft-consensus',
    tag: 'Consensus',
    badge: 'Leader Election',
    accent: 'hover:border-amber-500/45 from-amber-500/[0.07] via-[#0a0f1e]/90 to-[#0a0f1e]/90',
  },
  {
    path: '/learn/cdc-debezium',
    tag: 'Event Streaming',
    badge: 'WAL Capture',
    accent: 'hover:border-purple-500/45 from-purple-500/[0.07] via-[#0a0f1e]/90 to-[#0a0f1e]/90',
  },
];

export default function Home() {
  const { isLabFavorite, toggleFavoriteLab, isLabCompleted, completedLabs, lastVisitedLab } =
    useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get('category') || 'All'
  );
  const [visibleCount, setVisibleCount] = useState(12);

  // Sync filters to URL params so Back navigation restores filter state
  useEffect(() => {
    const next = new URLSearchParams();
    if (selectedCategory && selectedCategory !== 'All') next.set('category', selectedCategory);
    if (searchQuery.trim()) next.set('q', searchQuery.trim());
    setSearchParams(next, { replace: true });
  }, [selectedCategory, searchQuery, setSearchParams]);

  const categoryCounts = useMemo(() => {
    const counts = { All: labsData.length };
    labsData.forEach((lab) => {
      counts[lab.category] = (counts[lab.category] || 0) + 1;
    });
    return counts;
  }, []);

  const filteredLabs = useMemo(() => {
    return labsData.filter((lab) => {
      const matchesCategory = selectedCategory === 'All' || lab.category === selectedCategory;
      const cleanQuery = searchQuery.trim().toLowerCase();

      if (!cleanQuery) return matchesCategory;

      const matchesTitle = lab.title.toLowerCase().includes(cleanQuery);
      const matchesDesc = lab.desc.toLowerCase().includes(cleanQuery);
      const matchesTags = lab.tags.some((tag) => tag.toLowerCase().includes(cleanQuery));
      const matchesCat = lab.category.toLowerCase().includes(cleanQuery);

      return matchesCategory && (matchesTitle || matchesDesc || matchesTags || matchesCat);
    });
  }, [searchQuery, selectedCategory]);

  // Debounced search telemetry
  useEffect(() => {
    if (!searchQuery.trim()) return;
    const timer = setTimeout(() => {
      trackSearch(searchQuery.trim(), filteredLabs.length);
    }, 600);
    return () => clearTimeout(timer);
  }, [searchQuery, filteredLabs.length]);

  const lastLabMeta = lastVisitedLab ? getLabMetaByPath(lastVisitedLab) : null;
  const activeCompletedCount = useMemo(
    () => completedLabs.filter((p) => Boolean(getLabMetaByPath(p))).length,
    [completedLabs]
  );
  const progressPercent = Math.round((activeCompletedCount / Math.max(labsData.length, 1)) * 100);

  return (
    <div className="h-full overflow-y-auto w-full bg-transparent relative custom-scrollbar">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20 pointer-events-none" />

      <div className="min-h-full flex flex-col relative z-10">
        <div className="max-w-7xl w-full mx-auto px-5 sm:px-8 pt-14 md:pt-20 pb-20 flex-1">
          {/* Hero Section */}
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 text-xs font-semibold tracking-widest uppercase mb-6">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              {labsData.length} Live Interactive Simulations
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-white tracking-tighter mb-6 leading-[1.08]">
              Master System Design <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                Visually.
              </span>
            </h1>

            <p className="text-base sm:text-lg md:text-xl text-slate-400 mb-9 leading-relaxed">
              Stop reading boring text walls. Understand distributed systems, databases, consensus,
              and AI architectures by playing with live simulations right in your browser.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                to={lastLabMeta ? lastLabMeta.link : '/learn/dns'}
                className="bg-cyan-500 hover:bg-cyan-400 text-black px-7 py-3.5 rounded-xl font-bold text-base transition-all shadow-[0_0_24px_rgba(0,255,255,0.3)] hover:shadow-[0_0_32px_rgba(0,255,255,0.5)] w-full sm:w-auto text-center flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{lastLabMeta ? `Continue: ${lastLabMeta.title}` : 'Start First Lab'}</span>
              </Link>

              <a
                href="#curriculum"
                className="bg-white/5 hover:bg-white/10 text-slate-200 border border-slate-700/80 px-7 py-3.5 rounded-xl font-semibold text-base transition-all w-full sm:w-auto text-center"
              >
                Browse All {labsData.length}
              </a>
            </div>
          </div>

          {/* Progress Bar (when user has started learning) */}
          {activeCompletedCount > 0 && (
            <div className="max-w-3xl mx-auto mb-12 p-4 rounded-2xl bg-[#0a0f1e]/80 border border-emerald-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">
                    Your Progress: {activeCompletedCount} / {labsData.length} Labs Mastered
                  </div>
                  <div className="text-xs text-slate-400">
                    {progressPercent}% of full curriculum
                  </div>
                </div>
              </div>
              <div className="w-full sm:w-48 h-2.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500"
                  style={{ width: `${Math.max(progressPercent, 3)}%` }}
                />
              </div>
            </div>
          )}

          {/* Curated Learning Tracks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-14">
            {LEARNING_TRACKS.map((track) =>
              track.disabled ? (
                <div
                  key={track.title}
                  aria-disabled="true"
                  title="Coming soon"
                  className="p-5 rounded-2xl bg-[#0a0f1e]/40 border border-slate-800/70 opacity-65 cursor-not-allowed select-none flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-9 h-9 rounded-lg bg-black/40 border border-white/5 flex items-center justify-center">
                        {track.icon}
                      </div>
                      <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-800/90 text-slate-500 border border-slate-700/60">
                        Soon
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-400 mb-1">{track.title}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{track.desc}</p>
                  </div>
                </div>
              ) : (
                <Link
                  key={track.title}
                  to={track.startPath}
                  className={`group p-5 rounded-2xl bg-gradient-to-br ${track.accent} bg-[#0a0f1e]/70 border transition-all hover:-translate-y-0.5 flex flex-col justify-between`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-9 h-9 rounded-lg bg-black/50 border border-white/10 flex items-center justify-center">
                        {track.icon}
                      </div>
                      <div className="flex items-center gap-2">
                        {categoryCounts[track.category] > 0 && (
                          <span
                            className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md border ${
                              track.highlightBadge
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : 'bg-white/[0.04] text-slate-400 border-white/[0.08]'
                            }`}
                          >
                            {categoryCounts[track.category]} labs
                          </span>
                        )}
                        <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors mb-1">
                      {track.title}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{track.desc}</p>
                  </div>
                </Link>
              )
            )}
          </div>

          {/* Featured AI & Distributed Systems Showcase */}
          <section aria-label="Featured Simulations" className="mb-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-widest text-emerald-400 mb-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
                  <span>Featured Architecture &amp; AI Stack</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  High-Impact Production Simulations
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('AI Engineering');
                  setSearchQuery('');
                  setVisibleCount(29);
                  document.getElementById('curriculum')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/25 hover:border-emerald-400/40 px-3.5 py-2 rounded-lg transition-all cursor-pointer self-start sm:self-auto"
              >
                <span>
                  Explore all {categoryCounts['AI Engineering'] || 29} AI Engineering labs
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {FEATURED_SIMULATIONS.map((item) => {
                const meta = getLabMetaByPath(item.path);
                if (!meta) return null;
                const completed = isLabCompleted(meta.link);
                return (
                  <Link
                    key={item.path}
                    to={meta.link}
                    className={`group p-4 rounded-xl bg-gradient-to-br ${item.accent} border border-slate-800/90 transition-all duration-200 hover:-translate-y-0.5 flex items-start gap-3.5 relative overflow-hidden`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-black/50 border border-white/10 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:border-white/20 transition-all mt-0.5">
                      {meta.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-cyan-400/90 truncate">
                          {item.tag}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-slate-400 group-hover:text-slate-200 shrink-0">
                          {completed ? 'Completed' : item.badge}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors truncate">
                        {meta.title}
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 mt-1">
                        {meta.desc}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Labs Grid */}
          <div id="curriculum" className="scroll-mt-20">
            <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between border-b border-slate-800 pb-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Interactive Modules
                </h2>
                <p className="text-slate-400 text-sm mt-1.5">
                  Pick a topic to start simulating. ({filteredLabs.length} of {labsData.length}{' '}
                  modules)
                </p>
              </div>

              {/* Neon Search Input */}
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(12);
                  }}
                  placeholder="Search labs, technologies..."
                  aria-label="Search interactive modules"
                  className="w-full pl-10 pr-16 py-2.5 bg-black/40 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all shadow-inner"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setVisibleCount(12);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-[11px] bg-slate-800/80 hover:bg-slate-700 px-2 py-0.5 rounded font-bold cursor-pointer"
                  >
                    CLEAR
                  </button>
                )}
              </div>
            </div>

            {/* Wrapped Category Pill Filters (all categories visible without hidden horizontal scroll) */}
            <div className="flex flex-wrap items-center gap-2 mb-8 select-none">
              <SlidersHorizontal className="w-4 h-4 text-slate-500 shrink-0 hidden md:block mr-1" />
              {categories.map((category) => {
                const count = categoryCounts[category] || 0;
                if (category !== 'All' && count === 0) return null;
                const active = selectedCategory === category;
                return (
                  <button
                    type="button"
                    key={category}
                    onClick={() => {
                      setSelectedCategory(category);
                      setVisibleCount(12);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide border cursor-pointer transition-all flex items-center gap-1.5 ${
                      active
                        ? 'bg-cyan-500/15 border-cyan-500 text-cyan-300 shadow-[0_0_12px_rgba(0,255,255,0.2)]'
                        : 'bg-[#0a0f1e]/60 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    <span>{category}</span>
                    <span
                      className={`text-[10px] font-mono ${active ? 'text-cyan-400' : 'text-slate-500'}`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Labs Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredLabs.length > 0 ? (
                filteredLabs.slice(0, visibleCount).map((lab) => {
                  const completed = isLabCompleted(lab.link);
                  const favorite = isLabFavorite(lab.link);

                  return (
                    <div
                      key={lab.link}
                      className="transition-all duration-300 transform hover:-translate-y-1"
                    >
                      <Link
                        to={lab.link}
                        className={`flex flex-col h-full bg-gradient-to-br ${lab.color} border border-slate-800 ${lab.borderColor || 'hover:border-slate-600'} rounded-2xl p-6 sm:p-7 transition-all group relative overflow-hidden`}
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                        <div className="flex items-start justify-between mb-5">
                          <div className="w-11 h-11 bg-black/45 rounded-xl flex items-center justify-center border border-white/10 group-hover:scale-110 transition-transform">
                            {lab.icon}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {completed && (
                              <span
                                title="Completed"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold uppercase tracking-wider"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Done
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                toggleFavoriteLab(lab.link);
                              }}
                              aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
                              className={`p-1.5 rounded-md transition-all cursor-pointer ${
                                favorite
                                  ? 'text-amber-400 bg-amber-400/15 hover:bg-amber-400/25'
                                  : 'text-slate-500 hover:text-amber-400 hover:bg-white/5'
                              }`}
                            >
                              <Star className="w-4 h-4" fill={favorite ? 'currentColor' : 'none'} />
                            </button>
                          </div>
                        </div>

                        <span className="text-[11px] text-cyan-400/80 uppercase tracking-widest font-bold mb-2">
                          {lab.category}
                        </span>

                        <h3 className="text-lg font-bold text-white mb-2.5 group-hover:text-cyan-400 transition-colors">
                          {lab.title}
                        </h3>

                        <p className="text-slate-400 leading-relaxed text-sm flex-1">{lab.desc}</p>
                      </Link>
                    </div>
                  );
                })
              ) : (
                <div className="col-span-full py-16 text-center bg-[#0a0f1e]/30 border border-dashed border-slate-800 rounded-2xl">
                  <p className="text-slate-400 font-mono text-sm">
                    No matching labs found for &quot;{searchQuery}&quot;
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                      setVisibleCount(12);
                    }}
                    className="mt-4 text-cyan-400 hover:text-cyan-300 font-bold text-sm underline cursor-pointer"
                  >
                    Reset all filters
                  </button>
                </div>
              )}
            </div>

            {filteredLabs.length > visibleCount && (
              <div className="flex flex-wrap justify-center gap-3 mt-12">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 24)}
                  className="bg-[#0f172a] hover:bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 hover:border-cyan-500/50 px-8 py-3.5 rounded-xl font-bold text-sm transition-all cursor-pointer shadow-[0_0_15px_rgba(0,255,255,0.05)]"
                >
                  Load More ({filteredLabs.length - visibleCount} remaining)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredLabs.length)}
                  className="bg-white/5 hover:bg-white/10 text-slate-300 border border-slate-700 px-6 py-3.5 rounded-xl font-semibold text-sm transition-all cursor-pointer"
                >
                  Show All {filteredLabs.length}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Minimalist Footer */}
        <footer
          role="contentinfo"
          className="border-t border-slate-800/80 bg-[#070b15]/60 backdrop-blur-sm shrink-0"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
              <span className="font-bold text-slate-400 tracking-tight">
                SYSTEM<span className="text-cyan-400">BLOCKS</span>.DEV
              </span>
              <span className="text-slate-700" aria-hidden="true">
                ·
              </span>
              <span>© {new Date().getFullYear()} All rights reserved.</span>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3.5">
              <span>
                Built by{' '}
                <a
                  href="https://x.com/solotounicorn"
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-300 hover:text-cyan-400 font-medium transition-colors"
                >
                  Kirill Login
                </a>
              </span>
              <span className="text-slate-700 hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <div className="flex items-center gap-3">
                <a
                  href="https://x.com/solotounicorn"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Contact on X"
                  title="Feedback & contact on X"
                  className="inline-flex items-center gap-1.5 text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                  <span>@solotounicorn</span>
                </a>
                <a
                  href="https://www.threads.com/@solotounicorn"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Threads profile"
                  title="Threads (@solotounicorn)"
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  <span>Threads</span>
                </a>
                <a
                  href="https://www.linkedin.com/in/loginov-kirill/"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn profile"
                  title="LinkedIn"
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  <span>LinkedIn</span>
                </a>
                <a
                  href="https://solotounicorn.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="SoloToUnicorn website"
                  title="SoloToUnicorn"
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  <span>SoloToUnicorn</span>
                </a>
                <a
                  href="https://github.com/loginov-kirill"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub profile"
                  title="GitHub profile"
                  className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.4-5.26 5.68.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                  </svg>
                  <span>GitHub</span>
                </a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
