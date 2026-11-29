// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Static theme-editor tables the contrast analysis reads: part groups,
 *   floating panels, top-bar components, lifted-secondary-text parts, and the
 *   group expansion of a setting's `--on` (`partsOf`). Verbatim extractions
 *   from Astryx 0.7.17 `_tables.mjs` / `_catalog.mjs` / palette `mapping.mjs`,
 *   plus the target-metadata normalization the standalone contrast pipeline
 *   uses in place of the fixed editor's `project.target`.
 * @input generated theme-target metadata rows (or a plain object map)
 * @output normalized part metadata lookups and group expansion helpers
 * @position Standalone contrast infrastructure; no compile-chain file is
 *   modified by this module.
 */

import {THEME_EDITOR_PREFIX} from './theme-editor-command.mjs';

/** The command prefix every fix line starts with: the Syntrofic theme editor's. */
export const EDITOR_PREFIX = THEME_EDITOR_PREFIX;

/**
 * The part groups `--on` names, verbatim from the fixed tables. Members are
 * target keys.
 */
export const FAMILIES = Object.freeze({
  inputs: [
    'text-input',
    'text-area',
    'number-input',
    'date-input',
    'time-input',
    'date-time-input',
    'date-range-input',
    'selector',
    'multi-selector',
    'complex-selector',
    'typeahead',
    'tokenizer',
  ],
  containers: [
    'card',
    'dialog',
    'drawer',
    'popover',
    'hover-card',
    'bottom-sheet',
    'selectable-card',
    'clickable-card',
  ],
  checks: ['checkbox-indicator', 'radio-indicator'],
  menus: [
    'dropdown-menu',
    'selector-popup',
    'multi-selector-popup',
    'typeahead-dropdown',
    'context-menu',
  ],
});

/**
 * Groups whose members always look alike: styling one member styles them
 * all unless `--only` is given.
 */
export const AUTO_SPREAD = Object.freeze(['inputs', 'checks']);

/** @param {string} target @returns {string | null} */
export const familyOf = target =>
  Object.entries(FAMILIES).find(([, members]) => members.includes(target))?.[0] ?? null;

/**
 * What `--only` means on a place, verbatim from the fixed tables.
 * @param {string | undefined} on
 * @returns {'member' | 'own' | 'group'}
 */
export const onlyMeans = on => {
  if (!on || Object.hasOwn(FAMILIES, on)) return 'group';
  const fam = familyOf(on);
  return fam && AUTO_SPREAD.includes(fam) ? 'member' : 'own';
};

/**
 * The panels that float over the page (menus, popovers, dialogs), verbatim:
 * the floating-edge contrast family measures these.
 */
export const FLOATING_PANELS = Object.freeze([
  'dialog',
  'popover',
  'drawer',
  'hover-card',
  'dropdown-menu',
  'selector-popup',
]);

/**
 * The components the in-app preview's top bar draws, in kebab target form
 * (the fixed catalog's TOP_BAR_COMPONENTS through `kebab`).
 */
export const TOP_BAR_TARGETS = Object.freeze([
  'top-nav',
  'top-nav-heading',
  'segmented-control',
  'segmented-control-item',
]);

/**
 * The parts whose secondary text the official Neutral theme lifts, with the
 * block it lifts it in and what the text sits on: the accent tint, except
 * under segmented-control labels, which sit on the translucent neutral
 * track, and the colored card fills for the color variants. Verbatim
 * expansion of the fixed palette's `OFFICIAL_NEUTRAL_LIFTED` through
 * `liftGround`.
 * @type {ReadonlyArray<readonly [string, string, string]>}
 */
