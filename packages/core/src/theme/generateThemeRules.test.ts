// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * 主题 CSS 生成测试（generateThemeRules.ts）。
 * 官方来源：.reference/.../core/src/theme/generateThemeRules.ts
 */

import {describe, expect, it} from 'vitest';
import {defineTheme} from './defineTheme';
import {
  generateAdaptationCSS,
  generateOnMediaCSS,
  generateThemeCSS,
  generateThemeRules,
  generateThemeRulesSplit,
  inlinePaddingSides,
  radiusCorners,
  THEME_LAYER_ORDER,
} from './generateThemeRules';

describe('generateThemeCSS', () => {
  it('emits the official layer order', () => {
    expect(THEME_LAYER_ORDER).toBe('@layer reset, astryx-base, astryx-theme;');
  });

  it('wraps token overrides in the official @scope with a :scope block', () => {
    const theme = defineTheme({
      name: 'ocean',
      tokens: {
        '--color-accent': ['#0077B6', '#48CAE4'],
        '--radius-container': '16px',
      },
    });
    const {component, prose} = generateThemeCSS(theme);

    expect(component).toContain(
      `@scope ([data-astryx-theme="ocean"]) to ([data-astryx-theme]) {
  :scope {
    --color-accent: light-dark(#0077B6, #48CAE4);
    --radius-container: 16px;
    --radius-chat: var(--radius-container);
  }
}`,
    );
    // Prose defaults come from the same generator (see the prose suite below).
    expect(prose.startsWith('@scope ([data-astryx-theme="ocean"])')).toBe(
      true,
    );
  });

  it('emits the body font rule when the theme declares one', () => {
    const theme = defineTheme({
      name: 'fonts',
      tokens: {'--font-family-body': 'Figtree'},
    });
    expect(generateThemeCSS(theme).component).toContain(
      `  :scope {
    font-family: var(--font-family-body);
  }`,
    );
  });

  it('re-declares dependent status roles a themed source implies', () => {
    const theme = defineTheme({
      name: 'aliases',
      tokens: {
        '--color-text-blue': ['#111111', '#EEEEEE'],
        '--radius-container': '18px',
      },
    });
    expect(generateThemeCSS(theme).component).toContain(
      `@scope ([data-astryx-theme="aliases"]) to ([data-astryx-theme]) {
  :scope {
    --color-text-blue: light-dark(#111111, #EEEEEE);
    --radius-container: 18px;
    --color-text-info: var(--color-text-blue);
    --color-on-info-muted: var(--color-text-blue);
    --color-icon-info: var(--color-text-info);
    --color-border-info: var(--color-text-info);
    --radius-chat: var(--radius-container);
  }
}`,
    );
  });

  it('emits prose element defaults inside the same bounded @scope', () => {
    const prose = generateThemeCSS(
      defineTheme({name: 'prose', tokens: {}}),
    ).prose;
    expect(prose).toBe(
      `@scope ([data-astryx-theme="prose"]) to ([data-astryx-theme]) {
  :where(h1, h2, h3, h4, h5, h6) {
    font-family: var(--font-family-heading);
    color: var(--color-text-primary);
  }

  :where(h1) {
    font-size: var(--text-heading-1-size);
    font-weight: var(--text-heading-1-weight);
    line-height: var(--text-heading-1-leading);
  }

  :where(h2) {
    font-size: var(--text-heading-2-size);
    font-weight: var(--text-heading-2-weight);
    line-height: var(--text-heading-2-leading);
  }

  :where(h3) {
    font-size: var(--text-heading-3-size);
    font-weight: var(--text-heading-3-weight);
    line-height: var(--text-heading-3-leading);
  }

  :where(h4) {
    font-size: var(--text-heading-4-size);
    font-weight: var(--text-heading-4-weight);
    line-height: var(--text-heading-4-leading);
  }

  :where(h5) {
    font-size: var(--text-heading-5-size);
    font-weight: var(--text-heading-5-weight);
    line-height: var(--text-heading-5-leading);
  }

  :where(h6) {
    font-size: var(--text-heading-6-size);
    font-weight: var(--text-heading-6-weight);
    line-height: var(--text-heading-6-leading);
  }

  :where(p) {
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    font-weight: var(--text-body-weight);
    line-height: var(--text-body-leading);
    color: var(--color-text-primary);
  }

  :where(small) {
    font-size: var(--text-supporting-size);
    font-weight: var(--text-supporting-weight);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }

  :where(code, pre) {
    font-family: var(--font-family-code);
    font-size: var(--text-code-size);
    line-height: var(--text-code-leading);
  }

  :where(hr) {
    border: none;
    border-top: 1px solid var(--color-border);
  }
}`,
    );
  });
});

