import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';

export const ServerNode = memo(({ data, isConnectable }) => {
  const loadPercent = Math.min((data.load / data.maxLoad) * 100, 100);
  
  let statusColor = 'bg-emerald-500';
  let statusText = 'Healthy';
  let nodeClass = 'custom-node';
  
  if (loadPercent >= 100) {
    statusColor = 'bg-red-500';
    statusText = 'OVERLOADED';
    nodeClass += ' overloaded';
  } else if (loadPercent > 60) {
    statusColor = 'bg-amber-500';
    statusText = 'Heavy Load';
    nodeClass += ' active'; // Just to show it's working hard
  } else if (data.isActive) {
    nodeClass += ' active';
  }

  return (
    <div className={nodeClass}>
      <Handle type="target" position={Position.Left} isConnectable={isConnectable} />
      
      <div className="font-bold text-sm mb-1">{data.label}</div>
      <div className={`text-xs mb-2 ${loadPercent >= 100 ? 'text-red-400 font-bold' : 'text-slate-400'}`}>
        {statusText}
      </div>
      
      <div className="w-full bg-slate-700 rounded-full h-2.5 overflow-hidden">
        <div 
          className={`h-2.5 rounded-full transition-all duration-300 ${statusColor}`} 
          style={{ width: `${loadPercent}%` }}
        ></div>
      </div>
      
      <Handle type="source" position={Position.Right} isConnectable={isConnectable} />
    </div>
  );
});