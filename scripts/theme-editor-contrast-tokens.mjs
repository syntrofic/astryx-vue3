// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Resolved-token snapshots and before/after comparison for Vue themes.
 * @input built Vue theme descriptors or generated `${slug}.js` module text
 * @output per-mode resolved token maps, immutable snapshots, and precise diffs
 * @position Standalone equivalent of the fixed editor's `resolvedTokens` and
 *   base-comparison half. Vue built descriptors are serializable data, so this
 *   helper can evaluate them without the fixed CLI's cache-busting file copy.
 */

import {colorForMode, resolveCssVars, parseContrastColor} from './theme-editor-contrast-color.mjs';
import {readColor} from './theme-editor-css-color.mjs';

/** @param {unknown} value @param {'light'|'dark'} mode */
export function tokenValueForMode(value, mode) {
  if (Array.isArray(value)) return String(value[mode === 'dark' ? 1 : 0] ?? value[0] ?? '');
  return colorForMode(value, mode);
}

const hexColor = ({rgb, alpha}) => {
  const channel = x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0');
  const base = `#${channel(rgb[0])}${channel(rgb[1])}${channel(rgb[2])}`;
  if (alpha >= 1) return base;
  return `${base}${Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, '0')}`;
};

/**
 * Resolve one flat token map in one mode. Exact and embedded `var()` references
 * iterate through the map, `light-dark()` chooses the mode, and color functions
 * whose inputs become fixed are reduced to hex so comparisons are semantic.
 * @param {Record<string, unknown>} input @param {'light'|'dark'} mode
 */
export function resolveFlatTokens(input, mode, {normalizeColors = true} = {}) {
  const chosen = {};
  for (const [token, value] of Object.entries(input ?? {})) {
    if (value != null) chosen[token] = tokenValueForMode(value, mode);
  }
  const out = {};
  for (const [token, value] of Object.entries(chosen)) {
    const resolved = resolveCssVars(value, chosen, {mode});
    if (normalizeColors && /^(?:--color-|--syntax-|--focus-outline-color)/.test(token)) {
      const read = readColor(resolved);
      out[token] = read ? hexColor(read) : resolved;
    } else out[token] = resolved;
  }
  return out;
}

/**
 * Resolve a built Vue theme descriptor in light and dark modes. If Core's
 * `resolveThemeTokens` is supplied it is used first; the local implementation
 * is the built-artifact fallback (built descriptors already carry inherited
 * tokens, so no React or module-cache copying is needed).
 */
export function resolveThemeDescriptorModes(theme, {modes = ['light', 'dark'], resolveThemeTokens} = {}) {
  const result = {};
  for (const mode of modes) {
    result[mode] = resolveThemeTokens
      ? {...resolveThemeTokens(theme, {mode})}
      : resolveFlatTokens({...(theme?.localTokens ?? {}), ...(theme?.tokens ?? {})}, mode);
  }
  return result;
}

/** Stable token snapshot: sorted keys plus undefined-free plain values. */
export function tokenSnapshot(tokens, {label = 'theme'} = {}) {
  const entries = {};
  for (const key of Object.keys(tokens ?? {}).sort()) entries[key] = String(tokens[key]);
  return {label, entries, digest: JSON.stringify(entries)};
}

/** Snapshots for all modes of a resolved-token result. */
export function resolvedTokenSnapshots(resolved, {label = 'theme'} = {}) {
  return Object.fromEntries(Object.entries(resolved ?? {}).map(([mode, tokens]) => [mode, tokenSnapshot(tokens, {label: `${label}:${mode}`})]));
}

/** Compare two flat token maps; values are compared after string conversion. */
export function compareTokenMaps(before = {}, after = {}) {
  const changed = [];
  for (const token of [...new Set([...Object.keys(before), ...Object.keys(after)])].sort()) {
    const a = before[token] == null ? undefined : String(before[token]);
    const b = after[token] == null ? undefined : String(after[token]);
    if (a !== b) changed.push({token, before: a, after: b});
  }
  return changed;
}

/** Compare before/after resolved modes, keyed by mode. */
export function compareResolvedTokens(before = {}, after = {}) {
  const out = {};
  for (const mode of [...new Set([...Object.keys(before), ...Object.keys(after)])].sort()) {
    out[mode] = compareTokenMaps(before[mode], after[mode]);
  }
  return out;
}

