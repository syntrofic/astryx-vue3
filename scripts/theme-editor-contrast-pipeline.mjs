// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file The text-contrast problem pipeline: census pairs expanded per variant,
 *   header region, own-color parts and media surfaces, measured per mode, and
 *   rendered as fixed-editor problems with the exact fix chain. A semantic
 *   port of Astryx 0.7.17 `_settings.mjs` `contrastProblems` (minus the
 *   families, which live in theme-editor-contrast-families.mjs).
 * @input a scope: census compiler + census, normalized target metadata,
 *   settings rows, per-mode resolved tokens for theme and base
 * @output ThemeProblem rows and the unchecked-color list
 * @position Standalone contrast infrastructure; no compile-chain file is
 *   modified by this module.
 */

import {
  contrastAlphaOf,
  compositeArrayOver,
  inModeValue,
  nearestReading,
  parseColorArray,
  plainOn,
  ratioRgb,
} from './theme-editor-contrast-color.mjs';
import {measurePairContrast} from './theme-editor-contrast-pairs.mjs';
import {
  EDITOR_PREFIX as P,
  LIFT_GROUND_TOKENS,
  TOP_BAR_TARGETS,
  partsOf,
} from './theme-editor-contrast-tables.mjs';
import {autoMediaSide, describeSetting, destructiveLookalike, scopedTextProblems, buttonStyleProblems, placeholderProblems, leakedButtonProblems, borderContrastProblems, trackContrastProblems, floatingEdgeProblems} from './theme-editor-contrast-families.mjs';

const parseColor = parseColorArray;
const ratio = ratioRgb;
const alphaOf = v => contrastAlphaOf(v);
const compositeOver = compositeArrayOver;

const TEXT_ROLES = ['--color-text-primary', '--color-text-secondary'];

/**
 * Run the full contrast pipeline. `scope`:
 * - `census`: `{map, pairs}` extraction output
 * - `C`: census compiler (`makeCensusCompiler` result)
 * - `target`: normalized target metadata (`normalizeTargetMeta` result)
 * - `data`: `{name, settings}` theme data
 * - `res`: `{light, dark, parts?}` resolved tokens of the theme
 * - `base`: `{light, dark, components?}` resolved tokens of the base theme
 * - `baseComponent(target, prop, {when, state})`: optional base component
 *   override reader (camelCase prop), default none
 * - `themeComponent(target, prop, {when})`: optional reader of the theme's
 *   own compiled component overrides (a Vue compiled theme paints them
 *   directly; the fixed editor only ever has settings)
 * - `grays`: optional neutral-family ramp rows for the placeholder repair
 * @returns {{problems: any[], unchecked: string[]}}
 */
