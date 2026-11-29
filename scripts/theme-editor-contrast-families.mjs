// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file The contrast problem families beyond text pairs: border, track,
 *   floating-edge, scoped state/condition text, button-style, placeholder,
 *   leaked-button, and destructive-lookalike. Each is a semantic port of the
 *   fixed Astryx 0.7.17 `_settings.mjs` family function, keeping the exact
 *   problem and fix text shapes.
 * @input a contrast scope: census compiler, target metadata, settings rows,
 *   per-mode resolved tokens for theme and base
 * @output ThemeProblem rows ({text, fix, key, note?})
 * @position Standalone contrast infrastructure for the Vue migration; no
 *   compile-chain file is modified by this module.
 */

import {
  contrastAlphaOf as alphaOfAny,
  compositeArrayOver,
  hexRgb,
  inModeValue,
  nearestReading,
  oklabCoordinates,
  oklabCoordinatesToHex,
  oklabDistance,
  parseColorArray,
  plainOn,
  ratioRgb,
} from './theme-editor-contrast-color.mjs';
import {EDITOR_PREFIX as P, FLOATING_PANELS, partsOf} from './theme-editor-contrast-tables.mjs';
import {splitTop} from './theme-editor-css-color.mjs';

const HAIRLINE_SHOWS = 1.02;
const FLOATING_SHOWS = 1.1;
const PLACEHOLDER_PEAK = 0.925;
const PLACEHOLDER_SHOWS = 1.2;
const LOOKS_ALIKE = 0.1;

const parseColor = parseColorArray;
const ratio = ratioRgb;
const hex = hexRgb;
const compositeOver = compositeArrayOver;

/** Alpha of a color value, array-helper shape. @param {unknown} v */
const alphaOf = v => alphaOfAny(v);

/** The modes the theme draws (Astryx 0.7.17 modesOf), bounded to the modes resolved here. */
export const modesOfScope = (res, data) => {
  const available = ['light', 'dark'].filter(m => res?.[m]);
  if (data?.mode === 'light-only') return available.filter(m => m === 'light');
  if (data?.mode === 'dark-only') return available.filter(m => m === 'dark');
  return available;
};

/** ` --mode M` when the theme draws more than one mode. */
const modeFlagOf = modes => m => (modes.length > 1 ? ` --mode ${m}` : '');

/** A value as one color in a mode, per the fixed families' shared loop. */
const inMode = inModeValue;

