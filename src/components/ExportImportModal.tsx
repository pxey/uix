import React, { useState } from 'react';
import { Check, Copy, Download, GitCompare, Plug, Upload, X } from 'lucide-react';
import {
  DesignTokens,
  LibraryElementDef,
  PageDocument,
  PluginExtension,
  VersionSnapshot,
} from '../types/builder';
import { ExportFormat, generateCodeByFormat } from '../engine/codegen';
import { countNodes } from '../engine/schema';
import { BUILTIN_LIBRARY } from '../data/library';

interface ExportImportModalProps {
  initialTab?: 'export' | 'import' | 'plugins' | 'compare';
  page: PageDocument;
  tokens: DesignTokens;
  plugins: PluginExtension[];
  snapshots: VersionSnapshot[];
  onClose: () => void;
  onImportPageSchema: (page: PageDocument) => void;
  onRegisterPlugin: (plugin: PluginExtension) => void;
  onRestoreSnapshot: (id: string) => void;
}

const FORMATS: Array<{ id: ExportFormat; label: string; ext: string }> = [
  { id: 'react', label: 'React TSX', ext: 'tsx' },
  { id: 'html', label: 'HTML / CSS / JS', ext: 'html' },
  { id: 'vue', label: 'Vue 3 SFC', ext: 'vue' },
  { id: 'svelte', label: 'Svelte', ext: 'svelte' },
  { id: 'webcomponent', label: 'Web Component', ext: 'js' },
  { id: 'json', label: 'JSON Schema', ext: 'json' },
  { id: 'tokens', label: 'Design Tokens', ext: 'tokens.json' },
];

