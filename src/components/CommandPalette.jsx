import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Command, ArrowRight } from 'lucide-react';
import { topics } from './topics';

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Flatten topics for easier searching
  const allLabs = useMemo(() => {
    const list = [];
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
    if (!query.trim()) return allLabs.slice(0, 8); // show top 8 by default
    const lowerQuery = query.toLowerCase();
    return allLabs
      .filter(
        (lab) =>
          lab.name.toLowerCase().includes(lowerQuery) ||
          lab.category.toLowerCase().includes(lowerQuery)
      )
      .slice(0, 10);
  }, [query, allLabs]);

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => {
          if (!prev) {
            setQuery('');
            setSelectedIndex(0);
          }
          return !prev;
        });
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  const handleSelect = (path) => {
    setIsOpen(false);
    navigate(path);
  };

  const handleKeyDown = (e) => {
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
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] sm:pt-[20vh] px-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#050510]/80 backdrop-blur-sm"
        onClick={() => setIsOpen(false)}
        data-testid="command-palette-backdrop"
      />

      {/* Palette */}
      <div className="relative w-full max-w-2xl bg-[#0a0f1e] border border-cyan-500/20 rounded-xl shadow-[0_0_40px_rgba(0,255,255,0.1)] overflow-hidden flex flex-col">
        {/* Header / Input */}
        <div className="flex items-center px-4 py-3 border-b border-cyan-500/20">
          <Search className="w-5 h-5 text-slate-400 mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="w-full bg-transparent text-white placeholder-slate-500 text-lg focus:outline-none"
            placeholder="Search for a lab... (e.g. Load Balancing)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />
          <div className="flex items-center gap-1.5 ml-3 shrink-0 bg-slate-800/60 px-2 py-1 rounded text-xs text-slate-400 font-mono">
            <span>ESC</span>
          </div>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto custom-scrollbar p-2">
          {filteredLabs.length > 0 ? (
            <div className="space-y-1">
              {filteredLabs.map((lab, index) => {
                const selected = index === selectedIndex;
                return (
                  <button
                    key={lab.path}
                    onClick={() => handleSelect(lab.path)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-all text-left ${
                      selected
                        ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                        : 'text-slate-300 hover:bg-white/5 border-transparent'
                    } border`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-1.5 rounded-md ${selected ? 'bg-cyan-500/20' : 'bg-slate-800'}`}
                      >
                        {lab.icon}
                      </div>
                      <div>
                        <div className="font-bold text-[14px]">{lab.name}</div>
                        <div className="text-[11px] text-slate-500 uppercase tracking-wider mt-0.5">
                          {lab.category}
                        </div>
                      </div>
                    </div>
                    {selected && <ArrowRight className="w-4 h-4 text-cyan-400" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-slate-500">
              <Command className="w-8 h-8 mx-auto mb-3 opacity-20" />
              <p>No labs found matching "{query}"</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
