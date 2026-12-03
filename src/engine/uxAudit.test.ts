import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPageUsability, getContrastRatio } from './uxAudit';
import { THEME_PRESETS } from './tokens';
import { DEFAULT_ANIMATION } from './schema';
import { PageDocument } from '../types/builder';

test('getContrastRatio calculates WCAG contrast accurately', () => {
  const bw = getContrastRatio('#000000', '#FFFFFF');
  assert.equal(bw, 21);

  const low = getContrastRatio('#94A3B8', '#CBD5E1');
  assert.ok(low < 4.5);
});

test('auditPageUsability flags low contrast and missing H1/aria-labels', () => {
  const badTokens = JSON.parse(JSON.stringify(THEME_PRESETS[0].tokens));
  badTokens.colors.textPrimary = '#94A3B8';
  badTokens.colors.canvas = '#CBD5E1';

  const page: PageDocument = {
    id: 'p1',
    name: 'Audit Test',
    slug: 'audit-test',
    variables: {},
    root: {
      id: 'r1',
      type: 'section',
      name: 'Root',
      category: 'layout',
      props: {},
      styles: {},
      interactions: [],
      animation: { ...DEFAULT_ANIMATION },
      conditions: [],
      dataBindings: {},
      children: [
        {
          id: 'fab1',
          type: 'fab',
          name: 'FAB',
          category: 'buttons',
          props: {},
          styles: {},
          interactions: [],
          animation: { ...DEFAULT_ANIMATION },
          conditions: [],
          dataBindings: {},
          children: [],
        },
        {
          id: 'btn1',
          type: 'button',
          name: 'Btn',
          category: 'buttons',
          props: { text: 'Go' },
          styles: { mobile: { default: { paddingTop: '4px' } } },
          interactions: [],
          animation: { ...DEFAULT_ANIMATION },
          conditions: [],
          dataBindings: {},
          children: [],
        },
      ],
    },
  };

  const report = auditPageUsability(page, badTokens);
  assert.ok(report.wcagTextContrast < 4.5);
  assert.ok(report.issues.some((i) => i.autoFixKind === 'fix-contrast'));
  assert.ok(report.issues.some((i) => i.autoFixKind === 'add-aria-labels'));
  assert.ok(report.issues.some((i) => i.autoFixKind === 'add-heading-hierarchy'));
  assert.ok(report.issues.some((i) => i.autoFixKind === 'fix-button-padding'));
});
