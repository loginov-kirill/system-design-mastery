import { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Star,
  CheckCircle2,
  ArrowRight,
  ArrowUpRight,
  Server,
  Database,
  Brain,
  Play,
  Layers,
  Edit3,
} from 'lucide-react';
import { categories, labsData, getLabMetaByPath } from '../data/labsData';
import { useAppContext } from '../context/AppContext';
import { trackSearch } from '../lib/analytics';

const LEARNING_TRACKS = [
  {
    title: 'Backend Foundations',
    desc: 'DNS resolution, HTTP request lifecycles, load balancers, reverse proxies, and CDNs.',
    category: 'Foundations',
    startPath: '/learn/dns',
    icon: <Server className="w-4 h-4 text-[var(--sb-ink-secondary)]" />,
  },
  {
    title: 'AI Systems Engineering',
    desc: 'RAG pipelines, multi-agent swarms, ReAct tool loops, MoE routing, and vector indexes.',
    category: 'AI Engineering',
    startPath: '/learn/rag-pipeline',
    icon: <Brain className="w-4 h-4 text-[var(--sb-accent-ink)]" />,
    highlightBadge: '2026 Focus',
  },
  {
    title: 'Distributed Data & Resilience',
    desc: 'CAP trade-offs, WAL durability, sharding, Raft consensus, and circuit breakers.',
    category: 'Data & Storage',
    startPath: '/learn/cap-theorem',
    icon: <Database className="w-4 h-4 text-[var(--sb-ink-secondary)]" />,
  },
  {
    title: 'Architecture Whiteboard',
    desc: 'Build custom distributed systems and AI topologies with live packet flow and failover.',
    category: 'Whiteboard',
    startPath: '/whiteboard',
    icon: <Edit3 className="w-4 h-4 text-[var(--sb-accent-ink)]" />,
    customBadge: 'Live Studio',
    highlightBadge: true,
  },
];

const FEATURED_SIMULATIONS = [
  {
    path: '/learn/rag-pipeline',
    tag: 'AI Architecture',
    badge: 'Vector + LLM',
  },
  {
    path: '/learn/agent-swarm',
    tag: 'Multi-Agent',
    badge: 'Handoff Graph',
  },
  {
    path: '/learn/agent-react',
    tag: 'Agentic Loop',
    badge: 'Reason + Tool',
  },
  {
    path: '/learn/semantic-cache',
    tag: 'LLM Infra',
    badge: 'Sub-10ms Hit',
  },
  {
    path: '/learn/raft-consensus',
    tag: 'Consensus',
    badge: 'Leader Election',
  },
  {
    path: '/learn/cdc-debezium',
    tag: 'Event Streaming',
    badge: 'WAL Capture',
  },
];

