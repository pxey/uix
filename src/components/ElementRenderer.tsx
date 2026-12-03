import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  AnimationPreset,
  Breakpoint,
  ElementState,
  InteractionRule,
  InteractionTrigger,
  ReviewComment,
  UIElementNode,
} from '../types/builder';
import {
  evaluateConditions,
  parseCustomCssDeclarations,
  resolveEffectiveStyles,
  resolveNodeProps,
} from '../engine/schema';

interface ElementRendererProps {
  node: UIElementNode;
  breakpoint: Breakpoint;
  forcedState?: ElementState;
  selectedId: string | null;
  previewMode: boolean;
  reviewMode: boolean;
  variables: Record<string, string>;
  animationReplaySeed: number;
  comments: ReviewComment[];
  onSelect: (id: string) => void;
  onDropInto: (parentId: string, payload: string) => void;
  onSetVariable: (key: string, value: string) => void;
  onNavigateUrl?: (url: string) => void;
  onLogEvent?: (msg: string) => void;
}

const ANIMATION_KEYFRAMES: Record<AnimationPreset, string> = {
  none: '',
  fadeIn: 'atelierFadeIn',
  slideUp: 'atelierSlideUp',
  slideLeft: 'atelierSlideLeft',
  scaleIn: 'atelierScaleIn',
  pulse: 'atelierPulse',
  float: 'atelierFloat',
  shimmer: 'atelierShimmer',
};

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  ArrowUpRight,
  Plus,
  Layers,
  Check,
  Sparkles,
};

function CanvasWaveBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let t = 0;
    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.35)';
      ctx.lineWidth = 1.25;
      for (let row = 0; row < 4; row++) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 12) {
          const y = h * 0.5 + Math.sin(x * 0.02 + t + row * 0.8) * (14 + row * 4);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      t += 0.03;
      rafId = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={160}
      className="absolute inset-0 w-full h-full pointer-events-none opacity-80"
    />
  );
}

