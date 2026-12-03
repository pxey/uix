import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Breakpoint,
  ChangeLogEntry,
  CustomComponentDef,
  DesignBranch,
  DesignTokens,
  Direction,
  ElementState,
  LibraryElementDef,
  LocaleCode,
  PageDocument,
  PluginExtension,
  QuickTemplateDef,
  ReviewComment,
  StudioSkillMode,
  UIElementNode,
  UserRole,
  UxFlowGraph,
  VersionSnapshot,
  WorkspaceMode,
} from './types/builder';
import { THEME_PRESETS } from './engine/tokens';
import {
  cloneNodeWithFreshIds,
  DEFAULT_ANIMATION,
  findNodeById,
  findParentId,
  generateElementId,
  insertNode,
  moveNodeInParent,
  removeNode,
  reparentNode,
  updateNode,
} from './engine/schema';
import { AuditIssue, auditPageUsability, getContrastRatio } from './engine/uxAudit';
import { createDesignBranch, mergeBranchIntoTarget } from './engine/branching';
import {
  BUILTIN_LIBRARY,
  createInitialPages,
  instantiateLibraryElement,
} from './data/library';
import {
  convertNodeToHighFidelity,
  materializeFlowAsPages,
} from './data/templates';
import { useCollaboration } from './hooks/useCollaboration';
import { TopBar } from './components/TopBar';
import { LeftSidebar } from './components/LeftSidebar';
import { CanvasWorkspace } from './components/CanvasWorkspace';
import { RightInspector } from './components/RightInspector';
import { UxFlowView } from './components/UxFlowView';
import { DevHandoffView } from './components/DevHandoffView';
import { UxAuditModal } from './components/UxAuditModal';
import { CommandItem, CommandPalette } from './components/CommandPalette';
import { QuickStartModal } from './components/QuickStartModal';
import { ExportImportModal } from './components/ExportImportModal';

const STORAGE_KEY = 'atelier_ui_workspace_v2';

interface HistoryEntry {
  pages: PageDocument[];
  tokens: DesignTokens;
}

function createInitialFlow(initialPages: PageDocument[]): UxFlowGraph {
  const first = initialPages[0];
  const second = initialPages[1];
  return {
    title: 'Product Discovery & Operations Journey',
    nodes: [
      {
        id: 'flow_entry',
        title: first?.name || 'Landing Showcase',
        kind: 'entry',
        goal: 'Introduce core value proposition and route users to workspace.',
        x: 60,
        y: 80,
        linkedPageId: first?.id,
        primaryComponentTypes: ['navbar', 'heroComposite', 'pricingTable'],
      },
      {
        id: 'flow_console',
        title: second?.name || 'Operations Console',
        kind: 'screen',
        goal: 'Monitor live telemetry, review charts, and trigger operational actions.',
        x: 360,
        y: 80,
        linkedPageId: second?.id,
        primaryComponentTypes: ['metricCard', 'chart', 'table'],
      },
      {
        id: 'flow_confirm',
        title: 'Action Confirmation',
        kind: 'action',
        goal: 'Provide immediate success or error feedback after submission.',
        x: 660,
        y: 80,
        primaryComponentTypes: ['stateAlert', 'button'],
      },
    ],
    edges: [
      {
        id: 'edge_1',
        from: 'flow_entry',
        to: 'flow_console',
        triggerLabel: 'Launch Studio',
      },
      {
        id: 'edge_2',
        from: 'flow_console',
        to: 'flow_confirm',
        triggerLabel: 'Apply Config',
      },
    ],
  };
}

