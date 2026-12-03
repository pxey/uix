import React, { useMemo, useState } from 'react';
import {
  Box,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  GitBranch,
  GitMerge,
  History,
  Layers,
  Lock,
  Palette,
  Plus,
  Search,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  ChangeLogEntry,
  CustomComponentDef,
  DesignBranch,
  DesignTokens,
  ElementCategory,
  LibraryElementDef,
  LocaleCode,
  PageDocument,
  PluginExtension,
  UIElementNode,
  UserRole,
  VersionSnapshot,
} from '../types/builder';
import { BUILTIN_LIBRARY, ELEMENT_CATEGORIES } from '../data/library';
import { THEME_PRESETS } from '../engine/tokens';
import { STUDIO_COPY } from '../data/i18n';
import { countNodes } from '../engine/schema';
import { computeBranchDiff } from '../engine/branching';

interface LeftSidebarProps {
  locale: LocaleCode;
  pages: PageDocument[];
  activePage: PageDocument;
  selectedId: string | null;
  tokens: DesignTokens;
  customComponents: CustomComponentDef[];
  plugins: PluginExtension[];
  snapshots: VersionSnapshot[];
  branches: DesignBranch[];
  userRole: UserRole;
  changelog: ChangeLogEntry[];
  onSelectElement: (id: string) => void;
  onAddLibraryElement: (def: LibraryElementDef) => void;
  onAddCustomComponent: (comp: CustomComponentDef) => void;
  onCreateScratchElement: (name: string, type: string, text: string) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onDuplicateNode: (id: string) => void;
  onDeleteNode: (id: string) => void;
  onReparentNode: (nodeId: string, newParentId: string) => void;
  onUpdateTokens: (tokens: DesignTokens) => void;
  onApplyThemePreset: (presetId: string) => void;
  onSelectPage: (id: string) => void;
  onAddPage: (name: string) => void;
  onDeletePage: (id: string) => void;
  onCreateSnapshot: (label: string) => void;
  onRestoreSnapshot: (id: string) => void;
  onCreateBranch: (name: string) => void;
  onMergeBranch: (id: string) => void;
  onOpenCompareModal: () => void;
}

