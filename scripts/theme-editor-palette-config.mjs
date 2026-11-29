// Copyright (c) Meta Platforms, Inc. and affiliates.
// Palette configuration merge from Astryx 0.7.17 theme-edit/_palette.mjs.

export const paletteConfigName = 'palette.config.json';
export const paletteGenerationFailure = Symbol('palette generation failure');

const paletteModes = ['light', 'dark'];
const minInnerStops = 5;
const maxStopGap = 25;
const defaultStopExample = '0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100';

function list(value) {
  return Array.isArray(value) ? value : [];
}

function unreadConfigFields(config, tools) {
  const keysOutside = (item, keys) => item && typeof item === 'object' && !Array.isArray(item)
    ? Object.keys(item).filter(key => !keys.includes(key)) : [];
  return [
    ...keysOutside(config, tools.GENERATION_INPUT_KEYS),
    ...list(config.families).flatMap((family, index) => {
      const name = `families[${index}]`;
      return [
        ...keysOutside(family, tools.FAMILY_INPUT_KEYS).map(key => `${name}.${key}`),
        ...list(family?.anchors).flatMap((anchor, position) =>
          keysOutside(anchor, tools.ANCHOR_INPUT_KEYS).map(key => `${name}.anchors[${position}].${key}`)),
      ];
    }),
  ];
}

/**
 * Refuse a stop layout the token mapping cannot use. The generator itself
 * checks ordering, bounds and duplicates; this is the editor's earlier,
 * repair-oriented layout diagnostic (Astryx 0.7.17 usableStops).
 */
function checkStops(stops, fail) {
  if (stops == null) return;
  const values = Array.isArray(stops) ? stops : [];
  const shown = Array.isArray(stops)
    ? stops.map(stop => JSON.stringify(stop)).join(', ')
    : JSON.stringify(stops);
  const fix = `Remove "stops" from it to use the default 21 shades, or give ${defaultStopExample}. Nothing was changed.`;
  const refuse = why => {
    throw fail(`its stops (${shown}) ${why}. ${fix}`);
  };
  if (!Array.isArray(stops) || !values.length) refuse('are not a list of numbers');
  const bad = values.filter(stop => typeof stop !== 'number' || !Number.isFinite(stop));
  if (bad.length) {
    refuse(`hold ${bad.map(stop => JSON.stringify(stop)).join(', ')}, which ${bad.length > 1 ? 'are not numbers' : 'is not a number'}`);
  }
  if (!values.includes(0) || !values.includes(100)) {
    refuse('need 0 (black) and 100 (white) at the ends');
  }
  const inner = values.filter(stop => stop > 0 && stop < 100);
  if (inner.length < minInnerStops) {
    refuse(`leave ${inner.length} shades between black and white, and the color tokens need at least ${minInnerStops}`);
  }
  const ordered = [...values].sort((a, b) => a - b);
  const gap = Math.max(...ordered.slice(1).map((stop, index) => stop - ordered[index]));
  if (gap > maxStopGap) {
    refuse(`leave a gap of ${gap} between two shades, and the color tokens need one at least every ${maxStopGap}`);
  }
}

function sameColor(tools, a, b) {
  return typeof tools.sameColor === 'function' ? tools.sameColor(a, b) : String(a).toLowerCase() === String(b).toLowerCase();
}

function shade(tools, stop) {
  return typeof tools.shade === 'function' ? tools.shade(stop) : String(Math.round(stop * 100) / 100);
}

function isGray(tools, seed) {
  if (typeof tools.isGray === 'function') return tools.isGray(seed);
  const hex = /^#?([0-9a-f]{6})$/i.exec(String(seed ?? '').trim())?.[1];
  if (!hex) return false;
  return hex.slice(0, 2).toLowerCase() === hex.slice(2, 4).toLowerCase() &&
    hex.slice(2, 4).toLowerCase() === hex.slice(4, 6).toLowerCase();
}

function orderedFamily(family, tools) {
  const ordered = {};
  for (const key of tools.FAMILY_INPUT_KEYS) if (Object.hasOwn(family, key)) ordered[key] = family[key];
  for (const key of Object.keys(family)) if (!Object.hasOwn(ordered, key)) ordered[key] = family[key];
  return ordered;
}

function configColorsKey(config, firstRecipe) {
  return JSON.stringify([
    config?.vibrancy ?? null,
    list(config?.families).map(family => [family?.id, String(family?.seed ?? '').toLowerCase()]),
  ]);
}

