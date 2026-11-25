// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * defineTheme 纯函数测试：继承 / 令牌覆盖 / 组件覆盖 / localTokens / onDark。
 * 官方来源：.reference/.../core/src/theme/defineTheme.ts
 */

import {beforeEach, describe, expect, it} from 'vitest';
import {defineTheme, isDefinedTheme} from './defineTheme';
import {
  getRegisteredTheme,
  registerTheme,
  resetThemes,
} from './themeRegistry';
import {resolveThemeTokens} from './tokens';

beforeEach(() => {
  resetThemes();
});

describe('defineTheme', () => {
  it('keeps string tokens as-is and converts [light, dark] tuples', () => {
    const theme = defineTheme({
      name: 'ocean',
      tokens: {
        '--color-accent': ['#0077B6', '#48CAE4'],
        '--radius-container': '16px',
        '--color-text-primary': '#0A1317',
      },
    });

    // Key order follows input order.
    expect(theme.tokens).toEqual({
      '--color-accent': 'light-dark(#0077B6, #48CAE4)',
      '--radius-container': '16px',
      '--color-text-primary': '#0A1317',
    });
    // The raw tuple survives for programmatic (canvas/SVG) consumers.
    expect(theme.__inputTokens).toEqual({
      '--color-accent': ['#0077B6', '#48CAE4'],
      '--radius-container': '16px',
      '--color-text-primary': '#0A1317',
    });
    expect(theme.name).toBe('ocean');
    expect(theme.__built).toBeUndefined();
  });

  it('registers the theme by name for SSR-safe resolution', () => {
    const theme = defineTheme({name: 'registered', tokens: {}});
    expect(getRegisteredTheme('registered')).toBe(theme);
    expect(getRegisteredTheme(null)).toBeNull();
    expect(getRegisteredTheme('missing')).toBeNull();
  });

  it('is idempotent on the registry and replaces by name', () => {
    const first = defineTheme({name: 'same', tokens: {'--color-accent': '#1'}});
    const second = defineTheme({name: 'same', tokens: {'--color-accent': '#2'}});
    expect(getRegisteredTheme('same')).toBe(second);
    expect(getRegisteredTheme('same')).not.toBe(first);
  });

  describe('extends', () => {
    it('inherits base tokens with the child winning', () => {
      const base = defineTheme({
        name: 'base',
        tokens: {
          '--color-accent': '#111111',
          '--radius-element': '6px',
        },
      });
      const child = defineTheme({
        name: 'child',
        extends: base,
        tokens: {'--color-accent': '#222222'},
      });

      expect(child.tokens['--color-accent']).toBe('#222222');
      expect(child.tokens['--radius-element']).toBe('6px');
      // __inputTokens inherit too.
      expect(child.__inputTokens).toMatchObject({
        '--color-accent': '#222222',
        '--radius-element': '6px',
      });
    });

    it('deep-merges component overrides per style key and property', () => {
      const base = defineTheme({
        name: 'base-components',
        tokens: {},
        components: {
          button: {
            base: {fontWeight: '600', borderRadius: '4px'},
            'variant:secondary': {backgroundColor: '#EEEEEE'},
          },
        },
      });
      const child = defineTheme({
        name: 'child-components',
        extends: base,
        components: {
          button: {
            base: {borderRadius: '8px'},
          },
          card: {
            base: {borderRadius: '12px'},
          },
        },
      });

      expect(child.components).toEqual({
        button: {
          base: {fontWeight: '600', borderRadius: '8px'},
          'variant:secondary': {backgroundColor: '#EEEEEE'},
        },
        card: {base: {borderRadius: '12px'}},
      });
    });

    it('inherits and merges onDark/onLight surfaces', () => {
      const base = defineTheme({
        name: 'base-media',
        tokens: {},
        onDark: {tokens: {'--color-accent': '#FFFFFF'}},
      });
      const child = defineTheme({
        name: 'child-media',
        extends: base,
        onDark: {tokens: {'--color-text-primary': '#F0F0F0'}},
      });

      expect(child.__onDark?.tokens['color-scheme']).toBe('dark');
      expect(child.__onDark?.tokens['--color-accent']).toBe('#FFFFFF');
      expect(child.__onDark?.tokens['--color-text-primary']).toBe('#F0F0F0');
      expect(child.__onLight?.tokens['color-scheme']).toBe('light');
    });

    it('is flat: resolved values are self-contained, not references to base', () => {
      const base = defineTheme({
        name: 'flat-base',
        tokens: {'--color-accent': ['#000000', '#FFFFFF']},
      });
      const child = defineTheme({name: 'flat-child', extends: base});
      expect(child.tokens['--color-accent']).toBe(
        'light-dark(#000000, #FFFFFF)',
      );
    });

    it('refuses a plain object that only looks like a theme', () => {
      const notATheme = {name: 'fake', tokens: {'--color-accent': '#000000'}};
      expect(isDefinedTheme(notATheme)).toBe(true);
      expect(() =>
        defineTheme({
          name: 'child',
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          extends: notATheme as any,
        }),
      ).toThrow(/extends.*must be a theme from defineTheme/);
    });

    it('refuses an undefined extends field', () => {
      expect(() =>
        defineTheme({
          name: 'child',
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          extends: undefined as any,
        }),
      ).toThrow(/extends.*must be a theme from defineTheme/);
    });
  });

  describe('localTokens', () => {
    it('resolves and enrolls local tokens with owner + lineage metadata', () => {
      const theme = defineTheme({
        name: 'enrolled',
        tokens: {},
        localTokens: {'--brand-accent': ['#ABCDEF', '#123456']},
      });
      expect(theme.localTokens).toEqual({
        '--brand-accent': 'light-dark(#ABCDEF, #123456)',
      });
      expect(theme.__localTokenOwners).toEqual({
        '--brand-accent': 'enrolled',
      });
      expect(theme.__localTokenLineage).toEqual(['enrolled']);
    });

    it('inherits local tokens through extends and extends the lineage', () => {
      const base = defineTheme({
        name: 'base-local',
        tokens: {},
        localTokens: {'--brand-accent': '#ABCDEF'},
      });
      const child = defineTheme({
        name: 'child-local',
        extends: base,
        tokens: {},
      });
      expect(child.localTokens).toEqual({'--brand-accent': '#ABCDEF'});
      expect(child.__localTokenOwners).toEqual({
        '--brand-accent': 'base-local',
      });
      expect(child.__localTokenLineage).toEqual(['base-local', 'child-local']);
    });

    it('refuses a local token declared in both maps', () => {
      expect(() =>
        defineTheme({
          name: 'conflict',
          tokens: {'--color-accent': '#000000'},
          localTokens: {'--color-accent': '#111111'},
        }),
      ).toThrow(/cannot be declared in both tokens and localTokens/);
    });

    it('refuses an invalid CSS custom-property name', () => {
      expect(() =>
        defineTheme({
          name: 'bad-name',
          tokens: {},
          localTokens: {'brand-accent': '#111111'},
        }),
      ).toThrow(/must be a valid CSS custom-property name/);
    });

    it('refuses an explicitly undefined localTokens field', () => {
      expect(() =>
        defineTheme({
          name: 'undefined-local',
          tokens: {},
          localTokens: undefined,
        }),
      ).toThrow(/localTokens is undefined/);
    });
  });

  describe('trimmed authoring fields', () => {
    it('throws for each trimmed field', () => {
      const fields = [
        ['icons', {}],
        ['iconVariants', ['outline']],
        ['indicators', {}],
      ] as const;
      for (const [field, value] of fields) {
        expect(() =>
          defineTheme({
            name: `trimmed-${field}`,
            tokens: {},
            [field]: value,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
          } as any),
        ).toThrow(new RegExp(`\`${field}\` is not ported`));
      }
    });

    it('accepts `motion` (tempo / character / MotionScaleConfig)', () => {
      const theme = defineTheme({name: 'trimmed-motion-ok', motion: {tempo: 1.2}});
      expect(theme.tokens['--duration-medium']).toBe('492ms');
      expect(theme.tokens['--_astryx-motion-tempo']).toBe('1.2');
    });
  });

  describe('palette', () => {
    it('accepts a themePalette-shaped value and merges its tokens', () => {
      const theme = defineTheme({
        name: 'palette-theme',
        palette: {
          kind: 'theme-palette',
          tokens: {'--color-accent': 'light-dark(#111111, #EEEEEE)'},
          components: {},
        },
        tokens: {'--color-text-primary': '#000000'},
      });
      expect(theme.tokens['--color-accent']).toBe(
        'light-dark(#111111, #EEEEEE)',
      );
      expect(theme.tokens['--color-text-primary']).toBe('#000000');
      expect(theme.__inputTokens?.['--color-accent']).toBe(
        'light-dark(#111111, #EEEEEE)',
      );
    });

    it('refuses a plain seed object', () => {
      expect(() =>
        defineTheme({
          name: 'bad-palette',
          tokens: {},
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          palette: {accent: '#5b3cc4'} as any,
        }),
      ).toThrow(/must be made by themePalette\(\)/);
    });
  });

  it('resolved themes are self-contained for token resolution', () => {
    const theme = defineTheme({
      name: 'resolved',
      tokens: {'--color-accent': ['#0077B6', '#48CAE4']},
    });
    expect(resolveThemeTokens(theme, {mode: 'light'})['--color-accent']).toBe(
      '#0077B6',
    );
  });

  it('registerTheme can register a built theme object directly', () => {
    const built = {name: 'vendored', __built: true as const, tokens: {}};
    registerTheme(built);
    expect(getRegisteredTheme('vendored')).toBe(built);
  });
});

describe('isDefinedTheme', () => {
  it('accepts a defineTheme result and refuses non-objects', () => {
    expect(isDefinedTheme(defineTheme({name: 'ok', tokens: {}}))).toBe(true);
    expect(isDefinedTheme(null)).toBe(false);
    expect(isDefinedTheme('neutral')).toBe(false);
    expect(isDefinedTheme({name: 'x'})).toBe(false);
    expect(isDefinedTheme({name: 'x', tokens: {}, styles: {}})).toBe(false);
  });
});
