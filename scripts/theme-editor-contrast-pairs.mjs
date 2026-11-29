// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Whole-theme text/background pair contrast measurement.
 * @input census pairs, per-mode token/value readers, and optional variant pairs
 * @output fixed-editor-shaped `{problems, unchecked}` contrast results
 * @position A direct semantic port of Astryx 0.7.17 `_compiler.mjs` contrast(),
 *   independent of React/StyleX and usable by the Vue compile owner.
 */

import {splitTop} from './theme-editor-css-color.mjs';
import {contrastAlphaOf as colorAlphaOf, parseContrastColor, ratioRgb as ratioArray} from './theme-editor-contrast-color.mjs';

const parseColorArray = value => {
  const color = parseContrastColor(value);
  return color ? [color.r, color.g, color.b] : null;
};

const compositeArray = (over, alpha, under) =>
  over.map((channel, index) => alpha * channel + (1 - alpha) * under[index]);

/** The fixed editor's color helper surface, adapted to this repository's color parser. */
export const contrastColorHelpers = {
  parseColor: parseColorArray,
  ratio: ratioArray,
  alphaOf: colorAlphaOf,
  compositeOver: compositeArray,
};

/** Colors of a gradient's stops, or null when any layer/stop cannot be read. */
export function gradientStops(value) {
  const text = String(value ?? '').trim();
  if (!/gradient\(/i.test(text)) return null;
  // The oracle trims and drops empty comma-separated pieces before reading a
  // layer or a stop, so the shorthand's final color layer is exact text.
  const top = x => splitTop(x, ',').map(part => part.trim()).filter(Boolean);
  const layers = top(text);
  const stops = [];
  for (const layer of layers) {
    // The fixed oracle's gradient grammar is case-sensitive here. That is an
    // observable oracle behavior (an uppercase function is unchecked rather
    // than measured), so this port keeps it rather than widening the grammar.
    const match = /^(?:repeating-)?(?:linear|radial|conic)-gradient\((.*)\)$/s.exec(layer);
    if (!match) {
      // A layer that is one color (the shorthand's last) is a stop too; an
      // image or an unrecognized nested gradient makes the whole background
      // unchecked, exactly as upstream's gradientStops returns null.
      if (/url\(|gradient\(/.test(layer)) return null;
      stops.push(layer);
      continue;
    }
    for (const arg of top(match[1])) {
      if (/^(?:to\b|at\b|from\b|-?[\d.]+(?:deg|turn|rad|grad)\b|circle\b|ellipse\b|closest|farthest)/.test(arg)) continue;
      const color = arg.replace(/(\s+-?[\d.]+(?:%|px|rem|em)?)+$/, '').trim();
      if (!color || /^-?[\d.]+(?:%|px|rem|em)?$/.test(color)) continue;
      stops.push(color);
    }
  }
  return stops.length ? stops : null;
}

/**
 * Measure every census pair in each mode. Callback contract is the fixed CLI's:
 * `value(pair, 'fg'|'bg', mode)` and `baseValue(...)` return the colors a pair
 * uses now and in its base; either may be a token-resolved concrete color.
 *
 * @param {{pairs: Array<any>}} parts
 * @param {{partReads?: (target: string, group: string) => string[]}} censusQueries
 */
export function measurePairContrast(parts, censusQueries, value, baseValue, modes, {page, extra = []} = {}) {
  const {parseColor, ratio, alphaOf, compositeOver} = contrastColorHelpers;
  const pageColor = mode => page?.(mode) ?? null;

  const drawn = (fg, bg, mode, beneath = pageColor(mode)) => {
    const ground =
      parseColor(beneath) ??
      parseColor(pageColor(mode)) ??
      (mode === 'dark' ? [0, 0, 0] : [255, 255, 255]);
    const bgAlpha = alphaOf(bg);
    const back = parseColor(bg);
    const under = bgAlpha === 0 ? ground : back && compositeOver(back, bgAlpha, ground);
    const top = parseColor(fg);
    if (!under || !top) return null;
    return [compositeOver(top, alphaOf(fg), under), under];
  };

  const colorBehindText = raw => {
    const match = /^(linear|radial)-gradient\((.*)\)$/s.exec(String(raw).trim());
    if (!match || splitTop(String(raw).trim(), ',').length !== 1) return null;
    const args = splitTop(match[2], ',').map(x => x.trim());
    if (args[0] && /^(?:to\b|at\b|-?[\d.]+(?:deg|turn|rad|grad)\b|circle\b|ellipse\b|closest|farthest)/.test(args[0])) args.shift();
    const stops = [];
    for (const arg of args) {
      const pos = /\s(-?[\d.]+)%$/.exec(arg);
      const color = arg.replace(/(\s+-?[\d.]+(?:%|px|rem|em)?)+$/, '').trim();
      const c = parseColor(color);
      if (!c) return null;
      stops.push({c, a: alphaOf(color), at: pos ? Number(pos[1]) / 100 : null});
    }
    if (stops.length < 2) return null;
    stops.forEach((stop, index) => {
      if (stop.at == null) stop.at = index / (stops.length - 1);
    });
    const at = match[1] === 'linear' ? 0.5 : 0;
    const index = stops.findIndex(stop => stop.at >= at);
    if (index <= 0) {
      const stop = stops[Math.max(0, index)];
      return `rgba(${stop.c.join(', ')}, ${stop.a})`;
    }
    const [lo, hi] = [stops[index - 1], stops[index]];
    const span = hi.at - lo.at;
    const fraction = span > 0 ? (at - lo.at) / span : 0;
    const mix = lo.c.map((start, channel) => Math.round(start + (hi.c[channel] - start) * fraction));
    return `rgba(${mix.join(', ')}, ${lo.a + (hi.a - lo.a) * fraction})`;
  };

  const out = [];
  const seen = new Set();
  const unchecked = new Set();
  const replaced = new Set(extra.map(x => x.replaces).filter(Boolean));

  for (const pair of [...(parts.pairs ?? []), ...extra]) {
    if (replaced.has(pair)) continue;
    if (/^--color-(?:text|icon)-disabled$/.test(String(pair.fg?.tokens?.[0]))) continue;
    if (pair.fg?.target !== pair.bg?.target && pair.bg?.target && censusQueries?.partReads?.(pair.bg.target, 'text')?.length) continue;

    for (const mode of modes) {
      const fg = value(pair, 'fg', mode);
      const whole = value(pair, 'bg', mode);
      const region = pair.over ? {...pair, bg: pair.over} : null;
      const beneath = region ? value(region, 'bg', mode) : pageColor(mode);
      const baseBeneath = region ? baseValue(region, 'bg', mode) : pageColor(mode);
      if (region && !pair.mediaOf && alphaOf(whole) >= 1 && !/gradient|url\(/.test(String(whole))) continue;

      const behind = /gradient/.test(String(whole)) ? colorBehindText(String(whole)) : null;
      const stops = behind ? [behind] : /gradient|url\(/.test(String(whole)) ? gradientStops(String(whole)) : [whole];
      if (!stops) {
        if (whole !== baseValue(pair, 'bg', mode)) unchecked.add(String(whole));
        continue;
      }
      const measured = stops.map(stop => ({stop, pair: drawn(fg, stop, mode, beneath)}));
      if (stops.length > 1 && measured.some(x => !x.pair)) {
        if (whole !== baseValue(pair, 'bg', mode)) unchecked.add(String(whole));
        continue;
      }
      const worst = measured.reduce((a, b) =>
        a.pair && b.pair && ratio(b.pair[0], b.pair[1]) < ratio(a.pair[0], a.pair[1]) ? b : a,
      );
      const bg = worst.stop;
      const drawnPair = worst.pair;
      if (!drawnPair) {
        for (const [candidate, side] of [[fg, 'fg'], [bg, 'bg']]) {
          if (candidate && !parseColor(candidate) && alphaOf(candidate) !== 0 && candidate !== baseValue(pair, side, mode)) {
            unchecked.add(String(candidate));
          }
        }
        continue;
      }
      const currentRatio = ratio(drawnPair[0], drawnPair[1]);
      if (currentRatio >= 4.5) continue;
      const was = drawn(baseValue(pair, 'fg', mode), baseValue(pair, 'bg', mode), mode, baseBeneath);
      if (was && ratio(was[0], was[1]) <= currentRatio + 0.05) continue;
      const key = `${pair.text}|${pair.fg.tokens?.[0] ?? ''}|${pair.bg.target ?? ''}|${fg}|${bg}|${beneath}|${mode}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        part: pair.text,
        mode,
        ratio: Number(currentRatio.toFixed(2)),
        sample: pair.sample,
        fg: fg !== baseValue(pair, 'fg', mode) ? String(fg) : (pair.fg.tokens?.[0] ?? String(fg)),
        bgPart: pair.bg.target,
        over:
          region && alphaOf(bg) < 1
            ? `${pair.over?.target}'s ${beneath !== baseBeneath ? String(beneath) : (pair.over?.tokens?.[0] ?? String(beneath))}`
            : null,
        bg: behind
          ? `${bg}, its gradient where the text sits`
          : stops.length > 1
            ? `${bg}, a stop of its gradient`
            : bg !== baseValue(pair, 'bg', mode)
              ? String(bg)
              : (pair.bg.tokens?.[0] ?? String(bg)),
        fgToken: pair.fg.tokens?.[0] ?? null,
        textPart: pair.fg.target ?? null,
        when: pair.when ?? null,
        ground: drawnPair[1],
        pair,
      });
    }
  }
  return {problems: out, unchecked: [...unchecked]};
}

/** Drop nonserializable circular references from measured problems for CLI JSON output. */
export function serializableContrastProblems(problems) {
  return (problems ?? []).map(({pair, ...problem}) => ({
    ...problem,
    pair: pair && {
      text: pair.text,
      fg: pair.fg,
      bg: pair.bg,
      sample: pair.sample,
      within: pair.within,
      when: pair.when,
    },
  }));
}
