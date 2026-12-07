import React, { useState, useRef, useEffect } from 'react';
import { Handle, Position, NodeResizer, NodeToolbar } from 'reactflow';
import { Cpu, MemoryStick, Zap, Power, Copy, Trash2, Plus, Scan } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { resolveSemanticPalette } from '../../lib/themePalette';
import { getComponentVisualMeta } from './whiteboardCatalog';
import { useWhiteboardActions } from './WhiteboardContext';

const SafeNodeToolbar = ({ isVisible, children }) => {
  if (!NodeToolbar) return null;
  return (
    <NodeToolbar isVisible={isVisible} position={Position.Top} offset={10}>
      {children}
    </NodeToolbar>
  );
};

const SafeNodeResizer = ({ isVisible, minWidth, minHeight, color, onResizeEnd }) => {
  if (!NodeResizer) return null;
  return (
    <NodeResizer
      isVisible={isVisible}
      minWidth={minWidth}
      minHeight={minHeight}
      lineStyle={{
        borderColor: color || 'var(--sb-accent)',
        borderWidth: 1,
        pointerEvents: 'auto',
      }}
      handleStyle={{
        width: 8,
        height: 8,
        borderRadius: 2,
        backgroundColor: 'var(--sb-node-bg)',
        border: `1.5px solid ${color || 'var(--sb-accent)'}`,
        pointerEvents: 'auto',
      }}
      onResizeEnd={onResizeEnd}
    />
  );
};

