import React from 'react';
import { Handle, Position } from 'reactflow';
import {
  MonitorSmartphone,
  Server,
  Database,
  ArrowRightLeft,
  Cpu,
  MemoryStick,
  Blocks,
  Globe,
  Network,
  Settings,
  Cloud,
  ShieldCheck,
  Box,
} from 'lucide-react';

export const ClientNode = ({ data }) => (
  <div
    className="group hover:scale-105"
    style={{
      background: 'linear-gradient(145deg, rgba(15,23,42,0.8) 0%, rgba(2,6,23,0.95) 100%)',
      backdropFilter: 'blur(10px)',
      color: '#fff',
      border: `1px solid ${data.color || '#0ff'}`,
      borderRadius: '12px',
      padding: '12px',
      fontSize: '12px',
      boxShadow: `0 8px 32px ${data.color ? data.color + '33' : 'rgba(0, 255, 255, 0.2)'}, inset 0 1px 1px rgba(255,255,255,0.1)`,
      fontFamily: 'monospace',
      textAlign: 'center',
      width: 140,
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    }}
  >
    <div
      className="flex justify-center mb-1 transition-transform group-hover:-translate-y-1"
      style={{ color: data.color || '#22d3ee' }}
    >
      {data.icon || <MonitorSmartphone size={20} />}
    </div>
    <div className="font-bold mb-1" style={{ color: data.color || '#22d3ee' }}>
      {data.label || 'Client'}
    </div>

    {(data.status || data.subLabel) && (
      <div className="text-[9px] text-slate-400 bg-black/50 p-1 rounded min-h-[20px] flex items-center justify-center break-all">
        {data.status || data.subLabel}
      </div>
    )}
    <Handle
      type="source"
      position={Position.Right}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="source-right"
    />
    <Handle
      type="source"
      position={Position.Top}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="source-top"
    />
    <Handle
      type="source"
      position={Position.Bottom}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="source-bottom"
    />
    <Handle
      type="target"
      position={Position.Left}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="target-left"
    />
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
    <div
      className="group hover:scale-[1.02]"
      style={{
        background: 'linear-gradient(145deg, rgba(15,23,42,0.8) 0%, rgba(2,6,23,0.95) 100%)',
        backdropFilter: 'blur(10px)',
        color: '#fff',
        border: `1px solid ${borderColor}`,
        borderRadius: '12px',
        padding: isLarge ? '20px' : '12px',
        width: isLarge ? 180 : 130,
        fontSize: '12px',
        boxShadow: `0 8px ${isLarge ? '40px' : '32px'} ${borderColor}33, inset 0 1px 1px rgba(255,255,255,0.1)`,
        fontFamily: 'monospace',
        textAlign: 'center',
        animation:
          isOverloaded && !data.noShake
            ? 'shake 0.4s cubic-bezier(.36,.07,.19,.97) infinite'
            : 'none',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 10,
          height: 10,
          background: '#1e293b',
          border: '2px solid #38bdf8',
          transition: 'opacity 0.2s',
          zIndex: 10,
        }}
      />
      <div
        className="flex justify-center mb-2 transition-transform group-hover:-translate-y-1"
        style={{ color: borderColor }}
      >
        {data.icon || <Server size={isLarge ? 32 : 20} />}
      </div>
      <div className="font-bold mb-2 text-xs" style={{ color: borderColor }}>
        {data.label || 'Server'}
      </div>

      {data.subLabel && (
        <div className="text-[10px] text-slate-400 bg-black/50 p-1 rounded mb-2 min-h-[20px]">
          {data.subLabel}
        </div>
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
            <div
              style={{
                height: '4px',
                width: `${loadPercentage}%`,
                background: borderColor,
                transition: 'width 0.2s',
              }}
            />
          </div>
          <div className="text-[9px] mt-1 text-slate-500">
            LOAD: {Math.floor(data.load || 0)}/{data.maxLoad}
          </div>
        </>
      )}

      {data.isCrashed && (
        <div className="absolute inset-0 bg-red-500/20 backdrop-blur-sm rounded-lg flex items-center justify-center font-bold text-red-500 text-lg border-2 border-red-500 z-10">
          OFFLINE
        </div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 10,
          height: 10,
          background: '#1e293b',
          border: '2px solid #38bdf8',
          transition: 'opacity 0.2s',
          zIndex: 10,
        }}
      />
    </div>
  );
};

