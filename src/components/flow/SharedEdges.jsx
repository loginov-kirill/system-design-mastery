import React from 'react';
import { getStraightPath, BaseEdge, getBezierPath, getSmoothStepPath, Position } from 'reactflow';
import { useAppContext } from '../../context/AppContext';
import { resolveSemanticPalette } from '../../lib/themePalette';

const renderPacketShape = (packet, packetFill) => {
  const type = String(packet.type || '').toLowerCase();
  const label = String(packet.label || '').toUpperCase();

  // 1. Error / Failure Packet (Crisp Alert Badge)
  if (
    packet.isError ||
    type === 'error' ||
    label === '429' ||
    label === 'ERR' ||
    label.includes('FAIL') ||
    label.includes('DROP') ||
    label.includes('STALE')
  ) {
    return (
      <g style={{ transition: 'none' }}>
        <circle cx="8" cy="8" r="8" fill="#ef4444" fillOpacity="0.18" />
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

  // 2. Write / Sync / Publish Packet (Clean Cylinder Token)
  if (
    type === 'write' ||
    type === 'db' ||
    label === 'WRITE' ||
    label === 'SET' ||
    label === 'SYNC' ||
    label === 'DB_WRITE' ||
    label === 'PUB' ||
    label.includes('DEPOSIT')
  ) {
    return (
      <g style={{ transition: 'none' }}>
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

  // 3. Read / Request / Query Packet (Document Token)
  if (
    type === 'read' ||
    type === 'query' ||
    label === 'READ' ||
    label === 'GET' ||
    label === 'REQ' ||
    label === 'QUERY' ||
    label === 'DB_READ' ||
    label === 'SUB' ||
    label.startsWith('$')
  ) {
    return (
      <g style={{ transition: 'none' }}>
        <circle cx="8" cy="8" r="8.5" fill={packetFill} fillOpacity="0.16" />
        <rect
          x="3.2"
          y="2.5"
          width="9.6"
          height="11"
          rx="2"
          fill={packetFill}
          stroke="var(--sb-node-bg)"
          strokeWidth="1.2"
        />
        <path
          d="M5.5 6h5M5.5 8.5h5M5.5 11h3"
          stroke="#fff"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
      </g>
    );
  }

  // 4. Auth / JWT / OK Packet (Lock Shield Token)
  if (
    type === 'auth' ||
    type === 'token' ||
    label === 'AUTH' ||
    label === 'JWT' ||
    label === 'TOKEN' ||
    label.includes('HANDSHAKE') ||
    label === '200 OK' ||
    label === 'OK'
  ) {
    return (
      <g style={{ transition: 'none' }}>
        <circle cx="8" cy="8" r="8.5" fill={packetFill} fillOpacity="0.16" />
        <rect
          x="3.2"
          y="6.2"
          width="9.6"
          height="6.8"
          rx="1.6"
          fill={packetFill}
          stroke="var(--sb-node-bg)"
          strokeWidth="1.1"
        />
        <path
          d="M5.4 6.2V4.6a2.6 2.6 0 0 1 5.2 0v1.6"
          fill="none"
          stroke={packetFill}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>
    );
  }

  // 5. Default Precision Telemetry Pulse Token (Zero Neon Blur)
  return (
    <g style={{ transition: 'none' }}>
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

const renderPillLabel = (x, y, rawText, accentColor) => {
  const text = String(rawText || '');
  const pillWidth = Math.max(text.length * 5.8 + 12, 28);
  const pillHeight = 16;

  return (
    <g style={{ pointerEvents: 'none' }}>
      <rect
        x={x - pillWidth / 2}
        y={y - pillHeight / 2}
        width={pillWidth}
        height={pillHeight}
        rx="4"
        fill="var(--sb-node-bg)"
        stroke={accentColor || 'var(--sb-border-strong)'}
        strokeOpacity="0.55"
        strokeWidth="1"
      />
      <text
        x={x}
        y={y + 3.2}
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
  } else if (pathType === 'smoothstep') {
    const mx = sx + (tx - sx) / 2;
    if (t < 0.33) {
      const tPrime = t / 0.33;
      return {
        x: sx + (mx - sx) * tPrime,
        y: sy,
      };
    } else if (t < 0.66) {
      const tPrime = (t - 0.33) / 0.33;
      return {
        x: mx,
        y: sy + (ty - sy) * tPrime,
      };
    } else {
      const tPrime = (t - 0.66) / 0.34;
      return {
        x: mx + (tx - mx) * tPrime,
        y: ty,
      };
    }
  } else {
    const dx = Math.abs(tx - sx);
    const dy = Math.abs(ty - sy);

    let p1x = sx;
    let p1y = sy;
    let p2x = tx;
    let p2y = ty;

    const isHorizontal =
      sourcePosition === Position.Left ||
      sourcePosition === Position.Right ||
      targetPosition === Position.Left ||
      targetPosition === Position.Right ||
      !sourcePosition;

    if (isHorizontal) {
      const offset = Math.max(dx / 2, 30);
      const sDir = sourcePosition === Position.Left ? -1 : 1;
      const tDir = targetPosition === Position.Left ? -1 : 1;
      p1x = sx + sDir * offset;
      p2x = tx + tDir * offset;
    } else {
      const offset = Math.max(dy / 2, 30);
      const sDir = sourcePosition === Position.Top ? -1 : 1;
      const tDir = targetPosition === Position.Top ? -1 : 1;
      p1y = sy + sDir * offset;
      p2y = ty + tDir * offset;
    }

    const mt = 1 - t;
    const mt2 = mt * mt;
    const mt3 = mt2 * mt;
    const t2 = t * t;
    const t3 = t2 * t;

    const x = mt3 * sx + 3 * mt2 * t * p1x + 3 * mt * t2 * p2x + t3 * tx;
    const y = mt3 * sy + 3 * mt2 * t * p1y + 3 * mt * t2 * p2y + t3 * ty;

    return { x, y };
  }
};

export const PacketEdge = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  data,
}) => {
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

  const edgePalette = data?.color
    ? resolveSemanticPalette(data.color, 'neutral', appCtx?.theme)
    : null;

  const hasActivePackets = Boolean(data?.packets && data.packets.length > 0);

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

  // Normalize any neon inline style.stroke passed by labs
  const cleanedStyle = { ...style };
  if (cleanedStyle.stroke) {
    cleanedStyle.stroke = resolveSemanticPalette(
      cleanedStyle.stroke,
      'neutral',
      appCtx?.theme
    ).stroke;
  }

  return (
    <>
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        markerEnd={markerEnd}
        style={{
          strokeWidth: hasActivePackets ? 2 : 1.5,
          stroke: edgePalette ? edgePalette.stroke : 'var(--sb-edge-idle)',
          opacity: hasActivePackets ? 0.85 : 0.45,
          transition: 'opacity 0.15s ease, stroke-width 0.15s ease',
          ...cleanedStyle,
        }}
      />
      <path
        d={edgePath}
        fill="none"
        strokeOpacity={0}
        strokeWidth={20}
        className="react-flow__edge-interaction"
      />
      {labelPoint &&
        !hasActivePackets &&
        renderPillLabel(labelPoint.x, labelPoint.y - 10, data.label)}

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
          <g key={packet.id} style={{ transition: 'none' }}>
            <g transform={`translate(${point.x - 8}, ${point.y - 8})`}>
              {renderPacketShape(packet, pktPalette.packet)}
            </g>

            {packet.label &&
              renderPillLabel(point.x, point.y - 18, packet.label, pktPalette.stroke)}
          </g>
        );
      })}
    </>
  );
};

export const AnimatedBezierEdge = ({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  data,
  markerEnd,
}) => {
  const appCtx = useAppContext();
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const palette = resolveSemanticPalette(style.stroke || '#3b82f6', 'blue', appCtx?.theme);

  return (
    <>
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={{ ...style, stroke: style.stroke ? palette.stroke : 'var(--sb-edge-idle)' }}
      />
      {data?.isAnimated && (
        <circle r="4" fill={palette.packet}>
          <animateMotion dur="2s" repeatCount="indefinite" path={edgePath} />
        </circle>
      )}
    </>
  );
};

export const SharedEdgeTypes = {
  packetEdge: PacketEdge,
  animated: AnimatedBezierEdge,
};
