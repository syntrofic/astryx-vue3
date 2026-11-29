// Copyright (c) Meta Platforms, Inc. and affiliates.
// Derived from Astryx 0.7.17 api/theme-edit/_settings.mjs and _tables.mjs.
const factors = {tight: 0.75, compact: 0.875, medium: 1, roomy: 1.125, spacious: 1.25};

function splitTop(value, divider) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < value.length; i++) {
    const character = value[i];
    if (character === '(') depth++;
    else if (character === ')') depth--;
    else if (character === divider && depth === 0) {
      parts.push(value.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(value.slice(start));
  return parts;
}

export function sizePx(v, vars = {}, seen = new Set()) {
  let t = String(v).trim();
  // A token the dial or the theme gives a value (var(--spacing-12)),
  // through that value; a clamp() at its preferred value held to its
  // bounds, or its upper bound when the preferred one is no length;
  // min() and max() of the lengths they hold.
  const fn = /^(var|clamp|min|max)\((.*)\)$/is.exec(t);
  if (fn) {
    const args = splitTop(fn[2], ',').map(x => x.trim());
    if (fn[1].toLowerCase() === 'var') {
      const own = vars[args[0]];
      if (own != null && !seen.has(args[0])) return sizePx(own, vars, new Set([...seen, args[0]]));
      return args[1] != null ? sizePx(args.slice(1).join(','), vars, seen) : null;
    }
    const n = args.map(x => sizePx(x, vars, seen));
    if (fn[1].toLowerCase() === 'clamp') {
      const [lo, mid, hi] = n;
      if (lo == null || hi == null) return null;
      return mid == null ? hi : Math.min(hi, Math.max(lo, mid));
    }
    const known = /** @type {number[]} */ (n.filter(x => x != null));
    if (!known.length) return null;
    return fn[1].toLowerCase() === 'min'
      ? Math.min(...known)
      : Math.max(...known);
  }
  const calc = /^calc\((.*)\)$/is.exec(t);
  if (calc) t = calc[1].trim();
  const terms =
    t.match(/[+-]?\s*[\d.]+(?:px|rem|em|pt|pc|in|cm|mm|q)\b|\S+/gi) ?? [];
  let sum = 0;
  let sign = 1;
  for (const raw of terms) {
    const x = raw.replace(/\s+/g, '');
    if (x === '+' || x === '-') {
      if (!calc) return null;
      sign = x === '-' ? -1 : 1;
      continue;
    }
    const m = /^([+-]?)([\d.]+)(px|rem|em|pt|pc|in|cm|mm|q)$/i.exec(x);
    if (!m || (!calc && terms.length > 1)) return null;
    // Absolute units by their fixed ratio to px; em and rem against the
    // 16px a control's text starts from.
    const n = parseFloat(m[2]) * (PX_PER[m[3].toLowerCase()] ?? 1);
    if (!Number.isFinite(n)) return null;
    sum += (m[1] === '-' ? -1 : 1) * sign * n;
    sign = 1;
  }
  return terms.length ? sum : null;
}

/** Pixels per unit of each length unit a kept size may be written in. */
const PX_PER = /** @type {Record<string, number>} */ ({
  px: 1,
  rem: 16,
  em: 16,
  pt: 96 / 72,
  pc: 16,
  in: 96,
  cm: 96 / 2.54,
  mm: 96 / 25.4,
  q: 96 / 101.6,
});

/**
 * Spacing steps scaled with the spacing dial, kept in order around the
 * steps the theme keeps exact: each the plain scaled value unless it would
 * meet or pass a kept one; those are spread evenly between the kept one and
 * the nearest step that keeps its place. A step with no room below a kept
 * one takes the value of the one below it.
 * @param {Array<[string, number]>} steps token name and the base value, in px
 * @param {number} f the rung's factor
 * @param {Record<string, number>} kept exact steps the theme keeps, in px
 * @param {string[]} [noRoom] filled with the steps left no room
 * @returns {Array<[string, number]>} every step's new value in px, kept ones as kept
 */
export function spacingSteps(steps, f, kept, noRoom = []) {
  const px = [...steps].sort((a, b) => a[1] - b[1]);
  const n = px.map(([k, v]) => (k in kept ? kept[k] : v * f));
  const isKept = (/** @type {number} */ i) => px[i][0] in kept;
  px.forEach(([, base], k) => {
    if (!isKept(k)) return;
    // The steps below that would meet or pass it are spread evenly between
    // the last one that does not and it.
    let j0 = k;
    while (
      j0 > 0 &&
      !isKept(j0 - 1) &&
      n[j0 - 1] >= n[k] &&
      px[j0 - 1][1] < base
    )
      j0--;
    if (j0 < k) {
      const lo = j0 > 0 ? n[j0 - 1] : 0;
      if (lo >= n[k])
        for (let j = j0; j < k; j++) {
          n[j] = lo;
          noRoom.push(px[j][0]);
        }
      else
        for (let j = j0; j < k; j++)
          n[j] = lo + ((n[k] - lo) * (j - j0 + 1)) / (k - j0 + 1);
    }
    // The steps above that would meet or fall under it, likewise up to the
    // next one that does not (or above it by their own scaled steps).
    let j1 = k;
    while (
      j1 < n.length - 1 &&
      !isKept(j1 + 1) &&
      n[j1 + 1] <= n[k] &&
      px[j1 + 1][1] > base
    )
      j1++;
    if (j1 > k) {
      const hi = j1 < n.length - 1 ? n[j1 + 1] : null;
      for (let j = k + 1; j <= j1; j++)
        n[j] =
          hi == null
            ? n[k] + (px[j][1] - base) * f
            : n[k] + ((hi - n[k]) * (j - k)) / (j1 - k + 1);
    }
  });
  return px.map(([k], i) => [k, n[i]]);
}

/**
 * Control heights scaled with the spacing dial (a denser theme has shorter
 * controls), each kept distinct and in order: smallest to largest, a
 * control never under 24px (the smallest target a pointer can use
 * comfortably, unless the theme starts below it), each the plain scaled
 * value unless it would meet the one below, which then keeps its own step
 * scaled above it.
 * @param {Array<[string, string]>} sizes token name and the theme's value
 * @param {number} f the spacing rung's factor
 * @param {Record<string, number>} [kept] exact sizes the theme keeps, in px,
 *   which the others stay in order around
 * @param {string[]} [noRoom] filled with the sizes left no room between
 *   two kept ones (each then equals the one below it)
 * @returns {Array<[string, string]>} the tokens it writes, in px
 */
export function controlSizes(sizes, f, kept = {}, noRoom = []) {
  const px = sizes
    .filter(([, v]) => /^[\d.]+px$/.test(String(v).trim()))
    .map(([k, v]) => /** @type {[string, number]} */ ([k, parseFloat(v)]))
    .sort((a, b) => a[1] - b[1]);
  /** @type {number[]} */
  const n = px.map(([k, v]) =>
    k in kept ? kept[k] : Math.max(Math.min(24, v), Math.round(v * f)),
  );
  /** The step between two sizes, scaled. @param {number} i */
  const step = i => Math.max(1, Math.round((px[i][1] - px[i - 1][1]) * f));
  // Only a size that would meet (or pass) the one below moves, up; then one
  // that would meet a kept size above it moves down (a kept size stays).
  for (let i = 1; i < n.length; i++)
    if (!(px[i][0] in kept) && n[i] <= n[i - 1]) n[i] = n[i - 1] + step(i);
  for (let i = n.length - 2; i >= 0; i--)
    if (!(px[i][0] in kept) && n[i] >= n[i + 1]) n[i] = n[i + 1] - step(i + 1);
  // A size between two that cannot both move (kept, or one kept and the
  // other already at its place) sits halfway between them; with no room
  // between them it takes the smaller one's size, and the result says so.
  for (let i = 1; i < n.length - 1; i++)
    if (!(px[i][0] in kept) && (n[i] <= n[i - 1] || n[i] >= n[i + 1])) {
      const mid = Math.round(((n[i - 1] + n[i + 1]) / 2) * 2) / 2;
      if (mid > n[i - 1] && mid < n[i + 1]) n[i] = mid;
      else {
        n[i] = n[i - 1];
        noRoom.push(px[i][0]);
      }
    }
  return px
    .map(([k], i) => /** @type {[string, string]} */ ([k, `${n[i]}px`]))
    .filter(([k]) => !(k in kept));
}

export function spacingFactor(value) {
  return Object.hasOwn(factors, value) ? factors[value] : undefined;
}

export function spacingDial(factor, base, explicit, scoped = {}, authored = {}, location = '') {
  const steps = [];
  const sizes = [];
  const keptSteps = {};
  const keptSizes = {};
  const dialVars = {};
  const tokens = {};
  for (const [token, original] of Object.entries(base)) {
    if (token.startsWith('--spacing-') && /rem$/.test(original)) {
      steps.push([token, Number.parseFloat(original) * 16]);
    } else if (token.startsWith('--size-element-')) {
      sizes.push([token, original]);
    }
  }
  const rootExact = new Map([...explicit].map(([token, {light}]) => [token, light]));
  for (const [token, value] of Object.entries(authored)) rootExact.set(token, value);
  for (const [token, value] of rootExact) {
    if (!token.startsWith('--spacing-')) continue;
    const px = sizePx(value);
    if (px != null) keptSteps[token] = px;
  }
  const squeezedSteps = [];
  for (const [token, px] of spacingSteps(steps, factor, keptSteps, squeezedSteps)) {
    if (Object.hasOwn(keptSteps, token)) {
      dialVars[token] = rootExact.get(token);
    } else {
      const value = `${Number((px / 16).toFixed(3))}rem`;
      dialVars[token] = value;
      // A whole-theme exact step holds inside the part, even if it
      // could not contribute a numeric anchor to the spacing ladder.
      if (!location || !rootExact.has(token)) tokens[token] = value;
    }
  }
  const exactSizes = new Map([...explicit].map(([token, {light}]) => [token, light]));
  for (const [token, value] of Object.entries(scoped)) exactSizes.set(token, value);
  for (const [token, value] of Object.entries(authored)) exactSizes.set(token, value);
  for (const [token, value] of exactSizes) {
    if (!token.startsWith('--size-element-')) continue;
    const px = sizePx(value, dialVars);
    if (px != null) keptSizes[token] = px;
  }
  const squeezedSizes = [];
  const result = {...tokens, ...Object.fromEntries(controlSizes(sizes, factor, keptSizes, squeezedSizes))};
  for (const token of Object.keys(authored)) delete result[token];
  const notes = [
    ...squeezedSteps.map(token =>
      `${token} has no room between the exact spacing steps kept around it, so it takes the value of the one below it`,
    ),
    ...squeezedSizes.map(token =>
      `${token}${location} has no room between the exact sizes kept around it, so it takes the size of the one below it`,
    ),
  ];
  return {tokens: result, notes};
}


/** The canonical conjunction order the fixed editor saves for visual scopes. */
export function canonicalVisualWhen(when) {
  return String(when ?? '').split('+').filter(Boolean).sort().join('+');
}

/**
 * The scoped exact control-size settings that need sibling size corrections,
 * keyed by part and canonical visual scope. State-scoped rows never apply at
 * rest, so the fixed spacing inference does not build a resting ladder for
 * them. Later rows win a repeated token, as the settings themselves do.
 * `expandPart` is the host compiler's group expansion hook (inputs, menus,
 * containers); without one the row's own part is used.
 */
export function sizeCorrectionScopes(rows, expandPart) {
  const scopes = new Map();
  for (const row of rows ?? []) {
    if (row?.source !== 'token' || !/^--size-element-/.test(String(row.thing ?? '')) ||
        !row.on || row.when == null || row.state != null) continue;
    const when = canonicalVisualWhen(row.when);
    if (!when) continue;
    const parts = typeof expandPart === 'function' ? expandPart(row.on, row) : [row.on];
    for (const part of parts ?? []) {
      const key = `${part}\0${when}`;
      const scope = scopes.get(key) ?? {part, when, exact: {}};
      scope.exact[row.thing] = row.value;
      scopes.set(key, scope);
    }
  }
  return scopes;
}

/**
 * Control-size corrections for one part scope. This is the fixed editor's
 * variant-scope rule made explicit for hosts: whole-theme, authored and
 * unscoped part sizes are anchors; exact sizes in the same scope replace the
 * same anchor token; generated sibling corrections are never fed back in as
 * anchors. Only size tokens are returned.
 */
export function controlSizeCorrections(factor, base, explicit, scoped = {}, authored = {}, location = '') {
  const result = spacingDial(factor, base, explicit, scoped, authored, location);
  return {
    sizes: Object.fromEntries(Object.entries(result.tokens).filter(([token]) => token.startsWith('--size-element-'))),
    notes: result.notes,
  };
}