export const ProxyNode = ({ data }) => (
  <div
    className="group hover:scale-105"
    style={{
      background: 'linear-gradient(145deg, rgba(15,23,42,0.8) 0%, rgba(2,6,23,0.95) 100%)',
      backdropFilter: 'blur(10px)',
      color: '#fff',
      border: `1px solid ${data.color || '#10b981'}`,
      borderRadius: '50%',
      width: data.size || 90,
      height: data.size || 90,
      fontSize: '11px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      boxShadow: `0 8px 32px ${data.color ? data.color + '33' : 'rgba(16, 185, 129, 0.25)'}, inset 0 1px 1px rgba(255,255,255,0.1)`,
      fontFamily: 'monospace',
      textAlign: 'center',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    }}
  >
    <Handle
      type="target"
      position={Position.Left}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
    />
    <div
      className="mb-1 transition-transform group-hover:rotate-12"
      style={{ color: data.color || '#10b981' }}
    >
      {data.icon || <ArrowRightLeft size={20} />}
    </div>
    <div className="font-bold mb-1" style={{ color: data.color || '#10b981' }}>
      {data.label || 'Proxy'}
    </div>
    {data.subLabel && <div className="text-[9px] text-slate-400">{data.subLabel}</div>}
    <Handle
      type="source"
      position={Position.Right}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
    />
  </div>
);

export const DatabaseNode = ({ data }) => (
  <div
    className="group"
    style={{
      background: 'linear-gradient(145deg, rgba(15,23,42,0.8) 0%, rgba(2,6,23,0.95) 100%)',
      backdropFilter: 'blur(10px)',
      color: '#fff',
      border: `1px solid ${data.color || '#eab308'}`,
      borderRadius: '12px',
      padding: '10px',
      width: 100,
      fontSize: '11px',
      boxShadow: `0 8px 32px ${data.color ? data.color + '33' : 'rgba(234, 179, 8, 0.25)'}, inset 0 1px 1px rgba(255,255,255,0.1)`,
      fontFamily: 'monospace',
      textAlign: 'center',
      transform: data.scale ? `scale(${data.scale})` : 'scale(1)',
      transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
    }}
  >
    <Handle
      type="target"
      position={Position.Left}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="target-left"
    />
    <Handle
      type="target"
      position={Position.Top}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="target-top"
    />
    <Handle
      type="target"
      position={Position.Bottom}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="target-bottom"
    />
    <div
      className="flex justify-center mb-1 transition-transform group-hover:scale-110"
      style={{ color: data.color || '#eab308' }}
    >
      {data.icon || <Database size={18} />}
    </div>
    <div className="font-bold" style={{ color: data.color || '#eab308' }}>
      {data.label || 'Database'}
    </div>
    {data.subLabel && <div className="text-[9px] text-slate-400 mt-1">{data.subLabel}</div>}
    <Handle
      type="source"
      position={Position.Right}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="source-right"
    />
    <Handle
      type="source"
      position={Position.Bottom}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="source-bottom"
    />
    <Handle
      type="source"
      position={Position.Top}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="source-top"
    />
  </div>
);

