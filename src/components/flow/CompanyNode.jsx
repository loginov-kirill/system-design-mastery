import React from 'react';
import { Handle, Position } from 'reactflow';
import {
  SiGooglecloud,
  SiGooglecloudspanner,
  SiMongodb,
  SiRedis,
  SiPostgresql,
} from 'react-icons/si';
import { Server, Database, Network, Cloud } from 'lucide-react';

const ICON_MAP = {
  SiGooglecloud,
  SiGooglecloudspanner,
  SiGooglecomputeengine: SiGooglecloud,
  SiAmazonec2: Server,
  SiMongodb,
  SiRedis,
  SiPostgresql,
  Server,
  Database,
  Network,
  Cloud,
};

export const CompanyNode = ({ data }) => {
  const loadPercentage = Math.min(((data.load || 0) / (data.maxLoad || 100)) * 100, 100);
  const isOverloaded = loadPercentage >= 100;

  // Default values
  const themeColor = data.color || '#3b82f6';
  const IconComponent = (data.iconName && ICON_MAP[data.iconName]) || Server;

  return (
    <div
      style={{
        background: '#0a0f1e',
        color: '#fff',
        border: `2px solid ${isOverloaded && !data.ignoreWarning ? '#ff0055' : themeColor}`,
        borderRadius: '8px',
        padding: '12px',
        width: 150,
        fontSize: '12px',
        boxShadow: `0 0 15px ${isOverloaded && !data.ignoreWarning ? 'rgba(255,0,85,0.4)' : themeColor + '40'}`,
        fontFamily: 'monospace',
        textAlign: 'center',
        animation:
          isOverloaded && !data.noShake
            ? 'shake 0.4s cubic-bezier(.36,.07,.19,.97) infinite'
            : 'none',
        transition: 'all 0.3s ease-in-out',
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
      <Handle
        type="target"
        position={Position.Top}
        id="top-target"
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

      <div className="flex justify-center mb-2" style={{ color: themeColor }}>
        <IconComponent size={28} />
      </div>

      <div className="font-bold mb-1" style={{ color: themeColor }}>
        {data.companyName || 'Vendor'}
      </div>
      <div className="text-[10px] text-slate-300 bg-black/50 p-1 rounded min-h-[20px]">
        {data.serviceType || data.label || 'Service'}
      </div>

      {data.maxLoad > 0 && (
        <div className="w-full h-[4px] bg-slate-800 rounded overflow-hidden mt-2">
          <div
            style={{
              height: '4px',
              width: `${loadPercentage}%`,
              background: isOverloaded && !data.ignoreWarning ? '#ff0055' : themeColor,
              transition: 'width 0.2s',
            }}
          />
        </div>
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
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom-source"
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
