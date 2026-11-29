// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of the part-data lookups of @astryxdesign/cli 0.7.17
// api/theme-edit/_compiler.mjs makeCompiler that `theme editor how` reads:
// the type of every token (from Core's own token groups), what each part
// reads for an aspect and under which condition, the parts that read a
// token, and each visual prop's values. The part data (PartData: {map,
// pairs, rendered, items}) is injected: the Vue census by default, the
// fixed oracle's in the parity tests.
import {GROUPS} from './theme-editor-how-tables.mjs';

/** Only these token types may differ between light and dark. */
export const MODAL = new Set(['color', 'shadow']);

/**
 * Whether a token is a color by its name, as Core's color groups and the
 * token table type it: `--color-*`, `--syntax-*` and `--focus-outline-color`.
 * @param {string} name
 */
export const isColorToken = name =>
  /^--color-|^--syntax-|^--focus-outline-color$/.test(name);

/**
 * The token types, built as makeCompiler builds them: Core's var groups
 * first, then a name rule for every other token default.
 * @param {{tokenDefaults?: Record<string, unknown>, colorVars?: object, shadowVars?: object, radiusVars?: object, spacingVars?: object, sizeVars?: object, textSizeVars?: object, borderVars?: object, fontWeightVars?: object, durationVars?: object, easeVars?: object}} core
 * @returns {Record<string, string>}
 */
