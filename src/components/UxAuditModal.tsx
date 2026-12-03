import React, { useMemo } from 'react';
import { CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { DesignTokens, PageDocument } from '../types/builder';
import { AuditIssue, auditPageUsability } from '../engine/uxAudit';

interface UxAuditModalProps {
  page: PageDocument;
  tokens: DesignTokens;
  onClose: () => void;
  onAutoFixAudit: (issue: AuditIssue) => void;
}

export const UxAuditModal: React.FC<UxAuditModalProps> = ({
  page,
  tokens,
  onClose,
  onAutoFixAudit,
}) => {
  const report = useMemo(() => auditPageUsability(page, tokens), [page, tokens]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="UX and Accessibility Audit"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 m-0">
              UX & Accessibility Audit ({page.name})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close UX Audit"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800">
              <div className="text-slate-500">Text Contrast</div>
              <div className="text-lg font-bold font-mono tabular-nums mt-1">
                {report.wcagTextContrast}:1
              </div>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800">
              <div className="text-slate-500">Button Contrast</div>
              <div className="text-lg font-bold font-mono tabular-nums mt-1">
                {report.wcagAccentContrast}:1
              </div>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800">
              <div className="text-slate-500">Interactive Nodes</div>
              <div className="text-lg font-bold font-mono tabular-nums mt-1">
                {report.interactiveCount} / {report.nodeCount}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900 dark:text-zinc-100 m-0">
              WCAG & Usability Heuristic Checks ({report.issues.length} open)
            </h3>

            {report.issues.length === 0 ? (
              <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  All deterministic contrast, hierarchy, accessibility label, touch target, and state completeness checks passed.
                </span>
              </div>
            ) : (
              report.issues.map((issue) => (
                <div
                  key={issue.id}
                  className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-zinc-100">
                      [{issue.severity.toUpperCase()}] {issue.title}
                    </div>
                    <p className="text-slate-500 dark:text-zinc-400 mt-0.5 m-0">
                      {issue.detail}
                    </p>
                  </div>
                  {issue.autoFixKind && (
                    <button
                      type="button"
                      onClick={() => onAutoFixAudit(issue)}
                      className="px-2.5 py-1 rounded border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 font-medium whitespace-nowrap shrink-0 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                    >
                      Auto-Fix
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
