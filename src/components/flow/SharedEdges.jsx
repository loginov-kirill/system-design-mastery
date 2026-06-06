import React from 'react';
import { getStraightPath, BaseEdge, getBezierPath, getSmoothStepPath } from 'reactflow';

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
        <line x1="5" y1="6" x2="10" y2="6" stroke="#050510" strokeWidth="1" style={{ opacity: 0.7 }} />
        <line x1="5" y1="9" x2="11" y2="9" stroke="#050510" strokeWidth="1" style={{ opacity: 0.7 }} />
        <line x1="5" y1="12" x2="8" y2="12" stroke="#050510" strokeWidth="1" style={{ opacity: 0.7 }} />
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
          x="3" y="6" width="10" height="7" rx="1" 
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
        cx="8" cy="8" r="4" 
        fill="#fff"
        style={{ filter: `drop-shadow(0px 0px 8px ${glowColor})` }}
      />
      <circle 
        cx="8" cy="8" r="6" 
        fill="none" 
        stroke={packetColor} 
        strokeWidth="1" 
        strokeDasharray="2 1"
        style={{ opacity: 0.8 }}
      />
    </g>
  );
};

export const PacketEdge = ({
  id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, style = {}, markerEnd, data
}) => {
  let edgePath = '';
  
  if (data?.pathType === 'straight') {
    const [path] = getStraightPath({ sourceX, sourceY, targetX, targetY });
    edgePath = path;
  } else if (data?.pathType === 'smoothstep') {
    const [path] = getSmoothStepPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });
    edgePath = path;
  } else {
    // Default is beautiful bezier curve
    const [path] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });
    edgePath = path;
  }
  
  return (
    <>
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        markerEnd={markerEnd}
        style={{ ...style, strokeWidth: 2, stroke: data?.color || '#475569', opacity: 0.3 }}
      />
      
      {data?.packets?.map((packet) => {
         const packetColor = packet.isError ? '#ff0055' : packet.color || data?.color || '#0ff';
         const glowColor = packet.isError ? 'rgba(255, 0, 85, 0.8)' : packetColor;

         return (
            <g key={packet.id}>
                {/* Custom glowing semantic shape centered with animateMotion */}
                <g>
                  <g transform="translate(-8, -8)">
                    {renderPacketShape(packet, packetColor, glowColor)}
                  </g>
                  <animateMotion
                    dur="1.5s"
                    repeatCount="1"
                    fill="freeze"
                    path={edgePath}
                    keyPoints={packet.reverse ? "1;0" : "0;1"}
                    keyTimes="0;1"
                    calcMode="linear"
                  />
                </g>
                
                {packet.label && (
                    <text
                        x="0" y="-15"
                        fill="#fff" fontSize="10px" fontFamily="monospace"
                        textAnchor="middle"
                        style={{ filter: 'drop-shadow(0px 2px 2px rgba(0,0,0,0.8))' }}
                    >
                        {packet.label}
                        <animateMotion
                          dur="1.5s"
                          repeatCount="1"
                          fill="freeze"
                          path={edgePath}
                          keyPoints={packet.reverse ? "1;0" : "0;1"}
                          keyTimes="0;1"
                          calcMode="linear"
                        />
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
          <animateMotion 
            dur="2s" 
            repeatCount="indefinite" 
            path={edgePath}
          />
        </circle>
      )}
    </>
  );
};

export const SharedEdgeTypes = {
  packetEdge: PacketEdge,
  animated: AnimatedBezierEdge,
};
