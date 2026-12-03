import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  Copy,
  Grid,
  Hand,
  Languages,
  MessageSquare,
  MessageSquarePlus,
  Monitor,
  MousePointer2,
  Play,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  Breakpoint,
  DesignTokens,
  Direction,
  ElementState,
  LocaleCode,
  PageDocument,
  ReviewComment,
  StudioSkillMode,
  UserRole,
} from '../types/builder';
import { tokensToCssVars } from '../engine/tokens';
import { ElementRenderer } from './ElementRenderer';
import { STUDIO_COPY } from '../data/i18n';

interface CanvasWorkspaceProps {
  page: PageDocument;
  tokens: DesignTokens;
  breakpoint: Breakpoint;
  onChangeBreakpoint: (bp: Breakpoint) => void;
  zoom: number;
  onChangeZoom: (z: number) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  direction: Direction;
  onToggleDirection: () => void;
  locale: LocaleCode;
  onToggleLocale: () => void;
  previewMode: boolean;
  reviewMode: boolean;
  onToggleReviewMode: () => void;
  skillMode: StudioSkillMode;
  onToggleSkillMode: () => void;
  userRole: UserRole;
  selectedId: string | null;
  forcedState: ElementState;
  variables: Record<string, string>;
  comments: ReviewComment[];
  remoteCursors: Record<string, { name: string; color: string; x: number; y: number }>;
  auditIssueCount: number;
  onCursorMove: (x: number, y: number) => void;
  onSelect: (id: string | null) => void;
  onDropLibraryElement: (parentId: string, payload: string) => void;
  onMoveSelected: (dir: 'up' | 'down') => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onSaveSelectedAsComponent: () => void;
  onConvertWireframeToHiFi: () => void;
  onOpenAuditDrawer: () => void;
  onSetVariable: (key: string, value: string) => void;
  onAddComment: (elementId: string, text: string) => void;
  onResolveComment: (commentId: string) => void;
}