/**
 * Fixed-editor `withoutNullTokens` behavior: the writes a theme causes versus
 * its base are token values that differ from the base or were newly introduced.
 */
export function tokensCausedByTheme(resolved, baseResolved) {
  const out = {};
  for (const mode of Object.keys(resolved ?? {})) {
    const diff = compareTokenMaps(baseResolved?.[mode] ?? {}, resolved[mode] ?? {});
    out[mode] = Object.fromEntries(diff.filter(({after}) => after != null).map(({token, after}) => [token, after]));
  }
  return out;
}

/**
 * Extract a serializable built theme descriptor from generated `${slug}.js`
 * module text. Registry-backed fields are non-data and are supplied as null;
 * token/component resolution only needs data fields. This intentionally uses
 * `new Function` rather than module evaluation so an in-memory compile artifact
 * never has to be written to disk merely to bypass the ESM module cache.
 */
export function descriptorFromCompiledModule(source, {binding} = {}) {
  const text = Buffer.isBuffer(source) ? source.toString('utf8') : String(source ?? '');
  const name = binding ?? /export const\s+([A-Za-z_$][\w$]*)\s*=\s*\{/.exec(text)?.[1];
  if (!name) throw new Error('Compiled theme module has no exported theme object.');
  const start = text.indexOf(`export const ${name} =`);
  if (start < 0) throw new Error(`Compiled theme module does not export ${name}.`);
  const equals = text.indexOf('=', start);
  const open = text.indexOf('{', equals);
  if (open < 0) throw new Error(`Compiled theme export ${name} is not an object literal.`);
  let depth = 0;
  let quote = '';
  let end = -1;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === quote && text[i - 1] !== '\\') quote = '';
      continue;
    }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) {
      end = i + 1;
      break;
    }
  }
  if (end < 0) throw new Error(`Compiled theme export ${name} has an unterminated object literal.`);
  const literal = text.slice(open, end);
  try {
    const bottom = new Proxy(function () {}, {
      get: () => bottom,
      apply: () => undefined,
    });
    const shell = new Proxy({}, {has: () => true, get: (_target, property) => property === Symbol.unscopables ? undefined : bottom});
    return Function('shell', `with (shell) { return (${literal}); }`)(shell);
  } catch (error) {
    throw new Error(`Could not read compiled theme descriptor ${name}: ${error.message}`);
  }
}

/** Resolve generated module text directly; `output` may be a Map of compile artifacts. */
export function resolveCompiledArtifactTokens(sourceOrOutput, slug, options = {}) {
  let source = sourceOrOutput;
  if (sourceOrOutput instanceof Map) source = sourceOrOutput.get(`${slug}.js`);
  if (source == null) throw new Error(`Compiled artifact ${slug}.js is missing.`);
  const theme = descriptorFromCompiledModule(source, options);
  return {theme, resolved: resolveThemeDescriptorModes(theme, options)};
}

/**
 * Before/after compiled-artifact snapshot comparison. Inputs may be descriptor
 * objects, generated module text, or already-resolved mode maps; the return is
 * intentionally small and JSON serializable for compile/check JSON output.
 */
export function compareCompiledArtifacts(before, after, options = {}) {
  const resolve = input => {
    if (input?.resolved) return input.resolved;
    if (input?.tokens) return resolveThemeDescriptorModes(input, options);
    if (typeof input === 'string' || Buffer.isBuffer(input)) {
      return resolveThemeDescriptorModes(descriptorFromCompiledModule(input, options), options);
    }
    return input ?? {};
  };
  const a = resolve(before);
  const b = resolve(after);
  const modes = compareResolvedTokens(a, b);
  return {
    modes,
    changed: Object.values(modes).flat().length,
    snapshots: {
      before: resolvedTokenSnapshots(a, {label: options.beforeLabel ?? 'before'}),
      after: resolvedTokenSnapshots(b, {label: options.afterLabel ?? 'after'}),
    },
  };
}

/** Read a token through a resolved mode map, with an optional fallback chain. */
export function resolvedToken(tokens, token, fallback = '') {
  return tokens?.[token] ?? fallback;
}

/** Whether a color-looking resolved value is actually measurable. */
export function measurableColor(value) {
  return parseContrastColor(value) != null;
}
