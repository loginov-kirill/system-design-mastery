import React, { useEffect, useRef } from 'react';
import { Cpu, TerminalSquare, XCircle, Database, RefreshCw, Zap, Sliders } from 'lucide-react';

/**
 * Reusable Cyberpunk Tab Selector Component (Client Tabs)
 */
export const ClientTabs = ({ tabs, activeTab, onTabChange }) => {
  return (
    <div className="flex bg-[#050510]/80 p-1 rounded-lg border border-cyan-500/20 gap-1 select-none">
      {tabs.map((tab, idx) => {
        const isObj = tab !== null && typeof tab === 'object';
        const id = isObj && 'id' in tab ? tab.id : tab;
        const label = isObj && 'label' in tab ? tab.label : String(tab);
        const icon = isObj ? tab.icon : null;
        const isActive = activeTab === id;

        return (
          <button
            key={String(id ?? idx)}
            onClick={() => onTabChange(id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded text-xs font-mono tracking-wider transition-all duration-300 ${
              isActive
                ? 'bg-cyan-500/10 border border-cyan-400/40 text-cyan-400 font-bold shadow-[0_0_10px_rgba(6,182,212,0.1)]'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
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
 * Reusable Cyberpunk Terminal/Event Log Component
 */
export const TerminalLog = ({ logs, onClear, maxH = 'h-40' }) => {
  const containerRef = useRef(null);

  // Auto-scroll to top (new logs are added at the top) or bottom
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0; // Auto-scroll to top since new logs are pre-pended
    }
  }, [logs]);

  return (
    <div className="bg-[#050510]/95 border border-slate-800 rounded-lg p-3 space-y-1.5">
      <div className="text-slate-400 font-bold text-[11px] uppercase tracking-wider flex justify-between items-center border-b border-slate-900 pb-1.5 mb-1.5 font-mono">
        <span className="flex items-center gap-1.5">
          <TerminalSquare size={13} className="text-cyan-400" /> Event Logger Terminal
        </span>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="text-slate-400 hover:text-white cursor-pointer text-[11px] uppercase hover:underline flex items-center gap-1"
          >
            <XCircle size={12} /> Clear
          </button>
        )}
      </div>

      <div
        ref={containerRef}
        className={`overflow-y-auto font-mono text-xs leading-relaxed flex flex-col gap-1.5 custom-scrollbar ${maxH}`}
      >
        {logs.length === 0 ? (
          <div className="text-slate-600 italic">
            No events recorded. Trigger operations to view real-time logs...
          </div>
        ) : (
          logs.map((log) => {
            let badgeColor = 'text-slate-400';
            if (log.type === 'write') badgeColor = 'text-cyan-400 font-bold';
            if (log.type === 'read') badgeColor = 'text-emerald-400';
            if (log.type === 'replicate') badgeColor = 'text-purple-400';
            if (log.type === 'success') badgeColor = 'text-yellow-400 font-bold';
            if (log.type === 'error') badgeColor = 'text-rose-500 font-black';
            if (log.type === 'system') badgeColor = 'text-blue-400';

            return (
              <div
                key={log.id}
                className="text-slate-300 break-words leading-normal border-l border-slate-800 pl-2"
              >
                <span className="text-slate-600 mr-1.5 font-light">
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
    <div className="bg-slate-900/40 border border-slate-800 rounded p-4">
      <div className="text-slate-400 font-bold text-[11px] uppercase tracking-wider mb-2 flex items-center gap-1">
        <Cpu size={14} className="text-slate-400" /> Live Replica States
      </div>

      <div className="text-[10px] font-mono border border-slate-800/60 rounded overflow-hidden divide-y divide-slate-800">
        <div className="grid grid-cols-4 bg-slate-950/80 p-2 text-slate-500 font-bold text-[9px] uppercase">
          <span>Replica</span>
          <span>Role</span>
          <span>Status</span>
          <span className="text-right">Database State</span>
        </div>

        {Object.keys(nodesData).map((id) => {
          const isLeader = id === leaderId;
          const isOnline = nodesStatus[id];
          const name = id === 'db_leader' ? 'Node A' : id === 'db_f1' ? 'Node B' : 'Node C';

          return (
            <div key={id} className="grid grid-cols-4 p-2 items-center hover:bg-slate-800/20">
              <span className="font-bold flex items-center gap-1">
                {isLeader && <span className="text-yellow-400">👑</span>}
                <span className={isLeader ? 'text-yellow-400' : 'text-slate-300'}>{name}</span>
              </span>

              <span className={isLeader ? 'text-yellow-500 font-bold' : 'text-slate-400'}>
                {isLeader ? 'LEADER' : 'REPLICA'}
              </span>

              <span className={isOnline ? 'text-emerald-400' : 'text-rose-500'}>
                {isOnline ? 'ONLINE' : 'OFFLINE'}
              </span>

              <span
                className="text-right truncate text-slate-300 italic max-w-[130px]"
                title={nodesData[id].value}
              >
                v{nodesData[id].version} • "{nodesData[id].value}"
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
    <div className="bg-slate-900/50 border border-slate-800 rounded p-4 space-y-3">
      <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-1">
        <span className="text-rose-500 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
          <Database size={14} /> Fault Injection Panel
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {Object.keys(nodesStatus).map((id) => {
          const name = id === 'db_leader' ? 'Node A' : id === 'db_f1' ? 'Node B' : 'Node C';
          const isOnline = nodesStatus[id];
          return (
            <button
              key={id}
              onClick={() => onToggleNode(id)}
              className={`py-1.5 rounded text-[10px] font-bold transition-all border ${
                isOnline
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
              }`}
            >
              {isOnline ? `Kill ${name}` : `Revive ${name}`}
            </button>
          );
        })}
      </div>

      {isLeaderOffline && onPerformFailover && (
        <button
          onClick={onPerformFailover}
          className="w-full bg-yellow-500 hover:bg-yellow-400 text-slate-950 text-xs font-black py-2 rounded flex items-center justify-center gap-1.5 animate-bounce shadow-lg mt-2"
        >
          <RefreshCw size={14} className="animate-spin" /> Perform Failover (Elections)
        </button>
      )}
    </div>
  );
};
