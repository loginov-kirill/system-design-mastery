import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Command,
  ArrowRight,
  ArrowUpRight,
  Home as HomeIcon,
  CheckCircle2,
  Edit3,
  Code2,
} from 'lucide-react';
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

  const allItems = useMemo(() => {
    const list = [
      {
        name: 'Home & All Modules',
        path: '/',
        category: 'Navigation',
        icon: <HomeIcon className="w-4 h-4 text-[var(--sb-ink-secondary)]" />,
      },
      {
        name: 'Architecture Whiteboard Sandbox',
        path: '/whiteboard',
        category: 'Interactive Studio · Draw & Simulate Topologies',
        icon: <Edit3 className="w-4 h-4 text-[var(--sb-accent-ink)]" />,
      },
      {
        name: 'Open-Source GitHub Repository (MIT)',
        path: 'https://github.com/loginov-kirill/system-design-mastery',
        external: true,
        category: 'Open Source · Star, Fork & Contribute on GitHub',
        icon: <Code2 className="w-4 h-4 text-[var(--sb-ink-secondary)]" />,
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

  useEffect(() => {
    if (!query.trim()) return;
    const timer = setTimeout(() => {
      trackSearch(query.trim(), filteredLabs.length);
    }, 600);
    return () => clearTimeout(timer);
  }, [query, filteredLabs.length]);

  const handleSelect = (item) => {
    setOpen(false);
    if (item?.external) {
      window.open(item.path, '_blank', 'noopener,noreferrer');
      return;
    }
    navigate(typeof item === 'string' ? item : item.path);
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
        handleSelect(filteredLabs[selectedIndex]);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] sm:pt-[16vh] px-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={() => setOpen(false)}
        data-testid="command-palette-backdrop"
      />

      {/* Palette */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search labs and pages"
        style={{ boxShadow: 'var(--sb-dialog-shadow)' }}
        className="relative w-full max-w-xl bg-[var(--sb-surface)] border border-[var(--sb-border-strong)] rounded-xl overflow-hidden flex flex-col"
      >
        {/* Header / Input */}
        <div className="flex items-center px-4 py-3 border-b border-[var(--sb-border)]">
          <Search className="w-4 h-4 text-[var(--sb-ink-muted)] mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="w-full bg-transparent text-[var(--sb-ink)] placeholder-[var(--sb-ink-muted)] text-sm sm:text-base focus:outline-none"
            placeholder="Search for a lab... (e.g. Load Balancing, RAG, Raft)"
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
            className="flex items-center gap-1.5 ml-3 shrink-0 bg-[var(--sb-surface-subtle)] hover:bg-[var(--sb-surface-elevated)] border border-[var(--sb-border)] px-2 py-0.5 rounded text-[11px] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] font-mono cursor-pointer"
          >
            <span>ESC</span>
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[55vh] overflow-y-auto custom-scrollbar p-1.5">
          {filteredLabs.length > 0 ? (
            <div className="space-y-0.5">
              {filteredLabs.map((lab, index) => {
                const selected = index === selectedIndex;
                const completed = appCtx?.isLabCompleted?.(lab.path);
                return (
                  <button
                    type="button"
                    key={lab.path}
                    onClick={() => handleSelect(lab)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors text-left cursor-pointer border ${
                      selected
                        ? 'bg-[var(--sb-surface-elevated)] border-[var(--sb-border-strong)] text-[var(--sb-ink)]'
                        : 'text-[var(--sb-ink-secondary)] hover:bg-[var(--sb-surface-elevated)] border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-1.5 rounded-md shrink-0 bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)]">
                        {lab.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[13.5px] text-[var(--sb-ink)] flex items-center gap-2 truncate">
                          <span className="truncate">{lab.name}</span>
                          {completed && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--sb-ink-muted)] font-mono mt-0.5">
                          {lab.category}
                        </div>
                      </div>
                    </div>
                    {selected &&
                      (lab.external ? (
                        <ArrowUpRight className="w-4 h-4 text-[var(--sb-ink-secondary)] shrink-0" />
                      ) : (
                        <ArrowRight className="w-4 h-4 text-[var(--sb-ink-secondary)] shrink-0" />
                      ))}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center text-[var(--sb-ink-muted)] text-sm">
              <Command className="w-7 h-7 mx-auto mb-2.5 opacity-25" />
              <p>No labs found matching &quot;{query}&quot;</p>
            </div>
          )}
        </div>

        {/* Shortcut Footer */}
        <div className="px-4 py-2 border-t border-[var(--sb-border)] bg-[var(--sb-surface-subtle)] flex items-center justify-between text-[11px] text-[var(--sb-ink-muted)] font-mono">
          <span>↑↓ to navigate · ↵ to open</span>
          <span>{filteredLabs.length} shown</span>
        </div>
      </div>
    </div>
  );
}
