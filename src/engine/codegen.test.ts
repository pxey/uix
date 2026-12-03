import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCodeByFormat } from './codegen';
import { THEME_PRESETS } from './tokens';
import { DEFAULT_ANIMATION } from './schema';
import { PageDocument } from '../types/builder';

const samplePage: PageDocument = {
  id: 'page_1',
  name: 'Pricing Showcase',
  slug: 'pricing-showcase',
  variables: { planName: 'Studio Pro', isAnnual: 'true' },
  root: {
    id: 'root_1',
    type: 'section',
    name: 'Hero Section',
    category: 'layout',
    props: {},
    styles: {
      desktop: {
        default: {
          display: 'flex',
          flexDirection: 'column',
          paddingTop: '32px',
          backgroundColor: 'var(--tok-bg-canvas)',
        },
      },
    },
    interactions: [],
    animation: { ...DEFAULT_ANIMATION },
    conditions: [],
    dataBindings: {},
    children: [
      {
        id: 'h_1',
        type: 'heading',
        name: 'Title',
        category: 'text',
        props: { text: 'Build Modular UI', tag: 'h1' },
        styles: { desktop: { default: { fontSize: '32px' } } },
        interactions: [],
        animation: { ...DEFAULT_ANIMATION },
        conditions: [],
        dataBindings: {},
        children: [],
      },
      {
        id: 'b_1',
        type: 'button',
        name: 'Action',
        category: 'buttons',
        props: { text: 'Get Started' },
        styles: { desktop: { default: { backgroundColor: '#2563EB', color: '#FFFFFF' } } },
        interactions: [],
        animation: { ...DEFAULT_ANIMATION },
        conditions: [],
        dataBindings: {},
        children: [],
      },
    ],
  },
};

test('generates valid exports across all supported formats', () => {
  const tokens = THEME_PRESETS[0].tokens;

  const html = generateCodeByFormat('html', samplePage, tokens);
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /Build Modular UI/);
  assert.match(html, /--tok-accent: #2563EB/);

  const react = generateCodeByFormat('react', samplePage, tokens);
  assert.match(react, /export function PricingShowcase/);
  assert.match(react, /useState/);
  assert.match(react, /Get Started/);

  const vue = generateCodeByFormat('vue', samplePage, tokens);
  assert.match(vue, /<script setup lang="ts">/);
  assert.match(vue, /<template>/);

  const svelte = generateCodeByFormat('svelte', samplePage, tokens);
  assert.match(svelte, /\$state/);

  const wc = generateCodeByFormat('webcomponent', samplePage, tokens);
  assert.match(wc, /customElements\.define\('pricing-showcase', AtelierWidget\)/);

  const json = generateCodeByFormat('json', samplePage, tokens);
  const parsed = JSON.parse(json);
  assert.equal(parsed.id, 'page_1');

  const tokJson = generateCodeByFormat('tokens', samplePage, tokens);
  const parsedTok = JSON.parse(tokJson);
  assert.equal(parsedTok.tokens.colors.accent, '#2563EB');
});
