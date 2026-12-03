export type ElementCategory =
  | 'backgrounds'
  | 'buttons'
  | 'interactive'
  | 'animations'
  | 'layout'
  | 'text'
  | 'icons'
  | 'media'
  | 'forms'
  | 'navigation'
  | 'cards'
  | 'tables'
  | 'charts'
  | 'effects'
  | 'states'
  | 'custom';

export type ElementState =
  | 'default'
  | 'hover'
  | 'active'
  | 'focus'
  | 'disabled'
  | 'loading'
  | 'error'
  | 'success';

export type Breakpoint = 'desktop' | 'tablet' | 'mobile';

export type Direction = 'ltr' | 'rtl';

export type LocaleCode = 'en' | 'ar';

export type InteractionTrigger =
  | 'click'
  | 'hover'
  | 'focus'
  | 'scroll'
  | 'load'
  | 'time'
  | 'stateChange';

export type InteractionAction =
  | 'navigate'
  | 'showHide'
  | 'animate'
  | 'setState'
  | 'callApi'
  | 'triggerEvent';

export interface InteractionRule {
  id: string;
  trigger: InteractionTrigger;
  action: InteractionAction;
  targetId?: string;
  stateKey?: string;
  stateValue?: string;
  url?: string;
  animationName?: AnimationPreset;
  eventName?: string;
  delayMs?: number;
}

export type AnimationPreset =
  | 'none'
  | 'fadeIn'
  | 'slideUp'
  | 'slideLeft'
  | 'scaleIn'
  | 'pulse'
  | 'float'
  | 'shimmer';

export interface AnimationConfig {
  preset: AnimationPreset;
  durationMs: number;
  delayMs: number;
  easing: string;
  repeat: '1' | '2' | 'infinite';
  timelineOrder: number;
}

export interface ConditionRule {
  id: string;
  variable: string;
  operator: 'equals' | 'notEquals' | 'contains' | 'truthy';
  value: string;
  effect: 'show' | 'hide' | 'disable';
}

export interface StyleProperties {
  display?: string;
  flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  justifyContent?: string;
  alignItems?: string;
  flexWrap?: 'nowrap' | 'wrap';
  gridTemplateColumns?: string;
  gap?: string;
  width?: string;
  height?: string;
  minHeight?: string;
  maxWidth?: string;
  paddingTop?: string;
  paddingRight?: string;
  paddingBottom?: string;
  paddingLeft?: string;
  marginTop?: string;
  marginBottom?: string;
  backgroundColor?: string;
  backgroundImage?: string;
  color?: string;
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string;
  lineHeight?: string;
  letterSpacing?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  borderWidth?: string;
  borderStyle?: 'none' | 'solid' | 'dashed' | 'dotted';
  borderColor?: string;
  borderRadius?: string;
  boxShadow?: string;
  opacity?: string;
  backdropFilter?: string;
  transform?: string;
  transition?: string;
  cursor?: string;
  overflow?: string;
  customCss?: string;
  pinLeft?: boolean;
  pinRight?: boolean;
  pinTop?: boolean;
  pinBottom?: boolean;
  resizingMode?: 'fixed' | 'hug' | 'fill';
}

export type ResponsiveStyleMap = {
  [bp in Breakpoint]?: {
    [st in ElementState]?: StyleProperties;
  };
};

export interface ElementProps {
  text?: string;
  subtext?: string;
  label?: string;
  placeholder?: string;
  href?: string;
  src?: string;
  alt?: string;
  iconName?: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'glass';
  tag?: 'h1' | 'h2' | 'h3' | 'p' | 'div' | 'section' | 'span' | 'button' | 'a';
  inputType?: 'text' | 'email' | 'password' | 'number';
  required?: boolean;
  checked?: boolean;
  value?: number;
  min?: number;
  max?: number;
  options?: string[];
  items?: Array<{ label: string; value?: string; badge?: string; description?: string }>;
  columns?: string[];
  rows?: string[][];
  chartData?: Array<{ label: string; value: number }>;
  chartType?: 'bar' | 'line' | 'donut';
  backgroundKind?: 'solid' | 'gradient' | 'pattern' | 'svg' | 'canvas' | 'video';
  patternType?: 'dots' | 'grid' | 'diagonal';
  ariaLabel?: string;
  role?: string;
  slotName?: string;
  customHtml?: string;
  customJsHook?: string;
}

