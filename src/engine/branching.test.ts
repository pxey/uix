import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBranchDiff, createDesignBranch, mergeBranchIntoTarget } from './branching';
import { THEME_PRESETS } from './tokens';
import { createInitialPages } from '../data/library';

test('branch creation, diff computation, and merge work cleanly', () => {
  const mainPages = createInitialPages();
  const mainTokens = JSON.parse(JSON.stringify(THEME_PRESETS[0].tokens));

  const featureBranch = createDesignBranch('feat/dark-redesign', mainPages, mainTokens);
  assert.equal(featureBranch.name, 'feat/dark-redesign');

  // Modify main tokens and add a page on a working copy
  const updatedTokens = JSON.parse(JSON.stringify(mainTokens));
  updatedTokens.colors.accent = '#16A34A';
  const extraPage = { ...mainPages[0], id: 'page_new', name: 'Checkout Flow' };
  const updatedPages = [...mainPages, extraPage];

  const diff = computeBranchDiff(updatedPages, updatedTokens, featureBranch);
  assert.deepEqual(diff.addedPages, ['Checkout Flow']);
  assert.ok(diff.tokenChanges.some((c) => c.includes('color.accent')));

  const merged = mergeBranchIntoTarget(updatedPages, updatedTokens);
  assert.equal(merged.pages.length, 3);
  assert.equal(merged.tokens.colors.accent, '#16A34A');
});
