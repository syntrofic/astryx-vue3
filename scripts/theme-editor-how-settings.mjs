// Copyright (c) Meta Platforms, Inc. and affiliates.
// Ports of the @astryxdesign/cli 0.7.17 api/theme-edit/_settings.mjs part
// helpers `theme editor how` reads: the states `set` takes on a part before
// any is tested (partStates, ariaStates), a part's component docs, and
// where a base theme draws past a token (baseBlocksFor, baseRedraws). Also
// the one place the fixed editor's command words and package names become
// Syntrofic's.
import {ARIA_STATES, COMMON_STATES} from './theme-editor-how-tables.mjs';
import {THEME_EDITOR_PREFIX, oracleToSyntrofic} from './theme-editor-command.mjs';

/** The Syntrofic editor command prefix (scripts/theme-editor-command.mjs). */
export const SYNTROFIC_EDITOR = THEME_EDITOR_PREFIX;

/**
 * Text with the fixed editor's command words and package names as
 * Syntrofic names them: the editor's documented command substitutions
 * (oracleToSyntrofic: `astryx experimental theme editor` is
 * `syntrofic theme editor`, `experimental theme preview add` is
 * `syntrofic theme editor preview add`, ...), and the @astryxdesign Core
 * and theme packages are the @syntrofic ones. Nothing else changes.
 * @param {string} text
 */
export function syntroficWords(text) {
  return oracleToSyntrofic(String(text))
    .split('@astryxdesign/theme-')
    .join('@syntrofic/theme-')
    .split('@astryxdesign/core')
    .join('@syntrofic/core');
}

/**
 * The ARIA states a part is painted in (any condition the part data holds
 * for it names the attribute).
 * @param {{MAP: Record<string, any>}} C
 * @param {string} part
 * @returns {string[]}
 */
export function ariaStates(C, part) {
  const found = new Set();
  for (const byCond of Object.values(C.MAP[part]?.at ?? {}))
    for (const cond of Object.keys(byCond))
      for (const [name, {attr}] of Object.entries(ARIA_STATES))
        if (cond.includes(`${attr}=`)) found.add(name);
  return [...found];
}

/**
 * The states `set` takes on a part, before any is tested: its doc's, the
 * ones every part takes, and the ARIA states the part data paints it in
 * (less one its doc names as its own).
 * @param {any} ctx
 * @param {string} part
 * @returns {string[]}
 */
export function partStates(ctx, part) {
  const t = ctx.project.target.get(part);
  if (!t) return [...COMMON_STATES];
  const own = new Set(t.states.map(st => st.replace(/^is(?=[A-Z])/, '').toLowerCase()));
  return [
    ...new Set([
      ...t.states,
      ...COMMON_STATES,
      ...ariaStates(ctx.C, part).filter(a => !own.has(a)),
    ]),
  ];
}

/**
 * The component docs of a part: its own component's, and the one named like
 * the part, each with its name, for the ones the project has.
 * @param {any} ctx
 * @param {string} part
 * @returns {Array<{name: string, doc: any}>}
 */
export function partComponentDocs(ctx, part) {
  const comps = ctx.project.components ?? {};
  const pascal = part.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
  return [ctx.project.target.get(part)?.component, pascal]
    .filter(n => n != null && comps[n])
    .map(n => ({name: n, doc: comps[n]}));
}

/**
 * The base rule block of a part that a census rule (its attributes,
 * `variant=neutral,size=md`) falls under, most specific first.
 * @param {Record<string, any> | undefined} blocks the base's blocks for the part
 * @param {string} rule
 * @returns {{key: string, block: Record<string, any>}[]}
 */
export function baseBlocksFor(blocks, rule) {
  const attrs = rule.split(',').filter(Boolean);
  return Object.entries(blocks ?? {})
    .filter(([k, b]) => {
      if (!b || typeof b !== 'object') return false;
      if (k === 'base') return true;
      const pairs = k.split(',');
      return pairs.every(pr => /^[a-z]+:[\w-]+$/.test(pr) && attrs.includes(pr.replace(':', '=')));
    })
    .sort(([a], [b]) => (a === 'base' ? 1 : b === 'base' ? -1 : b.split(',').length - a.split(',').length))
    .map(([key, block]) => ({key, block}));
}

/**
 * Where a base theme draws a property a token feeds in Core with something
 * else: each part and condition at rest under which Core reads the token for
 * a property but the base theme's own rule for the part sets that property
 * to another value, with the base's value. The token never reaches those.
 * @param {any} C the part data
 * @param {any} base the base theme, with its part blocks (`components`)
 * @param {string} token
 * @returns {Array<{part: string, when: string | null, prop: string, value: string}>}
 */
export function baseRedraws(C, base, token) {
  const out = new Map();
  const blocks = base?.components ?? {};
  for (const [part, rec] of Object.entries(C?.MAP ?? {})) {
    if (!blocks[part]) continue;
    for (const [prop, at] of Object.entries(rec?.at ?? {}))
      for (const [k, v] of Object.entries(at)) {
        const [rule, cond = ''] = k.split(' ');
        if (cond || !String(v).includes(`var(${token})`)) continue;
        const camel = prop.replace(/-([a-z])/g, (_m, x) => x.toUpperCase());
        const hit = baseBlocksFor(blocks[part], rule).find(({block}) => typeof block[camel] === 'string');
        if (!hit || String(hit.block[camel]).includes(`var(${token})`)) continue;
        const when = hit.key === 'base' ? null : hit.key;
        out.set(`${part}|${when}|${prop}`, {part, when, prop, value: String(hit.block[camel])});
      }
  }
  return [...out.values()];
}
