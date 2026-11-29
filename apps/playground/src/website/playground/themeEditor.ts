// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of the theme-editor data layer in apps/docsite/src/app/playground/
// (themePresets.ts + themeEditorConstants.ts, compacted into one module).

/**
 * @file themeEditor.ts
 * @input @syntrofic/core/theme token machinery
 * @output preset spacing scales, token categories, custom-theme state shape,
 *   and the serializer that turns edits into defineTheme source.
 * @position Playground theme-editor tab — applies edits live via preview-theme.
 */
import {
  tokenDefaults,
  type ThemeDefinitionInput,
} from '@syntrofic/core/theme';

/** The four presets upstream ships (UNIFIED_PRESETS). */
export const SPACING_PRESETS = [
  {value: 'compact', label: 'Compact', base: 0.75},
  {value: 'default', label: 'Default', base: 1},
  {value: 'comfortable', label: 'Comfortable', base: 1.25},
  {value: 'gigantic', label: 'Gigantic', base: 1.5},
] as const;

export type SpacingPreset = (typeof SPACING_PRESETS)[number]['value'];

/**
 * Spacing scale steps 0..12 in half-steps, scaled by the preset base. Token
 * names are the theme contract's `--spacing-N` / `--spacing-N-5`; one step is
 * 0.25rem at the default (1x) base.
 */
export function buildSpacingScale(base: number): Record<string, string> {
  const out: Record<string, string> = {};
  for (let step = 0; step <= 12; step += 0.5) {
    const key = step % 1 === 0 ? String(step) : String(step).replace('.', '-');
    out[`--spacing-${key}`] = `${+(0.25 * base * step).toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}rem`;
  }
  return out;
}

/** Token categories shown in the Tokens panel (mirrors upstream constants). */
export const COLOR_CATEGORIES = [
  {key: 'surface', label: 'Surface', prefixes: ['--color-background', '--color-surface']},
  {key: 'text', label: 'Text', prefixes: ['--color-text']},
  {key: 'border', label: 'Border', prefixes: ['--color-border']},
  {key: 'accent', label: 'Accent', prefixes: ['--color-accent', '--color-on-accent', '--color-neutral']},
  {key: 'feedback', label: 'Feedback', prefixes: ['--color-info', '--color-success', '--color-error', '--color-warning']},
] as const;

export const TYPOGRAPHY_CATEGORIES = [
  {key: 'font', label: 'Font family', prefixes: ['--font-family']},
  {key: 'size', label: 'Font size', prefixes: ['--font-size', '--text-size']},
  {key: 'weight', label: 'Font weight', prefixes: ['--font-weight']},
  {key: 'leading', label: 'Line height', prefixes: ['--line-height']},
] as const;

/** All editable tokens, resolved from the flat tokenDefaults map. */
export function tokensForPrefixes(prefixes: readonly string[]): string[] {
  return Object.keys(tokenDefaults)
    .filter(name => prefixes.some(p => name.startsWith(p)))
    .sort();
}

/** Custom theme state: token overrides keyed by token name (without `--astryx-`). */
export interface CustomThemeState {
  /** Base preset spacing scale applied under token overrides. */
  spacingPreset: SpacingPreset;
  /** Token overrides, values are CSS strings or light-dark tuples joined with ` | `. */
  tokens: Record<string, string>;
}

export const DEFAULT_CUSTOM_THEME: CustomThemeState = {
  spacingPreset: 'default',
  tokens: {},
};

/**
 * Merge custom state into a ThemeDefinitionInput consumable by the preview.
 */
export function customThemeDefinition(
  state: CustomThemeState,
): {tokens: Record<string, unknown>} {
  const preset = SPACING_PRESETS.find(p => p.value === state.spacingPreset) ?? SPACING_PRESETS[1];
  const spacing = buildSpacingScale(preset.base);
  return {tokens: {...spacing, ...state.tokens}};
}

/**
 * Serialize the custom theme as defineTheme source for the `<name>-theme.ts`
 * download in the Export popover (mirrors upstream generateThemeCode).
 */
export function generateThemeCode(state: CustomThemeState, name = 'custom'): string {
  const preset = SPACING_PRESETS.find(p => p.value === state.spacingPreset) ?? SPACING_PRESETS[1];
  const spacing = buildSpacingScale(preset.base);
  const entries = Object.entries({...spacing, ...state.tokens})
    .map(([key, value]) => `      '${key}': '${value}',`)
    .join('\n');
  return `import {defineTheme} from '@astryxdesign/core/theme';

export const ${name.replace(/[^a-zA-Z0-9_$]/g, '')}Theme = defineTheme({
  name: '${name}',
  tokens: {
    light: {
${entries}
    },
  },
});
`;
}

export type {ThemeDefinitionInput};
