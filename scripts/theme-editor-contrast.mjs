// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Whole-theme post-compile contrast analysis for the Vue theme editor.
 * @input a census, a newly compiled theme descriptor/artifact, and its base theme
 * @output fixed-editor-shaped openProblems (`{problem, fix}`), measurements, unchecked values, and token diffs
 * @position Public standalone integration point for the compile-chain owner.
 *   No compile-chain file is modified by this module.
 */

import {THEME_EDITOR_PREFIX} from './theme-editor-command.mjs';
import {makeCensusCompiler} from './theme-editor-contrast-census.mjs';
import {contrastProblemsPipeline} from './theme-editor-contrast-pipeline.mjs';
import {normalizeTargetMeta, baseComponentValue, wrapsOneControl} from './theme-editor-contrast-tables.mjs';
import {measurePairContrast, serializableContrastProblems, contrastColorHelpers} from './theme-editor-contrast-pairs.mjs';
import {compareResolvedTokens, resolveThemeDescriptorModes, tokensCausedByTheme} from './theme-editor-contrast-tokens.mjs';
import {resolveCssVars, contrastRatio, parseContrastColor, hexRgb, contrastAlphaOf} from './theme-editor-contrast-color.mjs';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const contrastCacheDirectory = join(fileURLToPath(new URL('..', import.meta.url)), 'node_modules/.cache/syntrofic-theme-census');
const repositoryRoot = fileURLToPath(new URL('..', import.meta.url));

