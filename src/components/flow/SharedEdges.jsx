import React from 'react';
import { getStraightPath, BaseEdge, getBezierPath } from 'reactflow';

export const PacketEdge = ({
  id, sourceX, sourceY, targetX, targetY, style = {}, data
}) => {
  const [edgePath] = getStraightPath({ sourceX, sourceY, targetX, targetY });
  
  return (
    <>
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        style={{ ...style, strokeWidth: 2, stroke: data?.color || '#475569', opacity: 0.3 }}
      />
      
      {data?.packets?.map((packet) => {
         const prog = packet.reverse ? 1 - packet.progress : packet.progress;
         const currentX = sourceX + (targetX - sourceX) * prog;
         const currentY = sourceY + (targetY - sourceY) * prog;
         
         const packetColor = packet.isError ? '#ff0055' : packet.color || data?.color || '#0ff';
         const glowColor = packet.isError ? 'rgba(255, 0, 85, 0.8)' : packetColor;

         return (
            <g key={packet.id} style={{ transition: 'none' }}>
                <circle
                    cx={currentX} cy={currentY} r={packet.size || 5} fill="#fff"
                    style={{ filter: `drop-shadow(0px 0px 8px ${glowColor})` }}
                />
                {packet.label && (
                    <text
                        x={currentX} y={currentY - 15}
                        fill="#fff" fontSize="10px" fontFamily="monospace"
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
