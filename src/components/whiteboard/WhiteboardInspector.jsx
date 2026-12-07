import React from 'react';
import {
  Sliders,
  Layers,
  Trash2,
  Cpu,
  Power,
  ArrowRightLeft,
  Copy,
  Zap,
  Box,
  AlignStartVertical,
  AlignCenterVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  ChevronsLeftRight,
  Check,
  Plus,
  Scan,
  RotateCcw,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { resolveSemanticPalette } from '../../lib/themePalette';
import { ACCENT_SWATCHES, EDGE_PRESETS, getComponentVisualMeta } from './whiteboardCatalog';

export default React.memo(function WhiteboardInspector({
  mobileTab,
  showRightSidebar,
  nodes,
  edges,
  selectedNode,
  selectedEdge,
  onRecordHistoryOnce,
  onUpdateNodeData,
  onUpdateEdgeProps,
  onReverseEdge,
  onDeleteNode,
  onDeleteEdge,
  onDeleteSelectedNodes,
  onDuplicateNode,
  onDuplicateSelected,
  onInjectFromNode,
  onAlignSelected,
  onDistributeSelected,
  onWrapInBoundary,
  onFitBoundary,
  onOpenQuickConnectFromNode,
  onRestoreAllNodes,
}) {
  const appCtx = useAppContext();
  const theme = appCtx?.theme || 'dark';

  const multiSelectedNodes = nodes.filter((n) => n.selected);
  const nonBoundaryCount = nodes.filter((n) => n.type !== 'boundary' && n.type !== 'note').length;
  const offlineCount = nodes.filter((n) => n.data?.isCrashed).length;

  const activeNodeMeta = selectedNode
    ? getComponentVisualMeta(selectedNode.type, selectedNode.data)
    : null;
  const ActiveNodeIcon = activeNodeMeta?.Icon;
  const activeNodePalette = selectedNode
    ? resolveSemanticPalette(selectedNode.data?.color, activeNodeMeta?.family, theme)
    : null;

  const edgeSourceNode = selectedEdge ? nodes.find((n) => n.id === selectedEdge.source) : null;
  const edgeTargetNode = selectedEdge ? nodes.find((n) => n.id === selectedEdge.target) : null;

  return (
    <aside
      aria-label="Property Inspector"
      className={`${
        mobileTab === 'inspector' ? 'absolute inset-0 bottom-14 z-30 flex' : 'hidden'
      } ${
        showRightSidebar
          ? 'md:static md:inset-auto md:flex md:w-[260px] xl:w-[288px] 2xl:w-[308px]'
          : 'md:hidden'
      } border-t md:border-t-0 md:border-l border-[var(--sb-border)] bg-[var(--sb-panel)] flex-col shrink-0 overflow-y-auto custom-scrollbar`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--sb-border)] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[var(--sb-ink-secondary)]" />
          <h2 className="font-semibold text-xs text-[var(--sb-ink)] tracking-tight">Inspector</h2>
        </div>
        {selectedNode && (
          <span className="text-[10px] font-mono text-[var(--sb-ink-muted)]">
            {activeNodeMeta?.roleLabel}
          </span>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col gap-5">
        {multiSelectedNodes.length > 1 ? (
          /* MULTI-SELECT STUDIO PANEL */
          <div className="space-y-4">
            <div className="p-3.5 bg-[var(--sb-surface)] border border-[var(--sb-border)] rounded-xl">
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-8 h-8 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] flex items-center justify-center text-[var(--sb-ink)]">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[var(--sb-ink)]">
                    {multiSelectedNodes.length} Components Selected
                  </div>
                  <div className="text-[10.5px] text-[var(--sb-ink-muted)]">
                    Align, group into VPC, or duplicate together
                  </div>
                </div>
              </div>
            </div>

            {/* Alignment Tools */}
            <div className="space-y-2">
              <label className="text-[10.5px] font-semibold text-[var(--sb-ink-muted)] uppercase tracking-wide block">
                Align &amp; Distribute
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onAlignSelected('left')}
                  className="sb-btn-secondary flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                >
                  <AlignStartVertical className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
                  <span>Align Left</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAlignSelected('center-x')}
                  className="sb-btn-secondary flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                >
                  <AlignCenterVertical className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
                  <span>Center Column</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAlignSelected('top')}
                  className="sb-btn-secondary flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                >
                  <AlignStartHorizontal className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
                  <span>Align Top</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAlignSelected('center-y')}
                  className="sb-btn-secondary flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                >
                  <AlignCenterHorizontal className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
                  <span>Align Row</span>
                </button>
                {multiSelectedNodes.length >= 3 && (
                  <>
                    <button
                      type="button"
                      onClick={() => onDistributeSelected('horizontal')}
                      className="sb-btn-secondary flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                    >
                      <ChevronsLeftRight className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
                      <span>Space Even X</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDistributeSelected('vertical')}
                      className="sb-btn-secondary flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                    >
                      <ChevronsLeftRight className="w-3.5 h-3.5 rotate-90 text-[var(--sb-ink-secondary)]" />
                      <span>Space Even Y</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Grouping & Batch Actions */}
            <div className="space-y-2 border-t border-[var(--sb-border)] pt-4">
              <button
                type="button"
                onClick={onWrapInBoundary}
                className="sb-btn-secondary w-full flex items-center justify-center gap-2 py-2 text-xs rounded-lg cursor-pointer"
              >
                <Box className="w-3.5 h-3.5 text-[var(--sb-accent-ink)]" />
                <span>Wrap in VPC Boundary</span>
              </button>

              <button
                type="button"
                onClick={onDuplicateSelected}
                className="sb-btn-secondary w-full flex items-center justify-center gap-2 py-2 text-xs rounded-lg cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
                <span>Duplicate Selection</span>
              </button>

              <button
                type="button"
                onClick={onDeleteSelectedNodes}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-medium bg-red-500/10 hover:bg-red-600 border border-red-500/25 text-red-500 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>DELETE {multiSelectedNodes.length} COMPONENTS</span>
              </button>
            </div>
          </div>
        ) : selectedNode ? (
          /* SINGLE NODE INSPECTOR */
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2.5 bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] p-3 rounded-xl">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    background: activeNodePalette?.tintBg,
                    border: `1px solid ${activeNodePalette?.tintBorder}`,
                    color: activeNodePalette?.accent,
                  }}
                >
                  {ActiveNodeIcon && <ActiveNodeIcon className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <span className="text-[9.5px] text-[var(--sb-ink-secondary)] font-mono font-semibold uppercase tracking-wider block">
                    NODE: {selectedNode.type.toUpperCase()}
                  </span>
                  <div className="text-[10px] text-[var(--sb-ink-muted)] font-mono truncate max-w-[145px]">
                    {selectedNode.id}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {!activeNodeMeta?.isBoundary &&
                  !activeNodeMeta?.isNote &&
                  onOpenQuickConnectFromNode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        onOpenQuickConnectFromNode(
                          selectedNode.id,
                          rect.left - 308,
                          rect.bottom + 6
                        );
                      }}
                      title="Add and connect next block"
                      className="p-1.5 rounded-md bg-[var(--sb-accent-soft)] border border-[var(--sb-accent-border)] text-[var(--sb-accent-ink)] hover:text-[var(--sb-ink)] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                {activeNodeMeta?.isBoundary && onFitBoundary && (
                  <button
                    type="button"
                    onClick={() => onFitBoundary(selectedNode.id)}
                    title="Fit VPC boundary to enclosed nodes"
                    className="p-1.5 rounded-md bg-[var(--sb-surface)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] cursor-pointer"
                  >
                    <Scan className="w-3.5 h-3.5 text-[var(--sb-accent-ink)]" />
                  </button>
                )}
                {!activeNodeMeta?.isBoundary && !activeNodeMeta?.isNote && (
                  <button
                    type="button"
                    onClick={() => onInjectFromNode(selectedNode.id)}
                    title="Send test packet from this node"
                    className="p-1.5 rounded-md bg-[var(--sb-surface)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 text-[var(--sb-accent-ink)]" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDuplicateNode(selectedNode.id)}
                  title="Duplicate node (Ctrl+D)"
                  className="p-1.5 rounded-md bg-[var(--sb-surface)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Title Input */}
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-semibold text-[var(--sb-ink-secondary)] uppercase tracking-wide block">
                Node Title
              </label>
              <input
                type="text"
                value={selectedNode.data.label || ''}
                onFocus={onRecordHistoryOnce}
                onChange={(e) => onUpdateNodeData(selectedNode.id, { label: e.target.value })}
                placeholder="e.g. Orders API"
                className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] focus:border-[var(--sb-accent)] focus:outline-none px-3 py-1.5 text-xs text-[var(--sb-ink)] rounded-lg font-medium"
              />
            </div>

            {/* Subtitle / Note Body Input */}
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-semibold text-[var(--sb-ink-secondary)] uppercase tracking-wide block">
                {activeNodeMeta?.isNote ? 'Note Body' : 'Tech Spec / Subtitle'}
              </label>
              {activeNodeMeta?.isNote ? (
                <textarea
                  rows={3}
                  value={selectedNode.data.subLabel || ''}
                  onFocus={onRecordHistoryOnce}
                  onChange={(e) => onUpdateNodeData(selectedNode.id, { subLabel: e.target.value })}
                  placeholder="SLA targets, trade-offs, capacity estimates..."
                  className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] focus:border-[var(--sb-accent)] focus:outline-none px-3 py-2 text-xs text-[var(--sb-ink)] rounded-lg resize-y"
                />
              ) : (
                <input
                  type="text"
                  value={selectedNode.data.subLabel || ''}
                  onFocus={onRecordHistoryOnce}
                  onChange={(e) => onUpdateNodeData(selectedNode.id, { subLabel: e.target.value })}
                  placeholder="e.g. PostgreSQL 17, gRPC :50051"
                  className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] focus:border-[var(--sb-accent)] focus:outline-none px-3 py-1.5 text-xs text-[var(--sb-ink)] rounded-lg font-mono"
                />
              )}
            </div>

            {/* Accent Color Swatches */}
            <div className="space-y-2">
              <label className="text-[10.5px] font-semibold text-[var(--sb-ink-secondary)] uppercase tracking-wide block">
                Semantic Accent
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ACCENT_SWATCHES.map((sw) => {
                  const pal = resolveSemanticPalette(sw.hex, sw.family, theme);
                  const isActive = selectedNode.data.color === sw.hex;
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => {
                        onRecordHistoryOnce();
                        onUpdateNodeData(selectedNode.id, { color: sw.hex });
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10.5px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[var(--sb-surface-elevated)] border-[var(--sb-border-strong)] text-[var(--sb-ink)]'
                          : 'bg-[var(--sb-surface)] border-[var(--sb-border)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ background: pal.stroke }}
                      />
                      <span>{sw.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dimensions for Boundary & Note */}
            {activeNodeMeta?.isResizable && (
              <div className="space-y-2.5 border-t border-[var(--sb-border)] pt-3.5">
                <label className="text-[10.5px] font-semibold text-[var(--sb-ink-secondary)] uppercase tracking-wide block">
                  Dimensions (px)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] font-mono text-[var(--sb-ink-muted)] block mb-1">
                      Width
                    </span>
                    <input
                      type="number"
                      min={activeNodeMeta.isBoundary ? 220 : 150}
                      max={1400}
                      step={16}
                      value={
                        Number(selectedNode.data.width) || (activeNodeMeta.isBoundary ? 480 : 200)
                      }
                      onFocus={onRecordHistoryOnce}
                      onChange={(e) =>
                        onUpdateNodeData(selectedNode.id, {
                          width: Math.max(150, Number(e.target.value) || 200),
                        })
                      }
                      className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] px-2.5 py-1.5 text-xs font-mono text-[var(--sb-ink)] rounded-lg"
                    />
                  </div>
                  {activeNodeMeta.isBoundary && (
                    <div>
                      <span className="text-[10px] font-mono text-[var(--sb-ink-muted)] block mb-1">
                        Height
                      </span>
                      <input
                        type="number"
                        min={150}
                        max={1200}
                        step={16}
                        value={Number(selectedNode.data.height) || 340}
                        onFocus={onRecordHistoryOnce}
                        onChange={(e) =>
                          onUpdateNodeData(selectedNode.id, {
                            height: Math.max(150, Number(e.target.value) || 340),
                          })
                        }
                        className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] px-2.5 py-1.5 text-xs font-mono text-[var(--sb-ink)] rounded-lg"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Simulation Parameters (Load, Specs, Cache Hit Ratio, Replica Lag) */}
            {(activeNodeMeta?.hasLoad ||
              activeNodeMeta?.hasSpecs ||
              activeNodeMeta?.hasCacheHit ||
              activeNodeMeta?.hasLag) && (
              <div className="space-y-3.5 border-t border-[var(--sb-border)] pt-3.5">
                {selectedNode.data.maxLoad > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10.5px]">
                      <span className="font-medium text-[var(--sb-ink-secondary)]">
                        Baseline Load
                      </span>
                      <span className="font-mono text-[var(--sb-ink)]">
                        {Math.floor(selectedNode.data.load || 0)} / {selectedNode.data.maxLoad}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max={selectedNode.data.maxLoad}
                      step="1"
                      value={selectedNode.data.load || 0}
                      onChange={(e) =>
                        onUpdateNodeData(selectedNode.id, { load: Number(e.target.value) })
                      }
                      className="w-full accent-blue-500 cursor-pointer h-1.5 bg-[var(--sb-surface-subtle)] rounded"
                    />
                  </div>
                )}

                {activeNodeMeta?.hasSpecs && (
                  <label className="flex items-center justify-between bg-[var(--sb-surface-subtle)] px-3 py-2 rounded-lg border border-[var(--sb-border)] cursor-pointer">
                    <span className="flex items-center gap-2 text-xs text-[var(--sb-ink-secondary)]">
                      <Cpu className="w-3.5 h-3.5 text-[var(--sb-ink-muted)]" />
                      <span>Display Core Specs</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(selectedNode.data.showSpecs)}
                      onChange={(e) =>
                        onUpdateNodeData(selectedNode.id, { showSpecs: e.target.checked })
                      }
                      className="accent-blue-500 w-4 h-4 cursor-pointer"
                    />
                  </label>
                )}

                {activeNodeMeta?.hasCacheHit && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10.5px]">
                      <span className="font-medium text-[var(--sb-ink-secondary)]">
                        Cache Hit Ratio
                      </span>
                      <span className="font-mono text-[var(--sb-ink)]">
                        {selectedNode.data.cacheHitRate ?? 65}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={selectedNode.data.cacheHitRate ?? 65}
                      onChange={(e) =>
                        onUpdateNodeData(selectedNode.id, {
                          cacheHitRate: Number(e.target.value),
                        })
                      }
                      className="w-full accent-blue-500 cursor-pointer h-1.5 bg-[var(--sb-surface-subtle)] rounded"
                    />
                  </div>
                )}

                {activeNodeMeta?.hasLag && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10.5px]">
                      <span className="font-medium text-[var(--sb-ink-secondary)]">
                        Replication Lag
                      </span>
                      <span className="font-mono text-[var(--sb-ink)]">
                        {selectedNode.data.lag || 0}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      step="1"
                      value={selectedNode.data.lag || 0}
                      onChange={(e) =>
                        onUpdateNodeData(selectedNode.id, { lag: Number(e.target.value) })
                      }
                      className="w-full accent-blue-500 cursor-pointer h-1.5 bg-[var(--sb-surface-subtle)] rounded"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Fault Injection: Crash / Restore */}
            {activeNodeMeta?.canCrash && (
              <div className="border-t border-[var(--sb-border)] pt-3.5">
                <button
                  type="button"
                  onClick={() => {
                    onRecordHistoryOnce();
                    onUpdateNodeData(selectedNode.id, { isCrashed: !selectedNode.data.isCrashed });
                  }}
                  className={`w-full flex items-center justify-center gap-2 py-2 text-xs font-mono font-semibold rounded-lg border transition-colors cursor-pointer ${
                    selectedNode.data.isCrashed
                      ? 'border-emerald-500/30 text-emerald-500 bg-emerald-500/10 hover:bg-emerald-600 hover:text-white'
                      : 'border-red-500/30 text-red-500 bg-red-500/10 hover:bg-red-600 hover:text-white'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>
                    {selectedNode.data.isCrashed ? 'POWER ON SERVER' : 'POWER DOWN / CRASH'}
                  </span>
                </button>
              </div>
            )}

            {/* Delete Node */}
            <div className="border-t border-[var(--sb-border)] pt-3.5">
              <button
                type="button"
                onClick={() => onDeleteNode(selectedNode.id)}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-mono font-semibold bg-red-500/10 hover:bg-red-600 border border-red-500/25 text-red-500 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>DELETE COMPONENT</span>
              </button>
            </div>
          </div>
        ) : selectedEdge ? (
          /* EDGE / CONNECTION INSPECTOR */
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] p-3 rounded-xl">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[var(--sb-surface)] border border-[var(--sb-border)] flex items-center justify-center text-[var(--sb-ink)] shrink-0">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[9.5px] text-[var(--sb-ink-secondary)] font-mono font-semibold uppercase tracking-wider block">
                    CONNECTION
                  </span>
                  <div className="text-[11px] font-medium text-[var(--sb-ink)] truncate">
                    {edgeSourceNode?.data?.label || selectedEdge.source} {'->'}{' '}
                    {edgeTargetNode?.data?.label || selectedEdge.target}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onReverseEdge(selectedEdge.id)}
                title="Swap source and target direction"
                className="px-2 py-1 rounded-md bg-[var(--sb-surface)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] text-[10px] font-mono text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] cursor-pointer shrink-0"
              >
                <span>Swap</span>
              </button>
            </div>

            {/* Request Label Input */}
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-semibold text-[var(--sb-ink-secondary)] uppercase tracking-wide block">
                Request / Protocol Label
              </label>
              <input
                type="text"
                value={selectedEdge.data?.label || ''}
                onFocus={onRecordHistoryOnce}
                onChange={(e) => onUpdateEdgeProps(selectedEdge.id, { label: e.target.value })}
                placeholder="e.g. GET /users, SQL Query"
                className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] focus:border-[var(--sb-accent)] focus:outline-none px-3 py-1.5 text-xs text-[var(--sb-ink)] rounded-lg font-mono"
              />
            </div>

            {/* Quick Protocol Presets */}
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-semibold text-[var(--sb-ink-secondary)] uppercase tracking-wide block">
                Quick Presets
              </label>
              <div className="flex flex-wrap gap-1.5">
                {EDGE_PRESETS.map((preset) => (
                  <button
                    key={preset.tag}
                    type="button"
                    onClick={() => {
                      onRecordHistoryOnce();
                      onUpdateEdgeProps(selectedEdge.id, {
                        label: preset.label,
                        color: preset.color,
                        lineStyle: preset.lineStyle,
                      });
                    }}
                    className="px-2 py-1 rounded-md bg-[var(--sb-surface)] hover:bg-[var(--sb-surface-elevated)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] text-[10px] font-mono text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors cursor-pointer"
                  >
                    <span>{preset.tag}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Wire Delivery Mode (Sync Solid vs Async Dashed) & Bidirectional */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-semibold text-[var(--sb-ink-secondary)] uppercase tracking-wide block">
                  Wire Mode
                </label>
                <select
                  value={selectedEdge.data?.lineStyle || 'solid'}
                  onChange={(e) => {
                    onRecordHistoryOnce();
                    onUpdateEdgeProps(selectedEdge.id, { lineStyle: e.target.value });
                  }}
                  className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] px-2.5 py-1.5 text-xs text-[var(--sb-ink)] rounded-lg cursor-pointer"
                >
                  <option value="solid">Solid (Sync)</option>
                  <option value="dashed">Dashed (Async)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10.5px] font-semibold text-[var(--sb-ink-secondary)] uppercase tracking-wide block">
                  Route Curve
                </label>
                <select
                  value={selectedEdge.data?.pathType || 'bezier'}
                  onChange={(e) => {
                    onRecordHistoryOnce();
                    onUpdateEdgeProps(selectedEdge.id, { pathType: e.target.value });
                  }}
                  className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] px-2.5 py-1.5 text-xs text-[var(--sb-ink)] rounded-lg cursor-pointer"
                >
                  <option value="bezier">Bezier Curve</option>
                  <option value="smoothstep">Orthogonal Step</option>
                  <option value="straight">Straight Line</option>
                </select>
              </div>
            </div>

            <label className="flex items-center justify-between bg-[var(--sb-surface-subtle)] px-3 py-2 rounded-lg border border-[var(--sb-border)] cursor-pointer">
              <span className="text-xs text-[var(--sb-ink-secondary)]">Bidirectional Arrows</span>
              <input
                type="checkbox"
                checked={Boolean(selectedEdge.data?.bidirectional)}
                onChange={(e) => {
                  onRecordHistoryOnce();
                  onUpdateEdgeProps(selectedEdge.id, { bidirectional: e.target.checked });
                }}
                className="accent-blue-500 w-4 h-4 cursor-pointer"
              />
            </label>

            {/* Line & Packet Color Swatches */}
            <div className="space-y-2">
              <label className="text-[10.5px] font-semibold text-[var(--sb-ink-secondary)] uppercase tracking-wide block">
                Wire &amp; Packet Color
              </label>
              <div className="flex flex-wrap gap-2">
                {ACCENT_SWATCHES.map((sw) => {
                  const pal = resolveSemanticPalette(sw.hex, sw.family, theme);
                  const currentHex = selectedEdge.data?.color || selectedEdge.style?.stroke;
                  const active = currentHex === sw.hex;
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      onClick={() => {
                        onRecordHistoryOnce();
                        onUpdateEdgeProps(selectedEdge.id, { color: sw.hex });
                      }}
                      style={{ backgroundColor: pal.stroke }}
                      className={`w-6 h-6 rounded-full flex items-center justify-center cursor-pointer transition-transform ${
                        active
                          ? 'ring-2 ring-[var(--sb-ink)] scale-110'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      {active && <Check className="w-3 h-3 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Delete Edge */}
            <div className="border-t border-[var(--sb-border)] pt-3.5">
              <button
                type="button"
                onClick={() => onDeleteEdge(selectedEdge.id)}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-mono font-semibold bg-red-500/10 hover:bg-red-600 border border-red-500/25 text-red-500 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>DELETE CONNECTION</span>
              </button>
            </div>
          </div>
        ) : (
          /* DEFAULT OVERVIEW & SHORTCUTS WHEN NOTHING IS SELECTED */
          <div className="space-y-4">
            {/* Live Topology Health Summary */}
            <div className="p-3.5 rounded-xl bg-[var(--sb-surface)] border border-[var(--sb-border)]">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="text-[10.5px] font-semibold text-[var(--sb-ink-muted)] uppercase tracking-wide">
                  Topology Summary
                </div>
                {offlineCount > 0 && onRestoreAllNodes && (
                  <button
                    type="button"
                    onClick={onRestoreAllNodes}
                    className="inline-flex items-center gap-1 text-[10.5px] font-medium text-emerald-500 hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restore All</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)]">
                  <div className="text-sm font-semibold font-mono text-[var(--sb-ink)]">
                    {nonBoundaryCount}
                  </div>
                  <div className="text-[10px] text-[var(--sb-ink-muted)]">Nodes</div>
                </div>
                <div className="p-2 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)]">
                  <div className="text-sm font-semibold font-mono text-[var(--sb-ink)]">
                    {edges.length}
                  </div>
                  <div className="text-[10px] text-[var(--sb-ink-muted)]">Links</div>
                </div>
                <div className="p-2 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)]">
                  <div
                    className={`text-sm font-semibold font-mono ${
                      offlineCount > 0 ? 'text-red-500' : 'text-emerald-500'
                    }`}
                  >
                    {offlineCount > 0 ? `${offlineCount} Down` : '100%'}
                  </div>
                  <div className="text-[10px] text-[var(--sb-ink-muted)]">Health</div>
                </div>
              </div>
            </div>

            {/* Interactive Guide */}
            <div className="p-3.5 rounded-xl bg-[var(--sb-surface)] border border-[var(--sb-border)] space-y-2.5">
              <div className="text-xs font-semibold text-[var(--sb-ink)]">Quick Workflow</div>
              <ul className="space-y-2 text-[11.5px] text-[var(--sb-ink-secondary)] leading-snug">
                <li>
                  <strong className="text-[var(--sb-ink)]">Click + Connect</strong> on any selected
                  node, or drag a side port onto empty space to add and wire the next block.
                </li>
                <li>
                  <strong className="text-[var(--sb-ink)]">Drag the background</strong> to pan
                  freely; <strong className="text-[var(--sb-ink)]">Shift-drag</strong> (or Box tool)
                  to select multiple components.
                </li>
                <li>
                  <strong className="text-[var(--sb-ink)]">Double-click</strong> any node, note, or
                  connection arrow to rename inline;{' '}
                  <strong className="text-[var(--sb-ink)]">right-click</strong> anywhere for quick
                  actions.
                </li>
                <li>
                  <strong className="text-[var(--sb-ink)]">Drag VPC headers</strong> to move an
                  entire cluster together (hold Alt to adjust only the boundary frame).
                </li>
              </ul>
            </div>

            {/* Keyboard Shortcuts */}
            <div className="p-3.5 rounded-xl bg-[var(--sb-surface)] border border-[var(--sb-border)]">
              <div className="text-[10.5px] font-semibold text-[var(--sb-ink-muted)] uppercase tracking-wide mb-2.5">
                Keyboard Shortcuts
              </div>
              <div className="space-y-1.5 text-[11px]">
                {[
                  ['/', 'Quick-Add Block'],
                  ['V / B / H', 'Move / Box / Hand'],
                  ['Ctrl + A', 'Select All'],
                  ['Ctrl + D', 'Duplicate Selection'],
                  ['Ctrl + C / V', 'Copy & Paste'],
                  ['Ctrl + Z / Y', 'Undo / Redo'],
                  ['[ / ]', 'Toggle Sidebars'],
                  ['Del / ⌫', 'Delete Selection'],
                ].map(([keys, desc]) => (
                  <div key={keys} className="flex items-center justify-between gap-2">
                    <span className="text-[var(--sb-ink-secondary)]">{desc}</span>
                    <kbd className="px-1.5 py-0.5 rounded bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] font-mono text-[10px] text-[var(--sb-ink)]">
                      {keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
});