/** Extract the first exported object literal from a small generated docs module. */
function exportedObjectLiteral(source, name) {
  const match = new RegExp(`export\\s+const\\s+${name}\\s*=`).exec(source);
  if (!match) return null;
  const start = source.indexOf('{', match.index + match[0].length);
  if (start < 0) return null;
  let depth = 0;
  let quote = null;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  for (let index = start; index < source.length; index++) {
    const char = source[index];
    const next = source[index + 1];
    if (lineComment) {
      if (char === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      if (char === '*' && next === '/') {
        blockComment = false;
        index++;
      }
      continue;
    }
    if (quote) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '/' && next === '/') {
      lineComment = true;
      index++;
      continue;
    }
    if (char === '/' && next === '*') {
      blockComment = true;
      index++;
      continue;
    }
    if (char === '\'' || char === '"' || char === '`') {
      quote = char;
      continue;
    }
    if (char === '{') depth++;
    else if (char === '}') {
      depth--;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  return null;
}

let oracleComponentDocsCache = null;

/**
 * Parse the pinned Core component docs used by the fixed editor. They are
 * static metadata modules; only the first `docs` object is evaluated. When the
 * reference checkout is absent the lookup degrades to no wrapped-control
 * knowledge, exactly the previous behavior.
 */
export function loadOracleComponentDocs() {
  if (oracleComponentDocsCache) return oracleComponentDocsCache;
  const out = {};
  const root = join(repositoryRoot, '.reference/node_modules/@astryxdesign/core/src');
  if (existsSync(root)) {
    for (const entry of readdirSync(root, {withFileTypes: true})) {
      if (!entry.isDirectory()) continue;
      const directory = join(root, entry.name);
      for (const file of readdirSync(directory, {withFileTypes: true})) {
        if (!file.isFile() || !file.name.endsWith('.doc.mjs')) continue;
        try {
          const source = readFileSync(join(directory, file.name), 'utf8');
          const literal = exportedObjectLiteral(source, 'docs');
          if (!literal) continue;
          const selfContained = literal.replace(/^(\s*)(anatomy|bestPractices|plugins),$/gm, '$1$2: undefined,');
          const doc = new Function(`return (${selfContained})`)();
          if (doc?.name) out[doc.name] = doc;
        } catch {
          // One malformed or non-static docs module never removes the rest.
        }
      }
    }
  }
  oracleComponentDocsCache = out;
  return out;
}

/**
 * Require the cached palette-tools bundle a census carries, or null. Kept
 * independent of the census-render module so this analysis layer never pulls
 * the vite import chain into a consumer that only measures.
 */
function loadPaletteToolsForCensus(census) {
  const file = census?.paletteToolsFile;
  if (typeof file !== 'string' || !/^tools-[\da-f]+\.cjs$/.test(file)) return null;
  try {
    const require = createRequire(import.meta.url);
    const loaded = require(join(contrastCacheDirectory, file));
    return typeof loaded?.generateTonalPalette === 'function' ? loaded : null;
  } catch {
    return null;
  }
}

/**
 * The neutral family's ramp in each mode, as the theme makes it — the fixed
 * editor's `familyRamp(cwd, slug, data, base, 'neutral')` read: the palette's
 * own neutral family when the theme's color settings define one; else the
 * grays grown from the theme's secondary text (every theme has its grays).
 *
 * The standalone layer has no project directory, so the dial path generates
 * the neutral family alone with the default recipe rather than the full
 * planned palette (the fixed editor regenerates every dial family together,
 * where cross-family coordination can move the neutrals of a multi-dial
 * theme). The grown-grays path is exact.
 *
 * @param {{settings: any[], base: any, tools: any, vibrancy?: number | null}} input
 * @returns {{light: Record<string, string>, dark: Record<string, string>} | null}
 */
export function familyRampNeutral({settings, base, tools, vibrancy}) {
  if (!tools) return null;
  const seedOf = value => {
    const rgb = parseContrastColor(value);
    return rgb && contrastAlphaOf(value) >= 1 ? hexRgb([rgb.r, rgb.g, rgb.b]) : null;
  };
  const dial = [...(settings ?? [])].reverse().find(
    x => x?.source === 'dial' && x.thing === 'neutral' && !x.on && !x.mode,
  );
  if (dial) {
    const seed = seedOf(dial.value);
    if (seed) {
      try {
        const generated = tools.generateTonalPalette({
          modeStrategy: 'light-and-dark',
          neutralProfile: 'custom',
          ...(vibrancy != null ? {vibrancy} : {}),
          families: [{id: 'neutral', seed, kind: 'neutral'}],
        });
        const ramp = generated?.palette?.neutral;
        if (ramp?.light && ramp?.dark) return ramp;
      } catch {
        // A seed the generator refuses reads as no palette neutral family.
      }
    }
  }
  if (typeof tools.grownGrays !== 'function') return null;
  const grown = mode => {
    const set = (settings ?? []).find(
      s =>
        s?.source === 'token' &&
        s.thing === '--color-text-secondary' &&
        !s.on &&
        !s.when &&
        !s.state &&
        (!s.mode || s.mode === mode),
    )?.value;
    const v = (set && parseContrastColor(set) ? set : null) ?? base?.[mode]?.['--color-text-secondary'];
    const rgb = v ? parseContrastColor(v) : null;
    return rgb ? tools.grownGrays(hexRgb([rgb.r, rgb.g, rgb.b]), mode) : null;
  };
  const light = grown('light');
  const dark = grown('dark');
  return light && dark ? {light, dark} : null;
}

const quote = value => {
  const text = String(value);
  return /^[A-Za-z0-9@/._-]+$/u.test(text) ? text : `'${text.replace(/'/gu, `'\\''`)}'`;
};
const modeFlag = (mode, multipleModes) => mode && multipleModes ? ` --mode ${mode}` : '';
const editorLine = (slug, thing, value, {on, when, state, mode, multipleModes = true} = {}) =>
  `${THEME_EDITOR_PREFIX} set ${slug} ${quote(thing)} ${quote(value)}${on ? ` --on ${on}` : ''}${when ? ` --when ${when}` : ''}${state ? ` --state ${state}` : ''}${modeFlag(mode, multipleModes)}`;

const camel = property => property.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const normalizeWhen = when => {
  const text = String(when ?? '').trim();
  if (!text) return '';
  const variant = /(?:^|\s)variant[=:]([\w-]+)/.exec(text)?.[1];
  return variant ? `variant:${variant}` : text.replace(/=/g, ':');
};
const displayWhen = when => normalizeWhen(when).replace(/^variant:/, 'variant ');

/** Read a nested component style value, including `@light`/`@dark` mode blocks. */
function styleEntryValue(value, mode) {
  if (value == null) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && !Array.isArray(value)) {
    const modal = value[`@${mode}`] ?? value[mode];
    if (modal != null) return styleEntryValue(modal, mode);
    const plain = Object.entries(value).find(([key]) => !key.startsWith('@') && !key.startsWith(':'))?.[1];
    return typeof plain === 'string' ? plain : null;
  }
  return null;
}

/**
 * Read the effective component override for a part. Base applies first; a
 * matching variant/style key then wins. `when` accepts census `variant=x`,
 * fixed-editor `variant:x`, or combined condition text.
 */
export function componentStyleValue(components, target, property, {when, mode = 'light'} = {}) {
  const blocks = components?.[target];
  if (!blocks) return null;
  const prop = camel(property);
  const wanted = normalizeWhen(when);
  const keys = ['base'];
  if (wanted) keys.push(wanted);
  // Census conditions occasionally use the rendered attribute spelling.
  if (wanted.startsWith('variant:')) keys.push(wanted.replace(':', '='));
  let found = null;
  for (const key of keys) {
    const value = styleEntryValue(blocks[key]?.[prop] ?? blocks[key]?.[property], mode);
    if (value != null) found = value;
  }
  return found;
}

/** Resolve one value in a mode against a resolved token map. */
function concrete(value, mode, tokens) {
  return resolveCssVars(value, tokens, {mode});
}

/**
 * Build the fixed contrast callback pair. Component styles are consulted first
 * because they are what the compiled theme actually paints; census token reads
 * are the fallback. Raw census values (notably transparent) remain meaningful.
 */
export function createPairValueReaders({resolved, baseResolved, components, baseComponents}) {
  const read = (pair, side, mode, tokens, blocks) => {
    const end = pair?.[side] ?? {};
    const target = end.target;
    const property = side === 'fg' ? 'color' : 'backgroundColor';
    const styled = target
      ? componentStyleValue(blocks, target, property, {when: pair.when, mode}) ??
        (side === 'bg' ? componentStyleValue(blocks, target, 'background', {when: pair.when, mode}) : null)
      : null;
    if (styled != null) return concrete(styled, mode, tokens);
    if (end.tokens?.length) {
      const token = end.tokens[0];
      if (tokens?.[token] != null) return concrete(tokens[token], mode, tokens);
    }
    if (end.raw != null) return concrete(end.raw, mode, tokens);
    return end.tokens?.length ? `var(${end.tokens[0]})` : null;
  };
  return {
    value: (pair, side, mode) => read(pair, side, mode, resolved?.[mode] ?? {}, components),
    baseValue: (pair, side, mode) => read(pair, side, mode, baseResolved?.[mode] ?? {}, baseComponents),
  };
}

function readableTextProblem(problem) {
  const when = displayWhen(problem.when);
  const sample = problem.sample ? ` (${JSON.stringify(problem.sample)})` : '';
  const over = problem.over ? ` over ${problem.over}` : '';
  return `text in ${problem.part}${when ? ` (${when})` : ''}${sample} is ${problem.ratio.toFixed(2)}:1 in ${problem.mode} (${problem.fg} on ${problem.bgPart}'s ${problem.bg}${over}); text needs 4.5:1`;
}

/** Pick black or white, whichever reads better on the measured opaque ground. */
function simpleTextRepair(ground) {
  const rgb = Array.isArray(ground) ? {r: ground[0], g: ground[1], b: ground[2], a: 1} : ground;
  if (!rgb) return null;
  const black = contrastRatio({r: 0, g: 0, b: 0, a: 1}, rgb);
  const white = contrastRatio({r: 255, g: 255, b: 255, a: 1}, rgb);
  const best = black >= white ? '#000000' : '#ffffff';
  return Math.max(black, white) >= 4.5 ? best : null;
}

/** Fixed-editor-shaped openProblem rows for measured text pairs. */
export function openProblemsForPairs(problems, {slug, multipleModes = true} = {}) {
  const out = [];
  const seen = new Set();
  for (const measured of problems ?? []) {
    const problem = readableTextProblem(measured);
    if (seen.has(problem)) continue;
    seen.add(problem);
    const repair = simpleTextRepair(measured.ground);
    const token = measured.fgToken && /^--color-/.test(measured.fgToken) ? measured.fgToken : null;
    const fix = repair && token
      ? editorLine(slug, token, repair, {
          on: measured.textPart ?? measured.part,
          when: normalizeWhen(measured.when) || null,
          mode: measured.mode,
          multipleModes,
        })
      : null;
    out.push({problem, fix, measurement: serializableContrastProblems([measured])[0]});
  }
  return out;
}


/** Expand census pairs into variant-specific measurements when the census read
 * table proves the same text/background tokens are used for a visual variant. */
export function expandVariantPairs(census, compiler) {
  const extra = [];
  const variantOf = when => /(?:^|[,\s])variant=([\w-]+)/.exec(String(when ?? ''))?.[1] ?? null;
  for (const pair of census?.pairs ?? []) {
    if (pair.when) continue;
    const bgToken = pair.bg?.tokens?.[0];
    const fgToken = pair.fg?.tokens?.[0];
    if (!bgToken || !fgToken || !pair.bg?.target) continue;
    const bgReads = compiler.partReads(pair.bg.target, 'background')?.filter(read => read.token === bgToken) ?? [];
    const fgReads = compiler.partReads(pair.fg.target ?? pair.text, 'text')?.filter(read => read.token === fgToken) ?? [];
    const variants = new Set();
    for (const read of bgReads) for (const when of read.when ?? []) {
      const variant = variantOf(when);
      if (variant) variants.add(variant);
    }
    for (const variant of variants) {
      const fgAgrees = fgReads.some(read => (read.when ?? []).some(when => variantOf(when) === variant));
      if (!fgAgrees) continue;
      extra.push({...pair, when: `variant=${variant}`, replaces: pair});
    }
  }
  return extra;
}

const colorObject = value => parseContrastColor(value);
const ratioColors = (a, b) => contrastRatio(a, b);

/** A token a part fills itself with at rest, using fixed compiler partReads rows. */
function fillToken(compiler, target) {
  const reads = compiler.partReads(target, 'background') ?? [];
  return reads.find(read => read.token && read.when.includes('') && read.props.some(prop => /^background(?:-color)?$/i.test(prop)))?.token ??
    reads.find(read => read.token && read.props.some(prop => /^background(?:-color)?$/i.test(prop)))?.token ??
    null;
}

function resolveTokenColor(token, tokens, mode) {
  const value = concrete(`var(${token})`, mode, tokens);
  return colorObject(value) ? {value, color: colorObject(value)} : null;
}

/**
 * Track/fill contrast (WCAG non-text 3:1), the second post-compile family the
 * fixed editor reports. This covers the common progress/slider cases from the
 * census containment graph; it intentionally reports no result when containment
 * or component metadata is absent rather than guessing.
 */
export function analyzeTrackContrast({census, compiler, resolved, baseResolved, targetMeta = {}, modes = ['light', 'dark'], slug, multipleModes = true}) {
  const componentOf = target => targetMeta[target]?.component ?? targetMeta.get?.(target)?.component ?? null;
  const page = mode => resolved?.[mode]?.['--color-background-body'];
  const rows = [];
  for (const track of Object.keys(census?.map ?? {}).filter(target => /-track$/.test(target))) {
    const trackToken = fillToken(compiler, track);
    if (!trackToken) continue;
    const trackComponent = componentOf(track);
    const holders = Object.keys(census.map).filter(target => census.map[target]?.contains?.includes(track));
    const fills = [...new Set([...(census.map[track]?.contains ?? []), ...holders.flatMap(target => census.map[target]?.contains ?? [])])]
      .filter(target => target !== track && !/-track$/.test(target) && componentOf(target) === trackComponent && fillToken(compiler, target));
    for (const fill of fills) {
      const token = fillToken(compiler, fill);
      for (const mode of modes) {
        const nowTrack = resolveTokenColor(trackToken, resolved?.[mode] ?? {}, mode);
        const nowFill = resolveTokenColor(token, resolved?.[mode] ?? {}, mode);
        const wasTrack = resolveTokenColor(trackToken, baseResolved?.[mode] ?? {}, mode);
        const wasFill = resolveTokenColor(token, baseResolved?.[mode] ?? {}, mode);
        if (!nowTrack || !nowFill || !wasTrack || !wasFill) continue;
        const now = ratioColors(nowFill.color, nowTrack.color);
        const was = ratioColors(wasFill.color, wasTrack.color);
        const onPage = ratioColors(nowFill.color, colorObject(page(mode)) ?? nowTrack.color);
        if (now >= 3 || onPage >= 3 || was <= now + 0.05) continue;
        const repair = ['#000000', '#ffffff'].map(color => ({color, ratio: ratioColors(color, nowTrack.color)})).sort((a, b) => b.ratio - a.ratio)[0];
        const problem = `the ${fill} (${nowFill.value}) is ${now.toFixed(2)}:1 on the ${track} (${nowTrack.value})${onPage < 3 ? ' and no better on the page' : ''} in ${mode}; a value drawn on a track needs 3:1 to be read`;
        rows.push({
          problem,
          fix: repair?.ratio >= 3 ? editorLine(slug, 'background-color', repair.color, {on: fill, mode, multipleModes}) : null,
          measurement: {type: 'track', fill, track, mode, ratio: Number(now.toFixed(2)), fillToken: token, trackToken},
        });
      }
    }
  }
  const seen = new Set();
  return rows.filter(row => {
    const key = `${row.measurement.fill}|${row.measurement.track}|${row.measurement.mode}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Analyze one newly compiled Vue theme against its base.
 *
 * Required integration inputs:
 * - `census`: `{map,pairs}` from `extractVueCensus` (or a checked-in census snapshot);
 * - `theme`/`baseTheme`: built descriptors or pre-resolved mode maps;
 * - `slug`: settings-command theme name.
 *
 * The compile owner may pass `resolved`/`baseResolved` directly when it already
 * used Core's `resolveThemeTokens`; otherwise descriptors are resolved here.
 */
export function analyzeVueThemeContrast({
  slug,
  census,
  theme,
  baseTheme,
  resolved,
  baseResolved,
  modes,
  targetMeta = {},
  tokenTypes = {},
  resolveThemeTokens,
  includeMeasurements = true,
  settings = [],
  partTokens,
  beforeSettings = null,
  beforeResolved = null,
  beforeTheme = null,
}) {
  const target = normalizeTargetMeta(targetMeta);
  const compiler = makeCensusCompiler(census, {tokenTypes, target});
  const now = {...(resolved ?? resolveThemeDescriptorModes(theme, {resolveThemeTokens}))};
  const base = {...(baseResolved ?? resolveThemeDescriptorModes(baseTheme, {resolveThemeTokens}))};
  const activeModes = modes ?? (theme?.colorModes ?? theme?.modes ?? Object.keys(now).filter(mode => mode === 'light' || mode === 'dark'));
  const useModes = activeModes?.length ? activeModes : ['light', 'dark'];
  const multipleModes = useModes.length > 1;
  const components = theme?.components ?? {};
  const baseComponents = baseTheme?.components ?? {};
  // The exact fixed-editor pipeline runs when a theme name is present: its
  // value resolution is driven by the settings rows and census reads, with
  // base component overrides read from the base descriptor. Part-scoped
  // tokens (res.parts) come from the compiled descriptor when it carries them.
  now.parts = now.parts ?? theme?.parts ?? partTokens;
  base.components = base.components ?? baseComponents;
  // The fixed editor's `baseComponent` verbatim: the `when` block with no
  // `base` fallback, nested state resolution through `stateSlot` with the
  // part's declared states and census state values. `wrapsControl` is read
  // from the pinned Core component docs with the fixed partComponentDocs rule.
  const componentDocs = loadOracleComponentDocs();
  const baseComponent = (targetName, prop, {when, state} = {}) =>
    baseComponentValue(baseComponents, targetName, prop, {
      when,
      state,
      states: target.get(targetName)?.states ?? [],
      stateValues: target.get(targetName)?.stateValues ?? {},
      wrapsControl: wrapsOneControl(targetName, target.get(targetName), componentDocs),
    });
  let rows;
  let measured;
  let beforeKeys = null;
  if (slug) {
    const tools = loadPaletteToolsForCensus(census);
    const vibrancyRow = [...settings].reverse().find(x => x?.source === 'dial' && x.thing === 'vibrancy' && !x.on && !x.mode);
    const vibrancy = vibrancyRow && Number.isFinite(Number(vibrancyRow.value)) ? Number(vibrancyRow.value) : null;
    const grays = familyRampNeutral({settings, base, tools, vibrancy});
    const runPipeline = (rows0, res0) => contrastProblemsPipeline({
      census,
      C: compiler,
      target,
      data: {
        name: slug,
        ...(useModes.length === 1 ? {mode: `${useModes[0]}-only`} : {}),
        settings: rows0.map(s => ({source: 'property', ...s})),
      },
      modes: useModes,
      res: res0,
      base,
      baseComponent,
      themeComponent: (targetName, prop, {when, mode} = {}) =>
        componentStyleValue(components, targetName, prop, {when, mode: mode ?? 'light'}),
      grays,
    });
    const pipeline = runPipeline(settings, now);
    // The fixed editor's before/after semantics: a problem is newly caused by
    // an edit only when its key was no problem before it (the key names the
    // problem whatever its ratio, so a ratio-only move is no new problem).
    // `before` is optional input — `{settings, resolved}` of the theme before
    // the edit; without it every problem counts as current and the new list
    // is the full list.
    if (beforeSettings != null && beforeResolved != null) {
      const before = {...beforeResolved};
      before.parts = before.parts ?? beforeTheme?.parts;
      before.components = before.components ?? baseComponents;
      const ran = runPipeline(beforeSettings, before);
      beforeKeys = new Set(ran.problems.map(x => x.key));
    }
    measured = {problems: [], unchecked: pipeline.unchecked};
    rows = pipeline.problems.map(x => ({problem: x.text, fix: x.fix, measurement: {key: x.key, note: x.note}}));
  } else {
    const readers = createPairValueReaders({resolved: now, baseResolved: base, components, baseComponents});
    measured = measurePairContrast(census, compiler, readers.value, readers.baseValue, useModes, {
      page: mode => now?.[mode]?.['--color-background-body'],
      extra: expandVariantPairs(census, compiler),
    });
    const pairRows = openProblemsForPairs(measured.problems, {slug, multipleModes});
    const trackRows = analyzeTrackContrast({
      census, compiler, resolved: now, baseResolved: base, targetMeta, modes: useModes, slug, multipleModes,
    });
    rows = [...pairRows, ...trackRows];
  }
  // `colorProblems` is the full current list. `newColorProblems` follows
  // the fixed editor exactly: check notes (`note`, `not checked`, and
  // base-theme observations) are notes rather than problems, and every real
  // problem is new only when its key was no problem before the edit. The
  // full list still carries the notes here because this compile surface has
  // no separate notes channel; they never join the new list.
  const isNote = row =>
    Boolean(row.measurement?.note) ||
    String(row.problem).startsWith('not checked') ||
    String(row.problem).startsWith("the base theme's ");
  const isNew = row =>
    !isNote(row) &&
    (beforeKeys == null || !beforeKeys.has(row.measurement?.key ?? row.problem));
  const newRows = rows.filter(isNew);
  return {
    colorProblems: rows.map(({problem, fix}) => ({problem, fix})),
    newColorProblems: newRows.map(({problem, fix}) => ({problem, fix})),
    problemKeys: rows.map(row => row.measurement?.key ?? row.problem),
    problems: rows.map(row => row.problem),
    openProblems: rows.map(({problem, fix}) => ({problem, fix})),
    unchecked: measured.unchecked,
    changedTokens: compareResolvedTokens(base, now),
    causedTokens: tokensCausedByTheme(now, base),
    ...(includeMeasurements ? {
      measurements: {
        text: serializableContrastProblems(measured.problems),
        rows: rows.map(row => row.measurement).filter(Boolean),
      },
    } : {}),
  };
}

export {makeCensusCompiler, measurePairContrast, compareResolvedTokens, tokensCausedByTheme, contrastColorHelpers};
