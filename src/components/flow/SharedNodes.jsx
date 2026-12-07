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
  Network,
  Settings,
  Cloud,
  ShieldCheck,
  Box,
} from 'lucide-react';
import { CompanyNode } from './CompanyNode';
import { useAppContext } from '../../context/AppContext';
import { resolveSemanticPalette } from '../../lib/themePalette';

const portStyle = (isInteractive) => ({
  opacity: isInteractive ? 1 : 0,
  width: 8,
  height: 8,
  background: 'var(--sb-node-bg)',
  border: '1.5px solid var(--sb-accent)',
  transition: 'opacity 0.15s ease',
  zIndex: 10,
});

const cardStyle = ({
  topColor,
  alertBorder = false,
  width = 140,
  padding = '11px 12px',
  extra = {},
}) => ({
  background: 'var(--sb-node-bg)',
  color: 'var(--sb-ink)',
  border: `1px solid ${alertBorder ? '#ef4444' : 'var(--sb-border-strong)'}`,
  borderTop: `2.5px solid ${alertBorder ? '#ef4444' : topColor}`,
  borderRadius: '10px',
  padding,
  width,
  fontSize: '12px',
  boxShadow: 'var(--sb-node-shadow)',
  fontFamily: 'var(--font-sans)',
  textAlign: 'center',
  position: 'relative',
  transition: 'border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease',
  ...extra,
});

const subPillStyle = {
  background: 'var(--sb-node-sub)',
  border: '1px solid var(--sb-border)',
  color: 'var(--sb-ink-secondary)',
  fontFamily: 'var(--font-mono)',
};

const IconBadge = ({ palette, children, size = 'w-7 h-7' }) => (
  <div className="flex justify-center mb-1.5">
    <div
      className={`${size} rounded-md flex items-center justify-center shrink-0`}
      style={{
        background: palette.tintBg,
        border: `1px solid ${palette.tintBorder}`,
        color: palette.accent,
      }}
    >
      {children}
    </div>
  </div>
);

const CrashedOverlay = ({ small = false }) => (
  <div
    style={{
      backgroundColor: 'color-mix(in srgb, var(--sb-node-bg) 88%, #ef4444 12%)',
      borderColor: 'rgba(239, 68, 68, 0.55)',
    }}
    className={`absolute inset-0 backdrop-blur-[2px] rounded-[9px] flex items-center justify-center font-mono font-semibold text-red-500 ${
      small ? 'text-[11px]' : 'text-xs'
    } tracking-wider border z-10`}
  >
    OFFLINE
  </div>
);