export const LIFT_PARTS = Object.freeze([
  ['item', 'selected', '--color-accent-muted'],
  ['tree-list-item', 'selected', '--color-accent-muted'],
  ['file-input', 'mode:dropzone', '--color-accent-muted'],
  ['citation', 'variant:number', '--color-accent-muted'],
  ['segmented-control-item', 'base', '--color-neutral'],
  ['card', 'variant:blue', '--color-background-blue'],
  ['card', 'variant:cyan', '--color-background-cyan'],
  ['card', 'variant:green', '--color-background-green'],
  ['card', 'variant:orange', '--color-background-orange'],
  ['card', 'variant:pink', '--color-background-pink'],
  ['card', 'variant:purple', '--color-background-purple'],
  ['card', 'variant:red', '--color-background-red'],
  ['card', 'variant:teal', '--color-background-teal'],
  ['card', 'variant:yellow', '--color-background-yellow'],
]);

/** What lifted secondary text sits on: the contrast check measures it there. */
export const LIFT_GROUND_TOKENS = new Set(LIFT_PARTS.map(([, , g]) => g));

/**
 * Normalize target metadata into the fixed editor's `project.target` lookup
 * shape. Accepts the generated targets JSON rows (`{key, className,
 * component, props, states, values, stateValues}`), a plain object map keyed
 * by target, a Map, or the legacy contrast shape `{[target]: {component}}`.
 * @param {unknown} input
 * @returns {{has: (target: string) => boolean, get: (target: string) => {component: string | null, props: string[], states: string[], values: Record<string, string[]>, stateValues: Record<string, string>} | undefined}}
 */
export function normalizeTargetMeta(input) {
  const rows = new Map();
  const put = (key, value) => {
    if (!key) return;
    const row = value ?? {};
    rows.set(String(key), {
      component: row.component ?? null,
      props: [...(row.props ?? [])],
      states: [...(row.states ?? [])],
      values: {...(row.values ?? {})},
      stateValues: {...(row.stateValues ?? {})},
    });
  };
  if (input instanceof Map) {
    for (const [key, value] of input.entries()) put(key, value?.value ?? value);
  } else if (Array.isArray(input)) {
    for (const row of input) put(row?.key ?? row?.target ?? row?.name, row);
  } else if (input && typeof input === 'object') {
    for (const [key, value] of Object.entries(input)) put(key, value);
  }
  // The generated metadata nests rows under `targets`; unwrap that shape too.
  if (!rows.size && input && typeof input === 'object' && Array.isArray(/** @type {any} */ (input).targets)) {
    for (const row of /** @type {any} */ (input).targets) put(row?.key, row);
  }
  return {
    has: target => rows.has(target),
    get: target => rows.get(target),
    size: rows.size,
  };
}


/**
 * Whether one parsed component doc describes a single wrapped form control,
 * the fixed editor's wrapsOneControl test. `props` may be the docs' authoring
 * array or the CLI's normalized object.
 * @param {any} doc
 */
export function componentDocWrapsOneControl(doc) {
  const raw = doc?.props;
  const entries = Array.isArray(raw)
    ? raw.map(prop => [prop?.name, prop])
    : Object.entries(raw ?? {});
  const props = Object.fromEntries(entries.filter(([name]) => typeof name === 'string'));
  return /form/i.test(String(doc?.category ?? '')) &&
    Object.keys(props).some(name => /disabled/i.test(name)) &&
    props.children?.type !== 'ReactNode';
}

/**
 * The fixed editor's partComponentDocs + wrapsOneControl lookup: the target's
 * owning component first, then the component named like the part.
 * @param {string} target dashed target key
 * @param {{component?: string | null} | null | undefined} row target metadata
 * @param {Record<string, any>} componentDocs component name -> parsed doc
 */
export function wrapsOneControl(target, row, componentDocs = {}) {
  const pascal = String(target).replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
  return [row?.component, pascal]
    .filter(name => name != null && componentDocs[name])
    .some(name => componentDocWrapsOneControl(componentDocs[name]));
}

/**
 * CamelCase a dashed property or condition word, the fixed editor's `camel`.
 * @param {string} s
 */
export const camelCase = s => String(s).replace(/-([a-z])/g, (_, c) => c.toUpperCase());

