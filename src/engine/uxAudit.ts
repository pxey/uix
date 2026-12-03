import { DesignTokens, PageDocument, UIElementNode } from '../types/builder';
import { resolveEffectiveStyles } from './schema';

export interface AuditIssue {
  id: string;
  severity: 'high' | 'medium' | 'low';
  category: 'contrast' | 'accessibility' | 'hierarchy' | 'states' | 'ergonomics';
  title: string;
  detail: string;
  nodeId?: string;
  autoFixKind?:
    | 'fix-contrast'
    | 'add-aria-labels'
    | 'add-heading-hierarchy'
    | 'add-state-feedback'
    | 'fix-button-padding';
}

export interface AuditReport {
  issues: AuditIssue[];
  wcagAccentContrast: number;
  wcagTextContrast: number;
  nodeCount: number;
  interactiveCount: number;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  return null;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const rgbA = parseHexRgb(hexA);
  const rgbB = parseHexRgb(hexB);
  if (!rgbA || !rgbB) return 4.5;
  const lumA = relativeLuminance(rgbA);
  const lumB = relativeLuminance(rgbB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

function collectAllNodes(node: UIElementNode, list: UIElementNode[] = []): UIElementNode[] {
  list.push(node);
  for (const child of node.children) {
    collectAllNodes(child, list);
  }
  return list;
}

export function auditPageUsability(page: PageDocument, tokens: DesignTokens): AuditReport {
  const nodes = collectAllNodes(page.root);
  const issues: AuditIssue[] = [];

  const textContrast = getContrastRatio(tokens.colors.textPrimary, tokens.colors.canvas);
  const accentContrast = getContrastRatio(tokens.colors.accentContrast, tokens.colors.accent);

  if (textContrast < 4.5) {
    issues.push({
      id: 'audit_text_contrast',
      severity: 'high',
      category: 'contrast',
      title: `Primary text contrast is ${textContrast}:1 (below 4.5:1 WCAG AA)`,
      detail: 'Increase contrast between Canvas background and Primary Text color token.',
      autoFixKind: 'fix-contrast',
    });
  }

  if (accentContrast < 4.5) {
    issues.push({
      id: 'audit_accent_contrast',
      severity: 'high',
      category: 'contrast',
      title: `Button accent contrast is ${accentContrast}:1 (below 4.5:1 WCAG AA)`,
      detail: 'Adjust accent or accentContrast token so CTA labels remain legible.',
      autoFixKind: 'fix-contrast',
    });
  }

  // Heading hierarchy check
  const headings = nodes.filter((n) => n.type === 'heading');
  const hasH1 = headings.some((h) => h.props.tag === 'h1');
  if (nodes.length > 2 && !hasH1) {
    issues.push({
      id: 'audit_missing_h1',
      severity: 'medium',
      category: 'hierarchy',
      title: 'Missing primary H1 landmark heading',
      detail: 'Screens benefit from one clear H1 display heading establishing visual hierarchy.',
      autoFixKind: 'add-heading-hierarchy',
    });
  }

  // Accessibility labels on icon-only / FAB / interactive buttons
  const missingAria = nodes.filter(
    (n) =>
      (n.type === 'fab' || n.type === 'iconButton') &&
      !n.props.ariaLabel &&
      !n.props.text
  );
  if (missingAria.length > 0) {
    issues.push({
      id: 'audit_missing_aria',
      severity: 'high',
      category: 'accessibility',
      title: `${missingAria.length} icon control(s) lack accessible aria-label`,
      detail: 'Screen readers require descriptive labels on icon-only buttons.',
      nodeId: missingAria[0].id,
      autoFixKind: 'add-aria-labels',
    });
  }

  // Touch target ergonomics on buttons
  const smallButtons = nodes.filter((n) => {
    if (n.type !== 'button' && n.type !== 'iconButton') return false;
    const st = resolveEffectiveStyles(n, 'mobile', 'default');
    const padTop = parseInt(String(st.paddingTop || '10'), 10);
    return padTop < 8;
  });
  if (smallButtons.length > 0) {
    issues.push({
      id: 'audit_touch_target',
      severity: 'medium',
      category: 'ergonomics',
      title: 'Button vertical padding may yield <40px touch target on mobile',
      detail: 'Increase button vertical padding to at least 10px for reliable mobile tapping.',
      nodeId: smallButtons[0].id,
      autoFixKind: 'fix-button-padding',
    });
  }

  // State completeness check
  const hasInteractive = nodes.some((n) =>
    ['formGroup', 'input', 'button', 'loadingButton', 'table'].includes(n.type)
  );
  const hasStateCoverage = nodes.some((n) =>
    ['stateAlert', 'stateSkeleton', 'loadingButton', 'formGroup'].includes(n.type)
  );
  if (hasInteractive && !hasStateCoverage) {
    issues.push({
      id: 'audit_state_coverage',
      severity: 'low',
      category: 'states',
      title: 'No explicit Loading or Status Alert state on screen',
      detail: 'Add loading/error/success feedback states to prevent silent failures.',
      autoFixKind: 'add-state-feedback',
    });
  }

  const interactiveCount = nodes.filter((n) =>
    [
      'button',
      'iconButton',
      'fab',
      'loadingButton',
      'buttonGroup',
      'input',
      'select',
      'checkbox',
      'radio',
      'toggle',
      'slider',
      'tabs',
      'accordion',
      'formGroup',
      'navbar',
      'carousel',
      'pagination',
      'stepper',
      'pricingTable',
      'modalTrigger',
      'drawerTrigger',
      'toast',
    ].includes(n.type)
  ).length;

  return {
    issues,
    wcagAccentContrast: accentContrast,
    wcagTextContrast: textContrast,
    nodeCount: nodes.length,
    interactiveCount,
  };
}
