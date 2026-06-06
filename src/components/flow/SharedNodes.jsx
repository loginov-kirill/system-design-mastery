import React from 'react';
import { Handle, Position } from 'reactflow';
import { MonitorSmartphone, Server, Database, ArrowRightLeft, Cpu, MemoryStick, Blocks, Globe, Network } from 'lucide-react';

export const ClientNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: `2px solid ${data.color || '#0ff'}`,
    borderRadius: '8px', padding: '12px', fontSize: '12px',
    boxShadow: `0 0 15px ${data.color ? data.color + '40' : 'rgba(0, 255, 255, 0.2)'}`,
    fontFamily: 'monospace', textAlign: 'center', width: 140,
    transition: 'all 0.3s'
  }}>
    <div className="flex justify-center mb-1" style={{ color: data.color || '#22d3ee' }}>
        {data.icon || <MonitorSmartphone size={20} />}
    </div>
    <div className="font-bold mb-1" style={{ color: data.color || '#22d3ee' }}>{data.label || 'Client'}</div>
    
    {(data.status || data.subLabel) && (
      <div className="text-[9px] text-slate-400 bg-black/50 p-1 rounded min-h-[20px] flex items-center justify-center break-all">
        {data.status || data.subLabel}
      </div>
    )}
    <Handle type="source" position={Position.Right} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="source-right" />
    <Handle type="source" position={Position.Top} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="source-top" />
    <Handle type="source" position={Position.Bottom} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="source-bottom" />
    <Handle type="target" position={Position.Left} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="target-left" />
  </div>
);

export const ServerNode = ({ data }) => {
  const loadPercentage = Math.min(((data.load || 0) / (data.maxLoad || 100)) * 100, 100);
  const isOverloaded = loadPercentage >= 100;
  const isLarge = data.size === 'large';
  
  let borderColor = data.color || (isLarge ? '#a855f7' : '#3b82f6'); // Purple for vertical, Blue for base/horizontal
  if (loadPercentage > 70 && !data.ignoreWarning) borderColor = '#eab308';
  if (isOverloaded && !data.ignoreWarning) borderColor = '#ff0055';

  return (
    <div style={{
      background: '#0a0f1e', color: '#fff', 
      border: `2px solid ${borderColor}`,
      borderRadius: '8px', 
      padding: isLarge ? '20px' : '12px', 
      width: isLarge ? 180 : 130, 
      fontSize: '12px',
      boxShadow: `0 0 ${isLarge ? '25px' : '15px'} ${borderColor}40`,
      fontFamily: 'monospace', textAlign: 'center',
      transform: isOverloaded && !data.noShake ? `translate(${Math.random()*4-2}px, ${Math.random()*4-2}px)` : 'none',
      transition: 'all 0.3s ease-in-out'
    }}>
      <Handle type="target" position={Position.Left} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} />
      <div className="flex justify-center mb-2" style={{ color: borderColor }}>
          {data.icon || <Server size={isLarge ? 32 : 20} />}
      </div>
      <div className="font-bold mb-2 text-xs" style={{ color: borderColor }}>{data.label || 'Server'}</div>
      
      {data.subLabel && (
         <div className="text-[10px] text-slate-400 bg-black/50 p-1 rounded mb-2 min-h-[20px]">{data.subLabel}</div>
      )}

      {data.showSpecs && (
        <div className="flex justify-around mb-2 text-[10px] text-slate-400">
            <div className="flex flex-col items-center gap-1">
                <Cpu size={12} />
                <span>{isLarge ? '16 Cores' : '4 Cores'}</span>
            </div>
            <div className="flex flex-col items-center gap-1">
                <MemoryStick size={12} />
                <span>{isLarge ? '64GB RAM' : '8GB RAM'}</span>
            </div>
        </div>
      )}

      {data.maxLoad > 0 && (
        <>
          <div className="w-full h-[4px] bg-slate-800 rounded overflow-hidden mt-1">
             <div style={{ height: '4px', width: `${loadPercentage}%`, background: borderColor, transition: 'width 0.2s' }} />
          </div>
          <div className="text-[9px] mt-1 text-slate-500">LOAD: {Math.floor(data.load || 0)}/{data.maxLoad}</div>
        </>
      )}
      
      {data.isCrashed && (
          <div className="absolute inset-0 bg-red-500/20 backdrop-blur-sm rounded-lg flex items-center justify-center font-bold text-red-500 text-lg border-2 border-red-500 z-10">
              OFFLINE
          </div>
      )}
      <Handle type="source" position={Position.Right} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} />
    </div>
  );
};