/**
 * The parts that draw a part's corners by position: the part itself when it
 * has a radius of its own, else the parts inside it whose names extend it
 * (a button group's buttons).
 * @param {{MAP: Record<string, any>, target: {has: (t: string) => boolean}}} scope
 * @param {string} part
 */
export function cornerParts(scope, part) {
  const rec = scope.MAP[part];
  if (!rec || rec.own?.['border-radius']) return [part];
  const inner = (rec.contains ?? []).filter(
    t =>
      scope.MAP[t]?.own?.['border-radius'] &&
      t.startsWith(`${part}-`) &&
      scope.target.has(t),
  );
  return inner.length ? inner : [part];
}

/**
 * The parts that draw a part's border: the part itself, or, when it draws
 * none of its own and its edges are the borders of parts inside it, those.
 * @param {{MAP: Record<string, any>, target: {has: (t: string) => boolean}}} scope
 * @param {string} part
 */
export function borderParts(scope, part) {
  const own = scope.MAP[part]?.own ?? {};
  if (Object.keys(own).some(k => /^border(?!.*radius)/.test(k))) return [part];
  const inner = cornerParts(scope, part).filter(t => t !== part);
  return inner.length ? inner : [part];
}

/**
 * The parts that paint a part's box (a text input itself; a date and time
 * field's two boxes, where the row around them paints none).
 * @param {{MAP: Record<string, any>, target: {has: (t: string) => boolean}}} scope
 * @param {string} part
 */
export function fillParts(scope, part) {
  const own = scope.MAP[part]?.own ?? {};
  if (own['background-color'] || own.background) return [part];
  const inner = cornerParts(scope, part).filter(
    t => t !== part && (scope.MAP[t]?.own?.['background-color'] || scope.MAP[t]?.own?.background),
  );
  return inner.length ? inner : [part];
}

/** Kebab-case a camelCase or spaced word, the fixed editor's `kebab`. */
export const kebabCase = s =>
  String(s)
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();

/**
 * Whether a group member draws a property as the member named does, at
 * rest: a group styled alike spreads a setting only where its members are
 * alike in Core. Unknown either way counts as alike.
 * @param {{MAP: Record<string, any>}} scope
 * @param {{on?: string, thing?: string}} s
 * @param {string} member
 */
export function drawnAlike(scope, s, member) {
  if (member === s.on || !s.on) return true;
  const thing = String(s.thing ?? '');
  if (thing.startsWith('--')) return true;
  const prop = thing === 'corners' ? 'border-radius' : kebabCase(thing);
  const rest = part => {
    const at = scope.MAP?.[part]?.at?.[prop];
    if (!at) return null;
    const vals = Object.entries(at)
      .filter(([cond]) => !/:/.test(cond))
      .map(([, v]) => String(v).trim());
    return vals.length ? [...new Set(vals)].sort().join(' | ') : null;
  };
  const a = rest(s.on);
  const b = rest(member);
  return a == null || b == null || a === b;
}

/**
 * The parts a setting styles: the group when `--on` names one, the whole
 * group of an always-alike member unless `--only`, else the one part.
 * Verbatim port of the fixed editor's `partsOf` onto the standalone census.
 * @param {{MAP: Record<string, any>, target: {has: (t: string) => boolean}}} scope
 * @param {{on?: string, only?: boolean, thing?: string}} s
 * @returns {string[]}
 */
export function partsOf(scope, s) {
  if (!s.on) return [];
  if (s.thing === 'font') return [];
  const has = t => scope.target.has(t);
  const spread = members =>
    /^border(?!.*radius)(-|$)/.test(s.thing)
      ? [...new Set(members.flatMap(t => borderParts(scope, t)))]
      : /^background(-color)?$/.test(s.thing)
        ? [...new Set(members.flatMap(t => fillParts(scope, t)))]
        : members;
  if (FAMILIES[s.on]) return spread(FAMILIES[s.on].filter(has));
  const fam = familyOf(s.on);
  if (fam && onlyMeans(s.on) === 'member' && !s.only)
    return spread(FAMILIES[fam].filter(has).filter(m => drawnAlike(scope, s, m)));
  return [s.on];
}

