import { Link, useLocation } from 'react-router-dom';
import { Network, TerminalSquare, MessageSquare, Menu } from 'lucide-react';

export default function Navbar({ toggleSidebar }) {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isWhiteboard = location.pathname === '/whiteboard';

  return (
    <nav className="h-16 border-b border-cyan-500/20 bg-[#0a0f1e] flex items-center justify-between px-4 md:px-6 z-50 relative shrink-0">
      <div className="flex items-center gap-3 md:gap-0">
        <button onClick={toggleSidebar} className="md:hidden text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer p-1 -ml-1 rounded-md hover:bg-white/5">
          <Menu className="w-6 h-6" />
        </button>
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-[#070b19] border border-cyan-500/20 flex items-center justify-center shadow-[0_0_12px_rgba(0,255,255,0.25)] group-hover:shadow-[0_0_20px_rgba(0,255,255,0.45)] group-hover:border-cyan-400/40 transition-all overflow-hidden p-1 shrink-0">
            <svg viewBox="0 0 128 128" width="100%" height="100%" className="group-hover:scale-110 transition-transform duration-300">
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
      </div>
      
      {/* Centered Desktop Links */}
      <div className="hidden md:flex items-center gap-6 text-sm font-medium absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <Link to="/" className={`hover:text-cyan-400 transition-colors ${isHome ? 'text-cyan-400 font-bold' : 'text-slate-400'}`}>Home</Link>
        <Link to="/whiteboard" className={`flex items-center gap-2 hover:text-cyan-400 transition-colors ${isWhiteboard ? 'text-cyan-400 font-bold' : 'text-slate-400'}`}>
          Whiteboard
          <span className="text-[9px] bg-amber-500/20 text-amber-500 border border-amber-500/30 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider shrink-0">WIP</span>
        </Link>
      </div>

      <div className="flex items-center gap-4 text-slate-400">
        <a href="https://github.com/loginov-kirill" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
          <TerminalSquare className="w-5 h-5" />
        </a>
        <a href="https://x.com/solotounicorn" target="_blank" rel="noreferrer" className="hover:text-white transition-colors hidden sm:block">
          <MessageSquare className="w-5 h-5" />
        </a>
      </div>
    </nav>
  );
}