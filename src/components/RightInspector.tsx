import React, { useState } from 'react';
import { Code, Play, Plus, Sliders, Sparkles, Trash2, Zap } from 'lucide-react';
import {
  AnimationPreset,
  Breakpoint,
  ConditionRule,
  DesignTokens,
  ElementProps,
  ElementState,
  InteractionAction,
  InteractionRule,
  InteractionTrigger,
  LocaleCode,
  PageDocument,
  StudioSkillMode,
  StyleProperties,
  UIElementNode,
  UserRole,
} from '../types/builder';
import { generateElementId, resolveEffectiveStyles } from '../engine/schema';
import { ExportFormat, generateCodeByFormat } from '../engine/codegen';
import { STUDIO_COPY } from '../data/i18n';

interface RightInspectorProps {
  locale: LocaleCode;
  page: PageDocument;
  tokens: DesignTokens;
  selectedNode: UIElementNode | null;
  breakpoint: Breakpoint;
  forcedState: ElementState;
  skillMode: StudioSkillMode;
  userRole: UserRole;
  onChangeForcedState: (st: ElementState) => void;
  onUpdateNode: (id: string, updater: (node: UIElementNode) => UIElementNode) => void;
  onUpdateVariables: (vars: Record<string, string>) => void;
}

type RightTab = 'props' | 'styles' | 'interact' | 'vars';

const STATES: ElementState[] = [
  'default',
  'hover',
  'active',
  'focus',
  'disabled',
  'loading',
  'error',
  'success',
];

const ANIMATION_PRESETS: AnimationPreset[] = [
  'none',
  'fadeIn',
  'slideUp',
  'slideLeft',
  'scaleIn',
  'pulse',
  'float',
  'shimmer',
];