export function contrastProblemsPipeline(scope) {
  const {census, C, target, data, res, base} = scope;
  const baseComponent = scope.baseComponent ?? (() => null);
  const ctx = {MAP: C.MAP, target};
  const modes = scope.modes?.length ? scope.modes : ['light', 'dark'].filter(m => res?.[m]);
  const modeFlag = m => (modes.length > 1 ? ` --mode ${m}` : '');
  const autoMediaPart = part =>
    Boolean(
      C.MAP[part]?.media &&
        (C.partReads(part, 'background') ?? []).some(r => /^--color-background-(error-)?inverted$/.test(r.token)),
    );

  /** A part's own fill setting, or a token it sets that its fill reads. */
  const override = (side, _which, m, when) => {
    if (!side.target) return null;
    const hit = [...data.settings].reverse().find(
      x =>
        partsOf(ctx, x).includes(side.target) &&
        (!x.when || x.when === when) &&
        !x.state &&
        (!x.mode || x.mode === m) &&
        ((x.source === 'property' && ['background', 'background-color'].includes(x.thing)) ||
          (x.source === 'token' && side.tokens.includes(x.thing))),
    );
    return hit?.value ?? null;
  };
  const inMode = (v, m) => {
    if (v == null) return null;
    const split = /^light-dark\((.*),\s*([^,]*)\)$/.exec(String(v).trim());
    const side = split ? split[m === 'dark' ? 2 : 1].trim() : String(v).trim();
    const ref = /^var\((--[\w-]+)\)$/.exec(side);
    return ref ? (res[m]?.[ref[1]] ?? side) : side;
  };
  const onTint = (p, m) => {
    const tok = p.fg.tokens[0];
    if (!tok || !LIFT_GROUND_TOKENS.has(String(p.bg.tokens[0]))) return null;
    const own = res.parts?.[p.fg.target ?? p.text]?.[tok];
    if (typeof own !== 'string') return null;
    return inMode(own, m);
  };
  const pairState = p => {
    const t = p.bg.target;
    const tok = p.bg.tokens?.[0];
    if (!t || !tok) return null;
    const states = target.get(t)?.states ?? [];
    const whens = (C.partReads(t, 'background') ?? [])
      .filter(r => r.token === tok)
      .flatMap(r => r.when)
      .filter(w => !/:/.test(w));
    if (!whens.length || whens.includes('')) return null;
    const found = states.filter(st => whens.every(w => new RegExp(`(^|[\\s,])${st}=`).test(w)));
    return found.length === 1 ? found[0] : null;
  };
  // The theme's own compiled component overrides, where a Vue descriptor
  // carries them: the painting authority the fixed editor never has (its
  // themes are settings-only), consulted where the base's own styles are,
  // ahead of them.
  const ofTheme = (p, side, m) => {
    if (!scope.themeComponent) return null;
    const w = side === 'bg' ? (p.groundWhen ?? p.when) : p.when;
    const tgt = p[side].target;
    if (!tgt) return null;
    const own =
      scope.themeComponent(tgt, side === 'fg' ? 'color' : 'backgroundColor', {when: w, mode: m}) ??
      (side === 'bg' ? scope.themeComponent(tgt, 'background', {when: w, mode: m}) : null);
    if (!own) return null;
    return inMode(own, m);
  };
  const ofBase = (p, side, m) => {
    const w = side === 'bg' ? (p.groundWhen ?? p.when) : p.when;
    const tgt = p[side].target;
    if (!tgt) return null;
    const state = pairState(p);
    const inState =
      state && tgt === p.bg.target
        ? (baseComponent(tgt, side === 'fg' ? 'color' : 'backgroundColor', {when: w, state}) ??
          (side === 'bg' ? baseComponent(tgt, 'background', {when: w, state}) : null))
        : null;
    if (inState) return inMode(inState, m);
    const own =
      baseComponent(tgt, side === 'fg' ? 'color' : 'backgroundColor', {when: w}) ??
      (side === 'bg' ? baseComponent(tgt, 'background', {when: w}) : null);
    if (!own) return null;
    return inMode(own, m);
  };
  const pairVariant = p => {
    const own = p.when;
    if (own) return own;
    const t = p.fg.target;
    const token = p.fg.tokens[0];
    if (!t || !token) return null;
    if (p.bg.target === t) {
      const conds = new Set(
        C.partReads(t, 'background').filter(r => r.token === p.bg.tokens[0]).flatMap(r => r.when),
      );
      const one = conds.size === 1 ? /^([\w-]+)=([\w-]+)$/.exec([...conds][0]) : null;
      const states = target.get(t)?.states ?? [];
      if (one && !states.includes(one[1])) return `${one[1]}:${one[2]}`;
    }
    const takes = new Set([...(C.MAP[t]?.attrs?.variant ?? [])]);
    const atRest = when =>
      when.map(w => /^variant=([\w-]+)$/.exec(w)?.[1]).filter(v => v != null && takes.has(v));
    const reading = new Set(
      C.partReads(t, 'text').filter(r => r.token === token).flatMap(r => atRest(r.when)),
    );
    if (reading.size < 2) return null;
    const fills = C.partReads(t, 'background');
    const filled = new Set(fills.flatMap(r => atRest(r.when)));
    const onFill =
      p.bg.target === t
        ? new Set(fills.filter(r => r.token === p.bg.tokens[0]).flatMap(r => atRest(r.when)))
        : null;
    const hits = [...reading].filter(v => (onFill ? onFill.has(v) : !filled.has(v)));
    return hits.length === 1 ? `variant:${hits[0]}` : null;
  };
  const textTokens = (p, m, read) => {
    const t = p.fg.target;
    const g = p.bg.target;
    const sides = (g ? C.MAP[g] : null)?.mediaSides ?? [];
    if (
      g &&
      g !== t &&
      C.MAP[g]?.media &&
      !autoMediaPart(g) &&
      sides.length === 1 &&
      /^--color-text-(primary|secondary)$/.test(String(p.fg.tokens[0]))
    )
      return [`--color-on-${sides[0]}`];
    if (!t || !C.MAP[t]?.media || C.MAP[t]?.own?.color) return p.fg.tokens;
    if (autoMediaPart(t)) {
      const side = autoMediaSide(read(p, 'bg', m), res[m], {mode: m, error: pairVariant(p) === 'type:error'});
      return [
        side === 'off' ? '--color-text-primary' : side === 'dark' ? '--color-on-dark' : '--color-on-light',
      ];
    }
    const ground = parseColor(read(p, 'bg', m));
    if (!ground) return p.fg.tokens;
    return [plainOn(ground) === '#ffffff' ? '--color-on-dark' : '--color-on-light'];
  };
  const drawnBy = (p, m) => {
    const when = pairVariant(p);
    const inState = pairState(p);
    const latest = (test, w = when) =>
      [...data.settings]
        .reverse()
        .sort((a, b) => Number(!!b.state) - Number(!!a.state))
        .find(
          x =>
            (!x.state || (inState != null && x.state === inState)) &&
            (!x.when || x.when === w) &&
            (!x.mode || x.mode === m) &&
            test(x),
        ) ?? null;
    const on = (x, t) => t != null && partsOf(ctx, x).includes(t);
    const own = p.fg.target;
    const around = p.bg.target !== own ? p.bg.target : null;
    const tokens = textTokens(p, m, value);
    const mine =
      latest(x => x.source === 'property' && x.thing === 'color' && on(x, own)) ??
      latest(x => x.source === 'token' && tokens.includes(x.thing) && on(x, own));
    if (mine) return mine;
    if (ofBase(p, 'fg', m) != null) return null;
    const viaGround = latest(
      x => x.source === 'token' && tokens.includes(x.thing) && on(x, around),
      p.groundWhen ?? when,
    );
    if (viaGround) return viaGround;
    const region = p.over?.target ?? null;
    return region && region !== around && region !== own
      ? latest(x => x.source === 'token' && tokens.includes(x.thing) && on(x, region), null)
      : null;
  };
  const inScheme = (p, side, m) => {
    const drawnIn = p.drawnIn;
    if (!drawnIn) return m;
    return side === 'fg' || p.bg !== p.over ? drawnIn : m;
  };
  const nearerFillOf = (p, m) => {
    const t = p.fg.target;
    const g = p.bg.target;
    if (!t || !g || g === t || p.over) return null;
    const holds = (a, b) => (C.MAP[a]?.contains ?? []).includes(b);
    const between = q => q === t || (q !== g && (p.within ?? []).includes(q) && holds(g, q));
    const fill = [...data.settings].reverse().find(
      x =>
        x.source === 'property' &&
        /^background(-color)?$/.test(x.thing) &&
        !x.when &&
        !x.state &&
        (!x.mode || x.mode === m) &&
        x.on &&
        partsOf(ctx, x).some(between),
    );
    return fill ? {value: String(fill.value), part: partsOf(ctx, fill).find(between)} : null;
  };
  const nearerFill = (p, m) => nearerFillOf(p, m)?.value ?? null;
  const value = (p, side, m0) => {
    const m = inScheme(p, side, m0);
    const s = p[side];
    const tokens = side === 'fg' ? textTokens(p, m, value) : s.tokens;
    return (
      inMode(
        side === 'fg'
          ? drawnBy(p, m)?.value
          : (nearerFill(p, m) ??
              override(
                s,
                side,
                m,
                p.groundWhen ?? p.when ?? (s.target && s.target === p.fg.target ? pairVariant(p) : null),
              )),
        m,
      ) ??
      ofTheme(p, side, m) ??
      ofBase(p, side, m) ??
      (side === 'fg' ? onTint(p, m) : null) ??
      (tokens.length ? res[m]?.[tokens[0]] : s.raw)
    );
  };
  const baseValue = (p, side, m0) => {
    const m = inScheme(p, side, m0);
    if (onTint(p, m) != null) return null;
    const s = p[side];
    const tokens = side === 'fg' ? textTokens(p, m, baseValue) : s.tokens;
    return tokens.length ? base[m]?.[tokens[0]] : s.raw;
  };

  // Variant pairs: text on a part whose variants have their own colors.
  const variantPairs = [];
  const censusPairs = census.pairs;
  const seenVariant = new Set();
  for (const p of censusPairs) {
    const t = p.fg.target;
    if (!t || t !== p.bg.target) continue;
    const fgReads = C.partReads(t, 'text');
    const bgReads = C.partReads(t, 'background');
    const variants = [
      ...new Set(
        bgReads.flatMap(r => r.when).map(w => /^variant=([\w-]+)$/.exec(w)?.[1]).filter(Boolean),
      ),
    ];
    for (const v of variants) {
      const bgTok = bgReads.find(r => r.when.includes(`variant=${v}`))?.token;
      const fgTok = fgReads.find(r => r.when.includes(`variant=${v}`))?.token ?? p.fg.tokens[0];
      if (!bgTok || !fgTok) continue;
      if (bgTok === p.bg.tokens[0] && fgTok === p.fg.tokens[0]) continue;
      if (seenVariant.has(`${t}|${v}`)) continue;
      seenVariant.add(`${t}|${v}`);
      const twin = censusPairs.find(
        q => q !== p && q.fg.target === t && q.bg.target === t && q.fg.tokens[0] === fgTok && q.bg.tokens[0] === bgTok,
      );
      variantPairs.push({
        ...(twin ?? p),
        text: `${(twin ?? p).text} (variant ${v})`,
        when: `variant:${v}`,
        fg: {...(twin ?? p).fg, tokens: [fgTok]},
        bg: {...(twin ?? p).bg, tokens: [bgTok]},
        ...(twin ? {replaces: twin} : {}),
      });
    }
  }
  // Ground-part variant splits.
  const groundsByPart = new Map();
  const variantGrounds = g => {
    const known = groundsByPart.get(g);
    if (known) return known;
    const settable = [...(C.MAP[g]?.attrs?.variant ?? [])];
    const out = new Map();
    if (settable.length)
      for (const r of C.partReads(g, 'background'))
        for (const w of r.when) {
          const v = /^variant=([\w-]+)$/.exec(w)?.[1];
          if (v && settable.includes(v) && !out.has(v)) out.set(v, r.token);
        }
    groundsByPart.set(g, out);
    return out;
  };
  for (const p of census.pairs) {
    const g = p.bg.target;
    if (!g || g === p.fg.target) continue;
    const grounds = variantGrounds(g);
    if (new Set(grounds.values()).size < 2) continue;
    const split = [...grounds].map(([v, tok]) => ({
      ...p,
      text: `${p.text} (on ${g}, variant ${v})`,
      groundWhen: `variant:${v}`,
      bg: {...p.bg, tokens: [tok]},
      replaces: p,
    }));
    const differ = modes.some(
      m => new Set(split.map(q => {
        const c = parseColor(value(q, 'bg', m));
        return c ? plainOn(c) : '';
      })).size > 1,
    );
    if (differ) variantPairs.push(...split);
  }
  // Header pairs.
  const headerPairs = [];
  const HEADER = 'app-shell-header';
  const grounds = [
    ...new Map(
      censusPairs.filter(p => p.bg.target === HEADER).map(p => [p.bg.tokens.join('+') || p.bg.raw, p.bg]),
    ).values(),
  ];
  const inHeader = new Set([
    ...(census.map[HEADER]?.contains ?? []),
    ...TOP_BAR_TARGETS.filter(t => target.has(t)),
  ]);
  for (const p of censusPairs)
    if (inHeader.has(p.text) && p.bg.target !== HEADER && (p.bg.target == null || inHeader.has(p.bg.target)))
      for (const over of grounds) headerPairs.push({...p, text: `${p.text} in the ${HEADER}`, over});
  // Own-text pairs.
  const ownTextPairs = [];
  const drawnParts = new Set(censusPairs.map(p => p.fg.target));
  for (const x of data.settings) {
    if (x.source !== 'property' || x.thing !== 'color' || !x.on || x.state) continue;
    for (const t of partsOf(ctx, x)) {
      if (drawnParts.has(t)) continue;
      const seen = censusPairs.find(p => p.bg.target === t)?.bg;
      const fill =
        seen?.tokens[0] ??
        C.partReads(t, 'background').find(r => r.when.includes('') && r.props.some(q => /^background/.test(q)))?.token;
      ownTextPairs.push({
        text: t,
        sample: 'text written straight in it',
        fg: {target: t, tokens: [], raw: null},
        bg: {target: t, tokens: fill ? [fill] : [], raw: fill ? null : (seen?.raw ?? 'transparent')},
        ...(x.when ? {when: x.when} : {}),
      });
    }
  }
  const defaultVariant = q => {
    const t = q.fg.target;
    if (!t || q.when || q.bg.target !== t) return q;
    const bgReads = C.partReads(t, 'background') ?? [];
    const fgReads = C.partReads(t, 'text') ?? [];
    const reads = (list, v) => list.find(r => r.when.includes(`variant=${v}`))?.token;
    const variants = [...(C.MAP[t]?.attrs?.variant ?? [])].filter(
      v => reads(bgReads, v) === q.bg.tokens[0] && (reads(fgReads, v) ?? q.fg.tokens[0]) === q.fg.tokens[0],
    );
    return variants.length === 1 ? {...q, when: `variant:${variants[0]}`} : q;
  };
  // Media pairs.
  const mediaPairs = [];
  const mediaSeen = new Set();
  for (const [m, rec] of Object.entries(C.MAP)) {
    const sides = rec?.mediaSides ?? [];
    const inside = new Set(rec?.contains ?? []);
    if (!rec?.media || !sides.length || !inside.size) continue;
    const reads = C.partReads(m, 'background') ?? [];
    const ground = (reads.find(r => r.when.includes('')) ?? reads[0])?.token;
    for (const q0 of [...variantPairs, ...censusPairs]) {
      const q = defaultVariant(q0);
      const t = q.fg.target;
      if (!t || t === m || !inside.has(t) || q.bg.target !== t || !TEXT_ROLES.includes(String(q.fg.tokens[0])))
        continue;
      for (const side of sides) {
        const k = `${t}|${q.when ?? q.text}|${side}`;
        if (mediaSeen.has(k)) continue;
        mediaSeen.add(k);
        mediaPairs.push({
          ...q,
          text: `${q.text} on ${m}`,
          fg: {...q.fg, tokens: [side === 'dark' ? '--color-on-dark' : '--color-on-light']},
          mediaOf: m,
          drawnIn: side,
          pageOf: q,
          ...(ground ? {over: {target: m, tokens: [ground], raw: null}} : {}),
        });
      }
    }
  }
  const {problems: measured, unchecked} = measurePairContrast(
    census,
    C,
    value,
    baseValue,
    modes,
    {
      page: m => res[m]['--color-background-body'],
      extra: [...variantPairs, ...headerPairs, ...ownTextPairs, ...mediaPairs],
    },
  );
  // Media dedup: one problem per text/drawnIn, not one per page mode.
  const mediaProblems = new Set();
  const problems = measured.filter(x => {
    const p = x.pair;
    if (!p?.drawnIn) return true;
    const k = `${x.part}|${p.when ?? ''}|${p.drawnIn}`;
    if (mediaProblems.has(k)) return false;
    mediaProblems.add(k);
    return true;
  });
  const slug = data.name;
  const plain = text => ({text, fix: null, key: text, note: true});
  const wholeOf = (pair, m) => {
    if (drawnBy(pair, m) || pair.mediaOf) return null;
    const toks = textTokens(pair, m, value);
    return (
      [...data.settings].reverse().find(
        y =>
          y.source === 'token' && !y.on && !y.when && !y.state && (!y.mode || y.mode === m) && toks.includes(y.thing),
      ) ?? null
    );
  };
  const wholeGrounds = new Map();
  for (const x of problems) {
    const w = wholeOf(x.pair, x.mode);
    if (!w) continue;
    const k = `${w.thing}|${x.mode}`;
    wholeGrounds.set(k, [...(wholeGrounds.get(k) ?? []), x.ground]);
  }
  const scoped = scopedTextProblems({C, target, data, res});

  const textProblems = problems.map(x => ({
    key: `text|${x.part}|${x.textPart ?? ''}|${x.fgToken ?? ''}|${x.bgPart ?? ''}|${x.pair?.bg?.tokens?.join('+') ?? ''}|${x.when ?? ''}|${x.sample}|${x.mode}`,
    text: `text in ${x.part} ("${x.sample}") is ${x.ratio}:1 in ${x.pair?.drawnIn ? `${x.pair.drawnIn} (${x.pair.mediaOf} draws it in its ${x.pair.drawnIn} scheme)` : x.mode} (${x.fg} on ${(x.pair ? nearerFillOf(x.pair, inScheme(x.pair, 'bg', x.mode))?.part : null) ?? x.bgPart ?? 'the page'}'s ${x.bg}${x.over ? ` over ${x.over}` : ''}); text needs 4.5:1`,
    fix: (() => {
      const pair = x.pair;
      const pairIn = pairState(pair);
      const stateFlag = pairIn ? ` --state ${pairIn}` : '';
      const fgNow = parseColor(String(value(pair, 'fg', x.mode) ?? ''));
      const secondary = fgNow && /^--color-text-(secondary|placeholder)/.test(String(pair.fg.tokens?.[0]));
      const page = parseColor(String(res[x.mode]['--color-background-body']));
      const groundsThere = secondary
        ? [
            x.ground,
            ...censusPairs
              .filter(
                q =>
                  (q.bg.target === x.bgPart || q.fg.target === x.textPart) &&
                  q.fg.tokens[0] === pair.fg.tokens[0],
              )
              .map(q => {
                const v = String(value(q, 'bg', x.mode) ?? '');
                const c = parseColor(v);
                const a = alphaOf(v);
                return c && a < 1 && page ? compositeOver(c, a, page) : c;
              })
              .filter(g => g != null && plainOn(g) === plainOn(x.ground)),
          ]
        : [];
      const color = `'${secondary ? nearestReading(fgNow, groundsThere, 4.5) : plainOn(x.ground)}'`;
      const over = pair.over;
      if (over && !pair.mediaOf) {
        const own = value(pair, 'bg', x.mode);
        const sides = new Set(
          grounds.map(g => {
            const under = parseColor(value({...pair, bg: g}, 'bg', x.mode));
            const top = parseColor(own);
            const a = alphaOf(own);
            const rgb = top && under ? (a >= 1 ? top : compositeOver(top, a, under)) : under;
            return rgb ? plainOn(rgb) : null;
          }),
        );
        if (sides.size > 1) return null;
      }
      const drawn = drawnBy(pair, x.mode);
      const variant = pairVariant(pair);
      const when = w => (w ? ` --when ${w}` : '');
      const only = part => (part && data.settings.some(s => s.on === part && s.only) ? ' --only' : '');
      const onMedia = pair.mediaOf;
      const drawnIn = pair.drawnIn;
      if (onMedia && drawnIn) {
        const q = pair.pageOf;
        const v = q ? value(q, 'bg', drawnIn) : null;
        const pg = parseColor(String(res[drawnIn]['--color-background-body']));
        const c = parseColor(String(v ?? ''));
        const a = alphaOf(String(v ?? ''));
        const through = !/gradient\(|url\(/.test(String(v ?? '')) && (!c || a < 1);
        const ground = !through ? null : c && pg ? compositeOver(c, a, pg) : pg;
        const theirs = drawnBy(pair, drawnIn);
        if (ground && plainOn(ground) !== plainOn(x.ground)) {
          if (theirs?.thing === 'color') return null;
          const want = plainOn(x.ground);
          const bars = censusPairs.some(q2 => {
            if (q2.bg.target !== onMedia || !/^--color-on-/.test(String(q2.bg.tokens[0]))) return false;
            const g = parseColor(String(value(q2, 'bg', drawnIn) ?? ''));
            return g != null && plainOn(g) !== want;
          });
          if (!bars) return `${P} set ${slug} --color-on-${drawnIn} ${color} --on ${onMedia}`;
          const tok = pair.over?.tokens?.[0];
          const was = tok ? base[x.mode]?.[tok] : null;
          return tok && was && was !== res[x.mode][tok]
            ? `${P} set ${slug} ${tok} '${was}'${stateFlag}${modeFlag(x.mode)}`
            : null;
        }
        if (x.textPart)
          return `${P} set ${slug} color ${color} --on ${x.textPart}${only(x.textPart)}${when(theirs?.when ?? variant)}${modeFlag(drawnIn)}`;
      }
      if (
        drawn?.thing === 'color' &&
        x.textPart &&
        x.bgPart &&
        x.bgPart !== x.textPart &&
        drawn.on &&
        partsOf(ctx, drawn).includes(x.textPart)
      ) {
        const holds = (a, b) => (C.MAP[a]?.contains ?? []).includes(b);
        const fg = parseColor(String(value(pair, 'fg', x.mode) ?? ''));
        const pane = [...data.settings].reverse().find(
          y =>
            y.source === 'property' &&
            /^background(-color)?$/.test(y.thing) &&
            !y.when &&
            !y.state &&
            (!y.mode || y.mode === x.mode) &&
            y.on &&
            y.on !== x.bgPart &&
            partsOf(ctx, y).some(q => holds(q, String(x.textPart))),
        );
        const paneColor = pane ? parseColor(String(pane.value)) : null;
        if (pane && fg && paneColor && holds(x.bgPart, x.textPart) && ratio(fg, paneColor) >= 4.5)
          return `${P} set ${slug} background-color '${String(pane.value)}' --on ${x.bgPart}${only(x.bgPart)}${stateFlag}${modeFlag(x.mode)}`;
      }
      const whole = wholeOf(pair, x.mode);
      const wholeOn = whole ? wholeGrounds.get(`${whole.thing}|${x.mode}`) : null;
      if (whole && wholeOn && wholeOn.length > 1 && wholeOn.every(g => plainOn(g) === plainOn(wholeOn[0]))) {
        const fg = parseColor(String(value(pair, 'fg', x.mode) ?? ''));
        if (fg) return `${P} set ${slug} ${whole.thing} '${nearestReading(fg, wholeOn, 4.5)}'${modeFlag(x.mode)}`;
      }
      if (drawn) {
        const onText = drawn.on && partsOf(ctx, drawn).includes(String(x.textPart));
        const v = drawn.when ?? (onText ? variant : null);
        const name = /^variant:([\w-]+)$/.exec(String(v ?? ''))?.[1];
        if (
          name &&
          !drawn.when &&
          drawn.on &&
          x.textPart &&
          drawn.on !== x.textPart &&
          ![...(C.MAP[drawn.on]?.attrs?.variant ?? [])].includes(name)
        )
          return `${P} set ${slug} ${drawn.thing} ${color} --on ${x.textPart}${only(x.textPart)}${when(v)}${stateFlag}${modeFlag(x.mode)}`;
        return `${P} set ${slug} ${drawn.thing} ${color}${drawn.on ? ` --on ${drawn.on}${drawn.only ? ' --only' : ''}` : ''}${when(v)}${stateFlag}${modeFlag(x.mode)}`;
      }
      if (x.textPart && autoMediaPart(x.textPart))
        return `${P} set ${slug} color ${color} --on ${x.textPart}${only(x.textPart)}${when(variant)}${stateFlag}${modeFlag(x.mode)}`;
      const groundToken = String(pair.bg.tokens?.[0] ?? '');
      if (x.bgPart && C.MAP[x.bgPart]?.media && !autoMediaPart(x.bgPart) && /^--color-on-(dark|light)$/.test(groundToken)) {
        const fg = parseColor(String(value(pair, 'fg', x.mode) ?? ''));
        return fg ? `${P} set ${slug} ${groundToken} '${plainOn(fg)}' --on ${x.bgPart}${only(x.bgPart)}` : null;
      }
      const was = pair.replaces;
      const sidesOver = was
        ? new Set(
            variantPairs
              .filter(q => q.replaces === was)
              .map(q => {
                const g = parseColor(value(q, 'bg', x.mode));
                return g ? plainOn(g) : null;
              }),
          ).size
        : 1;
      if (x.textPart && ofBase(pair, 'fg', x.mode) != null)
        return sidesOver > 1
          ? null
          : `${P} set ${slug} color ${color} --on ${x.textPart}${only(x.textPart)}${when(variant)}${stateFlag}${modeFlag(x.mode)}`;
      const token = x.fgToken ? textTokens(pair, x.mode, value)[0] : null;
      const groundsOf = test =>
        new Set(
          censusPairs
            .filter(q => q.bg.target === x.bgPart && test(q))
            .map(q => {
              const g = parseColor(value(q, 'bg', x.mode));
              return g ? plainOn(g) : '';
            }),
        ).size;
      const region = pair.over?.target;
      if (token && region && !onMedia)
        return `${P} set ${slug} ${token} ${color} --on ${region}${only(region)}${stateFlag}${modeFlag(x.mode)}`;
      const mixed =
        token && x.bgPart && x.bgPart !== x.textPart && !x.when && !pair.groundWhen && groundsOf(() => true) > 1;
      if (mixed)
        return x.textPart && groundsOf(q => q.fg.target === x.textPart) === 1
          ? `${P} set ${slug} ${token} ${color} --on ${x.textPart}${only(x.textPart)}${when(variant)}${stateFlag}${modeFlag(x.mode)}`
          : null;
      const groundPart = nearerFillOf(pair, inScheme(pair, 'bg', x.mode))?.part ?? x.bgPart;
      if (token)
        return x.bgPart && x.bgPart !== x.textPart
          ? `${P} set ${slug} ${token} ${color} --on ${groundPart}${only(String(groundPart))}${when(pair.groundWhen ?? x.when)}${stateFlag}${modeFlag(x.mode)}`
          : `${P} set ${slug} ${token} ${color}${x.textPart ? ` --on ${x.textPart}${only(x.textPart)}` : ''}${when(variant)}${stateFlag}${modeFlag(x.mode)}`;
      return x.textPart
        ? `${P} set ${slug} color ${color} --on ${x.textPart}${only(x.textPart)}${when(x.when)}${stateFlag}${modeFlag(x.mode)}`
        : null;
    })(),
  }));

  const familyScope = {C, target, data, res, base, autoMediaPart, autoMediaSide, describe: describeSetting, grays: scope.grays};
  return {
    problems: [
      ...textProblems,
      ...borderContrastProblems(familyScope),
      ...trackContrastProblems(familyScope),
      ...floatingEdgeProblems(familyScope),
      ...scoped.problems,
      ...buttonStyleProblems(familyScope),
      ...placeholderProblems(familyScope),
      ...leakedButtonProblems(familyScope),
      ...destructiveLookalike({
        data,
        res,
        findPair: v =>
          variantPairs.find(q => q.fg.target === 'button' && q.when === `variant:${v}`) ??
          (v === 'primary'
            ? censusPairs.find(q => q.fg.target === 'button' && q.bg.target === 'button' && !pairVariant(q))
            : null),
        readFill: (q, m) => value(q, 'bg', m),
      }),
      ...(() => {
        const scopedLeft = [...new Set(scoped.unmeasured)];
        return scopedLeft.length
          ? [
              plain(
                `not checked: text contrast for ${scopedLeft
                  .slice(0, 3)
                  .map(describeSetting)
                  .join('; ')}${scopedLeft.length > 3 ? ` and ${scopedLeft.length - 3} more` : ''}, set for one variant or state`,
              ),
            ]
          : [];
      })(),
      ...(unchecked.length
        ? [
            plain(
              `not checked: text on or in ${unchecked.slice(0, 3).join(', ')}${unchecked.length > 3 ? ` and ${unchecked.length - 3} more` : ''}, which the editor cannot read as one fixed color`,
            ),
          ]
        : []),
    ],
    unchecked,
  };
}
