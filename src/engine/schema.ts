import {
  AnimationConfig,
  Breakpoint,
  ConditionRule,
  ElementProps,
  ElementState,
  StyleProperties,
  UIElementNode,
} from '../types/builder';

let idCounter = 1000;

export function generateElementId(prefix = 'el'): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}

export const DEFAULT_ANIMATION: AnimationConfig = {
  preset: 'none',
  durationMs: 280,
  delayMs: 0,
  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
  repeat: '1',
  timelineOrder: 0,
};

export function cloneNodeWithFreshIds(node: UIElementNode, preserveSourceLink = false): UIElementNode {
  return {
    ...node,
    id: generateElementId(node.type),
    props: { ...node.props },
    styles: JSON.parse(JSON.stringify(node.styles)),
    interactions: node.interactions.map((i) => ({ ...i, id: generateElementId('act') })),
    animation: { ...node.animation },
    conditions: node.conditions.map((c) => ({ ...c, id: generateElementId('cond') })),
    dataBindings: { ...node.dataBindings },
    sourceComponentId: preserveSourceLink ? node.sourceComponentId : undefined,
    children: node.children.map((child) => cloneNodeWithFreshIds(child, preserveSourceLink)),
  };
}

export function findNodeById(root: UIElementNode, id: string): UIElementNode | null {
  if (root.id === id) return root;
  for (const child of root.children) {
    const found = findNodeById(child, id);
    if (found) return found;
  }
  return null;
}

export function findParentId(root: UIElementNode, targetId: string): string | null {
  for (const child of root.children) {
    if (child.id === targetId) return root.id;
    const nested = findParentId(child, targetId);
    if (nested) return nested;
  }
  return null;
}

export function countNodes(root: UIElementNode): number {
  return 1 + root.children.reduce((acc, child) => acc + countNodes(child), 0);
}

export function insertNode(
  root: UIElementNode,
  parentId: string,
  newNode: UIElementNode,
  index?: number
): UIElementNode {
  if (root.id === parentId) {
    const nextChildren = [...root.children];
    if (typeof index === 'number' && index >= 0 && index <= nextChildren.length) {
      nextChildren.splice(index, 0, newNode);
    } else {
      nextChildren.push(newNode);
    }
    return { ...root, children: nextChildren };
  }
  return {
    ...root,
    children: root.children.map((child) => insertNode(child, parentId, newNode, index)),
  };
}

export function removeNode(root: UIElementNode, targetId: string): UIElementNode {
  if (root.id === targetId) return root;
  return {
    ...root,
    children: root.children
      .filter((child) => child.id !== targetId)
      .map((child) => removeNode(child, targetId)),
  };
}

export function updateNode(
  root: UIElementNode,
  targetId: string,
  updater: (node: UIElementNode) => UIElementNode
): UIElementNode {
  if (root.id === targetId) {
    return updater(root);
  }
  return {
    ...root,
    children: root.children.map((child) => updateNode(child, targetId, updater)),
  };
}

export function moveNodeInParent(
  root: UIElementNode,
  targetId: string,
  direction: 'up' | 'down'
): UIElementNode {
  const idx = root.children.findIndex((c) => c.id === targetId);
  if (idx !== -1) {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= root.children.length) return root;
    const nextChildren = [...root.children];
    const [item] = nextChildren.splice(idx, 1);
    nextChildren.splice(targetIdx, 0, item);
    return { ...root, children: nextChildren };
  }
  return {
    ...root,
    children: root.children.map((c) => moveNodeInParent(c, targetId, direction)),
  };
}

export function reparentNode(
  root: UIElementNode,
  nodeId: string,
  newParentId: string,
  index?: number
): UIElementNode {
  if (nodeId === root.id || nodeId === newParentId) return root;
  const target = findNodeById(root, nodeId);
  if (!target) return root;
  // Prevent dropping into own descendant
  if (findNodeById(target, newParentId)) return root;
  const stripped = removeNode(root, nodeId);
  return insertNode(stripped, newParentId, target, index);
}

export function resolveEffectiveStyles(
  node: UIElementNode,
  breakpoint: Breakpoint,
  state: ElementState
): StyleProperties {
  const desktopDefault = node.styles.desktop?.default ?? {};
  const desktopState = state !== 'default' ? node.styles.desktop?.[state] ?? {} : {};

  const tabletDefault =
    breakpoint === 'tablet' || breakpoint === 'mobile'
      ? node.styles.tablet?.default ?? {}
      : {};
  const tabletState =
    (breakpoint === 'tablet' || breakpoint === 'mobile') && state !== 'default'
      ? node.styles.tablet?.[state] ?? {}
      : {};

  const mobileDefault = breakpoint === 'mobile' ? node.styles.mobile?.default ?? {} : {};
  const mobileState =
    breakpoint === 'mobile' && state !== 'default' ? node.styles.mobile?.[state] ?? {} : {};

  return {
    ...desktopDefault,
    ...tabletDefault,
    ...mobileDefault,
    ...desktopState,
    ...tabletState,
    ...mobileState,
  };
}

export function resolveBoundString(
  raw: string | undefined,
  variables: Record<string, string>
): string {
  if (!raw) return '';
  return raw.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_, key: string) => {
    return key in variables ? variables[key] : `{{${key}}}`;
  });
}

export function resolveNodeProps(
  node: UIElementNode,
  variables: Record<string, string>
): ElementProps {
  const merged: ElementProps = { ...node.props };
  for (const [propKey, varName] of Object.entries(node.dataBindings || {})) {
    if (varName && varName in variables) {
      (merged as Record<string, unknown>)[propKey] = variables[varName];
    }
  }
  if (merged.text) merged.text = resolveBoundString(merged.text, variables);
  if (merged.subtext) merged.subtext = resolveBoundString(merged.subtext, variables);
  if (merged.label) merged.label = resolveBoundString(merged.label, variables);
  return merged;
}

export function evaluateConditions(
  conditions: ConditionRule[],
  variables: Record<string, string>
): { visible: boolean; disabled: boolean } {
  let visible = true;
  let disabled = false;

  for (const cond of conditions) {
    const rawVal = variables[cond.variable] ?? '';
    let matched = false;
    switch (cond.operator) {
      case 'equals':
        matched = rawVal === cond.value;
        break;
      case 'notEquals':
        matched = rawVal !== cond.value;
        break;
      case 'contains':
        matched = rawVal.includes(cond.value);
        break;
      case 'truthy':
        matched = Boolean(rawVal && rawVal !== 'false' && rawVal !== '0');
        break;
    }

    if (cond.effect === 'show') {
      if (!matched) visible = false;
    } else if (cond.effect === 'hide') {
      if (matched) visible = false;
    } else if (cond.effect === 'disable') {
      if (matched) disabled = true;
    }
  }

  return { visible, disabled };
}

export function parseCustomCssDeclarations(cssText?: string): Record<string, string> {
  if (!cssText) return {};
  const result: Record<string, string> = {};
  const pairs = cssText.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf(':');
    if (idx === -1) continue;
    const rawProp = pair.slice(0, idx).trim();
    const rawVal = pair.slice(idx + 1).trim();
    if (!rawProp || !rawVal) continue;
    // Block unsafe url(javascript:) vectors
    if (/javascript:/i.test(rawVal)) continue;
    const camel = rawProp.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
    result[camel] = rawVal;
  }
  return result;
}
