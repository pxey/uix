import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cloneNodeWithFreshIds,
  countNodes,
  DEFAULT_ANIMATION,
  evaluateConditions,
  findNodeById,
  insertNode,
  moveNodeInParent,
  parseCustomCssDeclarations,
  removeNode,
  reparentNode,
  resolveEffectiveStyles,
  resolveNodeProps,
  updateNode,
} from './schema';
import { UIElementNode } from '../types/builder';

function makeSampleTree(): UIElementNode {
  return {
    id: 'root',
    type: 'section',
    name: 'Root Section',
    category: 'layout',
    props: {},
    styles: {
      desktop: { default: { display: 'flex', flexDirection: 'column', gap: '16px' } },
    },
    interactions: [],
    animation: { ...DEFAULT_ANIMATION },
    conditions: [],
    dataBindings: {},
    children: [
      {
        id: 'btn_1',
        type: 'button',
        name: 'Primary CTA',
        category: 'buttons',
        props: { text: 'Hello {{userName}}' },
        styles: {
          desktop: {
            default: { backgroundColor: '#2563EB', color: '#FFFFFF', paddingLeft: '16px' },
            hover: { backgroundColor: '#1D4ED8' },
          },
          mobile: {
            default: { width: '100%' },
          },
        },
        interactions: [],
        animation: { ...DEFAULT_ANIMATION },
        conditions: [],
        dataBindings: {},
        children: [],
      },
      {
        id: 'card_1',
        type: 'container',
        name: 'Card Container',
        category: 'layout',
        props: {},
        styles: { desktop: { default: { paddingTop: '20px' } } },
        interactions: [],
        animation: { ...DEFAULT_ANIMATION },
        conditions: [],
        dataBindings: {},
        children: [],
      },
    ],
  };
}

test('tree insertion, update, move, reparent, duplicate, and removal', () => {
  const root = makeSampleTree();
  assert.equal(countNodes(root), 3);

  const badge: UIElementNode = {
    id: 'txt_new',
    type: 'text',
    name: 'Label',
    category: 'text',
    props: { text: 'New Item' },
    styles: {},
    interactions: [],
    animation: { ...DEFAULT_ANIMATION },
    conditions: [],
    dataBindings: {},
    children: [],
  };

  const withInserted = insertNode(root, 'card_1', badge);
  assert.equal(countNodes(withInserted), 4);
  assert.equal(findNodeById(withInserted, 'card_1')?.children.length, 1);

  const moved = moveNodeInParent(withInserted, 'card_1', 'up');
  assert.equal(moved.children[0].id, 'card_1');
  assert.equal(moved.children[1].id, 'btn_1');

  const reparented = reparentNode(moved, 'btn_1', 'card_1');
  assert.equal(findNodeById(reparented, 'card_1')?.children.length, 2);
  // Prevent reparenting into own descendant
  const invalidReparent = reparentNode(reparented, 'card_1', 'btn_1');
  assert.equal(invalidReparent.children[0].id, 'card_1');

  const updated = updateNode(reparented, 'btn_1', (n) => ({
    ...n,
    props: { ...n.props, text: 'Updated CTA' },
  }));
  assert.equal(findNodeById(updated, 'btn_1')?.props.text, 'Updated CTA');

  const cloned = cloneNodeWithFreshIds(findNodeById(updated, 'card_1')!);
  assert.notEqual(cloned.id, 'card_1');
  assert.notEqual(cloned.children[0].id, 'txt_new');

  const removed = removeNode(updated, 'btn_1');
  assert.equal(findNodeById(removed, 'btn_1'), null);
});

test('responsive and state style inheritance resolves accurately', () => {
  const root = makeSampleTree();
  const btn = findNodeById(root, 'btn_1')!;

  const desktopDefault = resolveEffectiveStyles(btn, 'desktop', 'default');
  assert.equal(desktopDefault.backgroundColor, '#2563EB');
  assert.equal(desktopDefault.width, undefined);

  const desktopHover = resolveEffectiveStyles(btn, 'desktop', 'hover');
  assert.equal(desktopHover.backgroundColor, '#1D4ED8');
  assert.equal(desktopHover.color, '#FFFFFF');

  const mobileHover = resolveEffectiveStyles(btn, 'mobile', 'hover');
  assert.equal(mobileHover.width, '100%');
  assert.equal(mobileHover.backgroundColor, '#1D4ED8');
});

test('variable binding and conditional rules evaluation', () => {
  const root = makeSampleTree();
  const btn = findNodeById(root, 'btn_1')!;
  const resolvedProps = resolveNodeProps(btn, { userName: 'Nadia' });
  assert.equal(resolvedProps.text, 'Hello Nadia');

  const condResult = evaluateConditions(
    [
      { id: 'c1', variable: 'plan', operator: 'equals', value: 'pro', effect: 'show' },
      { id: 'c2', variable: 'locked', operator: 'truthy', value: '', effect: 'disable' },
    ],
    { plan: 'pro', locked: 'true' }
  );
  assert.equal(condResult.visible, true);
  assert.equal(condResult.disabled, true);

  const hiddenResult = evaluateConditions(
    [{ id: 'c1', variable: 'plan', operator: 'equals', value: 'pro', effect: 'show' }],
    { plan: 'free' }
  );
  assert.equal(hiddenResult.visible, false);
});

test('custom CSS parser converts kebab-case safely and rejects javascript urls', () => {
  const parsed = parseCustomCssDeclarations(
    'border-radius: 12px; backdrop-filter: blur(8px); background-image: url(javascript:alert(1));'
  );
  assert.equal(parsed.borderRadius, '12px');
  assert.equal(parsed.backdropFilter, 'blur(8px)');
  assert.equal(parsed.backgroundImage, undefined);
});
