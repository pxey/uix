import React, { useState } from 'react';
import { Check, Code2, Copy, GitBranch, Terminal } from 'lucide-react';
import { Breakpoint, DesignTokens, PageDocument, UIElementNode } from '../types/builder';
import { resolveEffectiveStyles } from '../engine/schema';
import { ExportFormat, generateCodeByFormat } from '../engine/codegen';
import { tokensToCssText } from '../engine/tokens';

interface DevHandoffViewProps {
  page: PageDocument;
  tokens: DesignTokens;
  selectedNode: UIElementNode | null;
  breakpoint: Breakpoint;
  onSelectElement: (id: string) => void;
}

export const DevHandoffView: React.FC<DevHandoffViewProps> = ({
  page,
  tokens,
  selectedNode,
  breakpoint,
  onSelectElement,
}) => {
  const [codeFormat, setCodeFormat] = useState<ExportFormat>('react');
  const [copied, setCopied] = useState(false);

  const targetNode = selectedNode || page.root;
  const styles = resolveEffectiveStyles(targetNode, breakpoint, 'default');
  const generatedCode = generateCodeByFormat(codeFormat, page, tokens);

  const cssSnippet = Object.entries(styles)
    .filter(([k, v]) => k !== 'customCss' && v !== undefined && v !== '')
    .map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${v};`)
    .join('\n');

  const flattenNodes = (node: UIElementNode, depth = 0): Array<{ node: UIElementNode; depth: number }> => [
    { node, depth },
    ...node.children.flatMap((c) => flattenNodes(c, depth + 1)),
  ];

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-slate-50 dark:bg-zinc-950">
      {/* Left: Inspectable Layer Outline */}
      <aside className="w-64 border-r border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-y-auto p-3 space-y-1">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 mb-2">
          Dev Mode Inspector Tree
        </div>
        {flattenNodes(page.root).map(({ node, depth }) => (
          <button
            key={node.id}
            type="button"
            onClick={() => onSelectElement(node.id)}
            style={{ paddingLeft: `${depth * 12 + 8}px` }}
            className={`w-full text-left py-1.5 pr-2 rounded text-xs truncate transition-colors ${
              targetNode.id === node.id
                ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-medium'
                : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
            }`}
          >
            {node.name}
          </button>
        ))}
      </aside>

      {/* Center: Box Model, Specs & Token Bindings */}
      <main className="flex-1 overflow-y-auto p-6 space-y-5">
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100 m-0">
                {targetNode.name}
              </h2>
              <div className="text-xs text-slate-500 mt-0.5 font-mono">
                type: {targetNode.type} · breakpoint: {breakpoint} · id: {targetNode.id}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(cssSnippet || '/* No explicit style overrides */')}
              className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-zinc-700 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied CSS' : 'Copy CSS'}</span>
            </button>
          </div>

          {/* Box Model Spacing Readout */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
              <div className="text-slate-500">Padding (T/R/B/L)</div>
              <div className="font-mono font-semibold mt-1 tabular-nums">
                {styles.paddingTop || '0'} / {styles.paddingRight || '0'} /{' '}
                {styles.paddingBottom || '0'} / {styles.paddingLeft || '0'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
              <div className="text-slate-500">Layout / Gap</div>
              <div className="font-mono font-semibold mt-1 tabular-nums">
                {styles.display || 'block'} · {styles.gap || '0px'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
              <div className="text-slate-500">Typography</div>
              <div className="font-mono font-semibold mt-1 tabular-nums">
                {styles.fontSize || 'inherit'} · {styles.fontWeight || '400'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
              <div className="text-slate-500">Radius / Border</div>
              <div className="font-mono font-semibold mt-1 tabular-nums">
                {styles.borderRadius || '0'} · {styles.borderWidth || '0'}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              Resolved Element CSS
            </div>
            <pre className="p-3.5 rounded-lg bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto">
              <code>{cssSnippet || '/* Inherits design tokens from root */'}</code>
            </pre>
          </div>
        </div>

        {/* Full Screen Multi-Framework Handoff & CI/CD Integration */}
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                Production Component Handoff ({page.name})
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {(['react', 'html', 'vue', 'svelte', 'webcomponent', 'tokens'] as ExportFormat[]).map(
                (fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setCodeFormat(fmt)}
                    className={`px-2.5 py-1 rounded text-xs font-medium border ${
                      codeFormat === fmt
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    {fmt.toUpperCase()}
                  </button>
                )
              )}
            </div>
          </div>

          <pre className="p-4 rounded-lg bg-slate-950 text-slate-100 font-mono text-xs max-h-72 overflow-auto">
            <code>{generatedCode}</code>
          </pre>

          <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 space-y-1.5">
              <div className="font-semibold flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-blue-600" />
                <span>Git & CI/CD Schema Sync</span>
              </div>
              <pre className="font-mono text-[11px] text-slate-600 dark:text-zinc-400 overflow-x-auto m-0">
                <code>{`curl -sS "$APP_URL/api/v1/rooms/default-studio/schema" > design.json`}</code>
              </pre>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 space-y-1.5">
              <div className="font-semibold flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-emerald-600" />
                <span>CSS Design Tokens Root</span>
              </div>
              <pre className="font-mono text-[11px] text-slate-600 dark:text-zinc-400 max-h-20 overflow-auto m-0">
                <code>{tokensToCssText(tokens)}</code>
              </pre>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
