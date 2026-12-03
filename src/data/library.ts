import {
  ElementCategory,
  LibraryElementDef,
  PageDocument,
  UIElementNode,
} from '../types/builder';
import { DEFAULT_ANIMATION, generateElementId } from '../engine/schema';

export const ELEMENT_CATEGORIES: Array<{ id: ElementCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'backgrounds', label: 'Backgrounds' },
  { id: 'buttons', label: 'Buttons' },
  { id: 'interactive', label: 'Interactive' },
  { id: 'animations', label: 'Animations' },
  { id: 'layout', label: 'Layout' },
  { id: 'text', label: 'Text' },
  { id: 'icons', label: 'Icons' },
  { id: 'media', label: 'Media' },
  { id: 'forms', label: 'Forms' },
  { id: 'navigation', label: 'Navigation' },
  { id: 'cards', label: 'Cards' },
  { id: 'tables', label: 'Tables' },
  { id: 'charts', label: 'Charts' },
  { id: 'effects', label: 'Effects' },
  { id: 'states', label: 'States' },
  { id: 'custom', label: 'Composite & Custom' },
];

export function instantiateLibraryElement(def: LibraryElementDef): UIElementNode {
  return {
    id: generateElementId(def.type),
    type: def.type,
    name: def.name,
    category: def.category,
    props: JSON.parse(JSON.stringify(def.defaultProps)),
    styles: JSON.parse(JSON.stringify(def.defaultStyles)),
    interactions: (def.defaultInteractions || []).map((i) => ({
      ...i,
      id: generateElementId('act'),
    })),
    animation: {
      ...DEFAULT_ANIMATION,
      ...(def.defaultAnimation || {}),
    },
    conditions: [],
    dataBindings: {},
    children: def.buildChildren ? def.buildChildren() : [],
  };
}