describe('generateThemeRulesSplit', () => {
  it('puts :where() prose rules in the reset layer and the rest in the theme layer', () => {
    const theme = defineTheme({
      name: 'split',
      tokens: {'--color-accent': '#FF0000'},
    });
    const split = generateThemeRulesSplit(theme);
    expect(split.prose.length).toBe(11);
    expect(split.prose.every(rule => rule.trimStart().startsWith(':where('))).toBe(
      true,
    );
    expect(split.component.length).toBe(
      generateThemeRules(theme).length - split.prose.length,
    );
    expect(split.component[0]).toContain(':scope {');
  });
});

describe('component overrides', () => {
  it('targets stable classes + reflected data-* attributes', () => {
    const theme = defineTheme({
      name: 'comp',
      tokens: {},
      components: {
        button: {
          base: {borderRadius: '6px'},
          'variant:secondary': {backgroundColor: '#EEE'},
          'variant:destructive+size:sm': {padding: '2px 6px'},
        },
      },
    });
    const {component} = generateThemeCSS(theme);
    expect(component).toContain(
      `  .astryx-button {
    border-radius: 6px;
    --_button-radius: 6px;
  }`,
    );
    expect(component).toContain(
      `  .astryx-button[data-variant="secondary"] {
    background-color: #EEE;
  }`,
    );
    expect(component).toContain(
      '  .astryx-button[data-variant="destructive"][data-size="sm"] {',
    );
  });

  it('emits hover with the disabled guard and active with the press model', () => {
    const theme = defineTheme({
      name: 'pseudo',
      tokens: {},
      components: {
        button: {
          base: {
            backgroundColor: '#EEE',
            ':hover': {backgroundColor: '#DDD'},
            ':active': {backgroundColor: '#CCC'},
          },
        },
      },
    });
    const {component} = generateThemeCSS(theme);
    expect(component).toContain(
      `.astryx-button:hover:where(:not(:disabled,[aria-disabled="true"])) {`,
    );
    expect(component).toContain('@media not all and (pointer: coarse) {');
    expect(component).toContain('@media (pointer: coarse) {');
    expect(component).toContain('data-astryx-press="on"');
  });

  it('expands radius corners and container padding through derived vars', () => {
    const theme = defineTheme({
      name: 'derived',
      tokens: {},
      components: {
        card: {base: {borderRadius: '8px', padding: '20px'}},
      },
    });
    const {component} = generateThemeCSS(theme);
    expect(component).toContain('--astryx-card-padding: 20px;');
    expect(component).toContain('--_card-radius: 8px;');
    expect(component).toContain('--_container-radius-top-left: 8px;');
    expect(component).toContain('--_container-radius-start-start: initial;');
  });

  it('publishes only Card and Dialog corners, with later logical longhands taking precedence', () => {
    const {component} = generateThemeCSS(defineTheme({
      name: 'corners', tokens: {}, components: {
        dialog: {base: {borderRadius: '2px 3px 4px 5px', borderEndEndRadius: '6px'}},
        'dropdown-menu': {base: {borderRadius: '9px'}},
      },
    }));
    expect(component).toContain('--_container-radius-bottom-left: 5px;');
    expect(component).toContain('--_container-radius-end-end: 6px;');
    expect(component).not.toContain('--_container-radius-end-end: initial;');
    expect(component).toContain('--_dropdown-menu-radius: 9px;');
    expect(component).not.toContain('--_dropdown-menu-radius-top-left');
    expect(component).not.toContain('--_container-radius-top-left: 9px;');
  });

  it('projects each tab padding side independently into the tab and its list edge', () => {
    const {component} = generateThemeCSS(defineTheme({
      name: 'tabs', tokens: {}, components: {
        tab: {base: {paddingInline: '0 1rem', paddingInlineEnd: '14px'}},
        'tab-menu': {base: {paddingInlineStart: '4px'}},
      },
    }));
    expect(component).toContain('--_tab-inset-inline-start: 0px;');
    expect(component).toContain('--_tab-inset-inline-end: 14px;');
    expect(component).toContain('--_tab-list-inset-start: 0px;');
    expect(component).toContain('--_tab-list-inset-end: 14px;');
    expect(component).toContain('--_tab-inset-inline-start: 4px;');
    expect(component).not.toContain('--_tab-list-inset-start: 4px;');
    expect(inlinePaddingSides('paddingInline', 'calc(1rem + 2px) 0')).toEqual({start: 'calc(1rem + 2px)', end: '0px'});
    expect(inlinePaddingSides('paddingInline', '1px 2px 3px')).toBeNull();
  });

  it('expands per-corner radii from the border-radius shorthand', () => {
    expect(radiusCorners('0 0 6px 6px')).toEqual(['0', '0', '6px', '6px']);
    expect(radiusCorners('8px 4px / 2px')).toEqual([
      '8px 2px',
      '4px 2px',
      '8px 2px',
      '4px 2px',
    ]);
    expect(radiusCorners('calc(1rem / 2)')).toEqual([
      'calc(1rem / 2)',
      'calc(1rem / 2)',
      'calc(1rem / 2)',
      'calc(1rem / 2)',
    ]);
  });

  it('emits @dark mode blocks for the root-mode, page-scheme and preference branches', () => {
    const theme = defineTheme({
      name: 'modes',
      tokens: {},
      components: {
        button: {base: {'@dark': {backgroundColor: '#333'}}},
      },
    });
    const {component} = generateThemeCSS(theme);
    expect(component).toContain(
      ':is(.astryx-button):where(:scope[data-theme="dark"] *):where(:not(:scope [data-astryx-media] *)) {',
    );
    expect(component).toContain(
      ':where(html[data-astryx-scheme="dark"] *) {',
    );
    expect(component).toContain('@media (prefers-color-scheme: dark) {');
    expect(component).toContain(
      ':where(html:not([data-astryx-scheme]) *) {',
    );
  });

  it('re-emits heading weight props after authored rules', () => {
    const theme = defineTheme({
      name: 'heading',
      tokens: {},
      components: {heading: {base: {fontWeight: '600'}}},
    });
    const {component} = generateThemeCSS(theme);
    expect(component).toContain(
      '  .astryx-heading[data-weight="normal"] { font-weight: var(--font-weight-normal); }',
    );
    expect(component).toContain(
      '  .astryx-heading[data-weight="bold"] { font-weight: var(--font-weight-bold); }',
    );
  });

  it('re-emits Text size props when the theme touches text', () => {
    const theme = defineTheme({
      name: 'text-types',
      tokens: {},
      components: {text: {base: {color: 'red'}}},
    });
    const {component} = generateThemeCSS(theme);
    expect(component).toContain(
      '  .astryx-text[data-size="xsm"] { font-size: var(--font-size-xs); }',
    );
    expect(component).toContain(
      '  .astryx-text[data-color="accent"] { color: var(--color-text-accent); }',
    );
  });
});

describe('trimmed generators', () => {
  it('emits the on-media tokens in their respective surface contexts', () => {
    const theme = defineTheme({
      name: 'media',
      tokens: {},
      onDark: {tokens: {'--color-accent': '#fff'}},
    });
    const css = generateOnMediaCSS(theme);
    expect(css).toContain('[data-astryx-media="dark"] {');
    expect(css).toContain('color-scheme: dark;');
    expect(css).toContain('--color-accent: #fff;');
    expect(css).toContain('[data-astryx-media="light"] {');
    expect(css).toContain('color-scheme: light;');
    expect(generateThemeCSS(theme).component).toContain(css);
  });

  it('emits no adaptation CSS (adaptation compiler not ported)', () => {
    const theme = defineTheme({name: 'adapt', tokens: {}});
    expect(generateAdaptationCSS(theme)).toEqual({component: '', prose: ''});
  });
});