function ArchitecturePreviewCard() {
  return (
    <Link
      to="/learn/rag-pipeline"
      aria-label="Preview live RAG Pipeline architecture simulation"
      className="group block rounded-xl border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] bg-[var(--sb-surface)] overflow-hidden transition-colors"
      style={{ boxShadow: 'var(--sb-card-shadow)' }}
    >
      {/* Card Header */}
      <div className="px-4 py-2.5 border-b border-[var(--sb-border)] bg-[var(--sb-panel)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--sb-ink-secondary)]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>LIVE TOPOLOGY · RAG PIPELINE</span>
        </div>
        <span className="text-[10.5px] font-mono text-[var(--sb-ink-muted)] group-hover:text-[var(--sb-ink)] flex items-center gap-1 transition-colors">
          <span>Interactive</span>
          <ArrowUpRight className="w-3 h-3" />
        </span>
      </div>

      {/* Schematic Diagram Preview */}
      <div
        className="relative px-4 py-5 sb-canvas"
        style={{
          backgroundImage: 'radial-gradient(var(--sb-grid-dot) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <svg
          viewBox="0 0 420 176"
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Architecture flow between Client, Orchestrator, Vector Index, and LLM"
        >
          {/* Connector Paths */}
          <path d="M 96 88 L 154 88" stroke="var(--sb-edge-idle)" strokeWidth="1.5" fill="none" />
          <path
            d="M 264 72 C 292 72, 292 42, 318 42"
            stroke="var(--sb-edge-idle)"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M 264 104 C 292 104, 292 134, 318 134"
            stroke="var(--sb-edge-idle)"
            strokeWidth="1.5"
            fill="none"
          />

          {/* Animated Telemetry Tokens */}
          <circle r="3.5" fill="#3b82f6">
            <animateMotion dur="2.6s" repeatCount="indefinite" path="M 96 88 L 154 88" />
          </circle>
          <circle r="3.5" fill="#8b5cf6">
            <animateMotion
              dur="2.8s"
              begin="-0.9s"
              repeatCount="indefinite"
              path="M 264 72 C 292 72, 292 42, 318 42"
            />
          </circle>
          <circle r="3.5" fill="#10b981">
            <animateMotion
              dur="3.1s"
              begin="-1.8s"
              repeatCount="indefinite"
              path="M 264 104 C 292 104, 292 134, 318 134"
            />
          </circle>

          {/* Node 1: Client */}
          <g transform="translate(12, 58)">
            <rect
              width="84"
              height="60"
              rx="8"
              fill="var(--sb-node-bg)"
              stroke="var(--sb-border-strong)"
              strokeWidth="1"
            />
            <line x1="1" y1="1" x2="83" y2="1" stroke="#3b82f6" strokeWidth="2" />
            <text
              x="42"
              y="26"
              textAnchor="middle"
              fill="var(--sb-ink)"
              fontSize="10.5"
              fontWeight="600"
              fontFamily="var(--font-sans)"
            >
              Client
            </text>
            <rect
              x="8"
              y="35"
              width="68"
              height="16"
              rx="4"
              fill="var(--sb-node-sub)"
              stroke="var(--sb-border)"
            />
            <text
              x="42"
              y="46"
              textAnchor="middle"
              fill="var(--sb-ink-muted)"
              fontSize="8.5"
              fontFamily="var(--font-mono)"
            >
              POST /query
            </text>
          </g>

          {/* Node 2: Orchestrator */}
          <g transform="translate(154, 54)">
            <rect
              width="110"
              height="68"
              rx="8"
              fill="var(--sb-node-bg)"
              stroke="var(--sb-border-strong)"
              strokeWidth="1"
            />
            <line x1="1" y1="1" x2="109" y2="1" stroke="#10b981" strokeWidth="2" />
            <text
              x="55"
              y="27"
              textAnchor="middle"
              fill="var(--sb-ink)"
              fontSize="10.5"
              fontWeight="600"
              fontFamily="var(--font-sans)"
            >
              RAG Router
            </text>
            <rect
              x="10"
              y="37"
              width="90"
              height="18"
              rx="4"
              fill="var(--sb-node-sub)"
              stroke="var(--sb-border)"
            />
            <text
              x="55"
              y="49"
              textAnchor="middle"
              fill="var(--sb-ink-secondary)"
              fontSize="8.5"
              fontFamily="var(--font-mono)"
            >
              embed + rank
            </text>
          </g>

          {/* Node 3: Vector Index */}
          <g transform="translate(318, 14)">
            <rect
              width="90"
              height="56"
              rx="8"
              fill="var(--sb-node-bg)"
              stroke="var(--sb-border-strong)"
              strokeWidth="1"
            />
            <line x1="1" y1="1" x2="89" y2="1" stroke="#8b5cf6" strokeWidth="2" />
            <text
              x="45"
              y="24"
              textAnchor="middle"
              fill="var(--sb-ink)"
              fontSize="10"
              fontWeight="600"
              fontFamily="var(--font-sans)"
            >
              HNSW Index
            </text>
            <text
              x="45"
              y="41"
              textAnchor="middle"
              fill="var(--sb-ink-muted)"
              fontSize="8.5"
              fontFamily="var(--font-mono)"
            >
              cos_sim 0.94
            </text>
          </g>

          {/* Node 4: LLM Inference */}
          <g transform="translate(318, 106)">
            <rect
              width="90"
              height="56"
              rx="8"
              fill="var(--sb-node-bg)"
              stroke="var(--sb-border-strong)"
              strokeWidth="1"
            />
            <line x1="1" y1="1" x2="89" y2="1" stroke="#f59e0b" strokeWidth="2" />
            <text
              x="45"
              y="24"
              textAnchor="middle"
              fill="var(--sb-ink)"
              fontSize="10"
              fontWeight="600"
              fontFamily="var(--font-sans)"
            >
              LLM Worker
            </text>
            <text
              x="45"
              y="41"
              textAnchor="middle"
              fill="var(--sb-ink-muted)"
              fontSize="8.5"
              fontFamily="var(--font-mono)"
            >
              200 OK · 38ms
            </text>
          </g>
        </svg>
      </div>

      {/* Trace Footer */}
      <div className="px-4 py-2.5 border-t border-[var(--sb-border)] bg-[var(--sb-panel)] font-mono text-[11px] text-[var(--sb-ink-secondary)] flex items-center justify-between gap-2">
        <span className="truncate">
          <span className="text-emerald-500 font-medium">[200 OK]</span> Context grounded · top-k
          chunk injected
        </span>
        <span className="text-[var(--sb-ink-muted)] shrink-0">Open lab →</span>
      </div>
    </Link>
  );
}

export default function Home() {
  const { isLabFavorite, toggleFavoriteLab, isLabCompleted, completedLabs, lastVisitedLab } =
    useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get('category') || 'All'
  );
  const [visibleCount, setVisibleCount] = useState(12);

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
    <div className="h-full overflow-y-auto w-full bg-[var(--sb-bg)] relative custom-scrollbar">
      <div className="min-h-full flex flex-col relative z-10">
        <div className="max-w-7xl w-full mx-auto px-5 sm:px-8 pt-10 md:pt-16 pb-20 flex-1">
          {/* Editorial Architectural Hero */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pb-12 mb-12 border-b border-[var(--sb-border)]">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--sb-surface)] border border-[var(--sb-border-strong)] text-[var(--sb-ink-secondary)] text-xs font-mono mb-5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>{labsData.length} Live Interactive Simulations · MIT Open Source</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold text-[var(--sb-ink)] tracking-[-0.035em] mb-5 leading-[1.12]">
                Master System Design{' '}
                <span className="text-[var(--sb-ink-secondary)] font-normal block sm:inline">
                  through live simulations.
                </span>
              </h1>

              <p className="text-sm sm:text-base md:text-lg text-[var(--sb-ink-secondary)] mb-7 leading-relaxed max-w-2xl">
                Step beyond static diagrams. Inspect distributed databases, consensus state
                machines, caching layers, and multi-agent AI architectures by running real packet
                flows and failure scenarios directly in your browser.
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                <Link
                  to={lastLabMeta ? lastLabMeta.link : '/learn/dns'}
                  className="sb-btn-primary px-5 py-2.5 rounded-lg text-sm flex items-center justify-center gap-2"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{lastLabMeta ? `Continue: ${lastLabMeta.title}` : 'Start First Lab'}</span>
                </Link>

                <Link
                  to="/whiteboard"
                  className="sb-btn-secondary px-5 py-2.5 rounded-lg text-sm flex items-center justify-center gap-2"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[var(--sb-accent-ink)]" />
                  <span>Open Whiteboard</span>
                </Link>

                <a
                  href="https://github.com/loginov-kirill/system-design-mastery"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="View source on GitHub"
                  className="sb-btn-secondary px-4 py-2.5 rounded-lg text-sm flex items-center justify-center gap-2"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-3.5 h-3.5 fill-current shrink-0"
                    aria-hidden="true"
                  >
                    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.4-5.26 5.68.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                  </svg>
                  <span>GitHub</span>
                </a>

                <a
                  href="#curriculum"
                  className="px-3.5 py-2.5 rounded-lg text-sm text-center text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] transition-colors"
                >
                  Browse All {labsData.length}
                </a>
              </div>

              {/* Clean Engineering Spec Strip */}
              <div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-[var(--sb-border)] max-w-lg">
                <div>
                  <div className="text-lg font-semibold text-[var(--sb-ink)] font-mono">
                    {labsData.length}
                  </div>
                  <div className="text-xs text-[var(--sb-ink-muted)]">Interactive Labs</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-[var(--sb-ink)] font-mono">
                    {categoryCounts['AI Engineering'] || 29}
                  </div>
                  <div className="text-xs text-[var(--sb-ink-muted)]">AI Systems Modules</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-[var(--sb-ink)] font-mono">15</div>
                  <div className="text-xs text-[var(--sb-ink-muted)]">Core Domains</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <ArchitecturePreviewCard />
            </div>
          </div>

          {/* Progress Bar (when user has started learning) */}
          {activeCompletedCount > 0 && (
            <div className="mb-12 p-4 rounded-xl bg-[var(--sb-surface)] border border-[var(--sb-border-strong)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-500 shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--sb-ink)]">
                    Your Progress: {activeCompletedCount} / {labsData.length} Labs Mastered
                  </div>
                  <div className="text-xs text-[var(--sb-ink-muted)]">
                    {progressPercent}% of full curriculum completed
                  </div>
                </div>
              </div>
              <div className="w-full sm:w-52 h-2 bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${Math.max(progressPercent, 3)}%` }}
                />
              </div>
            </div>
          )}

          {/* Curated Learning Tracks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-14">
            {LEARNING_TRACKS.map((track) =>
              track.disabled ? (
                <div
                  key={track.title}
                  aria-disabled="true"
                  title="Coming soon"
                  className="p-5 rounded-xl bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] opacity-70 cursor-not-allowed select-none flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3.5">
                      <div className="w-8 h-8 rounded-lg bg-[var(--sb-surface)] border border-[var(--sb-border)] flex items-center justify-center">
                        {track.icon}
                      </div>
                      <span className="text-[10px] font-mono font-medium uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--sb-surface)] text-[var(--sb-ink-muted)] border border-[var(--sb-border)]">
                        Soon
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[var(--sb-ink-secondary)] mb-1">
                      {track.title}
                    </h3>
                    <p className="text-xs text-[var(--sb-ink-muted)] leading-relaxed">
                      {track.desc}
                    </p>
                  </div>
                </div>
              ) : (
                <Link
                  key={track.title}
                  to={track.startPath}
                  style={{ boxShadow: 'var(--sb-card-shadow)' }}
                  className="group p-5 rounded-xl bg-[var(--sb-surface)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3.5">
                      <div className="w-8 h-8 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] flex items-center justify-center">
                        {track.icon}
                      </div>
                      <div className="flex items-center gap-2">
                        {(track.customBadge || categoryCounts[track.category] > 0) && (
                          <span
                            className={`text-[10px] font-mono font-medium px-2 py-0.5 rounded border ${
                              track.highlightBadge
                                ? 'bg-[var(--sb-accent-soft)] text-[var(--sb-accent-ink)] border-[var(--sb-accent-border)]'
                                : 'bg-[var(--sb-surface-subtle)] text-[var(--sb-ink-muted)] border-[var(--sb-border)]'
                            }`}
                          >
                            {track.customBadge || `${categoryCounts[track.category]} labs`}
                          </span>
                        )}
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--sb-ink-muted)] group-hover:text-[var(--sb-ink)] group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </div>
                    <h3 className="text-sm font-semibold text-[var(--sb-ink)] mb-1">
                      {track.title}
                    </h3>
                    <p className="text-xs text-[var(--sb-ink-secondary)] leading-relaxed">
                      {track.desc}
                    </p>
                  </div>
                </Link>
              )
            )}
          </div>

          {/* Featured AI & Distributed Systems Showcase */}
          <section aria-label="Featured Simulations" className="mb-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium uppercase tracking-wider text-[var(--sb-ink-muted)] mb-1">
                  <Layers className="w-3.5 h-3.5 text-[var(--sb-accent-ink)]" />
                  <span>Featured Architecture &amp; AI Stack</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-semibold text-[var(--sb-ink)] tracking-tight">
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
                className="sb-btn-secondary inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-lg cursor-pointer self-start sm:self-auto"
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
                    style={{ boxShadow: 'var(--sb-card-shadow)' }}
                    className="group p-4 rounded-xl bg-[var(--sb-surface)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] transition-colors flex items-start gap-3.5"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] flex items-center justify-center shrink-0 mt-0.5">
                      {meta.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10.5px] font-mono font-medium text-[var(--sb-ink-muted)] truncate">
                          {item.tag}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${
                            completed
                              ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-500'
                              : 'bg-[var(--sb-surface-subtle)] border-[var(--sb-border)] text-[var(--sb-ink-secondary)]'
                          }`}
                        >
                          {completed ? 'Completed' : item.badge}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[var(--sb-ink)] group-hover:text-[var(--sb-accent-ink)] transition-colors truncate">
                        {meta.title}
                      </h3>
                      <p className="text-xs text-[var(--sb-ink-secondary)] leading-relaxed line-clamp-2 mt-1">
                        {meta.desc}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Labs Directory */}
          <div id="curriculum" className="scroll-mt-20">
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[var(--sb-border)] pb-5">
              <div>
                <h2 className="text-2xl font-semibold text-[var(--sb-ink)] tracking-tight">
                  Interactive Modules
                </h2>
                <p className="text-[var(--sb-ink-secondary)] text-sm mt-1">
                  Select an architecture lab to launch the simulator ({filteredLabs.length} of{' '}
                  {labsData.length} modules)
                </p>
              </div>

              {/* Clean Search Input */}
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sb-ink-muted)] w-4 h-4" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(12);
                  }}
                  placeholder="Search labs, technologies..."
                  aria-label="Search interactive modules"
                  className="w-full pl-9 pr-16 py-2 bg-[var(--sb-surface)] border border-[var(--sb-border-strong)] rounded-lg text-sm text-[var(--sb-ink)] placeholder-[var(--sb-ink-muted)] focus:outline-none focus:border-[var(--sb-accent)] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setVisibleCount(12);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] text-[10.5px] bg-[var(--sb-surface-subtle)] hover:bg-[var(--sb-surface-elevated)] border border-[var(--sb-border)] px-2 py-0.5 rounded font-mono cursor-pointer"
                  >
                    <span>CLEAR</span>
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Bar */}
            <div className="flex flex-wrap items-center gap-1.5 mb-7 select-none">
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
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors flex items-center gap-1.5 ${
                      active
                        ? 'bg-[var(--sb-primary-bg)] border-transparent text-[var(--sb-primary-fg)]'
                        : 'bg-[var(--sb-surface)] border-[var(--sb-border)] text-[var(--sb-ink-secondary)] hover:border-[var(--sb-border-strong)] hover:text-[var(--sb-ink)]'
                    }`}
                  >
                    <span>{category}</span>
                    <span
                      className={`text-[10px] font-mono ${
                        active ? 'opacity-75' : 'text-[var(--sb-ink-muted)]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Labs Specification Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLabs.length > 0 ? (
                filteredLabs.slice(0, visibleCount).map((lab) => {
                  const completed = isLabCompleted(lab.link);
                  const favorite = isLabFavorite(lab.link);

                  return (
                    <Link
                      key={lab.link}
                      to={lab.link}
                      style={{ boxShadow: 'var(--sb-card-shadow)' }}
                      className="flex flex-col h-full bg-[var(--sb-surface)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] rounded-xl p-5 transition-colors group"
                    >
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 bg-[var(--sb-surface-subtle)] rounded-lg flex items-center justify-center border border-[var(--sb-border)] shrink-0">
                            {lab.icon}
                          </div>
                          <span className="text-[11px] font-mono text-[var(--sb-ink-muted)] truncate">
                            {lab.category}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {completed && (
                            <span
                              title="Completed"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/12 border border-emerald-500/25 text-emerald-500 text-[10px] font-mono font-medium"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Done</span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              toggleFavoriteLab(lab.link);
                            }}
                            aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
                            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                              favorite
                                ? 'text-amber-500 bg-amber-500/12 hover:bg-amber-500/20'
                                : 'text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
                            }`}
                          >
                            <Star
                              className="w-3.5 h-3.5"
                              fill={favorite ? 'currentColor' : 'none'}
                            />
                          </button>
                        </div>
                      </div>

                      <h3 className="text-[15.5px] font-semibold text-[var(--sb-ink)] tracking-tight mb-1.5 group-hover:text-[var(--sb-accent-ink)] transition-colors">
                        {lab.title}
                      </h3>

                      <p className="text-[var(--sb-ink-secondary)] leading-relaxed text-[13px] flex-1">
                        {lab.desc}
                      </p>

                      {lab.tags && lab.tags.length > 0 && (
                        <div className="flex items-center justify-between gap-2 mt-4 pt-3.5 border-t border-[var(--sb-border)]">
                          <div className="flex flex-wrap gap-1.5 min-w-0">
                            {lab.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] text-[var(--sb-ink-muted)]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          <ArrowUpRight className="w-3.5 h-3.5 text-[var(--sb-ink-muted)] group-hover:text-[var(--sb-ink)] shrink-0 transition-colors" />
                        </div>
                      )}
                    </Link>
                  );
                })
              ) : (
                <div className="col-span-full py-14 text-center bg-[var(--sb-surface)] border border-dashed border-[var(--sb-border-strong)] rounded-xl">
                  <p className="text-[var(--sb-ink-secondary)] font-mono text-sm">
                    No matching labs found for &quot;{searchQuery}&quot;
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                      setVisibleCount(12);
                    }}
                    className="mt-3 text-[var(--sb-ink)] hover:underline font-medium text-sm cursor-pointer"
                  >
                    <span>Reset all filters</span>
                  </button>
                </div>
              )}
            </div>

            {filteredLabs.length > visibleCount && (
              <div className="flex flex-wrap justify-center gap-3 mt-10">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 24)}
                  className="sb-btn-primary px-6 py-2.5 rounded-lg text-sm cursor-pointer"
                >
                  <span>Load More ({filteredLabs.length - visibleCount} remaining)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredLabs.length)}
                  className="sb-btn-secondary px-5 py-2.5 rounded-lg text-sm cursor-pointer"
                >
                  <span>Show All {filteredLabs.length}</span>
                </button>
              </div>
            )}

            {/* Creator AI Agent Starter Kit Bridge */}
            <div className="mt-12 rounded-xl border border-[var(--sb-border)] bg-[var(--sb-surface)] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 text-[11px] font-mono text-[var(--sb-ink-secondary)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>FROM THE CREATOR OF SYSTEMBLOCKS · FREE .ZIP</span>
                </div>
                <h2 className="mt-1.5 text-base sm:text-lg font-semibold text-[var(--sb-ink)] tracking-tight">
                  12 ready-to-run AI Agent SKILL.md playbooks for Claude Code, Codex CLI &amp;
                  Cursor
                </h2>
                <p className="mt-1 text-xs sm:text-[13px] text-[var(--sb-ink-secondary)] leading-relaxed">
                  Grab the exact compound memory rules, fresh-context Goldfish diff critics, and
                  autonomous verification harnesses I use to build and ship software solo.
                </p>
              </div>
              <a
                href="https://solotounicorn.com/resources?pack=starter&utm_source=systemblocks&utm_medium=home_banner&utm_campaign=free_skills"
                target="_blank"
                rel="noopener"
                className="sb-btn-primary px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                <span>Get 12 Free Agent Skills</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Minimalist Footer */}
        <footer
          role="contentinfo"
          className="border-t border-[var(--sb-border)] bg-[var(--sb-panel)] shrink-0"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--sb-ink-muted)]">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
              <span className="font-semibold text-[var(--sb-ink)] tracking-tight">
                SystemBlocks.dev
              </span>
              <span aria-hidden="true">·</span>
              <span>© {new Date().getFullYear()}</span>
              <span aria-hidden="true">·</span>
              <a
                href="https://github.com/loginov-kirill/system-design-mastery/blob/master/LICENSE"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:underline transition-colors"
              >
                MIT Open Source
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3.5">
              <span>
                Built by{' '}
                <a
                  href="https://solotounicorn.com/?utm_source=systemblocks&utm_medium=footer&utm_campaign=creator_byline"
                  target="_blank"
                  rel="noopener"
                  className="text-[var(--sb-ink)] hover:underline font-medium transition-colors"
                >
                  Kirill Login
                </a>
              </span>
              <span className="hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <div className="flex items-center gap-3">
                <a
                  href="https://solotounicorn.com/resources?pack=starter&utm_source=systemblocks&utm_medium=footer&utm_campaign=free_skills"
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-1 text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors"
                >
                  <span>SoloToUnicorn</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
                <a
                  href="https://x.com/solotounicorn"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Contact on X"
                  title="Feedback & contact on X"
                  className="inline-flex items-center gap-1.5 text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                  <span>@solotounicorn</span>
                </a>
                <a
                  href="https://github.com/loginov-kirill/system-design-mastery"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub repository"
                  title="Open-source repository on GitHub"
                  className="inline-flex items-center gap-1.5 text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors"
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
