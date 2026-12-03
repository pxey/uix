import React from 'react';
import {
  Code2,
  Command,
  GitBranch,
  Layers,
  Moon,
  PenTool,
  Play,
  Redo2,
  ShieldCheck,
  Sun,
  Terminal,
  Undo2,
  Users,
} from 'lucide-react';
import {
  ApprovalStatus,
  CollaboratorInfo,
  PageDocument,
  UserRole,
  WorkspaceMode,
} from '../types/builder';

interface TopBarProps {
  pages: PageDocument[];
  activePageId: string;
  onSelectPage: (id: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  workspaceMode: WorkspaceMode;
  onChangeWorkspaceMode: (mode: WorkspaceMode) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  collaborators: CollaboratorInfo[];
  wsConnected: boolean;
  userRole: UserRole;
  onChangeUserRole: (role: UserRole) => void;
  approvalStatus: ApprovalStatus;
  onChangeApprovalStatus: (status: ApprovalStatus) => void;
  onOpenCommandPalette: () => void;
  onOpenTemplates: () => void;
  onOpenAudit: () => void;
  onOpenExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  pages,
  activePageId,
  onSelectPage,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  workspaceMode,
  onChangeWorkspaceMode,
  darkMode,
  onToggleDarkMode,
  collaborators,
  wsConnected,
  userRole,
  onChangeUserRole,
  approvalStatus,
  onChangeApprovalStatus,
  onOpenCommandPalette,
  onOpenTemplates,
  onOpenAudit,
  onOpenExport,
}) => {
  return (
    <header className="h-12 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 flex items-center justify-between gap-3 shrink-0 z-30">
      {/* Zone 1: Brand, Screen Selector, Undo/Redo & Mode Switcher */}
      <div className="flex items-center gap-2.5 min-w-0 shrink-0">
        <span className="font-display font-bold text-sm tracking-tight text-slate-900 dark:text-zinc-100 whitespace-nowrap shrink-0">
          Atelier UI
        </span>
        <span className="h-4 w-px bg-slate-200 dark:bg-zinc-700" aria-hidden="true" />

        <label className="sr-only" htmlFor="page-selector">
          Active Screen
        </label>
        <select
          id="page-selector"
          value={activePageId}
          onChange={(e) => onSelectPage(e.target.value)}
          className="text-xs font-medium bg-slate-100 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700 rounded-md px-2 py-1 max-w-[185px] truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          {pages.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-md text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-35 disabled:pointer-events-none"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            className="p-1.5 rounded-md text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-35 disabled:pointer-events-none"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <span className="h-4 w-px bg-slate-200 dark:bg-zinc-700" aria-hidden="true" />

        {/* Core Workspace Mode Tabs */}
        <div
          className="flex items-center bg-slate-100 dark:bg-zinc-800 p-0.5 rounded-md border border-slate-200 dark:border-zinc-700"
          role="tablist"
          aria-label="Studio Workspace Mode"
        >
          {(
            [
              { id: 'design', label: 'Design', icon: PenTool },
              { id: 'flow', label: 'UX Flow', icon: GitBranch },
              { id: 'dev', label: 'Dev Mode', icon: Terminal },
              { id: 'prototype', label: 'Prototype', icon: Play },
            ] as const
          ).map((m) => {
            const Icon = m.icon;
            const active = workspaceMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeWorkspaceMode(m.id)}
                className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Zone 2: Quick Speed Tools (Command Palette, Templates, UX Audit) */}
      <div className="hidden lg:flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Open Command Palette"
          className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-zinc-700 text-xs text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Command className="w-3.5 h-3.5" />
          <span>Search</span>
          <span className="font-mono text-[10px] opacity-70">⌘K</span>
        </button>

        <button
          type="button"
          onClick={onOpenTemplates}
          className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Templates</span>
        </button>

        <button
          type="button"
          onClick={onOpenAudit}
          className="px-3 py-1 rounded-md bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>UX Audit</span>
        </button>
      </div>

      {/* Zone 3: Collaboration, Permissions, Approval, Theme & Export */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          className="hidden xl:flex items-center gap-1.5 px-2 py-1 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800/60 text-xs"
          title={wsConnected ? 'Live multiplayer connected' : 'Connecting room...'}
        >
          <Users className="w-3.5 h-3.5 text-slate-500" />
          <span className="font-mono tabular-nums text-[11px]">
            {Math.max(1, collaborators.length)}
          </span>
          <label className="sr-only" htmlFor="role-select">
            Collaborator Role
          </label>
          <select
            id="role-select"
            value={userRole}
            onChange={(e) => onChangeUserRole(e.target.value as UserRole)}
            className="bg-transparent text-[11px] font-medium text-slate-700 dark:text-zinc-200 focus:outline-none"
          >
            <option value="owner">Owner</option>
            <option value="editor">Editor</option>
            <option value="reviewer">Reviewer</option>
            <option value="viewer">Viewer</option>
          </select>
        </div>

        <label className="sr-only" htmlFor="approval-status">
          Review Approval Status
        </label>
        <select
          id="approval-status"
          value={approvalStatus}
          onChange={(e) => onChangeApprovalStatus(e.target.value as ApprovalStatus)}
          className="hidden sm:block px-2 py-1 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[11px] font-medium text-slate-700 dark:text-zinc-200 whitespace-nowrap shrink-0"
        >
          <option value="draft">Status: Draft</option>
          <option value="in_review">Status: In Review</option>
          <option value="approved">Status: Approved</option>
          <option value="changes_requested">Changes Requested</option>
        </select>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label="Toggle Studio Theme"
          title="Toggle Studio Light / Dark"
          className="p-1.5 rounded-md border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
        >
          {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="px-3 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};
