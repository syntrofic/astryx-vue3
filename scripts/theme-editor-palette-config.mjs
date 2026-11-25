// Copyright (c) Meta Platforms, Inc. and affiliates.
// Palette configuration merge from Astryx 0.7.17 theme-edit/_palette.mjs.

export const paletteConfigName = 'palette.config.json';
export const paletteGenerationFailure = Symbol('palette generation failure');

function unreadConfigFields(config, tools) {
  const keysOutside = (item, keys) => item && typeof item === 'object'
    ? Object.keys(item).filter(key => !keys.includes(key)) : [];
  return [
    ...keysOutside(config, tools.GENERATION_INPUT_KEYS),
    ...config.families.flatMap((family, index) => {
      const name = `families[${index}]`;
      return [
        ...keysOutside(family, tools.FAMILY_INPUT_KEYS).map(key => `${name}.${key}`),
        ...(Array.isArray(family?.anchors) ? family.anchors.flatMap((anchor, position) =>
          keysOutside(anchor, tools.ANCHOR_INPUT_KEYS).map(key => `${name}.anchors[${position}].${key}`)) : []),
      ];
    }),
  ];
}

function checkStops(stops, fail) {
  if (stops == null) return;
  if (!Array.isArray(stops) || !stops.length || stops.some(stop => !Number.isFinite(stop))) {
    throw fail('Stops must be a list of numbers.');
  }
  if (!stops.includes(0) || !stops.includes(100) || stops.filter(stop => stop > 0 && stop < 100).length < 5) {
    throw fail('Stops need 0 and 100 at the ends and at least five shades between them.');
  }
  const ordered = [...stops].sort((a, b) => a - b);
  if (ordered.some((stop, index) => index > 0 && stop - ordered[index - 1] > 25)) {
    throw fail('The gap between adjacent stops cannot exceed 25.');
  }
}

function mergeFamily(old, dial, config, tools, warnings) {
  const {family: made, stop} = tools.dialFamily(dial, config, ['light', 'dark']);
  const kind = made.kind ?? (old?.kind === 'chromatic' ? 'chromatic' : undefined);
  const anchors = Array.isArray(old?.anchors) ? old.anchors : [];
  const madeAnchors = made.anchors ?? [];
  const isSeedAnchor = anchor => anchor?.policy === 'exact' &&
    (tools.sameColor(anchor.color, old?.seed) || tools.sameColor(anchor.color, dial.seed));
  const seedStop = (anchors.find(anchor => isSeedAnchor(anchor) && anchor.mode === 'light') ??
    anchors.find(isSeedAnchor))?.stop;
  const kept = anchors.filter(anchor => {
    if (isSeedAnchor(anchor) && anchor.stop === seedStop) return false;
    if (!anchor || anchor.mode !== 'light' && anchor.mode !== 'dark') {
      warnings.push(`Dropped ${dial.id} anchor at shade ${String(anchor?.stop)} with invalid mode ${String(anchor?.mode)}.`);
      return false;
    }
    if (madeAnchors.some(own => own.mode === anchor.mode && own.stop === anchor.stop)) {
      warnings.push(`The exact ${dial.id} color replaces its ${anchor.mode} anchor at shade ${tools.shade(anchor.stop)}.`);
      return false;
    }
    return true;
  });
  const merged = {...old, ...made, name: old?.name ?? made.name, kind,
    anchors: [...madeAnchors, ...kept].sort((a, b) => a.mode === b.mode ? a.stop - b.stop : a.mode === 'light' ? -1 : 1)};
  if (kind == null) delete merged.kind;
  if (!merged.anchors.length) delete merged.anchors;
  const keys = new Set([...tools.FAMILY_INPUT_KEYS, ...Object.keys(merged)]);
  return {family: Object.fromEntries([...keys].filter(key => Object.hasOwn(merged, key)).map(key => [key, merged[key]])), stop};
}

export function planEditorPalette({dials, vibrancy, previousVibrancy, existing, context, tools, fail}) {
  if (existing == null && !dials.length) return null;
  const config = existing ? {...existing} : {recipe: tools.PALETTE_RECIPE_V2};
  const warnings = [];
  if (config.recipe != null && !tools.PALETTE_RECIPES.includes(config.recipe)) {
    throw fail(`Unknown recipe ${JSON.stringify(config.recipe)}. Expected ${tools.PALETTE_RECIPES.join(' or ')}.`);
  }
  checkStops(config.stops, fail);
  // The opposite mode is also used by inverted surfaces in a one-mode theme.
  if (config.modeStrategy != null && config.modeStrategy !== 'light-and-dark') {
    warnings.push(`Mode strategy ${config.modeStrategy} changed to light-and-dark.`);
  }
  config.modeStrategy = 'light-and-dark';
  if (vibrancy != null) {
    if (config.vibrancy != null && config.vibrancy !== vibrancy && config.vibrancy !== previousVibrancy) {
      warnings.push(`The vibrancy setting ${vibrancy} replaces the configured value ${config.vibrancy}.`);
    }
    config.vibrancy = vibrancy;
  } else if (previousVibrancy != null && config.vibrancy === previousVibrancy) {
    delete config.vibrancy;
  }

  if (config.families != null && !Array.isArray(config.families)) {
    warnings.push('Replaced the invalid families list with the color settings.');
  }
  const before = Array.isArray(config.families) ? config.families : [];
  const configuredRoles = before.filter(family => dials.some(dial => dial.id === family?.id)).map(family => family.id);
  if (new Set(configuredRoles).size !== configuredRoles.length) {
    throw fail('Each configured color family must have a unique id.');
  }
  const fills = {};
  const active = dials.map(dial => {
    const {family, stop} = mergeFamily(before.find(item => item?.id === dial.id), dial, config, tools, warnings);
    if (dial.id !== 'neutral') fills[dial.id] = tools.fillAt(stop);
    return family;
  });
  const remaining = active.slice();
  const families = before.flatMap(family => {
    if (!family) return [];
    if (!tools.PALETTE_DIALS.includes(family.id)) return [family];
    return active.some(item => item.id === family.id) && remaining.length ? [remaining.shift()] : [];
  });
  if (!families.length && !remaining.length) return null;
  config.families = [...families, ...remaining];
  const unread = unreadConfigFields(config, tools);
  if (unread.length) warnings.push(`The color generator does not read ${unread.join(', ')}.`);
  try {
    if (Object.keys(fills).length) {
      config.families = tools.anchorDarkFills(config, dials, fills, context, (id, stop) =>
        warnings.push(`The exact ${id} color replaces its dark anchor at shade ${tools.shade(stop)}.`),
      );
    }
    return {config, fills, warnings, candidate: tools.generateTonalPalette(config)};
  } catch (error) {
    const problem = fail(`Could not generate colors. ${error instanceof Error ? error.message : String(error)}`);
    problem[paletteGenerationFailure] = true;
    throw problem;
  }
}
