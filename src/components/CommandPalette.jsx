import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Command, ArrowRight, Edit3, Home as HomeIcon, CheckCircle2 } from 'lucide-react';
import { topics } from './topics';
import { useAppContext } from '../context/AppContext';
import { trackSearch } from '../lib/analytics';

export default function CommandPalette() {
  const appCtx = useAppContext();
  const [localOpen, setLocalOpen] = useState(false);
  const isOpen = appCtx ? appCtx.isCommandPaletteOpen : localOpen;
  const setOpen = (val) => {
    if (appCtx) {
      if (typeof val === 'function') {
        const next = val(appCtx.isCommandPaletteOpen);
        if (next) appCtx.openCommandPalette();
        else appCtx.closeCommandPalette();
      } else if (val) {
        appCtx.openCommandPalette();
      } else {
        appCtx.closeCommandPalette();
      }
    } else {
      setLocalOpen(val);
    }
  };

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Flatten topics + top-level pages for searching
  const allItems = useMemo(() => {
    const list = [
      {
        name: 'System Design Whiteboard',
        path: '/whiteboard',
        category: 'Sandbox',
        icon: <Edit3 className="w-4 h-4 text-cyan-400" />,
      },
      {
        name: 'Home & All Modules',
        path: '/',
        category: 'Navigation',
        icon: <HomeIcon className="w-4 h-4 text-slate-300" />,
      },
    ];
    topics.forEach((topic) => {
      topic.items.forEach((item) => {
        if (!item.disabled) {
          list.push({ ...item, category: topic.category, icon: topic.icon });
        }
      });
    });
    return list;
  }, []);

  const filteredLabs = useMemo(() => {
    if (!query.trim()) return allItems.slice(0, 10);
    const lowerQuery = query.toLowerCase();
    return allItems
      .filter(
        (lab) =>
          lab.name.toLowerCase().includes(lowerQuery) ||
          lab.category.toLowerCase().includes(lowerQuery)
      )
      .slice(0, 12);
  }, [query, allItems]);

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => {
          if (!prev) {
            setQuery('');
            setSelectedIndex(0);
          }
          return !prev;
        });
      }
      if (e.key === 'Escape' && isOpen) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 10);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Debounced analytics for command palette searches
  useEffect(() => {
    if (!query.trim()) return;
    const timer = setTimeout(() => {
      trackSearch(query.trim(), filteredLabs.length);
    }, 600);
    return () => clearTimeout(timer);
  }, [query, filteredLabs.length]);

  const handleSelect = (path) => {
    setOpen(false);
    navigate(path);
  };

  const handleKeyDown = (e) => {
    if (filteredLabs.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredLabs.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredLabs.length) % filteredLabs.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredLabs[selectedIndex]) {
        handleSelect(filteredLabs[selectedIndex].path);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] sm:pt-[18vh] px-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#050510]/80 backdrop-blur-sm"
        onClick={() => setOpen(false)}
        data-testid="command-palette-backdrop"
      />

      {/* Palette */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search labs and pages"
        className="relative w-full max-w-2xl bg-[#0a0f1e] border border-cyan-500/25 rounded-xl shadow-[0_0_40px_rgba(0,255,255,0.12)] overflow-hidden flex flex-col"
      >
        {/* Header / Input */}
        <div className="flex items-center px-4 py-3 border-b border-cyan-500/20">
          <Search className="w-5 h-5 text-cyan-400 mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="w-full bg-transparent text-white placeholder-slate-500 text-base sm:text-lg focus:outline-none"
            placeholder="Search for a lab... (e.g. Load Balancing, RAG, Whiteboard)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="flex items-center gap-1.5 ml-3 shrink-0 bg-slate-800/70 hover:bg-slate-700 px-2 py-1 rounded text-xs text-slate-400 hover:text-white font-mono cursor-pointer"
          >
            <span>ESC</span>
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto custom-scrollbar p-2">
          {filteredLabs.length > 0 ? (
            <div className="space-y-1">
              {filteredLabs.map((lab, index) => {
                const selected = index === selectedIndex;
                const completed = appCtx?.isLabCompleted?.(lab.path);
                return (
                  <button
                    type="button"
                    key={lab.path}
                    onClick={() => handleSelect(lab.path)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-all text-left cursor-pointer ${
                      selected
                        ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                        : 'text-slate-300 hover:bg-white/5 border-transparent'
                    } border`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`p-1.5 rounded-md shrink-0 ${selected ? 'bg-cyan-500/20' : 'bg-slate-800'}`}
                      >
                        {lab.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-[14px] flex items-center gap-2 truncate">
                          <span className="truncate">{lab.name}</span>
                          {completed && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 uppercase tracking-wider mt-0.5">
                          {lab.category}
                        </div>
                      </div>
                    </div>
                    {selected && <ArrowRight className="w-4 h-4 text-cyan-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-slate-500">
              <Command className="w-8 h-8 mx-auto mb-3 opacity-20" />
              <p>No labs found matching &quot;{query}&quot;</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
