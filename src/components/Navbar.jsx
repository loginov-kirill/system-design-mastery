import { Link } from 'react-router-dom';
import { Network, TerminalSquare, MessageSquare } from 'lucide-react';

export default function Navbar() {
  return (
    <nav className="h-16 border-b border-cyan-500/20 bg-[#0a0f1e] flex items-center justify-between px-6 z-50 relative">
      <Link to="/" className="flex items-center gap-2 group">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-[0_0_15px_rgba(0,255,255,0.4)] group-hover:shadow-[0_0_25px_rgba(0,255,255,0.6)] transition-all">
          <Network className="text-white w-5 h-5" />
        </div>
        <span className="font-black text-xl tracking-tighter text-white">
          SYS<span className="text-cyan-400">.ARCH</span>
        </span>
      </Link>
      
      <div className="flex items-center gap-6 text-sm font-medium text-slate-400">
        <Link to="/" className="hover:text-cyan-400 transition-colors">Home</Link>
        <Link to="/learn" className="hover:text-cyan-400 transition-colors text-cyan-400">Interactive Labs</Link>
        <Link to="/glossary" className="hover:text-cyan-400 transition-colors hidden md:block">Glossary</Link>
      </div>

      <div className="flex items-center gap-4 text-slate-400">
        <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
          <TerminalSquare className="w-5 h-5" />
        </a>
        <a href="https://twitter.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
          <MessageSquare className="w-5 h-5" />
        </a>
      </div>
    </nav>
  );
}
