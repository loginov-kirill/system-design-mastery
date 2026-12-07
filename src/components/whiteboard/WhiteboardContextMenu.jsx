import React, { useEffect, useRef } from 'react';
import {
  Plus,
  StickyNote,
  Box,
  ClipboardPaste,
  LayoutGrid,
  Maximize2,
  CheckSquare,
  Zap,
  Power,
  Copy,
  Trash2,
  ArrowRightLeft,
  GitBranch,
  AlignStartVertical,
  AlignStartHorizontal,
  Scan,
} from 'lucide-react';

export default React.memo(function WhiteboardContextMenu({
  menu,
  hasClipboard,
  onClose,
  onOpenQuickAddAt,
  onOpenQuickConnectFrom,
  onAddNoteAt,
  onAddBoundaryAt,
  onPasteAt,
  onTidyLayout,
  onFitView,
  onSelectAll,
  onInjectFromNode,
  onToggleCrash,
  onFitBoundary,
  onWrapInBoundary,
  onDuplicateNode,
  onCopySelection,
  onDeleteNode,
  onAlignSelected,
  onDuplicateSelected,
  onDeleteSelectedNodes,
  onReverseEdge,
  onToggleEdgeAsync,
  onCycleEdgeCurve,
  onDeleteEdge,
}) {
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menu) return undefined;
    const handlePointerDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const menuW = 228;
  const menuH = 280;
  const left = Math.max(10, Math.min(menu.screenX, vw - menuW - 10));
  const top = Math.max(52, Math.min(menu.screenY, vh - menuH - 12));

  const Item = ({ icon: Icon, label, shortcut, danger = false, disabled = false, onClick }) => (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        onClick();
        onClose();
      }}
      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
        danger
          ? 'text-red-500 hover:bg-red-500/12'
          : 'text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
      }`}
    >
      <span className="flex items-center gap-2 min-w-0">
        {Icon && (
          <Icon
            className={`w-3.5 h-3.5 shrink-0 ${
              danger ? 'text-red-500' : 'text-[var(--sb-ink-secondary)]'
            }`}
          />
        )}
        <span className="truncate font-medium">{label}</span>
      </span>
      {shortcut && (
        <span className="text-[10px] font-mono text-[var(--sb-ink-muted)] shrink-0">
          {shortcut}
        </span>
      )}
    </button>
  );

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Canvas context menu"
      style={{
        left,
        top,
        width: menuW,
        boxShadow: 'var(--sb-dialog-shadow)',
      }}
      className="fixed z-50 rounded-xl bg-[var(--sb-surface)] border border-[var(--sb-border-strong)] p-1.5 select-none space-y-0.5"
      onContextMenu={(e) => e.preventDefault()}
    >
      {menu.kind === 'pane' && (
        <>
          <Item
            icon={Plus}
            label="Add Component Here..."
            shortcut="/"
            onClick={() => onOpenQuickAddAt(menu.screenX, menu.screenY, menu.flowPos)}
          />
          <Item
            icon={StickyNote}
            label="Add Design Note"
            shortcut="N"
            onClick={() => onAddNoteAt(menu.flowPos)}
          />
          <Item
            icon={Box}
            label="Add VPC / Cluster Zone"
            onClick={() => onAddBoundaryAt(menu.flowPos)}
          />
          <div className="my-1 border-t border-[var(--sb-border)]" />
          <Item
            icon={ClipboardPaste}
            label="Paste Here"
            shortcut="Ctrl+V"
            disabled={!hasClipboard}
            onClick={() => onPasteAt(menu.flowPos)}
          />
          <Item icon={CheckSquare} label="Select All" shortcut="Ctrl+A" onClick={onSelectAll} />
          <Item
            icon={LayoutGrid}
            label="Auto-Tidy Layout"
            shortcut="Shift+T"
            onClick={onTidyLayout}
          />
          <Item icon={Maximize2} label="Fit Diagram to View" shortcut="F" onClick={onFitView} />
        </>
      )}

      {menu.kind === 'node' && menu.node && (
        <>
          {menu.node.type !== 'boundary' && menu.node.type !== 'note' && (
            <>
              <Item
                icon={Plus}
                label="Connect Next Block..."
                onClick={() => onOpenQuickConnectFrom(menu.node.id, menu.screenX, menu.screenY)}
              />
              <Item
                icon={Zap}
                label="Send Test Request"
                onClick={() => onInjectFromNode(menu.node.id)}
              />
            </>
          )}
          {menu.node.type === 'boundary' && (
            <Item
              icon={Scan}
              label="Fit VPC to Enclosed Nodes"
              onClick={() => onFitBoundary(menu.node.id)}
            />
          )}
          {menu.canCrash && (
            <Item
              icon={Power}
              label={menu.node.data?.isCrashed ? 'Restore Node Online' : 'Simulate Node Crash'}
              onClick={() => onToggleCrash(menu.node.id)}
            />
          )}
          {menu.node.type !== 'boundary' && (
            <Item icon={Box} label="Wrap in VPC Boundary" onClick={onWrapInBoundary} />
          )}
          <div className="my-1 border-t border-[var(--sb-border)]" />
          <Item
            icon={Copy}
            label="Duplicate"
            shortcut="Ctrl+D"
            onClick={() => onDuplicateNode(menu.node.id)}
          />
          <Item icon={ClipboardPaste} label="Copy" shortcut="Ctrl+C" onClick={onCopySelection} />
          <div className="my-1 border-t border-[var(--sb-border)]" />
          <Item
            icon={Trash2}
            label="Delete Component"
            shortcut="Del"
            danger
            onClick={() => onDeleteNode(menu.node.id)}
          />
        </>
      )}

      {menu.kind === 'multi' && (
        <>
          <Item
            icon={AlignStartVertical}
            label="Align Left Column"
            onClick={() => onAlignSelected('left')}
          />
          <Item
            icon={AlignStartHorizontal}
            label="Align Top Row"
            onClick={() => onAlignSelected('top')}
          />
          <Item icon={Box} label="Wrap in VPC Boundary" onClick={onWrapInBoundary} />
          <div className="my-1 border-t border-[var(--sb-border)]" />
          <Item
            icon={Copy}
            label={`Duplicate ${menu.count} Components`}
            shortcut="Ctrl+D"
            onClick={onDuplicateSelected}
          />
          <Item
            icon={Trash2}
            label={`Delete ${menu.count} Components`}
            shortcut="Del"
            danger
            onClick={onDeleteSelectedNodes}
          />
        </>
      )}

      {menu.kind === 'edge' && menu.edge && (
        <>
          <Item
            icon={ArrowRightLeft}
            label="Reverse Direction"
            onClick={() => onReverseEdge(menu.edge.id)}
          />
          <Item
            icon={GitBranch}
            label={
              menu.edge.data?.lineStyle === 'dashed'
                ? 'Switch to Sync (Solid)'
                : 'Switch to Async (Dashed)'
            }
            onClick={() => onToggleEdgeAsync(menu.edge.id)}
          />
          <Item
            icon={LayoutGrid}
            label="Cycle Route Curve"
            onClick={() => onCycleEdgeCurve(menu.edge.id)}
          />
          <div className="my-1 border-t border-[var(--sb-border)]" />
          <Item
            icon={Trash2}
            label="Delete Connection"
            shortcut="Del"
            danger
            onClick={() => onDeleteEdge(menu.edge.id)}
          />
        </>
      )}
    </div>
  );
});