/**
 * The states Core paints from an ARIA attribute rather than a data attribute
 * of its own. Verbatim port of the fixed editor's `ARIA_STATES` selectors.
 */
export const ARIA_STATES = {
  current: {attr: 'aria-current', selector: '[aria-current]:not([aria-current="false"])'},
  pressed: {attr: 'aria-pressed', selector: '[aria-pressed="true"]'},
  expanded: {attr: 'aria-expanded', selector: '[aria-expanded="true"]'},
};

/**
 * The selector piece a painted state keys on. Verbatim port of the fixed
 * editor's `stateKey`: ARIA states read their attribute selector; `disabled`
 * reads the control inside the part when the part wraps one control.
 * @param {string} state
 * @param {boolean} [wrapsControl]
 */
export function stateKey(state, wrapsControl = false) {
  const aria = ARIA_STATES[/** @type {keyof typeof ARIA_STATES} */ (state)];
  if (aria) return `:is(${aria.selector})`;
  if (state !== 'disabled') return `:${state}`;
  return wrapsControl
    ? ':is(:disabled,[aria-disabled="true"],:has(:is(input,button,select,textarea):is(:disabled,[aria-disabled="true"])))'
    : ':is(:disabled,[aria-disabled="true"])';
}

/**
 * Where a part's painted states live in its component style table, the fixed
 * editor's `stateSlot` verbatim: states the part declares (`own`) key the
 * block (`when+state`, with the state's census value where it differs), the
 * rest join as one pseudo selector inside it.
 * @param {string[]} own the target's declared runtime states
 * @param {string | null | undefined} state
 * @param {string | null | undefined} when
 * @param {boolean} [wrapsControl]
 * @param {Record<string, string>} [values] the value Core writes for each state
 * @returns {{key: string, pseudo: string | null}}
 */
export function stateSlot(own, state, when, wrapsControl = false, values = {}) {
  const pieces = state ? String(state).split('+') : [];
  const keyed = pieces
    .filter(p => own.includes(p))
    .map(p => (values[p] && values[p] !== p ? `${p}:${values[p]}` : p));
  const pseudo = pieces
    .filter(p => !own.includes(p))
    .map(p => stateKey(p, wrapsControl))
    .join('');
  return {
    key: [...(when == null ? [] : [when]), ...keyed].join('+') || 'base',
    pseudo: pseudo || null,
  };
}

/**
 * Read a value out of a base theme's component style table the way the fixed
 * editor's `baseComponent` does: the `when` block with no `base` fallback
 * (a part whose base theme leaves it to Core reads Core, not the base's base
 * block), state resolution through {@link stateSlot} with the part's declared
 * states and census state values, and string-only values (`light-dark()` is
 * resolved by the caller per mode).
 *
 * `wrapsOneControl` needs the component docs (form category, a disabled prop,
 * no children content), which the standalone layer does not carry; callers
 * pass the lookup result or `false`.
 *
 * @param {Record<string, any> | null | undefined} components base theme's `components`
 * @param {string} target
 * @param {string} prop camelCase
 * @param {{when?: string | null, state?: string | null, states?: string[], stateValues?: Record<string, string>, wrapsControl?: boolean}} s
 * @returns {string | null}
 */
export function baseComponentValue(components, target, prop, s = {}) {
  const t = components?.[target];
  if (!t) return null;
  let b = t[s.when ?? 'base'];
  if (s.state) {
    const states = s.states ?? [];
    const wraps = s.wrapsControl ?? false;
    const slot = stateSlot(states, s.state, s.when, wraps, s.stateValues);
    b = slot.pseudo
      ? (t[slot.key]?.[slot.pseudo] ??
        t[slot.key]?.[stateSlot(states, s.state, s.when).pseudo ?? ''] ??
        t[slot.key]?.[`:${s.state}`])
      : t[slot.key];
  }
  const v = b?.[prop];
  return typeof v === 'string' ? v : null;
}
