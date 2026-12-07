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
import { useAppContext } from '../../context/AppContext';
import { resolveSemanticPalette } from '../../lib/themePalette';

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

const handleStyle = (isInteractive) => ({
  opacity: isInteractive ? 1 : 0,
  width: 8,
  height: 8,
  background: 'var(--sb-node-bg)',
  border: '1.5px solid var(--sb-accent)',
  transition: 'opacity 0.15s ease',
  zIndex: 10,
});

export const CompanyNode = ({ data }) => {
  const appCtx = useAppContext();
  const loadPercentage = Math.min(((data.load || 0) / (data.maxLoad || 100)) * 100, 100);
  const isOverloaded = loadPercentage >= 100;

  const palette = resolveSemanticPalette(
    isOverloaded && !data.ignoreWarning ? '#ef4444' : data.color || '#3b82f6',
    'blue',
    appCtx?.theme
  );
  const brandColor = data.color || palette.accent;
  const IconComponent = (data.iconName && ICON_MAP[data.iconName]) || Server;

  return (
    <div
      style={{
        background: 'var(--sb-node-bg)',
        color: 'var(--sb-ink)',
        border: `1px solid ${isOverloaded && !data.ignoreWarning ? '#ef4444' : 'var(--sb-border-strong)'}`,
        borderTop: `2.5px solid ${isOverloaded && !data.ignoreWarning ? '#ef4444' : brandColor}`,
        borderRadius: '10px',
        padding: '12px',
        width: 150,
        fontSize: '12px',
        boxShadow: 'var(--sb-node-shadow)',
        fontFamily: 'var(--font-sans)',
        textAlign: 'center',
        position: 'relative',
        animation:
          isOverloaded && !data.noShake
            ? 'shake 0.35s cubic-bezier(.36,.07,.19,.97) infinite'
            : 'none',
        transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
      }}
    >
      <Handle type="target" position={Position.Left} style={handleStyle(data.isInteractive)} />
      <Handle
        type="target"
        position={Position.Top}
        id="top-target"
        style={handleStyle(data.isInteractive)}
      />

      <div className="flex justify-center mb-2">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{
            background: palette.tintBg,
            border: `1px solid ${palette.tintBorder}`,
            color: brandColor,
          }}
        >
          <IconComponent size={18} />
        </div>
      </div>

      <div
        className="font-semibold mb-1 text-[12px] tracking-tight"
        style={{ color: 'var(--sb-ink)' }}
      >
        {data.companyName || 'Vendor'}
      </div>
      <div
        className="text-[10px] p-1 rounded-md min-h-[20px] flex items-center justify-center"
        style={{
          background: 'var(--sb-node-sub)',
          border: '1px solid var(--sb-border)',
          color: 'var(--sb-ink-secondary)',
          fontFamily: 'var(--font-mono)',
        }}
      >
        {data.serviceType || data.label || 'Service'}
      </div>

      {data.maxLoad > 0 && (
        <div
          className="w-full h-[4px] rounded-full overflow-hidden mt-2"
          style={{ background: 'var(--sb-node-sub)' }}
        >
          <div
            style={{
              height: '4px',
              width: `${loadPercentage}%`,
              background: isOverloaded && !data.ignoreWarning ? '#ef4444' : brandColor,
              transition: 'width 0.2s ease',
            }}
          />
        </div>
      )}

      {data.isCrashed && (
        <div
          style={{
            backgroundColor: 'color-mix(in srgb, var(--sb-node-bg) 88%, #ef4444 12%)',
            borderColor: 'rgba(239, 68, 68, 0.55)',
          }}
          className="absolute inset-0 backdrop-blur-[2px] rounded-[9px] flex items-center justify-center font-mono font-semibold text-red-500 text-xs tracking-wider border z-10"
        >
          OFFLINE
        </div>
      )}

      <Handle type="source" position={Position.Right} style={handleStyle(data.isInteractive)} />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom-source"
        style={handleStyle(data.isInteractive)}
      />
    </div>
  );
};
