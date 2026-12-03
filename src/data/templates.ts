import { PageDocument, QuickTemplateDef, UIElementNode } from '../types/builder';
import { DEFAULT_ANIMATION, generateElementId } from '../engine/schema';
import { BUILTIN_LIBRARY, instantiateLibraryElement } from './library';

function makeRoot(name: string, children: UIElementNode[]): UIElementNode {
  return {
    id: generateElementId('root'),
    type: 'section',
    name,
    category: 'layout',
    props: {},
    styles: {
      desktop: {
        default: {
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          width: '100%',
          paddingTop: '28px',
          paddingBottom: '36px',
          paddingLeft: '28px',
          paddingRight: '28px',
          backgroundColor: 'var(--tok-bg-canvas)',
          color: 'var(--tok-text-primary)',
        },
      },
      mobile: {
        default: {
          paddingTop: '16px',
          paddingBottom: '24px',
          paddingLeft: '16px',
          paddingRight: '16px',
          gap: '16px',
        },
      },
    },
    interactions: [],
    animation: { ...DEFAULT_ANIMATION },
    conditions: [],
    dataBindings: {},
    children,
  };
}

function lib(type: string, matchLabel?: string): UIElementNode {
  const def =
    BUILTIN_LIBRARY.find((d) => d.type === type && (!matchLabel || d.name.includes(matchLabel))) ||
    BUILTIN_LIBRARY.find((d) => d.type === type)!;
  return instantiateLibraryElement(def);
}

export const QUICK_START_TEMPLATES: QuickTemplateDef[] = [
  {
    id: 'tpl_saas_analytics',
    name: 'SaaS Operations Dashboard',
    category: 'SaaS & Analytics',
    description: 'Navbar, KPI row, dual charts, data table, and status feedback alert.',
    fidelity: 'high',
    buildPages: () => {
      const nav = lib('navbar');
      nav.props.text = 'PulseOps';
      nav.props.options = ['Overview', 'Incidents', 'Deployments', 'Settings'];
      nav.props.label = 'New Monitor';

      const kpiRow: UIElementNode = {
        ...lib('grid'),
        name: 'KPI Metrics Row',
        children: [
          (() => {
            const c = lib('metricCard');
            c.props = { label: 'P95 API Latency', text: '38.4 ms', subtext: '-14.2% faster this week' };
            return c;
          })(),
          (() => {
            const c = lib('metricCard');
            c.props = { label: 'Uptime SLA', text: '99.98%', subtext: '0 critical incidents' };
            return c;
          })(),
        ],
      };

      const chartsRow: UIElementNode = {
        ...lib('grid'),
        name: 'Charts Row',
        children: [lib('chart', 'Bar'), lib('chart', 'Line')],
      };

      return [
        {
          id: generateElementId('page'),
          name: 'Operations Overview',
          slug: 'operations-overview',
          variables: { clicks: '0', env: 'production' },
          root: makeRoot('Operations Root', [
            nav,
            kpiRow,
            chartsRow,
            lib('table'),
            lib('stateAlert'),
          ]),
        },
      ];
    },
  },
  {
    id: 'tpl_ecommerce_product',
    name: 'Minimalist Product Storefront',
    category: 'E-Commerce',
    description: 'Editorial storefront with carousel, pricing tiers, tabs, and checkout CTA.',
    fidelity: 'high',
    buildPages: () => {
      const nav = lib('navbar');
      nav.props.text = 'KINETIC STUDIO';
      nav.props.options = ['Hardware', 'Specs', 'Reviews', 'Support'];
      nav.props.label = 'Cart (0)';

      const heading = lib('heading');
      heading.props = { text: 'Reference Tactile Audio Controller', tag: 'h1' };

      const lead = lib('paragraph');
      lead.props = {
        text: 'Machined anodized aluminum rotary encoder with zero-latency USB-C audio routing.',
      };

      return [
        {
          id: generateElementId('page'),
          name: 'Product Detail',
          slug: 'product-detail',
          variables: { clicks: '0', qty: '1' },
          root: makeRoot('Storefront Root', [
            nav,
            heading,
            lead,
            lib('carousel'),
            lib('pricingTable'),
            lib('accordion'),
            lib('footerComposite'),
          ]),
        },
      ];
    },
  },
  {
    id: 'tpl_auth_onboarding',
    name: 'Auth & Multi-Step Onboarding Flow',
    category: 'User Flows',
    description: '2-screen connected onboarding flow with stepper, validated form, and confirmation.',
    fidelity: 'high',
    buildPages: () => [
      {
        id: generateElementId('page'),
        name: '01. Account Setup',
        slug: 'account-setup',
        variables: { clicks: '0', step: '1' },
        root: makeRoot('Setup Root', [
          lib('stepper'),
          (() => {
            const h = lib('heading');
            h.props = { text: 'Create Your Workspace', tag: 'h1' };
            return h;
          })(),
          lib('formGroup'),
          lib('toggle'),
        ]),
      },
      {
        id: generateElementId('page'),
        name: '02. Preferences & Launch',
        slug: 'preferences-launch',
        variables: { clicks: '0', step: '4' },
        root: makeRoot('Launch Root', [
          lib('breadcrumbs'),
          lib('stateAlert'),
          lib('loadingButton'),
        ]),
      },
    ],
  },
  {
    id: 'tpl_wireframe_lowfi',
    name: 'Low-Fidelity UX Wireframe',
    category: 'Wireframes',
    description: 'Clean greyscale skeletal wireframe ready for 1-click Hi-Fi conversion.',
    fidelity: 'wireframe',
    buildPages: () => [
      {
        id: generateElementId('page'),
        name: 'Wireframe Concept',
        slug: 'wireframe-concept',
        variables: { clicks: '0' },
        root: makeRoot('Wireframe Root', [
          lib('navbar'),
          lib('heroComposite'),
          lib('stateSkeleton'),
          lib('formGroup'),
          lib('footerComposite'),
        ]),
      },
    ],
  },
];

export function convertNodeToHighFidelity(node: UIElementNode): UIElementNode {
  const next = { ...node, children: node.children.map(convertNodeToHighFidelity) };
  if (next.type === 'stateSkeleton') {
    const replacement = lib('metricCard');
    replacement.props = {
      label: 'Live Revenue Velocity',
      text: '$48,290',
      subtext: '+18.6% verified this month',
    };
    return replacement;
  }
  return next;
}

export function materializeFlowAsPages(
  nodes: Array<{ id: string; title: string; goal: string; primaryComponentTypes?: string[] }>
): PageDocument[] {
  return nodes.map((fn, idx) => {
    const children: UIElementNode[] = [
      (() => {
        const b = lib('breadcrumbs');
        b.props.options = ['Flow', `Step ${idx + 1}`, fn.title];
        return b;
      })(),
      (() => {
        const h = lib('heading');
        h.props = { text: fn.title, tag: 'h1' };
        return h;
      })(),
      (() => {
        const p = lib('paragraph');
        p.props = { text: fn.goal };
        return p;
      })(),
    ];

    for (const cType of fn.primaryComponentTypes || ['button']) {
      const def = BUILTIN_LIBRARY.find((d) => d.type === cType);
      if (def) {
        children.push(instantiateLibraryElement(def));
      }
    }

    return {
      id: generateElementId('page'),
      name: fn.title,
      slug: fn.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      variables: { clicks: '0' },
      root: makeRoot(`${fn.title} Root`, children),
    };
  });
}