/** Whether a value is a color word (loose check for border shorthands). */
const COLOR_WORD = /^(#[0-9a-f]{3,8}|[a-z]+\(.*\)|[a-z]+)$/i;

/**
 * Border contrast problems, exact port of the fixed `borderContrastProblems`.
 * @param {{C: any, target: any, data: any, res: any, base: any}} scope
 */
export function borderContrastProblems(scope) {
  const {C, target, data, res, base} = scope;
  const modes = modesOfScope(res, data);
  const modeFlag = modeFlagOf(modes);
  const ctx = {MAP: C.MAP, target};
  const fixOn = (ground, page, border) => {
    const p = parseColor(page);
    const g0 = parseColor(ground);
    if (!p || !g0) return null;
    const g = compositeOver(g0, alphaOf(ground), p);
    const b0 = border ? parseColor(border) : null;
    if (!b0) return plainOn(g);
    return nearestReading(compositeOver(b0, alphaOf(String(border)), g), [g], 3);
  };
  const control = t => {
    const rec = C.MAP[t];
    return Boolean(
      rec &&
        ('disabled' in (rec.attrs ?? {}) ||
          [...(rec.tags ?? [])].some(g => g === 'button' || g === 'input' || g === 'select')),
    );
  };
  const colorOfBorder = v =>
    splitTop(String(v).trim(), ' ').find(w => /^(light-dark|var)\(/i.test(w) || COLOR_WORD.test(w)) ?? null;
  const measure = (border, ground, page) => {
    const p = parseColor(page);
    const g0 = parseColor(ground);
    const b0 = parseColor(border);
    if (!p || !g0 || !b0) return null;
    const g = compositeOver(g0, alphaOf(ground), p);
    const b = compositeOver(b0, alphaOf(border), g);
    return ratio(b, g);
  };
  const out = new Map();
  const add = (key, text, fix) => {
    if (!out.has(key)) out.set(key, {text, fix, key});
  };
  const edge = thing => thing.replace(/-color$/, '');
  for (const m of modes) {
    const page = res[m]['--color-background-body'];
    const basePage = base[m]?.['--color-background-body'];
    for (const [i, x] of data.settings.entries()) {
      if (x.state || x.when || (x.mode && x.mode !== m)) continue;
      const parts = x.on ? partsOf(ctx, x) : [];
      if (
        data.settings.slice(i + 1).some(
          y =>
            !y.state &&
            !y.when &&
            (!y.mode || y.mode === m) &&
            y.source === x.source &&
            (x.source === 'token'
              ? y.thing === x.thing && !y.on && !x.on
              : edge(y.thing) === edge(x.thing) && parts.every(t => partsOf(ctx, y).includes(t))),
        )
      )
        continue;
      if (x.source === 'token' && !x.on && /^--color-border(-|$)/.test(x.thing)) {
        const now = measure(inMode(res[m][x.thing], m, res[m]), page, page);
        const was = measure(inMode(base[m]?.[x.thing], m, base[m] ?? {}), basePage, basePage);
        if (now != null && now < 3 && (was == null || (was >= 3 ? was > now : now < HAIRLINE_SHOWS))) {
          const color = fixOn(page, page, inMode(res[m][x.thing], m, res[m]));
          add(
            `border|${x.thing}|${m}`,
            `the border ${x.thing} (${inMode(res[m][x.thing], m, res[m])}) is ${now.toFixed(2)}:1 on the page in ${m} (${page}); a border needs 3:1 to show as an edge`,
            color ? `${P} set ${data.name} ${x.thing} '${color}'${modeFlag(m)}` : null,
          );
        }
        continue;
      }
      if (x.source !== 'property' || !x.on || !/^(border|border-color|outline|outline-color)$/.test(x.thing)) continue;
      const color = /-color$/.test(x.thing) ? String(x.value) : colorOfBorder(String(x.value));
      if (!color) continue;
      const border = inMode(color, m, res[m]);
      for (const t of partsOf(ctx, x).filter(control)) {
        const own = [...data.settings].reverse().find(
          y =>
            !y.state &&
            !y.when &&
            (!y.mode || y.mode === m) &&
            y.source === 'property' &&
            /^background(-color)?$/.test(y.thing) &&
            partsOf(ctx, y).includes(t),
        );
        const read = C.partReads(t, 'background').find(r => r.when.includes('') && r.props.some(p => /^background/.test(p)));
        const ground = own ? inMode(String(own.value), m, res[m]) : read ? inMode(`var(${read.token})`, m, res[m]) : page;
        const now = measure(border, ground || page, page);
        const bReads = C.partReads(t, 'border').filter(r => r.props.some(p => /border.*color|^border$/.test(p)));
        const bRead = bReads.find(r => r.when.includes('')) ?? bReads[0] ?? {token: '--color-border'};
        const was = measure(
          inMode(`var(${bRead.token})`, m, base[m] ?? {}),
          read ? inMode(`var(${read.token})`, m, base[m] ?? {}) || basePage : basePage,
          basePage,
        );
        if (now != null && now < 3 && (was == null || was > now)) {
          const fixColor = fixOn(ground || page, page, border);
          add(
            `border|${x.thing}|${t}|${m}`,
            `the border on ${t} (${border}) is ${now.toFixed(2)}:1 on its ${ground && ground !== page ? `background ${ground}` : `page ${page}`} in ${m}; a border needs 3:1 to show as an edge`,
            fixColor
              ? `${P} set ${data.name} ${/-color$/.test(x.thing) ? x.thing : `${x.thing.replace(/^(border|outline).*$/, '$1')}-color`} '${fixColor}' --on ${t}${x.only && x.on === t ? ' --only' : ''}${modeFlag(m)}`
              : null,
          );
          break;
        }
      }
    }
  }
  return [...out.values()];
}

/**
 * Track contrast problems, exact port of the fixed `trackContrastProblems`.
 * @param {{C: any, target: any, data: any, res: any, base: any}} scope
 */
export function trackContrastProblems(scope) {
  const {C, target, data, res, base} = scope;
  const map = C.MAP;
  const modes = modesOfScope(res, data);
  const modeFlag = modeFlagOf(modes);
  const ctx = {MAP: map, target};
  const component = t => target.get(t)?.component ?? null;
  const holders = t => Object.keys(map).filter(h => map[h]?.contains?.includes(t));
  const fillToken = t =>
    C.partReads(t, 'background').find(r => r.token && r.when.includes('') && r.props.some(p => /^background(-color)?$/.test(p)))?.token ??
    C.partReads(t, 'background').find(r => r.token && r.props.some(p => /^background(-color)?$/.test(p)))?.token ??
    null;
  const colorOn = (token, t, m, tokens, own, blocks) => {
    const around = [t, ...holders(t)];
    let v = `var(${token})`;
    for (let i = 0; i < 6; i++) {
      const pair = /^light-dark\((.*)\)$/is.exec(v.trim());
      if (pair) {
        const halves = splitTop(pair[1], ',');
        if (halves.length === 2) v = halves[m === 'light' ? 0 : 1].trim();
      }
      const ref = /^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/.exec(v.trim())?.[1];
      if (!ref) break;
      const scoped =
        around
          .map(
            a =>
              own?.[a]?.[ref] ??
              blocks?.[a]?.base?.[ref] ??
              Object.values(blocks?.[a] ?? {}).find(b => b && typeof b === 'object' && typeof b[ref] === 'string')?.[ref],
          )
          .find(x => typeof x === 'string' && x !== `var(${ref})`) ?? null;
      v = String(scoped ?? tokens[ref] ?? '');
    }
    const rgb = parseColor(v.trim());
    return rgb ? {rgb, alpha: alphaOf(v), value: v.trim()} : null;
  };
  const ownFill = (t, m) => {
    const hit = [...data.settings].reverse().find(
      x =>
        !x.state &&
        !x.when &&
        (!x.mode || x.mode === m) &&
        x.source === 'property' &&
        /^background(-color)?$/.test(x.thing) &&
        partsOf(ctx, x).includes(t),
    );
    if (!hit) return null;
    const halves = /^light-dark\((.*)\)$/is.exec(String(hit.value).trim());
    const one = halves ? (splitTop(halves[1], ',')[m === 'light' ? 0 : 1] ?? '').trim() : String(hit.value).trim();
    const ref = /^var\(\s*(--[\w-]+)/.exec(one)?.[1];
    const v = ref ? String(res[m][ref] ?? '') : one;
    const rgb = parseColor(v);
    return rgb ? {rgb, alpha: alphaOf(v), value: v} : null;
  };
  const out = [];
  const own = res.parts ?? {};
  for (const track of Object.keys(map).filter(t => /-track$/.test(t))) {
    if (!target.has(track)) continue;
    const trackToken = fillToken(track);
    if (!trackToken) continue;
    const fills = [
      ...new Set([...(map[track]?.contains ?? []), ...holders(track).flatMap(h => map[h]?.contains ?? [])]),
    ].filter(
      f =>
        f !== track &&
        !/-track$/.test(f) &&
        !holders(track).includes(f) &&
        component(f) != null &&
        component(f) === component(track) &&
        Boolean(fillToken(f)),
    );
    for (const fill of fills) {
      const fillTok = fillToken(fill);
      for (const m of modes) {
        const page = parseColor(String(res[m]['--color-background-body']));
        const basePage = parseColor(String(base[m]?.['--color-background-body']));
        const tr = ownFill(track, m) ?? colorOn(trackToken, track, m, res[m], own, base.components);
        const fi = ownFill(fill, m) ?? colorOn(fillTok, fill, m, res[m], own, base.components);
        const btr = colorOn(trackToken, track, m, base[m] ?? {}, undefined, base.components);
        const bfi = colorOn(fillTok, fill, m, base[m] ?? {}, undefined, base.components);
        if (!tr || !fi || !page) continue;
        const inside = Boolean(map[track]?.contains?.includes(fill));
        const reads = (f, t, pg) => {
          const g = compositeOver(t.rgb, t.alpha, pg);
          const onTrack = ratio(compositeOver(f.rgb, f.alpha, g), g);
          return inside ? onTrack : Math.max(onTrack, ratio(compositeOver(f.rgb, f.alpha, pg), pg));
        };
        const ground = compositeOver(tr.rgb, tr.alpha, page);
        const now = reads(fi, tr, page);
        const was = btr && bfi && basePage ? reads(bfi, btr, basePage) : null;
        if (now >= 3 || (was != null && was <= now)) continue;
        const trackMoved = !btr || hex(btr.rgb) !== hex(tr.rgb);
        const fillGround = inside ? ground : page;
        const color = trackMoved
          ? nearestReading(ground, [compositeOver(fi.rgb, fi.alpha, ground)], 3)
          : nearestReading(compositeOver(fi.rgb, fi.alpha, ground), [ground, ...(inside ? [] : [fillGround])], 3);
        out.push({
          key: `track|${track}|${fill}|${m}`,
          text: `the ${fill} (${hex(fi.rgb)}) is ${now.toFixed(2)}:1 on the ${track} (${hex(ground)})${inside ? '' : ' and no better on the page'} in ${m}; a value drawn on a track needs 3:1 to be read`,
          fix: `${P} set ${data.name} background-color '${color}' --on ${trackMoved ? track : fill}${modeFlag(m)}`,
        });
      }
    }
  }
  return out;
}

/**
 * Floating edge problems, exact port of the fixed `floatingEdgeProblems`.
 * @param {{C: any, target: any, data: any, res: any, base: any}} scope
 */
export function floatingEdgeProblems(scope) {
  const {C, target, data, res, base} = scope;
  const map = C.MAP;
  const modes = modesOfScope(res, data);
  const ctx = {MAP: map, target};
  const own = res.parts ?? {};
  const last = (t, thing, m) =>
    [...data.settings].reverse().find(
      x =>
        !x.state &&
        !x.when &&
        (!m || !x.mode || x.mode === m) &&
        thing.test(x.thing) &&
        (x.thing === 'surfaces' || partsOf(ctx, x).includes(t)),
    );
  const read = (v, t, m) => {
    let x = String(v ?? '').trim();
    for (let i = 0; i < 6; i++) {
      const pair = /^light-dark\((.*)\)$/is.exec(x);
      if (pair) {
        const halves = splitTop(pair[1], ',');
        if (halves.length === 2) x = halves[m === 'light' ? 0 : 1].trim();
      }
      const ref = /^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/.exec(x)?.[1];
      if (!ref) break;
      x = String(own[t]?.[ref] ?? base.components?.[t]?.base?.[ref] ?? res[m][ref] ?? '').trim();
    }
    return x;
  };
  const atRest = (t, prop) => {
    const at = map[t]?.at?.[prop] ?? {};
    const k =
      Object.keys(at).find(x => !x.includes(' ') && !/variant=|=/.test(x)) ??
      Object.keys(at).find(x => !x.includes(' '));
    return k == null ? null : String(at[k]);
  };
  const surfaces = last('', /^surfaces$/)?.value ?? null;
  const out = [];
  for (const t of FLOATING_PANELS) {
    if (!target.has(t) || !map[t]) continue;
    const borderSet = last(t, /^border(-style|-width)?$/);
    const border = borderSet
      ? !/(^|\s)(none|hidden)(\s|$)|^0(px)?(\s|$)/.test(String(borderSet.value))
      : surfaces
        ? ['outlined', 'glass', 'flat'].includes(String(surfaces))
        : (() => {
            const style = base.components?.[t]?.base?.borderStyle ?? atRest(t, 'border-style');
            const width = base.components?.[t]?.base?.borderWidth ?? atRest(t, 'border-width');
            return Boolean(style) && !/none|hidden/.test(String(style)) && !/^0(px)?$/.test(String(width ?? '1px').trim());
          })();
    if (border) continue;
    for (const m of modes) {
      const shadowSet = last(t, /^box-shadow$/, m);
      const shadowValue = shadowSet
        ? String(shadowSet.value)
        : surfaces && ['raised', 'glass'].includes(String(surfaces))
          ? 'shadow'
          : surfaces
            ? 'none'
            : String(base.components?.[t]?.base?.boxShadow ?? atRest(t, 'box-shadow') ?? 'none');
      const shadow = shadowValue === 'shadow' || !/^\s*(none|0 0 transparent)?\s*$/.test(read(shadowValue, t, m));
      if (shadow) continue;
      const fillSet = last(t, /^background(-color)?$/, m);
      const fillValue = fillSet
        ? String(fillSet.value)
        : String(base.components?.[t]?.base?.backgroundColor ?? atRest(t, 'background-color') ?? '');
      const fill = parseColor(read(fillValue, t, m));
      const page = parseColor(String(res[m]['--color-background-body']));
      if (!fill || !page || alphaOf(read(fillValue, t, m)) < 1) continue;
      const r = ratio(fill, page);
      if (r >= FLOATING_SHOWS) continue;
      out.push({
        key: `floating|${t}|${m}`,
        text: `the ${t} (${hex(fill)}) is ${r.toFixed(2)}:1 on the page (${hex(page)}) in ${m}, with no border or shadow: a panel floating over the page has no edge to be seen by`,
        fix: `${P} set ${data.name} border '1px solid var(--color-border)' --on ${t}`,
      });
      break;
    }
  }
  return out;
}

/**
 * Leaked button problems, exact port of the fixed `leakedButtonProblems`.
 * @param {{C: any, target: any, data: any, res: any, autoMediaPart: (t: string) => boolean, autoMediaSide: Function, describe: Function}} scope
 */
export function leakedButtonProblems(scope) {
  const {C, target, data, res, autoMediaPart, autoMediaSide, describe} = scope;
  const modes = modesOfScope(res, data);
  const ctx = {MAP: C.MAP, target};
  const solid = (v, under) => {
    const c = parseColor(v);
    return c ? compositeOver(c, alphaOf(v), under) : null;
  };
  const out = new Map();
  for (const m of Object.keys(C.MAP).filter(t => autoMediaPart(t))) {
    const held = C.MAP[m]?.holdsVariants?.button ?? [];
    if (!held.length) continue;
    const reads = C.partReads(m, 'background') ?? [];
    const types = [...(C.MAP[m]?.attrs?.type ?? [])];
    const fills = [];
    for (const mode of modes) {
      const page = parseColor(String(res[mode]['--color-background-body']));
      if (!page) continue;
      for (const type of ['', ...types]) {
        const cond = type ? `type=${type}` : '';
        const fillSet = [...data.settings].reverse().find(
          y =>
            y.source === 'property' &&
            /^background(-color)?$/.test(y.thing) &&
            !y.state &&
            (!y.mode || y.mode === mode) &&
            (!y.when || y.when === `type:${type}`) &&
            y.on &&
            partsOf(ctx, y).includes(m),
        );
        const read = reads.find(r => cond && r.when.includes(cond)) ?? reads.find(r => r.when.includes(''));
        const value = fillSet ? inMode(fillSet.value, mode, res[mode]) : read ? inMode(`var(${read.token})`, mode, res[mode]) : '';
        if (/gradient\(|url\(/.test(value)) continue;
        const rgb = solid(value, page);
        if (!rgb) continue;
        const side = autoMediaSide(value, res[mode], {mode, error: type === 'error'});
        fills.push({type, mode, scheme: side === 'off' ? mode : side, value, rgb});
      }
    }
    for (const scheme of ['light', 'dark']) {
      const here = fills.filter(f => f.scheme === scheme);
      if (!here.length) continue;
      const x = [...data.settings].reverse().find(
        y =>
          y.source === 'property' &&
          y.thing === 'color' &&
          !y.state &&
          (!y.mode || y.mode === scheme) &&
          y.on &&
          partsOf(ctx, y).includes('button') &&
          (!y.when || held.some(v => y.when === `variant:${v}`)),
      );
      if (!x) continue;
      const page = parseColor(String(res[scheme]['--color-background-body'] ?? ''));
      if (!page) continue;
      const color = solid(inMode(x.value, scheme, res[scheme]), page);
      if (!color) continue;
      const failing = here.filter(f => ratio(color, f.rgb) < 3);
      if (!failing.length) continue;
      const surface = solid(String(res[scheme]['--color-background-surface'] ?? ''), page);
      const grounds = modes.includes(scheme) ? [page, surface].filter(Boolean) : [];
      let best = null;
      let steps = Infinity;
      for (const end of [[0, 0, 0], [255, 255, 255]])
        for (let i = 0; i <= 100 && i < steps; i++) {
          const c = color.map((v, k) => Math.round(v + ((end[k] - v) * i) / 100));
          if (here.every(f => ratio(c, f.rgb) >= 3) && grounds.every(g => ratio(c, g) >= 4.5)) {
            best = hex(c);
            steps = i;
            break;
          }
        }
      for (const f of failing) {
        const where = `${m}${f.type ? ` (type ${f.type})` : ''}`;
        const key = `leak|button|${m}|${f.type}|${f.mode}`;
        if (out.has(key)) continue;
        out.set(key, {
          key,
          text: `your button color (${describe(x)}) also paints the close button in ${where}: it is ${ratio(color, f.rgb).toFixed(2)}:1 on the ${m}'s fill (${f.value}) in ${f.mode}, and an icon needs 3:1; no setting keeps the ${m}'s buttons apart${best ? '' : `, and no one button color reads on every ${m} and on the page`}`,
          fix: best
            ? `${P} set ${data.name} color '${best}' --on ${x.on}${x.only ? ' --only' : ''}${x.when ? ` --when ${x.when}` : ''}${x.mode || modes.length > 1 ? ` --mode ${scheme}` : ''}`
            : null,
        });
      }
    }
  }
  return [...out.values()];
}

/**
 * Placeholder problems, exact port of the fixed `placeholderProblems`.
 * The neutral-family gray search is optional input (`grays`); without it the
 * OKLab lightness stepping repair still applies.
 * @param {{C: any, data: any, res: any, base: any, grays?: Record<string, Record<string, string>>}} scope
 */
export function placeholderProblems(scope) {
  const {C, data, res, base, grays} = scope;
  const TOKEN = '--color-skeleton';
  const parts = Object.keys(C.MAP).filter(t => (C.partReads(t, 'background') ?? []).some(r => r.token === TOKEN));
  if (!parts.length) return [];
  const modes = modesOfScope(res, data);
  const out = [];
  for (const m of modes) {
    const v = String(res[m][TOKEN] ?? '');
    const c0 = parseColor(v);
    const page = parseColor(String(res[m]['--color-background-body'] ?? ''));
    const surface = parseColor(String(res[m]['--color-background-surface'] ?? ''));
    if (!c0 || !page) continue;
    const grounds = [page, surface].filter(Boolean);
    const a = alphaOf(v) * PLACEHOLDER_PEAK;
    const worst = c => Math.min(...grounds.map(g => ratio(compositeOver(c, a, g), g)));
    const r = worst(c0);
    if (r >= PLACEHOLDER_SHOWS) continue;
    const same = [TOKEN, '--color-background-body', '--color-background-surface'].every(
      k => String(res[m][k]) === String(base[m]?.[k]),
    );
    const what = `the loading placeholder (${parts.slice(0, 3).join(', ')}, ${TOKEN} ${v}) is ${r.toFixed(2)}:1 on the page${surface ? ' or a surface' : ''} in ${m} at its brightest`;
    if (same) {
      out.push({
        key: `placeholder|base|${m}`,
        text: `the base theme's ${what.slice(4)}, so it barely shows; the base theme draws it so`,
        fix: null,
      });
      continue;
    }
    const lab = x => oklabCoordinates(x);
    const [l0, ca, cb] = lab(hex(c0));
    const grayRows = Object.values(grays?.[m] ?? {})
      .filter(x => parseColor(String(x)))
      .map(x => {
        const [l, a1, b1] = lab(String(x));
        return {x: String(x), d: Math.hypot(l - l0, a1 - ca, b1 - cb)};
      })
      .sort((p, q) => p.d - q.d);
    let fix = grayRows.find(g => worst(parseColor(g.x)) >= PLACEHOLDER_SHOWS)?.x ?? null;
    const away = plainOn(page) === '#000000' ? -1 : 1;
    for (let i = 1; i <= 100 && !fix; i++) {
      const shade = oklabCoordinatesToHex([Math.max(0, Math.min(1, l0 + (away * i) / 200)), ca, cb]);
      const c = parseColor(shade);
      if (worst(c) >= PLACEHOLDER_SHOWS) fix = shade;
    }
    out.push({
      key: `placeholder|${m}`,
      text: `${what}; a placeholder needs ${PLACEHOLDER_SHOWS}:1 to show`,
      fix: fix ? `${P} set ${data.name} ${TOKEN} '${fix}'${modes.length > 1 ? ` --mode ${m}` : ''}` : null,
    });
  }
  return out;
}

/**
 * Button style problems, exact port of the fixed `buttonStyleProblems`.
 * @param {{C: any, target: any, data: any, res: any}} scope
 */
export function buttonStyleProblems(scope) {
  const {C, target, data, res} = scope;
  const ctx = {MAP: C.MAP, target};
  let at = -1;
  data.settings.forEach((x, i) => {
    if (x.source === 'dial' && x.thing === 'buttons' && !x.on) at = i;
  });
  const style = at >= 0 ? data.settings[at] : null;
  if (!style || !['soft', 'outline'].includes(String(style.value))) return [];
  const modes = modesOfScope(res, data);
  const modeFlag = modeFlagOf(modes);
  const drawn =
    style.value === 'soft'
      ? {fill: 'var(--color-accent-muted)', color: 'var(--color-text-accent)'}
      : {fill: 'transparent', color: 'var(--color-text-accent)'};
  const later = (thing, m) => {
    const fits = y =>
      y.source === 'property' &&
      thing.test(y.thing) &&
      !y.state &&
      (!y.mode || y.mode === m) &&
      !!y.on &&
      partsOf(ctx, y).includes('button');
    return (
      [...data.settings].reverse().find(y => fits(y) && y.when === 'variant:primary') ??
      [...data.settings.slice(at + 1)].reverse().find(y => fits(y) && !y.when) ??
      null
    );
  };
  const out = [];
  for (const m of modes) {
    const page = parseColor(String(res[m]['--color-background-body']));
    if (!page) continue;
    const fillSet = later(/^background(-color)?$/, m);
    const colorSet = later(/^color$/, m);
    const fillValue = inMode(fillSet ? fillSet.value : drawn.fill, m, res[m]);
    const textValue = inMode(colorSet ? colorSet.value : drawn.color, m, res[m]);
    if (/gradient\(|url\(/.test(`${fillValue}${textValue}`)) continue;
    const surface = parseColor(String(res[m]['--color-background-surface'] ?? ''));
    const under = [page, surface].filter(Boolean);
    const f0 = parseColor(fillValue);
    const a = f0 ? alphaOf(fillValue) : 0;
    const grounds = under.map(u => (f0 && a > 0 ? compositeOver(f0, a, u) : u));
    const fg0 = parseColor(textValue);
    if (!fg0 || !grounds.length) continue;
    const worst = grounds
      .map(g => ({g, r: ratio(compositeOver(fg0, alphaOf(textValue), g), g)}))
      .sort((x, y) => x.r - y.r)[0];
    if (worst.r >= 4.5) continue;
    const fg = compositeOver(fg0, alphaOf(textValue), worst.g);
    out.push({
      key: `button-style|${style.value}|${m}`,
      text: `text in button (variant primary, buttons ${style.value}) is ${worst.r.toFixed(2)}:1 in ${m} (${textValue} on ${fillValue === 'transparent' ? 'the page and surface' : fillValue}); text needs 4.5:1`,
      fix: `${P} set ${data.name} color '${nearestReading(fg, grounds, 4.5)}' --on button --when variant:primary${modeFlag(m)}`,
    });
  }
  return out;
}

/**
 * Scoped text problems, exact port of the fixed `scopedTextProblems`.
 * @param {{C: any, target: any, data: any, res: any}} scope
 * @returns {{problems: any[], unmeasured: any[]}}
 */
export function scopedTextProblems(scope) {
  const {C, target, data, res} = scope;
  const ctx = {MAP: C.MAP, target};
  const modes = modesOfScope(res, data);
  const modeFlag = modeFlagOf(modes);
  const FILL = /^background(-color)?$/;
  const scopedColor = x =>
    Boolean(
      x.on &&
        (x.state || (x.when && !/^variant:/.test(x.when))) &&
        (/^(color|background|background-color)$/.test(x.thing) || /^--color-/.test(x.thing)),
    );
  const out = new Map();
  const unmeasured = [];
  const done = new Set();
  for (const x of data.settings.filter(scopedColor)) {
    const st = x.state ? String(x.state) : null;
    const when = st ? null : String(x.when);
    for (const t of partsOf(ctx, x)) {
      const scopeKey = `${t}|${st ?? ''}|${when ?? ''}`;
      if (done.has(scopeKey)) continue;
      done.add(scopeKey);
      const inScope = w => {
        const terms = w.split(' ')[0].split(',');
        return st ? new RegExp(`(^|[\\s,])${st}=`).test(w) : terms.includes(String(when).replace(':', '='));
      };
      const here = (y, m, scoped) =>
        Boolean(y.on) &&
        (!y.mode || y.mode === m) &&
        (scoped ? (y.state ?? null) === st && (st ? true : y.when === when) : !y.state && !y.when) &&
        partsOf(ctx, y).includes(t);
      const latest = (test, m) =>
        [...data.settings].reverse().find(y => test(y) && here(y, m, true)) ??
        [...data.settings].reverse().find(y => test(y) && here(y, m, false)) ??
        null;
      const tokenValue = (tok, m) => {
        const set = latest(y => y.source === 'token' && y.thing === tok, m);
        return set ? inMode(set.value, m, res[m]) : inMode(`var(${tok})`, m, res[m]);
      };
      const readOf = group => {
        const reads = C.partReads(t, group) ?? [];
        return reads.find(r => r.when.some(inScope)) ?? reads.find(r => r.when.includes('')) ?? null;
      };
      for (const m of modes) {
        const page = parseColor(String(res[m]['--color-background-body']));
        if (!page) continue;
        const fillSet = latest(y => y.source === 'property' && FILL.test(y.thing), m);
        const fillRead = readOf('background');
        const groundValue = fillSet
          ? inMode(fillSet.value, m, res[m])
          : fillRead
            ? tokenValue(fillRead.token, m)
            : String(res[m]['--color-background-body']);
        const colorSet = latest(y => y.source === 'property' && y.thing === 'color', m);
        const textRead = readOf('text');
        const textToken = textRead?.token ?? '--color-text-primary';
        const textValue = colorSet ? inMode(colorSet.value, m, res[m]) : tokenValue(textToken, m);
        if (/gradient\(|url\(/.test(`${groundValue}${textValue}`)) {
          unmeasured.push(x);
          continue;
        }
        const g0 = parseColor(groundValue);
        const fg0 = parseColor(textValue);
        if (!g0 || !fg0) {
          unmeasured.push(x);
          continue;
        }
        const ground = compositeOver(g0, alphaOf(groundValue), page);
        const fg = compositeOver(fg0, alphaOf(textValue), ground);
        const r = ratio(fg, ground);
        if (r >= 4.5) continue;
        const scopeText = st ? `--state ${st}` : `--when ${when}`;
        const label = st ? st : String(when).replace(':', ' ');
        const fix = nearestReading(fg, [ground], 4.5);
        const thing = colorSet || !textRead ? 'color' : textToken;
        const key = `scoped-text|${t}|${st ?? ''}|${when ?? ''}|${m}`;
        out.set(key, {
          key,
          text: `text in ${t} (${label}) is ${r.toFixed(2)}:1 in ${m} (${textValue} on ${t}'s ${fillSet ? groundValue : fillRead ? fillRead.token : 'page'} there); text needs 4.5:1`,
          fix: `${P} set ${data.name} ${thing} '${fix}' --on ${t} ${scopeText}${modeFlag(m)}`,
        });
      }
    }
  }
  return {problems: [...out.values()], unmeasured};
}

/**
 * Destructive lookalike note, exact port of the fixed `destructiveLookalike`.
 * @param {{data: any, res: any, pairs: any[], findPair: (variant: string) => any, readFill: (pair: any, m: string) => string | null}} scope
 */
export function destructiveLookalike(scope) {
  const {data, res, findPair, readFill} = scope;
  const modes = modesOfScope(res, data);
  const primary = findPair('primary');
  const destructive = findPair('destructive');
  if (!primary || !destructive) return [];
  const out = [];
  for (const m of modes) {
    const page = parseColor(String(res[m]['--color-background-body']));
    const drawn = q => {
      const v = String(readFill(q, m) ?? '');
      const c = parseColor(v);
      if (!c || !page || /gradient\(|url\(/.test(v)) return null;
      return compositeOver(c, alphaOf(v), page);
    };
    const a = drawn(primary);
    const b = drawn(destructive);
    if (!a || !b) continue;
    const d = oklabDistance(a, b);
    if (d >= LOOKS_ALIKE) continue;
    out.push({
      key: `lookalike|button|destructive|${m}`,
      note: true,
      text: `the destructive button (${hex(b)}) looks like the primary button (${hex(a)}) in ${m}, so Delete and Save read alike; to draw it in the theme's danger color: ${P} set ${data.name} background-color 'var(--color-error)' --on button --when variant:destructive && ${P} set ${data.name} color 'var(--color-on-error)' --on button --when variant:destructive`,
      fix: null,
    });
    break;
  }
  return out;
}

/** The fixed editor's `describe` of a setting. */
export function describeSetting(s) {
  const where = s.on
    ? ` on ${s.on}${s.only ? ' only' : ''}${s.when ? ` when ${s.when}` : ''}${s.state ? ` :${s.state}` : ''}`
    : s.mode
      ? ` (whole theme, ${s.mode} mode only)`
      : ' (whole theme)';
  const value = s.value === undefined ? '(no value)' : s.value;
  return `${s.thing} = ${value}${where}${s.mode && s.on ? ` [${s.mode} only]` : ''}`;
}

/**
 * The fixed `autoMediaSide`: the side Core's auto media surface takes on a
 * fill, by Core's own rule.
 */
export function autoMediaSide(fill, tokens, o) {
  const page = parseColor(String(tokens['--color-background-body'] ?? ''));
  const opaque = v => {
    const c = parseColor(String(v ?? ''));
    if (!c) return null;
    const a = alphaOf(String(v));
    if (a >= 1) return c;
    return page ? compositeOver(c, a, page) : null;
  };
  const pick = (back, ambient) => {
    const onDark = opaque(tokens['--color-on-dark']);
    const onLight = opaque(tokens['--color-on-light']);
    if (!onDark || !onLight) return null;
    const text = ambient ? opaque(tokens['--color-text-primary']) : null;
    if (text && ratio(text, back) >= 3) return 'off';
    return ratio(onDark, back) >= ratio(onLight, back) ? 'dark' : 'light';
  };
  const v = String(fill ?? '').trim();
  const back = v && !/gradient\(|url\(/.test(v) ? opaque(v) : null;
  const measured = back ? pick(back, true) : null;
  if (measured) return measured;
  const surface = String(tokens[o.error ? '--color-background-error-inverted' : '--color-background-inverted'] ?? '');
  const s = parseColor(surface);
  const fromTokens = s && alphaOf(surface) >= 1 ? pick(s, false) : null;
  if (fromTokens && fromTokens !== 'off') return fromTokens;
  return o.error || o.mode === 'light' ? 'dark' : 'light';
}