export default function App() {
  const [pages, setPages] = useState<PageDocument[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.pages) && parsed.pages.length > 0) {
          return parsed.pages;
        }
      }
    } catch {
      // ignore storage errors
    }
    return createInitialPages();
  });

  const [tokens, setTokens] = useState<DesignTokens>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.tokens?.colors?.canvas) return parsed.tokens;
      }
    } catch {
      // ignore
    }
    return THEME_PRESETS[0].tokens;
  });

  const [uxFlow, setUxFlow] = useState<UxFlowGraph>(() => createInitialFlow(pages));
  const [activePageId, setActivePageId] = useState<string>(() => pages[0]?.id || 'page_landing');
  const [selectedId, setSelectedId] = useState<string | null>(() => pages[0]?.root.id || null);

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('design');
  const [skillMode, setSkillMode] = useState<StudioSkillMode>('expert');
  const [userRole, setUserRole] = useState<UserRole>('owner');
  const [userName] = useState<string>(
    () => `Designer-${Math.floor(100 + Math.random() * 899)}`
  );

  const [breakpoint, setBreakpoint] = useState<Breakpoint>('desktop');
  const [forcedState, setForcedState] = useState<ElementState>('default');
  const [zoom, setZoom] = useState<number>(1);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [direction, setDirection] = useState<Direction>('ltr');
  const [locale, setLocale] = useState<LocaleCode>('en');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [reviewMode, setReviewMode] = useState<boolean>(false);

  const [customComponents, setCustomComponents] = useState<CustomComponentDef[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.customComponents)) return parsed.customComponents;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [plugins, setPlugins] = useState<PluginExtension[]>([]);
  const [snapshots, setSnapshots] = useState<VersionSnapshot[]>([]);
  const [branches, setBranches] = useState<DesignBranch[]>([]);
  const [comments, setComments] = useState<ReviewComment[]>([]);
  const [changelog, setChangelog] = useState<ChangeLogEntry[]>([
    { id: 'log_init', timestamp: Date.now(), summary: 'Initialized Atelier UI studio' },
  ]);

  const [undoStack, setUndoStack] = useState<HistoryEntry[]>([]);
  const [redoStack, setRedoStack] = useState<HistoryEntry[]>([]);

  const [modalTab, setModalTab] = useState<'export' | 'import' | 'plugins' | 'compare' | null>(
    null
  );
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showQuickStart, setShowQuickStart] = useState(false);

  const activePage = useMemo(
    () => pages.find((p) => p.id === activePageId) || pages[0],
    [pages, activePageId]
  );

  const selectedNode = useMemo(
    () => (selectedId && activePage ? findNodeById(activePage.root, selectedId) : null),
    [activePage, selectedId]
  );

  const auditReport = useMemo(
    () => auditPageUsability(activePage, tokens),
    [activePage, tokens]
  );

  const previewMode = workspaceMode === 'prototype';
  const isViewer = userRole === 'viewer';

  const pagesRef = useRef(pages);
  pagesRef.current = pages;

  const {
    connected: wsConnected,
    collaborators,
    remoteCursors,
    approvalStatus,
    sendCursor,
    broadcastDocument,
    sendComment,
    sendResolveComment,
    sendApprovalStatus,
  } = useCollaboration({
    roomId: 'default-studio',
    userName,
    userRole,
    onRemoteSync: (payload) => {
      if (Array.isArray(payload.pages) && payload.pages.length > 0) {
        setPages(payload.pages);
        const stillExists = payload.pages.some((p) => p.id === activePageId);
        if (!stillExists) {
          setActivePageId(payload.pages[0].id);
          setSelectedId(payload.pages[0].root.id);
        }
      }
      if (payload.tokens?.colors?.canvas) {
        setTokens(payload.tokens);
      }
      if (payload.uxFlow?.nodes) {
        setUxFlow(payload.uxFlow);
      }
    },
    onRemoteCommentsInit: (remoteComments) => {
      setComments(remoteComments);
    },
    onRemoteCommentAdded: (comment) => {
      setComments((prev) =>
        prev.some((c) => c.id === comment.id) ? prev : [comment, ...prev]
      );
    },
    onRemoteCommentResolved: (commentId) => {
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? { ...c, resolved: true } : c))
      );
    },
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ pages, tokens, customComponents })
      );
    } catch {
      // ignore quota errors
    }
  }, [pages, tokens, customComponents]);

  const recordLog = useCallback((summary: string) => {
    setChangelog((prev) => [
      { id: generateElementId('log'), timestamp: Date.now(), summary },
      ...prev.slice(0, 49),
    ]);
  }, []);

  const commitChange = useCallback(
    (
      nextPages: PageDocument[],
      nextTokens: DesignTokens,
      logSummary?: string,
      nextFlow?: UxFlowGraph
    ) => {
      if (isViewer) return;
      setUndoStack((prev) => [...prev.slice(-29), { pages, tokens }]);
      setRedoStack([]);
      setPages(nextPages);
      setTokens(nextTokens);
      if (nextFlow) setUxFlow(nextFlow);
      if (logSummary) recordLog(logSummary);
      broadcastDocument({
        pages: nextPages,
        tokens: nextTokens,
        uxFlow: nextFlow || uxFlow,
      });
    },
    [isViewer, pages, tokens, uxFlow, recordLog, broadcastDocument]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0 || isViewer) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { pages, tokens }]);
    setUndoStack((u) => u.slice(0, -1));
    setPages(prev.pages);
    setTokens(prev.tokens);
    recordLog('Undid last change');
    broadcastDocument({ pages: prev.pages, tokens: prev.tokens });
  }, [undoStack, isViewer, pages, tokens, recordLog, broadcastDocument]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0 || isViewer) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { pages, tokens }]);
    setRedoStack((r) => r.slice(0, -1));
    setPages(next.pages);
    setTokens(next.tokens);
    recordLog('Redid change');
    broadcastDocument({ pages: next.pages, tokens: next.tokens });
  }, [redoStack, isViewer, pages, tokens, recordLog, broadcastDocument]);

  const updateActivePageRoot = useCallback(
    (updater: (root: UIElementNode) => UIElementNode, summary?: string) => {
      if (isViewer) return;
      const nextPages = pages.map((p) =>
        p.id === activePage.id ? { ...p, root: updater(p.root) } : p
      );
      commitChange(nextPages, tokens, summary);
    },
    [isViewer, pages, activePage.id, tokens, commitChange]
  );

  const handleAddLibraryElement = (def: LibraryElementDef, targetParentId?: string) => {
    if (isViewer) return;
    const newNode = instantiateLibraryElement(def);
    let parentId = targetParentId || activePage.root.id;
    if (!targetParentId && selectedNode) {
      const containerTypes = [
        'section',
        'flexRow',
        'grid',
        'heroComposite',
        'bgSolid',
        'bgGradient',
        'bgPattern',
        'bgSvg',
        'bgCanvas',
        'bgVideo',
        'glassPanel',
      ];
      parentId = containerTypes.includes(selectedNode.type)
        ? selectedNode.id
        : findParentId(activePage.root, selectedNode.id) || activePage.root.id;
    }
    updateActivePageRoot(
      (root) => insertNode(root, parentId, newNode),
      `Added ${def.name}`
    );
    setSelectedId(newNode.id);
  };

  const handleDropLibraryElement = (parentId: string, payload: string) => {
    if (isViewer) return;
    try {
      const parsed = JSON.parse(payload);
      const allDefs = [...BUILTIN_LIBRARY, ...plugins.flatMap((p) => p.elements)];
      const def = allDefs[parsed.libraryIndex];
      if (def) {
        handleAddLibraryElement(def, parentId);
      }
    } catch {
      // ignore invalid drag payload
    }
  };

  const handleSaveSelectedAsComponent = () => {
    if (!selectedNode || selectedNode.id === activePage.root.id || isViewer) return;
    const def: CustomComponentDef = {
      id: generateElementId('comp'),
      name: selectedNode.name,
      category: 'custom',
      template: cloneNodeWithFreshIds(selectedNode, true),
      createdAt: Date.now(),
    };
    setCustomComponents((prev) => [def, ...prev]);
    recordLog(`Saved reusable component "${selectedNode.name}"`);
  };

  const handleAddCustomComponent = (comp: CustomComponentDef) => {
    if (isViewer) return;
    const instance = cloneNodeWithFreshIds(comp.template, true);
    instance.sourceComponentId = comp.id;
    updateActivePageRoot(
      (root) => insertNode(root, activePage.root.id, instance),
      `Inserted component "${comp.name}"`
    );
    setSelectedId(instance.id);
  };

  const handleCreateScratchElement = (name: string, type: string, text: string) => {
    if (isViewer) return;
    const node: UIElementNode = {
      id: generateElementId('custom'),
      type,
      name,
      category: 'custom',
      props: { text },
      styles: {
        desktop: {
          default: {
            width: '100%',
            paddingTop: '20px',
            paddingBottom: '20px',
            paddingLeft: '20px',
            paddingRight: '20px',
            backgroundColor: 'var(--tok-bg-surface)',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: 'var(--tok-border)',
            borderRadius: 'var(--tok-radius-md)',
          },
        },
      },
      interactions: [],
      animation: { ...DEFAULT_ANIMATION },
      conditions: [],
      dataBindings: {},
      children: [],
    };
    updateActivePageRoot(
      (root) => insertNode(root, activePage.root.id, node),
      `Created "${name}"`
    );
    setSelectedId(node.id);
  };

  const handleDuplicateNode = (id: string) => {
    if (id === activePage.root.id || isViewer) return;
    const node = findNodeById(activePage.root, id);
    const parentId = findParentId(activePage.root, id);
    if (!node || !parentId) return;
    const clone = cloneNodeWithFreshIds(node);
    updateActivePageRoot(
      (root) => insertNode(root, parentId, clone),
      `Duplicated ${node.name}`
    );
    setSelectedId(clone.id);
  };

  const handleDeleteNode = (id: string) => {
    if (id === activePage.root.id || isViewer) return;
    const node = findNodeById(activePage.root, id);
    updateActivePageRoot(
      (root) => removeNode(root, id),
      `Deleted ${node?.name || 'element'}`
    );
    if (selectedId === id) setSelectedId(activePage.root.id);
  };

  const handleApplyThemePreset = (presetId: string) => {
    if (isViewer) return;
    const preset = THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    commitChange(
      pages,
      JSON.parse(JSON.stringify(preset.tokens)),
      `Applied theme "${preset.name}"`
    );
    setDarkMode(preset.mode === 'dark');
  };

  const handleCreatePageFromNodes = (name: string, nodes: UIElementNode[]): PageDocument => {
    return {
      id: generateElementId('page'),
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      variables: { clicks: '0' },
      root: {
        id: generateElementId('root'),
        type: 'section',
        name: `${name} Root`,
        category: 'layout',
        props: {},
        styles: {
          desktop: {
            default: {
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              width: '100%',
              paddingTop: '28px',
              paddingBottom: '28px',
              paddingLeft: '28px',
              paddingRight: '28px',
              backgroundColor: 'var(--tok-bg-canvas)',
              color: 'var(--tok-text-primary)',
            },
          },
        },
        interactions: [],
        animation: { ...DEFAULT_ANIMATION },
        conditions: [],
        dataBindings: {},
        children: nodes,
      },
    };
  };

  const handleMaterializeCurrentFlow = () => {
    if (isViewer || uxFlow.nodes.length === 0) return;
    const generatedPages = materializeFlowAsPages(uxFlow.nodes);
    const linkedFlow: UxFlowGraph = {
      ...uxFlow,
      nodes: uxFlow.nodes.map((n, idx) => ({
        ...n,
        linkedPageId: generatedPages[idx]?.id,
      })),
    };
    const nextPages = [...pages, ...generatedPages];
    commitChange(nextPages, tokens, `Generated ${generatedPages.length} screen(s) from UX Flow`, linkedFlow);
    if (generatedPages[0]) {
      setActivePageId(generatedPages[0].id);
      setSelectedId(generatedPages[0].root.id);
      setWorkspaceMode('design');
    }
  };

  const handleAutoFixAudit = (issue: AuditIssue) => {
    if (isViewer) return;
    if (issue.autoFixKind === 'fix-contrast') {
      const nextTokens: DesignTokens = JSON.parse(JSON.stringify(tokens));
      if (getContrastRatio(nextTokens.colors.textPrimary, nextTokens.colors.canvas) < 4.5) {
        nextTokens.colors.textPrimary =
          getContrastRatio('#0F172A', nextTokens.colors.canvas) >= 4.5 ? '#0F172A' : '#FFFFFF';
      }
      if (getContrastRatio(nextTokens.colors.accentContrast, nextTokens.colors.accent) < 4.5) {
        nextTokens.colors.accentContrast =
          getContrastRatio('#FFFFFF', nextTokens.colors.accent) >= 4.5 ? '#FFFFFF' : '#0F172A';
      }
      commitChange(pages, nextTokens, 'Auto-fixed WCAG AA color contrast tokens');
      return;
    }

    if (issue.autoFixKind === 'add-aria-labels') {
      const patchAria = (node: UIElementNode): UIElementNode => ({
        ...node,
        props:
          (node.type === 'fab' || node.type === 'iconButton') &&
          !node.props.ariaLabel &&
          !node.props.text
            ? { ...node.props, ariaLabel: node.name || 'Action Button' }
            : node.props,
        children: node.children.map(patchAria),
      });
      updateActivePageRoot(patchAria, 'Auto-fixed missing aria-label attributes');
      return;
    }

    if (issue.autoFixKind === 'add-heading-hierarchy') {
      const h1Def = BUILTIN_LIBRARY.find((d) => d.type === 'heading');
      if (!h1Def) return;
      const h1 = instantiateLibraryElement(h1Def);
      h1.props = { ...h1.props, text: activePage.name, tag: 'h1' };
      updateActivePageRoot(
        (root) => ({ ...root, children: [h1, ...root.children] }),
        'Added H1 landmark heading'
      );
      return;
    }

    if (issue.autoFixKind === 'add-state-feedback') {
      const alertDef = BUILTIN_LIBRARY.find((d) => d.type === 'stateAlert');
      if (!alertDef) return;
      const alertNode = instantiateLibraryElement(alertDef);
      updateActivePageRoot(
        (root) => insertNode(root, root.id, alertNode),
        'Added status feedback alert component'
      );
      return;
    }

    if (issue.autoFixKind === 'fix-button-padding') {
      const fixButtons = (node: UIElementNode): UIElementNode => {
        const nextChildren = node.children.map(fixButtons);
        if (node.type !== 'button' && node.type !== 'iconButton') {
          return { ...node, children: nextChildren };
        }
        return {
          ...node,
          styles: {
            ...node.styles,
            desktop: {
              ...(node.styles.desktop || {}),
              default: {
                ...(node.styles.desktop?.default || {}),
                paddingTop: '10px',
                paddingBottom: '10px',
              },
            },
            mobile: {
              ...(node.styles.mobile || {}),
              default: {
                ...(node.styles.mobile?.default || {}),
                paddingTop: '10px',
                paddingBottom: '10px',
              },
            },
          },
          children: nextChildren,
        };
      };
      updateActivePageRoot(fixButtons, 'Adjusted button vertical padding for mobile touch targets');
    }
  };

  const handleSelectTemplate = (tpl: QuickTemplateDef) => {
    if (isViewer) return;
    const nextPages = tpl.buildPages();
    const mergedPages = [...pages, ...nextPages];
    commitChange(mergedPages, tokens, `Loaded template "${tpl.name}"`);
    if (nextPages[0]) {
      setActivePageId(nextPages[0].id);
      setSelectedId(nextPages[0].root.id);
      setWorkspaceMode('design');
    }
  };

  const handleConvertWireframeToHiFi = () => {
    if (isViewer) return;
    updateActivePageRoot(
      (root) => convertNodeToHighFidelity(root),
      'Converted wireframe placeholders to high-fidelity UI'
    );
  };

  // Global keyboard shortcuts: Undo/Redo & Command Palette (Cmd/Ctrl+K)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((v) => !v);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo]);

  const paletteCommands = useMemo<CommandItem[]>(
    () => [
      {
        id: 'cmd_ux_audit',
        group: 'UX Audit',
        label: 'Run Accessibility & Heuristics Audit',
        hint: `${auditReport.issues.length} issue(s)`,
        action: () => setShowAuditModal(true),
      },
      {
        id: 'cmd_templates',
        group: 'Quick Start',
        label: 'Browse Ready-Made Templates & Wireframes',
        action: () => setShowQuickStart(true),
      },
      {
        id: 'cmd_mode_flow',
        group: 'Workspace',
        label: 'Switch to UX Flow Board',
        action: () => setWorkspaceMode('flow'),
      },
      {
        id: 'cmd_mode_dev',
        group: 'Workspace',
        label: 'Switch to Dev Mode & Handoff',
        action: () => setWorkspaceMode('dev'),
      },
      {
        id: 'cmd_mode_proto',
        group: 'Workspace',
        label: 'Run Interactive Prototype',
        action: () => setWorkspaceMode('prototype'),
      },
      {
        id: 'cmd_export',
        group: 'Export',
        label: 'Export React / HTML / Vue / Design Tokens',
        action: () => setModalTab('export'),
      },
    ],
    [auditReport.issues.length]
  );

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-100 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100">
      <TopBar
        pages={pages}
        activePageId={activePage.id}
        onSelectPage={(id) => {
          setActivePageId(id);
          const nextPage = pages.find((p) => p.id === id);
          setSelectedId(nextPage?.root.id || null);
        }}
        canUndo={undoStack.length > 0 && !isViewer}
        canRedo={redoStack.length > 0 && !isViewer}
        onUndo={handleUndo}
        onRedo={handleRedo}
        workspaceMode={workspaceMode}
        onChangeWorkspaceMode={setWorkspaceMode}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((v) => !v)}
        collaborators={collaborators}
        wsConnected={wsConnected}
        userRole={userRole}
        onChangeUserRole={setUserRole}
        approvalStatus={approvalStatus}
        onChangeApprovalStatus={sendApprovalStatus}
        onOpenCommandPalette={() => setShowCommandPalette(true)}
        onOpenTemplates={() => setShowQuickStart(true)}
        onOpenAudit={() => setShowAuditModal(true)}
        onOpenExport={() => setModalTab('export')}
      />

      {workspaceMode === 'flow' ? (
        <UxFlowView
          flow={uxFlow}
          pages={pages}
          onChangeFlow={(nextFlow) => {
            if (isViewer) return;
            setUxFlow(nextFlow);
            broadcastDocument({ uxFlow: nextFlow });
          }}
          onOpenPageInCanvas={(pid) => {
            setActivePageId(pid);
            const target = pages.find((p) => p.id === pid);
            setSelectedId(target?.root.id || null);
            setWorkspaceMode('design');
          }}
          onMaterializeFlow={handleMaterializeCurrentFlow}
        />
      ) : workspaceMode === 'dev' ? (
        <DevHandoffView
          page={activePage}
          tokens={tokens}
          selectedNode={selectedNode}
          breakpoint={breakpoint}
          onSelectElement={(id) => setSelectedId(id)}
        />
      ) : (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {!previewMode && (
            <LeftSidebar
              locale={locale}
              pages={pages}
              activePage={activePage}
              selectedId={selectedId}
              tokens={tokens}
              customComponents={customComponents}
              plugins={plugins}
              snapshots={snapshots}
              branches={branches}
              userRole={userRole}
              changelog={changelog}
              onSelectElement={(id) => setSelectedId(id)}
              onAddLibraryElement={(def) => handleAddLibraryElement(def)}
              onAddCustomComponent={handleAddCustomComponent}
              onCreateScratchElement={handleCreateScratchElement}
              onToggleVisibility={(id) =>
                updateActivePageRoot(
                  (root) => updateNode(root, id, (n) => ({ ...n, hidden: !n.hidden })),
                  'Toggled layer visibility'
                )
              }
              onToggleLock={(id) =>
                updateActivePageRoot(
                  (root) => updateNode(root, id, (n) => ({ ...n, locked: !n.locked })),
                  'Toggled layer lock'
                )
              }
              onDuplicateNode={handleDuplicateNode}
              onDeleteNode={handleDeleteNode}
              onReparentNode={(nodeId, newParentId) =>
                updateActivePageRoot(
                  (root) => reparentNode(root, nodeId, newParentId),
                  'Moved layer in hierarchy'
                )
              }
              onUpdateTokens={(nextTokens) =>
                commitChange(pages, nextTokens, 'Updated design tokens')
              }
              onApplyThemePreset={handleApplyThemePreset}
              onSelectPage={(id) => {
                setActivePageId(id);
                const nextPage = pages.find((p) => p.id === id);
                setSelectedId(nextPage?.root.id || null);
              }}
              onAddPage={(name) => {
                if (isViewer) return;
                const newPage = handleCreatePageFromNodes(name, []);
                commitChange([...pages, newPage], tokens, `Created screen "${name}"`);
                setActivePageId(newPage.id);
                setSelectedId(newPage.root.id);
              }}
              onDeletePage={(id) => {
                if (pages.length <= 1 || isViewer) return;
                const remaining = pages.filter((p) => p.id !== id);
                commitChange(remaining, tokens, 'Deleted screen');
                if (activePageId === id) {
                  setActivePageId(remaining[0].id);
                  setSelectedId(remaining[0].root.id);
                }
              }}
              onCreateSnapshot={(label) => {
                setSnapshots((prev) => [
                  {
                    id: generateElementId('snap'),
                    label,
                    timestamp: Date.now(),
                    pages: JSON.parse(JSON.stringify(pages)),
                    tokens: JSON.parse(JSON.stringify(tokens)),
                  },
                  ...prev,
                ]);
                recordLog(`Saved snapshot "${label}"`);
              }}
              onRestoreSnapshot={(id) => {
                const snap = snapshots.find((s) => s.id === id);
                if (!snap || isViewer) return;
                commitChange(
                  JSON.parse(JSON.stringify(snap.pages)),
                  JSON.parse(JSON.stringify(snap.tokens)),
                  `Restored snapshot "${snap.label}"`
                );
              }}
              onCreateBranch={(name) => {
                const branch = createDesignBranch(name, pages, tokens);
                setBranches((prev) => [branch, ...prev]);
                recordLog(`Created design branch "${branch.name}"`);
              }}
              onMergeBranch={(branchId) => {
                const branch = branches.find((b) => b.id === branchId);
                if (!branch || isViewer) return;
                const merged = mergeBranchIntoTarget(branch.pages, branch.tokens);
                commitChange(
                  merged.pages,
                  merged.tokens,
                  `Merged branch "${branch.name}" into workspace`
                );
              }}
              onOpenCompareModal={() => setModalTab('compare')}
            />
          )}

          <CanvasWorkspace
            page={activePage}
            tokens={tokens}
            breakpoint={breakpoint}
            onChangeBreakpoint={setBreakpoint}
            zoom={zoom}
            onChangeZoom={setZoom}
            showGrid={showGrid}
            onToggleGrid={() => setShowGrid((v) => !v)}
            direction={direction}
            onToggleDirection={() => setDirection((d) => (d === 'ltr' ? 'rtl' : 'ltr'))}
            locale={locale}
            onToggleLocale={() => {
              const next = locale === 'en' ? 'ar' : 'en';
              setLocale(next);
              setDirection(next === 'ar' ? 'rtl' : 'ltr');
            }}
            previewMode={previewMode}
            reviewMode={reviewMode}
            onToggleReviewMode={() => setReviewMode((v) => !v)}
            skillMode={skillMode}
            onToggleSkillMode={() =>
              setSkillMode((m) => (m === 'expert' ? 'beginner' : 'expert'))
            }
            userRole={userRole}
            selectedId={selectedId}
            forcedState={forcedState}
            variables={activePage.variables}
            comments={comments}
            remoteCursors={remoteCursors}
            auditIssueCount={auditReport.issues.length}
            onCursorMove={(x, y) => sendCursor(x, y, activePage.id)}
            onSelect={(id) => setSelectedId(id)}
            onDropLibraryElement={handleDropLibraryElement}
            onMoveSelected={(dir) => {
              if (!selectedId || isViewer) return;
              updateActivePageRoot(
                (root) => moveNodeInParent(root, selectedId, dir),
                `Moved layer ${dir}`
              );
            }}
            onDuplicateSelected={() => selectedId && handleDuplicateNode(selectedId)}
            onDeleteSelected={() => selectedId && handleDeleteNode(selectedId)}
            onSaveSelectedAsComponent={handleSaveSelectedAsComponent}
            onConvertWireframeToHiFi={handleConvertWireframeToHiFi}
            onOpenAuditDrawer={() => setShowAuditModal(true)}
            onSetVariable={(key, value) => {
              setPages((prev) =>
                prev.map((p) =>
                  p.id === activePage.id
                    ? { ...p, variables: { ...p.variables, [key]: value } }
                    : p
                )
              );
            }}
            onAddComment={(elementId, text) => {
              const newComment: ReviewComment = {
                id: generateElementId('cmt'),
                elementId,
                pageId: activePage.id,
                author: userName,
                text,
                timestamp: Date.now(),
                resolved: false,
              };
              setComments((prev) => [newComment, ...prev]);
              sendComment(newComment);
            }}
            onResolveComment={(commentId) => {
              setComments((prev) =>
                prev.map((c) => (c.id === commentId ? { ...c, resolved: true } : c))
              );
              sendResolveComment(commentId);
            }}
          />

          {!previewMode && (
            <RightInspector
              locale={locale}
              page={activePage}
              tokens={tokens}
              selectedNode={selectedNode}
              breakpoint={breakpoint}
              forcedState={forcedState}
              skillMode={skillMode}
              userRole={userRole}
              onChangeForcedState={setForcedState}
              onUpdateNode={(id, updater) =>
                updateActivePageRoot((root) => updateNode(root, id, updater))
              }
              onUpdateVariables={(vars) => {
                if (isViewer) return;
                const nextPages = pages.map((p) =>
                  p.id === activePage.id ? { ...p, variables: vars } : p
                );
                commitChange(nextPages, tokens, 'Updated state variables');
              }}
            />
          )}
        </div>
      )}

      {showAuditModal && (
        <UxAuditModal
          page={activePage}
          tokens={tokens}
          onClose={() => setShowAuditModal(false)}
          onAutoFixAudit={handleAutoFixAudit}
        />
      )}

      {showCommandPalette && (
        <CommandPalette
          pages={pages}
          onClose={() => setShowCommandPalette(false)}
          onAddElement={(def) => handleAddLibraryElement(def)}
          onSelectPage={(id) => {
            setActivePageId(id);
            const nextPage = pages.find((p) => p.id === id);
            setSelectedId(nextPage?.root.id || null);
            setWorkspaceMode('design');
          }}
          extraCommands={paletteCommands}
        />
      )}

      {showQuickStart && (
        <QuickStartModal
          onClose={() => setShowQuickStart(false)}
          onSelectTemplate={handleSelectTemplate}
        />
      )}

      {modalTab && (
        <ExportImportModal
          initialTab={modalTab}
          page={activePage}
          tokens={tokens}
          plugins={plugins}
          snapshots={snapshots}
          onClose={() => setModalTab(null)}
          onImportPageSchema={(imported) => {
            if (isViewer) return;
            const nextId = generateElementId('page');
            const doc: PageDocument = {
              ...imported,
              id: nextId,
              variables: imported.variables || {},
            };
            commitChange([...pages, doc], tokens, `Imported screen "${doc.name}"`);
            setActivePageId(nextId);
            setSelectedId(doc.root.id);
          }}
          onRegisterPlugin={(plugin) => {
            setPlugins((prev) => [...prev.filter((p) => p.id !== plugin.id), plugin]);
            recordLog(`Registered plugin "${plugin.name}"`);
          }}
          onRestoreSnapshot={(id) => {
            const snap = snapshots.find((s) => s.id === id);
            if (!snap || isViewer) return;
            commitChange(
              JSON.parse(JSON.stringify(snap.pages)),
              JSON.parse(JSON.stringify(snap.tokens)),
              `Restored snapshot "${snap.label}"`
            );
          }}
        />
      )}
    </div>
  );
}