export const ProxyNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: `2px solid ${data.color || '#10b981'}`,
    borderRadius: '50%', width: data.size || 90, height: data.size || 90, fontSize: '11px',
    display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
    boxShadow: `0 0 15px ${data.color ? data.color + '40' : 'rgba(16, 185, 129, 0.3)'}`,
    fontFamily: 'monospace', textAlign: 'center'
  }}>
    <Handle type="target" position={Position.Left} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} />
    <div className="mb-1" style={{ color: data.color || '#10b981' }}>
        {data.icon || <ArrowRightLeft size={20} />}
    </div>
    <div className="font-bold mb-1" style={{ color: data.color || '#10b981' }}>{data.label || 'Proxy'}</div>
    {data.subLabel && <div className="text-[9px] text-slate-400">{data.subLabel}</div>}
    <Handle type="source" position={Position.Right} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} />
  </div>
);

export const DatabaseNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', border: `2px solid ${data.color || '#eab308'}`,
    borderRadius: '8px', padding: '10px', width: 100, fontSize: '11px',
    boxShadow: `0 0 15px ${data.color ? data.color + '40' : 'rgba(234, 179, 8, 0.2)'}`,
    fontFamily: 'monospace', textAlign: 'center',
    transform: data.scale ? `scale(${data.scale})` : 'scale(1)',
    transition: 'all 0.5s ease-in-out'
  }}>
    <Handle type="target" position={Position.Left} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="target-left" />
    <Handle type="target" position={Position.Top} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="target-top" />
    <Handle type="target" position={Position.Bottom} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="target-bottom" />
    <div className="flex justify-center mb-1" style={{ color: data.color || '#eab308' }}>
        {data.icon || <Database size={18} />}
    </div>
    <div className="font-bold" style={{ color: data.color || '#eab308' }}>{data.label || 'Database'}</div>
    {data.subLabel && <div className="text-[9px] text-slate-400 mt-1">{data.subLabel}</div>}
    <Handle type="source" position={Position.Right} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="source-right" />
    <Handle type="source" position={Position.Bottom} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="source-bottom" />
    <Handle type="source" position={Position.Top} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="source-top" />
  </div>
);

export const ServiceNode = ({ data }) => {
  const loadPercentage = Math.min(((data.load || 0) / (data.maxLoad || 100)) * 100, 100);
  const isOverloaded = loadPercentage >= 100;

  return (
    <div style={{
      background: '#0a0f1e', color: '#fff', 
      border: `2px solid ${isOverloaded && !data.ignoreWarning ? '#ff0055' : data.color || '#3b82f6'}`,
      borderRadius: '8px', padding: '10px', width: 130, fontSize: '12px',
      boxShadow: `0 0 15px ${isOverloaded && !data.ignoreWarning ? 'rgba(255,0,85,0.4)' : (data.color || '#3b82f6') + '40'}`,
      fontFamily: 'monospace', textAlign: 'center',
      transform: isOverloaded && !data.noShake ? `translate(${Math.random()*2-1}px, ${Math.random()*2-1}px)` : 'none',
      transition: 'all 0.3s'
    }}>
      <Handle type="target" position={Position.Left} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} />
      <div className="flex justify-center mb-1" style={{ color: data.color || '#3b82f6' }}>
          {data.icon || <Blocks size={18} />}
      </div>
      <div className="font-bold mb-1 text-[11px]" style={{ color: data.color || '#3b82f6' }}>{data.label}</div>
      {data.subLabel && (
         <div className="text-[9px] text-slate-400 bg-black/50 p-1 rounded mb-1 min-h-[16px]">{data.subLabel}</div>
      )}
      {data.maxLoad > 0 && (
         <div className="w-full h-[3px] bg-slate-800 rounded overflow-hidden mt-1">
            <div style={{ height: '3px', width: `${loadPercentage}%`, background: isOverloaded && !data.ignoreWarning ? '#ff0055' : data.color || '#3b82f6', transition: 'width 0.2s' }} />
         </div>
      )}
      <Handle type="source" position={Position.Right} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} />
    </div>
  );
};

export const LoadBalancerNode = ({ data }) => (
  <div className="bg-[#0a0f1e] text-white border-2 border-emerald-500 rounded-lg p-3 w-[140px] text-xs font-mono text-center shadow-[0_0_15px_rgba(16,185,129,0.3)]">
    <Handle type="target" position={Position.Left} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} />
    <div className="flex justify-center mb-1 text-emerald-500">
        <Network size={20} />
    </div>
    <div className="font-bold text-emerald-500">{data.label || 'Load Balancer'}</div>
    {data.subLabel && <div className="text-[9px] text-slate-400 mt-1">{data.subLabel}</div>}
    <Handle type="source" position={Position.Right} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} />
  </div>
);

export const CacheNode = ({ data }) => (
  <div className="bg-[#0a0f1e] text-white border-2 border-pink-500 rounded-lg p-3 w-[120px] text-xs font-mono text-center shadow-[0_0_15px_rgba(236,72,153,0.3)]">
    <Handle type="target" position={Position.Left} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} />
    <div className="flex justify-center mb-1 text-pink-500">
        <Database size={20} />
    </div>
    <div className="font-bold text-pink-500">{data.label || 'Cache'}</div>
    {data.subLabel && <div className="text-[9px] text-slate-400 mt-1">{data.subLabel}</div>}
    <Handle type="source" position={Position.Right} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} />
  </div>
);

