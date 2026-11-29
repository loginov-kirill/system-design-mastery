import React from 'react';
import { getStraightPath, BaseEdge, getBezierPath, getSmoothStepPath, Position } from 'reactflow';

const renderPacketShape = (packet, packetColor, glowColor) => {
  const type = String(packet.type || '').toLowerCase();
  const label = String(packet.label || '').toUpperCase();

  // 1. Error / Failure Packet (Warning Triangle)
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
        <path
          d="M8 1L15 13H1L8 1z"
          fill="#ff0055"
          style={{ filter: 'drop-shadow(0px 0px 8px rgba(255, 0, 85, 0.9))' }}
        />
        <path d="M8 5v4M8 11h.01" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    );
  }

  // 2. Write / Sync / Publish Packet (Database Cylinder)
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
        <path
          d="M8 2c-3.3 0-5 0.8-5 1.5v2.5c0 0.7 1.7 1.5 5 1.5s5-0.8 5-1.5V3.5c0-0.7-1.7-1.5-5-1.5z"
          fill={packetColor}
          style={{ filter: `drop-shadow(0px 0px 6px ${glowColor})` }}
        />
        <path
          d="M3 4.5v2.5c0 .7 1.7 1.5 5 1.5s5-.8 5-1.5v-2.5"
          fill="none"
          stroke="#fff"
          strokeWidth="1"
          style={{ opacity: 0.8 }}
        />
        <path
          d="M3 7v2.5c0 .7 1.7 1.5 5 1.5s5-.8 5-1.5V7"
          fill="none"
          stroke="#fff"
          strokeWidth="1"
          style={{ opacity: 0.8 }}
        />
      </g>
    );
  }

  // 3. Read / Request / Query / Get Packet (Document with Lines)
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
        <path
          d="M12 2H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4L12 2z"
          fill={packetColor}
          style={{ filter: `drop-shadow(0px 0px 6px ${glowColor})` }}
        />
        <path d="M10 2v2.5h2.5" fill="none" stroke="#fff" strokeWidth="0.8" />
        <line
          x1="5"
          y1="6"
          x2="10"
          y2="6"
          stroke="#050510"
          strokeWidth="1"
          style={{ opacity: 0.7 }}
        />
        <line
          x1="5"
          y1="9"
          x2="11"
          y2="9"
          stroke="#050510"
          strokeWidth="1"
          style={{ opacity: 0.7 }}
        />
        <line
          x1="5"
          y1="12"
          x2="8"
          y2="12"
          stroke="#050510"
          strokeWidth="1"
          style={{ opacity: 0.7 }}
        />
      </g>
    );
  }

  // 4. Lock / Auth / JWT / Handshake Packet (Keylock Shield)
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
        <rect
          x="3"
          y="6"
          width="10"
          height="7"
          rx="1"
          fill={packetColor}
          style={{ filter: `drop-shadow(0px 0px 6px ${glowColor})` }}
        />
        <path
          d="M5 6V4a3 3 0 0 1 6 0v2"
          fill="none"
          stroke="#fff"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
    );
  }

  // 5. Default glowing concentric orbit sphere
  return (
    <g style={{ transition: 'none' }}>
      <circle
        cx="8"
        cy="8"
        r="4"
        fill="#fff"
        style={{ filter: `drop-shadow(0px 0px 8px ${glowColor})` }}
      />
      <circle
        cx="8"
        cy="8"
        r="6"
        fill="none"
        stroke={packetColor}
        strokeWidth="1"
        strokeDasharray="2 1"
        style={{ opacity: 0.8 }}
      />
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
    // Default: Bezier curve
    // Calculate control points based on connection positions
    const dx = Math.abs(tx - sx);
    const dy = Math.abs(ty - sy);

    let p1x = sx;
    let p1y = sy;
    let p2x = tx;
    let p2y = ty;

    // Determine direction vectors based on position handles
    const isHorizontal =
      sourcePosition === Position.Left ||
      sourcePosition === Position.Right ||
      targetPosition === Position.Left ||
      targetPosition === Position.Right ||
      !sourcePosition; // Fallback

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

    // Cubic Bezier interpolation formula:
    // B(t) = (1-t)^3 * P0 + 3*(1-t)^2 * t * P1 + 3*(1-t)*t^2 * P2 + t^3 * P3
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
    // Default is beautiful bezier curve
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
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        markerEnd={markerEnd}
        style={{
          strokeWidth: 2,
          stroke: data?.color || '#475569',
          opacity: 0.5,
          filter: `drop-shadow(0 0 6px ${data?.color ? data.color + '66' : 'rgba(71,85,105,0.4)'})`,
          ...style,
        }}
      />
      <path
        d={edgePath}
        fill="none"
        strokeOpacity={0}
        strokeWidth={20}
        className="react-flow__edge-interaction"
      />
      {labelPoint && (!data?.packets || data.packets.length === 0) && (
        <text
          x={labelPoint.x}
          y={labelPoint.y - 8}
          fill="#cbd5e1"
          fontSize="10px"
          fontFamily="monospace"
          textAnchor="middle"
          style={{ pointerEvents: 'none', filter: 'drop-shadow(0px 2px 2px rgba(0,0,0,0.9))' }}
        >
          {data.label}
        </text>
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

        const packetColor = packet.isError ? '#ff0055' : packet.color || data?.color || '#0ff';
        const glowColor = packet.isError ? 'rgba(255, 0, 85, 0.8)' : packetColor;

        return (
          <g key={packet.id} style={{ transition: 'none' }}>
            {/* Custom glowing semantic shape centered dynamically */}
            <g transform={`translate(${point.x - 8}, ${point.y - 8})`}>
              {renderPacketShape(packet, packetColor, glowColor)}
            </g>

            {packet.label && (
              <text
                x={point.x}
                y={point.y - 15}
                fill="#fff"
                fontSize="10px"
                fontFamily="monospace"
                textAnchor="middle"
                style={{ filter: 'drop-shadow(0px 2px 2px rgba(0,0,0,0.8))' }}
              >
                {packet.label}
              </text>
            )}
          </g>
        );
      })}
    </>
  );
};

export const AnimatedBezierEdge = ({
  id,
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
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge path={edgePath} markerEnd={markerEnd} style={style} />
      {data?.isAnimated && (
        <circle r="4" fill={style.stroke || '#06b6d4'}>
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
