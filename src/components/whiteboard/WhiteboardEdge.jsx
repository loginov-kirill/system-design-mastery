import React, { useState, useEffect, useRef } from 'react';
import {
  getStraightPath,
  getBezierPath,
  getSmoothStepPath,
  Position,
  EdgeLabelRenderer,
} from 'reactflow';
import { Tag, ArrowRightLeft, Trash2, Spline } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { resolveSemanticPalette } from '../../lib/themePalette';
import { useWhiteboardActions } from './WhiteboardContext';

const QUICK_EDGE_CHIPS = [
  { tag: 'HTTPS', label: 'HTTPS', color: '#0ea5e9', lineStyle: 'solid' },
  { tag: 'gRPC', label: 'gRPC', color: '#10b981', lineStyle: 'solid' },
  { tag: 'SQL', label: 'SQL Query', color: '#d97706', lineStyle: 'solid' },
  { tag: 'Cache', label: 'GET key', color: '#6366f1', lineStyle: 'solid' },
  { tag: 'Async', label: 'Kafka Event', color: '#10b981', lineStyle: 'dashed' },
];

const SafeEdgeLabelRenderer = ({ children }) => {
  if (!EdgeLabelRenderer) return null;
  return <EdgeLabelRenderer>{children}</EdgeLabelRenderer>;
};

const renderPacketShape = (packet, packetFill) => {
  const type = String(packet.type || '').toLowerCase();
  const label = String(packet.label || '').toUpperCase();

  if (
    packet.isError ||
    type === 'error' ||
    label.includes('503') ||
    label.includes('502') ||
    label.includes('429') ||
    label.includes('ERR') ||
    label.includes('FAIL')
  ) {
    return (
      <g>
        <circle cx="8" cy="8" r="8.5" fill="#ef4444" fillOpacity="0.2" />
        <path
          d="M8 1.5L14.5 13H1.5L8 1.5z"
          fill="#ef4444"
          stroke="var(--sb-node-bg)"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path d="M8 5.4v3.4M8 10.9h.01" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    );
  }

  if (type === 'response' || label.includes('200') || label.includes('HIT') || label === 'OK') {
    return (
      <g>
        <circle cx="8" cy="8" r="8" fill={packetFill} fillOpacity="0.18" />
        <circle
          cx="8"
          cy="8"
          r="5"
          fill={packetFill}
          stroke="var(--sb-node-bg)"
          strokeWidth="1.3"
        />
        <path
          d="M5.7 8.1l1.5 1.5 3.1-3.2"
          fill="none"
          stroke="#fff"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    );
  }

  if (
    type === 'write' ||
    label.includes('WRITE') ||
    label.includes('SYNC') ||
    label.includes('COMMIT') ||
    label.includes('EVENT')
  ) {
    return (
      <g>
        <circle cx="8" cy="8" r="8.5" fill={packetFill} fillOpacity="0.16" />
        <rect
          x="3"
          y="3"
          width="10"
          height="10"
          rx="3"
          fill={packetFill}
          stroke="var(--sb-node-bg)"
          strokeWidth="1.2"
        />
        <path d="M5.5 6.5h5M5.5 9.5h5" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" />
      </g>
    );
  }

  return (
    <g>
      <circle cx="8" cy="8" r="8" fill={packetFill} fillOpacity="0.18" />
      <circle
        cx="8"
        cy="8"
        r="4.5"
        fill={packetFill}
        stroke="var(--sb-node-bg)"
        strokeWidth="1.5"
      />
    </g>
  );
};

const renderPillLabel = (x, y, rawText, strokeColor, selected = false, onDoubleClick = null) => {
  const text = String(rawText || '');
  const pillWidth = Math.max(text.length * 5.9 + 14, 30);
  const pillHeight = 18;

  return (
    <g
      className="cursor-pointer"
      onDoubleClick={
        onDoubleClick
          ? (e) => {
              e.stopPropagation();
              onDoubleClick();
            }
          : undefined
      }
    >
      <rect
        x={x - pillWidth / 2}
        y={y - pillHeight / 2}
        width={pillWidth}
        height={pillHeight}
        rx="4.5"
        fill="var(--sb-node-bg)"
        stroke={selected ? 'var(--sb-accent)' : strokeColor || 'var(--sb-border-strong)'}
        strokeOpacity={selected ? '1' : '0.65'}
        strokeWidth={selected ? '1.5' : '1'}
      />
      <text
        x={x}
        y={y + 3.3}
        fill="var(--sb-ink)"
        fontSize="9.5px"
        fontWeight="500"
        fontFamily="var(--font-mono)"
        textAnchor="middle"
      >
        {text}
      </text>
    </g>
  );
};