export const ServiceNode = ({ data }) => {
  const loadPercentage = Math.min(((data.load || 0) / (data.maxLoad || 100)) * 100, 100);
  const isOverloaded = loadPercentage >= 100;

  return (
    <div
      className="group hover:scale-105"
      style={{
        background: 'linear-gradient(145deg, rgba(15,23,42,0.8) 0%, rgba(2,6,23,0.95) 100%)',
        backdropFilter: 'blur(10px)',
        color: '#fff',
        border: `1px solid ${isOverloaded && !data.ignoreWarning ? '#ff0055' : data.color || '#3b82f6'}`,
        borderRadius: '12px',
        padding: '10px',
        width: 130,
        fontSize: '12px',
        boxShadow: `0 8px 32px ${isOverloaded && !data.ignoreWarning ? 'rgba(255,0,85,0.3)' : data.color ? data.color + '33' : 'rgba(59,130,246,0.25)'}, inset 0 1px 1px rgba(255,255,255,0.1)`,
        fontFamily: 'monospace',
        textAlign: 'center',
        animation:
          isOverloaded && !data.noShake
            ? 'shake 0.4s cubic-bezier(.36,.07,.19,.97) infinite'
            : 'none',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 10,
          height: 10,
          background: '#1e293b',
          border: '2px solid #38bdf8',
          transition: 'opacity 0.2s',
          zIndex: 10,
        }}
      />
      <div
        className="flex justify-center mb-1 transition-transform group-hover:-translate-y-0.5"
        style={{ color: data.color || '#3b82f6' }}
      >
        {data.icon || <Blocks size={18} />}
      </div>
      <div className="font-bold mb-1 text-[11px]" style={{ color: data.color || '#3b82f6' }}>
        {data.label}
      </div>
      {data.subLabel && (
        <div className="text-[9px] text-slate-400 bg-black/50 p-1 rounded mb-1 min-h-[16px]">
          {data.subLabel}
        </div>
      )}
      {data.maxLoad > 0 && (
        <div className="w-full h-[3px] bg-slate-800 rounded overflow-hidden mt-1">
          <div
            style={{
              height: '3px',
              width: `${loadPercentage}%`,
              background: isOverloaded && !data.ignoreWarning ? '#ff0055' : data.color || '#3b82f6',
              transition: 'width 0.2s',
            }}
          />
        </div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 10,
          height: 10,
          background: '#1e293b',
          border: '2px solid #38bdf8',
          transition: 'opacity 0.2s',
          zIndex: 10,
        }}
      />
    </div>
  );
};

export const LoadBalancerNode = ({ data }) => (
  <div className="group hover:scale-105 bg-gradient-to-br from-slate-900/80 to-slate-950/95 backdrop-blur-md text-white border border-emerald-500 rounded-xl p-3 w-[140px] text-xs font-mono text-center shadow-[0_8px_32px_rgba(16,185,129,0.25),inset_0_1px_1px_rgba(255,255,255,0.1)] transition-all duration-300">
    <Handle
      type="target"
      position={Position.Left}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
    />
    <div className="flex justify-center mb-1 text-emerald-500 transition-transform group-hover:scale-110">
      <Network size={20} />
    </div>
    <div className="font-bold text-emerald-500">{data.label || 'Load Balancer'}</div>
    {data.subLabel && <div className="text-[9px] text-slate-400 mt-1">{data.subLabel}</div>}
    <Handle
      type="source"
      position={Position.Right}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
    />
  </div>
);

export const CacheNode = ({ data }) => (
  <div className="group hover:scale-105 bg-gradient-to-br from-slate-900/80 to-slate-950/95 backdrop-blur-md text-white border border-pink-500 rounded-xl p-3 w-[120px] text-xs font-mono text-center shadow-[0_8px_32px_rgba(236,72,153,0.25),inset_0_1px_1px_rgba(255,255,255,0.1)] transition-all duration-300">
    <Handle
      type="target"
      position={Position.Left}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
    />
    <div className="flex justify-center mb-1 text-pink-500 transition-transform group-hover:scale-110">
      <Database size={20} />
    </div>
    <div className="font-bold text-pink-500">{data.label || 'Cache'}</div>
    {data.subLabel && <div className="text-[9px] text-slate-400 mt-1">{data.subLabel}</div>}
    <Handle
      type="source"
      position={Position.Right}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
    />
  </div>
);

export const LeaderDbNode = ({ data }) => (
  <div
    className="group hover:scale-105"
    style={{
      background: 'linear-gradient(145deg, rgba(15,23,42,0.8) 0%, rgba(2,6,23,0.95) 100%)',
      backdropFilter: 'blur(10px)',
      color: '#fff',
      border: `1px solid ${data.isCrashed ? '#ff0055' : '#eab308'}`,
      borderRadius: '12px',
      padding: '12px',
      width: 140,
      fontSize: '11px',
      boxShadow: `0 8px 32px ${data.isCrashed ? 'rgba(255,0,85,0.3)' : 'rgba(234, 179, 8, 0.25)'}, inset 0 1px 1px rgba(255,255,255,0.1)`,
      fontFamily: 'monospace',
      textAlign: 'center',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      position: 'relative',
    }}
  >
    <Handle
      type="target"
      position={Position.Left}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="target-left"
    />
    <Handle
      type="target"
      position={Position.Top}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="target-top"
    />
    <Handle
      type="target"
      position={Position.Bottom}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="target-bottom"
    />

    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#eab308] text-[#020617] text-[8px] font-black uppercase px-2 py-0.5 rounded shadow-[0_4px_10px_rgba(234,179,8,0.5)]">
      LEADER
    </div>

    <div className="flex justify-center mb-1.5 mt-1 text-[#eab308] transition-transform group-hover:scale-110">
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

    <Handle
      type="source"
      position={Position.Right}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="source-right"
    />
    <Handle
      type="source"
      position={Position.Bottom}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="source-bottom"
    />
    <Handle
      type="source"
      position={Position.Top}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="source-top"
    />
  </div>
);

