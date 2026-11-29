// Copyright (c) Meta Platforms, Inc. and affiliates.
// The fixed Astryx 0.7.17 tables `theme editor how` reads (dials and their
// rungs, part groups, CSS property groups, the built-in bases, the palette
// rows, CSS property names), as scripts/snapshot-theme-editor-how.mjs
// recorded them in scripts/theme-editor-how.generated.json. Every lookup
// table answers only for its own keys (wordTable), so a typed word such as
// `constructor` never reaches Object.prototype.
import {readFileSync} from 'node:fs';

const snapshot = JSON.parse(readFileSync(new URL('./theme-editor-how.generated.json', import.meta.url), 'utf8'));

/**
 * A lookup table that only answers for its own keys, at any depth.
 * @template T @param {T} table @returns {T}
 */
export function wordTable(table) {
  const own = v => {
    if (Array.isArray(v)) return v.map(own);
    if (!v || typeof v !== 'object' || Object.getPrototypeOf(v) !== Object.prototype) return v;
    const out = Object.create(null);
    for (const [k, x] of Object.entries(v)) out[k] = own(x);
    return out;
  };
  return own(table);
}

const t = snapshot.tables;

/** The command prefix every suggested command starts with, as upstream writes it. */
export const P = t.P;
/** The lookup command. */
export const HOW = t.HOW;
/** The built-in themes a theme can build on, neutral first. */
export const LIKE = Object.freeze([...t.LIKE]);
/** Groups of parts that should look alike. */
export const FAMILIES = wordTable(t.FAMILIES);
/** Groups whose members always look alike. */
export const AUTO_SPREAD = Object.freeze([...t.AUTO_SPREAD]);
/** CSS properties grouped by the aspect of a part they change. */
export const GROUPS = wordTable(t.GROUPS);
/** The dials: help, values, examples and the words how matches. */
export const DIALS = wordTable(t.DIALS);
/** The CSS properties `how --list properties` shows without a filter. */
export const COMMON_PROPERTIES = Object.freeze([...t.COMMON_PROPERTIES]);
/** The states every part takes. */
export const COMMON_STATES = Object.freeze([...t.COMMON_STATES]);
/** Properties whose value is one plain color. */
export const COLOR_PROPS = new RegExp(t.COLOR_PROPS);
/** The aspects a lookup names (GROUPS's keys and colors). */
export const ASPECTS = Object.freeze([...t.ASPECTS]);
/** The palette dials, each one seed. */
export const PALETTE_DIALS = Object.freeze([...t.PALETTE_DIALS]);
/** The ARIA states set names by name. */
export const ARIA_STATES = wordTable(t.ARIA_STATES);
/** The standard CSS property names, in the fixed reader's order. */
export const CSS_PROPERTY_LIST = Object.freeze([...t.CSS_PROPERTIES]);
const cssNames = new Set(CSS_PROPERTY_LIST);
/** @returns {ReadonlySet<string>} */
export const cssProperties = () => cssNames;
/** The stable error codes. */
export const ERROR_CODES = Object.freeze({...snapshot.errorCodes});
/** The component docs openProject reads: description, keywords, theming targets. */
export const COMPONENT_DOCS = wordTable(snapshot.components);

/** @param {string} target @returns {string | null} */
export const familyOf = target =>
  Object.entries(FAMILIES).find(([, members]) => members.includes(target))?.[0] ?? null;

/**
 * The shade rows of a palette dial (Astryx 0.7.17 _palette.mjs mappingRows).
 * @param {string} dial
 * @returns {string[]}
 */
export const mappingRows = dial => [...(t.MAPPING_ROWS[dial] ?? [])];

/**
 * The files the palette of a theme lives in (Astryx 0.7.17 paletteFiles).
 * @param {string} slug
 */
export function paletteFiles(slug) {
  return {
    config: `themes/${slug}/palette.config.json`,
    palette: `themes/${slug}/tokens/${slug}.palette.ts`,
    receipt: `themes/${slug}/tokens/${slug}.palette.receipt.json`,
    refs: `themes/${slug}/tokens/${slug}.palette-refs.ts`,
    importPath: `./tokens/${slug}.palette`,
    refsImportPath: `./tokens/${slug}.palette-refs`,
  };
}
