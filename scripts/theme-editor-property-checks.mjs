// Copyright (c) Meta Platforms, Inc. and affiliates.
// The census-driven property checks and write models of the fixed Astryx
// 0.7.17 theme editor (api/theme-edit/_check.mjs checkOne's property path and
// _settings.mjs compileTheme's property writes), ported as a pure engine over
// PartData-shaped census input. Production injects the Vue census; the oracle
// replay injects the pinned oracle's census, so algorithm parity is proven
// independently of census drift.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
const preview = join(repositoryRoot, 'scripts/theme-editor-preview');

function readJson(name) {
  return JSON.parse(readFileSync(join(preview, name), 'utf8'));
}

export const kebab = property => String(property).replace(/[A-Z]/g, character => `-${character.toLowerCase()}`);
export const camel = property => String(property).replace(/-([a-z])/g, (_, character) => character.toUpperCase());

/** Split a CSS value at top-level separators (never inside parentheses). */
export function splitTop(value, separator) {
  const out = [];
  let depth = 0;
  let quote = null;
  let current = '';
  for (const character of String(value)) {
    if (quote) {
      current += character;
      if (character === quote) quote = null;
      continue;
    }
    if (character === '"' || character === "'") { quote = character; current += character; continue; }
    if (character === '(') depth++;
    else if (character === ')') depth--;
    if (depth === 0 && character === separator) {
      if (current) out.push(current);
      current = '';
      continue;
    }
    current += character;
  }
  if (current) out.push(current);
  if (separator === ' ') return out.flatMap(piece => piece.split(/\s+/).filter(Boolean)).length || out.length ? splitTopSpaces(String(value)) : [];
  return out;
}
function splitTopSpaces(value) {
  const out = [];
  let depth = 0;
  let quote = null;
  let current = '';
  for (const character of String(value)) {
    if (quote) { current += character; if (character === quote) quote = null; continue; }
    if (character === '"' || character === "'") { quote = character; current += character; continue; }
    if (character === '(') depth++;
    else if (character === ')') depth--;
    if (depth === 0 && /\s/.test(character)) {
      if (current) { out.push(current); current = ''; }
      continue;
    }
    current += character;
  }
  if (current) out.push(current);
  return out;
}

// ---------------------------------------------------------------------------
// Engine input: PartData-shaped census plus the fixed tables the checks read.
// ---------------------------------------------------------------------------

let injectedInput = null;

/** Inject the census input the checks read (production: the Vue census; the oracle replay: the pinned oracle's). */
export function setEditorPropertyChecksInput(input) {
  injectedInput = input;
}

/** Run `fn` with `input` injected, restoring whatever was injected before. */
export function withEditorPropertyChecksInput(input, fn) {
  const before = injectedInput;
  injectedInput = input;
  try {
    return fn();
  } finally {
    injectedInput = before;
  }
}

let oracleInputCache = null;

/**
 * The oracle-shaped input committed in the repository: the pinned oracle's
 * own census (oracle-census) and the tables extracted from it
 * (oracle-part-tables). This is the default the checks read when nothing is
 * injected, and what the oracle matrices replay with.
 */
export function oraclePropertyChecksInput() {
  if (oracleInputCache) return oracleInputCache;
  const census = readJson('oracle-census.generated.json');
  const tables = readJson('oracle-part-tables.generated.json');
  oracleInputCache = inputFromCensus(census, tables);
  return oracleInputCache;
}

/** Assemble the engine input from a census ({map, pairs}) and the fixed tables. */
export function inputFromCensus(census, tables) {
  const target = {};
  for (const [key, extra] of Object.entries(tables.targetExtra ?? {})) {
    target[key] = {
      props: tables.parts?.[key]?.props ?? [],
      states: extra.states ?? [],
      stateValues: extra.stateValues ?? {},
      component: extra.component ?? null,
    };
  }
  const variants = {};
  for (const [key, row] of Object.entries(tables.parts ?? {})) variants[key] = row.variants ?? {};
  return {
    map: census.map ?? {},
    pairs: census.pairs ?? [],
    target,
    variants,
    families: tables.families ?? {},
    autoSpread: tables.meta?.autoSpread ?? ['inputs', 'checks'],
    groups: tables.groups ?? {},
    derived: tables.derived ?? {},
    calcVars: new Set(tables.calcVars ?? []),
    shadowVarValues: tables.shadowVarValues ?? {},
    colorPropDocs: tables.colorPropDocs ?? {},
    wrappedParts: tables.wrappedParts ?? {},
    cardLike: tables.cardLike ?? [],
    colorPropParts: tables.colorPropParts ?? ['text', 'heading', 'link'],
    commonStates: tables.commonStates ?? ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
  };
}

/** The input the checks read right now: the injected one, else the committed oracle's. */
export function editorPropertyChecksInput() {
  return injectedInput ?? oraclePropertyChecksInput();
}

// ---------------------------------------------------------------------------
// Census helpers (Astryx 0.7.17 _compiler.mjs makeCompiler and _settings.mjs).
// ---------------------------------------------------------------------------

/** groupOfProp: the GROUPS group a CSS property belongs to, or null. */
export function groupOfProp(input, prop) {
  for (const [group, list] of Object.entries(input.groups)) {
    if (list.includes(prop)) return group;
  }
  return null;
}

function targetHas(input, part) {
  return Object.hasOwn(input.target, part);
}

/**
 * Whether a visual prop changes a color the part paints: two of its rules
 * that differ only in that prop's value give a color property different
 * values (Astryx 0.7.17 paintsBy).
 */
function paintsBy(input, target, prop) {
  for (const [p, rules] of Object.entries(input.map[target]?.at ?? {})) {
    if (!/(^|-)color$|^background(-color)?$|^fill$|^stroke$/.test(p)) continue;
    const byRest = new Map();
    for (const [key, value] of Object.entries(rules)) {
      const [attrs, ...css] = key.split(' ');
      const list = attrs.includes('=') ? attrs.split(',') : [];
      if (!list.some(kv => kv.startsWith(`${prop}=`))) continue;
      const rest = [...list.filter(kv => !kv.startsWith(`${prop}=`)), ...css].join(' ');
      const seen = byRest.get(rest) ?? new Set();
      seen.add(String(value));
      byRest.set(rest, seen);
    }
    if ([...byRest.values()].some(values => values.size > 1)) return true;
  }
  return false;
}

/** A condition, kept to what a person can act on (Astryx 0.7.17 shortCond). */
function shortCond(input, target, cond) {
  if (cond === 'always') return '';
  const attrs = input.map[target]?.attrs ?? {};
  const [attrPart, ...css] = cond.split(' ');
  const t = input.target[target] ?? {props: [], states: []};
  const kept = (attrPart.includes('=') ? attrPart.split(',') : []).filter(kv => {
    const [k] = kv.split('=');
    if (!t.props.includes(k) || t.states.includes(k)) return true;
    return (attrs[k]?.length ?? 0) > 1 && paintsBy(input, target, k);
  });
  const cssPart = (attrPart.includes('=') ? css : [attrPart, ...css]).join(' ')
    .replace(/\[data-astryx-press="[a-z]+"\]/g, ':active').trim();
  return [...kept, cssPart].filter(Boolean).join(' ');
}

const readsMemo = new WeakMap();

/**
 * The tokens a part reads for one aspect (or every aspect), each with the
 * properties and conditions it applies under; unconditional reads first
 * (Astryx 0.7.17 partReads).
 */
