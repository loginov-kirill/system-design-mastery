import { Link, useLocation } from 'react-router-dom';
import { Network, TerminalSquare, MessageSquare, Menu } from 'lucide-react';

export default function Navbar({ toggleSidebar }) {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isLearn = location.pathname.startsWith('/learn');
  const isWhiteboard = location.pathname === '/whiteboard';

  return (
    <nav className="h-16 border-b border-cyan-500/20 bg-[#0a0f1e] flex items-center justify-between px-4 md:px-6 z-50 relative shrink-0">
      <div className="flex items-center gap-3 md:gap-0">
        <button onClick={toggleSidebar} className="md:hidden text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer p-1 -ml-1 rounded-md hover:bg-white/5">
          <Menu className="w-6 h-6" />
        </button>
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-[0_0_15px_rgba(0,255,255,0.4)] group-hover:shadow-[0_0_25px_rgba(0,255,255,0.6)] transition-all">
            <Network className="text-white w-5 h-5" />
          </div>
          <span className="font-black text-xl tracking-tighter text-white">
            SYS<span className="text-cyan-400">.ARCH</span>
          </span>
        </Link>
      </div>
      
      {/* Centered Desktop Links */}
      <div className="hidden md:flex items-center gap-6 text-sm font-medium absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <Link to="/" className={`hover:text-cyan-400 transition-colors ${isHome ? 'text-cyan-400 font-bold' : 'text-slate-400'}`}>Home</Link>
        <Link to="/learn" className={`hover:text-cyan-400 transition-colors ${isLearn ? 'text-cyan-400 font-bold' : 'text-slate-400'}`}>Interactive Labs</Link>
        <Link to="/whiteboard" className={`hover:text-cyan-400 transition-colors ${isWhiteboard ? 'text-cyan-400 font-bold' : 'text-slate-400'}`}>Whiteboard</Link>
      </div>

      <div className="flex items-center gap-4 text-slate-400">
        <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
          <TerminalSquare className="w-5 h-5" />
        </a>
        <a href="https://twitter.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors hidden sm:block">
          <MessageSquare className="w-5 h-5" />
        </a>
      </div>
    </nav>
  );
}