export const CanvasWorkspace: React.FC<CanvasWorkspaceProps> = ({
  page,
  tokens,
  breakpoint,
  onChangeBreakpoint,
  zoom,
  onChangeZoom,
  showGrid,
  onToggleGrid,
  direction,
  onToggleDirection,
  locale,
  onToggleLocale,
  previewMode,
  reviewMode,
  onToggleReviewMode,
  skillMode,
  onToggleSkillMode,
  userRole,
  selectedId,
  forcedState,
  variables,
  comments,
  remoteCursors,
  auditIssueCount,
  onCursorMove,
  onSelect,
  onDropLibraryElement,
  onMoveSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onSaveSelectedAsComponent,
  onConvertWireframeToHiFi,
  onOpenAuditDrawer,
  onSetVariable,
  onAddComment,
  onResolveComment,
}) => {
  const [animSeed, setAnimSeed] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [panTool, setPanTool] = useState(false);
  const [spacePressed, setSpacePressed] = useState(false);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const dragOriginRef = useRef<{ mx: number; my: number; px: number; py: number } | null>(null);
  const canvasAreaRef = useRef<HTMLElement | null>(null);

  const t = STUDIO_COPY[locale];

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        setSpacePressed(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const isPanningActive = panTool || spacePressed;

  const frameWidth =
    breakpoint === 'desktop' ? '100%' : breakpoint === 'tablet' ? '768px' : '390px';
  const cssVars = tokensToCssVars(tokens);
  const isViewer = userRole === 'viewer';
  const canModifySelection = Boolean(
    selectedId && selectedId !== page.root.id && !previewMode && !isViewer
  );

  const handleLogEvent = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2400);
  };

  const pageComments = comments.filter((c) => c.pageId === page.id);
  const unresolvedCount = pageComments.filter((c) => !c.resolved).length;

  return (
    <main
      ref={canvasAreaRef}
      className={`flex-1 relative overflow-auto studio-dot-grid flex flex-col items-center p-5 ${
        isPanningActive ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
      onMouseMove={(e) => {
        if (canvasAreaRef.current) {
          const rect = canvasAreaRef.current.getBoundingClientRect();
          onCursorMove(
            Math.round(e.clientX - rect.left),
            Math.round(e.clientY - rect.top)
          );
        }
        if (dragOriginRef.current) {
          const dx = e.clientX - dragOriginRef.current.mx;
          const dy = e.clientY - dragOriginRef.current.my;
          setPanOffset({
            x: dragOriginRef.current.px + dx,
            y: dragOriginRef.current.py + dy,
          });
        }
      }}
      onMouseDown={(e) => {
        if (isPanningActive || e.button === 1) {
          e.preventDefault();
          dragOriginRef.current = {
            mx: e.clientX,
            my: e.clientY,
            px: panOffset.x,
            py: panOffset.y,
          };
        }
      }}
      onMouseUp={() => {
        dragOriginRef.current = null;
      }}
      onClick={() => !previewMode && !isPanningActive && onSelect(page.root.id)}
    >
      {/* Infinite Canvas & Viewport Control Toolbar */}
      <div
        className="mb-4 flex flex-wrap items-center justify-center gap-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg px-2 py-1 shadow-xs z-20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pan vs Select Tool */}
        <div className="flex items-center bg-slate-100 dark:bg-zinc-800 p-0.5 rounded">
          <button
            type="button"
            onClick={() => setPanTool(false)}
            aria-label="Select Tool"
            title="Select Tool"
            className={`p-1 rounded ${!panTool ? 'bg-white dark:bg-zinc-900 shadow-xs text-blue-600' : 'text-slate-500'}`}
          >
            <MousePointer2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPanTool(true)}
            aria-label="Pan Infinite Canvas"
            title="Pan Infinite Canvas (or hold Space)"
            className={`p-1 rounded ${panTool ? 'bg-white dark:bg-zinc-900 shadow-xs text-blue-600' : 'text-slate-500'}`}
          >
            <Hand className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Breakpoints */}
        <div
          className="flex items-center bg-slate-100 dark:bg-zinc-800 p-0.5 rounded"
          role="group"
          aria-label="Responsive Breakpoint"
        >
          <button
            type="button"
            onClick={() => onChangeBreakpoint('desktop')}
            aria-label="Desktop Breakpoint"
            className={`p-1 rounded ${breakpoint === 'desktop' ? 'bg-white dark:bg-zinc-900 shadow-xs' : 'text-slate-500'}`}
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeBreakpoint('tablet')}
            aria-label="Tablet Breakpoint"
            className={`p-1 rounded ${breakpoint === 'tablet' ? 'bg-white dark:bg-zinc-900 shadow-xs' : 'text-slate-500'}`}
          >
            <Tablet className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeBreakpoint('mobile')}
            aria-label="Mobile Breakpoint"
            className={`p-1 rounded ${breakpoint === 'mobile' ? 'bg-white dark:bg-zinc-900 shadow-xs' : 'text-slate-500'}`}
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>

        <select
          aria-label="Canvas Zoom"
          value={zoom}
          onChange={(e) => onChangeZoom(Number(e.target.value))}
          className="text-[11px] font-mono tabular-nums bg-slate-100 dark:bg-zinc-800 rounded px-1.5 py-0.5 border border-slate-200 dark:border-zinc-700"
        >
          <option value={0.5}>50%</option>
          <option value={0.75}>75%</option>
          <option value={0.9}>90%</option>
          <option value={1}>100%</option>
          <option value={1.25}>125%</option>
        </select>

        {(panOffset.x !== 0 || panOffset.y !== 0 || zoom !== 1) && (
          <button
            type="button"
            onClick={() => {
              setPanOffset({ x: 0, y: 0 });
              onChangeZoom(1);
            }}
            aria-label="Reset canvas pan and zoom"
            title="Reset Canvas View"
            className="p-1 rounded text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleGrid}
          aria-pressed={showGrid}
          aria-label="Toggle Alignment Grid"
          className={`p-1 rounded border text-xs ${
            showGrid
              ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 text-blue-700 dark:text-blue-300'
              : 'border-transparent text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800'
          }`}
        >
          <Grid className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleDirection}
          aria-label={`Toggle text direction, current ${direction.toUpperCase()}`}
          className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-zinc-700 text-[10px] font-mono font-medium whitespace-nowrap"
        >
          {direction.toUpperCase()}
        </button>

        <button
          type="button"
          onClick={onToggleLocale}
          aria-label="Switch Studio Language"
          className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-zinc-700 text-[10px] font-medium flex items-center gap-1 whitespace-nowrap"
        >
          <Languages className="w-3 h-3" />
          <span>{locale.toUpperCase()}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSkillMode}
          className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-zinc-700 text-[10px] font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 whitespace-nowrap"
        >
          {skillMode === 'expert' ? 'Expert' : 'Guided'}
        </button>

        <button
          type="button"
          onClick={onOpenAuditDrawer}
          className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-zinc-700 text-[11px] font-medium flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-zinc-800 whitespace-nowrap"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span className="tabular-nums">Audit ({auditIssueCount})</span>
        </button>

        <button
          type="button"
          onClick={onConvertWireframeToHiFi}
          title="Upgrade wireframe skeleton blocks to high-fidelity UI"
          className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-zinc-700 text-[11px] font-medium flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-zinc-800 whitespace-nowrap"
        >
          <Wand2 className="w-3 h-3 text-blue-600" />
          <span>To Hi-Fi</span>
        </button>

        <button
          type="button"
          onClick={onToggleReviewMode}
          aria-pressed={reviewMode}
          aria-label={`Review comments (${unresolvedCount} open)`}
          className={`px-1.5 py-0.5 rounded border text-[11px] flex items-center gap-1 whitespace-nowrap ${
            reviewMode
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-800 dark:text-amber-300'
              : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300'
          }`}
        >
          <MessageSquare className="w-3 h-3" />
          <span className="tabular-nums">{unresolvedCount}</span>
        </button>

        <button
          type="button"
          onClick={() => setAnimSeed((s) => s + 1)}
          className="px-1.5 py-0.5 rounded text-[11px] font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center gap-1 whitespace-nowrap"
        >
          <Play className="w-3 h-3" />
          <span>Motion</span>
        </button>

        {canModifySelection && (
          <>
            <span className="h-3.5 w-px bg-slate-200 dark:bg-zinc-700" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onMoveSelected('up')}
              aria-label="Move layer up"
              className="p-1 rounded text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onMoveSelected('down')}
              aria-label="Move layer down"
              className="p-1 rounded text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDuplicateSelected}
              aria-label="Duplicate selected element"
              className="p-1 rounded text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onSaveSelectedAsComponent}
              aria-label={t.saveComponent}
              className="px-1.5 py-0.5 rounded text-[11px] font-medium text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center gap-1 whitespace-nowrap"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Component</span>
            </button>
            <button
              type="button"
              onClick={onDeleteSelected}
              aria-label="Delete selected element"
              className="p-1 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>

      {/* Beginner Guided Tip */}
      {skillMode === 'beginner' && !previewMode && (
        <div className="mb-3 px-3 py-1.5 rounded-md bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-[11px] text-blue-800 dark:text-blue-200">
          Guided Mode: Click any element on the artboard to edit its copy and colors, or open Templates to load a starter layout.
        </div>
      )}

      {/* Infinite Canvas Artboard Frame */}
      <div
        data-testid="canvas-viewport"
        dir={direction}
        style={{
          width: frameWidth,
          maxWidth: '1120px',
          transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
          transformOrigin: 'top center',
          ...(cssVars as React.CSSProperties),
        }}
        className={`relative rounded-xl border border-slate-200 dark:border-zinc-800 shadow-lg overflow-hidden transition-[width] duration-200 ${
          showGrid ? 'studio-alignment-grid' : ''
        }`}
        onDragOver={(e) => {
          if (!previewMode && !isViewer) e.preventDefault();
        }}
        onDrop={(e) => {
          if (previewMode || isViewer) return;
          e.preventDefault();
          const payload = e.dataTransfer.getData('application/atelier-element');
          if (payload) onDropLibraryElement(page.root.id, payload);
        }}
      >
        {page.root.children.length === 0 ? (
          <div
            className="min-h-[420px] flex flex-col items-center justify-center p-10 text-center"
            style={{ backgroundColor: 'var(--tok-bg-canvas)', color: 'var(--tok-text-secondary)' }}
          >
            <p className="text-sm font-medium">{t.emptyCanvas}</p>
          </div>
        ) : (
          <ElementRenderer
            node={page.root}
            breakpoint={breakpoint}
            forcedState={forcedState}
            selectedId={selectedId}
            previewMode={previewMode}
            reviewMode={reviewMode}
            variables={variables}
            animationReplaySeed={animSeed}
            comments={pageComments}
            onSelect={(id) => !isPanningActive && onSelect(id)}
            onDropInto={(pid, payload) => !isViewer && onDropLibraryElement(pid, payload)}
            onSetVariable={onSetVariable}
            onNavigateUrl={(url) => handleLogEvent(`Navigate -> ${url}`)}
            onLogEvent={handleLogEvent}
          />
        )}
      </div>

      {/* Live Multiplayer Cursors Overlay */}
      {Object.entries(remoteCursors).map(([cid, cursor]) => (
        <div
          key={cid}
          style={{
            left: `${cursor.x}px`,
            top: `${cursor.y}px`,
            pointerEvents: 'none',
          }}
          className="absolute z-40 transition-transform duration-75"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M1 1L6 14L8.5 8.5L14 6L1 1Z" fill={cursor.color} stroke="#FFFFFF" strokeWidth="1.2" />
          </svg>
          <span
            style={{ backgroundColor: cursor.color }}
            className="ml-3 -mt-1 inline-block px-1.5 py-0.5 rounded text-[10px] font-medium text-white shadow"
          >
            {cursor.name}
          </span>
        </div>
      ))}

      {/* Review Comments & @Mentions Drawer */}
      {reviewMode && (
        <div
          className="mt-4 w-full max-w-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-4 shadow-sm z-20"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100 m-0">
              Element Review Notes & @Mentions ({unresolvedCount} open)
            </h3>
          </div>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              placeholder={`Comment on ${selectedId || 'element'} (use @name to mention)...`}
              className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-zinc-700 bg-transparent"
            />
            <button
              type="button"
              onClick={() => {
                if (!commentDraft.trim()) return;
                onAddComment(selectedId || page.root.id, commentDraft.trim());
                setCommentDraft('');
              }}
              className="px-3 py-1.5 rounded bg-blue-600 text-white text-xs font-medium flex items-center gap-1"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>Post Note</span>
            </button>
          </div>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {pageComments.length === 0 ? (
              <p className="text-xs text-slate-500">No review notes yet for this screen.</p>
            ) : (
              pageComments.map((c) => (
                <div
                  key={c.id}
                  className={`flex items-center justify-between text-xs p-2 rounded border ${
                    c.resolved
                      ? 'border-slate-200 dark:border-zinc-800 opacity-55'
                      : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20'
                  }`}
                >
                  <div>
                    <span className="font-semibold">{c.author}</span>
                    <span className="mx-1.5 text-slate-400">·</span>
                    <span>{c.text}</span>
                  </div>
                  {!c.resolved && (
                    <button
                      type="button"
                      onClick={() => onResolveComment(c.id)}
                      className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[11px] flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" />
                      <span>Resolve</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-md bg-slate-900 text-white text-xs font-medium shadow-lg">
          {toastMsg}
        </div>
      )}
    </main>
  );
};
