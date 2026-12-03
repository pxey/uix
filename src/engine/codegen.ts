import { DesignTokens, PageDocument, StyleProperties, UIElementNode } from '../types/builder';
import { resolveEffectiveStyles } from './schema';
import { tokensToCssText } from './tokens';

export type ExportFormat =
  | 'html'
  | 'react'
  | 'vue'
  | 'svelte'
  | 'webcomponent'
  | 'json'
  | 'tokens';

function camelToKebab(str: string): string {
  return str.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function styleObjToInlineCss(styles: StyleProperties): string {
  const entries = Object.entries(styles)
    .filter(([k, v]) => k !== 'customCss' && v !== undefined && v !== '')
    .map(([k, v]) => `${camelToKebab(k)}: ${v}`);
  if (styles.customCss) {
    entries.push(styles.customCss.replace(/\n/g, ' ').trim());
  }
  return entries.join('; ');
}

function renderNodeHtml(node: UIElementNode, indent = 2): string {
  if (node.hidden) return '';
  const pad = ' '.repeat(indent);
  const styles = resolveEffectiveStyles(node, 'desktop', 'default');
  const styleAttr = styleObjToInlineCss(styles);
  const stylePart = styleAttr ? ` style="${escapeHtml(styleAttr)}"` : '';
  const classPart = ` class="atelier-${node.type}" data-id="${escapeHtml(node.id)}"`;

  const childrenHtml = node.children.map((c) => renderNodeHtml(c, indent + 2)).filter(Boolean).join('\n');

  switch (node.type) {
    case 'heading': {
      const tag = node.props.tag || 'h2';
      return `${pad}<${tag}${classPart}${stylePart}>${escapeHtml(node.props.text || 'Heading')}</${tag}>`;
    }
    case 'paragraph':
    case 'text':
      return `${pad}<p${classPart}${stylePart}>${escapeHtml(node.props.text || '')}</p>`;
    case 'button':
    case 'iconButton':
    case 'fab':
    case 'loadingButton':
      return `${pad}<button type="button"${classPart}${stylePart}>${escapeHtml(node.props.text || node.props.label || 'Button')}</button>`;
    case 'input':
      return `${pad}<div${classPart}><label>${escapeHtml(node.props.label || 'Field')}</label><input type="${node.props.inputType || 'text'}" placeholder="${escapeHtml(node.props.placeholder || '')}"${stylePart} /></div>`;
    case 'image':
      return `${pad}<img src="${escapeHtml(node.props.src || '')}" alt="${escapeHtml(node.props.alt || node.name)}"${classPart}${stylePart} />`;
    case 'divider':
      return `${pad}<hr${classPart}${stylePart} />`;
    default: {
      const textLead = node.props.text ? `${pad}  <span>${escapeHtml(node.props.text)}</span>\n` : '';
      const inner = [textLead, childrenHtml].filter(Boolean).join('\n');
      return `${pad}<div${classPart}${stylePart}>\n${inner}\n${pad}</div>`;
    }
  }
}

export function generateHtmlExport(page: PageDocument, tokens: DesignTokens): string {
  const cssTokens = tokensToCssText(tokens);
  const bodyHtml = renderNodeHtml(page.root, 4);
  const varScript = JSON.stringify(page.variables, null, 2);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(page.name)}</title>
  <style>
${cssTokens}
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--tok-bg-canvas);
      color: var(--tok-text-primary);
      font-family: var(--tok-font-body);
    }
  </style>
</head>
<body>
${bodyHtml}
  <script>
    const pageState = ${varScript};
    document.querySelectorAll('[data-id]').forEach((el) => {
      el.addEventListener('click', () => {
        el.dispatchEvent(new CustomEvent('atelier:interact', { bubbles: true }));
      });
    });
  </script>
