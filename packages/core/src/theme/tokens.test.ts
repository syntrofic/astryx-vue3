// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * 令牌决议（tokens.ts / tokenValues / tokenReferences）测试。
 * 官方来源：.reference/.../core/src/theme/tokens.ts 等。
 */

import {describe, expect, it} from 'vitest';
import {defineTheme} from './defineTheme';
import {
  resolveThemeToken,
  resolveThemeTokens,
  tokenVar,
  tokenVars,
} from './tokens';
import {tokenDefaults} from './tokenDefaults';

describe('tokenVar / tokenVars', () => {
  it('wraps a token name in var()', () => {
    expect(tokenVar('--color-accent')).toBe('var(--color-accent)');
    expect(tokenVar('--spacing-4')).toBe('var(--spacing-4)');
  });

  it('lists every default token as a var() reference', () => {
    const keys = Object.keys(tokenDefaults);
    expect(keys.length).toBeGreaterThan(100);
    expect(Object.keys(tokenVars)).toHaveLength(keys.length);
    expect(tokenVars['--color-accent']).toBe('var(--color-accent)');
    expect(tokenVars['--radius-container']).toBe('var(--radius-container)');
  });
});

describe('resolveThemeTokens', () => {
  it('resolves light-dark() defaults per mode', () => {
    const light = resolveThemeTokens(null, {mode: 'light'});
    const dark = resolveThemeTokens(null, {mode: 'dark'});
    expect(light['--color-accent']).toBe('#0064E0');
    expect(dark['--color-accent']).toBe('#0171E3');
    expect(light['--color-background-surface']).toBe('#FFFFFF');
    expect(dark['--color-background-surface']).toBe('#1F1F22');
    expect(light['--spacing-4']).toBe('1rem');
    expect(dark['--spacing-4']).toBe('1rem');
  });

  it('follows var() references between tokens', () => {
    const light = resolveThemeTokens(null, {mode: 'light'});
    // --color-text-info: var(--color-text-blue) -> light-dark(#042F97, #AFD7FF)
    expect(light['--color-text-info']).toBe('#042F97');
    const dark = resolveThemeTokens(null, {mode: 'dark'});
    expect(dark['--color-text-info']).toBe('#AFD7FF');
    // --radius-chat: var(--radius-container) -> 12px
    expect(light['--radius-chat']).toBe('12px');
    // --duration-exit: var(--duration-fast) -> 175ms
    expect(light['--duration-exit']).toBe('175ms');
  });

  it('evaluates the color-mix() defaults to concrete colors', () => {
    const light = resolveThemeTokens(null, {mode: 'light'});
    expect(light['--color-syntax-added']).not.toContain('color-mix(');
    expect(light['--color-syntax-added']).toMatch(/^rgba?\(/);
    expect(light['--color-syntax-removed']).not.toContain('color-mix(');
  });

  it('leaves no unresolved var() references in the default set', () => {
    for (const mode of ['light', 'dark'] as const) {
      const tokens = resolveThemeTokens(null, {mode});
      const unresolved = Object.entries(tokens).filter(([, value]) =>
        value.includes('var('),
      );
      expect(unresolved).toEqual([]);
    }
  });

  it('applies a theme token override for the requested mode', () => {
    const theme = defineTheme({
      name: 'ocean',
      tokens: {'--color-accent': ['#0077B6', '#48CAE4']},
    });
    expect(
      resolveThemeTokens(theme, {mode: 'light'})['--color-accent'],
    ).toBe('#0077B6');
    expect(resolveThemeTokens(theme, {mode: 'dark'})['--color-accent']).toBe(
      '#48CAE4',
    );
  });

  it('re-declares dependent status roles when a source token is themed', () => {
    const theme = defineTheme({
      name: 'blue-brand',
      tokens: {'--color-text-blue': ['#111111', '#EEEEEE']},
    });
    const light = resolveThemeTokens(theme, {mode: 'light'});
    // --color-text-info aliases --color-text-blue in the theme scope.
    expect(light['--color-text-info']).toBe('#111111');
    expect(light['--color-icon-info']).toBe('#111111');
    expect(light['--color-border-info']).toBe('#111111');
    expect(resolveThemeTokens(theme, {mode: 'dark'})['--color-icon-info']).toBe(
      '#EEEEEE',
    );
  });

  it('keeps a themed --radius-container pointing --radius-chat at it', () => {
    const theme = defineTheme({
      name: 'round',
      tokens: {'--radius-container': '18px'},
    });
    const tokens = resolveThemeTokens(theme, {mode: 'light'});
    expect(tokens['--radius-container']).toBe('18px');
    expect(tokens['--radius-chat']).toBe('18px');
  });

  it('resolves local tokens for the theme but omits them from the result', () => {
    const theme = defineTheme({
      name: 'local',
      localTokens: {'--brand-accent': ['#ABCDEF', '#123456']},
    });
    const light = resolveThemeTokens(theme, {mode: 'light'});
    const dark = resolveThemeTokens(theme, {mode: 'dark'});
    expect(light['--brand-accent']).toBeUndefined();
    expect(dark['--brand-accent']).toBeUndefined();
    // Local tokens still resolve references for the rest of the graph.
    expect(light['--color-accent']).toBe('#0064E0');
  });

  it('resolves explicit __inputTokens sides instead of parsing light-dark()', () => {
    const theme = defineTheme({
      name: 'input-tokens',
      tokens: {'--color-accent': ['light-dark(#fff, #000)', '#1A2B3C']},
    });
    // The light side string is literally `light-dark(...)`; __inputTokens keeps
    // it as the authored light value.
    expect(
      resolveThemeTokens(theme, {mode: 'light'})['--color-accent'],
    ).toBe('light-dark(#fff, #000)');
    expect(resolveThemeTokens(theme, {mode: 'dark'})['--color-accent']).toBe(
      '#1A2B3C',
    );
  });
});

describe('resolveThemeToken', () => {
  it('returns one token and honors the fallback', () => {
    expect(
      resolveThemeToken(null, '--color-accent', {mode: 'dark'}),
    ).toBe('#0171E3');
    expect(
      resolveThemeToken(null, '--not-a-token', {mode: 'light'}),
    ).toBe('');
    expect(
      resolveThemeToken(null, '--not-a-token', {
        mode: 'light',
        fallback: 'red',
      }),
    ).toBe('red');
  });
});
