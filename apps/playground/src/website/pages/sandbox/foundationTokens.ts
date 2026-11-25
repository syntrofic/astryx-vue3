// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {tokenDefaults, type DefinedTheme} from '@syntrofic/core/theme';

export function colorSides(value: string): [string, string] | null {
  const trimmed = value.trim();
  if (!trimmed.startsWith('light-dark(') || !trimmed.endsWith(')')) return null;
  const contents = trimmed.slice(11, -1);
  let nesting = 0;
  for (let index = 0; index < contents.length; index++) {
    const char = contents[index];
    if (char === '(') nesting++;
    else if (char === ')') nesting--;
    else if (char === ',' && nesting === 0) return [contents.slice(0, index).trim(), contents.slice(index + 1).trim()];
  }
  return null;
}

export function tokenValue(theme: DefinedTheme | undefined, token: string, mode: 'light' | 'dark' = 'light'): string {
  const custom = theme?.__inputTokens?.[token];
  const side = mode === 'light' ? 0 : 1;
  if (Array.isArray(custom)) return String(custom[side] ?? '');
  const authored = typeof custom === 'string' ? custom : theme?.tokens[token] ?? tokenDefaults[token] ?? '';
  return colorSides(authored)?.[side] ?? authored;
}

export function tokenNames(theme: DefinedTheme | undefined, prefix: string, order: string[] = []): string[] {
  const tokens = Array.from(new Set([...Object.keys(tokenDefaults), ...Object.keys(theme?.tokens ?? {})]));
  const position = new Map(order.map((name, index) => [name, index]));
  return tokens.filter(name => name.startsWith(prefix)).sort((a, b) =>
    (position.get(a) ?? order.length) - (position.get(b) ?? order.length) ||
    a.localeCompare(b, undefined, {numeric: true}));
}

export const radiusOrder = ['--radius-none', '--radius-inner', '--radius-element', '--radius-container',
  '--radius-page', '--radius-chat', '--radius-full'];
export const durationOrder = ['--duration-fast-min', '--duration-fast', '--duration-fast-max',
  '--duration-medium-min', '--duration-medium', '--duration-medium-max', '--duration-slow-min',
  '--duration-slow', '--duration-slow-max'];

export const typographySamples = {
  'heading-1': 'Page Title', 'heading-2': 'Section Title', 'heading-3': 'Card Heading',
  'heading-4': 'Subsection', 'heading-5': 'Group Label', 'heading-6': 'Overline',
  'display-1': '$12,450', 'display-2': '98.7%', 'display-3': 'Welcome',
  large: 'Intro paragraph', body: 'Body text for reading', label: 'Form Label',
  code: 'const x = 42;', supporting: 'Helper text',
};