export function tokenTypesOf(core) {
  /** @type {Record<string, string>} */
  const TYPE = {};
  const groupVars = obj =>
    Object.values(obj ?? {})
      .map(v => /var\((--[a-zA-Z0-9-]+)/.exec(String(v))?.[1])
      .filter(v => Boolean(v));
  const put = (list, type) => {
    for (const k of list) TYPE[k] ??= type;
  };
  put(groupVars(core.colorVars), 'color');
  put(groupVars(core.shadowVars), 'shadow');
  put(groupVars(core.radiusVars), 'size');
  put(groupVars(core.spacingVars), 'size');
  put(groupVars(core.sizeVars), 'size');
  put(groupVars(core.textSizeVars), 'size');
  put(groupVars(core.borderVars), 'size');
  put(groupVars(core.fontWeightVars), 'number');
  put(groupVars(core.durationVars), 'time');
  put(groupVars(core.easeVars), 'easing');
  for (const k of Object.keys(core.tokenDefaults ?? {})) {
    if (TYPE[k]) continue;
    if (isColorToken(k)) TYPE[k] = 'color';
    else if (/^--font-family/.test(k)) TYPE[k] = 'font';
    else if (/^--font-weight|^--text-.*-weight$/.test(k)) TYPE[k] = 'number';
    else if (/^--shadow/.test(k)) TYPE[k] = 'shadow';
    else if (
      /^--(radius|spacing|size|text-.*-size|border-width|focus-outline-(width|offset))/.test(
        k,
      )
    )
      TYPE[k] = 'size';
    else if (/leading|line-height/.test(k)) TYPE[k] = 'number';
    else TYPE[k] = 'other';
  }
  return TYPE;
}

/**
 * @param {{target: Map<string, any>, components: Record<string, any>, core: {tokenDefaults: Record<string, unknown>, tokenTypes?: Record<string, string>}}} project
 * @param {{map: Record<string, any>}} parts
 */
export function makeHowCompiler(project, parts) {
  const {core} = project;
  const MAP = parts.map;
  const TARGET = project.target;
  const TYPE = core.tokenTypes ?? tokenTypesOf(core);

  /** @param {string} tok */
  const typeOf = tok => TYPE[tok] ?? 'other';
  /** Whether Core defines the token. @param {string} tok */
  const isToken = tok => Object.hasOwn(TYPE, tok);

  /** @param {string} p */
  const groupOfProp = p =>
    Object.entries(GROUPS).find(([, ps]) => ps.includes(p))?.[0] ?? null;

  /** @param {string} t @returns {string | null} */
  function groupOfToken(t) {
    if (/^--color-(text|on|icon)-/.test(t) || t === '--color-on-accent')
      return 'text';
    if (/^--color-border/.test(t)) return 'border';
    if (/^--color-shadow$|^--shadow-/.test(t)) return 'shadow';
    if (/^--color-/.test(t)) return 'background';
    if (/^--radius-/.test(t)) return 'corners';
    if (/^--spacing-/.test(t)) return 'spacing';
    if (/^--(font|text)-/.test(t)) return 'font';
    if (/^--size-/.test(t)) return 'size';
    if (/^--border-width/.test(t)) return 'border';
    return null;
  }

  /** @type {Map<string, boolean>} */
  const paintsMemo = new Map();
  /**
   * Whether a visual prop changes a color the part paints: two of its
   * rules that differ only in that prop's value give a color property
   * different values.
   * @param {string} target @param {string} prop
   */
  function paintsBy(target, prop) {
    const id = `${target}|${prop}`;
    const known = paintsMemo.get(id);
    if (known != null) return known;
    let found = false;
    for (const [p, rules] of Object.entries(MAP[target]?.at ?? {})) {
      if (!/(^|-)color$|^background(-color)?$|^fill$|^stroke$/.test(p))
        continue;
      /** @type {Map<string, Set<string>>} */
      const byRest = new Map();
      for (const [key, value] of Object.entries(rules)) {
        const [attrs, ...css] = key.split(' ');
        const list = attrs.includes('=') ? attrs.split(',') : [];
        if (!list.some(kv => kv.startsWith(`${prop}=`))) continue;
        const rest = [
          ...list.filter(kv => !kv.startsWith(`${prop}=`)),
          ...css,
        ].join(' ');
        const seen = byRest.get(rest) ?? new Set();
        seen.add(String(value));
        byRest.set(rest, seen);
      }
      if ([...byRest.values()].some(v => v.size > 1)) {
        found = true;
        break;
      }
    }
    paintsMemo.set(id, found);
    return found;
  }

  /** A condition, kept to what a person can act on. @param {string} target @param {string} cond */
  function shortCond(target, cond) {
    if (cond === 'always') return '';
    const attrs = MAP[target]?.attrs ?? {};
    const [attrPart, ...css] = cond.split(' ');
    const t = TARGET.get(target);
    const kept = (attrPart.includes('=') ? attrPart.split(',') : []).filter(
      kv => {
        const [k] = kv.split('=');
        // Only the part's own visual props are read down to what a person
        // acts on; a runtime state, another target's prop and a context
        // condition stay.
        if (!t?.props.includes(k) || t.states.includes(k)) return true;
        // A look prop drawn in more than one value that changes a color
        // the part paints tells its renders apart; one that changes only a
        // size or a weight is read as the part.
        return (attrs[k]?.length ?? 0) > 1 && paintsBy(target, k);
      },
    );
    const cssPart = (attrPart.includes('=') ? css : [attrPart, ...css])
      .join(' ')
      .replace(/\[data-astryx-press="[a-z]+"\]/g, ':active')
      .trim();
    return [...kept, cssPart].filter(Boolean).join(' ');
  }

  /** @type {Map<string, Array<{token: string, props: string[], when: string[]}>>} */
  const readsOf = new Map();
  /**
   * The tokens a part reads for one aspect (or every aspect), each with the
   * properties and conditions it applies under; unconditional reads first.
   * Each answer is made once and handed out frozen.
   * @param {string} target
   * @param {string | null} group
   */
  function partReads(target, group) {
    const key = `${target}\0${group ?? ''}`;
    const known = readsOf.get(key);
    if (known) return known;
    const reads = freshReads(target, group);
    for (const r of reads) {
      Object.freeze(r.props);
      Object.freeze(r.when);
      Object.freeze(r);
    }
    Object.freeze(reads);
    readsOf.set(key, reads);
    return reads;
  }

  /** @param {string} target @param {string | null} group */
  function freshReads(target, group) {
    const own = MAP[target]?.own ?? {};
    /** @type {Map<string, {token: string, props: Set<string>, when: Set<string>}>} */
    const out = new Map();
    for (const [prop, v] of Object.entries(own)) {
      if (group && groupOfProp(prop) !== group) continue;
      for (const [tok, conds] of Object.entries(v.tokens)) {
        const e = out.get(tok) ?? {token: tok, props: new Set(), when: new Set()};
        e.props.add(prop);
        for (const c of conds) e.when.add(shortCond(target, c));
        out.set(tok, e);
      }
    }
    return [...out.values()]
      .map(e => ({token: e.token, props: [...e.props], when: [...e.when]}))
      .sort(
        (a, b) => (b.when.includes('') ? 1 : 0) - (a.when.includes('') ? 1 : 0),
      );
  }

  /** @type {Map<string, string[]>} */
  const readersCache = new Map();
  /** The parts that read a token anywhere. @param {string} tok */
  const anyReader = tok => {
    let r = readersCache.get(tok);
    if (!r) {
      r = Object.keys(MAP).filter(
        t =>
          Object.values(MAP[t].own).some(v => tok in v.tokens) ||
          tok in (MAP[t].inside ?? {}),
      );
      readersCache.set(tok, r);
    }
    return r;
  };

  /**
   * Each visual prop of a part and its values: from the component doc, else
   * the values seen in the catalog.
   * @param {string} target
   * @returns {Record<string, string[]>}
   */
  function variantValues(target) {
    const comp = TARGET.get(target)?.component;
    const info = comp ? project.components[comp] : undefined;
    // The component named like the part owns its values before any other
    // component whose docs name the same class.
    const pascal = target.replace(/(^|-)([a-z0-9])/g, (_, __, ch) =>
      ch.toUpperCase(),
    );
    const own = project.components?.[pascal]?.targets?.find(
      x => x.className === `astryx-${target}`,
    );
    const t =
      own ??
      info?.targets.find(x => x.className === `astryx-${target}`) ??
      info?.targets[0];
    const fromDocs = t?.values ?? {};
    const seen = MAP[target]?.attrs ?? {};
    /** @type {Record<string, string[]>} */
    const out = {};
    for (const p of TARGET.get(target)?.props ?? [])
      out[p] = fromDocs[p]?.length ? fromDocs[p] : (seen[p] ?? []);
    // A state Core marks with more than one value is a condition --when
    // names by value.
    for (const st of TARGET.get(target)?.states ?? [])
      if ((seen[st] ?? []).some(v => v !== st)) out[st] = seen[st];
    return out;
  }

  return {
    MAP,
    typeOf,
    isToken,
    groupOfToken,
    groupOfProp,
    partReads,
    anyReader,
    variantValues,
  };
}