export const BUILTIN_LIBRARY: LibraryElementDef[] = [
  // 1. BACKGROUNDS
  {
    type: 'bgSolid',
    name: 'Solid Surface Backdrop',
    category: 'backgrounds',
    description: 'Clean token-bound color canvas block',
    defaultProps: { backgroundKind: 'solid', text: 'Solid Surface Area' },
    defaultStyles: {
      desktop: {
        default: {
          backgroundColor: 'var(--tok-bg-surface)',
          paddingTop: '32px',
          paddingBottom: '32px',
          paddingLeft: '24px',
          paddingRight: '24px',
          borderRadius: 'var(--tok-radius-md)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          width: '100%',
        },
      },
    },
  },
  {
    type: 'bgGradient',
    name: 'Architectural Gradient',
    category: 'backgrounds',
    description: 'Directional linear gradient container',
    defaultProps: { backgroundKind: 'gradient', text: 'Gradient Backdrop' },
    defaultStyles: {
      desktop: {
        default: {
          backgroundImage: 'linear-gradient(135deg, #1E293B 0%, #0F172A 60%, #1D4ED8 100%)',
          color: '#FFFFFF',
          paddingTop: '40px',
          paddingBottom: '40px',
          paddingLeft: '28px',
          paddingRight: '28px',
          borderRadius: 'var(--tok-radius-lg)',
          width: '100%',
        },
      },
    },
  },
  {
    type: 'bgPattern',
    name: 'Precision Grid Pattern',
    category: 'backgrounds',
    description: 'Subtle drafting grid or dot pattern backdrop',
    defaultProps: { backgroundKind: 'pattern', patternType: 'grid', text: 'Drafting Grid Surface' },
    defaultStyles: {
      desktop: {
        default: {
          backgroundColor: 'var(--tok-bg-canvas)',
          paddingTop: '36px',
          paddingBottom: '36px',
          paddingLeft: '24px',
          paddingRight: '24px',
          borderRadius: 'var(--tok-radius-md)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          width: '100%',
        },
      },
    },
  },
  {
    type: 'bgSvg',
    name: 'Geometric SVG Backdrop',
    category: 'backgrounds',
    description: 'Vector contour lines background layer',
    defaultProps: { backgroundKind: 'svg', text: 'Vector Contour Surface' },
    defaultStyles: {
      desktop: {
        default: {
          backgroundColor: '#0F172A',
          color: '#F8FAFC',
          paddingTop: '40px',
          paddingBottom: '40px',
          paddingLeft: '28px',
          paddingRight: '28px',
          borderRadius: 'var(--tok-radius-lg)',
          width: '100%',
          overflow: 'hidden',
        },
      },
    },
  },
  {
    type: 'bgCanvas',
    name: 'Interactive Canvas Wave',
    category: 'backgrounds',
    description: 'Live HTML5 Canvas animated particle grid',
    defaultProps: { backgroundKind: 'canvas', text: 'Live Canvas Surface' },
    defaultStyles: {
      desktop: {
        default: {
          backgroundColor: '#09090B',
          color: '#FFFFFF',
          minHeight: '160px',
          paddingTop: '32px',
          paddingBottom: '32px',
          paddingLeft: '24px',
          paddingRight: '24px',
          borderRadius: 'var(--tok-radius-lg)',
          width: '100%',
          overflow: 'hidden',
        },
      },
    },
  },
  {
    type: 'bgVideo',
    name: 'Ambient Motion Backdrop',
    category: 'backgrounds',
    description: 'Ambient gradient-video loop surface with scrim',
    defaultProps: {
      backgroundKind: 'video',
      src: '/src/assets/images/architectural_studio_hero_1796309595711.jpg',
      text: 'Ambient Media Backdrop',
    },
    defaultStyles: {
      desktop: {
        default: {
          minHeight: '180px',
          color: '#FFFFFF',
          paddingTop: '36px',
          paddingBottom: '36px',
          paddingLeft: '28px',
          paddingRight: '28px',
          borderRadius: 'var(--tok-radius-lg)',
          width: '100%',
          overflow: 'hidden',
        },
      },
    },
  },

  // 2. BUTTONS
  {
    type: 'button',
    name: 'Primary Button',
    category: 'buttons',
    description: 'High-contrast primary action button',
    defaultProps: { text: 'Continue', variant: 'primary' },
    defaultStyles: {
      desktop: {
        default: {
          backgroundColor: 'var(--tok-accent)',
          color: 'var(--tok-accent-contrast)',
          paddingTop: '10px',
          paddingBottom: '10px',
          paddingLeft: '20px',
          paddingRight: '20px',
          borderRadius: 'var(--tok-radius-sm)',
          fontSize: '14px',
          fontWeight: '600',
          borderStyle: 'none',
          cursor: 'pointer',
        },
        hover: {
          opacity: '0.9',
          transform: 'translateY(-1px)',
        },
        active: {
          transform: 'translateY(0px)',
        },
      },
    },
  },
  {
    type: 'button',
    name: 'Secondary Outline Button',
    category: 'buttons',
    description: 'Subtle bordered secondary button',
    defaultProps: { text: 'View Details', variant: 'secondary' },
    defaultStyles: {
      desktop: {
        default: {
          backgroundColor: 'transparent',
          color: 'var(--tok-text-primary)',
          paddingTop: '10px',
          paddingBottom: '10px',
          paddingLeft: '18px',
          paddingRight: '18px',
          borderRadius: 'var(--tok-radius-sm)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          fontSize: '14px',
          fontWeight: '500',
          cursor: 'pointer',
        },
        hover: {
          backgroundColor: 'var(--tok-bg-muted)',
        },
      },
    },
  },
  {
    type: 'iconButton',
    name: 'Icon Button',
    category: 'buttons',
    description: 'Compact button paired with crisp vector icon',
    defaultProps: { text: 'Export', iconName: 'ArrowUpRight', variant: 'primary' },
    defaultStyles: {
      desktop: {
        default: {
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: 'var(--tok-bg-surface)',
          color: 'var(--tok-text-primary)',
          paddingTop: '8px',
          paddingBottom: '8px',
          paddingLeft: '14px',
          paddingRight: '14px',
          borderRadius: 'var(--tok-radius-sm)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          fontSize: '13px',
          fontWeight: '500',
          cursor: 'pointer',
        },
      },
    },
  },
  {
    type: 'fab',
    name: 'Floating Action Button',
    category: 'buttons',
    description: 'Elevated circular action trigger',
    defaultProps: { label: 'Quick Add', iconName: 'Plus' },
    defaultStyles: {
      desktop: {
        default: {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '48px',
          height: '48px',
          backgroundColor: 'var(--tok-accent)',
          color: 'var(--tok-accent-contrast)',
          borderRadius: '9999px',
          boxShadow: 'var(--tok-shadow-md)',
          borderStyle: 'none',
          cursor: 'pointer',
        },
      },
    },
  },
  {
    type: 'buttonGroup',
    name: 'Button Group',
    category: 'buttons',
    description: 'Segmented group of related actions',
    defaultProps: {
      options: ['Day', 'Week', 'Month', 'Quarter'],
    },
    defaultStyles: {
      desktop: {
        default: {
          display: 'inline-flex',
          borderRadius: 'var(--tok-radius-sm)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          overflow: 'hidden',
        },
      },
    },
  },
  {
    type: 'loadingButton',
    name: 'Stateful Action Button',
    category: 'buttons',
    description: 'Interactive button cycling idle, loading, and success states',
    defaultProps: { text: 'Deploy Build', subtext: 'Deploying...' },
    defaultStyles: {
      desktop: {
        default: {
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: 'var(--tok-accent)',
          color: 'var(--tok-accent-contrast)',
          paddingTop: '10px',
          paddingBottom: '10px',
          paddingLeft: '18px',
          paddingRight: '18px',
          borderRadius: 'var(--tok-radius-sm)',
          fontSize: '14px',
          fontWeight: '600',
          borderStyle: 'none',
          cursor: 'pointer',
        },
      },
    },
  },

  // 3. INTERACTIVE ELEMENTS
  {
    type: 'input',
    name: 'Text Input Field',
    category: 'interactive',
    description: 'Labeled text field with focus & validation ring',
    defaultProps: { label: 'Workspace Name', placeholder: 'e.g. Northstar Design System', inputType: 'text' },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          backgroundColor: 'var(--tok-bg-canvas)',
          color: 'var(--tok-text-primary)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-sm)',
          paddingTop: '9px',
          paddingBottom: '9px',
          paddingLeft: '12px',
          paddingRight: '12px',
          fontSize: '14px',
        },
      },
    },
  },
  {
    type: 'select',
    name: 'Dropdown Select',
    category: 'interactive',
    description: 'Accessible option selector',
    defaultProps: { label: 'Deployment Region', options: ['Europe West', 'US East', 'Asia Pacific'] },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          backgroundColor: 'var(--tok-bg-canvas)',
          color: 'var(--tok-text-primary)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-sm)',
          paddingTop: '9px',
          paddingBottom: '9px',
          paddingLeft: '12px',
          paddingRight: '12px',
          fontSize: '14px',
        },
      },
    },
  },
  {
    type: 'checkbox',
    name: 'Checkbox Control',
    category: 'interactive',
    description: 'Interactive boolean checkbox',
    defaultProps: { label: 'Enable strict token inheritance', checked: true },
    defaultStyles: {
      desktop: { default: { fontSize: '14px', color: 'var(--tok-text-primary)' } },
    },
  },
  {
    type: 'radioGroup',
    name: 'Radio Group',
    category: 'interactive',
    description: 'Mutually exclusive choice list',
    defaultProps: { label: 'Billing Cycle', options: ['Monthly', 'Annual (Save 20%)'] },
    defaultStyles: {
      desktop: { default: { fontSize: '14px', color: 'var(--tok-text-primary)' } },
    },
  },
  {
    type: 'toggle',
    name: 'Toggle Switch',
    category: 'interactive',
    description: 'Interactive on/off switch',
    defaultProps: { label: 'Automatic Version Snapshots', checked: true },
    defaultStyles: {
      desktop: { default: { fontSize: '14px', color: 'var(--tok-text-primary)' } },
    },
  },
  {
    type: 'slider',
    name: 'Range Slider',
    category: 'interactive',
    description: 'Numeric range scrubber with live value readout',
    defaultProps: { label: 'Grid Density', value: 64, min: 0, max: 100 },
    defaultStyles: {
      desktop: { default: { width: '100%', color: 'var(--tok-text-primary)' } },
    },
  },
  {
    type: 'tabs',
    name: 'Interactive Tabs',
    category: 'interactive',
    description: 'Multi-panel tabbed content switcher',
    defaultProps: {
      items: [
        { label: 'Overview', description: 'Core architectural tokens, spacing scale, and grid cadence.' },
        { label: 'Specification', description: 'WCAG AA contrast pairs and responsive breakpoint rules.' },
        { label: 'Changelog', description: 'v2.4 adds multi-slot component overrides and CSS exports.' },
      ],
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '16px',
          paddingBottom: '16px',
          paddingLeft: '16px',
          paddingRight: '16px',
        },
      },
    },
  },
  {
    type: 'accordion',
    name: 'Accordion Disclosure',
    category: 'interactive',
    description: 'Collapsible FAQ or detail sections',
    defaultProps: {
      items: [
        { label: 'How do Design Tokens cascade?', description: 'Tokens map to CSS variables at the root frame so theme switches update all bound components instantly.' },
        { label: 'Can custom code be exported?', description: 'Every element tree compiles cleanly to HTML/CSS/JS, React TSX, Vue 3, Svelte, or Web Components.' },
      ],
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          backgroundColor: 'var(--tok-bg-canvas)',
        },
      },
    },
  },
  {
    type: 'modalTrigger',
    name: 'Modal Dialog',
    category: 'interactive',
    description: 'Trigger button that opens an interactive modal dialog',
    defaultProps: {
      text: 'Open Confirm Dialog',
      label: 'Publish Component Package',
      subtext: 'This will snapshot all design tokens and generate a clean release bundle.',
    },
    defaultStyles: {
      desktop: { default: {} },
    },
  },
  {
    type: 'drawerTrigger',
    name: 'Slide-Over Drawer',
    category: 'interactive',
    description: 'Trigger opening a side drawer panel',
    defaultProps: {
      text: 'Open Inspector Drawer',
      label: 'Component Audit',
      subtext: 'Inspect accessibility contrast, slot bindings, and responsive overrides.',
    },
    defaultStyles: { desktop: { default: {} } },
  },
  {
    type: 'tooltip',
    name: 'Tooltip & Popover',
    category: 'interactive',
    description: 'Hover tooltip and click popover disclosure',
    defaultProps: {
      text: 'Hover or click for token specs',
      subtext: 'Bound to --tok-accent · Contrast ratio 4.8:1',
    },
    defaultStyles: { desktop: { default: {} } },
  },
  {
    type: 'toastTrigger',
    name: 'Toast Notification',
    category: 'interactive',
    description: 'Triggerable status toast banner',
    defaultProps: {
      text: 'Show Toast Notification',
      subtext: 'Design tokens synchronized across 14 components.',
    },
    defaultStyles: { desktop: { default: {} } },
  },

  // 4. ANIMATIONS
  {
    type: 'animatedBox',
    name: 'Entrance Motion Card',
    category: 'animations',
    description: 'Pre-configured animated container with timeline control',
    defaultProps: { text: 'Animated Entrance Block', subtext: 'Plays slide-up keyframe sequence on load or trigger.' },
    defaultAnimation: { preset: 'slideUp', durationMs: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', repeat: '1', timelineOrder: 1 },
    defaultStyles: {
      desktop: {
        default: {
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '20px',
          paddingBottom: '20px',
          paddingLeft: '20px',
          paddingRight: '20px',
          width: '100%',
        },
      },
    },
  },
  {
    type: 'animatedBox',
    name: 'Floating Motion Surface',
    category: 'animations',
    description: 'Continuous gentle float loop element',
    defaultProps: { text: 'Continuous Float Element', subtext: 'Compositor-only transform loop.' },
    defaultAnimation: { preset: 'float', durationMs: 2400, easing: 'ease-in-out', repeat: 'infinite', timelineOrder: 2 },
    defaultStyles: {
      desktop: {
        default: {
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '20px',
          paddingBottom: '20px',
          paddingLeft: '20px',
          paddingRight: '20px',
          width: '100%',
        },
      },
    },
  },

  // 5. LAYOUT
  {
    type: 'section',
    name: 'Section Container',
    category: 'layout',
    description: 'Full-width vertical section container',
    defaultProps: {},
    defaultStyles: {
      desktop: {
        default: {
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          width: '100%',
          paddingTop: '24px',
          paddingBottom: '24px',
          paddingLeft: '24px',
          paddingRight: '24px',
          borderWidth: '1px',
          borderStyle: 'dashed',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
        },
      },
    },
  },
  {
    type: 'flexRow',
    name: 'Flex Row',
    category: 'layout',
    description: 'Horizontal auto-layout flex container',
    defaultProps: {},
    defaultStyles: {
      desktop: {
        default: {
          display: 'flex',
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '16px',
          width: '100%',
          paddingTop: '16px',
          paddingBottom: '16px',
          paddingLeft: '16px',
          paddingRight: '16px',
          borderWidth: '1px',
          borderStyle: 'dashed',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-sm)',
        },
      },
      mobile: {
        default: {
          flexDirection: 'column',
          alignItems: 'stretch',
        },
      },
    },
  },
  {
    type: 'grid',
    name: 'Responsive 2-Col Grid',
    category: 'layout',
    description: 'CSS Grid layout collapsing to 1 column on mobile',
    defaultProps: {},
    defaultStyles: {
      desktop: {
        default: {
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '16px',
          width: '100%',
          paddingTop: '16px',
          paddingBottom: '16px',
          paddingLeft: '16px',
          paddingRight: '16px',
          borderWidth: '1px',
          borderStyle: 'dashed',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
        },
      },
      mobile: {
        default: {
          gridTemplateColumns: '1fr',
        },
      },
    },
  },
  {
    type: 'spacer',
    name: 'Vertical Spacer',
    category: 'layout',
    description: 'Adjustable breathing room spacer',
    defaultProps: {},
    defaultStyles: {
      desktop: { default: { width: '100%', height: '32px' } },
    },
  },
  {
    type: 'divider',
    name: 'Hairline Divider',
    category: 'layout',
    description: '1px token-colored horizontal rule',
    defaultProps: {},
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          height: '1px',
          backgroundColor: 'var(--tok-border)',
          marginTop: '8px',
          marginBottom: '8px',
        },
      },
    },
  },

  // 6. TEXT & CONTENT
  {
    type: 'heading',
    name: 'Display Heading',
    category: 'text',
    description: 'Semantic H1–H3 headline bound to display font',
    defaultProps: { text: 'Precision Interface Architecture', tag: 'h2' },
    defaultStyles: {
      desktop: {
        default: {
          fontFamily: 'var(--tok-font-display)',
          fontSize: '30px',
          fontWeight: '700',
          lineHeight: '1.2',
          color: 'var(--tok-text-primary)',
        },
      },
      mobile: {
        default: { fontSize: '24px' },
      },
    },
  },
  {
    type: 'paragraph',
    name: 'Body Paragraph',
    category: 'text',
    description: 'Readable body copy with balanced measure',
    defaultProps: {
      text: 'Compose modular design systems with centralized tokens, responsive breakpoints, and multi-framework code export.',
    },
    defaultStyles: {
      desktop: {
        default: {
          fontFamily: 'var(--tok-font-body)',
          fontSize: '15px',
          lineHeight: '1.6',
          color: 'var(--tok-text-secondary)',
          maxWidth: '65ch',
        },
      },
    },
  },
  {
    type: 'list',
    name: 'Structured List',
    category: 'text',
    description: 'Clean bulleted specification list',
    defaultProps: {
      items: [
        { label: 'Centralized Design Tokens with light and dark presets' },
        { label: 'State overrides for hover, focus, active, disabled, and loading' },
        { label: 'Visual event triggers paired with sequential animations' },
      ],
    },
    defaultStyles: {
      desktop: {
        default: {
          fontSize: '14px',
          color: 'var(--tok-text-primary)',
          lineHeight: '1.7',
        },
      },
    },
  },
  {
    type: 'quote',
    name: 'Editorial Quote',
    category: 'text',
    description: 'Clean pull quote with attribution',
    defaultProps: {
      text: 'Good design is as little design as possible — clarity through structure, proportion, and restraint.',
      subtext: 'Dieter Rams · Industrial Design Principle',
    },
    defaultStyles: {
      desktop: {
        default: {
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '20px',
          paddingBottom: '20px',
          paddingLeft: '24px',
          paddingRight: '24px',
          width: '100%',
        },
      },
    },
  },
  {
    type: 'codeBlock',
    name: 'Code Snippet',
    category: 'text',
    description: 'Monospace syntax block with copy button',
    defaultProps: {
      text: `const tokens = {\n  accent: 'var(--tok-accent)',\n  radius: 'var(--tok-radius-md)'\n};`,
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          fontFamily: 'var(--tok-font-mono)',
          fontSize: '13px',
          backgroundColor: '#0F172A',
          color: '#E2E8F0',
          paddingTop: '16px',
          paddingBottom: '16px',
          paddingLeft: '16px',
          paddingRight: '16px',
          borderRadius: 'var(--tok-radius-md)',
        },
      },
    },
  },

  // 7. ICONS
  {
    type: 'iconBadge',
    name: 'Vector Icon Feature',
    category: 'icons',
    description: 'Crisp Lucide icon paired with label',
    defaultProps: { iconName: 'Layers', text: 'Modular Token Layer' },
    defaultStyles: {
      desktop: {
        default: {
          display: 'inline-flex',
          alignItems: 'center',
          gap: '10px',
          color: 'var(--tok-text-primary)',
          fontSize: '14px',
          fontWeight: '600',
        },
      },
    },
  },

  // 8. IMAGES & MEDIA
  {
    type: 'image',
    name: 'Studio Image',
    category: 'media',
    description: 'Responsive image frame with alt text and corner radius',
    defaultProps: {
      src: '/src/assets/images/minimal_product_object_1796309596890.jpg',
      alt: 'Precision aluminum audio controller',
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          height: '240px',
          borderRadius: 'var(--tok-radius-md)',
          overflow: 'hidden',
        },
      },
    },
  },
  {
    type: 'audioPlayer',
    name: 'Audio Player Widget',
    category: 'media',
    description: 'Interactive audio playback bar with play/pause state',
    defaultProps: { text: 'Studio Acoustic Test 04', subtext: '02:14 · 48kHz PCM' },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '14px',
          paddingBottom: '14px',
          paddingLeft: '16px',
          paddingRight: '16px',
        },
      },
    },
  },
  {
    type: 'carousel',
    name: 'Media Carousel',
    category: 'media',
    description: 'Interactive multi-slide gallery with next/prev controls',
    defaultProps: {
      items: [
        { label: 'Architectural Workspace', value: '/src/assets/images/architectural_studio_hero_1796309595711.jpg' },
        { label: 'Tactile Dial Hardware', value: '/src/assets/images/minimal_product_object_1796309596890.jpg' },
      ],
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          borderRadius: 'var(--tok-radius-lg)',
          overflow: 'hidden',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
        },
      },
    },
  },

  // 9. FORMS
  {
    type: 'formGroup',
    name: 'Validated Contact Form',
    category: 'forms',
    description: 'Complete form with field validation and submit state feedback',
    defaultProps: {
      label: 'Request Design Review',
      text: 'Submit Request',
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '24px',
          paddingBottom: '24px',
          paddingLeft: '24px',
          paddingRight: '24px',
        },
      },
    },
  },

  // 10. NAVIGATION
  {
    type: 'navbar',
    name: 'Top Navigation Bar',
    category: 'navigation',
    description: 'Three-zone single-line header bar',
    defaultProps: {
      text: 'Northstar',
      options: ['Components', 'Tokens', 'Patterns', 'Docs'],
      label: 'Get Started',
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          backgroundColor: 'var(--tok-bg-canvas)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '14px',
          paddingBottom: '14px',
          paddingLeft: '20px',
          paddingRight: '20px',
        },
      },
    },
  },
  {
    type: 'breadcrumbs',
    name: 'Breadcrumbs Trail',
    category: 'navigation',
    description: 'Hierarchical path navigation',
    defaultProps: { options: ['Workspace', 'Design System', 'Buttons', 'Primary'] },
    defaultStyles: {
      desktop: { default: { fontSize: '13px', color: 'var(--tok-text-secondary)' } },
    },
  },
  {
    type: 'pagination',
    name: 'Pagination Controls',
    category: 'navigation',
    description: 'Interactive page number switcher',
    defaultProps: { value: 1, max: 5 },
    defaultStyles: {
      desktop: { default: {} },
    },
  },
  {
    type: 'stepper',
    name: 'Progress Stepper',
    category: 'navigation',
    description: 'Interactive multi-step workflow indicator',
    defaultProps: { options: ['Structure', 'Tokens', 'Interactions', 'Export'], value: 2 },
    defaultStyles: {
      desktop: { default: { width: '100%' } },
    },
  },

  // 11. CARDS
  {
    type: 'metricCard',
    name: 'KPI Metric Card',
    category: 'cards',
    description: 'Tabular numeral metric card with delta',
    defaultProps: { label: 'Component Adoption', text: '94.2%', subtext: '+12.4% vs last quarter' },
    defaultStyles: {
      desktop: {
        default: {
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '20px',
          paddingBottom: '20px',
          paddingLeft: '20px',
          paddingRight: '20px',
          width: '100%',
        },
      },
    },
  },
  {
    type: 'testimonialCard',
    name: 'Testimonial Card',
    category: 'cards',
    description: 'Attributable customer quote card',
    defaultProps: {
      text: 'Moving our component library into a token-driven studio cut UI regression bugs by 62% across four product squads.',
      label: 'Elena Rostova',
      subtext: 'VP of Product Design · Meridian Systems',
    },
    defaultStyles: {
      desktop: {
        default: {
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '24px',
          paddingBottom: '24px',
          paddingLeft: '24px',
          paddingRight: '24px',
          width: '100%',
        },
      },
    },
  },

  // 12. TABLES
  {
    type: 'table',
    name: 'Data Table',
    category: 'tables',
    description: 'Structured table with tabular numeric columns',
    defaultProps: {
      columns: ['Component', 'Category', 'Variants', 'Bundle Size'],
      rows: [
        ['Primary Button', 'Buttons', '6', '1.4 KB'],
        ['Data Grid', 'Tables', '4', '4.8 KB'],
        ['Token Modal', 'Interactive', '3', '2.9 KB'],
        ['Spark Chart', 'Charts', '5', '3.2 KB'],
      ],
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          backgroundColor: 'var(--tok-bg-canvas)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          overflow: 'hidden',
        },
      },
    },
  },

  // 13. CHARTS
  {
    type: 'chart',
    name: 'SVG Bar Chart',
    category: 'charts',
    description: 'Crisp vector bar chart with hover tooltips',
    defaultProps: {
      label: 'Weekly Component Builds',
      chartType: 'bar',
      chartData: [
        { label: 'Mon', value: 42 },
        { label: 'Tue', value: 68 },
        { label: 'Wed', value: 54 },
        { label: 'Thu', value: 89 },
        { label: 'Fri', value: 76 },
      ],
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '20px',
          paddingBottom: '20px',
          paddingLeft: '20px',
          paddingRight: '20px',
        },
      },
    },
  },
  {
    type: 'chart',
    name: 'SVG Line Trend Chart',
    category: 'charts',
    description: 'Vector trendline chart',
    defaultProps: {
      label: 'Design Token Coverage (%)',
      chartType: 'line',
      chartData: [
        { label: 'W1', value: 48 },
        { label: 'W2', value: 62 },
        { label: 'W3', value: 74 },
        { label: 'W4', value: 86 },
        { label: 'W5', value: 94 },
      ],
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '20px',
          paddingBottom: '20px',
          paddingLeft: '20px',
          paddingRight: '20px',
        },
      },
    },
  },

  // 14. EFFECTS
  {
    type: 'glassPanel',
    name: 'Frosted Glass Effect Panel',
    category: 'effects',
    description: 'Backdrop blur translucent surface container',
    defaultProps: {
      text: 'Frosted Backdrop Surface',
      subtext: 'Uses backdrop-filter blur and subtle hairline luminance.',
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          backgroundColor: 'rgba(255, 255, 255, 0.65)',
          backdropFilter: 'blur(12px)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'rgba(148, 163, 184, 0.35)',
          borderRadius: 'var(--tok-radius-lg)',
          paddingTop: '24px',
          paddingBottom: '24px',
          paddingLeft: '24px',
          paddingRight: '24px',
          boxShadow: 'var(--tok-shadow-md)',
        },
      },
    },
  },

  // 15. STATES
  {
    type: 'stateSkeleton',
    name: 'Loading Skeleton State',
    category: 'states',
    description: 'Shimmering placeholder skeleton for loading states',
    defaultProps: { label: 'Loading Preview State' },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '20px',
          paddingBottom: '20px',
          paddingLeft: '20px',
          paddingRight: '20px',
        },
      },
    },
  },
  {
    type: 'stateAlert',
    name: 'Status Alert (Success/Error)',
    category: 'states',
    description: 'Accessible semantic feedback alert with explicit label & icon',
    defaultProps: {
      variant: 'primary',
      label: 'Validation Passed',
      text: 'All contrast checks meet WCAG AA standards across light and dark themes.',
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '14px',
          paddingBottom: '14px',
          paddingLeft: '16px',
          paddingRight: '16px',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          backgroundColor: 'var(--tok-bg-surface)',
        },
      },
    },
  },

  // 16. COMPOSITE & CUSTOM
  {
    type: 'heroComposite',
    name: 'Hero Split Section',
    category: 'custom',
    description: 'Complete hero banner with headline, subcopy, CTA, and photography',
    defaultProps: {},
    defaultStyles: {
      desktop: {
        default: {
          display: 'grid',
          gridTemplateColumns: '1.15fr 0.85fr',
          gap: '28px',
          alignItems: 'center',
          width: '100%',
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-lg)',
          paddingTop: '32px',
          paddingBottom: '32px',
          paddingLeft: '32px',
          paddingRight: '32px',
        },
      },
      mobile: {
        default: {
          gridTemplateColumns: '1fr',
          paddingTop: '20px',
          paddingBottom: '20px',
          paddingLeft: '20px',
          paddingRight: '20px',
        },
      },
    },
    buildChildren: () => [
      {
        id: generateElementId('col'),
        type: 'section',
        name: 'Hero Copy Column',
        category: 'layout',
        props: {},
        styles: {
          desktop: {
            default: { display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'flex-start' },
          },
        },
        interactions: [],
        animation: { ...DEFAULT_ANIMATION },
        conditions: [],
        dataBindings: {},
        children: [
          {
            id: generateElementId('h'),
            type: 'heading',
            name: 'Hero Headline',
            category: 'text',
            props: { text: 'Design Systems Built Without Constraints', tag: 'h1' },
            styles: {
              desktop: {
                default: {
                  fontFamily: 'var(--tok-font-display)',
                  fontSize: '34px',
                  fontWeight: '700',
                  lineHeight: '1.15',
                  color: 'var(--tok-text-primary)',
                },
              },
              mobile: { default: { fontSize: '26px' } },
            },
            interactions: [],
            animation: { ...DEFAULT_ANIMATION, preset: 'slideUp', durationMs: 360 },
            conditions: [],
            dataBindings: {},
            children: [],
          },
          {
            id: generateElementId('p'),
            type: 'paragraph',
            name: 'Hero Lead',
            category: 'text',
            props: {
              text: 'Assemble responsive layouts, bind centralized design tokens, configure interactive state machines, and export production-ready code.',
            },
            styles: {
              desktop: {
                default: { fontSize: '15px', lineHeight: '1.6', color: 'var(--tok-text-secondary)' },
              },
            },
            interactions: [],
            animation: { ...DEFAULT_ANIMATION },
            conditions: [],
            dataBindings: {},
            children: [],
          },
          {
            id: generateElementId('cta'),
            type: 'button',
            name: 'Hero Primary CTA',
            category: 'buttons',
            props: { text: 'Start Building ({{clicks}})' },
            styles: {
              desktop: {
                default: {
                  backgroundColor: 'var(--tok-accent)',
                  color: 'var(--tok-accent-contrast)',
                  paddingTop: '11px',
                  paddingBottom: '11px',
                  paddingLeft: '22px',
                  paddingRight: '22px',
                  borderRadius: 'var(--tok-radius-sm)',
                  fontSize: '14px',
                  fontWeight: '600',
                  borderStyle: 'none',
                  cursor: 'pointer',
                },
                hover: { opacity: '0.9', transform: 'translateY(-1px)' },
              },
            },
            interactions: [
              {
                id: generateElementId('act'),
                trigger: 'click',
                action: 'setState',
                stateKey: 'clicks',
                stateValue: '1',
              },
            ],
            animation: { ...DEFAULT_ANIMATION },
            conditions: [],
            dataBindings: {},
            children: [],
          },
        ],
      },
      {
        id: generateElementId('img'),
        type: 'image',
        name: 'Hero Studio Visual',
        category: 'media',
        props: {
          src: '/src/assets/images/architectural_studio_hero_1796309595711.jpg',
          alt: 'Modern architectural design studio workspace',
        },
        styles: {
          desktop: {
            default: {
              width: '100%',
              height: '250px',
              borderRadius: 'var(--tok-radius-md)',
              overflow: 'hidden',
            },
          },
        },
        interactions: [],
        animation: { ...DEFAULT_ANIMATION, preset: 'fadeIn', durationMs: 420 },
        conditions: [],
        dataBindings: {},
        children: [],
      },
    ],
  },
  {
    type: 'pricingTable',
    name: 'Pricing Comparison Grid',
    category: 'custom',
    description: '2-tier pricing table with clear limits and action buttons',
    defaultProps: {
      items: [
        {
          label: 'Studio Core',
          value: '$0 / month',
          badge: 'For independent creators',
          description: 'Unlimited local canvases · Full built-in library · HTML & React export',
        },
        {
          label: 'Team System',
          value: '$29 / seat',
          badge: 'For scaling product teams',
          description: 'Shared Design Tokens · Version diffs · Multi-framework SDK & Plugin API',
        },
      ],
    },
    defaultStyles: {
      desktop: { default: { width: '100%' } },
    },
  },
  {
    type: 'footerComposite',
    name: 'Clean Site Footer',
    category: 'custom',
    description: 'Minimalist structured footer with links and copyright',
    defaultProps: {
      text: 'Atelier UI Studio',
      subtext: 'Precision Component Architecture · 2026',
      options: ['Documentation', 'Design Tokens', 'Component Spec', 'Changelog'],
    },
    defaultStyles: {
      desktop: {
        default: {
          width: '100%',
          backgroundColor: 'var(--tok-bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--tok-border)',
          borderRadius: 'var(--tok-radius-md)',
          paddingTop: '20px',
          paddingBottom: '20px',
          paddingLeft: '24px',
          paddingRight: '24px',
        },
      },
    },
  },
  {
    type: 'customHtmlBlock',
    name: 'Custom HTML / JS Component',
    category: 'custom',
    description: 'Isolated custom markup slot with safe sandboxed preview',
    defaultProps: {
      label: 'Custom Markup Slot',
      customHtml:
        '<div style="padding:16px;border:1px dashed var(--tok-border);border-radius:8px;"><strong>Custom Component Slot</strong><p style="margin:6px 0 0;opacity:0.8;font-size:13px;">Edit custom HTML, CSS, and properties in the inspector.</p></div>',
    },
    defaultStyles: {
      desktop: { default: { width: '100%' } },
    },
  },
];