export const RightInspector: React.FC<RightInspectorProps> = ({
  locale,
  page,
  tokens,
  selectedNode,
  breakpoint,
  forcedState,
  skillMode,
  userRole,
  onChangeForcedState,
  onUpdateNode,
  onUpdateVariables,
}) => {
  const [tab, setTab] = useState<RightTab>('props');
  const [newVarKey, setNewVarKey] = useState('');
  const [newVarVal, setNewVarVal] = useState('');
  const [liveCodeFmt, setLiveCodeFmt] = useState<ExportFormat>('react');
  const t = STUDIO_COPY[locale];
  const isViewer = userRole === 'viewer';

  const updateProps = (patch: Partial<ElementProps>) => {
    if (!selectedNode || isViewer) return;
    onUpdateNode(selectedNode.id, (n) => ({
      ...n,
      props: { ...n.props, ...patch },
    }));
  };

  const updateStyleProp = <K extends keyof StyleProperties>(
    key: K,
    val: StyleProperties[K] | ''
  ) => {
    if (!selectedNode || isViewer) return;
    onUpdateNode(selectedNode.id, (n) => {
      const bpMap = n.styles[breakpoint] || {};
      const stMap = bpMap[forcedState] || {};
      return {
        ...n,
        styles: {
          ...n.styles,
          [breakpoint]: {
            ...bpMap,
            [forcedState]: {
              ...stMap,
              [key]: val === '' ? undefined : val,
            },
          },
        },
      };
    });
  };

  const currentStyles = selectedNode
    ? resolveEffectiveStyles(selectedNode, breakpoint, forcedState)
    : {};

  return (
    <aside className="w-80 border-l border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col shrink-0 overflow-hidden">
      <div
        className="grid grid-cols-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40"
        role="tablist"
      >
        {(
          [
            { id: 'props', label: t.props, icon: Sliders },
            { id: 'styles', label: t.styles, icon: Sparkles },
            { id: 'interact', label: t.interact, icon: Zap },
            { id: 'vars', label: t.varsCode, icon: Code },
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

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
        {isViewer && (
          <div className="p-2 rounded border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-[11px]">
            Viewer Role: Read-only inspection active. Switch role in top bar to edit.
          </div>
        )}
        {!selectedNode && tab !== 'vars' ? (
          <p className="text-slate-500 dark:text-zinc-400 leading-relaxed">{t.selectHint}</p>
        ) : (
          <>
            {tab === 'props' && selectedNode && (
              <div className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Element Name
                  </label>
                  <input
                    type="text"
                    aria-label="Element Name"
                    disabled={isViewer}
                    value={selectedNode.name}
                    onChange={(e) =>
                      onUpdateNode(selectedNode.id, (n) => ({ ...n, name: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-zinc-700 bg-transparent"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Component Variant
                  </label>
                  <select
                    aria-label="Component Variant"
                    disabled={isViewer}
                    value={selectedNode.props.variant || 'primary'}
                    onChange={(e) =>
                      updateProps({
                        variant: e.target.value as ElementProps['variant'],
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                  >
                    <option value="primary">Primary</option>
                    <option value="secondary">Secondary</option>
                    <option value="outline">Outline</option>
                    <option value="ghost">Ghost</option>
                    <option value="glass">Glass</option>
                    <option value="danger">Danger</option>
                  </select>
                </div>

                {selectedNode.props.text !== undefined && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Text Content (supports {'{{variable}}'})
                    </label>
                    <textarea
                      rows={2}
                      aria-label="Text Content"
                      value={selectedNode.props.text}
                      onChange={(e) => updateProps({ text: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-zinc-700 bg-transparent"
                    />
                  </div>
                )}

                {selectedNode.props.label !== undefined && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Label
                    </label>
                    <input
                      type="text"
                      aria-label="Element Label"
                      value={selectedNode.props.label}
                      onChange={(e) => updateProps({ label: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-zinc-700 bg-transparent"
                    />
                  </div>
                )}

                {selectedNode.props.subtext !== undefined && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Subtext / Attribution
                    </label>
                    <input
                      type="text"
                      value={selectedNode.props.subtext}
                      onChange={(e) => updateProps({ subtext: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-zinc-700 bg-transparent"
                    />
                  </div>
                )}

                {selectedNode.props.placeholder !== undefined && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Placeholder
                    </label>
                    <input
                      type="text"
                      value={selectedNode.props.placeholder}
                      onChange={(e) => updateProps({ placeholder: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-zinc-700 bg-transparent"
                    />
                  </div>
                )}

                {selectedNode.props.src !== undefined && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Media Source URL
                    </label>
                    <input
                      type="text"
                      value={selectedNode.props.src}
                      onChange={(e) => updateProps({ src: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                    />
                  </div>
                )}

                {selectedNode.props.customHtml !== undefined && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Isolated Custom HTML
                    </label>
                    <textarea
                      rows={4}
                      value={selectedNode.props.customHtml}
                      onChange={(e) => updateProps({ customHtml: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                    />
                  </div>
                )}

                {selectedNode.props.options && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Options (comma separated)
                    </label>
                    <input
                      type="text"
                      value={selectedNode.props.options.join(', ')}
                      onChange={(e) =>
                        updateProps({
                          options: e.target.value.split(',').map((s) => s.trim()),
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-zinc-700 bg-transparent"
                    />
                  </div>
                )}

                {selectedNode.props.items && (
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-slate-500">
                      Items ({selectedNode.props.items.length})
                    </label>
                    {selectedNode.props.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded border border-slate-200 dark:border-zinc-800 space-y-1"
                      >
                        <input
                          type="text"
                          aria-label={`Item ${idx + 1} title`}
                          value={item.label}
                          onChange={(e) => {
                            const next = [...(selectedNode.props.items || [])];
                            next[idx] = { ...next[idx], label: e.target.value };
                            updateProps({ items: next });
                          }}
                          className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent text-[11px] font-medium"
                        />
                        {item.value !== undefined && (
                          <input
                            type="text"
                            aria-label={`Item ${idx + 1} value`}
                            value={item.value}
                            onChange={(e) => {
                              const next = [...(selectedNode.props.items || [])];
                              next[idx] = { ...next[idx], value: e.target.value };
                              updateProps({ items: next });
                            }}
                            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent text-[11px] font-mono"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {selectedNode.props.chartData && (
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-slate-500">
                      Chart Series
                    </label>
                    {selectedNode.props.chartData.map((pt, idx) => (
                      <div key={idx} className="flex gap-1.5">
                        <input
                          type="text"
                          value={pt.label}
                          onChange={(e) => {
                            const next = [...(selectedNode.props.chartData || [])];
                            next[idx] = { ...next[idx], label: e.target.value };
                            updateProps({ chartData: next });
                          }}
                          className="flex-1 px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent text-[11px]"
                        />
                        <input
                          type="number"
                          value={pt.value}
                          onChange={(e) => {
                            const next = [...(selectedNode.props.chartData || [])];
                            next[idx] = { ...next[idx], value: Number(e.target.value) || 0 };
                            updateProps({ chartData: next });
                          }}
                          className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Accessibility & Slot Overrides */}
                <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 space-y-2">
                  <div className="font-semibold text-[11px] text-slate-700 dark:text-zinc-300">
                    Accessibility & Slot Override
                  </div>
                  <input
                    type="text"
                    placeholder="aria-label"
                    value={selectedNode.props.ariaLabel || ''}
                    onChange={(e) => updateProps({ ariaLabel: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-zinc-700 bg-transparent"
                  />
                  <input
                    type="text"
                    placeholder="Data bind 'text' to variable key..."
                    value={selectedNode.dataBindings.text || ''}
                    onChange={(e) =>
                      onUpdateNode(selectedNode.id, (n) => ({
                        ...n,
                        dataBindings: { ...n.dataBindings, text: e.target.value },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                  />
                </div>

                {/* Conditional Visibility Rules */}
                <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[11px] text-slate-700 dark:text-zinc-300">
                      Conditional Rules
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const rule: ConditionRule = {
                          id: generateElementId('cond'),
                          variable: Object.keys(page.variables)[0] || 'planMode',
                          operator: 'equals',
                          value: 'pro',
                          effect: 'show',
                        };
                        onUpdateNode(selectedNode.id, (n) => ({
                          ...n,
                          conditions: [...n.conditions, rule],
                        }));
                      }}
                      className="text-[11px] text-blue-600 flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add</span>
                    </button>
                  </div>
                  {selectedNode.conditions.map((cond) => (
                    <div
                      key={cond.id}
                      className="p-2 rounded border border-slate-200 dark:border-zinc-800 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <select
                          value={cond.effect}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, (n) => ({
                              ...n,
                              conditions: n.conditions.map((c) =>
                                c.id === cond.id
                                  ? { ...c, effect: e.target.value as ConditionRule['effect'] }
                                  : c
                              ),
                            }))
                          }
                          className="px-1.5 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent text-[11px]"
                        >
                          <option value="show">Show if</option>
                          <option value="hide">Hide if</option>
                          <option value="disable">Disable if</option>
                        </select>
                        <input
                          type="text"
                          value={cond.variable}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, (n) => ({
                              ...n,
                              conditions: n.conditions.map((c) =>
                                c.id === cond.id ? { ...c, variable: e.target.value } : c
                              ),
                            }))
                          }
                          className="w-24 px-1.5 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                        />
                        <button
                          type="button"
                          aria-label="Remove condition"
                          onClick={() =>
                            onUpdateNode(selectedNode.id, (n) => ({
                              ...n,
                              conditions: n.conditions.filter((c) => c.id !== cond.id),
                            }))
                          }
                          className="text-red-500 p-0.5"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex gap-1">
                        <select
                          value={cond.operator}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, (n) => ({
                              ...n,
                              conditions: n.conditions.map((c) =>
                                c.id === cond.id
                                  ? { ...c, operator: e.target.value as ConditionRule['operator'] }
                                  : c
                              ),
                            }))
                          }
                          className="px-1.5 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent text-[11px]"
                        >
                          <option value="equals">equals</option>
                          <option value="notEquals">not equals</option>
                          <option value="contains">contains</option>
                          <option value="truthy">is truthy</option>
                        </select>
                        <input
                          type="text"
                          value={cond.value}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, (n) => ({
                              ...n,
                              conditions: n.conditions.map((c) =>
                                c.id === cond.id ? { ...c, value: e.target.value } : c
                              ),
                            }))
                          }
                          className="flex-1 px-1.5 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'styles' && selectedNode && (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                      State Override ({breakpoint})
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {STATES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onChangeForcedState(st)}
                        className={`py-1 px-1.5 rounded text-[10px] font-medium border transition-colors ${
                          forcedState === st
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Layout & Dimensions */}
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-zinc-800">
                  <div className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                    Layout & Sizing
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Display</span>
                      <select
                        value={currentStyles.display || ''}
                        onChange={(e) => updateStyleProp('display', e.target.value)}
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      >
                        <option value="">Auto</option>
                        <option value="flex">Flex</option>
                        <option value="grid">Grid</option>
                        <option value="block">Block</option>
                        <option value="inline-flex">Inline Flex</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Gap</span>
                      <input
                        type="text"
                        value={currentStyles.gap || ''}
                        onChange={(e) => updateStyleProp('gap', e.target.value)}
                        placeholder="16px"
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Width</span>
                      <input
                        type="text"
                        value={currentStyles.width || ''}
                        onChange={(e) => updateStyleProp('width', e.target.value)}
                        placeholder="100%"
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Height</span>
                      <input
                        type="text"
                        value={currentStyles.height || ''}
                        onChange={(e) => updateStyleProp('height', e.target.value)}
                        placeholder="auto"
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono"
                      />
                    </label>
                  </div>

                  {skillMode === 'expert' ? (
                    <div className="pt-2 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1">
                          <span className="text-[11px] text-slate-500">Resizing Mode</span>
                          <select
                            aria-label="Resizing Mode"
                            value={currentStyles.resizingMode || 'fill'}
                            onChange={(e) =>
                              updateStyleProp(
                                'resizingMode',
                                e.target.value as StyleProperties['resizingMode']
                              )
                            }
                            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                          >
                            <option value="fill">Fill Container</option>
                            <option value="hug">Hug Contents</option>
                            <option value="fixed">Fixed Size</option>
                          </select>
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] text-slate-500">Auto Layout Align</span>
                          <select
                            aria-label="Auto Layout Align"
                            value={currentStyles.alignItems || ''}
                            onChange={(e) => updateStyleProp('alignItems', e.target.value)}
                            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                          >
                            <option value="">Stretch</option>
                            <option value="flex-start">Start</option>
                            <option value="center">Center</option>
                            <option value="flex-end">End</option>
                          </select>
                        </label>
                      </div>

                      <div>
                        <span className="text-[11px] text-slate-500 block mb-1">
                          Responsive Constraints (Pin Edges)
                        </span>
                        <div className="grid grid-cols-4 gap-1">
                          {(
                            [
                              ['pinLeft', 'Left'],
                              ['pinRight', 'Right'],
                              ['pinTop', 'Top'],
                              ['pinBottom', 'Bottom'],
                            ] as const
                          ).map(([pinKey, pinLbl]) => {
                            const active = Boolean(currentStyles[pinKey]);
                            return (
                              <button
                                key={pinKey}
                                type="button"
                                onClick={() => updateStyleProp(pinKey, !active)}
                                className={`py-1 rounded text-[10px] font-medium border ${
                                  active
                                    ? 'bg-blue-600 border-blue-600 text-white'
                                    : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400'
                                }`}
                              >
                                {pinLbl}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500 m-0 pt-1">
                      Guided Mode: Switch to Expert on the canvas toolbar to adjust edge constraints and Auto Layout resizing.
                    </p>
                  )}
                </div>

                {/* Spacing */}
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-zinc-800">
                  <div className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                    Padding (Top / Right / Bottom / Left)
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        ['paddingTop', 'T'],
                        ['paddingRight', 'R'],
                        ['paddingBottom', 'B'],
                        ['paddingLeft', 'L'],
                      ] as const
                    ).map(([k, lbl]) => (
                      <input
                        key={k}
                        type="text"
                        aria-label={`Padding ${lbl}`}
                        placeholder={lbl}
                        value={currentStyles[k] || ''}
                        onChange={(e) => updateStyleProp(k, e.target.value)}
                        className="px-1.5 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px] text-center"
                      />
                    ))}
                  </div>
                </div>

                {/* Typography & Colors */}
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-zinc-800">
                  <div className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                    Surface, Color & Typography
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Background</span>
                      <input
                        type="text"
                        aria-label="Background Color"
                        value={currentStyles.backgroundColor || ''}
                        onChange={(e) => updateStyleProp('backgroundColor', e.target.value)}
                        placeholder="var(--tok-bg-surface)"
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Text Color</span>
                      <input
                        type="text"
                        aria-label="Text Color"
                        value={currentStyles.color || ''}
                        onChange={(e) => updateStyleProp('color', e.target.value)}
                        placeholder="var(--tok-text-primary)"
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Font Size</span>
                      <input
                        type="text"
                        value={currentStyles.fontSize || ''}
                        onChange={(e) => updateStyleProp('fontSize', e.target.value)}
                        placeholder="15px"
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Radius</span>
                      <input
                        type="text"
                        value={currentStyles.borderRadius || ''}
                        onChange={(e) => updateStyleProp('borderRadius', e.target.value)}
                        placeholder="8px"
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Opacity</span>
                      <input
                        type="text"
                        value={currentStyles.opacity || ''}
                        onChange={(e) => updateStyleProp('opacity', e.target.value)}
                        placeholder="1"
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Transform</span>
                      <input
                        type="text"
                        value={currentStyles.transform || ''}
                        onChange={(e) => updateStyleProp('transform', e.target.value)}
                        placeholder="translateY(0)"
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                      />
                    </label>
                  </div>
                </div>

                {/* Custom CSS */}
                <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-zinc-800">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                    Custom CSS Declarations
                  </label>
                  <textarea
                    rows={3}
                    placeholder="letter-spacing: -0.02em; backdrop-filter: blur(8px);"
                    value={currentStyles.customCss || ''}
                    onChange={(e) => updateStyleProp('customCss', e.target.value)}
                    className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                  />
                </div>
              </div>
            )}

            {tab === 'interact' && selectedNode && (
              <div className="space-y-4">
                {/* Visual Event Editor */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[11px] text-slate-700 dark:text-zinc-300">
                      Events & Actions
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const rule: InteractionRule = {
                          id: generateElementId('act'),
                          trigger: 'click',
                          action: 'setState',
                          stateKey: 'clicks',
                          stateValue: '+1',
                        };
                        onUpdateNode(selectedNode.id, (n) => ({
                          ...n,
                          interactions: [...n.interactions, rule],
                        }));
                      }}
                      className="text-[11px] text-blue-600 flex items-center gap-0.5 font-medium"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Trigger</span>
                    </button>
                  </div>

                  {selectedNode.interactions.length === 0 ? (
                    <p className="text-[11px] text-slate-500">
                      No events attached yet. Add Click, Hover, Focus, Load, or State Change rules.
                    </p>
                  ) : (
                    selectedNode.interactions.map((rule) => (
                      <div
                        key={rule.id}
                        className="p-2.5 rounded border border-slate-200 dark:border-zinc-800 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <select
                            value={rule.trigger}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, (n) => ({
                                ...n,
                                interactions: n.interactions.map((r) =>
                                  r.id === rule.id
                                    ? { ...r, trigger: e.target.value as InteractionTrigger }
                                    : r
                                ),
                              }))
                            }
                            className="px-1.5 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                          >
                            <option value="click">On Click</option>
                            <option value="hover">On Hover</option>
                            <option value="focus">On Focus</option>
                            <option value="scroll">On Scroll</option>
                            <option value="load">On Load</option>
                            <option value="time">After Delay</option>
                            <option value="stateChange">On State Change</option>
                          </select>

                          <select
                            value={rule.action}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, (n) => ({
                                ...n,
                                interactions: n.interactions.map((r) =>
                                  r.id === rule.id
                                    ? { ...r, action: e.target.value as InteractionAction }
                                    : r
                                ),
                              }))
                            }
                            className="px-1.5 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                          >
                            <option value="setState">Set State</option>
                            <option value="animate">Animate</option>
                            <option value="showHide">Toggle Visibility</option>
                            <option value="navigate">Navigate</option>
                            <option value="callApi">Call API</option>
                            <option value="triggerEvent">Trigger Event</option>
                          </select>

                          <button
                            type="button"
                            aria-label="Remove interaction"
                            onClick={() =>
                              onUpdateNode(selectedNode.id, (n) => ({
                                ...n,
                                interactions: n.interactions.filter((r) => r.id !== rule.id),
                              }))
                            }
                            className="text-red-500 p-0.5"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>

                        {rule.action === 'setState' && (
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              placeholder="Key (e.g. clicks)"
                              value={rule.stateKey || ''}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, (n) => ({
                                  ...n,
                                  interactions: n.interactions.map((r) =>
                                    r.id === rule.id ? { ...r, stateKey: e.target.value } : r
                                  ),
                                }))
                              }
                              className="px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                            />
                            <input
                              type="text"
                              placeholder="Value or +1"
                              value={rule.stateValue || ''}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, (n) => ({
                                  ...n,
                                  interactions: n.interactions.map((r) =>
                                    r.id === rule.id ? { ...r, stateValue: e.target.value } : r
                                  ),
                                }))
                              }
                              className="px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                            />
                          </div>
                        )}

                        {(rule.action === 'navigate' || rule.action === 'callApi') && (
                          <input
                            type="text"
                            placeholder="https://... or /api/endpoint"
                            value={rule.url || ''}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, (n) => ({
                                ...n,
                                interactions: n.interactions.map((r) =>
                                  r.id === rule.id ? { ...r, url: e.target.value } : r
                                ),
                              }))
                            }
                            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                          />
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Animation & Timeline Sequencer */}
                <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-zinc-800">
                  <div className="font-semibold text-[11px] text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <Play className="w-3 h-3" />
                    <span>Motion & Timeline Sequence</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Preset</span>
                      <select
                        value={selectedNode.animation.preset}
                        onChange={(e) =>
                          onUpdateNode(selectedNode.id, (n) => ({
                            ...n,
                            animation: {
                              ...n.animation,
                              preset: e.target.value as AnimationPreset,
                            },
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      >
                        {ANIMATION_PRESETS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Repeat</span>
                      <select
                        value={selectedNode.animation.repeat}
                        onChange={(e) =>
                          onUpdateNode(selectedNode.id, (n) => ({
                            ...n,
                            animation: {
                              ...n.animation,
                              repeat: e.target.value as '1' | '2' | 'infinite',
                            },
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      >
                        <option value="1">Once</option>
                        <option value="2">Twice</option>
                        <option value="infinite">Loop Infinite</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Duration (ms)</span>
                      <input
                        type="number"
                        value={selectedNode.animation.durationMs}
                        onChange={(e) =>
                          onUpdateNode(selectedNode.id, (n) => ({
                            ...n,
                            animation: {
                              ...n.animation,
                              durationMs: Number(e.target.value) || 200,
                            },
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-500">Timeline Step</span>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={selectedNode.animation.timelineOrder}
                        onChange={(e) =>
                          onUpdateNode(selectedNode.id, (n) => ({
                            ...n,
                            animation: {
                              ...n.animation,
                              timelineOrder: Number(e.target.value) || 0,
                            },
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono tabular-nums"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'vars' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                Page State Variables
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newVarKey}
                  onChange={(e) => setNewVarKey(e.target.value)}
                  placeholder="key"
                  className="w-24 px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                />
                <input
                  type="text"
                  value={newVarVal}
                  onChange={(e) => setNewVarVal(e.target.value)}
                  placeholder="initial value"
                  className="flex-1 px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newVarKey.trim()) return;
                    onUpdateVariables({ ...page.variables, [newVarKey.trim()]: newVarVal });
                    setNewVarKey('');
                    setNewVarVal('');
                  }}
                  aria-label="Add state variable"
                  className="px-2 py-1 rounded bg-blue-600 text-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-1.5">
                {Object.entries(page.variables).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-1.5">
                    <span className="w-24 truncate font-mono text-[11px] text-slate-600 dark:text-zinc-400">
                      {k}
                    </span>
                    <input
                      type="text"
                      value={v}
                      onChange={(e) =>
                        onUpdateVariables({ ...page.variables, [k]: e.target.value })
                      }
                      className="flex-1 px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent font-mono text-[11px]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                  Live Code Output
                </span>
                <select
                  value={liveCodeFmt}
                  onChange={(e) => setLiveCodeFmt(e.target.value as ExportFormat)}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                >
                  <option value="react">React TSX</option>
                  <option value="html">HTML/CSS</option>
                  <option value="vue">Vue 3</option>
                  <option value="svelte">Svelte</option>
                  <option value="json">JSON Schema</option>
                </select>
              </div>
              <pre className="p-2.5 rounded-md bg-slate-950 text-slate-200 font-mono text-[10px] leading-relaxed max-h-64 overflow-auto">
                <code>{generateCodeByFormat(liveCodeFmt, page, tokens)}</code>
              </pre>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
