import React, { useState, useMemo } from 'react';
import {
  Layers,
  Search,
  RotateCcw,
  Upload,
  X,
  ChevronDown,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { resolveSemanticPalette } from '../../lib/themePalette';
import { WHITEBOARD_CATALOG } from './whiteboardCatalog';

export default React.memo(function WhiteboardToolbox({
  mobileTab,
  showLeftSidebar,
  canChainFromSelection = false,
  selectedNodeLabel = '',
  onDragStart,
  onAddComponent,
  onChainComponent,
  onClearBoard,
  onImportJsonClick,
}) {
  const appCtx = useAppContext();
  const theme = appCtx?.theme || 'dark';
  const [filterQuery, setFilterQuery] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const toggleGroup = (category) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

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

  const isFiltering = Boolean(filterQuery.trim());

  return (
    <aside
      aria-label="Component Toolbox"
      className={`${mobileTab === 'toolbox' ? 'absolute inset-0 bottom-14 z-30 flex' : 'hidden'} ${
        showLeftSidebar
          ? 'md:static md:inset-auto md:flex md:w-[236px] xl:w-[252px] 2xl:w-[268px]'
          : 'md:hidden'
      } border-b md:border-b-0 md:border-r border-[var(--sb-border)] bg-[var(--sb-panel)] flex-col shrink-0 overflow-hidden`}
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-[var(--sb-border)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-[var(--sb-accent-ink)] shrink-0" />
          <h2 className="font-semibold text-xs text-[var(--sb-ink)] tracking-tight truncate">
            Components
          </h2>
        </div>
        <span
          title={
            canChainFromSelection
              ? `Shift-click any block to auto-connect from ${selectedNodeLabel || 'selected node'}`
              : 'Drag onto canvas or click to place without overlap'
          }
          className="text-[10px] bg-[var(--sb-surface-subtle)] text-[var(--sb-ink-muted)] border border-[var(--sb-border)] px-1.5 py-0.5 rounded font-mono shrink-0"
        >
          {canChainFromSelection ? 'Shift+click links' : 'Drag or click'}
        </span>
      </div>

      {/* Quick Filter */}
      <div className="px-3 pt-2.5 pb-1.5 shrink-0">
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
      <div className="px-3 py-2 flex-1 overflow-y-auto custom-scrollbar space-y-3">
        {filteredCatalog.length > 0 ? (
          filteredCatalog.map((group) => {
            const isCollapsed = !isFiltering && Boolean(collapsedGroups[group.category]);
            return (
              <div key={group.category}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.category)}
                  className="w-full flex items-center justify-between text-[10px] font-semibold text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)] tracking-wide uppercase mb-1.5 px-0.5 cursor-pointer"
                >
                  <span className="flex items-center gap-1 truncate">
                    {isCollapsed ? (
                      <ChevronRight className="w-3 h-3 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3 h-3 shrink-0" />
                    )}
                    <span className="truncate">{group.category}</span>
                  </span>
                  <span className="font-mono text-[9.5px] opacity-75">{group.items.length}</span>
                </button>

                {!isCollapsed && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {group.items.map((item) => {
                      const Icon = item.Icon;
                      const pal = resolveSemanticPalette(
                        item.defaultData.color,
                        item.family,
                        theme
                      );
                      const isWide = item.type === 'boundary' || item.type === 'note';
                      const canAutoChain = canChainFromSelection && item.type !== 'boundary';

                      return (
                        <div
                          key={item.id}
                          className={`${isWide ? 'col-span-2' : ''} relative group`}
                        >
                          <button
                            type="button"
                            draggable
                            onDragStart={(e) => onDragStart(e, item.type, item.defaultData)}
                            onClick={(e) => {
                              if (e.shiftKey && canAutoChain && onChainComponent) {
                                onChainComponent(item.type, item.defaultData);
                              } else {
                                onAddComponent(item.type, item.defaultData);
                              }
                            }}
                            className={`w-full ${
                              isWide
                                ? 'flex-row items-center gap-2.5 px-2.5 py-2'
                                : 'flex-col items-start p-2'
                            } flex bg-[var(--sb-surface)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] hover:bg-[var(--sb-surface-elevated)] rounded-lg transition-colors text-left cursor-pointer`}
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
                              <div className="text-[11px] font-medium text-[var(--sb-ink)] leading-tight truncate">
                                {item.title}
                              </div>
                              <div className="text-[9.5px] font-mono text-[var(--sb-ink-muted)] leading-tight truncate mt-0.5">
                                {item.subtitle}
                              </div>
                            </div>
                          </button>

                          {canAutoChain && onChainComponent && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onChainComponent(item.type, item.defaultData);
                              }}
                              title={`Add and connect from ${selectedNodeLabel || 'selected node'}`}
                              aria-label={`Connect ${item.title} from ${selectedNodeLabel || 'selected node'}`}
                              className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute top-1.5 right-1.5 p-1 rounded bg-[var(--sb-surface-subtle)] hover:bg-[var(--sb-accent)] border border-[var(--sb-border-strong)] text-[var(--sb-accent-ink)] hover:text-white transition-all cursor-pointer"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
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
      <div className="p-3 border-t border-[var(--sb-border)] bg-[var(--sb-panel)] flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onImportJsonClick}
          title="Import diagram JSON file"
          className="sb-btn-secondary shrink-0 flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs whitespace-nowrap rounded-lg cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
          <span>Import</span>
        </button>

        <button
          type="button"
          onClick={onClearBoard}
          className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium whitespace-nowrap border border-red-500/25 text-red-500 bg-red-500/8 hover:bg-red-600 hover:text-white rounded-lg transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>Clear Canvas</span>
        </button>
      </div>
    </aside>
  );
});
