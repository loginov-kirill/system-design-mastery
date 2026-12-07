import React, { useState, useRef, useEffect } from 'react';
import { Panel } from 'reactflow';
import {
  Plus,
  MousePointer2,
  BoxSelect,
  Hand,
  Touchpad,
  Grid3x3,
  LayoutGrid,
  Maximize2,
  Map as MapIcon,
  HelpCircle,
} from 'lucide-react';

const SHORTCUT_ROWS = [
  ['Drag background', 'Pan viewport'],
  ['Shift + Drag (or B)', 'Box-select multiple'],
  ['Click + Connect / Drag port', 'Add & wire next block'],
  ['Double-click node / edge', 'Rename or label inline'],
  ['Double-click canvas (or /)', 'Quick-add component'],
  ['Right-click anywhere', 'Context actions menu'],
  ['Drag VPC header', 'Move cluster together'],
  ['Ctrl+Z / Ctrl+Y', 'Undo / Redo'],
  ['Ctrl+D / Ctrl+A', 'Duplicate / Select all'],
  ['[ and ]', 'Toggle sidebars'],
];

export default React.memo(function WhiteboardBottomDock({
  toolMode,
  onToolModeChange,
  panOnScroll,
  onTogglePanOnScroll,
  snapToGrid,
  onToggleSnapToGrid,
  nodeCount,
  onTidyLayout,
  onFitView,
  showMiniMap,
  onToggleMiniMap,
  onOpenQuickAdd,
}) {
  const [helpOpen, setHelpOpen] = useState(false);
  const helpRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      const el = document.activeElement;
      if (
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.tagName === 'SELECT' ||
          el.isContentEditable)
      ) {
        return;
      }
      if (e.key === '?' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setHelpOpen((prev) => !prev);
      } else if (e.key === 'Escape' && helpOpen) {
        setHelpOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [helpOpen]);

  useEffect(() => {
    if (!helpOpen) return undefined;
    const onOutside = (e) => {
      if (helpRef.current && !helpRef.current.contains(e.target)) {
        setHelpOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [helpOpen]);

  return (
    <Panel
      position="bottom-center"
      className="sb-hud-overlay rounded-xl px-1.5 py-1 flex items-center gap-0.5 sm:gap-1 mb-1 select-none relative"
    >
      {/* Quick-Add Block Anywhere (/) */}
      <button
        type="button"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          onOpenQuickAdd(rect.left, rect.top - 368);
        }}
        title="Quick-add component onto canvas (/)"
        className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--sb-accent-soft)] hover:bg-[var(--sb-surface-elevated)] border border-[var(--sb-accent-border)] text-[var(--sb-accent-ink)] hover:text-[var(--sb-ink)] transition-colors cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5 shrink-0" />
        <span>Add</span>
      </button>

      <span className="h-4 w-px bg-[var(--sb-border)] mx-0.5" />

      {/* 1. Move / Pointer (default: drag node to move, drag canvas to pan, Shift+drag to box-select) */}
      <button
        type="button"
        onClick={() => onToolModeChange('pointer')}
        title="Pointer Tool: drag nodes to move, drag empty canvas to pan, Shift+drag to box-select (V)"
        className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
          toolMode === 'pointer'
            ? 'bg-[var(--sb-primary-bg)] text-[var(--sb-primary-fg)]'
            : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
        }`}
      >
        <MousePointer2 className="w-3.5 h-3.5" />
        <span className="hidden xl:inline">Move</span>
      </button>

      {/* 2. Box-Select Marquee Tool */}
      <button
        type="button"
        onClick={() => onToolModeChange('box')}
        title="Box Select Tool: drag across canvas to select multiple components (B)"
        className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
          toolMode === 'box'
            ? 'bg-[var(--sb-primary-bg)] text-[var(--sb-primary-fg)]'
            : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
        }`}
      >
        <BoxSelect className="w-3.5 h-3.5" />
        <span className="hidden xl:inline">Box</span>
      </button>

      {/* 3. Hand / Pan-Only Tool */}
      <button
        type="button"
        onClick={() => onToolModeChange('pan')}
        title="Hand Tool: pan canvas freely without moving nodes (H or hold Space)"
        className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
          toolMode === 'pan'
            ? 'bg-[var(--sb-primary-bg)] text-[var(--sb-primary-fg)]'
            : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
        }`}
      >
        <Hand className="w-3.5 h-3.5" />
        <span className="hidden xl:inline">Pan</span>
      </button>

      <span className="hidden sm:block h-4 w-px bg-[var(--sb-border)] mx-0.5" />

      {/* Trackpad Two-Finger Scroll-to-Pan vs Mouse Wheel Zoom */}
      <button
        type="button"
        onClick={onTogglePanOnScroll}
        title={
          panOnScroll
            ? 'Trackpad Scroll Active: 2-finger scroll pans canvas, pinch/Ctrl+scroll zooms'
            : 'Mouse Wheel Zoom Active: scroll zooms, click to enable 2-finger trackpad scroll-pan'
        }
        className={`hidden md:flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
          panOnScroll
            ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)] border border-[var(--sb-border-strong)]'
            : 'text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)] border border-transparent'
        }`}
      >
        <Touchpad className="w-3.5 h-3.5" />
        <span className="hidden 2xl:inline">Trackpad</span>
      </button>

      <button
        type="button"
        onClick={onToggleSnapToGrid}
        title="Toggle 16px Snap-to-Grid"
        className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
          snapToGrid
            ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)] border border-[var(--sb-border-strong)]'
            : 'text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)] border border-transparent'
        }`}
      >
        <Grid3x3 className="w-3.5 h-3.5" />
        <span className="hidden xl:inline">Snap</span>
      </button>

      <button
        type="button"
        onClick={onTidyLayout}
        disabled={nodeCount < 2}
        title="Auto-arrange diagram layout (Shift+T)"
        className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] disabled:opacity-35 transition-colors cursor-pointer"
      >
        <LayoutGrid className="w-3.5 h-3.5" />
        <span className="hidden xl:inline">Tidy</span>
      </button>

      <button
        type="button"
        onClick={onFitView}
        disabled={nodeCount === 0}
        title="Fit diagram to viewport (F)"
        className="p-1.5 rounded-lg text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] disabled:opacity-35 transition-colors cursor-pointer"
      >
        <Maximize2 className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={onToggleMiniMap}
        title="Toggle MiniMap"
        className={`hidden sm:flex p-1.5 rounded-lg transition-colors cursor-pointer ${
          showMiniMap
            ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)]'
            : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
        }`}
      >
        <MapIcon className="w-3.5 h-3.5" />
      </button>

      <div ref={helpRef} className="relative hidden sm:flex">
        <button
          type="button"
          onClick={() => setHelpOpen((prev) => !prev)}
          aria-label="Controls and shortcuts guide"
          title="Controls & Keyboard Shortcuts (?)"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            helpOpen
              ? 'bg-[var(--sb-surface-elevated)] text-[var(--sb-ink)]'
              : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>

        {helpOpen && (
          <div
            style={{ boxShadow: 'var(--sb-dialog-shadow)' }}
            className="absolute bottom-full right-0 mb-2.5 w-76 rounded-xl bg-[var(--sb-surface)] border border-[var(--sb-border-strong)] p-3 z-50"
          >
            <div className="text-[10.5px] font-semibold uppercase tracking-wide text-[var(--sb-ink-muted)] mb-2">
              Whiteboard Controls &amp; Shortcuts
            </div>
            <div className="space-y-1.5 text-[11px]">
              {SHORTCUT_ROWS.map(([gesture, action]) => (
                <div key={gesture} className="flex items-center justify-between gap-2">
                  <span className="text-[var(--sb-ink-secondary)]">{action}</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] font-mono text-[9.5px] text-[var(--sb-ink)] shrink-0">
                    {gesture}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
});
