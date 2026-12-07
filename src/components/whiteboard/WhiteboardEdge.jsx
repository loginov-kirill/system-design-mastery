import React from 'react';
import { getStraightPath, getBezierPath, getSmoothStepPath, Position } from 'reactflow';
import { useAppContext } from '../../context/AppContext';
import { resolveSemanticPalette } from '../../lib/themePalette';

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

const renderPillLabel = (x, y, rawText, strokeColor, selected = false) => {
  const text = String(rawText || '');
  const pillWidth = Math.max(text.length * 5.9 + 14, 30);
  const pillHeight = 18;

  return (
    <g className="cursor-pointer">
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

  const labelPoint = data?.label
    ? getEdgePoint(
        sourceX,
        sourceY,
        targetX,
        targetY,
        sourcePosition,
        targetPosition,
        0.5,
        data?.pathType
      )
    : null;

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
          strokeWidth: selected ? 2.4 : hasActivePackets ? 2.1 : 1.65,
          stroke: edgePalette.stroke,
          strokeDasharray: isDashed ? '6 4' : undefined,
          opacity: selected ? 1 : hasActivePackets ? 0.92 : 0.62,
          transition: 'opacity 0.15s ease, stroke-width 0.15s ease',
        }}
      />
      <path
        d={edgePath}
        fill="none"
        strokeOpacity={0}
        strokeWidth={22}
        className="react-flow__edge-interaction"
      />
      {labelPoint &&
        renderPillLabel(
          labelPoint.x,
          labelPoint.y - (hasActivePackets ? 14 : 0),
          data.label,
          edgePalette.stroke,
          selected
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