export const ExportImportModal: React.FC<ExportImportModalProps> = ({
  initialTab = 'export',
  page,
  tokens,
  plugins,
  snapshots,
  onClose,
  onImportPageSchema,
  onRegisterPlugin,
  onRestoreSnapshot,
}) => {
  const [activeTab, setActiveTab] = useState<'export' | 'import' | 'plugins' | 'compare'>(
    initialTab
  );
  const [format, setFormat] = useState<ExportFormat>('react');
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [pluginJson, setPluginJson] = useState(
    JSON.stringify(
      {
        id: 'plugin_editorial_kit',
        name: 'Editorial Callout Kit',
        version: '1.0.0',
        description: 'Adds bespoke editorial badge and divider presets.',
        elements: [
          {
            type: 'quote',
            name: 'Plugin Editorial Note',
            category: 'custom',
            description: 'Custom element injected via Plugin Extension API',
            defaultProps: {
              text: 'Registered via Atelier Plugin API.',
              subtext: 'External Extension Pack v1.0',
            },
            defaultStyles: {
              desktop: {
                default: {
                  backgroundColor: 'var(--tok-bg-surface)',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'var(--tok-accent)',
                  borderRadius: '8px',
                  paddingTop: '16px',
                  paddingBottom: '16px',
                  paddingLeft: '20px',
                  paddingRight: '20px',
                },
              },
            },
          } satisfies LibraryElementDef,
        ],
      },
      null,
      2
    )
  );
  const [pluginMessage, setPluginMessage] = useState('');

  const generated = generateCodeByFormat(format, page, tokens);

  const handleDownload = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Export, Import, and Extensions"
    >
      <div
        className="w-full max-w-4xl max-h-[85vh] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'export', label: 'Export Code & Package' },
                { id: 'import', label: 'Import Schema' },
                { id: 'plugins', label: 'Plugin API' },
                { id: 'compare', label: 'Version Diff' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTab === t.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'export' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {FORMATS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFormat(f.id)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                        format === f.id
                          ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent'
                          : 'border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(generated);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1600);
                    }}
                    className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-zinc-700 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy Code'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ext = FORMATS.find((f) => f.id === format)?.ext || 'txt';
                      handleDownload(generated, `${page.slug || 'screen'}.${ext}`);
                    }}
                    className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-blue-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download File</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownload(
                        JSON.stringify(
                          { name: 'atelier-elements-library', version: '1.0.0', elements: BUILTIN_LIBRARY },
                          null,
                          2
                        ),
                        'atelier-library-package.json'
                      )
                    }
                    className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-zinc-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-zinc-800"
                  >
                    Export Library Package
                  </button>
                </div>
              </div>

              <pre className="p-4 rounded-lg bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed max-h-[420px] overflow-auto">
                <code>{generated}</code>
              </pre>
            </div>
          )}

          {activeTab === 'import' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-zinc-400 m-0">
                Paste an exported Page JSON Schema to load or merge an external screen layout into your workspace.
              </p>
              <textarea
                rows={12}
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportError('');
                }}
                placeholder='{"id": "page_ext", "name": "Imported Screen", "root": { ... }}'
                className="w-full p-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-xs"
              />
              {importError && <p className="text-xs text-red-600">{importError}</p>}
              <button
                type="button"
                onClick={() => {
                  try {
                    const parsed = JSON.parse(importText) as PageDocument;
                    if (!parsed.root || !parsed.root.id) {
                      setImportError('Invalid schema: missing root element tree.');
                      return;
                    }
                    onImportPageSchema(parsed);
                    onClose();
                  } catch {
                    setImportError('Invalid JSON payload.');
                  }
                }}
                className="px-4 py-2 rounded-md bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Page Schema</span>
              </button>
            </div>
          )}

          {activeTab === 'plugins' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 m-0">
                    Extension & Plugin SDK
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5 m-0">
                    Register custom element definitions dynamically into the Elements Library.
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  {plugins.length} active plugin(s)
                </span>
              </div>
              <textarea
                rows={11}
                value={pluginJson}
                onChange={(e) => setPluginJson(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-xs"
              />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const parsed = JSON.parse(pluginJson) as PluginExtension;
                      if (!parsed.id || !Array.isArray(parsed.elements)) {
                        setPluginMessage('Manifest must include id and elements array.');
                        return;
                      }
                      onRegisterPlugin(parsed);
                      setPluginMessage(`Registered plugin "${parsed.name}" (${parsed.elements.length} element).`);
                    } catch {
                      setPluginMessage('Invalid plugin JSON.');
                    }
                  }}
                  className="px-4 py-2 rounded-md bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Plug className="w-3.5 h-3.5" />
                  <span>Register Plugin</span>
                </button>
                {pluginMessage && (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400">
                    {pluginMessage}
                  </span>
                )}
              </div>
            </div>
          )}

          {activeTab === 'compare' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-zinc-100">
                <GitCompare className="w-4 h-4" />
                <span>Compare Version Snapshots against Active Workspace</span>
              </div>
              {snapshots.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Save at least one Version Snapshot from the Pages panel to compare changes.
                </p>
              ) : (
                <div className="space-y-2">
                  {snapshots.map((snap) => {
                    const snapPage = snap.pages.find((p) => p.id === page.id) || snap.pages[0];
                    const snapNodes = snapPage ? countNodes(snapPage.root) : 0;
                    const currNodes = countNodes(page.root);
                    const delta = currNodes - snapNodes;
                    return (
                      <div
                        key={snap.id}
                        className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-4 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-zinc-100">
                            {snap.label}
                          </div>
                          <div className="text-slate-500 mt-0.5 tabular-nums">
                            {new Date(snap.timestamp).toLocaleString()} · Snapshot nodes: {snapNodes} · Current delta:{' '}
                            <span className={delta >= 0 ? 'text-emerald-600' : 'text-amber-600'}>
                              {delta >= 0 ? `+${delta}` : delta}
                            </span>{' '}
                            · Accent: {snap.tokens.colors.accent}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onRestoreSnapshot(snap.id);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded border border-slate-200 dark:border-zinc-700 font-medium hover:bg-slate-100 dark:hover:bg-zinc-800"
                        >
                          Restore
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