/**
 * Merge color dials into an existing palette config, preserving the parts
 * of a hand edit the fixed editor preserves and explaining every conflict it
 * replaces. Optional history inputs (`previousSeeds`, `previousVibrancy`,
 * `previousMode`, `configWrittenByEditor`) are what let the merge tell a
 * hand edit apart from a file the editor itself wrote; without them it is
 * deliberately silent, as the fixed editor is.
 */
function mergeFamily(old, dial, config, tools, warnings, note, wasSaved, modes) {
  const previous = old && typeof old === 'object' ? old : {};
  const neutral = dial.id === 'neutral';
  if (previous.seed != null && wasSaved && !sameColor(tools, previous.seed, wasSaved)) {
    note(`the ${dial.id} seed ${previous.seed} there is replaced by ${dial.source ? `the ${dial.source} your theme source sets` : `your ${dial.id} setting`}, ${dial.seed}`);
  }
  const {family: made, stop} = tools.dialFamily(dial, config, modes);
  const kind = made.kind ?? (previous.kind === 'chromatic' ? 'chromatic' : undefined);
  if (previous.kind === 'neutral' && !kind && !neutral && !(wasSaved && isGray(tools, wasSaved))) {
    note(`the ${dial.id} kind "neutral" is dropped: your ${dial.id} is not a gray, and a neutral kind turns its shades gray where no exact color holds them`);
  }
  const madeAnchors = made.anchors ?? [];
  const anchors = list(previous.anchors);
  const seedColored = anchor => anchor?.policy === 'exact' &&
    (sameColor(tools, anchor.color, previous.seed) ||
      sameColor(tools, anchor.color, dial.seed) ||
      (wasSaved && sameColor(tools, anchor.color, wasSaved)));
  const editorStop = (anchors.find(anchor => seedColored(anchor) && anchor.mode === 'light') ??
    anchors.find(seedColored))?.stop;
  const kept = [];
  for (const anchor of anchors) {
    if (seedColored(anchor) && anchor.stop === editorStop) continue;
    if (!modes.includes(anchor?.mode)) {
      note(`the ${dial.id} ${anchor?.mode} anchor at shade ${shade(tools, anchor?.stop)} is dropped: the theme has no ${anchor?.mode} mode`);
      continue;
    }
    if (madeAnchors.some(own => own.mode === anchor.mode && own.stop === anchor.stop)) {
      note(`your ${anchor.mode} anchor at shade ${shade(tools, anchor.stop)} of ${dial.id} is replaced by your exact ${dial.id} color`);
      continue;
    }
    kept.push(anchor);
  }
  if (kept.length && wasSaved && !sameColor(tools, wasSaved, dial.seed)) {
    note(`keeps your own ${dial.id} anchors (${kept.map(anchor => `${anchor.mode} ${anchor.stop} ${anchor.color}`).join(', ')}): they were set for your earlier ${dial.id}, ${wasSaved}, and still pull its shades toward them`, true);
  }
  const merged = {
    ...previous,
    id: dial.id,
    name: previous.name ?? made.name,
    seed: dial.seed,
    ...(kind ? {kind} : {}),
    anchors: [...madeAnchors, ...kept].sort((a, b) =>
      a.mode === b.mode ? a.stop - b.stop : a.mode === 'light' ? -1 : 1),
  };
  if (!kind) delete merged.kind;
  if (!merged.anchors.length) delete merged.anchors;
  return {family: orderedFamily(merged, tools), stop};
}

