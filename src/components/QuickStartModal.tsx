import React from 'react';
import { Keyboard, Layers, X } from 'lucide-react';
import { QUICK_START_TEMPLATES } from '../data/templates';
import { QuickTemplateDef } from '../types/builder';

interface QuickStartModalProps {
  onClose: () => void;
  onSelectTemplate: (tpl: QuickTemplateDef) => void;
}

export const QuickStartModal: React.FC<QuickStartModalProps> = ({
  onClose,
  onSelectTemplate,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Start Templates and Studio Guide"
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 m-0">
              Quick Start Templates & Studio Marketplace
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Templates"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Templates Grid */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-zinc-300 m-0">
              Production & Wireframe Templates
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {QUICK_START_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onSelectTemplate(tpl);
                    onClose();
                  }}
                  className="text-left p-4 rounded-lg border border-slate-200 dark:border-zinc-800 hover:border-blue-500 hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-zinc-100">
                      {tpl.name}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {tpl.fidelity === 'wireframe' ? 'LOW-FI' : 'HI-FI'}
                    </span>
                  </div>
                  <div className="text-[11px] text-blue-600 dark:text-blue-400">
                    {tpl.category}
                  </div>
                  <p className="text-slate-500 dark:text-zinc-400 m-0 leading-relaxed">
                    {tpl.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Onboarding & Shortcuts */}
          <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 space-y-2">
            <div className="font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
              <Keyboard className="w-3.5 h-3.5" />
              <span>Keyboard Shortcuts & Rapid Workflow</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-600 dark:text-zinc-400">
              <div className="p-2 rounded border border-slate-200 dark:border-zinc-800">
                <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                  Cmd/Ctrl + K
                </span>{' '}
                · Command Palette
              </div>
              <div className="p-2 rounded border border-slate-200 dark:border-zinc-800">
                <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                  Cmd/Ctrl + Z
                </span>{' '}
                · Undo / Redo
              </div>
              <div className="p-2 rounded border border-slate-200 dark:border-zinc-800">
                <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                  Space + Drag
                </span>{' '}
                · Infinite Canvas Pan
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