export const ReplicaDbNode = ({ data }) => {
  const replicaColor = data.color || '#a855f7';
  return (
    <div
      className="group hover:scale-105"
      style={{
        background: 'linear-gradient(145deg, rgba(15,23,42,0.8) 0%, rgba(2,6,23,0.95) 100%)',
        backdropFilter: 'blur(10px)',
        color: '#fff',
        border: `1px solid ${data.isCrashed ? '#ff0055' : replicaColor}`,
        borderRadius: '12px',
        padding: '12px',
        width: 140,
        fontSize: '11px',
        boxShadow: `0 8px 32px ${data.isCrashed ? 'rgba(255,0,85,0.3)' : `${replicaColor}33`}, inset 0 1px 1px rgba(255,255,255,0.1)`,
        fontFamily: 'monospace',
        textAlign: 'center',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'relative',
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 10,
          height: 10,
          background: '#1e293b',
          border: '2px solid #38bdf8',
          transition: 'opacity 0.2s',
          zIndex: 10,
        }}
        id="target-left"
      />
      <Handle
        type="target"
        position={Position.Top}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 10,
          height: 10,
          background: '#1e293b',
          border: '2px solid #38bdf8',
          transition: 'opacity 0.2s',
          zIndex: 10,
        }}
        id="target-top"
      />
      <Handle
        type="target"
        position={Position.Bottom}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 10,
          height: 10,
          background: '#1e293b',
          border: '2px solid #38bdf8',
          transition: 'opacity 0.2s',
          zIndex: 10,
        }}
        id="target-bottom"
      />

      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#0f172a] border border-[#a855f7]/50 text-[#d8b4fe] text-[8px] font-black uppercase px-2 py-0.5 rounded shadow-[0_4px_10px_rgba(168,85,247,0.3)] backdrop-blur-md">
        REPLICA
      </div>

      <div
        className="flex justify-center mb-1.5 mt-1 transition-transform group-hover:scale-110"
        style={{ color: replicaColor }}
      >
        {data.icon || <Database size={20} />}
      </div>

      <div className="font-bold text-xs" style={{ color: replicaColor }}>
        {data.label || 'Replica DB'}
      </div>

      {data.subLabel && (
        <div className="text-[9px] text-slate-400 bg-black/50 p-1.5 rounded mt-1.5 min-h-[22px] flex items-center justify-center">
          {data.subLabel}
        </div>
      )}

      {data.lag !== undefined && (
        <div className="text-[8px] text-purple-300 font-bold mt-1">LAG: {data.lag}s</div>
      )}

      {data.isCrashed && (
        <div className="absolute inset-0 bg-red-500/20 backdrop-blur-sm rounded-lg flex items-center justify-center font-bold text-red-500 text-sm border-2 border-red-500 z-10">
          OFFLINE
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 10,
          height: 10,
          background: '#1e293b',
          border: '2px solid #38bdf8',
          transition: 'opacity 0.2s',
          zIndex: 10,
        }}
        id="source-right"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 10,
          height: 10,
          background: '#1e293b',
          border: '2px solid #38bdf8',
          transition: 'opacity 0.2s',
          zIndex: 10,
        }}
        id="source-bottom"
      />
      <Handle
        type="source"
        position={Position.Top}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 10,
          height: 10,
          background: '#1e293b',
          border: '2px solid #38bdf8',
          transition: 'opacity 0.2s',
          zIndex: 10,
        }}
        id="source-top"
      />
    </div>
  );
};

import { CompanyNode } from './CompanyNode';