export function partReads(input, target, group) {
  let perInput = readsMemo.get(input);
  if (!perInput) {
    perInput = new Map();
    readsMemo.set(input, perInput);
  }
  const key = `${target}\0${group ?? ''}`;
  if (perInput.has(key)) return perInput.get(key);
  const own = input.map[target]?.own ?? {};
  const out = new Map();
  for (const [prop, v] of Object.entries(own)) {
    if (group && groupOfProp(input, prop) !== group) continue;
    for (const [tok, conds] of Object.entries(v.tokens ?? {})) {
      const e = out.get(tok) ?? {token: tok, props: new Set(), when: new Set()};
      e.props.add(prop);
      for (const c of conds) e.when.add(shortCond(input, target, c));
      out.set(tok, e);
    }
  }
  const reads = [...out.values()]
    .map(e => ({token: e.token, props: [...e.props], when: [...e.when]}))
    .sort((a, b) => (b.when.includes('') ? 1 : 0) - (a.when.includes('') ? 1 : 0));
  perInput.set(key, reads);
  return reads;
}

/** Every token the part or anything inside it reads (Astryx 0.7.17 allReads). */
export function allReads(input, target) {
  const out = new Set();
  const add = t => {
    for (const v of Object.values(input.map[t]?.own ?? {})) {
      for (const k of Object.keys(v.tokens ?? {})) out.add(k);
    }
    for (const k of Object.keys(input.map[t]?.inside ?? {})) out.add(k);
  };
  add(target);
  for (const c of input.map[target]?.contains ?? []) add(c);
  return out;
}

/** The variant values a part's conditions take (C.variantValues), from the extracted tables. */
export function variantValues(input, target) {
  return input.variants[target] ?? {};
}

