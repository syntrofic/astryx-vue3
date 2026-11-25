// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, inject, type InjectionKey, type Ref} from 'vue';
import {formatColor, parseColor} from '../color';
import {useTheme} from '../useTheme';
import {sharedKey} from '../../utils/sharedRealm';
import {
  ALL_SYNTAX_KEYS,
  resolveSyntaxTokenForMode,
  type SyntaxThemeDefinition,
  type SyntaxThemeTokenKey,
} from './defineSyntaxTheme';

export const syntaxThemeKey: InjectionKey<Ref<SyntaxThemeDefinition>> =
  sharedKey('vue-context/SyntaxThemeContext', 1);

export interface UseSyntaxThemeReturn {
  /** Syntax theme name */
  name: string;
  /** Resolved effective mode ('light' | 'dark') */
  mode: 'light' | 'dark';
  /**
   * Resolve a syntax token to its raw CSS value for the current color mode.
   *
   * @example
   * const keywordColor = token('keyword'); // "#0064E0" in light mode
   */
  token: (name: SyntaxThemeTokenKey) => string;
  /**
   * All syntax tokens resolved for the current color mode.
   */
  tokens: Record<SyntaxThemeTokenKey, string>;
}

const DIFF_TINT_STRENGTH = 0.25;

/**
 * The colour `color-mix(in srgb, <colour> <strength>, transparent)` paints, as
 * a value a canvas can use. Returns undefined for a colour the shared parser
 * does not read (the CSS default then stands).
 */
function mixWithTransparent(
  colour: string,
  strength: number,
): string | undefined {
  const parsed = parseColor(colour);
  return parsed ? formatColor({...parsed, a: parsed.a * strength}) : undefined;
}

export function useSyntaxTheme(): UseSyntaxThemeReturn | null {
  const theme = inject(syntaxThemeKey, null);
  if (!theme) return null;

  const page = useTheme();
  const tokens = computed(() => {
    const effectiveMode = page.mode;
    const resolved: Partial<Record<SyntaxThemeTokenKey, string>> = {};
    for (const key of ALL_SYNTAX_KEYS) {
      const input = theme.value.__inputTokens[key];
      if (input !== undefined) {
        resolved[key] = resolveSyntaxTokenForMode(input, effectiveMode);
      }
    }
    // A diff row slot the theme did not set follows its CSS default; a canvas
    // consumer needs a colour it can paint, so the marker slots take the
    // theme's own resolved punctuation colour and the row paints derive from
    // the enclosing page theme's resolved tokens (the same mix the CSS
    // default makes), never from a probe outside the nearest Theme.
    for (const key of ALL_SYNTAX_KEYS) {
      if (resolved[key] !== undefined) {
        continue;
      }
      const fallback = theme.value.tokens[key] ?? '';
      if (key === 'added-marker' || key === 'removed-marker') {
        resolved[key] = resolved.punctuation ?? fallback;
      } else if (key === 'added' || key === 'removed') {
        const base = page.token(
          key === 'added' ? '--color-success-muted' : '--color-error-muted',
        );
        resolved[key] =
          mixWithTransparent(base, DIFF_TINT_STRENGTH) ?? fallback;
      } else {
        resolved[key] = fallback;
      }
    }
    return resolved as Record<SyntaxThemeTokenKey, string>;
  });

  return {
    get name() { return theme.value.name; },
    get mode() { return page.mode; },
    token: name => tokens.value[name] ?? '',
    get tokens() { return tokens.value; },
  };
}