export const BoundaryNode = ({ data, selected }) => {
  return (
    <div
      className={`group ${selected ? 'ring-2 ring-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.3)]' : ''}`}
      style={{
        background: data.color ? `${data.color}0a` : 'rgba(56, 189, 248, 0.03)',
        border: `2px dashed ${data.color || '#38bdf8'}80`,
        borderRadius: '16px',
        width: data.width || 400,
        height: data.height || 300,
        position: 'relative',
        zIndex: -1,
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      <div
        className="p-3 cursor-grab rounded-t-2xl border-b border-dashed"
        style={{
          backgroundColor: data.color ? `${data.color}15` : 'rgba(56, 189, 248, 0.1)',
          borderColor: `${data.color || '#38bdf8'}80`,
        }}
      >
        <div
          className="font-mono text-xs font-black tracking-widest uppercase flex items-center gap-2"
          style={{ color: data.color || '#38bdf8' }}
        >
          {data.icon || <Box size={14} />}
          {data.label || 'Boundary'}
        </div>
        {data.subLabel && (
          <div className="text-[10px] text-slate-400 font-mono mt-0.5 ml-5">{data.subLabel}</div>
        )}
      </div>
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
    </div>
  );
};

export const QueueNode = ({ data }) => (
  <div
    className="group hover:scale-105"
    style={{
      background: 'linear-gradient(145deg, rgba(15,23,42,0.8) 0%, rgba(2,6,23,0.95) 100%)',
      backdropFilter: 'blur(10px)',
      color: '#fff',
      border: `1px solid ${data.color || '#10b981'}`,
      borderRadius: '12px',
      padding: '10px 16px',
      width: 140,
      fontSize: '11px',
      boxShadow: `0 8px 32px ${data.color ? data.color + '33' : 'rgba(16, 185, 129, 0.25)'}, inset 0 1px 1px rgba(255,255,255,0.1)`,
      fontFamily: 'monospace',
      textAlign: 'center',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    }}
  >
    <Handle
      type="target"
      position={Position.Left}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
    />
    <div
      className="flex justify-center mb-1 transition-transform group-hover:scale-110"
      style={{ color: data.color || '#10b981' }}
    >
      {data.icon || (
        <svg
          className="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2" y="4" width="20" height="4" rx="1" />
          <rect x="2" y="10" width="20" height="4" rx="1" />
          <rect x="2" y="16" width="20" height="4" rx="1" />
        </svg>
      )}
    </div>
    <div className="font-bold text-[11px]" style={{ color: data.color || '#10b981' }}>
      {data.label || 'Message Queue'}
    </div>
    {data.subLabel && (
      <div className="text-[9px] text-slate-400 mt-1 bg-black/50 p-1 rounded min-h-[16px]">
        {data.subLabel}
      </div>
    )}
    <Handle
      type="source"
      position={Position.Right}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
    />
  </div>
);

export const WorkerNode = ({ data }) => {
  const loadPercentage = Math.min(((data.load || 0) / (data.maxLoad || 100)) * 100, 100);
  const isOverloaded = loadPercentage >= 100;
  return (
    <div
      className="group hover:scale-105"
      style={{
        background: 'linear-gradient(145deg, rgba(15,23,42,0.8) 0%, rgba(2,6,23,0.95) 100%)',
        backdropFilter: 'blur(10px)',
        color: '#fff',
        border: `1px solid ${isOverloaded && !data.ignoreWarning ? '#ff0055' : data.color || '#8b5cf6'}`,
        borderRadius: '12px',
        padding: '10px',
        width: 130,
        fontSize: '12px',
        boxShadow: `0 8px 32px ${isOverloaded && !data.ignoreWarning ? 'rgba(255,0,85,0.3)' : data.color ? data.color + '33' : 'rgba(139,92,246,0.25)'}, inset 0 1px 1px rgba(255,255,255,0.1)`,
        fontFamily: 'monospace',
        textAlign: 'center',
        animation:
          isOverloaded && !data.noShake
            ? 'shake 0.4s cubic-bezier(.36,.07,.19,.97) infinite'
            : 'none',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 10,
          height: 10,
          background: '#1e293b',
          border: '2px solid #38bdf8',
          transition: 'opacity 0.2s',
          zIndex: 10,
        }}
      />
      <div
        className="flex justify-center mb-1 transition-transform group-hover:rotate-180 duration-700"
        style={{ color: data.color || '#8b5cf6' }}
      >
        {data.icon || <Settings size={18} />}
      </div>
      <div className="font-bold mb-1 text-[11px]" style={{ color: data.color || '#8b5cf6' }}>
        {data.label || 'Worker Node'}
      </div>
      {data.subLabel && (
        <div className="text-[9px] text-slate-400 bg-black/50 p-1 rounded mb-1 min-h-[16px]">
          {data.subLabel}
        </div>
      )}
      {data.maxLoad > 0 && (
        <div className="w-full h-[3px] bg-slate-800 rounded overflow-hidden mt-1">
          <div
            style={{
              height: '3px',
              width: `${loadPercentage}%`,
              background: isOverloaded && !data.ignoreWarning ? '#ff0055' : data.color || '#8b5cf6',
              transition: 'width 0.2s',
            }}
          />
        </div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        style={{
          opacity: data.isInteractive ? 1 : 0,
          width: 10,
          height: 10,
          background: '#1e293b',
          border: '2px solid #38bdf8',
          transition: 'opacity 0.2s',
          zIndex: 10,
        }}
      />
    </div>
  );
};

export const StorageNode = ({ data }) => (
  <div
    className="group hover:scale-105"
    style={{
      background: 'linear-gradient(145deg, rgba(15,23,42,0.8) 0%, rgba(2,6,23,0.95) 100%)',
      backdropFilter: 'blur(10px)',
      color: '#fff',
      border: `1px solid ${data.color || '#eab308'}`,
      borderRadius: '12px',
      padding: '10px',
      width: 110,
      fontSize: '11px',
      boxShadow: `0 8px 32px ${data.color ? data.color + '33' : 'rgba(234, 179, 8, 0.25)'}, inset 0 1px 1px rgba(255,255,255,0.1)`,
      fontFamily: 'monospace',
      textAlign: 'center',
      transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
    }}
  >
    <Handle
      type="target"
      position={Position.Left}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="target-left"
    />
    <Handle
      type="target"
      position={Position.Top}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="target-top"
    />
    <div
      className="flex justify-center mb-1 transition-transform group-hover:scale-110"
      style={{ color: data.color || '#eab308' }}
    >
      {data.icon || <Cloud size={20} />}
    </div>
    <div className="font-bold text-[10px]" style={{ color: data.color || '#eab308' }}>
      {data.label || 'Storage Bucket'}
    </div>
    {data.subLabel && <div className="text-[9px] text-slate-400 mt-1">{data.subLabel}</div>}
    <Handle
      type="source"
      position={Position.Right}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="source-right"
    />
    <Handle
      type="source"
      position={Position.Bottom}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
      id="source-bottom"
    />
  </div>
);

export const SecurityNode = ({ data }) => (
  <div
    className="group hover:scale-105"
    style={{
      background: 'linear-gradient(145deg, rgba(15,23,42,0.8) 0%, rgba(2,6,23,0.95) 100%)',
      backdropFilter: 'blur(10px)',
      color: '#fff',
      border: `1px solid ${data.color || '#ff0055'}`,
      borderRadius: '8px',
      width: 90,
      height: 90,
      fontSize: '11px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      boxShadow: `0 8px 32px ${data.color ? data.color + '33' : 'rgba(255, 0, 85, 0.25)'}, inset 0 1px 1px rgba(255,255,255,0.1)`,
      fontFamily: 'monospace',
      textAlign: 'center',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    }}
  >
    <Handle
      type="target"
      position={Position.Left}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
    />
    <div
      className="mb-1 transition-transform group-hover:scale-110"
      style={{ color: data.color || '#ff0055' }}
    >
      {data.icon || <ShieldCheck size={24} />}
    </div>
    <div className="font-bold mb-1" style={{ color: data.color || '#ff0055' }}>
      {data.label || 'Security'}
    </div>
    <Handle
      type="source"
      position={Position.Right}
      style={{
        opacity: data.isInteractive ? 1 : 0,
        width: 10,
        height: 10,
        background: '#1e293b',
        border: '2px solid #38bdf8',
        transition: 'opacity 0.2s',
        zIndex: 10,
      }}
    />
  </div>
);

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
  companyNode: CompanyNode,
  boundary: BoundaryNode,
  queue: QueueNode,
  worker: WorkerNode,
  storage: StorageNode,
  security: SecurityNode,
};