export interface UIElementNode {
  id: string;
  type: string;
  name: string;
  category: ElementCategory;
  props: ElementProps;
  styles: ResponsiveStyleMap;
  interactions: InteractionRule[];
  animation: AnimationConfig;
  conditions: ConditionRule[];
  dataBindings: Record<string, string>; // propKey -> variableName
  children: UIElementNode[];
  locked?: boolean;
  hidden?: boolean;
  sourceComponentId?: string; // for custom reusable component instances
  isSlotOverride?: boolean;
}

export interface DesignTokens {
  colors: {
    canvas: string;
    surface: string;
    surfaceMuted: string;
    textPrimary: string;
    textSecondary: string;
    accent: string;
    accentContrast: string;
    border: string;
    success: string;
    warning: string;
    error: string;
  };
  typography: {
    displayFont: string;
    bodyFont: string;
    monoFont: string;
    baseSize: string;
    headingScale: string;
  };
  spacing: {
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
  radii: {
    sm: string;
    md: string;
    lg: string;
    full: string;
  };
  shadows: {
    sm: string;
    md: string;
    lg: string;
  };
  motion: {
    fast: string;
    normal: string;
    easing: string;
  };
}

export interface ThemePreset {
  id: string;
  name: string;
  mode: 'light' | 'dark';
  tokens: DesignTokens;
}

export interface PageDocument {
  id: string;
  name: string;
  slug: string;
  root: UIElementNode;
  variables: Record<string, string>;
}

export interface VersionSnapshot {
  id: string;
  label: string;
  timestamp: number;
  pages: PageDocument[];
  tokens: DesignTokens;
}

export interface ReviewComment {
  id: string;
  elementId: string;
  pageId: string;
  author: string;
  text: string;
  timestamp: number;
  resolved: boolean;
}

export interface ChangeLogEntry {
  id: string;
  timestamp: number;
  summary: string;
}

export interface LibraryElementDef {
  type: string;
  name: string;
  category: ElementCategory;
  description: string;
  defaultProps: ElementProps;
  defaultStyles: ResponsiveStyleMap;
  defaultAnimation?: Partial<AnimationConfig>;
  defaultInteractions?: InteractionRule[];
  buildChildren?: () => UIElementNode[];
}

export interface PluginExtension {
  id: string;
  name: string;
  version: string;
  description: string;
  elements: LibraryElementDef[];
}

export interface CustomComponentDef {
  id: string;
  name: string;
  category: ElementCategory;
  template: UIElementNode;
  createdAt: number;
}

export type WorkspaceMode = 'design' | 'flow' | 'dev' | 'prototype';

export type StudioSkillMode = 'beginner' | 'expert';

export type UserRole = 'owner' | 'editor' | 'reviewer' | 'viewer';

export type ApprovalStatus = 'draft' | 'in_review' | 'approved' | 'changes_requested';

export interface CollaboratorInfo {
  clientId: string;
  name: string;
  role: UserRole;
  color: string;
  cursor: { x: number; y: number; pageId?: string } | null;
  lastActive: number;
}

export interface UxFlowNode {
  id: string;
  title: string;
  kind: 'screen' | 'decision' | 'action' | 'entry';
  goal: string;
  x: number;
  y: number;
  linkedPageId?: string;
  primaryComponentTypes?: string[];
}

export interface UxFlowEdge {
  id: string;
  from: string;
  to: string;
  triggerLabel: string;
}

export interface UxFlowGraph {
  title: string;
  nodes: UxFlowNode[];
  edges: UxFlowEdge[];
}

export interface DesignBranch {
  id: string;
  name: string;
  baseTimestamp: number;
  pages: PageDocument[];
  tokens: DesignTokens;
}

export interface QuickTemplateDef {
  id: string;
  name: string;
  category: string;
  description: string;
  fidelity: 'high' | 'wireframe';
  buildPages: () => PageDocument[];
}

