import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  Search,
  Edit3,
  BookOpen,
  Trophy,
  CheckCircle2,
  Sun,
  Moon,
  ArrowUpRight,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { enabledLabPaths, totalLabsCount } from './topics';

export default function Navbar({ toggleSidebar }) {
  const location = useLocation();
  const appCtx = useAppContext();
  const completedCount = appCtx?.completedLabs
    ? appCtx.completedLabs.filter((p) => enabledLabPaths.has(p)).length
    : 0;
  const openSearch = appCtx?.openCommandPalette;
  const theme = appCtx?.theme || 'dark';
  const toggleTheme = appCtx?.toggleTheme;
  const isLearn =
    location.pathname.startsWith('/learn') && !location.pathname.includes('challenge');
  const isWhiteboard = location.pathname.startsWith('/whiteboard');

  return (
    <nav className="h-14 border-b border-[var(--sb-border)] bg-[var(--sb-topbar)] backdrop-blur-md flex items-center justify-between px-4 md:px-6 z-50 relative shrink-0 gap-3">
      <div className="flex items-center gap-3 md:gap-5 min-w-0">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Toggle curriculum menu"
          className="md:hidden text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors cursor-pointer p-1.5 -ml-1 rounded-md hover:bg-[var(--sb-surface-elevated)]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-7 h-7 rounded-lg bg-[#14161b] border border-white/12 flex items-center justify-center overflow-hidden p-1 shrink-0 transition-transform duration-200 group-hover:scale-[1.03]">
            <svg viewBox="0 0 128 128" width="100%" height="100%" fill="none" aria-hidden="true">
              <g transform="translate(64, 64)">
                <g transform="translate(0, -26)">
                  <path d="M 0 -17 L 28 -4 L 0 9 L -28 -4 Z" fill="#F4F4F6" />
                  <path d="M -28 -4 L 0 9 L 0 26 L -28 13 Z" fill="#A1A7B3" />
                  <path d="M 0 9 L 28 -4 L 28 13 L 0 26 Z" fill="#6B7280" />
                </g>
                <g transform="translate(-22, 13)">
                  <path d="M 0 -16 L 26 -4 L 0 8 L -26 -4 Z" fill="#E4E7EC" />
                  <path d="M -26 -4 L 0 8 L 0 24 L -26 12 Z" fill="#8E95A2" />
                  <path d="M 0 8 L 26 -4 L 26 12 L 0 24 Z" fill="#525866" />
                </g>
                <g transform="translate(22, 13)">
                  <path d="M 0 -16 L 26 -4 L 0 8 L -26 -4 Z" fill="#60A5FA" />
                  <path d="M -26 -4 L 0 8 L 0 24 L -26 12 Z" fill="#3B82F6" />
                  <path d="M 0 8 L 26 -4 L 26 12 L 0 24 Z" fill="#1D4ED8" />
                </g>
              </g>
            </svg>
          </div>
          <div className="flex items-baseline tracking-[-0.03em] text-[15px]">
            <span className="font-semibold text-[var(--sb-ink)]">System</span>
            <span className="font-semibold text-[var(--sb-ink)]">Blocks</span>
            <span className="hidden sm:inline font-mono text-[11px] font-medium text-[var(--sb-ink-muted)] ml-1">
              .dev
            </span>
          </div>
        </Link>

        <span className="hidden md:block h-4 w-px bg-[var(--sb-border)]" aria-hidden="true" />

        {/* Primary Desktop Navigation */}
        <div className="hidden md:flex items-center gap-1">
          <Link
            to="/learn/dns"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              isLearn
                ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)] border border-[var(--sb-border-strong)]'
                : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] border border-transparent'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Labs</span>
          </Link>

          <Link
            to="/whiteboard"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              isWhiteboard
                ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)] border border-[var(--sb-border-strong)]'
                : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] border border-transparent'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Whiteboard</span>
          </Link>

          <span
            aria-disabled="true"
            title="Architecture Challenges (Coming soon)"
            className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[var(--sb-ink-muted)] opacity-75 border border-transparent cursor-not-allowed select-none"
          >
            <Trophy className="w-3.5 h-3.5 opacity-70" />
            <span>Challenges</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] text-[var(--sb-ink-muted)] border border-[var(--sb-border)] font-mono">
              Soon
            </span>
          </span>
        </div>
      </div>

      {/* Right Controls: Search Trigger, Progress, Theme Switcher, Social */}
      <div className="flex items-center gap-2 shrink-0">
        {openSearch && (
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search labs"
            className="flex items-center gap-2.5 px-2.5 md:px-3 py-1.5 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] text-xs transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[var(--sb-ink-muted)]" />
            <span className="hidden xl:inline">Search {totalLabsCount} labs...</span>
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-[var(--sb-surface)] border border-[var(--sb-border)] text-[10px] font-mono text-[var(--sb-ink-muted)]">
              ⌘K
            </kbd>
          </button>
        )}

        <a
          href="https://solotounicorn.com/resources?pack=starter&utm_source=systemblocks&utm_medium=navbar&utm_campaign=free_skills"
          target="_blank"
          rel="noopener"
          title="12 Free AI Agent SKILL.md Playbooks by Kirill Login"
          className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] text-xs font-medium transition-colors"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
          <span>Free AI Skills</span>
          <ArrowUpRight className="w-3 h-3 opacity-70" />
        </a>

        <Link
          to="/#curriculum"
          title={`${completedCount} of ${totalLabsCount} labs completed`}
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] text-xs font-mono font-medium transition-colors"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          <span>
            {completedCount}/{totalLabsCount}
          </span>
        </Link>

        {toggleTheme && (
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            title={theme === 'light' ? 'Switch to Graphite Dark' : 'Switch to Daylight'}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] text-xs font-medium transition-colors cursor-pointer"
          >
            {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span className="hidden xl:inline">{theme === 'light' ? 'Dark' : 'Light'}</span>
          </button>
        )}

        <a
          href="https://github.com/loginov-kirill/system-design-mastery"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub repository"
          title="Open-Source Repository on GitHub (MIT)"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] text-xs font-medium transition-colors"
        >
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true">
            <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.4-5.26 5.68.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
          </svg>
          <span className="hidden lg:inline">GitHub</span>
        </a>
        <a
          href="https://x.com/solotounicorn"
          target="_blank"
          rel="noreferrer"
          aria-label="X (Twitter) profile"
          title="X / Twitter"
          className="p-1.5 rounded-md text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] transition-colors hidden sm:flex items-center justify-center"
        >
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>
      </div>
    </nav>
  );
}