type LeftTab = 'elements' | 'layers' | 'tokens' | 'pages';

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  locale,
  pages,
  activePage,
  selectedId,
  tokens,
  customComponents,
  plugins,
  snapshots,
  branches,
  userRole,
  changelog,
  onSelectElement,
  onAddLibraryElement,
  onAddCustomComponent,
  onCreateScratchElement,
  onToggleVisibility,
  onToggleLock,
  onDuplicateNode,
  onDeleteNode,
  onReparentNode,
  onUpdateTokens,
  onApplyThemePreset,
  onSelectPage,
  onAddPage,
  onDeletePage,
  onCreateSnapshot,
  onRestoreSnapshot,
  onCreateBranch,
  onMergeBranch,
  onOpenCompareModal,
}) => {
  const [tab, setTab] = useState<LeftTab>('elements');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ElementCategory | 'all'>('all');
  const [expandedLayers, setExpandedLayers] = useState<Record<string, boolean>>({
    [activePage.root.id]: true,
  });
  const [newPageName, setNewPageName] = useState('');
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [branchName, setBranchName] = useState('');
  const [showScratchForm, setShowScratchForm] = useState(false);
  const [scratchName, setScratchName] = useState('Custom Block');
  const [scratchText, setScratchText] = useState('Built from scratch');
  const isViewer = userRole === 'viewer';

  const t = STUDIO_COPY[locale];

  const allLibraryDefs = useMemo(() => {
    const pluginDefs = plugins.flatMap((p) => p.elements);
    return [...BUILTIN_LIBRARY, ...pluginDefs];
  }, [plugins]);

  const filteredDefs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allLibraryDefs.filter((def) => {
      const catMatch = category === 'all' || def.category === category;
      const qMatch =
        !q ||
        def.name.toLowerCase().includes(q) ||
        def.description.toLowerCase().includes(q) ||
        def.category.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [allLibraryDefs, category, search]);

  const renderLayerNode = (node: UIElementNode, depth = 0) => {
    const isRoot = node.id === activePage.root.id;
    const isSelected = selectedId === node.id;
    const hasChildren = node.children.length > 0;
    const isExpanded = expandedLayers[node.id] ?? depth < 2;

    return (
      <div key={node.id}>
        <div
          draggable={!isRoot}
          onDragStart={(e) => e.dataTransfer.setData('application/atelier-layer', node.id)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const draggedId = e.dataTransfer.getData('application/atelier-layer');
            if (draggedId && draggedId !== node.id) {
              onReparentNode(draggedId, node.id);
            }
          }}
          className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded text-xs cursor-pointer group ${
            isSelected
              ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-medium'
              : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800/70'
          }`}
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
          onClick={() => onSelectElement(node.id)}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {hasChildren ? (
              <button
                type="button"
                aria-label={`Toggle ${node.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setExpandedLayers((prev) => ({ ...prev, [node.id]: !isExpanded }));
                }}
                className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-zinc-700"
              >
                {isExpanded ? (
                  <ChevronDown className="w-3 h-3" />
                ) : (
                  <ChevronRight className="w-3 h-3" />
                )}
              </button>
            ) : (
              <span className="w-4 shrink-0" />
            )}
            <span className="truncate">{node.name}</span>
          </div>

          {!isRoot && (
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <button
                type="button"
                aria-label={`Toggle visibility of ${node.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleVisibility(node.id);
                }}
                className="p-1 rounded hover:bg-slate-200 dark:hover:bg-zinc-700"
              >
                {node.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              </button>
              <button
                type="button"
                aria-label={`Toggle lock of ${node.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleLock(node.id);
                }}
                className="p-1 rounded hover:bg-slate-200 dark:hover:bg-zinc-700"
              >
                {node.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              </button>
              <button
                type="button"
                aria-label={`Duplicate ${node.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicateNode(node.id);
                }}
                className="p-1 rounded hover:bg-slate-200 dark:hover:bg-zinc-700"
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                type="button"
                aria-label={`Delete ${node.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteNode(node.id);
                }}
                className="p-1 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
        {hasChildren && isExpanded && node.children.map((child) => renderLayerNode(child, depth + 1))}
      </div>
    );
  };

  return (
    <aside className="w-72 border-r border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col shrink-0 overflow-hidden">
      {/* Left Navigation Tabs */}
      <div
        className="grid grid-cols-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40"
        role="tablist"
      >
        {(
          [
            { id: 'elements', label: t.elements, icon: Box },
            { id: 'layers', label: t.layers, icon: Layers },
            { id: 'tokens', label: t.tokens, icon: Palette },
            { id: 'pages', label: t.pages, icon: History },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`py-2.5 px-1 flex flex-col items-center gap-1 text-[11px] font-medium border-b-2 transition-colors whitespace-nowrap ${
                active
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-zinc-900'
                  : 'border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Panel Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === 'elements' && (
          <>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchLibrary}
                aria-label="Search Elements Library"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800/70 text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="sr-only" htmlFor="category-filter">
                Filter by category
              </label>
              <select
                id="category-filter"
                value={category}
                onChange={(e) => setCategory(e.target.value as ElementCategory | 'all')}
                className="flex-1 text-xs rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-1.5 text-slate-800 dark:text-zinc-200"
              >
                {ELEMENT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowScratchForm((v) => !v)}
                className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
            </div>

            {showScratchForm && (
              <div className="p-2.5 rounded-md border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/20 space-y-2">
                <div className="text-[11px] font-semibold text-slate-800 dark:text-zinc-200">
                  Create Element from Scratch
                </div>
                <input
                  type="text"
                  value={scratchName}
                  onChange={(e) => setScratchName(e.target.value)}
                  placeholder="Element name"
                  className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                />
                <input
                  type="text"
                  value={scratchText}
                  onChange={(e) => setScratchText(e.target.value)}
                  placeholder="Initial content"
                  className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    onCreateScratchElement(scratchName || 'Custom Element', 'section', scratchText);
                    setShowScratchForm(false);
                  }}
                  className="w-full py-1.5 rounded bg-blue-600 text-white text-xs font-medium"
                >
                  Insert onto Canvas
                </button>
              </div>
            )}

            {customComponents.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                  Saved Components ({customComponents.length})
                </div>
                {customComponents.map((comp) => (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => onAddCustomComponent(comp)}
                    className="w-full text-left p-2 rounded-md border border-blue-200 dark:border-blue-900/60 bg-blue-50/30 dark:bg-blue-950/20 hover:border-blue-400 transition-colors"
                  >
                    <div className="text-xs font-medium text-slate-900 dark:text-zinc-100">
                      {comp.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                      Reusable Custom Component
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                Library ({filteredDefs.length}) · Drag or click to add
              </div>
              {filteredDefs.map((def, idx) => (
                <button
                  key={`${def.type}_${idx}`}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(
                      'application/atelier-element',
                      JSON.stringify({ libraryIndex: allLibraryDefs.indexOf(def) })
                    );
                  }}
                  onClick={() => onAddLibraryElement(def)}
                  className="w-full text-left p-2.5 rounded-md border border-slate-200 dark:border-zinc-800 hover:border-blue-500 dark:hover:border-blue-500 hover:bg-slate-50 dark:hover:bg-zinc-800/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-900 dark:text-zinc-100 truncate">
                      {def.name}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 shrink-0">
                      {def.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 line-clamp-1 m-0">
                    {def.description}
                  </p>
                </button>
              ))}
            </div>
          </>
        )}

        {tab === 'layers' && (
          <div className="space-y-2" data-testid="layer-tree">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
              <span>Hierarchy ({countNodes(activePage.root)} nodes)</span>
              <span>Drag to reparent</span>
            </div>
            <div className="space-y-0.5">{renderLayerNode(activePage.root)}</div>
          </div>
        )}

        {tab === 'tokens' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                Theme Presets
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {THEME_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onApplyThemePreset(preset.id)}
                    className="p-2 rounded border border-slate-200 dark:border-zinc-700 text-left hover:border-blue-500 transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm border border-slate-300 shrink-0"
                        style={{ backgroundColor: preset.tokens.colors.canvas }}
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: preset.tokens.colors.accent }}
                      />
                      <span className="text-[11px] font-medium truncate">{preset.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-zinc-800">
              <div className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                Color Tokens
              </div>
              {(
                [
                  ['canvas', 'Canvas'],
                  ['surface', 'Surface'],
                  ['textPrimary', 'Primary Text'],
                  ['textSecondary', 'Secondary Text'],
                  ['accent', 'Accent'],
                  ['border', 'Border'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 dark:text-zinc-400">{label}</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      aria-label={`${label} token color`}
                      value={tokens.colors[key]}
                      onChange={(e) =>
                        onUpdateTokens({
                          ...tokens,
                          colors: { ...tokens.colors, [key]: e.target.value },
                        })
                      }
                      className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                    />
                    <span className="font-mono text-[11px] w-16 text-right">
                      {tokens.colors[key]}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-zinc-800">
              <div className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                Radii & Motion Tokens
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-500">Radius MD</span>
                  <input
                    type="text"
                    value={tokens.radii.md}
                    onChange={(e) =>
                      onUpdateTokens({
                        ...tokens,
                        radii: { ...tokens.radii, md: e.target.value },
                      })
                    }
                    className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-500">Motion Normal</span>
                  <input
                    type="text"
                    value={tokens.motion.normal}
                    onChange={(e) =>
                      onUpdateTokens({
                        ...tokens,
                        motion: { ...tokens.motion, normal: e.target.value },
                      })
                    }
                    className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-xs"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {tab === 'pages' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                Screens & Pages ({pages.length})
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newPageName}
                  onChange={(e) => setNewPageName(e.target.value)}
                  placeholder="New screen name..."
                  className="flex-1 px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-zinc-700 bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newPageName.trim()) return;
                    onAddPage(newPageName.trim());
                    setNewPageName('');
                  }}
                  aria-label="Create Screen"
                  className="px-2.5 py-1.5 rounded bg-blue-600 text-white text-xs font-medium flex items-center gap-1"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-1">
                {pages.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded text-xs cursor-pointer ${
                      p.id === activePage.id
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-medium'
                        : 'hover:bg-slate-100 dark:hover:bg-zinc-800'
                    }`}
                    onClick={() => onSelectPage(p.id)}
                  >
                    <span className="truncate">{p.name}</span>
                    {pages.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Delete page ${p.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeletePage(p.id);
                        }}
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                  Version Snapshots
                </span>
                {snapshots.length > 0 && (
                  <button
                    type="button"
                    onClick={onOpenCompareModal}
                    className="text-[11px] text-blue-600 hover:underline"
                  >
                    Compare
                  </button>
                )}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={snapshotLabel}
                  onChange={(e) => setSnapshotLabel(e.target.value)}
                  placeholder="Snapshot label..."
                  className="flex-1 px-2 py-1 text-xs rounded border border-slate-200 dark:border-zinc-700 bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => {
                    onCreateSnapshot(snapshotLabel.trim() || `v${snapshots.length + 1}.0`);
                    setSnapshotLabel('');
                  }}
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-zinc-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  Save
                </button>
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between px-2 py-1.5 rounded border border-slate-200 dark:border-zinc-800 text-xs"
                  >
                    <span className="truncate font-medium">{snap.label}</span>
                    <button
                      type="button"
                      disabled={isViewer}
                      onClick={() => onRestoreSnapshot(snap.id)}
                      className="text-[11px] text-blue-600 hover:underline disabled:opacity-40"
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Design Branches & Merge */}
            <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-zinc-800">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                <GitBranch className="w-3.5 h-3.5 text-blue-600" />
                <span>Design Branches & Merge ({branches.length})</span>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  placeholder="feature/pricing-v2..."
                  aria-label="New branch name"
                  className="flex-1 px-2 py-1 text-xs rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono"
                />
                <button
                  type="button"
                  disabled={isViewer}
                  onClick={() => {
                    onCreateBranch(branchName.trim() || `branch-${branches.length + 1}`);
                    setBranchName('');
                  }}
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-zinc-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-40"
                >
                  Branch
                </button>
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {branches.length === 0 ? (
                  <p className="text-[11px] text-slate-500 m-0">
                    Create a branch checkpoint before major design experiments.
                  </p>
                ) : (
                  branches.map((br) => {
                    const diff = computeBranchDiff(pages, tokens, br);
                    const totalChanges =
                      diff.addedPages.length +
                      diff.removedPages.length +
                      diff.modifiedPages.length +
                      diff.tokenChanges.length;
                    return (
                      <div
                        key={br.id}
                        className="p-2 rounded border border-slate-200 dark:border-zinc-800 space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-medium truncate text-[11px]">
                            {br.name}
                          </span>
                          <button
                            type="button"
                            disabled={isViewer}
                            onClick={() => onMergeBranch(br.id)}
                            className="text-[11px] text-blue-600 hover:underline flex items-center gap-0.5 shrink-0 disabled:opacity-40"
                          >
                            <GitMerge className="w-3 h-3" />
                            <span>Merge</span>
                          </button>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {totalChanges === 0
                            ? 'Matches current workspace'
                            : `${diff.modifiedPages.length} screen(s), ${diff.tokenChanges.length} token diff(s)`}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="space-y-1.5 pt-3 border-t border-slate-200 dark:border-zinc-800">
              <div className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                Change Log
              </div>
              <div className="space-y-1 max-h-36 overflow-y-auto">
                {changelog.slice(0, 12).map((entry) => (
                  <div key={entry.id} className="text-[11px] text-slate-500 dark:text-zinc-400">
                    <span className="font-mono">
                      {new Date(entry.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span>{entry.summary}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