export function createInitialPages(): PageDocument[] {
  const heroDef = BUILTIN_LIBRARY.find((d) => d.type === 'heroComposite')!;
  const navDef = BUILTIN_LIBRARY.find((d) => d.type === 'navbar')!;
  const tabsDef = BUILTIN_LIBRARY.find((d) => d.type === 'tabs')!;
  const metricDef = BUILTIN_LIBRARY.find((d) => d.type === 'metricCard')!;
  const chartDef = BUILTIN_LIBRARY.find((d) => d.type === 'chart' && d.defaultProps.chartType === 'bar')!;
  const footerDef = BUILTIN_LIBRARY.find((d) => d.type === 'footerComposite')!;

  const landingRoot: UIElementNode = {
    id: 'page_root_1',
    type: 'section',
    name: 'Page Canvas Root',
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
    children: [
      instantiateLibraryElement(navDef),
      instantiateLibraryElement(heroDef),
      {
        id: generateElementId('grid'),
        type: 'grid',
        name: 'Metrics & Activity Grid',
        category: 'layout',
        props: {},
        styles: {
          desktop: {
            default: {
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '20px',
              width: '100%',
            },
          },
          mobile: {
            default: { gridTemplateColumns: '1fr' },
          },
        },
        interactions: [],
        animation: { ...DEFAULT_ANIMATION },
        conditions: [],
        dataBindings: {},
        children: [instantiateLibraryElement(metricDef), instantiateLibraryElement(chartDef)],
      },
      instantiateLibraryElement(tabsDef),
      instantiateLibraryElement(footerDef),
    ],
  };

  const formDef = BUILTIN_LIBRARY.find((d) => d.type === 'formGroup')!;
  const tableDef = BUILTIN_LIBRARY.find((d) => d.type === 'table')!;

  const dashboardRoot: UIElementNode = {
    id: 'page_root_2',
    type: 'section',
    name: 'Dashboard Root',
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
    },
    interactions: [],
    animation: { ...DEFAULT_ANIMATION },
    conditions: [],
    dataBindings: {},
    children: [
      instantiateLibraryElement(navDef),
      instantiateLibraryElement(tableDef),
      instantiateLibraryElement(formDef),
    ],
  };

  return [
    {
      id: 'page_landing',
      name: 'Landing Showcase',
      slug: 'landing-showcase',
      root: landingRoot,
      variables: {
        clicks: '0',
        activeView: 'overview',
        planMode: 'pro',
      },
    },
    {
      id: 'page_dashboard',
      name: 'Operations Console',
      slug: 'operations-console',
      root: dashboardRoot,
      variables: {
        filterStatus: 'active',
        clicks: '0',
      },
    },
  ];
}
