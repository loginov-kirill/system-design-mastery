import React, { useState, useRef, useEffect } from 'react';
import {
  Undo2,
  Redo2,
  PanelLeftClose,
  PanelLeft,
  PanelRightClose,
  PanelRight,
  Play,
  Pause,
  Share2,
  Download,
  FolderPlus,
  Trash2,
  ChevronDown,
  Zap,
  FileImage,
  FileJson,
  Upload,
} from 'lucide-react';

export default React.memo(function WhiteboardTopBar({
  boardName,
  onBoardNameChange,
  activeTemplate,
  onApplyTemplate,
  showLeftSidebar,
  onToggleLeftSidebar,
  showRightSidebar,
  onToggleRightSidebar,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  workspacesOpen,
  onToggleWorkspaces,
  savedWorkspaces,
  onSaveWorkspace,
  onLoadWorkspace,
  onDeleteWorkspace,
  hasNodes,
  hasEdges,
  onShareLink,
  onExportSvg,
  onExportPng,
  onExportJson,
  onImportJsonClick,
  isLiveRunning,
  isSimulating,
  trafficRate,
  onTrafficRateChange,
  onToggleLiveStream,
  onSimulateBurst,
}) {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef(null);
  const workspacesRef = useRef(null);

  useEffect(() => {
    if (!exportMenuOpen && !workspacesOpen) return undefined;
    const handleOutside = (e) => {
      if (exportMenuOpen && exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setExportMenuOpen(false);
      }
      if (workspacesOpen && workspacesRef.current && !workspacesRef.current.contains(e.target)) {
        onToggleWorkspaces(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [exportMenuOpen, workspacesOpen, onToggleWorkspaces]);

  return (
    <header className="h-12 bg-[var(--sb-panel)] border-b border-[var(--sb-border)] flex items-center justify-between px-2.5 md:px-3.5 z-20 shrink-0 gap-2">
      {/* Left Cluster: Sidebar Toggle, Board Name / Workspaces, Template Select, Undo/Redo */}
      <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
        <button
          type="button"
          onClick={onToggleLeftSidebar}
          className="hidden md:flex text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors p-1.5 rounded-md hover:bg-[var(--sb-surface-elevated)] cursor-pointer shrink-0"
          title="Toggle Component Toolbox ([)"
        >
          {showLeftSidebar ? (
            <PanelLeftClose className="w-4 h-4" />
          ) : (
            <PanelLeft className="w-4 h-4" />
          )}
        </button>

        {/* Editable Board Title + Saved Boards Dropdown */}
        <div ref={workspacesRef} className="relative hidden xl:flex items-center shrink-0">
          <input
            type="text"
            value={boardName}
            onChange={(e) => onBoardNameChange(e.target.value)}
            aria-label="Architecture board title"
            className="hidden 2xl:block bg-transparent hover:bg-[var(--sb-surface-subtle)] focus:bg-[var(--sb-surface-subtle)] border border-transparent focus:border-[var(--sb-border-strong)] rounded-md px-2 py-1 text-xs font-semibold text-[var(--sb-ink)] focus:outline-none w-36 truncate transition-colors"
          />
          <button
            type="button"
            onClick={() => onToggleWorkspaces(!workspacesOpen)}
            title="Saved boards & board title"
            className="flex items-center gap-1 px-2 py-1.5 rounded-md bg-[var(--sb-surface-subtle)] 2xl:bg-transparent border border-[var(--sb-border)] 2xl:border-transparent text-xs text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5 2xl:hidden" />
            <ChevronDown className="w-3 h-3" />
          </button>

          {workspacesOpen && (
            <div
              style={{ boxShadow: 'var(--sb-dialog-shadow)' }}
              className="absolute top-full left-0 mt-1.5 w-68 rounded-xl bg-[var(--sb-surface)] border border-[var(--sb-border-strong)] p-2.5 z-50"
            >
              <div className="mb-2">
                <label className="block text-[10px] font-semibold uppercase tracking-wide text-[var(--sb-ink-muted)] mb-1 px-0.5">
                  Board Title
                </label>
                <input
                  type="text"
                  value={boardName}
                  onChange={(e) => onBoardNameChange(e.target.value)}
                  placeholder="Board title..."
                  aria-label="Board name"
                  className="w-full bg-[var(--sb-surface-subtle)] border border-[var(--sb-border-strong)] focus:border-[var(--sb-accent)] rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--sb-ink)] focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-between px-1 py-1 mb-1 border-t border-[var(--sb-border)] pt-2">
                <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[var(--sb-ink-muted)]">
                  Saved Boards ({savedWorkspaces.length})
                </span>
                <button
                  type="button"
                  onClick={onSaveWorkspace}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sb-accent-ink)] hover:underline cursor-pointer"
                >
                  <FolderPlus className="w-3 h-3" />
                  <span>Save Snapshot</span>
                </button>
              </div>
              {savedWorkspaces.length > 0 ? (
                <div className="max-h-52 overflow-y-auto custom-scrollbar space-y-0.5">
                  {savedWorkspaces.map((ws) => (
                    <div
                      key={ws.id}
                      className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg hover:bg-[var(--sb-surface-elevated)] text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onLoadWorkspace(ws)}
                        className="flex-1 text-left truncate font-medium text-[var(--sb-ink)] cursor-pointer"
                      >
                        <span>{ws.name}</span>
                        <span className="block text-[10px] font-mono text-[var(--sb-ink-muted)]">
                          {ws.nodes?.length || 0} nodes · {ws.edges?.length || 0} links
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteWorkspace(ws.id)}
                        aria-label={`Delete saved board ${ws.name}`}
                        className="p-1 rounded text-[var(--sb-ink-muted)] hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-2 py-3 text-[11px] text-[var(--sb-ink-muted)] text-center">
                  Click &quot;Save Snapshot&quot; to bookmark multiple custom architectures.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Template Selector */}
        <div className="flex items-center gap-1.5 bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] rounded-lg px-2 py-1 text-xs overflow-hidden shrink-0">
          <span className="text-[var(--sb-ink-muted)] hidden 2xl:inline text-[11px] shrink-0">
            Template:
          </span>
          <select
            aria-label="Architecture template"
            value={activeTemplate}
            onChange={(e) => onApplyTemplate(e.target.value)}
            className="bg-transparent text-[var(--sb-ink)] focus:outline-none cursor-pointer font-medium text-xs w-[96px] lg:w-[106px] xl:w-[132px] 2xl:w-[164px] min-w-0 truncate"
          >
            <option value="blank">Blank Slate</option>
            <option value="basic">Three-Tier Architecture</option>
            <option value="highAvailability">High Availability Setup</option>
            <option value="microservices">Microservices &amp; Cache</option>
            <option value="aiPipeline">RAG AI Pipeline</option>
            <option value="eventDriven">Event-Driven Kafka Outbox</option>
            <option value="agentSwarm">Multi-Agent Swarm</option>
            <option value="custom" disabled>
              Custom Architecture
            </option>
          </select>
        </div>

        {/* Undo / Redo */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-md bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] disabled:opacity-35 cursor-pointer transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded-md bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] disabled:opacity-35 cursor-pointer transition-colors"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right Cluster: Share/Export, Simulation Controls, Inspector Toggle */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onShareLink}
          title="Copy shareable URL with embedded architecture"
          className="hidden lg:inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] hover:bg-[var(--sb-surface-elevated)] text-xs font-medium text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden 2xl:inline">Share</span>
        </button>

        {/* Split Export Button (1-click SVG + Dropdown for PNG / JSON / Import) */}
        <div ref={exportMenuRef} className="relative hidden lg:inline-flex items-center">
          <div className="inline-flex items-center rounded-lg bg-[var(--sb-surface-subtle)] border border-[var(--sb-border)] hover:border-[var(--sb-border-strong)] overflow-hidden">
            <button
              type="button"
              onClick={onExportSvg}
              disabled={!hasNodes}
              title="Export clean vector SVG diagram"
              className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline">SVG</span>
            </button>
            <button
              type="button"
              onClick={() => setExportMenuOpen((prev) => !prev)}
              aria-label="Export and import options"
              title="Export PNG, SVG, JSON or Import"
              className="px-1 py-1.5 border-l border-[var(--sb-border)] text-[var(--sb-ink-muted)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] transition-colors cursor-pointer"
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          {exportMenuOpen && (
            <div
              style={{ boxShadow: 'var(--sb-dialog-shadow)' }}
              className="absolute top-full right-0 mt-1.5 w-48 rounded-xl bg-[var(--sb-surface)] border border-[var(--sb-border-strong)] p-1.5 z-50 space-y-0.5"
            >
              <button
                type="button"
                disabled={!hasNodes}
                onClick={() => {
                  onExportPng();
                  setExportMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] disabled:opacity-35 cursor-pointer"
              >
                <FileImage className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
                <span>Export PNG (2x)</span>
              </button>
              <button
                type="button"
                disabled={!hasNodes}
                onClick={() => {
                  onExportSvg();
                  setExportMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] disabled:opacity-35 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
                <span>Export Vector SVG</span>
              </button>
              <button
                type="button"
                disabled={!hasNodes}
                onClick={() => {
                  onExportJson();
                  setExportMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] disabled:opacity-35 cursor-pointer"
              >
                <FileJson className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
                <span>Export JSON</span>
              </button>
              <div className="my-1 border-t border-[var(--sb-border)]" />
              <button
                type="button"
                onClick={() => {
                  onImportJsonClick();
                  setExportMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[var(--sb-ink-secondary)]" />
                <span>Import JSON...</span>
              </button>
            </div>
          )}
        </div>

        {/* Continuous Live Stream Toggle */}
        <div className="hidden sm:flex items-center rounded-lg border border-[var(--sb-border-strong)] bg-[var(--sb-surface)] overflow-hidden">
          <button
            type="button"
            onClick={onToggleLiveStream}
            aria-disabled={!hasEdges ? 'true' : undefined}
            title={
              isLiveRunning
                ? 'Pause continuous live traffic'
                : 'Start continuous live traffic stream'
            }
            className={`flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              !hasEdges ? 'opacity-50' : ''
            } ${
              isLiveRunning
                ? 'bg-emerald-500/15 text-emerald-500'
                : 'text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] hover:bg-[var(--sb-surface-elevated)]'
            }`}
          >
            {isLiveRunning ? (
              <Pause className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Play className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden 2xl:inline">{isLiveRunning ? 'Live' : 'Stream'}</span>
          </button>
          <select
            aria-label="Traffic rate"
            value={trafficRate}
            onChange={(e) => onTrafficRateChange(Number(e.target.value))}
            className="border-l border-[var(--sb-border)] bg-[var(--sb-surface-subtle)] text-[10.5px] font-mono text-[var(--sb-ink-secondary)] px-1 py-1.5 focus:outline-none cursor-pointer"
          >
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={4}>4x</option>
          </select>
        </div>

        {/* Single Burst / Simulate Requests CTA */}
        <button
          type="button"
          onClick={onSimulateBurst}
          aria-disabled={!hasEdges ? 'true' : undefined}
          className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            !hasEdges ? 'opacity-60' : ''
          } ${
            isSimulating && !isLiveRunning
              ? 'bg-amber-600 text-white border border-amber-500'
              : 'sb-btn-primary'
          }`}
        >
          <Zap className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden xl:inline">
            {isSimulating ? 'SIMULATING...' : 'SIMULATE REQUESTS'}
          </span>
          <span className="xl:hidden">{isSimulating ? 'SIM...' : 'RUN'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleRightSidebar}
          className="hidden md:flex text-[var(--sb-ink-secondary)] hover:text-[var(--sb-ink)] transition-colors p-1.5 rounded-md hover:bg-[var(--sb-surface-elevated)] cursor-pointer shrink-0"
          title="Toggle Property Inspector (])"
        >
          {showRightSidebar ? (
            <PanelRightClose className="w-4 h-4" />
          ) : (
            <PanelRight className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  );
});