export const ClientNode = ({ data }) => {
  const appCtx = useAppContext();
  const palette = resolveSemanticPalette(data.color, 'sky', appCtx?.theme);

  return (
    <div style={cardStyle({ topColor: palette.stroke, width: 140 })}>
      <IconBadge palette={palette}>{data.icon || <MonitorSmartphone size={16} />}</IconBadge>
      <div
        className="font-semibold mb-1 text-[12px] tracking-tight leading-snug"
        style={{ color: 'var(--sb-ink)' }}
      >
        {data.label || 'Client'}
      </div>

      {(data.status || data.subLabel) && (
        <div
          className="text-[9.5px] px-1.5 py-1 rounded min-h-[20px] flex items-center justify-center break-words leading-tight"
          style={subPillStyle}
        >
          {data.status || data.subLabel}
        </div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        style={portStyle(data.isInteractive)}
        id="source-right"
      />
      <Handle
        type="source"
        position={Position.Top}
        style={portStyle(data.isInteractive)}
        id="source-top"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        style={portStyle(data.isInteractive)}
        id="source-bottom"
      />
      <Handle
        type="target"
        position={Position.Left}
        style={portStyle(data.isInteractive)}
        id="target-left"
      />
    </div>
  );
};

export const ServerNode = ({ data }) => {
  const appCtx = useAppContext();
  const loadPercentage = Math.min(((data.load || 0) / (data.maxLoad || 100)) * 100, 100);
  const isOverloaded = loadPercentage >= 100;
  const isLarge = data.size === 'large';

  let rawColor = data.color || (isLarge ? '#8b5cf6' : '#3b82f6');
  if (loadPercentage > 70 && !data.ignoreWarning) rawColor = '#f59e0b';
  if (isOverloaded && !data.ignoreWarning) rawColor = '#ef4444';

  const palette = resolveSemanticPalette(rawColor, 'blue', appCtx?.theme);

  return (
    <div
      style={cardStyle({
        topColor: palette.stroke,
        alertBorder: isOverloaded && !data.ignoreWarning,
        width: isLarge ? 180 : 132,
        padding: isLarge ? '16px 14px' : '11px 12px',
        extra: {
          animation:
            isOverloaded && !data.noShake
              ? 'shake 0.35s cubic-bezier(.36,.07,.19,.97) infinite'
              : 'none',
        },
      })}
    >
      <Handle type="target" position={Position.Left} style={portStyle(data.isInteractive)} />
      <IconBadge palette={palette} size={isLarge ? 'w-9 h-9' : 'w-7 h-7'}>
        {data.icon || <Server size={isLarge ? 20 : 16} />}
      </IconBadge>
      <div
        className="font-semibold mb-1.5 text-[12px] tracking-tight leading-snug"
        style={{ color: 'var(--sb-ink)' }}
      >
        {data.label || 'Server'}
      </div>

      {data.subLabel && (
        <div
          className="text-[9.5px] px-1.5 py-1 rounded mb-1.5 min-h-[20px] flex items-center justify-center leading-tight"
          style={subPillStyle}
        >
          {data.subLabel}
        </div>
      )}

      {data.showSpecs && (
        <div
          className="flex justify-around mb-2 text-[9.5px] py-1 rounded"
          style={{ color: 'var(--sb-ink-muted)', fontFamily: 'var(--font-mono)' }}
        >
          <div className="flex flex-col items-center gap-0.5">
            <Cpu size={11} />
            <span>{isLarge ? '16 vCPU' : '4 vCPU'}</span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <MemoryStick size={11} />
            <span>{isLarge ? '64GB' : '8GB'}</span>
          </div>
        </div>
      )}

      {data.maxLoad > 0 && (
        <>
          <div
            className="w-full h-[4px] rounded-full overflow-hidden mt-1"
            style={{ background: 'var(--sb-node-sub)' }}
          >
            <div
              style={{
                height: '4px',
                width: `${loadPercentage}%`,
                background: palette.stroke,
                transition: 'width 0.2s ease',
              }}
            />
          </div>
          <div
            className="text-[9px] mt-1"
            style={{ color: 'var(--sb-ink-muted)', fontFamily: 'var(--font-mono)' }}
          >
            LOAD {Math.floor(data.load || 0)}/{data.maxLoad}
          </div>
        </>
      )}

      {data.isCrashed && <CrashedOverlay />}
      <Handle type="source" position={Position.Right} style={portStyle(data.isInteractive)} />
    </div>
  );
};

export const ProxyNode = ({ data }) => {
  const appCtx = useAppContext();
  const palette = resolveSemanticPalette(data.color || '#10b981', 'emerald', appCtx?.theme);
  const dim = data.size || (data.subLabel ? 104 : 94);

  return (
    <div
      style={{
        background: 'var(--sb-node-bg)',
        color: 'var(--sb-ink)',
        border: `1.5px solid ${palette.tintBorder}`,
        outline: '1px solid var(--sb-border)',
        borderRadius: '50%',
        width: dim,
        height: dim,
        fontSize: '11px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '8px',
        boxShadow: 'var(--sb-node-shadow)',
        fontFamily: 'var(--font-sans)',
        textAlign: 'center',
        position: 'relative',
        transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
      }}
    >
      <Handle type="target" position={Position.Left} style={portStyle(data.isInteractive)} />
      <div
        className="w-6 h-6 rounded-full flex items-center justify-center mb-1 shrink-0"
        style={{ background: palette.tintBg, color: palette.accent }}
      >
        {data.icon || <ArrowRightLeft size={14} />}
      </div>
      <div
        className="font-semibold text-[11px] leading-tight tracking-tight px-1"
        style={{ color: 'var(--sb-ink)' }}
      >
        {data.label || 'Proxy'}
      </div>
      {data.subLabel && (
        <div
          className="text-[8.5px] leading-tight mt-0.5 truncate"
          style={{
            color: 'var(--sb-ink-muted)',
            fontFamily: 'var(--font-mono)',
            maxWidth: `${dim - 22}px`,
          }}
        >
          {data.subLabel}
        </div>
      )}
      <Handle type="source" position={Position.Right} style={portStyle(data.isInteractive)} />
    </div>
  );
};

export const DatabaseNode = ({ data }) => {
  const appCtx = useAppContext();
  const palette = resolveSemanticPalette(data.color || '#f59e0b', 'amber', appCtx?.theme);

  return (
    <div
      style={cardStyle({
        topColor: palette.stroke,
        width: 108,
        padding: '10px',
        extra: {
          transform: data.scale ? `scale(${data.scale})` : 'scale(1)',
        },
      })}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={portStyle(data.isInteractive)}
        id="target-left"
      />
      <Handle
        type="target"
        position={Position.Top}
        style={portStyle(data.isInteractive)}
        id="target-top"
      />
      <Handle
        type="target"
        position={Position.Bottom}
        style={portStyle(data.isInteractive)}
        id="target-bottom"
      />
      <IconBadge palette={palette}>{data.icon || <Database size={15} />}</IconBadge>
      <div
        className="font-semibold text-[11.5px] tracking-tight leading-snug"
        style={{ color: 'var(--sb-ink)' }}
      >
        {data.label || 'Database'}
      </div>
      {data.subLabel && (
        <div className="text-[9px] mt-1 px-1 py-0.5 rounded leading-tight" style={subPillStyle}>
          {data.subLabel}
        </div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        style={portStyle(data.isInteractive)}
        id="source-right"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        style={portStyle(data.isInteractive)}
        id="source-bottom"
      />
      <Handle
        type="source"
        position={Position.Top}
        style={portStyle(data.isInteractive)}
        id="source-top"
      />
    </div>
  );
};

export const ServiceNode = ({ data }) => {
  const appCtx = useAppContext();
  const loadPercentage = Math.min(((data.load || 0) / (data.maxLoad || 100)) * 100, 100);
  const isOverloaded = loadPercentage >= 100;
  const rawColor = isOverloaded && !data.ignoreWarning ? '#ef4444' : data.color || '#3b82f6';
  const palette = resolveSemanticPalette(rawColor, 'blue', appCtx?.theme);

  return (
    <div
      style={cardStyle({
        topColor: palette.stroke,
        alertBorder: isOverloaded && !data.ignoreWarning,
        width: 132,
        padding: '10px 11px',
        extra: {
          animation:
            isOverloaded && !data.noShake
              ? 'shake 0.35s cubic-bezier(.36,.07,.19,.97) infinite'
              : 'none',
        },
      })}
    >
      <Handle type="target" position={Position.Left} style={portStyle(data.isInteractive)} />
      <IconBadge palette={palette}>{data.icon || <Blocks size={15} />}</IconBadge>
      <div
        className="font-semibold mb-1 text-[11.5px] tracking-tight leading-snug"
        style={{ color: 'var(--sb-ink)' }}
      >
        {data.label}
      </div>
      {data.subLabel && (
        <div
          className="text-[9px] px-1.5 py-1 rounded mb-1 min-h-[18px] flex items-center justify-center leading-tight"
          style={subPillStyle}
        >
          {data.subLabel}
        </div>
      )}
      {data.maxLoad > 0 && (
        <div
          className="w-full h-[3.5px] rounded-full overflow-hidden mt-1"
          style={{ background: 'var(--sb-node-sub)' }}
        >
          <div
            style={{
              height: '3.5px',
              width: `${loadPercentage}%`,
              background: palette.stroke,
              transition: 'width 0.2s ease',
            }}
          />
        </div>
      )}
      <Handle type="source" position={Position.Right} style={portStyle(data.isInteractive)} />
    </div>
  );
};

export const LoadBalancerNode = ({ data }) => {
  const appCtx = useAppContext();
  const palette = resolveSemanticPalette(data.color || '#10b981', 'emerald', appCtx?.theme);

  return (
    <div style={cardStyle({ topColor: palette.stroke, width: 140 })}>
      <Handle type="target" position={Position.Left} style={portStyle(data.isInteractive)} />
      <IconBadge palette={palette}>
        <Network size={16} />
      </IconBadge>
      <div className="font-semibold text-[12px] tracking-tight" style={{ color: 'var(--sb-ink)' }}>
        {data.label || 'Load Balancer'}
      </div>
      {data.subLabel && (
        <div className="text-[9.5px] mt-1 px-1.5 py-0.5 rounded" style={subPillStyle}>
          {data.subLabel}
        </div>
      )}
      <Handle type="source" position={Position.Right} style={portStyle(data.isInteractive)} />
    </div>
  );
};

export const CacheNode = ({ data }) => {
  const appCtx = useAppContext();
  const palette = resolveSemanticPalette(data.color || '#6366f1', 'indigo', appCtx?.theme);

  return (
    <div style={cardStyle({ topColor: palette.stroke, width: 124 })}>
      <Handle type="target" position={Position.Left} style={portStyle(data.isInteractive)} />
      <IconBadge palette={palette}>
        <Database size={16} />
      </IconBadge>
      <div className="font-semibold text-[12px] tracking-tight" style={{ color: 'var(--sb-ink)' }}>
        {data.label || 'Cache'}
      </div>
      {data.subLabel && (
        <div className="text-[9.5px] mt-1 px-1.5 py-0.5 rounded" style={subPillStyle}>
          {data.subLabel}
        </div>
      )}
      <Handle type="source" position={Position.Right} style={portStyle(data.isInteractive)} />
    </div>
  );
};

export const LeaderDbNode = ({ data }) => {
  const appCtx = useAppContext();
  const palette = resolveSemanticPalette(
    data.isCrashed ? '#ef4444' : '#f59e0b',
    'amber',
    appCtx?.theme
  );

  return (
    <div
      style={cardStyle({
        topColor: palette.stroke,
        alertBorder: Boolean(data.isCrashed),
        width: 142,
        padding: '14px 12px 11px',
      })}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={portStyle(data.isInteractive)}
        id="target-left"
      />
      <Handle
        type="target"
        position={Position.Top}
        style={portStyle(data.isInteractive)}
        id="target-top"
      />
      <Handle
        type="target"
        position={Position.Bottom}
        style={portStyle(data.isInteractive)}
        id="target-bottom"
      />

      <div
        className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[8.5px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded font-mono"
        style={{
          background: 'var(--sb-node-bg)',
          border: `1px solid ${palette.tintBorder}`,
          color: palette.accent,
        }}
      >
        PRIMARY
      </div>

      <IconBadge palette={palette}>{data.icon || <Database size={16} />}</IconBadge>

      <div className="font-semibold text-[12px] tracking-tight" style={{ color: 'var(--sb-ink)' }}>
        {data.label || 'Leader DB'}
      </div>

      {data.subLabel && (
        <div
          className="text-[9px] px-1.5 py-1 rounded mt-1.5 min-h-[22px] flex items-center justify-center leading-tight"
          style={subPillStyle}
        >
          {data.subLabel}
        </div>
      )}

      {data.isCrashed && <CrashedOverlay small />}

      <Handle
        type="source"
        position={Position.Right}
        style={portStyle(data.isInteractive)}
        id="source-right"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        style={portStyle(data.isInteractive)}
        id="source-bottom"
      />
      <Handle
        type="source"
        position={Position.Top}
        style={portStyle(data.isInteractive)}
        id="source-top"
      />
    </div>
  );
};

export const ReplicaDbNode = ({ data }) => {
  const appCtx = useAppContext();
  const palette = resolveSemanticPalette(
    data.isCrashed ? '#ef4444' : data.color || '#8b5cf6',
    'violet',
    appCtx?.theme
  );

  return (
    <div
      style={cardStyle({
        topColor: palette.stroke,
        alertBorder: Boolean(data.isCrashed),
        width: 142,
        padding: '14px 12px 11px',
      })}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={portStyle(data.isInteractive)}
        id="target-left"
      />
      <Handle
        type="target"
        position={Position.Top}
        style={portStyle(data.isInteractive)}
        id="target-top"
      />
      <Handle
        type="target"
        position={Position.Bottom}
        style={portStyle(data.isInteractive)}
        id="target-bottom"
      />

      <div
        className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[8.5px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded font-mono"
        style={{
          background: 'var(--sb-node-bg)',
          border: `1px solid ${palette.tintBorder}`,
          color: palette.accent,
        }}
      >
        REPLICA
      </div>

      <IconBadge palette={palette}>{data.icon || <Database size={16} />}</IconBadge>

      <div className="font-semibold text-[12px] tracking-tight" style={{ color: 'var(--sb-ink)' }}>
        {data.label || 'Replica DB'}
      </div>

      {data.subLabel && (
        <div
          className="text-[9px] px-1.5 py-1 rounded mt-1.5 min-h-[22px] flex items-center justify-center leading-tight"
          style={subPillStyle}
        >
          {data.subLabel}
        </div>
      )}

      {data.lag !== undefined && (
        <div className="text-[9px] font-mono font-medium mt-1" style={{ color: palette.accent }}>
          LAG {data.lag}s
        </div>
      )}

      {data.isCrashed && <CrashedOverlay small />}

      <Handle
        type="source"
        position={Position.Right}
        style={portStyle(data.isInteractive)}
        id="source-right"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        style={portStyle(data.isInteractive)}
        id="source-bottom"
      />
      <Handle
        type="source"
        position={Position.Top}
        style={portStyle(data.isInteractive)}
        id="source-top"
      />
    </div>
  );
};

export const BoundaryNode = ({ data, selected }) => {
  const appCtx = useAppContext();
  const palette = resolveSemanticPalette(data.color || '#64748b', 'neutral', appCtx?.theme);

  return (
    <div
      className={selected ? 'ring-2 ring-[var(--sb-accent)]' : ''}
      style={{
        background: palette.tintBg,
        border: `1.5px dashed ${palette.tintBorder}`,
        borderRadius: '14px',
        width: data.width || 400,
        height: data.height || 300,
        position: 'relative',
        zIndex: -1,
        transition: 'border-color 0.2s ease',
      }}
    >
      <div
        className="px-3 py-2 cursor-grab rounded-t-[13px] border-b border-dashed"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--sb-surface) 75%, transparent)',
          borderColor: palette.tintBorder,
        }}
      >
        <div
          className="font-mono text-[11px] font-semibold tracking-wider uppercase flex items-center gap-2"
          style={{ color: 'var(--sb-ink)' }}
        >
          <span style={{ color: palette.accent }}>{data.icon || <Box size={13} />}</span>
          <span>{data.label || 'Boundary'}</span>
        </div>
        {data.subLabel && (
          <div
            className="text-[10px] font-mono mt-0.5 ml-5"
            style={{ color: 'var(--sb-ink-muted)' }}
          >
            {data.subLabel}
          </div>
        )}
      </div>
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
    </div>
  );
};

export const QueueNode = ({ data }) => {
  const appCtx = useAppContext();
  const palette = resolveSemanticPalette(data.color || '#10b981', 'emerald', appCtx?.theme);

  return (
    <div style={cardStyle({ topColor: palette.stroke, width: 142, padding: '10px 14px' })}>
      <Handle type="target" position={Position.Left} style={portStyle(data.isInteractive)} />
      <IconBadge palette={palette}>
        {data.icon || (
          <svg
            className="w-4 h-4"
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
      </IconBadge>
      <div
        className="font-semibold text-[11.5px] tracking-tight"
        style={{ color: 'var(--sb-ink)' }}
      >
        {data.label || 'Message Queue'}
      </div>
      {data.subLabel && (
        <div
          className="text-[9px] mt-1 px-1.5 py-1 rounded min-h-[18px] flex items-center justify-center leading-tight"
          style={subPillStyle}
        >
          {data.subLabel}
        </div>
      )}
      <Handle type="source" position={Position.Right} style={portStyle(data.isInteractive)} />
    </div>
  );
};

export const WorkerNode = ({ data }) => {
  const appCtx = useAppContext();
  const loadPercentage = Math.min(((data.load || 0) / (data.maxLoad || 100)) * 100, 100);
  const isOverloaded = loadPercentage >= 100;
  const rawColor = isOverloaded && !data.ignoreWarning ? '#ef4444' : data.color || '#8b5cf6';
  const palette = resolveSemanticPalette(rawColor, 'violet', appCtx?.theme);

  return (
    <div
      style={cardStyle({
        topColor: palette.stroke,
        alertBorder: isOverloaded && !data.ignoreWarning,
        width: 132,
        padding: '10px 11px',
        extra: {
          animation:
            isOverloaded && !data.noShake
              ? 'shake 0.35s cubic-bezier(.36,.07,.19,.97) infinite'
              : 'none',
        },
      })}
    >
      <Handle type="target" position={Position.Left} style={portStyle(data.isInteractive)} />
      <IconBadge palette={palette}>{data.icon || <Settings size={15} />}</IconBadge>
      <div
        className="font-semibold mb-1 text-[11.5px] tracking-tight"
        style={{ color: 'var(--sb-ink)' }}
      >
        {data.label || 'Worker Node'}
      </div>
      {data.subLabel && (
        <div
          className="text-[9px] px-1.5 py-1 rounded mb-1 min-h-[18px] flex items-center justify-center leading-tight"
          style={subPillStyle}
        >
          {data.subLabel}
        </div>
      )}
      {data.maxLoad > 0 && (
        <div
          className="w-full h-[3.5px] rounded-full overflow-hidden mt-1"
          style={{ background: 'var(--sb-node-sub)' }}
        >
          <div
            style={{
              height: '3.5px',
              width: `${loadPercentage}%`,
              background: palette.stroke,
              transition: 'width 0.2s ease',
            }}
          />
        </div>
      )}
      <Handle type="source" position={Position.Right} style={portStyle(data.isInteractive)} />
    </div>
  );
};

export const StorageNode = ({ data }) => {
  const appCtx = useAppContext();
  const palette = resolveSemanticPalette(data.color || '#f59e0b', 'amber', appCtx?.theme);

  return (
    <div style={cardStyle({ topColor: palette.stroke, width: 114, padding: '10px' })}>
      <Handle
        type="target"
        position={Position.Left}
        style={portStyle(data.isInteractive)}
        id="target-left"
      />
      <Handle
        type="target"
        position={Position.Top}
        style={portStyle(data.isInteractive)}
        id="target-top"
      />
      <IconBadge palette={palette}>{data.icon || <Cloud size={16} />}</IconBadge>
      <div className="font-semibold text-[11px] tracking-tight" style={{ color: 'var(--sb-ink)' }}>
        {data.label || 'Storage Bucket'}
      </div>
      {data.subLabel && (
        <div className="text-[9px] mt-1 px-1 py-0.5 rounded" style={subPillStyle}>
          {data.subLabel}
        </div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        style={portStyle(data.isInteractive)}
        id="source-right"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        style={portStyle(data.isInteractive)}
        id="source-bottom"
      />
    </div>
  );
};

export const SecurityNode = ({ data }) => {
  const appCtx = useAppContext();
  const palette = resolveSemanticPalette(data.color || '#ef4444', 'rose', appCtx?.theme);

  return (
    <div
      style={cardStyle({
        topColor: palette.stroke,
        width: 98,
        padding: '10px 8px',
        extra: {
          minHeight: 90,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
        },
      })}
    >
      <Handle type="target" position={Position.Left} style={portStyle(data.isInteractive)} />
      <IconBadge palette={palette}>{data.icon || <ShieldCheck size={17} />}</IconBadge>
      <div
        className="font-semibold text-[11px] tracking-tight leading-tight"
        style={{ color: 'var(--sb-ink)' }}
      >
        {data.label || 'Security'}
      </div>
      <Handle type="source" position={Position.Right} style={portStyle(data.isInteractive)} />
    </div>
  );
};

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
