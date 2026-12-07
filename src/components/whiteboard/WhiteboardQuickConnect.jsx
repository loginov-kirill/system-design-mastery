import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, Plus, ArrowRight, X } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { resolveSemanticPalette } from '../../lib/themePalette';
import { FLAT_CATALOG_ITEMS, getSuggestedCatalogItems } from './whiteboardCatalog';

export default React.memo(function WhiteboardQuickConnect({
  pickerState,
  sourceNode,
  onSelectComponent,
  onClose,
}) {
  const appCtx = useAppContext();
  const theme = appCtx?.theme || 'dark';
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!pickerState) return undefined;
    setQuery('');
    setActiveIndex(0);
    const t = setTimeout(() => inputRef.current?.focus(), 10);
    return () => clearTimeout(t);
  }, [pickerState]);

  useEffect(() => {
    if (!pickerState) return undefined;
    const handlePointerDown = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        onClose();
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    return () => window.removeEventListener('mousedown', handlePointerDown);
  }, [pickerState, onClose]);

  const isConnectMode = Boolean(sourceNode);

  const itemsList = useMemo(() => {
    const q = query.trim().toLowerCase();
    const candidates = isConnectMode
      ? FLAT_CATALOG_ITEMS.filter((it) => it.type !== 'boundary')
      : FLAT_CATALOG_ITEMS;

    if (q) {
      return candidates.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.keywords.some((kw) => kw.includes(q))
      );
    }

    const suggested = getSuggestedCatalogItems(sourceNode?.type);
    const suggestedIds = new Set(suggested.map((s) => s.id));
    const rest = candidates.filter((c) => !suggestedIds.has(c.id));
    return [
      ...suggested.map((item) => ({ ...item, isRecommended: true })),
      ...rest.map((item) => ({ ...item, isRecommended: false })),
    ];
  }, [query, isConnectMode, sourceNode?.type]);

  if (!pickerState) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const menuW = 296;
  const menuH = 356;
  const rawX = pickerState.screenX ?? vw / 2 - menuW / 2;
  const rawY = pickerState.screenY ?? vh / 2 - menuH / 2;
  const clampedX = Math.max(12, Math.min(rawX, vw - menuW - 12));
  const clampedY = Math.max(56, Math.min(rawY, vh - menuH - 16));

  const safeIdx = itemsList.length > 0 ? Math.min(activeIndex, itemsList.length - 1) : 0;

  const handleKeyDown = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (itemsList.length > 0) {
        setActiveIndex((prev) => (prev + 1) % itemsList.length);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (itemsList.length > 0) {
        setActiveIndex((prev) => (prev - 1 + itemsList.length) % itemsList.length);
      }
      return;
    }
    if (e.key === 'Enter' && itemsList[safeIdx]) {
      e.preventDefault();
      onSelectComponent(itemsList[safeIdx]);
    }
  };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={isConnectMode ? 'Connect next component' : 'Quick add component'}
      style={{
        left: clampedX,
        top: clampedY,
        width: menuW,
        boxShadow: 'var(--sb-dialog-shadow)',
      }}
      className="fixed z-50 rounded-xl bg-[var(--sb-surface)] border border-[var(--sb-border-strong)] overflow-hidden flex flex-col select-none"
      onKeyDown={handleKeyDown}
    >
      {/* Header Context */}
      <div className="px-3 py-2 bg-[var(--sb-surface-subtle)] border-b border-[var(--sb-border)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0 text-[11px] font-medium text-[var(--sb-ink-secondary)]">
          {isConnectMode ? (
            <>
              <span className="truncate font-semibold text-[var(--sb-ink)] max-w-[120px]">
                {sourceNode.data?.label || sourceNode.type}
              </span>
              <ArrowRight className="w-3 h-3 text-[var(--sb-accent-ink)] shrink-0" />
              <span className="text-[var(--sb-accent-ink)] font-semibold shrink-0">Connect to</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5 text-[var(--sb-accent-ink)] shrink-0" />
              <span className="font-semibold text-[var(--sb-ink)]">Add Component</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick picker"
          className="p-0.5 rounded text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Search Box */}
      <div className="px-2.5 py-2 border-b border-[var(--sb-border)]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--sb-ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search Redis, Kafka, DB, LLM..."
            aria-label="Search components to add"
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] focus:border-[var(--sb-accent)] text-xs text-[var(--sb-ink)] placeholder-[var(--sb-ink-muted)] focus:outline-none"
          />
        </div>
      </div>

      {/* Component List */}
      <div className="max-h-60 overflow-y-auto custom-scrollbar p-1.5 space-y-0.5">
        {itemsList.length > 0 ? (
          itemsList.map((item, idx) => {
            const Icon = item.Icon;
            const pal = resolveSemanticPalette(item.defaultData.color, item.family, theme);
            const isHighlighted = idx === safeIdx;
            const showRecDivider = !query.trim() && idx === 0 && item.isRecommended;
            const showAllDivider =
              !query.trim() && idx > 0 && !item.isRecommended && itemsList[idx - 1]?.isRecommended;

            return (
              <React.Fragment key={item.id}>
                {showRecDivider && (
                  <div className="px-2 pt-0.5 pb-1 text-[9.5px] font-mono font-semibold uppercase tracking-wider text-[var(--sb-ink-muted)]">
                    {isConnectMode ? 'Suggested Next Tier' : 'Popular Blocks'}
                  </div>
                )}
                {showAllDivider && (
                  <div className="px-2 pt-2 pb-1 mt-1 border-t border-[var(--sb-border)] text-[9.5px] font-mono font-semibold uppercase tracking-wider text-[var(--sb-ink-muted)]">
                    All Components
                  </div>
                )}
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => onSelectComponent(item)}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                    isHighlighted
                      ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)]'
                      : 'text-[var(--sb-ink-secondary)] hover:bg-[var(--sb-surface-elevated)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                      style={{
                        background: pal.tintBg,
                        border: `1px solid ${pal.tintBorder}`,
                        color: pal.accent,
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--sb-ink)] truncate">
                        {item.title}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--sb-ink-muted)] truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  {isHighlighted && (
                    <span className="text-[9.5px] font-mono text-[var(--sb-ink-muted)] shrink-0">
                      Enter
                    </span>
                  )}
                </button>
              </React.Fragment>
            );
          })
        ) : (
          <div className="py-6 px-3 text-center text-xs text-[var(--sb-ink-muted)]">
            No components matching &quot;{query}&quot;
          </div>
        )}
      </div>
    </div>
  );
});