export const ElementRenderer: React.FC<ElementRendererProps> = ({
  node,
  breakpoint,
  forcedState,
  selectedId,
  previewMode,
  reviewMode,
  variables,
  animationReplaySeed,
  comments,
  onSelect,
  onDropInto,
  onSetVariable,
  onNavigateUrl,
  onLogEvent,
}) => {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [activePressed, setActivePressed] = useState(false);
  const [hiddenByAction, setHiddenByAction] = useState(false);
  const [triggeredAnim, setTriggeredAnim] = useState<AnimationPreset | null>(null);

  // Local interactive widget states
  const [tabIdx, setTabIdx] = useState(0);
  const [openAccordionIdx, setOpenAccordionIdx] = useState<number | null>(0);
  const [checkedState, setCheckedState] = useState(Boolean(node.props.checked));
  const [radioValue, setRadioValue] = useState(node.props.options?.[0] || '');
  const [sliderValue, setSliderValue] = useState(node.props.value ?? 50);
  const [buttonGroupIdx, setButtonGroupIdx] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState<'idle' | 'loading' | 'success'>('idle');
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [currentPageNum, setCurrentPageNum] = useState(node.props.value ?? 1);
  const [formEmail, setFormEmail] = useState('');
  const [formName, setFormName] = useState('');
  const [formStatus, setFormStatus] = useState<'idle' | 'error' | 'success'>('idle');
  const [formError, setFormError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const isSelected = !previewMode && selectedId === node.id;

  const executeRule = (rule: InteractionRule) => {
    const run = () => {
      switch (rule.action) {
        case 'setState':
          if (rule.stateKey) {
            if (rule.stateValue === '+1') {
              const curr = Number(variables[rule.stateKey] || 0);
              onSetVariable(rule.stateKey, String(curr + 1));
            } else {
              onSetVariable(rule.stateKey, rule.stateValue ?? 'true');
            }
          }
          break;
        case 'showHide':
          setHiddenByAction((prev) => !prev);
          break;
        case 'animate':
          setTriggeredAnim(rule.animationName || 'pulse');
          setTimeout(() => setTriggeredAnim(null), 650);
          break;
        case 'navigate':
          if (rule.url && onNavigateUrl) {
            onNavigateUrl(rule.url);
          }
          break;
        case 'callApi':
          onLogEvent?.(`API hook invoked: ${rule.url || '/api/action'}`);
          break;
        case 'triggerEvent':
          onLogEvent?.(`Custom event emitted: ${rule.eventName || 'atelier:event'}`);
          break;
      }
    };

    if (rule.delayMs && rule.delayMs > 0) {
      setTimeout(run, rule.delayMs);
    } else {
      run();
    }
  };

  const handleTrigger = (trigger: InteractionTrigger) => {
    if (!previewMode) return;
    node.interactions
      .filter((r) => r.trigger === trigger)
      .forEach((rule) => executeRule(rule));
  };

  // Load & time triggers in preview mode
  useEffect(() => {
    if (!previewMode) return;
    node.interactions
      .filter((r) => r.trigger === 'load' || r.trigger === 'time')
      .forEach((rule) => executeRule(rule));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewMode]);

  if (node.hidden || hiddenByAction) return null;

  const conditionResult = evaluateConditions(node.conditions || [], variables);
  if (!conditionResult.visible) return null;

  const activeState: ElementState =
    isSelected && forcedState
      ? forcedState
      : activePressed
        ? 'active'
        : hovered
          ? 'hover'
          : focused
            ? 'focus'
            : conditionResult.disabled
              ? 'disabled'
              : 'default';

  const resolvedStyles = resolveEffectiveStyles(node, breakpoint, activeState);
  const customCssParsed = parseCustomCssDeclarations(resolvedStyles.customCss);
  const props = resolveNodeProps(node, variables);

  const effectiveAnim = triggeredAnim || node.animation.preset;
  const keyframeName = ANIMATION_KEYFRAMES[effectiveAnim];
  const animationStyle: React.CSSProperties =
    keyframeName && (previewMode || animationReplaySeed > 0)
      ? {
          animation: `${keyframeName} ${node.animation.durationMs}ms ${node.animation.easing} ${
            node.animation.delayMs + node.animation.timelineOrder * 80
          }ms ${node.animation.repeat === 'infinite' ? 'infinite' : node.animation.repeat} both`,
        }
      : {};

  const inlineStyle: React.CSSProperties = {
    ...(resolvedStyles as unknown as React.CSSProperties),
    ...customCssParsed,
    ...animationStyle,
    transition: resolvedStyles.transition || 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)',
    opacity: conditionResult.disabled ? '0.55' : resolvedStyles.opacity,
    pointerEvents: conditionResult.disabled ? 'none' : undefined,
  };
  delete (inlineStyle as Record<string, unknown>).customCss;

  const isContainer = [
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
  ].includes(node.type);

  const nodeComments = comments.filter((c) => c.elementId === node.id && !c.resolved);

  const wrapperEvents = {
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!previewMode) {
        onSelect(node.id);
      } else {
        handleTrigger('click');
      }
    },
    onMouseEnter: () => {
      setHovered(true);
      handleTrigger('hover');
    },
    onMouseLeave: () => {
      setHovered(false);
      setActivePressed(false);
    },
    onMouseDown: () => setActivePressed(true),
    onMouseUp: () => setActivePressed(false),
    onFocus: () => {
      setFocused(true);
      handleTrigger('focus');
    },
    onBlur: () => setFocused(false),
    onDragOver: (e: React.DragEvent) => {
      if (!previewMode && isContainer) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    onDrop: (e: React.DragEvent) => {
      if (!previewMode && isContainer) {
        e.preventDefault();
        e.stopPropagation();
        const payload = e.dataTransfer.getData('application/atelier-element');
        if (payload) onDropInto(node.id, payload);
      }
    },
  };

  const selectionOutline = isSelected
    ? 'ring-2 ring-blue-600 ring-offset-2 ring-offset-white dark:ring-offset-zinc-950'
    : !previewMode
      ? 'hover:ring-1 hover:ring-blue-400/60'
      : '';

  const renderChildren = () =>
    node.children.map((child) => (
      <ElementRenderer
        key={`${child.id}_${animationReplaySeed}`}
        node={child}
        breakpoint={breakpoint}
        forcedState={forcedState}
        selectedId={selectedId}
        previewMode={previewMode}
        reviewMode={reviewMode}
        variables={variables}
        animationReplaySeed={animationReplaySeed}
        comments={comments}
        onSelect={onSelect}
        onDropInto={onDropInto}
        onSetVariable={onSetVariable}
        onNavigateUrl={onNavigateUrl}
        onLogEvent={onLogEvent}
      />
    ));

  const renderInner = (): React.ReactNode => {
    switch (node.type) {
      case 'heading': {
        const Tag = props.tag === 'h1' || props.tag === 'h3' ? props.tag : 'h2';
        return (
          <Tag style={inlineStyle} aria-label={props.ariaLabel} className="m-0">
            {props.text || 'Heading'}
          </Tag>
        );
      }
      case 'paragraph':
      case 'text':
        return (
          <p style={inlineStyle} className="m-0">
            {props.text}
          </p>
        );
      case 'list':
        return (
          <ul style={inlineStyle} className="list-disc pl-5 space-y-1.5 m-0">
            {(props.items || []).map((item, idx) => (
              <li key={idx}>{item.label}</li>
            ))}
          </ul>
        );
      case 'quote':
        return (
          <blockquote style={inlineStyle} className="m-0">
            <p className="text-base font-medium leading-relaxed" style={{ color: 'var(--tok-text-primary)' }}>
              “{props.text}”
            </p>
            {props.subtext && (
              <footer className="mt-2 text-xs" style={{ color: 'var(--tok-text-secondary)' }}>
                {props.subtext}
              </footer>
            )}
          </blockquote>
        );
      case 'codeBlock':
        return (
          <div style={inlineStyle} className="relative group">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigator.clipboard?.writeText(props.text || '');
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 1500);
              }}
              aria-label="Copy code snippet"
              className="absolute top-2.5 right-2.5 px-2 py-1 rounded bg-slate-800 text-slate-200 text-[11px] flex items-center gap-1 hover:bg-slate-700"
            >
              {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedCode ? 'Copied' : 'Copy'}</span>
            </button>
            <pre className="m-0 overflow-x-auto font-mono text-xs leading-relaxed">
              <code>{props.text}</code>
            </pre>
          </div>
        );
      case 'button':
        return (
          <button
            type="button"
            style={inlineStyle}
            aria-label={props.ariaLabel || props.text}
            className="whitespace-nowrap shrink-0"
          >
            {props.text || 'Button'}
          </button>
        );
      case 'iconButton': {
        const IconComp = ICON_MAP[props.iconName || 'ArrowUpRight'] || ArrowUpRight;
        return (
          <button type="button" style={inlineStyle} className="whitespace-nowrap shrink-0">
            <span>{props.text || 'Action'}</span>
            <IconComp className="w-4 h-4" />
          </button>
        );
      }
      case 'fab': {
        const IconComp = ICON_MAP[props.iconName || 'Plus'] || Plus;
        return (
          <button
            type="button"
            style={inlineStyle}
            aria-label={props.label || 'Floating action'}
            title={props.label}
          >
            <IconComp className="w-5 h-5" />
          </button>
        );
      }
      case 'buttonGroup':
        return (
          <div style={inlineStyle} role="group">
            {(props.options || ['One', 'Two', 'Three']).map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => previewMode && setButtonGroupIdx(idx)}
                className="px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap"
                style={{
                  backgroundColor:
                    buttonGroupIdx === idx ? 'var(--tok-accent)' : 'var(--tok-bg-canvas)',
                  color:
                    buttonGroupIdx === idx ? 'var(--tok-accent-contrast)' : 'var(--tok-text-primary)',
                  borderRight:
                    idx < (props.options?.length || 0) - 1
                      ? '1px solid var(--tok-border)'
                      : 'none',
                }}
              >
                {opt}
              </button>
            ))}
          </div>
        );
      case 'loadingButton':
        return (
          <button
            type="button"
            style={inlineStyle}
            onClick={() => {
              if (!previewMode || loadingPhase !== 'idle') return;
              setLoadingPhase('loading');
              setTimeout(() => {
                setLoadingPhase('success');
                setTimeout(() => setLoadingPhase('idle'), 1600);
              }, 900);
            }}
            className="whitespace-nowrap shrink-0"
          >
            {loadingPhase === 'loading' && <Loader2 className="w-4 h-4 animate-spin" />}
            {loadingPhase === 'success' && <Check className="w-4 h-4" />}
            <span>
              {loadingPhase === 'loading'
                ? props.subtext || 'Working...'
                : loadingPhase === 'success'
                  ? 'Done'
                  : props.text || 'Submit'}
            </span>
          </button>
        );
      case 'input':
        return (
          <div className="w-full flex flex-col gap-1.5">
            {props.label && (
              <label className="text-xs font-medium" style={{ color: 'var(--tok-text-primary)' }}>
                {props.label}
              </label>
            )}
            <input
              type={props.inputType || 'text'}
              placeholder={props.placeholder}
              readOnly={!previewMode}
              style={inlineStyle}
            />
          </div>
        );
      case 'select':
        return (
          <div className="w-full flex flex-col gap-1.5">
            {props.label && (
              <label className="text-xs font-medium" style={{ color: 'var(--tok-text-primary)' }}>
                {props.label}
              </label>
            )}
            <select style={inlineStyle} disabled={!previewMode}>
              {(props.options || []).map((opt, idx) => (
                <option key={idx} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        );
      case 'checkbox':
        return (
          <label style={inlineStyle} className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={checkedState}
              onChange={(e) => setCheckedState(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded"
            />
            <span>{props.label}</span>
          </label>
        );
      case 'radioGroup':
        return (
          <div style={inlineStyle} className="space-y-2">
            {props.label && <div className="text-xs font-semibold">{props.label}</div>}
            <div className="flex flex-col gap-1.5">
              {(props.options || []).map((opt, idx) => (
                <label key={idx} className="inline-flex items-center gap-2 cursor-pointer text-sm">
                  <input
                    type="radio"
                    name={`radio_${node.id}`}
                    checked={radioValue === opt}
                    onChange={() => setRadioValue(opt)}
                    className="accent-blue-600"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>
        );
      case 'toggle':
        return (
          <div style={inlineStyle} className="flex items-center justify-between gap-4 w-full">
            <span>{props.label}</span>
            <button
              type="button"
              role="switch"
              aria-checked={checkedState}
              aria-label={props.label || 'Toggle'}
              onClick={() => setCheckedState((v) => !v)}
              className="w-10 h-5 rounded-full transition-colors p-0.5 flex items-center"
              style={{
                backgroundColor: checkedState ? 'var(--tok-accent)' : 'var(--tok-border)',
                justifyContent: checkedState ? 'flex-end' : 'flex-start',
              }}
            >
              <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
            </button>
          </div>
        );
      case 'slider':
        return (
          <div style={inlineStyle} className="w-full space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span>{props.label}</span>
              <span className="font-mono tabular-nums">{sliderValue}</span>
            </div>
            <input
              type="range"
              min={props.min ?? 0}
              max={props.max ?? 100}
              value={sliderValue}
              onChange={(e) => setSliderValue(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>
        );
      case 'tabs': {
        const items = props.items || [];
        const current = items[tabIdx] || items[0];
        return (
          <div style={inlineStyle}>
            <div
              className="flex items-center gap-1 border-b pb-2 mb-3"
              style={{ borderColor: 'var(--tok-border)' }}
              role="tablist"
            >
              {items.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={tabIdx === idx}
                  onClick={() => setTabIdx(idx)}
                  className="px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap"
                  style={{
                    backgroundColor: tabIdx === idx ? 'var(--tok-accent)' : 'transparent',
                    color: tabIdx === idx ? 'var(--tok-accent-contrast)' : 'var(--tok-text-secondary)',
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {current && (
              <p className="text-sm leading-relaxed m-0" style={{ color: 'var(--tok-text-primary)' }}>
                {current.description}
              </p>
            )}
          </div>
        );
      }
      case 'accordion':
        return (
          <div style={inlineStyle} className="divide-y" >
            {(props.items || []).map((item, idx) => {
              const isOpen = openAccordionIdx === idx;
              return (
                <div key={idx} style={{ borderColor: 'var(--tok-border)' }}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenAccordionIdx(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left text-sm font-medium"
                    style={{ color: 'var(--tok-text-primary)' }}
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      className="px-4 pb-3 text-sm leading-relaxed"
                      style={{ color: 'var(--tok-text-secondary)' }}
                    >
                      {item.description}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      case 'modalTrigger':
        return (
          <div>
            <button
              type="button"
              onClick={() => previewMode && setModalOpen(true)}
              className="px-4 py-2 rounded text-xs font-semibold"
              style={{
                backgroundColor: 'var(--tok-accent)',
                color: 'var(--tok-accent-contrast)',
              }}
            >
              {props.text || 'Open Dialog'}
            </button>
            {modalOpen && (
              <div
                className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
                onClick={() => setModalOpen(false)}
              >
                <div
                  className="max-w-md w-full rounded-lg p-6 shadow-xl border"
                  style={{
                    backgroundColor: 'var(--tok-bg-canvas)',
                    borderColor: 'var(--tok-border)',
                    color: 'var(--tok-text-primary)',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-base m-0">{props.label}</h4>
                    <button
                      type="button"
                      aria-label="Close modal"
                      onClick={() => setModalOpen(false)}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-zinc-800"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm mb-4" style={{ color: 'var(--tok-text-secondary)' }}>
                    {props.subtext}
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-3 py-1.5 text-xs rounded border"
                      style={{ borderColor: 'var(--tok-border)' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-3 py-1.5 text-xs rounded font-semibold"
                      style={{
                        backgroundColor: 'var(--tok-accent)',
                        color: 'var(--tok-accent-contrast)',
                      }}
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      case 'drawerTrigger':
        return (
          <div>
            <button
              type="button"
              onClick={() => previewMode && setDrawerOpen(true)}
              className="px-4 py-2 rounded text-xs font-medium border"
              style={{
                borderColor: 'var(--tok-border)',
                color: 'var(--tok-text-primary)',
                backgroundColor: 'var(--tok-bg-surface)',
              }}
            >
              {props.text || 'Open Drawer'}
            </button>
            {drawerOpen && (
              <div
                className="fixed inset-0 z-50 bg-black/40 flex justify-end"
                onClick={() => setDrawerOpen(false)}
              >
                <div
                  className="w-80 h-full p-6 shadow-2xl border-l"
                  style={{
                    backgroundColor: 'var(--tok-bg-canvas)',
                    borderColor: 'var(--tok-border)',
                    color: 'var(--tok-text-primary)',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-base m-0">{props.label}</h4>
                    <button
                      type="button"
                      aria-label="Close drawer"
                      onClick={() => setDrawerOpen(false)}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm" style={{ color: 'var(--tok-text-secondary)' }}>
                    {props.subtext}
                  </p>
                </div>
              </div>
            )}
          </div>
        );
      case 'tooltip':
        return (
          <div className="relative inline-block">
            <button
              type="button"
              onClick={() => previewMode && setPopoverOpen((v) => !v)}
              onMouseEnter={() => previewMode && setPopoverOpen(true)}
              onMouseLeave={() => previewMode && setPopoverOpen(false)}
              className="px-3 py-1.5 rounded text-xs font-medium border"
              style={{
                borderColor: 'var(--tok-border)',
                backgroundColor: 'var(--tok-bg-surface)',
                color: 'var(--tok-text-primary)',
              }}
            >
              {props.text}
            </button>
            {popoverOpen && (
              <div
                className="absolute left-0 top-full mt-2 w-64 p-2.5 rounded shadow-lg border text-xs z-30"
                style={{
                  backgroundColor: 'var(--tok-bg-canvas)',
                  borderColor: 'var(--tok-border)',
                  color: 'var(--tok-text-primary)',
                }}
              >
                {props.subtext}
              </div>
            )}
          </div>
        );
      case 'toastTrigger':
        return (
          <div>
            <button
              type="button"
              onClick={() => {
                if (!previewMode) return;
                setToastOpen(true);
                setTimeout(() => setToastOpen(false), 2600);
              }}
              className="px-3.5 py-2 rounded text-xs font-medium border"
              style={{
                borderColor: 'var(--tok-border)',
                backgroundColor: 'var(--tok-bg-surface)',
                color: 'var(--tok-text-primary)',
              }}
            >
              {props.text}
            </button>
            {toastOpen && (
              <div
                className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg shadow-lg border flex items-center gap-2 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--tok-bg-canvas)',
                  borderColor: 'var(--tok-success)',
                  color: 'var(--tok-text-primary)',
                }}
              >
                <Check className="w-4 h-4" style={{ color: 'var(--tok-success)' }} />
                <span>{props.subtext}</span>
              </div>
            )}
          </div>
        );
      case 'animatedBox':
      case 'glassPanel':
        return (
          <div style={inlineStyle}>
            <div className="text-sm font-semibold" style={{ color: 'var(--tok-text-primary)' }}>
              {props.text}
            </div>
            {props.subtext && (
              <p className="text-xs mt-1 m-0" style={{ color: 'var(--tok-text-secondary)' }}>
                {props.subtext}
              </p>
            )}
            {renderChildren()}
          </div>
        );
      case 'iconBadge': {
        const IconComp = ICON_MAP[props.iconName || 'Layers'] || Layers;
        return (
          <div style={inlineStyle}>
            <span
              className="w-8 h-8 rounded-md flex items-center justify-center"
              style={{
                backgroundColor: 'var(--tok-bg-muted)',
                color: 'var(--tok-accent)',
              }}
            >
              <IconComp className="w-4 h-4" />
            </span>
            <span>{props.text}</span>
          </div>
        );
      }
      case 'image':
        return (
          <div style={inlineStyle} className="relative bg-slate-200 dark:bg-zinc-800">
            {!imgFailed && props.src ? (
              <img
                src={props.src}
                alt={props.alt || node.name}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover block"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-4 text-xs text-slate-500">
                <Layers className="w-5 h-5" />
                <span>{props.alt || 'Media Asset'}</span>
              </div>
            )}
          </div>
        );
      case 'audioPlayer':
        return (
          <div style={inlineStyle} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={audioPlaying ? 'Pause audio' : 'Play audio'}
                onClick={() => previewMode && setAudioPlaying((v) => !v)}
                className="w-9 h-9 rounded-full flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--tok-accent)',
                  color: 'var(--tok-accent-contrast)',
                }}
              >
                {audioPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <div>
                <div className="text-sm font-medium" style={{ color: 'var(--tok-text-primary)' }}>
                  {props.text}
                </div>
                <div className="text-xs font-mono" style={{ color: 'var(--tok-text-secondary)' }}>
                  {props.subtext}
                </div>
              </div>
            </div>
            <Volume2 className="w-4 h-4 opacity-60" />
          </div>
        );
      case 'carousel': {
        const slides = props.items || [];
        const activeSlide = slides[carouselIdx] || slides[0];
        return (
          <div style={inlineStyle} className="relative">
            {activeSlide && (
              <div className="relative h-56 bg-slate-900">
                <img
                  src={activeSlide.value}
                  alt={activeSlide.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end justify-between p-4">
                  <span className="text-sm font-medium text-white">{activeSlide.label}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous slide"
                      onClick={() => setCarouselIdx((i) => (i - 1 + slides.length) % slides.length)}
                      className="p-1.5 rounded bg-black/50 text-white hover:bg-black/75"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next slide"
                      onClick={() => setCarouselIdx((i) => (i + 1) % slides.length)}
                      className="p-1.5 rounded bg-black/50 text-white hover:bg-black/75"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      }
      case 'formGroup':
        return (
          <form
            style={inlineStyle}
            onSubmit={(e) => {
              e.preventDefault();
              if (!previewMode) return;
              if (!formName.trim() || !formEmail.includes('@')) {
                setFormStatus('error');
                setFormError('Please enter your name and a valid email address.');
                return;
              }
              setFormStatus('success');
              setFormError('');
            }}
            className="space-y-3"
          >
            <div className="text-sm font-semibold" style={{ color: 'var(--tok-text-primary)' }}>
              {props.label}
            </div>
            <div
              className={`grid gap-3 ${breakpoint === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'}`}
            >
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium" style={{ color: 'var(--tok-text-secondary)' }}>
                  Full Name
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ada Lovelace"
                  className="px-3 py-2 text-sm rounded border bg-transparent"
                  style={{ borderColor: 'var(--tok-border)', color: 'var(--tok-text-primary)' }}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium" style={{ color: 'var(--tok-text-secondary)' }}>
                  Work Email
                </label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="ada@studio.dev"
                  className="px-3 py-2 text-sm rounded border bg-transparent"
                  style={{ borderColor: 'var(--tok-border)', color: 'var(--tok-text-primary)' }}
                />
              </div>
            </div>
            {formStatus === 'error' && (
              <div className="text-xs flex items-center gap-1.5" style={{ color: 'var(--tok-error)' }}>
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{formError}</span>
              </div>
            )}
            {formStatus === 'success' && (
              <div className="text-xs flex items-center gap-1.5" style={{ color: 'var(--tok-success)' }}>
                <Check className="w-3.5 h-3.5" />
                <span>Submitted successfully.</span>
              </div>
            )}
            <button
              type="submit"
              className="px-4 py-2 rounded text-xs font-semibold"
              style={{
                backgroundColor: 'var(--tok-accent)',
                color: 'var(--tok-accent-contrast)',
              }}
            >
              {props.text || 'Submit'}
            </button>
          </form>
        );
      case 'navbar':
        return (
          <nav
            style={inlineStyle}
            className="flex items-center justify-between gap-3 flex-wrap"
          >
            <span
              className="font-bold text-base whitespace-nowrap shrink-0"
              style={{ fontFamily: 'var(--tok-font-display)', color: 'var(--tok-text-primary)' }}
            >
              {props.text || 'Brand'}
            </span>
            {breakpoint !== 'mobile' && (
              <div className="flex items-center gap-5 text-xs font-medium">
                {(props.options || []).map((link, idx) => (
                  <a
                    key={idx}
                    href="#nav"
                    onClick={(e) => e.preventDefault()}
                    className="hover:underline whitespace-nowrap shrink-0"
                    style={{ color: 'var(--tok-text-secondary)' }}
                  >
                    {link}
                  </a>
                ))}
              </div>
            )}
            <button
              type="button"
              className="px-3.5 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0"
              style={{
                backgroundColor: 'var(--tok-accent)',
                color: 'var(--tok-accent-contrast)',
              }}
            >
              {props.label || 'Action'}
            </button>
          </nav>
        );
      case 'breadcrumbs':
        return (
          <nav style={inlineStyle} aria-label="Breadcrumb" className="flex items-center gap-2 flex-wrap">
            {(props.options || []).map((crumb, idx, arr) => (
              <React.Fragment key={idx}>
                <span
                  className={idx === arr.length - 1 ? 'font-medium' : ''}
                  style={{
                    color:
                      idx === arr.length - 1
                        ? 'var(--tok-text-primary)'
                        : 'var(--tok-text-secondary)',
                  }}
                >
                  {crumb}
                </span>
                {idx < arr.length - 1 && <span aria-hidden="true">/</span>}
              </React.Fragment>
            ))}
          </nav>
        );
      case 'pagination': {
        const total = props.max ?? 5;
        return (
          <div style={inlineStyle} className="inline-flex items-center gap-1">
            {Array.from({ length: total }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPageNum(pageNum)}
                className="w-8 h-8 rounded text-xs font-mono tabular-nums border"
                style={{
                  backgroundColor:
                    currentPageNum === pageNum ? 'var(--tok-accent)' : 'var(--tok-bg-canvas)',
                  color:
                    currentPageNum === pageNum
                      ? 'var(--tok-accent-contrast)'
                      : 'var(--tok-text-primary)',
                  borderColor: 'var(--tok-border)',
                }}
              >
                {pageNum}
              </button>
            ))}
          </div>
        );
      }
      case 'stepper': {
        const steps = props.options || [];
        const activeStep = props.value ?? 1;
        return (
          <div style={inlineStyle} className="flex items-center gap-2 w-full">
            {steps.map((step, idx) => (
              <div key={idx} className="flex-1 flex items-center gap-2">
                <span
                  className="w-6 h-6 rounded-full text-xs font-mono tabular-nums flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor:
                      idx + 1 <= activeStep ? 'var(--tok-accent)' : 'var(--tok-bg-muted)',
                    color:
                      idx + 1 <= activeStep
                        ? 'var(--tok-accent-contrast)'
                        : 'var(--tok-text-secondary)',
                  }}
                >
                  {idx + 1}
                </span>
                <span className="text-xs font-medium truncate">{step}</span>
              </div>
            ))}
          </div>
        );
      }
      case 'metricCard':
        return (
          <div style={inlineStyle}>
            <div className="text-xs font-medium" style={{ color: 'var(--tok-text-secondary)' }}>
              {props.label}
            </div>
            <div
              className="text-3xl font-bold mt-2 tabular-nums"
              style={{ fontFamily: 'var(--tok-font-display)', color: 'var(--tok-text-primary)' }}
            >
              {props.text}
            </div>
            {props.subtext && (
              <div className="text-xs mt-1.5 font-medium" style={{ color: 'var(--tok-success)' }}>
                {props.subtext}
              </div>
            )}
          </div>
        );
      case 'testimonialCard':
        return (
          <div style={inlineStyle}>
            <p className="text-sm leading-relaxed m-0" style={{ color: 'var(--tok-text-primary)' }}>
              “{props.text}”
            </p>
            <div className="mt-4 text-xs">
              <div className="font-semibold" style={{ color: 'var(--tok-text-primary)' }}>
                {props.label}
              </div>
              <div style={{ color: 'var(--tok-text-secondary)' }}>{props.subtext}</div>
            </div>
          </div>
        );
      case 'table':
        return (
          <div style={inlineStyle} className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr
                  style={{
                    backgroundColor: 'var(--tok-bg-surface)',
                    borderBottom: '1px solid var(--tok-border)',
                  }}
                >
                  {(props.columns || []).map((col, idx) => (
                    <th
                      key={idx}
                      className="px-4 py-2.5 font-semibold"
                      style={{ color: 'var(--tok-text-secondary)' }}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(props.rows || []).map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    style={{ borderBottom: '1px solid var(--tok-border)' }}
                    className="last:border-b-0"
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-4 py-2.5 tabular-nums"
                        style={{ color: 'var(--tok-text-primary)' }}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case 'chart': {
        const data = props.chartData || [];
        const maxVal = Math.max(1, ...data.map((d) => d.value));
        return (
          <div style={inlineStyle}>
            <div className="text-xs font-semibold mb-3" style={{ color: 'var(--tok-text-primary)' }}>
              {props.label}
            </div>
            {props.chartType === 'line' ? (
              <svg viewBox="0 0 320 110" className="w-full h-28 overflow-visible">
                <polyline
                  fill="none"
                  stroke="var(--tok-accent)"
                  strokeWidth="2.5"
                  points={data
                    .map((d, i) => {
                      const x = (i / Math.max(1, data.length - 1)) * 280 + 20;
                      const y = 90 - (d.value / maxVal) * 70;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
                {data.map((d, i) => {
                  const x = (i / Math.max(1, data.length - 1)) * 280 + 20;
                  const y = 90 - (d.value / maxVal) * 70;
                  return (
                    <g key={i}>
                      <circle cx={x} cy={y} r="4" fill="var(--tok-accent)" />
                      <text
                        x={x}
                        y={106}
                        textAnchor="middle"
                        fontSize="10"
                        fill="var(--tok-text-secondary)"
                      >
                        {d.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            ) : (
              <div className="flex items-end gap-3 h-28 pt-2">
                {data.map((d, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <span className="text-[10px] font-mono tabular-nums" style={{ color: 'var(--tok-text-secondary)' }}>
                      {d.value}
                    </span>
                    <div
                      className="w-full rounded-t transition-all"
                      style={{
                        height: `${Math.max(10, (d.value / maxVal) * 76)}%`,
                        backgroundColor: 'var(--tok-accent)',
                      }}
                    />
                    <span className="text-[11px]" style={{ color: 'var(--tok-text-secondary)' }}>
                      {d.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }
      case 'stateSkeleton':
        return (
          <div style={inlineStyle} className="space-y-3">
            <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-zinc-800 animate-pulse" />
            <div className="h-3 w-full rounded bg-slate-200 dark:bg-zinc-800 animate-pulse" />
            <div className="h-3 w-4/5 rounded bg-slate-200 dark:bg-zinc-800 animate-pulse" />
          </div>
        );
      case 'stateAlert':
        return (
          <div style={inlineStyle} className="flex items-start gap-3">
            <Check className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--tok-success)' }} />
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--tok-text-primary)' }}>
                {props.label}
              </div>
              <p className="text-xs mt-0.5 m-0" style={{ color: 'var(--tok-text-secondary)' }}>
                {props.text}
              </p>
            </div>
          </div>
        );
      case 'pricingTable':
        return (
          <div
            style={inlineStyle}
            className={`grid gap-4 ${breakpoint === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'}`}
          >
            {(props.items || []).map((tier, idx) => (
              <div
                key={idx}
                className="p-6 rounded-lg border flex flex-col justify-between gap-4"
                style={{
                  backgroundColor: 'var(--tok-bg-surface)',
                  borderColor: idx === 1 ? 'var(--tok-accent)' : 'var(--tok-border)',
                }}
              >
                <div>
                  <div className="text-xs font-medium" style={{ color: 'var(--tok-text-secondary)' }}>
                    {tier.badge}
                  </div>
                  <div className="text-lg font-bold mt-1" style={{ color: 'var(--tok-text-primary)' }}>
                    {tier.label}
                  </div>
                  <div className="text-2xl font-bold mt-2 tabular-nums" style={{ color: 'var(--tok-text-primary)' }}>
                    {tier.value}
                  </div>
                  <p className="text-xs mt-3 leading-relaxed" style={{ color: 'var(--tok-text-secondary)' }}>
                    {tier.description}
                  </p>
                </div>
                <button
                  type="button"
                  className="w-full py-2 rounded text-xs font-semibold"
                  style={{
                    backgroundColor: idx === 1 ? 'var(--tok-accent)' : 'var(--tok-bg-canvas)',
                    color: idx === 1 ? 'var(--tok-accent-contrast)' : 'var(--tok-text-primary)',
                    border: idx === 1 ? 'none' : '1px solid var(--tok-border)',
                  }}
                >
                  Select {tier.label}
                </button>
              </div>
            ))}
          </div>
        );
      case 'footerComposite':
        return (
          <footer
            style={inlineStyle}
            className={`flex justify-between gap-4 ${
              breakpoint === 'mobile' ? 'flex-col items-start' : 'flex-row items-center'
            }`}
          >
            <div>
              <div className="text-sm font-bold" style={{ color: 'var(--tok-text-primary)' }}>
                {props.text}
              </div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--tok-text-secondary)' }}>
                {props.subtext}
              </div>
            </div>
            <div className="flex items-center gap-4 flex-wrap text-xs">
              {(props.options || []).map((link, idx) => (
                <a
                  key={idx}
                  href="#footer"
                  onClick={(e) => e.preventDefault()}
                  className="hover:underline"
                  style={{ color: 'var(--tok-text-secondary)' }}
                >
                  {link}
                </a>
              ))}
            </div>
          </footer>
        );
      case 'customHtmlBlock':
        return (
          <div style={inlineStyle}>
            <iframe
              title={node.name}
              sandbox="allow-scripts"
              srcDoc={`<!doctype html><html><body style="margin:0;font-family:sans-serif;color:#0f172a;">${
                props.customHtml || ''
              }</body></html>`}
              className="w-full h-24 border-0 rounded"
            />
          </div>
        );
      case 'bgPattern':
        return (
          <div
            style={{
              ...inlineStyle,
              backgroundImage:
                props.patternType === 'dots'
                  ? 'radial-gradient(rgba(100,116,139,0.3) 1px, transparent 1px)'
                  : 'linear-gradient(to right, rgba(100,116,139,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.12) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            {props.text && <div className="text-xs font-medium opacity-75">{props.text}</div>}
            {renderChildren()}
          </div>
        );
      case 'bgSvg':
        return (
          <div style={inlineStyle} className="relative">
            <svg
              viewBox="0 0 600 180"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-30"
            >
              <path d="M0,120 C150,40 350,160 600,60 L600,180 L0,180 Z" fill="#3B82F6" />
              <path d="M0,150 C200,90 420,170 600,100" stroke="#93C5FD" strokeWidth="1.5" fill="none" />
            </svg>
            <div className="relative z-10">
              {props.text && <div className="text-sm font-semibold">{props.text}</div>}
              {renderChildren()}
            </div>
          </div>
        );
      case 'bgCanvas':
        return (
          <div style={inlineStyle} className="relative">
            <CanvasWaveBackdrop />
            <div className="relative z-10">
              {props.text && <div className="text-sm font-semibold">{props.text}</div>}
              {renderChildren()}
            </div>
          </div>
        );
      case 'bgVideo':
        return (
          <div style={inlineStyle} className="relative">
            <img
              src={props.src}
              alt="Backdrop media"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />
            <div className="relative z-10">
              {props.text && <div className="text-base font-semibold">{props.text}</div>}
              {renderChildren()}
            </div>
          </div>
        );
      case 'spacer':
      case 'divider':
        return <div style={inlineStyle} />;
      default:
        return (
          <div style={inlineStyle}>
            {props.text && <div className="text-sm font-medium mb-2">{props.text}</div>}
            {renderChildren()}
          </div>
        );
    }
  };

  return (
    <div
      data-element-id={node.id}
      data-element-type={node.type}
      className={`relative rounded-sm transition-shadow ${selectionOutline}`}
      {...wrapperEvents}
    >
      {isSelected && (
        <span className="absolute -top-5 left-0 z-20 px-1.5 py-0.5 text-[10px] font-mono bg-blue-600 text-white rounded-t pointer-events-none whitespace-nowrap">
          {node.name}
        </span>
      )}
      {reviewMode && nodeComments.length > 0 && (
        <span
          title={nodeComments[0].text}
          className="absolute -top-2 -right-2 z-20 w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center shadow"
        >
          {nodeComments.length}
        </span>
      )}
      {renderInner()}
    </div>
  );
};
