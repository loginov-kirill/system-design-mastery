import React, { useState, useMemo } from 'react';
import { Layers, Search, RotateCcw, Upload, X } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { resolveSemanticPalette } from '../../lib/themePalette';
import { WHITEBOARD_CATALOG } from './whiteboardCatalog';

export default React.memo(function WhiteboardToolbox({
  mobileTab,
  showLeftSidebar,
  onDragStart,
  onAddComponent,
  onClearBoard,
  onImportJsonClick,
}) {
  const appCtx = useAppContext();
  const theme = appCtx?.theme || 'dark';
  const [filterQuery, setFilterQuery] = useState('');

  const filteredCatalog = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return WHITEBOARD_CATALOG;
    return WHITEBOARD_CATALOG.map((group) => {
      const items = group.items.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          group.category.toLowerCase().includes(q) ||
          item.keywords.some((kw) => kw.includes(q))
      );
      return items.length > 0 ? { ...group, items } : null;
    }).filter(Boolean);
  }, [filterQuery]);

  return (
    <aside
      aria-label="Component Toolbox"
      className={`${mobileTab === 'toolbox' ? 'flex flex-1 h-full' : 'hidden'} ${
        showLeftSidebar ? 'md:flex md:w-[272px]' : 'md:hidden'
      } border-b md:border-b-0 md:border-r border-[var(--sb-border)] bg-[var(--sb-panel)] flex-col shrink-0 overflow-hidden relative z-20`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--sb-border)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[var(--sb-accent-ink)]" />
          <h2 className="font-semibold text-xs text-[var(--sb-ink)] tracking-tight">Components</h2>
        </div>
        <span className="text-[10px] bg-[var(--sb-surface-subtle)] text-[var(--sb-ink-muted)] border border-[var(--sb-border)] px-2 py-0.5 rounded font-mono">
          Drag or click
        </span>
      </div>

      {/* Quick Filter */}
      <div className="px-3.5 pt-3 pb-2 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--sb-ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter blocks (Kafka, LLM, VPC)..."
            aria-label="Filter components"
            className="w-full pl-8 pr-7 py-1.5 bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] focus:border-[var(--sb-border-strong)] rounded-lg text-xs text-[var(--sb-ink)] placeholder-[var(--sb-ink-muted)] focus:outline-none transition-colors"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              aria-label="Clear component filter"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)] p-0.5 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Component Catalog */}
      <div className="px-3.5 py-2 flex-1 overflow-y-auto custom-scrollbar space-y-4">
        {filteredCatalog.length > 0 ? (
          filteredCatalog.map((group) => (
            <div key={group.category}>
              <h3 className="text-[10.5px] font-semibold text-[var(--sb-ink-muted)] tracking-wide uppercase mb-2 px-0.5">
                {group.category}
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {group.items.map((item) => {
                  const Icon = item.Icon;
                  const pal = resolveSemanticPalette(item.defaultData.color, item.family, theme);
                  const isWide = item.type === 'boundary' || item.type === 'note';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      draggable
                      onDragStart={(e) => onDragStart(e, item.type, item.defaultData)}
                      onClick={() => onAddComponent(item.type, item.defaultData)}
                      className={`${
                        isWide
                          ? 'col-span-2 flex-row items-center gap-2.5 px-3 py-2'
                          : 'flex-col items-start p-2.5'
                      } flex bg-[var(--sb-surface)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] hover:bg-[var(--sb-surface-elevated)] rounded-lg transition-colors text-left cursor-pointer group`}
                    >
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
                      <div className={isWide ? 'min-w-0 flex-1' : 'mt-1.5 min-w-0 w-full'}>
                        <div className="text-[11.5px] font-medium text-[var(--sb-ink)] leading-tight truncate">
                          {item.title}
                        </div>
                        <div className="text-[9.5px] font-mono text-[var(--sb-ink-muted)] leading-tight truncate mt-0.5">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        ) : (
          <div className="py-8 px-3 text-center rounded-lg border border-dashed border-[var(--sb-border-strong)] bg-[var(--sb-surface-subtle)]">
            <p className="text-xs text-[var(--sb-ink-secondary)]">
              No blocks matching &quot;{filterQuery}&quot;
            </p>
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              className="mt-2 text-xs font-medium text-[var(--sb-ink)] hover:underline cursor-pointer"
            >
              <span>Reset filter</span>
            </button>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-3.5 border-t border-[var(--sb-border)] bg-[var(--sb-panel)] flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onImportJsonClick}
          title="Import diagram JSON file"
          className="sb-btn-secondary shrink-0 flex items-center justify-center gap-1.5 px-3 py-2 text-xs whitespace-nowrap rounded-lg cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
          <span>Import</span>
        </button>

        <button
          type="button"
          onClick={onClearBoard}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium whitespace-nowrap border border-red-500/25 text-red-500 bg-red-500/8 hover:bg-red-600 hover:text-white rounded-lg transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>Clear Canvas</span>
        </button>
      </div>
    </aside>
  );
});