const getEdgePoint = (sx, sy, tx, ty, sourcePosition, targetPosition, t, pathType) => {
  if (pathType === 'straight') {
    return {
      x: sx + (tx - sx) * t,
      y: sy + (ty - sy) * t,
    };
  }
  if (pathType === 'smoothstep') {
    const mx = sx + (tx - sx) / 2;
    if (t < 0.33) {
      const tp = t / 0.33;
      return { x: sx + (mx - sx) * tp, y: sy };
    }
    if (t < 0.66) {
      const tp = (t - 0.33) / 0.33;
      return { x: mx, y: sy + (ty - sy) * tp };
    }
    const tp = (t - 0.66) / 0.34;
    return { x: mx + (tx - mx) * tp, y: ty };
  }

  const dx = Math.abs(tx - sx);
  const dy = Math.abs(ty - sy);
  let p1x = sx;
  let p1y = sy;
  let p2x = tx;
  let p2y = ty;

  const sHoriz =
    sourcePosition === Position.Left || sourcePosition === Position.Right || !sourcePosition;
  const tHoriz =
    targetPosition === Position.Left || targetPosition === Position.Right || !targetPosition;

  if (sHoriz) {
    const offset = Math.max(dx / 2, 34);
    p1x = sx + (sourcePosition === Position.Left ? -1 : 1) * offset;
  } else {
    const offset = Math.max(dy / 2, 34);
    p1y = sy + (sourcePosition === Position.Top ? -1 : 1) * offset;
  }

  if (tHoriz) {
    const offset = Math.max(dx / 2, 34);
    p2x = tx + (targetPosition === Position.Left ? -1 : 1) * offset;
  } else {
    const offset = Math.max(dy / 2, 34);
    p2y = ty + (targetPosition === Position.Top ? -1 : 1) * offset;
  }

  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;

  return {
    x: mt3 * sx + 3 * mt2 * t * p1x + 3 * mt * t2 * p2x + t3 * tx,
    y: mt3 * sy + 3 * mt2 * t * p1y + 3 * mt * t2 * p2y + t3 * ty,
  };
};