export const LeaderDbNode = ({ data }) => (
  <div style={{
    background: '#0a0f1e', color: '#fff', 
    border: `2px solid ${data.isCrashed ? '#ff0055' : '#eab308'}`,
    borderRadius: '8px', padding: '12px', width: 140, fontSize: '11px',
    boxShadow: `0 0 15px ${data.isCrashed ? 'rgba(255,0,85,0.4)' : 'rgba(234, 179, 8, 0.4)'}`,
    fontFamily: 'monospace', textAlign: 'center',
    transition: 'all 0.3s ease-in-out',
    position: 'relative'
  }}>
    <Handle type="target" position={Position.Left} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="target-left" />
    <Handle type="target" position={Position.Top} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="target-top" />
    <Handle type="target" position={Position.Bottom} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="target-bottom" />
    
    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#eab308] text-[#050510] text-[8px] font-black uppercase px-2 py-0.5 rounded shadow-[0_0_8px_#eab308]">
      LEADER
    </div>

    <div className="flex justify-center mb-1.5 mt-1 text-[#eab308]">
       {data.icon || <Database size={20} />}
    </div>
    
    <div className="font-bold text-xs text-[#eab308]">{data.label || 'Leader DB'}</div>
    
    {data.subLabel && (
      <div className="text-[9px] text-slate-400 bg-black/50 p-1.5 rounded mt-1.5 min-h-[22px] flex items-center justify-center">
        {data.subLabel}
      </div>
    )}

    {data.isCrashed && (
      <div className="absolute inset-0 bg-red-500/20 backdrop-blur-sm rounded-lg flex items-center justify-center font-bold text-red-500 text-sm border-2 border-red-500 z-10">
        OFFLINE
      </div>
    )}

    <Handle type="source" position={Position.Right} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="source-right" />
    <Handle type="source" position={Position.Bottom} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="source-bottom" />
    <Handle type="source" position={Position.Top} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="source-top" />
  </div>
);

export const ReplicaDbNode = ({ data }) => {
  const replicaColor = data.color || '#a855f7';
  return (
    <div style={{
      background: '#0a0f1e', color: '#fff', 
      border: `2px solid ${data.isCrashed ? '#ff0055' : replicaColor}`,
      borderRadius: '8px', padding: '12px', width: 140, fontSize: '11px',
      boxShadow: `0 0 15px ${data.isCrashed ? 'rgba(255,0,85,0.4)' : `${replicaColor}40`}`,
      fontFamily: 'monospace', textAlign: 'center',
      transition: 'all 0.3s ease-in-out',
      position: 'relative'
    }}>
      <Handle type="target" position={Position.Left} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="target-left" />
      <Handle type="target" position={Position.Top} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="target-top" />
      <Handle type="target" position={Position.Bottom} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="target-bottom" />

      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#1e1b4b] border border-[#a855f7]/40 text-[#c084fc] text-[8px] font-black uppercase px-2 py-0.5 rounded shadow-[0_0_8px_rgba(168,85,247,0.2)]">
        REPLICA
      </div>

      <div className="flex justify-center mb-1.5 mt-1" style={{ color: replicaColor }}>
         {data.icon || <Database size={20} />}
      </div>
      
      <div className="font-bold text-xs" style={{ color: replicaColor }}>{data.label || 'Replica DB'}</div>
      
      {data.subLabel && (
        <div className="text-[9px] text-slate-400 bg-black/50 p-1.5 rounded mt-1.5 min-h-[22px] flex items-center justify-center">
          {data.subLabel}
        </div>
      )}

      {data.lag !== undefined && (
        <div className="text-[8px] text-purple-300 font-bold mt-1">
          LAG: {data.lag}s
        </div>
      )}

      {data.isCrashed && (
        <div className="absolute inset-0 bg-red-500/20 backdrop-blur-sm rounded-lg flex items-center justify-center font-bold text-red-500 text-sm border-2 border-red-500 z-10">
          OFFLINE
        </div>
      )}

      <Handle type="source" position={Position.Right} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="source-right" />
      <Handle type="source" position={Position.Bottom} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="source-bottom" />
      <Handle type="source" position={Position.Top} style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }} id="source-top" />
    </div>
  );
};

import { CompanyNode } from './CompanyNode';

export const SharedNodeTypes = {
  client: ClientNode,
  server: ServerNode,
  proxy: ProxyNode,
  db: DatabaseNode,
  service: ServiceNode,
  loadBalancer: LoadBalancerNode,
  cache: CacheNode,
  database: DatabaseNode,
  leaderDb: LeaderDbNode,
  replicaDb: ReplicaDbNode,
  companyNode: CompanyNode
};