</body>
</html>`;
}

function styleObjToReactJson(styles: StyleProperties): string {
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(styles)) {
    if (k !== 'customCss' && v !== undefined && v !== '') {
      clean[k] = String(v);
    }
  }
  return JSON.stringify(clean);
}

function renderNodeReact(node: UIElementNode, indent = 4): string {
  if (node.hidden) return '';
  const pad = ' '.repeat(indent);
  const styles = resolveEffectiveStyles(node, 'desktop', 'default');
  const styleJson = styleObjToReactJson(styles);
  const childrenJsx = node.children.map((c) => renderNodeReact(c, indent + 2)).filter(Boolean).join('\n');

  switch (node.type) {
    case 'heading': {
      const tag = node.props.tag || 'h2';
      return `${pad}<${tag} style={${styleJson}}>${escapeHtml(node.props.text || 'Heading')}</${tag}>`;
    }
    case 'paragraph':
    case 'text':
      return `${pad}<p style={${styleJson}}>${escapeHtml(node.props.text || '')}</p>`;
    case 'button':
    case 'iconButton':
    case 'fab':
    case 'loadingButton':
      return `${pad}<button type="button" onClick={() => handleAction('${node.id}')} style={${styleJson}}>${escapeHtml(node.props.text || 'Button')}</button>`;
    case 'input':
      return `${pad}<label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}><span>${escapeHtml(node.props.label || 'Field')}</span><input type="${node.props.inputType || 'text'}" placeholder="${escapeHtml(node.props.placeholder || '')}" style={${styleJson}} /></label>`;
    case 'image':
      return `${pad}<img src="${escapeHtml(node.props.src || '')}" alt="${escapeHtml(node.props.alt || node.name)}" style={${styleJson}} />`;
    default: {
      const textChild = node.props.text ? `\n${pad}  <span>${escapeHtml(node.props.text)}</span>` : '';
      const nested = childrenJsx ? `\n${childrenJsx}` : '';
      return `${pad}<div style={${styleJson}}>${textChild}${nested}\n${pad}</div>`;
    }
  }
}

export function generateReactExport(page: PageDocument): string {
  const componentName =
    page.name.replace(/[^a-zA-Z0-9]/g, '') || 'GeneratedScreen';
  const jsxTree = renderNodeReact(page.root, 6);

  return `import React, { useState } from 'react';

export function ${componentName}() {
  const [state, setState] = useState(${JSON.stringify(page.variables, null, 2)});

  const handleAction = (elementId: string) => {
    setState((prev) => ({ ...prev, lastInteracted: elementId }));
  };

  return (
    <div className="atelier-screen">
${jsxTree}
    </div>
  );
}

export default ${componentName};`;
}

export function generateVueExport(page: PageDocument, tokens: DesignTokens): string {
  const templateHtml = renderNodeHtml(page.root, 4);
  const cssTokens = tokensToCssText(tokens);

  return `<script setup lang="ts">
import { reactive } from 'vue';

const pageState = reactive(${JSON.stringify(page.variables, null, 2)});
</script>

<template>
  <div class="atelier-vue-root">
${templateHtml}
  </div>
</template>

<style scoped>
${cssTokens}
</style>`;
}

export function generateSvelteExport(page: PageDocument, tokens: DesignTokens): string {
  const templateHtml = renderNodeHtml(page.root, 2);
  const cssTokens = tokensToCssText(tokens);

  return `<script lang="ts">
  let pageState = $state(${JSON.stringify(page.variables, null, 2)});
</script>

${templateHtml}

<style>
${cssTokens}
</style>`;
}

export function generateWebComponentExport(page: PageDocument, tokens: DesignTokens): string {
  const html = renderNodeHtml(page.root, 6);
  const cssTokens = tokensToCssText(tokens);
  const tagSlug =
    page.slug.replace(/[^a-z0-9-]/gi, '-').toLowerCase() || 'atelier-widget';
  const customTag = tagSlug.includes('-') ? tagSlug : `atelier-${tagSlug}`;

  return `class AtelierWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.shadowRoot.innerHTML = \`
      <style>
${cssTokens}
        :host { display: block; font-family: var(--tok-font-body); }
      </style>
${html}
    \`;
  }
}

customElements.define('${customTag}', AtelierWidget);`;
}

export function generateCodeByFormat(
  format: ExportFormat,
  page: PageDocument,
  tokens: DesignTokens
): string {
  switch (format) {
    case 'html':
      return generateHtmlExport(page, tokens);
    case 'react':
      return generateReactExport(page);
    case 'vue':
      return generateVueExport(page, tokens);
    case 'svelte':
      return generateSvelteExport(page, tokens);
    case 'webcomponent':
      return generateWebComponentExport(page, tokens);
    case 'json':
      return JSON.stringify(page, null, 2);
    case 'tokens':
      return JSON.stringify(
        {
          $schema: 'https://tr.designtokens.org/format/',
          tokens,
          cssVariables: tokensToCssText(tokens),
        },
        null,
        2
      );
  }
}
