// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file What a whole-theme change leaves out, by the census, each with the
 *   lines that reach it, one per part (Astryx 0.7.17 api/theme-edit/_edit.mjs
 *   leftOutParts, invoked for `set` with no on/when/state scope): square
 *   corners leave the parts drawn as pills round (they read --radius-full);
 *   a wider or narrower --border-width does not reach the surfaces that draw
 *   no border or a fixed line of their own, and moves every divider's rule
 *   with it. With the census helpers it reads (Astryx 0.7.17 _check.mjs
 *   pillParts/pillDrawnRadios/indicatorLines/selectedBoxes/dividerParts/
 *   borderlessSurfaces and _missed.mjs borderFrames).
 * @input the property-checks engine input (the pinned oracle census and
 *   tables), the pinned census insertion order, the pinned oracle token
 *   defaults, and the committed settings.
 * @output `leftOutParts(input, slug, data, sub, s)` —
 *   Array<{note: string, run: string[]}>, byte-identical to the oracle's.
 * @position scripts/ — imported by scripts/theme-editor-set.mjs (finishSet).
 */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {partReads, radioMark, partsOf, variantValues} from './theme-editor-property-checks.mjs';
import {cornersPlain} from './theme-editor-corners-dial.mjs';
import {onlyMeans} from './theme-editor-contrast-tables.mjs';
import {THEME_EDITOR_PREFIX as P, quoteCommandArgument} from './theme-editor-command.mjs';

const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
const preview = join(repositoryRoot, 'scripts/theme-editor-preview');

function readJson(name) {
  return JSON.parse(readFileSync(join(preview, name), 'utf8'));
}

// ---------------------------------------------------------------------------
// The census iteration order. oracle-census.generated.json sorts the part
// keys for the file; upstream iterates Object.keys(C.MAP), the census build's
// insertion (render) order, and every part list a note names follows it.
// oracle-census-order.generated.json pins that order from the same oracle
// build (same censusKey). Keys an injected census has beyond it (never the
// pinned oracle input) follow in the census's own order.
// ---------------------------------------------------------------------------

let censusOrderCache = null;

/** The pinned insertion order of the oracle census build's part keys. */
export function oracleCensusOrder() {
  censusOrderCache ??= readJson('oracle-census-order.generated.json').order ?? [];
  return censusOrderCache;
}

/** The census part keys in the upstream iteration order (Object.keys(C.MAP)). */
export function censusKeysInOrder(input) {
  const order = oracleCensusOrder();
  const pinned = order.filter(k => Object.hasOwn(input.map, k));
  const extra = Object.keys(input.map ?? {}).filter(k => !order.includes(k));
  return [...pinned, ...extra];
}

/** Whether the token is one a part reads for any aspect (Astryx 0.7.17 readsToken). */
export function readsToken(input, part, token) {
  return Object.keys(input.groups).some(g =>
    (partReads(input, part, g) ?? []).some(r => r.token === token));
}

/**
 * The radio marks (radioMark) whose circle the installed Core draws with
 * the pill token (--radius-full), not a knob inside a pill (a switch's
 * thumb goes with its switch); radioCircle reads a Core that draws it at
 * 50%. On such a Core, squaring the pills would square the radios, which
 * then read as checkboxes; the editor keeps the token at Core's value on
 * them. A Core that draws the circle at 50% gives none, so this switches
 * off by itself there (Astryx 0.7.17 pillDrawnRadios).
 */
export function pillDrawnRadios(input) {
  /** A radio's mark whose corners read --radius-full. */
  const pillCircle = pt =>
    radioMark(input, pt) &&
    Object.values(input.map[pt]?.at?.['border-radius'] ?? {}).some(v =>
      /--radius-full/.test(String(v)));
  /** Inside a pill that is no such mark (a switch's thumb). */
  const inPill = pt =>
    censusKeysInOrder(input).some(
      p =>
        (input.map[p]?.contains ?? []).includes(pt) &&
        readsToken(input, p, '--radius-full') &&
        !pillCircle(p),
    );
  return censusKeysInOrder(input).filter(pt => pillCircle(pt) && !inPill(pt));
}