/** Whether a part shows its corners (Astryx 0.7.17 showsCorners). */
export function showsCorners(input, target) {
  const own = input.map[target]?.own;
  if (!own) return true;
  for (const [p, v] of Object.entries(own)) {
    if ((input.groups.corners ?? []).includes(p) || p === 'box-shadow') return true;
    if (/^border(-(top|right|bottom|left|block|inline))?(-width)?$/.test(p) && (v.values ?? []).some(x => !/^(0|0px|none)$/.test(x))) return true;
    if (p === 'background-color' || p === 'background' || p === 'background-image') {
      const always = Object.entries(v.tokens ?? {}).some(([tok, conds]) => tok !== '--color-background-body' && conds.includes('always'));
      const raw = (v.values ?? []).some(x => !/var\(|transparent|inherit|none/.test(x));
      if (always || raw) return true;
    }
  }
  return false;
}

/**
 * The parts that draw a part's corners: the part itself, or, when Core gives
 * it no radius of its own, the parts inside it that it has
 * (Astryx 0.7.17 cornerParts).
 */
export function cornerParts(input, part) {
  const rec = input.map[part];
  if (!rec || rec.own?.['border-radius']) return [part];
  const inner = (rec.contains ?? []).filter(t =>
    input.map[t]?.own?.['border-radius'] && t.startsWith(`${part}-`) && targetHas(input, t));
  return inner.length ? inner : [part];
}

/** The parts that draw a part's border (Astryx 0.7.17 borderParts). */
export function borderParts(input, part) {
  const own = input.map[part]?.own ?? {};
  if (Object.keys(own).some(k => /^border(?!.*radius)/.test(k))) return [part];
  const inner = cornerParts(input, part).filter(t => t !== part);
  return inner.length ? inner : [part];
}

/** The parts that paint a part's box (Astryx 0.7.17 fillParts). */
export function fillParts(input, part) {
  const own = input.map[part]?.own ?? {};
  if (own['background-color'] || own.background) return [part];
  const inner = cornerParts(input, part).filter(t =>
    t !== part && (input.map[t]?.own?.['background-color'] || input.map[t]?.own?.background));
  return inner.length ? inner : [part];
}

const UNPADDED_BOXES = new Set(['tr', 'thead', 'tbody', 'tfoot', 'col', 'colgroup']);

/** The parts that take a part's padding (Astryx 0.7.17 paddedParts). */
export function paddedParts(input, part) {
  const rec = input.map[part];
  const tags = rec?.tags ?? [];
  if (!rec || !tags.length || !tags.every(t => UNPADDED_BOXES.has(t)) || rec.own?.display) return [part];
  const inner = (rec.contains ?? []).filter(t =>
    targetHas(input, t) && Object.keys(input.map[t]?.own ?? {}).some(k => /^padding/.test(k)));
  return inner.length ? inner : [part];
}

/** Whether a part is drawn as a radio's mark (Astryx 0.7.17 radioMark). */
export function radioMark(input, part) {
  const at = input.map[part]?.at ?? {};
  const fixed = k => Object.entries(at[k] ?? {}).find(([sel, v]) => !/:/.test(sel) && /^\s*\d*\.?\d+px\s*$/.test(String(v)))?.[1];
  const w = fixed('width');
  return (input.map[part]?.attrs?.checked ?? []).length > 0 && w != null &&
    String(w).trim() === String(fixed('height') ?? '').trim();
}

/** Whether a part is a radio's circle (Astryx 0.7.17 radioCircle). */
export function radioCircle(input, part) {
  const radii = t => Object.entries(input.map[t]?.at ?? {})
    .filter(([prop]) => /radius$/.test(prop))
    .flatMap(([, rules]) => Object.values(rules ?? {}).map(String));
  const within = (t, seen = new Set()) => {
    if (seen.has(t)) return [];
    seen.add(t);
    return [t, ...(input.map[t]?.contains ?? []).flatMap(k => within(k, seen))];
  };
  const own = radii(part);
  return radioMark(input, part) && own.length > 0 && own.every(v => v.trim() === '50%') &&
    within(part).every(k => radii(k).every(v => !/var\(/.test(v)));
}

/** The radius token a part's corners follow when Core draws them by position (Astryx 0.7.17 positionalCornerToken). */
export function positionalCornerToken(input, part) {
  const own = input.map[part]?.own ?? {};
  for (const prop of ['border-start-start-radius', 'border-start-end-radius', 'border-end-start-radius', 'border-end-end-radius']) {
    const e = own[prop];
    const token = Object.keys(e?.tokens ?? {}).find(t => /^--radius-/.test(t));
    if (token && (e.values ?? []).some(v => v === '0')) return token;
  }
  const inner = input.map[part]?.innerCorners ?? [];
  if (inner.length === 1 && !Object.keys(own).some(k => /^border-.*radius$/.test(k))) return inner[0];
  return null;
}

/** The text color tokens Core's elements inside a part read for their own color (Astryx 0.7.17 innerTextTokens). */
export function innerTextTokens(input, part, deep = false) {
  const TEXT_ROLES = ['--color-text-primary', '--color-text-secondary'];
  const out = new Set();
  const add = reads => {
    for (const [tok, props] of Object.entries(reads ?? {})) {
      if (TEXT_ROLES.includes(tok) && props.includes('color')) out.add(tok);
    }
  };
  const rec = input.map[part];
  add(rec?.inside);
  if (deep) {
    for (const inner of rec?.contains ?? []) {
      const r = input.map[inner];
      add(r?.inside);
      for (const [tok, conds] of Object.entries(r?.own?.color?.tokens ?? {})) {
        if (TEXT_ROLES.includes(tok) && conds.some(w =>
          !w.trim() || w.trim() === 'always' ||
          (!/\s/.test(w.trim()) && !/(?:^|,)(?:disabled|selected|checked|readonly|aria-[\w-]+|status)=/.test(w)))) {
          out.add(tok);
        }
      }
    }
  }
  return [...out].sort();
}

/** Whether a media surface inside the part follows its fill (Astryx 0.7.17 autoMediaPart, census half). */
export function autoMediaPart(input, part) {
  return Boolean(input.map[part]?.media);
}

/**
 * stateSlot: the block key and pseudo selector a state x when write lands in
 * (Astryx 0.7.17 stateSlot). `own` is the target's reflected states,
 * `values` its stateValues.
 */
export function stateSlot(own, state, when, wrapsControl = false, values = {}) {
  const pieces = state ? String(state).split('+') : [];
  const keyed = pieces.filter(p => own.includes(p)).map(p => (values[p] && values[p] !== p ? `${p}:${values[p]}` : p));
  const pseudo = pieces.filter(p => !own.includes(p)).map(p => stateKey(p, wrapsControl)).join('');
  return {
    key: [...(when == null ? [] : [when]), ...keyed].join('+') || 'base',
    pseudo: pseudo || null,
  };
}

/** The CSS key one interaction state writes as (Astryx 0.7.17 stateKey shape). */
function stateKey(piece, wrapsControl) {
  if (piece === 'disabled') return wrapsControl ? ':where(:disabled,[aria-disabled="true"])' : ':is(:disabled,[aria-disabled="true"])';
  return `:${piece}`;
}

/** The family a part belongs to as a member (Astryx 0.7.17 familyOf, members only). */
export function familyOf(input, part) {
  for (const [family, members] of Object.entries(input.families)) {
    if (members.includes(part)) return family;
  }
  return null;
}

/** What --only means on a word: 'group' on a group, 'own' on a part outside the auto-spread members, 'member' on one. */
export function onlyMeans(input, on) {
  if (input.families[on]) return 'group';
  const family = familyOf(input, on);
  if (family && input.autoSpread.includes(family)) return 'member';
  return 'own';
}

/**
 * Whether a group member draws a property as the member named does, at rest
 * (Astryx 0.7.17 drawnAlike). Unknown either way counts as alike.
 */
export function drawnAlike(input, s, member) {
  if (member === s.on || !s.on) return true;
  const thing = String(s.thing ?? '');
  if (thing.startsWith('--')) return true;
  const prop = thing === 'corners' ? 'border-radius' : kebab(thing);
  const rest = part => {
    const at = input.map[part]?.at?.[prop];
    if (!at) return null;
    const vals = Object.entries(at).filter(([cond]) => !/:/.test(cond)).map(([, v]) => String(v).trim());
    return vals.length ? [...new Set(vals)].sort().join(' | ') : null;
  };
  const a = rest(s.on);
  const b = rest(member);
  return a == null || b == null || a === b;
}

/**
 * The parts a setting reaches (Astryx 0.7.17 partsOf): the group members, the
 * member's drawn-alike auto-spread family, or the part itself; a border or a
 * fill spreads to where each member draws its edges or paints its box.
 */
export function partsOf(input, s) {
  if (!s.on) return [];
  if (s.thing === 'font') return [];
  const has = t => targetHas(input, t);
  const spread = members => /^border(?!.*radius)(-|$)/.test(s.thing)
    ? [...new Set(members.flatMap(t => borderParts(input, t)))]
    : /^background(-color)?$/.test(s.thing)
      ? [...new Set(members.flatMap(t => fillParts(input, t)))]
      : members;
  if (input.families[s.on]) return spread(input.families[s.on].filter(has));
  const fam = familyOf(input, s.on);
  if (fam && onlyMeans(input, s.on) === 'member' && !s.only) {
    return spread(input.families[fam].filter(has).filter(m => drawnAlike(input, s, m)));
  }
  return [s.on];
}

/** Whether a line of the part is drawn (Astryx 0.7.17 drawsLine). */
export function drawsLine(input, parts, prop, state) {
  const keys = prop === 'border'
    ? ['border-width', ...['top', 'right', 'bottom', 'left'].map(x => `border-${x}-width`)]
    : prop.startsWith('border-')
      ? [`${prop}-width`, 'border-width']
      : [`${prop}-width`];
  return parts.some(t => {
    const at = input.map[t]?.at ?? {};
    return keys.some(k => Object.entries(at[k] ?? {}).some(([sel, w]) =>
      !/^\s*0(?:px)?\s*$/.test(String(w)) && (state ? sel.includes(state) : !/:/.test(sel))));
  });
}

/**
 * variantsReading: the variants of a part whose rules read a color property
 * (with no plain read), as `variant:<name>` write scopes (Astryx 0.7.17).
 */
export function variantsReading(input, target, prop, state) {
  const k = kebab(prop);
  const g = groupOfProp(input, k === 'background' ? 'background-color' : k);
  if (!g) return [];
  const reads = partReads(input, target, g).filter(x =>
    x.props.some(p => p === k || (k === 'background' && p === 'background-color')));
  const named = ok => [...new Set(reads.flatMap(x => x.when).filter(ok)
    .map(w => /(?:^|,)variant=([\w-]+)/.exec(w)?.[1]).filter(Boolean).map(n => `variant:${n}`))];
  const inState = state ? named(w => w.includes(`:${state}`)) : [];
  if (inState.length) return inState;
  return reads.some(x => x.when.includes('')) ? [] : named(w => /^variant=[\w-]+$/.test(w));
}

// ---------------------------------------------------------------------------
// The covered-paints census read and the compile-comparison diff (Astryx
// 0.7.17 _check.mjs coveredPaints, _context.mjs styledChanges and the
// resolve-free half of coreAtRest that drawnAtRest needs).
// ---------------------------------------------------------------------------

/**
 * The paints of a property Core gives a part in its variants and states at
 * rest (a primary button's accent fill, a checked box's), which a setting
 * of that property on the plain part covers in every one of them (the
 * theme's rules sit over Core's). Each with the condition as set names it
 * (`--when variant:primary`, `--state checked`) when it can, else as Core's
 * condition (`checked=checked`, `aria-current=page`); and the token the
 * plain part reads at rest, if any (Astryx 0.7.17 coveredPaints).
 */
export function coveredPaints(input, part, prop) {
  const group = groupOfProp(input, prop);
  const props = /^background/.test(prop) ? ['background-color', 'background'] : [prop];
  const t = input.target[part];
  const reads = (group ? partReads(input, part, group) : []).filter(
    r => r.props.some(x => props.includes(x)) && !/overlay|tint/.test(r.token));
  const rest = reads.find(r => r.when.includes(''))?.token ?? null;
  /** @type {Array<{token: string, flags: string | null, cond: string}>} */
  const covered = [];
  for (const r of reads) {
    for (const w of r.when) {
      // Only the conditions of the part at rest: a pseudo-class (hover) is
      // a state set names itself.
      const cond = w
        .replace(/^--when /, '')
        .replace(/\s*\(not settable:.*$/, '')
        .trim();
      if (!cond || /(^|\s):|--state/.test(cond)) continue;
      // One condition set can name: a state of the part's own (written as
      // its name) with --state, a visual prop of its with --when.
      const one = /^([\w-]+)[=:]([\w-]+)$/.exec(cond);
      const [k, v] = one ? [one[1], one[2]] : ['', ''];
      const flags = !one
        ? null
        : t?.states?.includes(k) && (v === k || v === 'true')
          ? `--state ${k}`
          : t?.props?.includes(k)
            ? `--when ${k}:${v}`
            : null;
      covered.push({token: r.token, flags, cond: cond.replace(':', '=')});
    }
  }
  return {rest, covered};
}

/** The font roles styledChanges lists (Astryx 0.7.17 FONT_ROLES). */
const STYLED_FONT_ROLES = ['body', 'heading', 'code'];

/**
 * What a change did to part styles (component settings), one line each
 * (Astryx 0.7.17 styledChanges). `before`/`after` are the compile outputs
 * ({components, typography}) as the settings module serializes them; `base`
 * the base theme ({components}) whose own values a write that repeats them
 * does not change; `drawn` the value Core itself writes for a part's
 * property, as written (a token reference), when it is the same at rest
 * and in every state.
 */
export function editorStyledChanges(before, after, base, drawn) {
  /** @type {string[]} */
  const out = [];
  const plain = v =>
    (Array.isArray(v) && v.length === 2
      ? `light-dark(${v[0]}, ${v[1]})`
      : String(v ?? '')
    )
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  const a = before?.components ?? {};
  const b = after?.components ?? {};
  for (const target of new Set([...Object.keys(a), ...Object.keys(b)])) {
    for (const key of new Set([
      ...Object.keys(a[target] ?? {}),
      ...Object.keys(b[target] ?? {}),
    ])) {
      const x = a[target]?.[key] ?? {};
      const y = b[target]?.[key] ?? {};
      const cssName = p =>
        p.startsWith('--')
          ? p
          : p.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
      for (const prop of new Set([...Object.keys(x), ...Object.keys(y)])) {
        if (JSON.stringify(x[prop]) === JSON.stringify(y[prop])) continue;
        const shown = base?.components?.[target]?.[key]?.[prop];
        const repeatsBase = (was, now, baseValue) =>
          was === undefined &&
          baseValue !== undefined &&
          typeof baseValue !== 'object' &&
          plain(baseValue) === plain(now);
        const where = `${target}${key === 'base' ? '' : ` ${key}`}`;
        const blockLines = (path, xs, ys, shownIn) => {
          for (const p of new Set([
            ...Object.keys(xs ?? {}),
            ...Object.keys(ys ?? {}),
          ])) {
            const was = xs?.[p];
            const now = ys?.[p];
            if (JSON.stringify(was) === JSON.stringify(now)) continue;
            if (
              (now && typeof now === 'object') ||
              (was && typeof was === 'object')
            ) {
              blockLines(`${path} ${p}`, was ?? {}, now ?? {}, shownIn?.[p]);
              continue;
            }
            if (repeatsBase(was, now, shownIn?.[p])) continue;
            out.push(
              `${where} ${path}: ${cssName(p)} ${now === undefined ? '(removed)' : String(now)}`,
            );
          }
        };
        if (
          (y[prop] && typeof y[prop] === 'object') ||
          (x[prop] && typeof x[prop] === 'object')
        ) {
          blockLines(prop, x[prop] ?? {}, y[prop] ?? {}, shown);
          continue;
        }
        if (repeatsBase(x[prop], y[prop], shown)) continue;
        // (A part's plain rule that writes what Core draws there already.)
        if (
          key === 'base' &&
          x[prop] === undefined &&
          shown === undefined &&
          typeof y[prop] !== 'object' &&
          drawn &&
          repeatsBase(undefined, y[prop], drawn(target, cssName(prop)))
        )
          continue;
        out.push(
          `${where}: ${cssName(prop)} ${y[prop] === undefined ? '(removed)' : typeof y[prop] === 'string' ? y[prop] : JSON.stringify(y[prop])}`,
        );
      }
    }
  }
  const ta = JSON.stringify(before?.typography ?? {});
  const tb = JSON.stringify(after?.typography ?? {});
  if (ta !== tb) {
    for (const role of STYLED_FONT_ROLES) {
      const x = after?.typography?.[role];
      if (
        JSON.stringify(before?.typography?.[role] ?? null) !==
        JSON.stringify(x ?? null)
      )
        out.push(
          `typography ${role}: ${
            x
              ? Object.entries(x)
                  .map(
                    ([k, v]) =>
                      `${k} ${
                        v && typeof v === 'object'
                          ? Object.entries(v)
                              .map(([aa, bb]) => `${aa}: ${bb}`)
                              .join(', ')
                          : v
                      }`,
                  )
                  .join('; ')
              : '(removed)'
          }`,
        );
    }
    if (
      JSON.stringify(before?.typography?.scale ?? null) !==
      JSON.stringify(after?.typography?.scale ?? null)
    )
      out.push(
        `typography scale: base ${after?.typography?.scale?.base ?? 'default'}`,
      );
  }
  return out;
}

/**
 * What Core writes for a part's property, in every look the part renders
 * (or, with everyState false, only the looks with no state), when they all
 * agree: as written (a token reference, `var(--radius-full)`), never
 * resolved (Astryx 0.7.17 coreAtRest with resolve off — the only reading
 * drawnAtRest takes).
 */
export function editorCoreRestReference(input, part, prop, everyState = false) {
  const at = input.map[part]?.at?.[prop] ?? {};
  const rests = Object.entries(at)
    .filter(([k]) =>
      everyState ||
      // (A look keyed on a state attribute, `selected=selected`, is a
      // state, never the rest.)
      !/[:\s]|state|open|pressed|checked|\b([\w-]+)=\1\b/.test(k))
    .map(([, v]) => v);
  if (!rests.length) return null;
  const all = new Set(rests.map(rest => String(rest).trim()));
  return all.size === 1 ? [...all][0] || null : null;
}

/**
 * drawnAtRest (Astryx 0.7.17): the reference Core draws a part's property
 * with, when the resting looks and every look agree on one that reads a
 * token. A write of that same reference repeats it and is no change.
 */
export function editorDrawnAtRest(input) {
  return (part, prop) => {
    const rest = editorCoreRestReference(input, part, prop);
    const ref = editorCoreRestReference(input, part, prop, true);
    return ref && rest === ref && /var\(/.test(ref) ? ref : null;
  };
}

// ---------------------------------------------------------------------------
// The no-effect checks (Astryx 0.7.17 _check.mjs checkOne's property path),
// in the fixed order. Each returns the refusal's first line, or null.
// `row` is {on, thing (kebab-case CSS property), value, when, state, mode, only};
// `data` is {mode, settings: rows} the compile reads (for cross-row checks).
// ---------------------------------------------------------------------------

const COLOR_PROPS = /^(color|background-color|(border|outline|text-decoration|caret|accent|column-rule)(-[a-z]+)?-color|fill|stroke|stop-color|flood-color|lighting-color)$/;

/** A color property whose value is one plain color reads as fixed (probe values are valid). */
function isColorValueString(value) {
  const v = String(value).trim();
  return /^#(?:[0-9a-f]{3,8})$/i.test(v) || /^rgba?\(/i.test(v) || /^hsla?\(/i.test(v) ||
    /^hwb\(/i.test(v) || /^(?:ok)?(?:lab|lch)\(/i.test(v) || /^color\(/i.test(v) || /^light-dark\(/i.test(v) ||
    /^color-mix\(/i.test(v) || /^[a-z]+$/i.test(v);
}

function isFixedColorString(value) {
  return !/\bvar\(/i.test(String(value));
}

/** lineRefusal: a property the part data records from a line inside the part with no target of its own. */
export function lineRefusal(input, row) {
  const parts = partsOf(input, row);
  const prop = row.thing;
  if (
    /^border(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?-(color|width)$/.test(prop) &&
    parts.length &&
    parts.every(t =>
      (input.map[t]?.line ?? []).length &&
      !Object.keys(input.map[t]?.own ?? {}).some(k => /^border(?:-[a-z-]+)?(?:-style)?$/.test(k) && !/radius|color|width/.test(k)))
  ) {
    const part = parts[0];
    const lineProps = input.map[part]?.line ?? [];
    const width = prop.endsWith('-width');
    const toks = [...new Set(lineProps.flatMap(lp => Object.keys(input.map[part]?.own?.[lp]?.tokens ?? {})))]
      .filter(t => (width ? /^--border-width\b/.test(t) : /^--color-/.test(t)));
    return `${part} draws no border: its line is drawn by an element inside it, so ${prop} on ${part} has no border to ${width ? 'widen' : 'color'}${toks.length ? `; the line reads ${toks.join(' and ')} for its ${width ? 'thickness' : 'color'}` : ''}.`;
  }
  const drawn = t =>
    (input.map[t]?.line ?? []).includes(prop) ||
    (prop === 'background' && (input.map[t]?.line ?? []).includes('background-color'));
  if (!parts.length || !parts.every(drawn)) return null;
  const part = parts[0];
  const key = prop === 'background' ? 'background-color' : prop;
  const asked = /^variant:([\w-]+)$/.exec(String(row.when ?? ''))?.[1];
  const byToken = new Map();
  for (const [token, conds] of Object.entries(input.map[part]?.own?.[key]?.tokens ?? {})) {
    for (const cond of conds) {
      const variant = /\bvariant=([\w-]+)/.exec(cond)?.[1] ?? '';
      if (asked && variant && variant !== asked) continue;
      byToken.set(token, [...(byToken.get(token) ?? []), variant]);
    }
  }
  return `${part}'s line is drawn by an element inside it, so ${prop} on ${part} paints under the line and never shows${byToken.size ? `; the line reads ${[...byToken.keys()].join(' and ')} for it` : ''}.`;
}

/** noOutlineRefusal: outline color/width/offset on a part whose outline Core draws as none. */
export function noOutlineRefusal(input, row, settings) {
  const parts = partsOf(input, row);
  const prop = row.thing;
  const drawsNone = t => {
    const at = input.map[t]?.at ?? {};
    const styles = [...Object.values(at.outline ?? {}), ...Object.values(at['outline-style'] ?? {})].map(String);
    return styles.length
      ? styles.every(x => /^\s*none\b/.test(x) || /^\s*0(px)?\s*$/.test(x))
      : !/^focus(-visible)?$/.test(String(row.state ?? ''));
  };
  const styled = t =>
    (settings ?? []).some(y =>
      /^outline(-style)?$/.test(String(y.thing)) && !/^\s*none\b/.test(String(y.value)) && partsOf(input, y).includes(t));
  if (!parts.length || !parts.every(t => drawsNone(t) && !styled(t))) return null;
  const part = parts[0];
  const state = row.state ?? 'focus-within';
  const ring = Object.entries(input.map[part]?.at?.['box-shadow'] ?? {}).some(([k, x]) =>
    new RegExp(`:${state}(?![\\w-])`).test(k) && !/^\s*none\s*$/.test(String(x)));
  return `${row.on ?? part} draws no outline (Core sets its outline to none${ring ? `; it shows ${state === 'hover' ? 'hover' : 'focus'} with a ring in its box-shadow` : ''}), so ${prop} never shows there.`;
}

/** mediaTextRefusal: a text color on a part whose text sits on Core's media surface inside it. */
export function mediaTextRefusal(input, row) {
  if (row.thing !== 'color' || row.state) return null;
  const parts = partsOf(input, row);
  const held = parts.filter(t => input.map[t]?.media && !input.map[t]?.own?.color);
  if (!parts.length || held.length !== parts.length) return null;
  const part = held[0];
  const sides = input.map[part]?.mediaSides ?? [];
  const fixed = sides.length === 1;
  return `${part}'s text sits on Core's media surface inside it, which sets the text color from --color-on-dark where that surface is dark and --color-on-light where it is light, so a text color token on ${part} never reaches it; ${fixed ? `set --color-on-${sides[0]} on ${part} instead (its surface is always ${sides[0]})` : `set its color on ${part} instead`}.`;
}

/**
 * The property no-effect checks in the fixed editor's order. Returns the
 * refusal's first line exactly as the fixed editor words it, or null when no
 * check refuses the row. State and --when validation are upstream of this
 * (the caller runs them first, as the fixed editor does).
 */
export function editorPropertyNoEffect(input, row, {settings = [], mode: rowMode} = {}) {
  const prop = row.thing;
  const parts = partsOf(input, row);
  // A fill or text color a part's own element never declares, which an
  // element inside it paints from a token (line 5174; before the rest).
  if (!input.families[row.on] && /^(background(-color)?|color)$/.test(prop)) {
    const rec = input.map[row.on];
    const props = prop === 'background' || prop === 'background-color' ? ['background', 'background-color'] : [prop];
    const innerToks = Object.entries(rec?.inside ?? {})
      .filter(([, ps]) => ps.some(x => props.includes(x)))
      .map(([t]) => t)
      .filter(t => /^--color-/.test(t));
    if (rec && !rec.media && innerToks.length && !props.some(x => rec.own?.[x]) &&
        !(rec.line ?? []).some(x => props.includes(x))) {
      return `${row.on} draws no ${prop} of its own: an element inside it paints it from ${innerToks.join(', ')}, which paints over a ${prop} set on ${row.on}, so it would never show.`;
    }
  }
  // A part whose visible box is drawn inside its themed wrapper (WRAPPED_PARTS).
  const wrapped = input.wrappedParts[row.on];
  if (wrapped) {
    const surface = /^(background|border|box-shadow|outline)(-|$)/.test(prop) && !/radius/.test(prop);
    const side = /^padding-/.test(prop);
    const density = prop === 'padding' && /^density:/.test(row.when ?? '');
    if (prop === 'padding' && !density) {
      return `${row.on}'s theme class is on a transparent wrapper; ${wrapped.box} inside it reads its padding from a variable of Core's own, which a theme cannot set, and a padding on the wrapper would add a gap outside the box. Its padding follows the theme's spacing.`;
    }
    if (surface || side || density) {
      return surface
        ? `${row.on}'s theme class is on a transparent wrapper; Core draws ${wrapped.box} inside it, and that box has no class of its own, so ${prop} would paint the wrapper's square corners, not the box. Its colors come from the theme's popover tokens.`
        : side
          ? `${row.on}'s theme class is on a transparent wrapper; ${wrapped.box} inside it reads one padding for every side, so a side padding would add a strip outside the box. Set padding (every side).`
          : `${row.on} sets its own padding on ${wrapped.box} for each density, which a theme padding for one density cannot reach. Set padding for every density.`;
    }
  }
  // A property Core paints with an inline style from a token.
  {
    const family = prop === 'background' || prop === 'background-color' ? 'background-color' : prop;
    const inline = parts
      .map(t => {
        const at = input.map[t]?.inline ?? {};
        const tok = (row.state ? at[row.state]?.[family] : undefined) ?? at['']?.[family];
        return [t, tok];
      })
      .find(([, tok]) => tok);
    if (inline) {
      const [part, token] = inline;
      const alwaysInline = Boolean(input.map[part]?.inline?.['']?.[family]);
      return alwaysInline
        ? `Core paints ${part}'s ${family} as an inline style from ${token}, which no theme rule can replace; set ${token} on ${part} instead.`
        : `By default Core paints ${part}'s ${family} when ${row.state} as an inline style from ${token}, which no theme rule can replace, so set ${token} on ${part} when ${row.state} instead; only where the component is set not to paint it (such as a table with its row highlight off) does a ${row.state} ${family} apply, and there ${token} paints nothing.`;
    }
  }
  // A border on a part that draws none itself, whose edges are drawn inside it.
  if (/^border(?!.*radius)(-|$)/.test(prop) && parts.length === 1) {
    const part = parts[0];
    const inner = borderParts(input, part).filter(t => t !== part);
    if (inner.length) {
      return `${part} draws no border of its own; its edges are the borders of ${inner.join(' and ')}, so set ${prop} on ${inner.length > 1 ? 'those parts' : 'that part'}.`;
    }
  }
  // Padding on a part Core renders as a box CSS draws no padding on.
  if (/^padding(-|$)/.test(prop) && !row.state && parts.length === 1) {
    const part = parts[0];
    const inner = paddedParts(input, part).filter(t => t !== part);
    if (inner.length) {
      return `${part} is drawn as a table row, row group or column, which CSS draws no padding on; its space is the padding of ${inner.join(' and ')}, so set ${prop} on ${inner.length > 1 ? 'those parts' : 'that part'}.`;
    }
  }
  // A property the part data records from a line inside the part.
  {
    const refusal = lineRefusal(input, row);
    if (refusal) return refusal;
  }
  // An outline's color, width or offset on a part that draws no outline.
  if (/^outline-(color|width|offset)$/.test(prop)) {
    const refusal = noOutlineRefusal(input, row, settings);
    if (refusal) return refusal;
  }
  // A text property on a part whose text is drawn by elements inside it.
  if (!row.state && ['font-size', 'font-weight', 'line-height', 'letter-spacing', 'color'].includes(prop)) {
    const inner = parts
      .map(t => {
        const rec = input.map[t];
        let toks = prop === 'color'
          ? []
          : Object.entries(rec?.inside ?? {}).filter(([, props]) => props.includes(prop)).map(([tok]) => tok);
        const held = (rec?.contains ?? []).map(x => input.map[x]);
        if (!toks.length && !Object.keys(rec?.inside ?? {}).length && held.length && held.every(x => x?.own?.[prop])) {
          toks = [...new Set(held.flatMap(x => Object.keys(x.own[prop].tokens ?? {})))]
            .filter(tok => !/disabled|placeholder|accent/.test(tok)).slice(0, 4);
        }
        return [t, rec && !rec.own?.[prop] ? toks : []];
      })
      .filter(([, toks]) => toks.length);
    if (inner.length && inner.length === parts.length) {
      const [part, toks] = inner[0];
      return `${part}'s text is drawn by elements inside it that set their own ${prop} from ${toks.join(', ')}, so a ${prop} on ${part} never reaches it; set ${toks.length > 1 ? 'one of those tokens' : 'that token'} on ${part} instead.`;
    }
  }
  // Text, headings and links take their color from the color prop.
  const textParts = input.colorPropParts;
  const headingColor = prop === 'color' && parts.length > 0 && parts.every(t => t === 'heading');
  if (!headingColor && (prop === 'color' || prop === '-webkit-text-fill-color') && parts.some(t => textParts.includes(t))) {
    if (parts.every(t => textParts.includes(t))) {
      const named = /^color:([\w-]+)$/.exec(row.when ?? '')?.[1];
      const doc = input.colorPropDocs[row.on];
      const colors = named ? [named] : colorPropDefaultsLocal(doc, input.map[row.on]?.own?.color?.tokens);
      return `${row.on} takes its color from the color prop, which Core sets after part styles, so a color set on ${row.on} never shows. Set the token its color prop reads (${colors.map(c => `${c}: --color-text-${c}`).join('; ')}) on ${row.on} instead.`;
    }
    // Mixed parts: accepted with a note, not refused.
  }
  // Corners on a part that shows no edge (refuseInvisibleCorners).
  if (/radius$/.test(prop)) {
    if (parts.length && parts.every(t => !showsCorners(input, t))) {
      const edged = settings.some(x =>
        x.source === 'property' && /^(background|border|box-shadow|outline)/.test(String(x.thing)) &&
        partsOf(input, x).some(t => parts.includes(t)));
      if (!edged) {
        const kids = (input.map[parts[0]]?.contains ?? []).filter(k => showsCorners(input, k) && input.map[k]).slice(0, 3);
        return `${row.on} has no background, border or shadow of its own, so rounding its corners changes nothing you see.${kids.length ? ` Parts inside it that do show an edge: ${kids.join(', ')}.` : ''}`;
      }
    }
  }
  // --mode on a non-color property (ERR_THEME_NO_MODE), plain-color probes only.
  const mode = row.mode;
  if (mode && !COLOR_PROPS.test(prop) && !(prop === 'background' && isColorValueString(row.value)) &&
      !(/^background(-image)?$/.test(prop) && /gradient\(/i.test(row.value) && !/url\(/i.test(row.value))) {
    const words = splitTop(String(row.value).trim(), ' ').filter(Boolean);
    const colorWord = /gradient\(/i.test(row.value)
      ? null
      : (words.find(w => isColorValueString(w) && !/^(currentcolor|inherit|initial|unset|revert)$/i.test(w)) ?? null);
    const alt = !colorWord ? null : prop === 'background' ? 'background-color'
      : COLOR_PROPS.test(`${prop}-color`) ? `${prop}-color` : null;
    const lined = /^(?:border(?:-(?:top|right|bottom|left))?|outline)$/.test(prop);
    const undrawn = lined && !drawsLine(input, parts, prop, row.state ?? null);
    return alt && undrawn
      ? `--mode takes a plain color; ${row.on} draws no ${prop} now, and a line's width and style are the same in both modes, so it would show in the other mode too. Write its color in the value as light-dark(<light>, <dark>), with transparent for the mode that shows none.`
      : alt
        ? `--mode takes a plain color; ${prop} mixes a color with ${words.length > 1 ? 'other words' : 'nothing else'}, so its color goes per mode through ${alt}.`
        : colorWord && /shadow$/.test(prop)
          ? `--mode takes a plain color; ${prop} mixes a color with sizes, so --mode cannot hold it. Its color can still differ between light and dark: write it in the value as light-dark(<light>, <dark>).`
          : `--mode works on plain colors; ${prop} is not a color, so it is set for both modes.`;
  }
  void rowMode;
  return null;
}

/** colorPropDefaults: the colors a part's color prop may show when none is given. */
function colorPropDefaultsLocal(prop, reads) {
  if (!prop) return [];
  const own = /^'([\w-]+)'$/.exec(String(prop.default ?? '').trim())?.[1];
  if (own) return [own];
  return [...String(prop.type ?? '').matchAll(/'([\w-]+)'/g)].map(m => m[1])
    .filter(v => Object.hasOwn(reads ?? {}, `--color-text-${v}`));
}

// ---------------------------------------------------------------------------
// The token-set result note (Astryx 0.7.17 _check.mjs checkOne's token arm,
// _compiler.mjs checkTokenOn/feeds/fmtFeeds and the whole-theme chain): what
// an accepted token setting feeds, as the fixed editor says it. Pure over
// the census input plus the pinned token tables
// (scripts/theme-editor-preview/token-note-tables.generated.json).
// ---------------------------------------------------------------------------

/** groupOfToken (Astryx 0.7.17 _compiler.mjs): the aspect a token's name groups it under, or null. */
export function censusGroupOfToken(token) {
  if (/^--color-(text|on|icon)-/.test(token) || token === '--color-on-accent') return 'text';
  if (/^--color-border/.test(token)) return 'border';
  if (/^--color-shadow$|^--shadow-/.test(token)) return 'shadow';
  if (/^--color-/.test(token)) return 'background';
  if (/^--radius-/.test(token)) return 'corners';
  if (/^--spacing-/.test(token)) return 'spacing';
  if (/^--(font|text)-/.test(token)) return 'font';
  if (/^--size-/.test(token)) return 'size';
  if (/^--border-width/.test(token)) return 'border';
  return null;
}

/** Tokens a component may read only in some states, or no catalog part is recorded reading though Core reads them: never refused globally (Astryx 0.7.17 SOFT). */
const SOFT_TOKEN = /^--(color-data|color-syntax|syntax|duration|ease|z-|layer|breakpoint|text-display-\d|color-icon-[a-z]+$)/;

/** The parts that read a token anywhere (Astryx 0.7.17 anyReader). */
export function censusAnyReader(input, token) {
  return Object.keys(input.map ?? {}).filter(target => allReads(input, target).has(token));
}

/**
 * Where a token feeds a part: each property of the part (or of an element
 * or part inside it) that reads it, with its condition (Astryx 0.7.17
 * feeds).
 */
export function censusFeeds(input, target, token) {
  const out = [];
  for (const t of [target, ...(input.map[target]?.contains ?? [])]) {
    for (const [prop, v] of Object.entries(input.map[t]?.own ?? {})) {
      for (const c of v.tokens?.[token] ?? []) out.push({part: t, prop, when: shortCond(input, t, c)});
    }
    for (const prop of input.map[t]?.inside?.[token] ?? []) out.push({part: t, prop, when: ''});
  }
  return out;
}

/**
 * One line for where a token feeds. A part inside `target` (a button in a
 * toast) is named as inside it, so the line never reads as every button
 * (Astryx 0.7.17 fmtFeeds).
 */
export function fmtCensusFeeds(list, target) {
  return [...new Set(list.map(f =>
    `${f.prop}${f.part ? ` on ${f.part}${target && f.part !== target ? ` inside ${target}` : ''}` : ''}${f.when ? ` (when ${f.when})` : ''}`,
  ))].slice(0, 4).join(', ');
}

/**
 * Whether a token is the twin of one the part reads for another variant
 * value (Astryx 0.7.17 statusTwin): the editor rendered each part once, so
 * `--color-error-muted` on a banner is read as surely as the recorded
 * `--color-info-muted`.
 */
export function censusStatusTwin(input, parts, thing, when) {
  const [wp, wv] = (when ?? '').split(':');
  return parts.some(t =>
    Object.entries(variantValues(input, t)).some(([p, values]) => {
      if (wp && wp !== p) return false;
      const all = values;
      return all.some(w =>
        (!wv || w === wv) &&
        new RegExp(`-${w}(-|$)`).test(thing) &&
        all.some(o => o !== w && allReads(input, t).has(thing.replace(new RegExp(`-${w}(-|$)`), `-${o}$1`))),
      );
    }),
  );
}

/**
 * The acceptance verdict of a token on one part, as the fixed editor's
 * checkTokenOn classifies it (Astryx 0.7.17 _compiler.mjs): accept (null
 * upstream), a soft failure (no compiled record, or read only under
 * conditions the part is not drawn in by default), or a hard failure (never
 * reads). The messages the note surface reuses are spelled exactly; the
 * refusal-only detail (run lines, the wrong-kind listing) is not, since no
 * accepted result carries it. `env` carries the slug, the value, the --when
 * and the trailing scope text (` --state x --mode y`) the lines embed.
 */
export function censusTokenOnVerdict(input, target, token, env = {}) {
  const MAP = input.map ?? {};
  if (!MAP[target]) {
    return {
      kind: 'soft',
      message: `There is no compiled record of what ${target} reads (it did not render in the catalog), so this change could not be checked.`,
    };
  }
  const g = censusGroupOfToken(token);
  const whens = String(env.when ?? '').split('+').map(w => w.split(':')).filter(([p, v]) => p && v);
  const [wProp, wVal] = whens[0] ?? [];
  if (wProp && wVal && allReads(input, target).has(token)) {
    const conds = [...Object.values(MAP[target]?.own ?? {}).flatMap(x => x.tokens?.[token] ?? [])];
    const inVariant = c => {
      const attrs = c.split(' ')[0].split(',');
      return whens.every(([p, v]) => {
        const own = attrs.find(a => a.startsWith(`${p}=`));
        return !own || own === `${p}=${v}`;
      });
    };
    const inside = !MAP[target]?.line?.length && (MAP[target]?.inside?.[token] ?? []).length > 0;
    if (conds.length && !conds.some(inVariant) && !inside) {
      const there = [...new Set(
        Object.values(MAP[target]?.own ?? {}).flatMap(x =>
          Object.entries(x.tokens ?? {})
            .filter(([, cs]) => cs.some(inVariant))
            .map(([t]) => t)
            .filter(t => censusGroupOfToken(t) === g && /^--color-/.test(t) === /^--color-/.test(token)),
        ),
      )];
      return {
        kind: 'hard',
        message: `${target} (${wProp} ${wVal}) never reads ${token}: only its other ${wProp}s do.${there.length ? ` There it reads ${there.slice(0, 4).join(', ')}.` : ''}`,
      };
    }
  }
  if (!wProp && allReads(input, target).has(token) && (g === 'text' || g === 'background')) {
    const conds = [...Object.values(MAP[target]?.own ?? {}).flatMap(x => x.tokens?.[token] ?? [])];
    const attrsOf = c => c.split(' ')[0];
    const drawn = [...new Set(
      (input.pairs ?? [])
        .filter(p => (g === 'text' ? p.fg?.target === target : p.bg?.target === target))
        .map(p => (g === 'text' ? p.fg?.tokens?.[0] : p.bg?.tokens?.[0]))
        .filter(Boolean),
    )];
    const inside = (MAP[target]?.inside?.[token] ?? []).length > 0;
    if (conds.length && conds.every(c => /=/.test(attrsOf(c))) && drawn.length && !drawn.includes(token) && !inside) {
      const named = [...new Set(conds.flatMap(c => attrsOf(c).split(',')).map(a => a.replace('=', ':')))];
      const P = env.commandPrefix ?? 'syntrofic theme editor';
      const slug = env.slug ?? 'probe';
      const v = quoteNoteArgument(env.value);
      const also = env.also ?? '';
      return {
        kind: 'soft',
        message: `${target} reads ${token} only when ${named.join(' or ')}; as drawn by default it reads ${drawn.join(', ')}, so this changes nothing in its default look. For the default look: ${P} set ${slug} ${drawn[0]} ${v} --on ${target}${also}; for ${named[0]} alone: ${P} set ${slug} ${token} ${v} --on ${target} --when ${named[0]}${also}`,
      };
    }
  }
  if (allReads(input, target).has(token)) return {kind: 'accept'};
  // Never reads: a hard failure. The message matters to the note surface
  // only for a token with no group, where the fixed wording names what the
  // part reads in one sentence the mixed-reader note quotes back.
  const what = g
    ? `${target}'s ${g} comes from other tokens`
    : `${target} reads: ${[...allReads(input, target)].slice(0, 8).join(', ')}`;
  return {kind: 'hard', message: `${target} never reads ${token}. ${what}.`};
}

/** quoteCommandArgument, kept local so this module stays import-light. */
function quoteNoteArgument(value) {
  const text = String(value);
  if (/^[A-Za-z0-9@/._-]+$/u.test(text)) return text;
  return `'${text.replace(/'/gu, `'\\''`)}'`;
}

let tokenNoteTablesCache = null;

/**
 * The pinned token tables the note computation reads as data
 * (token-note-tables.generated.json): the core token defaults, the tokens
 * Core's stylesheet reads, the palette-token set, and each base theme's
 * file-wide and per-part token reads.
 */
export function oracleTokenNoteTables() {
  if (tokenNoteTablesCache) return tokenNoteTablesCache;
  try {
    const pin = readJson('token-note-tables.generated.json');
    tokenNoteTablesCache = {
      tokenDefaults: pin.tokenDefaults ?? {},
      coreCssReads: pin.coreCssReads ?? {},
      paletteTokens: pin.paletteTokens ?? [],
      bases: pin.bases ?? {},
    };
  } catch {
    tokenNoteTablesCache = {tokenDefaults: {}, coreCssReads: {}, paletteTokens: [], bases: {}};
  }
  return tokenNoteTablesCache;
}

/** The tokens a base theme's own component rules for a part read (Astryx 0.7.17 baseComponentReads), from the pinned tables. */
function basePartTokenReads(tables, like, target) {
  return new Set(tables.bases?.[like]?.partTokens?.[target] ?? []);
}

/** Whether a dial writes the token (Astryx 0.7.17 dialWrites). */
function dialWritesToken(tables, token) {
  return tables.paletteTokens.includes(token) ||
    /^--(text-(heading|display)-\d-weight|radius-|spacing-|size-element-|font-size-)/.test(token);
}

/**
 * The note an accepted token `set` carries in the fixed editor's result
 * (Astryx 0.7.17 _check.mjs checkOne's token arm, lines the result prints
 * both as setting.note and in notes): the census-attribution feeds note,
 * the family fallback, the mixed-reader note, the soft message, or the
 * whole-theme chain for an unscoped token no part reads. Null when the
 * fixed editor says nothing — every read token set without a part, and
 * every token-on-part the census sees feeding nothing. `row` is the setting
 * as normalized ({thing, value, on?, when?, state?, mode?, only?}); `env`
 * carries the slug, the theme's base (`like`) and optionally the command
 * prefix and tables.
 */
export function editorTokenSetNote(input, row, env = {}) {
  const tables = env.tables ?? oracleTokenNoteTables();
  const thing = row.thing;
  const slug = env.slug ?? 'probe';
  const like = env.like ?? null;
  const verdictEnv = {
    slug,
    value: row.value,
    when: row.when,
    also: `${row.state ? ` --state ${row.state}` : ''}${row.mode ? ` --mode ${row.mode}` : ''}`,
    ...(env.commandPrefix ? {commandPrefix: env.commandPrefix} : {}),
  };
  const parts = partsOf(input, row);
  if (parts.length) {
    // The verdict per part, in the fixed editor's shape: null for an
    // accept (a part the base theme's own rule makes read the token counts
    // as reading it), otherwise the failure with `soft` marking the two
    // soft kinds.
    const verdictOf = (t, scoped) => {
      if (basePartTokenReads(tables, like, t).has(thing)) return null;
      const v = censusTokenOnVerdict(input, t, thing, scoped ? verdictEnv : {slug, value: row.value, ...(env.commandPrefix ? {commandPrefix: env.commandPrefix} : {})});
      if (v.kind === 'accept') return null;
      return {message: v.message, soft: v.kind === 'soft' || undefined};
    };
    const results = parts.map(t => /** @type {[string, {message: string, soft?: true} | null]} */ ([t, verdictOf(t, true)]));
    const recorded = results.filter(([, r]) => !r?.soft);
    const hard = recorded.filter(([, r]) => r);
    const spread = Boolean(input.families[row.on ?? ''] || (familyOf(input, row.on ?? '') && parts.length > 1));
    const fam = row.on ? familyOf(input, row.on) : null;
    let note = null;
    if (!recorded.length && fam && !spread) {
      // A part with no record is judged by its group: refused when no
      // member that has a record reads the token; otherwise noted. The
      // group check names no --when, as the fixed editor's does not.
      const siblings = (input.families[fam] ?? []).filter(t => input.map[t]);
      const famResults = siblings.map(t => /** @type {[string, {message: string, soft?: true} | null]} */ ([t, verdictOf(t, false)]));
      if (famResults.length && famResults.every(([, r]) => r)) return null;
      if (famResults.length) {
        note = `${row.on} has no compiled record; checked against the ${fam} group, where ${famResults
          .filter(([, r]) => !r)
          .map(([t]) => t)
          .join(', ')} read ${thing}`;
      }
    } else if (
      recorded.length &&
      hard.length === recorded.length &&
      !censusStatusTwin(input, recorded.map(([t]) => t), thing, row.when)
    ) {
      // Refused upstream: an accepted result never carries a note here.
      return null;
    } else if (hard.length) {
      const readers = recorded.filter(([, r]) => !r).map(([t]) => t);
      const instead = /reads: ([^.]+)\./.exec(String(hard[0][1]?.message ?? ''))?.[1];
      note = `${readers.length ? `${readers.join(', ')} read ${thing} and take this change; ` : ''}the editor's render of ${hard.map(([t]) => t).join(', ')} did not read it${instead ? ` (${hard[0][0]} reads ${instead})` : ''}, so those stay as they were; each part is rendered with its default props, each variant value and each look flag, so a state or a combination that reads it may be missed`;
    }
    if (!note && recorded.length) {
      const fed = censusFeeds(input, recorded[0][0], thing);
      if (fed.length) note = `feeds ${fmtCensusFeeds(fed, recorded[0][0])}`;
    }
    const soft = results.filter(([, r]) => r?.soft);
    if (!note && soft.length && soft.length === results.length) note = soft[0][1].message;
    return note;
  }
  // The whole-theme arm: a token no part reads is set as asked, and the
  // note says where the change can still show (Astryx 0.7.17 checkTokenGlobal
  // and the built-from/base/core-styles/dial-written/fallback chain).
  if (censusAnyReader(input, thing).length || SOFT_TOKEN.test(thing)) return null;
  const fed = Object.entries(tables.tokenDefaults)
    .filter(([k, v]) => k !== thing && new RegExp(`var\\(${thing}[,)]`).test(String(v)))
    .map(([k]) => k);
  if (fed.length) {
    return `no part reads ${thing} itself, but ${fed.slice(0, 4).join(', ')} ${fed.length > 1 ? 'are' : 'is'} built from it, so the change shows wherever ${fed.length > 1 ? 'those are' : 'that is'} used${fed.some(k => k.startsWith('--color-syntax-')) ? ' (such as diff rows in code blocks)' : ''}`;
  }
  if (like && tables.bases?.[like]?.fileTokens?.[thing]) {
    return `the ${like} theme's own part styles read ${thing}, so the change shows where they use it`;
  }
  if (tables.coreCssReads?.[thing]) {
    return `Core's stylesheet reads ${thing} outside the parts the editor renders (such as the page behind them, the app shell), so the change shows where it is used`;
  }
  if (dialWritesToken(tables, thing)) {
    return `no part of this Core reads ${thing}, and no token it feeds is read, so it changes nothing you see now; it is set as asked because a dial writes it too`;
  }
  return `no part the editor rendered reads ${thing} (each part is rendered with its default props, each variant value and each look flag, so a state or a combination that reads it may be missed); it is set as asked, and reaches any part that reads it`;
}

// ---------------------------------------------------------------------------
// Production wiring: the Vue census as engine input, and the drift report.
// ---------------------------------------------------------------------------

let vueInputCache = null;

/**
 * The engine input for production compiles: the Vue census supplies the
 * PartData-shaped map/pairs; the fixed tables (target metadata, property
 * groups, the derived registry, calc variables) are the pinned 0.7.17 ones
 * the Vue port shares. Rendered once per process.
 */
export async function vuePropertyChecksInput() {
  if (vueInputCache) return vueInputCache;
  const {renderVueThemeCensus} = await import('./theme-editor-census-render.mjs');
  const rendered = await renderVueThemeCensus({cache: true});
  const tables = readJson('oracle-part-tables.generated.json');
  const census = rendered?.census && typeof rendered.census === 'object'
    ? {map: rendered.census.map ?? rendered.census, pairs: rendered.census.pairs ?? []}
    : {map: {}, pairs: []};
  vueInputCache = inputFromCensus(census, tables);
  return vueInputCache;
}

/**
 * The informational drift report between the Vue census and the pinned
 * oracle census: how many parts and per-part property readings differ. This
 * is informational only — algorithm parity is proven against the injected
 * oracle census, so drift here never changes oracle-matrix verdicts.
 */
export function editorCensusDriftReport(vueCensus) {
  const oracle = readJson('oracle-census.generated.json');
  const oracleMap = oracle.map ?? {};
  const vueMap = vueCensus?.map ?? (vueCensus ?? {});
  const parts = [...new Set([...Object.keys(oracleMap), ...Object.keys(vueMap)])].sort();
  const missingInVue = parts.filter(p => oracleMap[p] && !vueMap[p]);
  const extraInVue = parts.filter(p => !oracleMap[p] && vueMap[p]);
  let differingParts = 0;
  let differingReadings = 0;
  for (const part of parts) {
    const a = oracleMap[part];
    const b = vueMap[part];
    if (!a || !b) continue;
    let partDiff = 0;
    for (const section of ['own', 'at', 'inside', 'line']) {
      const sa = JSON.stringify(a[section] ?? null);
      const sb = JSON.stringify(b[section] ?? null);
      if (sa !== sb) {
        partDiff++;
        const keys = new Set([...Object.keys(a[section] ?? {}), ...Object.keys(b[section] ?? {})]);
        for (const k of keys) {
          if (JSON.stringify((a[section] ?? {})[k] ?? null) !== JSON.stringify((b[section] ?? {})[k] ?? null)) differingReadings++;
        }
      }
    }
    if (partDiff) differingParts++;
  }
  return {
    parts: parts.length,
    missingInVue,
    extraInVue,
    differingParts,
    differingReadings,
    drift: differingParts + missingInVue.length + extraInVue.length > 0,
  };
}
