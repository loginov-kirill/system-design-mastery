import { Link, useLocation } from 'react-router-dom';
import { Menu, Search, Edit3, BookOpen, Trophy, CheckCircle2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { enabledLabPaths, totalLabsCount } from './topics';

export default function Navbar({ toggleSidebar }) {
  const location = useLocation();
  const appCtx = useAppContext();
  const completedCount = appCtx?.completedLabs
    ? appCtx.completedLabs.filter((p) => enabledLabPaths.has(p)).length
    : 0;
  const openSearch = appCtx?.openCommandPalette;
  const isLearn =
    location.pathname.startsWith('/learn') && !location.pathname.includes('challenge');

  return (
    <nav className="h-16 border-b border-cyan-500/20 bg-[#0d1424]/85 backdrop-blur-md flex items-center justify-between px-4 md:px-6 z-50 relative shrink-0 gap-3">
      <div className="flex items-center gap-3 md:gap-6 min-w-0">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Toggle curriculum menu"
          className="md:hidden text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer p-1.5 -ml-1 rounded-md hover:bg-white/5"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[#070b19] border border-cyan-500/20 flex items-center justify-center shadow-[0_0_12px_rgba(0,255,255,0.25)] group-hover:shadow-[0_0_20px_rgba(0,255,255,0.45)] group-hover:border-cyan-400/40 transition-all overflow-hidden p-1 shrink-0">
            <svg
              viewBox="0 0 128 128"
              width="100%"
              height="100%"
              className="group-hover:scale-110 transition-transform duration-300"
            >
              <g transform="translate(64, 64)">
                <g transform="translate(0, -30)">
                  <path d="M 0 -18 L 30 -4 L 0 10 L -30 -4 Z" fill="#00ffff" opacity="0.8" />
                  <path d="M -30 -4 L 0 10 L 0 28 L -30 14 Z" fill="#00b3b3" />
                  <path d="M 0 10 L 30 -4 L 30 14 L 0 28 Z" fill="#008080" />
                </g>
                <g transform="translate(-24, 12)">
                  <path d="M 0 -18 L 30 -4 L 0 10 L -30 -4 Z" fill="#10b981" opacity="0.8" />
                  <path d="M -30 -4 L 0 10 L 0 28 L -30 14 Z" fill="#0c8a58" />
                  <path d="M 0 10 L 30 -4 L 30 14 L 0 28 Z" fill="#086340" />
                </g>
                <g transform="translate(24, 12)">
                  <path d="M 0 -18 L 30 -4 L 0 10 L -30 -4 Z" fill="#ec4899" opacity="0.8" />
                  <path d="M -30 -4 L 0 10 L 0 28 L -30 14 Z" fill="#b82a6f" />
                  <path d="M 0 10 L 30 -4 L 30 14 L 0 28 Z" fill="#8f1a52" />
                </g>
              </g>
            </svg>
          </div>
          <span className="font-black text-lg tracking-tight text-white uppercase font-sans">
            SYSTEM<span className="text-cyan-400">BLOCKS</span>
          </span>
        </Link>

        {/* Primary Desktop Navigation */}
        <div className="hidden md:flex items-center gap-1">
          <Link
            to="/learn/dns"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              isLearn
                ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/25'
                : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Labs</span>
          </Link>

          <span
            aria-disabled="true"
            title="Whiteboard Sandbox (Coming soon)"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 border border-transparent cursor-not-allowed select-none"
          >
            <Edit3 className="w-3.5 h-3.5 opacity-60" />
            <span>Whiteboard</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-500 border border-slate-700/50 font-mono uppercase tracking-wider">
              Soon
            </span>
          </span>

          <span
            aria-disabled="true"
            title="Architecture Challenges (Coming soon)"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 border border-transparent cursor-not-allowed select-none"
          >
            <Trophy className="w-3.5 h-3.5 opacity-60" />
            <span>Challenges</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-500 border border-slate-700/50 font-mono uppercase tracking-wider">
              Soon
            </span>
          </span>
        </div>
      </div>

      {/* Right Controls: Search Trigger, Progress, Social */}
      <div className="flex items-center gap-2.5 md:gap-3 shrink-0">
        {openSearch && (
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search labs"
            className="flex items-center gap-2 px-2.5 md:px-3 py-1.5 rounded-lg bg-black/40 border border-slate-700/80 hover:border-cyan-500/50 text-slate-400 hover:text-white text-xs transition-all cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden lg:inline">Search {totalLabsCount} labs...</span>
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700 text-[10px] font-mono text-slate-400">
              ⌘K
            </kbd>
          </button>
        )}

        <Link
          to="/#curriculum"
          title={`${completedCount} of ${totalLabsCount} labs completed`}
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono font-semibold hover:bg-emerald-500/15 transition-colors"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>
            {completedCount}/{totalLabsCount}
          </span>
        </Link>

        <a
          href="https://x.com/solotounicorn"
          target="_blank"
          rel="noreferrer"
          aria-label="Follow @solotounicorn on X"
          title="Built by Kirill Login (@solotounicorn) on X"
          className="px-2 md:px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-cyan-500/15 border border-slate-700/80 hover:border-cyan-500/40 text-slate-300 hover:text-cyan-300 text-xs font-medium transition-all flex items-center gap-1.5"
        >
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          <span className="hidden md:inline font-mono text-[11px]">@solotounicorn</span>
        </a>
        <a
          href="https://github.com/loginov-kirill"
          target="_blank"
          rel="noreferrer"
          aria-label="GitHub profile"
          title="GitHub"
          className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors flex items-center justify-center"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
            <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.4-5.26 5.68.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
          </svg>
        </a>
      </div>
    </nav>
  );
}