/**
 * The parts drawn as pills: they read --radius-full, which the corners
 * dial leaves round. A radio mark, and what it holds (its dot), is no pill
 * (Astryx 0.7.17 pillParts).
 */
export function pillParts(input) {
  const radios = new Set(
    pillDrawnRadios(input).flatMap(m => [m, ...(input.map[m]?.contains ?? [])]),
  );
  return censusKeysInOrder(input).filter(
    p => !radios.has(p) && readsToken(input, p, '--radius-full'),
  );
}

/**
 * The lines a part draws as an indicator, by the census: a part with no
 * parts inside and one side of a fixed size of a few pixels at rest, the
 * other following what it marks (no fixed size), that shows a state: its
 * fill only when selected (a tab's underline) or its length taken from an
 * anchor (an outline's bar). Each with the side that is its thickness
 * (Astryx 0.7.17 indicatorLines).
 */
export function indicatorLines(input) {
  /** @type {Array<{part: string, side: 'height' | 'width'}>} */
  const out = [];
  for (const pt of censusKeysInOrder(input)) {
    if ((input.map[pt]?.contains ?? []).length) continue;
    const fills = partReads(input, pt, 'background') ?? [];
    if (!fills.length) continue;
    const at = input.map[pt]?.at ?? {};
    const selectedOnly = fills.every(r =>
      r.when.every(w => /selected=selected/.test(w)));
    const anchored = Object.values(at)
      .flatMap(v => Object.values(v))
      .some(v => /anchor-size\(/.test(String(v)));
    if (!selectedOnly && !anchored) continue;
    const fixedPx = side =>
      Object.entries(at[side] ?? {})
        .filter(([sel]) => !/:/.test(sel))
        .map(([, v]) => /^\s*(\d*\.?\d+)px\s*$/.exec(String(v))?.[1])
        .find(px => px != null);
    for (const side of ['height', 'width']) {
      const px = fixedPx(side);
      const other = fixedPx(side === 'height' ? 'width' : 'height');
      if (px != null && Number(px) > 0 && Number(px) <= 4 && other == null) {
        out.push({part: pt, side});
        break;
      }
    }
  }
  return out;
}

/**
 * The parts that draw a box only when selected (a nav item's or a
 * segment's fill in its selected state, none at rest) and no border: a
 * border for them goes on that state. An indicator line and a table row
 * (its cells draw the rules) are none (Astryx 0.7.17 selectedBoxes).
 */
export function selectedBoxes(input) {
  const lines = new Set(indicatorLines(input).map(x => x.part));
  const dividers = new Set(dividerParts(input));
  return censusKeysInOrder(input).filter(pt => {
    if (lines.has(pt)) return false;
    // A row of a table: its cells draw the rules between rows.
    if ((input.map[pt]?.contains ?? []).some(c => dividers.has(c))) return false;
    const fills = partReads(input, pt, 'background') ?? [];
    // A press or hover state written as an attribute is no resting fill.
    const atRest = fills.some(r =>
      r.when.some(w => !/:|selected|\[/.test(w)));
    const selected = fills.some(
      r =>
        /^--color-(?!overlay)/.test(r.token) &&
        r.when.some(w => /selected=selected/.test(w) && !/:/.test(w)),
    );
    const bordered = (partReads(input, pt, 'border') ?? []).some(
      r => r.token === '--border-width' || /^--color-border/.test(r.token),
    );
    return selected && !atRest && !bordered;
  });
}

/**
 * The surfaces whose border the shared border tokens never reach, as the
 * census reads them: the containers, menus and overlays (a part with an
 * elevation shadow, or one the layer runtime places: a tooltip), a framed
 * surface (container or element corners and a fill around other parts: a
 * banner, a segmented control), a label box (an inline box with a fill
 * and room around its label: a badge, a token), and every part that draws
 * a fixed line of its own at rest (a popover's 1px, a secondary button's
 * edge), whose border reads no border width or border color token.
 * --border-width does not widen any of them (Astryx 0.7.17 borderlessSurfaces).
 */
export function borderlessSurfaces(input) {
  const rest = r => r.when.some(w => !/:|selected/.test(w));
  /** Whether the layer runtime places the part (its sizes read the layer's inset). */
  const layered = pt =>
    Object.values(input.map[pt]?.own ?? {}).some(x =>
      (x?.values ?? []).some(v => /--astryx-layer-/.test(String(v))));
  /** A box with container or element corners and a fill around other parts (a banner, a segmented control). */
  const framed = pt =>
    (partReads(input, pt, 'corners') ?? []).some(
      r => /^--radius-(?:container|element)$/.test(r.token) && rest(r),
    ) &&
    (partReads(input, pt, 'background') ?? []).some(rest) &&
    (input.map[pt]?.contains ?? []).length > 0;
  /** The values a part sets at rest. */
  const atRest = (pt, k) =>
    Object.entries(input.map[pt]?.at?.[k] ?? {})
      .filter(([sel]) => !/:/.test(sel))
      .map(([, v]) => String(v));
  // A part that draws its box only when selected takes its border there.
  const selectedOnly = new Set(selectedBoxes(input));
  /** An inline box with a fill and room inside it around its label (a badge, a token). */
  const labelBox = pt =>
    !selectedOnly.has(pt) &&
    atRest(pt, 'display').some(v => /^inline-(?:flex|block)$/.test(v.trim())) &&
    [...atRest(pt, 'padding-inline'), ...atRest(pt, 'padding')].some(
      v => !/^\s*0(?:px)?\s*$/.test(v),
    ) &&
    (partReads(input, pt, 'background') ?? []).some(rest);
  /** A line of a fixed width at rest (not a token, not 0). */
  const fixedLine = pt =>
    Object.entries(input.map[pt]?.at ?? {}).some(
      ([k, v]) =>
        /^border(-[a-z-]+)?-width$/.test(k) &&
        Object.entries(v).some(
          ([sel, w]) =>
            !/:/.test(sel) &&
            !/^\s*0(?:px)?\s*$/.test(String(w)) &&
            !/var\(/.test(String(w)),
        ),
    );
  const candidates = new Set([
    ...(input.families.containers ?? []),
    ...(input.families.menus ?? []),
    ...censusKeysInOrder(input).filter(
      pt =>
        layered(pt) ||
        framed(pt) ||
        labelBox(pt) ||
        fixedLine(pt) ||
        (partReads(input, pt, 'shadow') ?? []).some(
          r => /^--shadow-/.test(r.token) && rest(r),
        ),
    ),
  ]);
  // (A line on some sides only, a grouped button's join with the one before
  // it, is no box of the part's own.)
  return [...candidates].filter(
    pt =>
      !(partReads(input, pt, 'border') ?? []).some(
        r =>
          (r.token === '--border-width' || /^--color-border/.test(r.token)) &&
          (r.props ?? ['border']).some(
            p =>
              !/^border-(top|bottom|left|right|(inline|block)(-(start|end))?)-/.test(p),
          ),
      ),
  );
}

/**
 * The parts that draw a divider with the shared border width: one side's
 * border (a table cell's bottom rule) or an inner line (a divider's), not
 * a box around the part nor an edge of a cornered box (a list row's). A
 * wider --border-width makes their rules heavy (Astryx 0.7.17 dividerParts).
 */
export function dividerParts(input) {
  return censusKeysInOrder(input).filter(pt => {
    const at = input.map[pt]?.at ?? {};
    const reads = k =>
      Object.values(at[k] ?? {}).some(v => /--border-width/.test(String(v)));
    if (reads('border-width')) return false;
    const sides = Object.keys(at).filter(
      k => /^border-[a-z-]+-width$/.test(k) && reads(k),
    );
    const inner = (input.map[pt]?.inside?.['--border-width'] ?? []).some(
      p => /^(height|width|block-size|inline-size)$/.test(p),
    );
    // A rule, not a box: a part with corners of its own (a list row, a
    // button) draws an edge of the box it is.
    const cornered = (partReads(input, pt, 'corners') ?? []).some(
      r => /^--radius-/.test(r.token),
    );
    return !cornered && (sides.length === 1 || (!sides.length && inner));
  });
}

/** Whether the theming targets hold the part (ctx.project.target.has). */
const targetHas = (input, p) => Object.hasOwn(input.target ?? {}, p);

/**
 * The surfaces a border width does not reach that draw a box of their own
 * (a dialog, a banner, a filled button's variants), each with the steps
 * that frame it with `value`: scoped to the variants that draw a filled
 * box at rest, where some do not (a ghost button); none for a part that
 * draws no box at rest (a ghost toggle button, a menu row), one whose
 * filled variants set cannot name, or one a border setting covers. Show's
 * missed list and set's note on a border width both take them
 * (Astryx 0.7.17 _missed.mjs borderFrames).
 */
export function borderFrames(input, data, value) {
  const covered = p =>
    data.settings.some(
      x =>
        x.on &&
        !x.state &&
        partsOf(input, x).includes(p) &&
        /^(border(-width|-style|-color)?|--border-[\w-]+)$/.test(x.thing),
    );
  /** The fills a part draws (never the shared hover and pressed tints). */
  const fills = p =>
    (partReads(input, p, null) ?? []).filter(
      r =>
        /^--color-/.test(r.token) &&
        !/^--color-overlay-/.test(r.token) &&
        r.props.some(x => /^background/.test(x)),
    );
  /** @type {Array<{part: string, why: string, steps: Array<{thing: string, value: string, on: string, when?: string}>}>} */
  const out = [];
  for (const p of borderlessSurfaces(input).filter(
    x => targetHas(input, x) && !covered(x),
  )) {
    // A part whose variants differ, some with a filled box and some with
    // none (a button's ghost): only the variants that draw a filled box
    // at rest get a frame; one with no fill is borderless on purpose.
    const variants = [
      ...new Set(
        fills(p)
          .flatMap(r => r.when)
          .filter(w => !/:|aria-|selected|\[/.test(w))
          .map(w => /(?:^|\s)variant=(\S+)/.exec(w)?.[1])
          .filter(Boolean),
      ),
    ];
    // A part that draws no filled box at rest in any variant (a ghost
    // toggle button, a menu row: their fills are pressed, hover or
    // selected ones) is borderless on purpose: no frame for it.
    const boxAtRest = fills(p).some(r =>
      r.when.some(w => w === '' || !/:|aria-|selected|\[/.test(w)));
    if (!boxAtRest) continue;
    const all = [...(input.map[p]?.attrs?.variant ?? [])];
    const scoped = variants.length && all.some(v => !variants.includes(v));
    // Scoped to variants set can name (the part's own variant prop); a
    // part whose filled variants set cannot name is left out: one frame
    // for all of them would frame the ones that draw no box.
    const settable = variantValues(input, p)?.variant ?? [];
    if (scoped && !variants.every(v => settable.includes(v))) continue;
    out.push({
      part: p,
      why: scoped
        ? `still borderless: the border width reaches no border it does not draw (the ${variants.join(', ')} variant${variants.length > 1 ? 's' : ''}; the others draw no box)`
        : 'still borderless: the border width reaches no border it does not draw',
      steps: (scoped ? variants.map(v => `variant:${v}`) : [undefined]).map(
        when => ({thing: 'border', value, on: p, ...(when ? {when} : {})}),
      ),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// The token defaults upstream reads as ctx.project.core.tokenDefaults: the
// pinned oracle's, as oracle-values.generated.json records them (Core
// 0.7.17's, with upstream's own fallbacks when a token is absent).
// ---------------------------------------------------------------------------

let tokenDefaultsCache = null;

/** The pinned oracle Core token defaults (ctx.project.core.tokenDefaults). */
export function oracleTokenDefaults() {
  if (!tokenDefaultsCache) {
    try {
      tokenDefaultsCache = readJson('oracle-values.generated.json').tokenDefaults ?? {};
    } catch {
      tokenDefaultsCache = {};
    }
  }
  return tokenDefaultsCache;
}

/**
 * What a whole-theme change leaves out, by the census, each with the lines
 * that reach it, one per part: square corners leave the parts drawn as
 * pills round (they read --radius-full); a wider or narrower
 * --border-width does not reach the surfaces that draw no border or a
 * fixed line of their own, and moves every divider's rule with it
 * (Astryx 0.7.17 _edit.mjs leftOutParts).
 * @param input the property-checks engine input (the pinned oracle census).
 * @param {string} slug
 * @param data the committed settings data (the new row already in it).
 * @param {string} sub the command (`set` alone leaves notes; undo has none).
 * @param s the setting as saved.
 * @returns {Array<{note: string, run: string[]}>}
 */
export function leftOutParts(input, slug, data, sub, s) {
  if (sub !== 'set' || s.on || s.when || s.state) return [];
  const has = p => targetHas(input, p);
  /** @type {Array<{note: string, run: string[]}>} */
  const out = [];
  if (
    s.source === 'dial' &&
    s.thing === 'corners' &&
    ['square', '0px'].includes(cornersPlain(String(s.value)) ?? '') &&
    !data.settings.some(x => x.thing === '--radius-full' && !x.on)
  ) {
    const pills = pillParts(input).filter(has);
    // On a Core that draws a radio's circle with the pill token, the radio
    // marks keep it at Core's value (pillDrawnRadios).
    const radios = pillDrawnRadios(input).filter(has);
    const round = String(oracleTokenDefaults()['--radius-full'] ?? '9999px');
    const only = m => (onlyMeans(m) === 'member' ? ' --only' : '');
    if (pills.length)
      out.push({
        note: `the parts drawn as pills stay round (${pills.join(', ')}): they read --radius-full, which corners leaves as it is; ${radios.length ? `these square them and keep the radio marks round (${radios.join(', ')})` : 'this squares them'}:`,
        run: [
          `${P} set ${slug} --radius-full 0px`,
          ...radios.map(
            m => `${P} set ${slug} --radius-full ${round} --on ${m}${only(m)}`,
          ),
        ],
      });
  }
  if (s.source === 'token' && s.thing === '--border-width') {
    const line = quoteCommandArgument(`${s.value} solid var(--color-border)`);
    // The same frames show's missed list has (only parts that draw a box,
    // scoped to the variants that do); none for a width of zero, which
    // draws no border anywhere.
    const zero = /^0(?:px|rem|em)?$/.test(String(s.value).trim());
    const frames = zero
      ? []
      : borderFrames(input, data, `${s.value} solid var(--color-border)`);
    const bare = frames.map(x => x.part);
    if (frames.length)
      out.push({
        note: `--border-width does not reach the surfaces that draw no border or a fixed line of their own (${bare.join(', ')}); these give each one:`,
        run: frames.flatMap(x =>
          x.steps.map(
            st =>
              `${P} set ${slug} border ${quoteCommandArgument(st.value)} --on ${st.on}${st.when ? ` --when ${st.when}` : ''}`,
          ),
        ),
      });
    const own = String(oracleTokenDefaults()['--border-width'] ?? '1px');
    const pinned = p =>
      data.settings.some(x => x.thing === '--border-width' && x.on === p);
    const dividers = dividerParts(input).filter(
      p => has(p) && !bare.includes(p) && !pinned(p),
    );
    if (dividers.length && String(s.value).trim() !== own)
      out.push({
        note: `the dividers draw their rules at --border-width too, so they are ${s.value} now (${dividers.join(', ')}); these keep each at ${own}:`,
        run: dividers.map(
          p => `${P} set ${slug} --border-width ${own} --on ${p}`,
        ),
      });
    const boxed = p =>
      data.settings.some(
        x => x.on === p && x.state === 'selected' && /^border/.test(x.thing),
      );
    const selected = zero
      ? []
      : selectedBoxes(input).filter(p => has(p) && !boxed(p));
    if (selected.length)
      out.push({
        note: `the parts that draw a box only when selected draw no border (${selected.join(', ')}); these give each one there:`,
        run: selected.map(
          p => `${P} set ${slug} border ${line} --on ${p} --state selected`,
        ),
      });
    const lines = indicatorLines(input).filter(
      x =>
        has(x.part) &&
        !data.settings.some(y => y.on === x.part && y.thing === x.side),
    );
    if (lines.length && String(s.value).trim() !== own)
      out.push({
        note: `the indicator lines keep their own thickness (${lines.map(x => x.part).join(', ')}); these draw each at ${s.value}:`,
        run: lines.map(
          x => `${P} set ${slug} ${x.side} ${s.value} --on ${x.part}`,
        ),
      });
  }
  return out;
}