export function planEditorPalette({
  dials, vibrancy, previousVibrancy, existing, context, tools, fail,
  previousSeeds = {}, previousMode, configWrittenByEditor = false,
  file = paletteConfigName, vibrancyCommand,
}) {
  if (existing == null && !dials.length) return null;
  const own = existing && typeof existing === 'object' && !Array.isArray(existing);
  const config = own ? {...existing} : {recipe: tools.PALETTE_RECIPE_V2};
  const warnings = [];
  const note = (text, keeps = false) => warnings.push(`${file}${keeps ? ' ' : ': '}${text}`);
  if (config.recipe != null && !tools.PALETTE_RECIPES.includes(config.recipe)) {
    throw fail(`Unknown recipe ${JSON.stringify(config.recipe)}. Expected ${tools.PALETTE_RECIPES.join(' or ')}.`);
  }
  checkStops(config.stops, fail);

  // Every editor palette keeps both modes: inverted surfaces in a one-mode
  // theme still read the opposite half. previousMode only suppresses the
  // hand-edit note for a modeStrategy the editor itself wrote before.
  const modes = paletteModes;
  if (vibrancy != null) {
    if (config.vibrancy != null && previousVibrancy == null && config.vibrancy !== vibrancy) {
      note(`your vibrancy ${config.vibrancy} there is replaced by the vibrancy setting, ${vibrancy}`);
    }
    config.vibrancy = vibrancy;
  } else if (previousVibrancy != null) {
    delete config.vibrancy;
  } else if (config.vibrancy != null) {
    note(`keeps the vibrancy ${config.vibrancy} written there by hand; ${vibrancyCommand ?? `set vibrancy ${config.vibrancy}`} makes it a setting`, true);
  }

  const wrote = previousMode === 'light-only' || previousMode === 'dark-only' ? previousMode : null;
  if (config.modeStrategy != null && config.modeStrategy !== 'light-and-dark' && config.modeStrategy !== wrote) {
    note(`modeStrategy ${config.modeStrategy} is now light-and-dark, the modes the theme has`);
  }
  config.modeStrategy = 'light-and-dark';

  if (config.families != null && !Array.isArray(config.families)) {
    note('families was not a list, so it is made again from your color settings');
  }
  const before = Array.isArray(config.families) ? config.families : [];
  const fills = {};
  const familyOf = (previous, dial) => {
    const wasSaved = configWrittenByEditor && previous?.seed != null
      ? previous.seed
      : previousSeeds?.[dial.id];
    return mergeFamily(previous, dial, config, tools, warnings, note, wasSaved, modes);
  };

  const families = before.map(family => {
    if (!tools.PALETTE_DIALS.includes(family?.id)) return family;
    const dial = dials.find(item => item.id === family.id);
    if (!dial) return null;
    const merged = familyOf(family, dial);
    if (dial.id !== 'neutral') fills[dial.id] = tools.fillAt(merged.stop);
    return merged.family;
  }).filter(Boolean);
  for (const dial of dials) {
    if (!families.some(family => family?.id === dial.id)) {
      const merged = familyOf(null, dial);
      if (dial.id !== 'neutral') fills[dial.id] = tools.fillAt(merged.stop);
      families.push(merged.family);
    }
  }
  if (!families.length) return null;
  // Dial families keep the order of their color settings in the slots they
  // already occupy among the author's own families.
  const slots = families.map((family, index) => tools.PALETTE_DIALS.includes(family?.id) ? index : -1).filter(index => index >= 0);
  const inOrder = dials.map(dial => families.find(family => family?.id === dial.id)).filter(Boolean);
  if (inOrder.length === slots.length) slots.forEach((index, position) => families[index] = inOrder[position]);
  config.families = families;

  const firstRecipe = tools.PALETTE_RECIPE ?? 'astryx-oklch-v1';
  if (own && (config.recipe ?? firstRecipe) === firstRecipe && configColorsKey(existing, firstRecipe) !== configColorsKey(config, firstRecipe)) {
    note(`makes its colors with the ${firstRecipe} recipe it was made with, whose pale shades stay at the edge of what a screen shows whatever the vibrancy; "recipe": "${tools.PALETTE_RECIPE_V2}" there makes them follow the vibrancy and each color's own strength (its colors change once)`, true);
  }

  const unread = unreadConfigFields(config, tools);
  if (unread.length) {
    note(`the color generator does not read ${unread.join(', ')}, so ${unread.length > 1 ? 'they change' : 'it changes'} nothing`);
  }
  if (config.neutralProfile != null) {
    const grays = families.filter(family => family?.kind === 'neutral');
    const unheld = grays.filter(family => modes.some(mode => !list(family.anchors).some(anchor => anchor.mode === mode)));
    if (!unheld.length) {
      note(`neutralProfile ${config.neutralProfile} changes nothing here: ${grays.length ? 'each gray color holds its exact color in every mode, and that sets its grays' : 'no color is a gray'}`);
    }
  }

  try {
    if (Object.keys(fills).length) {
      config.families = tools.anchorDarkFills(config, dials, fills, context, (id, stop) =>
        note(`your dark anchor at shade ${shade(tools, stop)} of ${id} is replaced by your exact ${id} color`));
    }
    return {config, fills, warnings, candidate: tools.generateTonalPalette(config)};
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    const problem = fail(`the colors could not be generated: ${detail.replace(/\.$/, '')}. Fix that part of the file by hand, or remove it. Nothing was changed.`);
    problem[paletteGenerationFailure] = true;
    problem.cause = error;
    throw problem;
  }
}
