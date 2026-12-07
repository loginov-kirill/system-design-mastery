import React, { useEffect, useRef } from 'react';
import { Cpu, TerminalSquare, XCircle, Database, RefreshCw } from 'lucide-react';

/**
 * Reusable Segmented Tab Control (ClientTabs)
 */
export const ClientTabs = ({ tabs, activeTab, onTabChange }) => {
  return (
    <div className="flex bg-[var(--sb-surface-subtle)] p-1 rounded-lg border border-[var(--sb-border)] gap-1 select-none">
      {tabs.map((tab, idx) => {
        const isObj = tab !== null && typeof tab === 'object';
        const id = isObj && 'id' in tab ? tab.id : tab;
        const label = isObj && 'label' in tab ? tab.label : String(tab);
        const icon = isObj ? tab.icon : null;
        const isActive = activeTab === id;

        return (
          <button
            type="button"
            key={String(id ?? idx)}
            onClick={() => onTabChange(id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              isActive
                ? 'bg-[var(--sb-surface)] border border-[var(--sb-border-strong)] text-[var(--sb-ink)] font-semibold shadow-2xs'
                : 'border border-transparent text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
            }`}
          >
            {icon}
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
};

/**
 * Reusable Structured Event Log Component
 */
export const TerminalLog = ({ logs, onClear, maxH = 'h-40' }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [logs]);

  return (
    <div className="bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] rounded-lg p-3 space-y-2">
      <div className="text-[var(--sb-ink-muted)] font-semibold text-[11px] uppercase tracking-wider flex justify-between items-center border-b border-[var(--sb-border)] pb-1.5 font-mono">
        <span className="flex items-center gap-1.5">
          <TerminalSquare size={13} className="text-[var(--sb-ink-secondary)]" />
          <span>Event Trace</span>
        </span>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)] cursor-pointer text-[10.5px] uppercase hover:underline flex items-center gap-1"
          >
            <XCircle size={11} />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div
        ref={containerRef}
        className={`overflow-y-auto font-mono text-[11.5px] leading-relaxed flex flex-col gap-1.5 custom-scrollbar ${maxH}`}
      >
        {logs.length === 0 ? (
          <div className="text-[var(--sb-ink-muted)]">
            No events recorded yet. Run a simulation step to inspect live trace output.
          </div>
        ) : (
          logs.map((log) => {
            let badgeColor = 'text-[var(--sb-ink-secondary)]';
            if (log.type === 'write') badgeColor = 'text-sky-500 font-medium';
            if (log.type === 'read') badgeColor = 'text-emerald-500';
            if (log.type === 'replicate') badgeColor = 'text-violet-500';
            if (log.type === 'success') badgeColor = 'text-emerald-500 font-medium';
            if (log.type === 'error') badgeColor = 'text-red-500 font-semibold';
            if (log.type === 'system') badgeColor = 'text-[var(--sb-accent-ink)]';

            return (
              <div
                key={log.id}
                className="text-[var(--sb-ink)] break-words leading-normal border-l-2 border-[var(--sb-border-strong)] pl-2"
              >
                <span className="text-[var(--sb-ink-muted)] mr-1.5">
                  [{log.timestamp || new Date().toLocaleTimeString()}]
                </span>
                <span className={badgeColor}>{log.text}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

/**
 * Reusable Live Database Replica Status Board / Table
 */
export const DatabaseStatusTable = ({ nodesData, nodesStatus, leaderId }) => {
  return (
    <div className="bg-[var(--sb-surface)] border border-[var(--sb-border)] rounded-lg p-3.5">
      <div className="text-[var(--sb-ink-muted)] font-semibold text-[11px] uppercase tracking-wider mb-2.5 flex items-center gap-1.5 font-mono">
        <Cpu size={13} className="text-[var(--sb-ink-secondary)]" />
        <span>Live Replica States</span>
      </div>

      <div className="text-[10.5px] font-mono border border-[var(--sb-border)] rounded-md overflow-hidden divide-y divide-[var(--sb-border)]">
        <div className="grid grid-cols-4 bg-[var(--sb-surface-subtle)] px-2.5 py-1.5 text-[var(--sb-ink-muted)] font-semibold text-[9.5px] uppercase">
          <span>Replica</span>
          <span>Role</span>
          <span>Status</span>
          <span className="text-right">State</span>
        </div>

        {Object.keys(nodesData).map((id) => {
          const isLeader = id === leaderId;
          const isOnline = nodesStatus[id];
          const name = id === 'db_leader' ? 'Node A' : id === 'db_f1' ? 'Node B' : 'Node C';

          return (
            <div
              key={id}
              className="grid grid-cols-4 px-2.5 py-2 items-center bg-[var(--sb-surface)] hover:bg-[var(--sb-surface-elevated)] transition-colors"
            >
              <span className="font-semibold text-[var(--sb-ink)]">{name}</span>

              <span
                className={isLeader ? 'text-amber-500 font-semibold' : 'text-[var(--sb-ink-muted)]'}
              >
                {isLeader ? 'PRIMARY' : 'REPLICA'}
              </span>

              <span
                className={isOnline ? 'text-emerald-500 font-medium' : 'text-red-500 font-semibold'}
              >
                {isOnline ? 'ONLINE' : 'OFFLINE'}
              </span>

              <span
                className="text-right truncate text-[var(--sb-ink-secondary)] max-w-[130px]"
                title={nodesData[id].value}
              >
                v{nodesData[id].version} · &quot;{nodesData[id].value}&quot;
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Reusable Fault Injection Controller Dashboard
 */
export const FaultInjectionPanel = ({
  nodesStatus,
  onToggleNode,
  onPerformFailover,
  isLeaderOffline,
}) => {
  return (
    <div className="bg-[var(--sb-surface)] border border-[var(--sb-border)] rounded-lg p-3.5 space-y-3">
      <div className="flex justify-between items-center border-b border-[var(--sb-border)] pb-2">
        <span className="text-[var(--sb-ink)] font-semibold text-xs flex items-center gap-1.5">
          <Database size={13} className="text-red-500" />
          <span>Fault Injection</span>
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {Object.keys(nodesStatus).map((id) => {
          const name = id === 'db_leader' ? 'Node A' : id === 'db_f1' ? 'Node B' : 'Node C';
          const isOnline = nodesStatus[id];
          return (
            <button
              type="button"
              key={id}
              onClick={() => onToggleNode(id)}
              className={`py-1.5 px-2 rounded-md text-[10.5px] font-medium transition-colors border cursor-pointer ${
                isOnline
                  ? 'bg-red-500/10 border-red-500/25 text-red-500 hover:bg-red-500/15'
                  : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-500 hover:bg-emerald-500/15'
              }`}
            >
              <span>{isOnline ? `Kill ${name}` : `Revive ${name}`}</span>
            </button>
          );
        })}
      </div>

      {isLeaderOffline && onPerformFailover && (
        <button
          type="button"
          onClick={onPerformFailover}
          className="w-full sb-btn-primary text-xs py-2 rounded-md flex items-center justify-center gap-1.5 cursor-pointer mt-1"
        >
          <RefreshCw size={13} />
          <span>Perform Failover (Elections)</span>
        </button>
      )}
    </div>
  );
};