const NodeQuickToolbar = ({ id, type, data, selected }) => {
  const actions = useWhiteboardActions();
  if (!actions || !selected || actions.selectedCount > 1) return null;
  const meta = getComponentVisualMeta(type, data);

  return (
    <SafeNodeToolbar isVisible={selected}>
      <div className="sb-hud-overlay rounded-lg px-1.5 py-1 flex items-center gap-1 shadow-md select-none">
        {!meta.isBoundary && !meta.isNote && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const rect = e.currentTarget.getBoundingClientRect();
              actions.onOpenQuickConnectFromNode?.(id, rect.right + 8, rect.top);
            }}
            title="Add and connect next component"
            className="px-2 py-1 rounded-md bg-[var(--sb-accent-soft)] hover:bg-[var(--sb-surface-elevated)] border border-[var(--sb-accent-border)] text-[var(--sb-accent-ink)] hover:text-[var(--sb-ink)] transition-colors cursor-pointer flex items-center gap-1 text-[10.5px] font-semibold"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Connect</span>
          </button>
        )}

        {meta.isBoundary && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              actions.onFitBoundary?.(id);
            }}
            title="Resize VPC boundary around enclosed components"
            className="px-2 py-1 rounded-md hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors cursor-pointer flex items-center gap-1 text-[10.5px] font-medium"
          >
            <Scan className="w-3.5 h-3.5 text-[var(--sb-accent-ink)] shrink-0" />
            <span>Fit Zone</span>
          </button>
        )}

        {!meta.isBoundary && !meta.isNote && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              actions.onInjectFromNode(id);
            }}
            title="Send test request from this node"
            className="p-1.5 rounded-md hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors cursor-pointer flex items-center gap-1 text-[10.5px] font-medium"
          >
            <Zap className="w-3.5 h-3.5 text-[var(--sb-accent-ink)]" />
            <span className="hidden sm:inline">Trace</span>
          </button>
        )}

        {meta.canCrash && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              actions.onToggleCrash(id);
            }}
            title={data.isCrashed ? 'Restore node online' : 'Simulate node crash / offline'}
            className={`p-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1 text-[10.5px] font-medium ${
              data.isCrashed
                ? 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                : 'hover:bg-red-500/12 text-[var(--sb-ink-secondary)] hover:text-red-500'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{data.isCrashed ? 'Restore' : 'Crash'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            actions.onDuplicateNode(id);
          }}
          title="Duplicate component (Ctrl+D)"
          className="p-1.5 rounded-md hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            actions.onDeleteNode(id);
          }}
          aria-label="Remove node"
          title="Remove node (Backspace)"
          className="p-1.5 rounded-md hover:bg-red-500/15 text-[var(--sb-ink-secondary)] hover:text-red-500 transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </SafeNodeToolbar>
  );
};

const OmniHandles = ({ selected, accentColor }) => {
  const baseClass = `wb-port ${selected ? 'wb-port-selected' : ''}`;
  const style = {
    '--wb-port-accent': accentColor || 'var(--sb-accent)',
  };
  const portTitle = 'Drag to connect, or drop on empty canvas to add next block';

  return (
    <>
      <Handle
        type="source"
        position={Position.Left}
        id="left"
        title={portTitle}
        className={baseClass}
        style={style}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        title={portTitle}
        className={baseClass}
        style={style}
      />
      <Handle
        type="source"
        position={Position.Top}
        id="top"
        title={portTitle}
        className={baseClass}
        style={style}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        title={portTitle}
        className={baseClass}
        style={style}
      />
    </>
  );
};

function InlineEditableLabel({ value, fallback, onCommit, className = '', multiline = false }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || '');
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commit = () => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed !== (value || '')) {
      onCommit(trimmed || fallback);
    }
  };

  if (editing) {
    if (multiline) {
      return (
        <textarea
          ref={inputRef}
          value={draft}
          rows={3}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Escape') {
              setDraft(value || '');
              setEditing(false);
            }
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              commit();
            }
          }}
          className="nodrag nowheel w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-accent)] rounded px-1.5 py-1 text-[11px] text-[var(--sb-ink)] focus:outline-none resize-none"
        />
      );
    }

    return (
      <input
        ref={inputRef}
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            setDraft(value || '');
            setEditing(false);
          }
        }}
        className="nodrag w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-accent)] rounded px-1.5 py-0.5 text-center text-[11.5px] font-semibold text-[var(--sb-ink)] focus:outline-none"
      />
    );
  }

  return (
    <div
      onDoubleClick={(e) => {
        e.stopPropagation();
        setDraft(value || fallback || '');
        setEditing(true);
      }}
      title="Double-click to rename"
      className={className}
    >
      {value || fallback}
    </div>
  );
}

/**
 * Standard Architectural Card Node (used for Client, Server, Service, LB, Gateway, AI, DB, Cache, Queue, Storage, Security)
 */
export function WhiteboardComponentNode({ id, type, data, selected }) {
  const appCtx = useAppContext();
  const actions = useWhiteboardActions();
  const meta = getComponentVisualMeta(type, data);
  const Icon = meta.Icon;

  const maxLoad = Number(data.maxLoad) || 0;
  const effectiveLoad = Math.min(
    (Number(data.load) || 0) + (Number(data.simLoad) || 0),
    maxLoad || 100
  );
  const loadPct = maxLoad > 0 ? Math.min((effectiveLoad / maxLoad) * 100, 100) : 0;
  const isOverloaded = maxLoad > 0 && loadPct >= 95 && !data.isCrashed;

  let rawColor = data.color;
  if (data.isCrashed) rawColor = '#ef4444';
  else if (isOverloaded) rawColor = '#ef4444';
  else if (maxLoad > 0 && loadPct >= 75) rawColor = '#f59e0b';

  const palette = resolveSemanticPalette(rawColor, meta.family, appCtx?.theme);
  const isActivePulse = Boolean(data.activePulse) && !data.isCrashed;

  // Circular Proxy / Mesh node variant
  if (meta.isCircular) {
    const dim = Number(data.size) || 104;
    return (
      <div
        className="wb-node-group relative flex flex-col items-center justify-center text-center transition-all duration-150"
        style={{
          width: dim,
          height: dim,
          borderRadius: '50%',
          background: 'var(--sb-node-bg)',
          color: 'var(--sb-ink)',
          border: `1.5px solid ${
            data.isCrashed
              ? '#ef4444'
              : selected || isActivePulse
                ? palette.stroke
                : palette.tintBorder
          }`,
          boxShadow: selected
            ? `0 0 0 2px var(--sb-accent), var(--sb-node-shadow)`
            : isActivePulse
              ? `0 0 0 2px ${palette.tintBg}, var(--sb-node-shadow)`
              : 'var(--sb-node-shadow)',
          padding: 10,
        }}
      >
        <NodeQuickToolbar id={id} type={type} data={data} selected={selected} />
        <OmniHandles selected={selected} accentColor={palette.stroke} />

        <div
          className="w-6 h-6 rounded-full flex items-center justify-center mb-1 shrink-0"
          style={{ background: palette.tintBg, color: palette.accent }}
        >
          <Icon size={13} />
        </div>

        <InlineEditableLabel
          value={data.label}
          fallback={meta.roleLabel}
          onCommit={(nextLabel) => actions?.onInlineUpdate(id, { label: nextLabel })}
          className="font-semibold text-[11px] leading-tight tracking-tight px-1 text-[var(--sb-ink)] max-w-full truncate"
        />

        {data.subLabel && (
          <div
            className="text-[8.5px] font-mono leading-tight mt-0.5 truncate text-[var(--sb-ink-muted)]"
            style={{ maxWidth: dim - 22 }}
          >
            {data.subLabel}
          </div>
        )}

        {data.isCrashed && (
          <div
            style={{
              backgroundColor: 'color-mix(in srgb, var(--sb-node-bg) 88%, #ef4444 12%)',
              borderColor: 'rgba(239, 68, 68, 0.55)',
            }}
            className="absolute inset-0 rounded-full backdrop-blur-[2px] flex items-center justify-center font-mono font-semibold text-red-500 text-[10px] tracking-wider border z-10"
          >
            OFFLINE
          </div>
        )}
      </div>
    );
  }

  const sideBorder = `1px solid ${
    data.isCrashed || isOverloaded
      ? '#ef4444'
      : selected || isActivePulse
        ? palette.stroke
        : 'var(--sb-border-strong)'
  }`;

  return (
    <div
      className="wb-node-group relative transition-all duration-150"
      style={{
        width: 156,
        background: 'var(--sb-node-bg)',
        color: 'var(--sb-ink)',
        borderRadius: '10px',
        borderRight: sideBorder,
        borderBottom: sideBorder,
        borderLeft: sideBorder,
        borderTop: `2.5px solid ${data.isCrashed || isOverloaded ? '#ef4444' : palette.stroke}`,
        padding: meta.badge ? '14px 12px 11px' : '11px 12px',
        boxShadow: selected
          ? '0 0 0 2px var(--sb-accent), var(--sb-node-shadow)'
          : isActivePulse
            ? `0 0 0 2px ${palette.tintBg}, var(--sb-node-shadow)`
            : 'var(--sb-node-shadow)',
      }}
    >
      <NodeQuickToolbar id={id} type={type} data={data} selected={selected} />
      <OmniHandles selected={selected} accentColor={palette.stroke} />

      {meta.badge && (
        <div
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[8.5px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded font-mono whitespace-nowrap"
          style={{
            background: 'var(--sb-node-bg)',
            border: `1px solid ${palette.tintBorder}`,
            color: palette.accent,
          }}
        >
          {meta.badge}
        </div>
      )}

      {/* Header Row: Icon Badge + Role Tag */}
      <div className="flex items-center justify-between gap-1.5 mb-2">
        <div
          className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
          style={{
            background: palette.tintBg,
            border: `1px solid ${palette.tintBorder}`,
            color: palette.accent,
          }}
        >
          <Icon size={13.5} />
        </div>
        <span
          className="text-[8.5px] font-mono font-medium uppercase tracking-wider truncate"
          style={{ color: data.isCrashed ? '#ef4444' : 'var(--sb-ink-muted)' }}
        >
          {isOverloaded ? 'HIGH LOAD' : meta.roleLabel}
        </span>
      </div>

      {/* Node Title (Double-click inline editable) */}
      <InlineEditableLabel
        value={data.label}
        fallback={meta.roleLabel}
        onCommit={(nextLabel) => actions?.onInlineUpdate(id, { label: nextLabel })}
        className="font-semibold text-[12px] tracking-[-0.015em] leading-snug text-left text-[var(--sb-ink)] break-words"
      />

      {/* Subtitle / Tech Spec Pill */}
      {data.subLabel && (
        <div
          className="mt-1.5 text-[9.5px] px-2 py-1 rounded flex items-center justify-between leading-tight truncate"
          style={{
            background: 'var(--sb-node-sub)',
            border: '1px solid var(--sb-border)',
            color: 'var(--sb-ink-secondary)',
            fontFamily: 'var(--font-mono)',
          }}
        >
          <span className="truncate">{data.subLabel}</span>
        </div>
      )}

      {/* Optional Hardware Specs */}
      {data.showSpecs && (
        <div className="mt-1.5 pt-1.5 border-t border-[var(--sb-border)] flex items-center justify-between text-[9px] font-mono text-[var(--sb-ink-muted)]">
          <span className="inline-flex items-center gap-1">
            <Cpu size={10} />
            <span>{data.size === 'large' ? '16 vCPU' : '4 vCPU'}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <MemoryStick size={10} />
            <span>{data.size === 'large' ? '64GB' : '8GB'}</span>
          </span>
        </div>
      )}

      {/* Optional Load Bar */}
      {maxLoad > 0 && (
        <div className="mt-2">
          <div
            className="w-full h-[3.5px] rounded-full overflow-hidden"
            style={{ background: 'var(--sb-node-sub)' }}
          >
            <div
              style={{
                height: '100%',
                width: `${loadPct}%`,
                background: palette.stroke,
                transition: 'width 0.18s ease',
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[8.5px] font-mono text-[var(--sb-ink-muted)] mt-1">
            <span>LOAD</span>
            <span>
              {Math.round(effectiveLoad)}/{maxLoad}
            </span>
          </div>
        </div>
      )}

      {/* Optional Cache Hit Rate or Replica Lag */}
      {meta.hasCacheHit && data.cacheHitRate !== undefined && (
        <div className="mt-1.5 flex items-center justify-between text-[9px] font-mono text-[var(--sb-ink-muted)]">
          <span>HIT RATIO</span>
          <span style={{ color: palette.accent }}>{data.cacheHitRate}%</span>
        </div>
      )}

      {meta.hasLag && data.lag !== undefined && (
        <div className="mt-1.5 flex items-center justify-between text-[9px] font-mono text-[var(--sb-ink-muted)]">
          <span>REPL LAG</span>
          <span style={{ color: palette.accent }}>{data.lag}s</span>
        </div>
      )}

      {/* Offline Crash Overlay */}
      {data.isCrashed && (
        <div
          style={{
            backgroundColor: 'color-mix(in srgb, var(--sb-node-bg) 88%, #ef4444 12%)',
            borderColor: 'rgba(239, 68, 68, 0.55)',
          }}
          className="absolute inset-0 backdrop-blur-[2px] rounded-[9px] flex items-center justify-center font-mono font-semibold text-red-500 text-xs tracking-wider border z-10"
        >
          OFFLINE
        </div>
      )}
    </div>
  );
}

/**
 * Resizable, Non-Blocking VPC / Cluster Boundary Container
 */
export function WhiteboardBoundaryNode({ id, data, selected }) {
  const appCtx = useAppContext();
  const actions = useWhiteboardActions();
  const meta = getComponentVisualMeta('boundary', data);
  const Icon = meta.Icon;
  const palette = resolveSemanticPalette(data.color || '#64748b', 'neutral', appCtx?.theme);

  const width = Number(data.width) || 480;
  const height = Number(data.height) || 340;

  return (
    <div
      style={{
        width,
        height,
        background: palette.tintBg,
        border: `1.5px dashed ${selected ? palette.stroke : palette.tintBorder}`,
        borderRadius: '14px',
        position: 'relative',
        pointerEvents: 'none',
        boxShadow: selected ? `0 0 0 2px var(--sb-accent-soft)` : 'none',
      }}
    >
      <SafeNodeResizer
        isVisible={selected}
        minWidth={220}
        minHeight={150}
        color={palette.stroke}
        onResizeEnd={(_evt, params) => {
          actions?.onInlineUpdate(id, {
            width: Math.round(params.width),
            height: Math.round(params.height),
          });
        }}
      />
      <NodeQuickToolbar id={id} type="boundary" data={data} selected={selected} />

      {/* Draggable Header Bar (pointer-events: auto so ONLY the header bar grabs/selects the boundary, never blocking child nodes inside!) */}
      <div
        title="Drag header to move VPC and enclosed components together (hold Alt to move frame only)"
        className="px-3.5 py-2 rounded-t-[13px] border-b border-dashed flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing"
        style={{
          pointerEvents: 'auto',
          backgroundColor: 'color-mix(in srgb, var(--sb-panel) 84%, transparent)',
          borderColor: palette.tintBorder,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span style={{ color: palette.accent }} className="shrink-0">
            <Icon size={13} />
          </span>
          <InlineEditableLabel
            value={data.label}
            fallback="VPC / Zone"
            onCommit={(nextLabel) => actions?.onInlineUpdate(id, { label: nextLabel })}
            className="font-mono text-[11px] font-semibold tracking-wide text-[var(--sb-ink)] truncate"
          />
        </div>
        {data.subLabel && (
          <span className="text-[10px] font-mono text-[var(--sb-ink-muted)] truncate hidden sm:inline">
            {data.subLabel}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Resizable Architectural Specification Note Card
 */
export function WhiteboardNoteNode({ id, data, selected }) {
  const appCtx = useAppContext();
  const actions = useWhiteboardActions();
  const meta = getComponentVisualMeta('note', data);
  const Icon = meta.Icon;
  const palette = resolveSemanticPalette(data.color || '#64748b', 'neutral', appCtx?.theme);
  const width = Number(data.width) || 200;

  const dashedBorder = `1px dashed ${selected ? palette.stroke : 'var(--sb-border-strong)'}`;

  return (
    <div
      className="wb-node-group relative text-left transition-all duration-150"
      style={{
        width,
        minHeight: data.height ? Number(data.height) : undefined,
        background: 'var(--sb-node-bg)',
        color: 'var(--sb-ink)',
        borderTop: dashedBorder,
        borderRight: dashedBorder,
        borderBottom: dashedBorder,
        borderLeft: `3px solid ${palette.stroke}`,
        borderRadius: '10px',
        padding: '10px 12px',
        boxShadow: selected
          ? '0 0 0 2px var(--sb-accent), var(--sb-card-shadow)'
          : 'var(--sb-card-shadow)',
      }}
    >
      <SafeNodeResizer
        isVisible={selected}
        minWidth={150}
        minHeight={76}
        color={palette.stroke}
        onResizeEnd={(_evt, params) => {
          actions?.onInlineUpdate(id, {
            width: Math.round(params.width),
            height: Math.round(params.height),
          });
        }}
      />
      <NodeQuickToolbar id={id} type="note" data={data} selected={selected} />
      <OmniHandles selected={selected} accentColor={palette.stroke} />

      <div className="flex items-center gap-1.5 mb-1.5 text-[9.5px] font-mono text-[var(--sb-ink-muted)]">
        <Icon size={11.5} style={{ color: palette.accent }} />
        <InlineEditableLabel
          value={data.label}
          fallback="Note"
          onCommit={(nextLabel) => actions?.onInlineUpdate(id, { label: nextLabel })}
          className="font-semibold text-[11.5px] font-sans text-[var(--sb-ink)] truncate flex-1"
        />
      </div>

      <InlineEditableLabel
        value={data.subLabel}
        fallback="Double-click to write architectural notes..."
        multiline
        onCommit={(nextSub) => actions?.onInlineUpdate(id, { subLabel: nextSub })}
        className="text-[11px] leading-relaxed text-[var(--sb-ink-secondary)] whitespace-pre-wrap break-words"
      />
    </div>
  );
}
