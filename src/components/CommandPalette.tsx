import React, { useEffect, useMemo, useState } from 'react';
import { Command, Search, X } from 'lucide-react';
import { LibraryElementDef, PageDocument } from '../types/builder';
import { BUILTIN_LIBRARY } from '../data/library';

export interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  action: () => void;
}

interface CommandPaletteProps {
  pages: PageDocument[];
  onClose: () => void;
  onAddElement: (def: LibraryElementDef) => void;
  onSelectPage: (id: string) => void;
  extraCommands: CommandItem[];
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  pages,
  onClose,
  onAddElement,
  onSelectPage,
  extraCommands,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const items = useMemo<CommandItem[]>(() => {
    const pageCmds: CommandItem[] = pages.map((p) => ({
      id: `page_${p.id}`,
      group: 'Screens',
      label: `Switch to "${p.name}"`,
      hint: 'Page',
      action: () => onSelectPage(p.id),
    }));

    const libCmds: CommandItem[] = BUILTIN_LIBRARY.map((def, idx) => ({
      id: `lib_${def.type}_${idx}`,
      group: 'Insert Element',
      label: def.name,
      hint: def.category,
      action: () => onAddElement(def),
    }));

    const all = [...extraCommands, ...pageCmds, ...libCmds];
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 18);
    return all
      .filter(
        (c) =>
          c.label.toLowerCase().includes(q) ||
          c.group.toLowerCase().includes(q) ||
          (c.hint && c.hint.toLowerCase().includes(q))
      )
      .slice(0, 24);
  }, [pages, extraCommands, query, onSelectPage, onAddElement]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-start justify-center pt-24 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-zinc-800">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, element, screen, or shortcut..."
            aria-label="Unified Command Search"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-zinc-100 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Command Palette"
            className="p-1 rounded text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800/70">
          {items.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No matching commands or elements found.
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.action();
                  onClose();
                }}
                className="w-full px-4 py-2.5 text-left flex items-center justify-between hover:bg-slate-50 dark:hover:bg-zinc-800/70 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Command className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="text-xs font-medium text-slate-900 dark:text-zinc-100 truncate">
                    {item.label}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 dark:text-zinc-500 shrink-0">
                  {item.group}
                  {item.hint ? ` · ${item.hint}` : ''}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