export function WhiteboardPacketEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  markerStart,
  selected,
  data,
}) {
  const appCtx = useAppContext();
  const actions = useWhiteboardActions();
  const [editingLabel, setEditingLabel] = useState(false);
  const [draftLabel, setDraftLabel] = useState(data?.label || '');
  const labelInputRef = useRef(null);
  const isEditing = Boolean(selected && editingLabel);

  useEffect(() => {
    if (isEditing) {
      const t = setTimeout(() => {
        labelInputRef.current?.focus();
        labelInputRef.current?.select();
      }, 10);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [isEditing]);

  let edgePath = '';

  if (data?.pathType === 'straight') {
    const [path] = getStraightPath({ sourceX, sourceY, targetX, targetY });
    edgePath = path;
  } else if (data?.pathType === 'smoothstep') {
    const [path] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius: 10,
    });
    edgePath = path;
  } else {
    const [path] = getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
    });
    edgePath = path;
  }

  const rawColor = data?.color || style.stroke || '#3b82f6';
  const edgePalette = resolveSemanticPalette(rawColor, 'blue', appCtx?.theme);
  const hasActivePackets = Boolean(data?.packets && data.packets.length > 0);
  const isDashed = data?.lineStyle === 'dashed';

  const midPoint = getEdgePoint(
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    0.5,
    data?.pathType
  );

  const commitInlineEdgeLabel = () => {
    setEditingLabel(false);
    const trimmed = draftLabel.trim();
    if (trimmed !== (data?.label || '')) {
      actions?.onInlineEdgeUpdate?.(id, { label: trimmed });
    }
  };

  const openInlineLabelEditor = () => {
    actions?.onSelectEdge?.(id);
    setDraftLabel(data?.label || '');
    setEditingLabel(true);
  };

  return (
    <>
      {selected && (
        <path
          d={edgePath}
          fill="none"
          stroke="var(--sb-accent)"
          strokeOpacity={0.25}
          strokeWidth={7}
          strokeLinecap="round"
        />
      )}
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        markerEnd={markerEnd}
        markerStart={data?.bidirectional ? markerStart || markerEnd : undefined}
        style={{
          fill: 'none',
          strokeWidth: selected ? 2.4 : hasActivePackets ? 2.1 : 1.75,
          stroke: edgePalette.stroke,
          strokeDasharray: isDashed ? '6 4' : undefined,
          opacity: selected ? 1 : hasActivePackets ? 0.92 : 0.68,
          transition: 'opacity 0.15s ease, stroke-width 0.15s ease',
        }}
      />
      <path
        d={edgePath}
        fill="none"
        strokeOpacity={0}
        strokeWidth={24}
        className="react-flow__edge-interaction"
        onDoubleClick={(e) => {
          e.stopPropagation();
          openInlineLabelEditor();
        }}
      />
      {data?.label &&
        renderPillLabel(
          midPoint.x,
          midPoint.y - (hasActivePackets ? 14 : 0),
          data.label,
          edgePalette.stroke,
          selected,
          openInlineLabelEditor
        )}

      {selected && actions && (
        <SafeEdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -100%) translate(${midPoint.x}px, ${midPoint.y - (data?.label ? 16 : 10)}px)`,
              pointerEvents: 'all',
            }}
            className="nodrag nopan z-30 select-none"
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
          >
            {isEditing ? (
              <div className="sb-hud-overlay rounded-lg p-1.5 shadow-md flex flex-col gap-1.5 min-w-[196px]">
                <input
                  ref={labelInputRef}
                  type="text"
                  value={draftLabel}
                  onChange={(e) => setDraftLabel(e.target.value)}
                  onBlur={commitInlineEdgeLabel}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') commitInlineEdgeLabel();
                    if (e.key === 'Escape') {
                      setDraftLabel(data?.label || '');
                      setEditingLabel(false);
                    }
                  }}
                  placeholder="Protocol (HTTPS, SQL)..."
                  aria-label="Inline connection protocol label"
                  className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-accent)] rounded px-2 py-1 text-[11px] font-mono text-[var(--sb-ink)] focus:outline-none"
                />
                <div className="flex items-center gap-1 flex-wrap">
                  {QUICK_EDGE_CHIPS.map((chip) => (
                    <button
                      key={chip.tag}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        actions.onInlineEdgeUpdate?.(id, {
                          label: chip.label,
                          color: chip.color,
                          lineStyle: chip.lineStyle,
                        });
                        setEditingLabel(false);
                      }}
                      className="px-1.5 py-0.5 rounded bg-[var(--sb-surface)] hover:bg-[var(--sb-surface-elevated)] border border-[var(--sb-border)] text-[9.5px] font-mono text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] cursor-pointer"
                    >
                      <span>{chip.tag}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="sb-hud-overlay rounded-lg px-1 py-0.5 shadow-md flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setDraftLabel(data?.label || '');
                    setEditingLabel(true);
                  }}
                  title="Edit protocol label inline (or double-click wire)"
                  className="px-1.5 py-1 rounded hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] flex items-center gap-1 text-[10px] font-medium cursor-pointer"
                >
                  <Tag className="w-3 h-3 text-[var(--sb-accent-ink)] shrink-0" />
                  <span>{data?.label ? 'Label' : '+ Label'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    actions.onInlineEdgeUpdate?.(id, {
                      lineStyle: isDashed ? 'solid' : 'dashed',
                    })
                  }
                  title="Toggle Synchronous (solid) / Asynchronous (dashed) wire"
                  className="px-1.5 py-1 rounded hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] text-[10px] font-mono cursor-pointer"
                >
                  <span>{isDashed ? 'Async' : 'Sync'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => actions.onCycleEdgeCurve?.(id)}
                  title="Switch route curve (Bezier / Step / Straight)"
                  className="p-1 rounded hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] cursor-pointer"
                >
                  <Spline className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => actions.onReverseEdge?.(id)}
                  title="Reverse connection direction"
                  className="p-1 rounded hover:bg-[var(--sb-surface-elevated)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] cursor-pointer"
                >
                  <ArrowRightLeft className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => actions.onDeleteEdge?.(id)}
                  aria-label="Delete connection"
                  title="Delete connection (Backspace)"
                  className="p-1 rounded hover:bg-red-500/15 text-[var(--sb-ink-secondary)] hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </SafeEdgeLabelRenderer>
      )}

      {data?.packets?.map((packet) => {
        const prog = packet.reverse ? 1 - packet.progress : packet.progress;
        const point = getEdgePoint(
          sourceX,
          sourceY,
          targetX,
          targetY,
          sourcePosition,
          targetPosition,
          prog,
          data?.pathType
        );

        const rawPacketColor = packet.isError
          ? '#ef4444'
          : packet.color || data?.color || '#3b82f6';
        const pktPalette = resolveSemanticPalette(rawPacketColor, 'blue', appCtx?.theme);

        return (
          <g key={packet.id} style={{ pointerEvents: 'none' }}>
            <g transform={`translate(${point.x - 8}, ${point.y - 8})`}>
              {renderPacketShape(packet, pktPalette.packet)}
            </g>
            {packet.label &&
              renderPillLabel(point.x, point.y - 18, packet.label, pktPalette.stroke, false)}
          </g>
        );
      })}
    </>
  );
}
