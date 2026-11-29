// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of @astryxdesign/cli 0.7.17 api/theme-edit/_how-commands.mjs (the
// commands `how` suggests: written for the user's theme, quoted so a shell
// runs them as printed, and each one checked as `set` checks it, so an
// answer names only commands that are accepted and change the theme), with
// the helpers of _settings.mjs it shares (nearest; refuse and the error
// are the editor's shared ones, scripts/theme-editor-command.mjs). What
// `set` accepts is not decided here: the theme engine (`ctx.engine`) checks
// each step, so the same algorithm runs over the local Vue editor engine or
// over the fixed oracle's recorded verdicts.
import {typoDistance, typoLimit, typoNear} from './theme-editor-css-color.mjs';
import {ERROR_CODES, LIKE, P} from './theme-editor-how-tables.mjs';
import {ThemeEditorError, quoteCommandArgument, refuse} from './theme-editor-command.mjs';

/** The theme name commands use when the app has no theme yet. */
export const EXAMPLE_THEME = 'my-theme';

export {ThemeEditorError, refuse, quoteCommandArgument};

/**
 * Whether typed words negate what they name (`not round`, `no caps`,
 * `anything but blue`, `unbold`, `non-bold`, `rounded-none`).
 * @param {string} x
 */
export function negates(x) {
  return /(^|[\s-])(not|no|non|without|never|less)([\s-]|$)|anything but|^un(round|bold|rais|outlin|cap)|-none$/i.test(
    String(x).trim(),
  );
}

/**
 * Up to `n` names close to `x`, within the editor's one typo limit,
 * nearest by edit distance first (Astryx 0.7.17 _settings.mjs nearest).
 * @param {string} x
 * @param {Iterable<string>} list
 * @param {number} [n]
 */
export function nearest(x, list, n = 3) {
  if (negates(x) && ![...list].some(c => /^(no|not)-/.test(c) && typoNear(x, c))) return [];
  if (x.length > 64) return [];
  const limit = typoLimit(x);
  const typed = x.toLowerCase();
  return [...list]
    .filter(c => c.length > 2)
    .map(c => [c, typoDistance(typed, c.toLowerCase(), limit)])
    .filter(([, d]) => d <= limit)
    .sort((a, b) => a[1] - b[1])
    .slice(0, n)
    .map(([c]) => c);
}

/**
 * One change a command makes.
 * @typedef {object} Step
 * @property {'set' | 'undo'} verb
 * @property {string} thing
 * @property {string} [value]
 * @property {string} [on]
 * @property {string} [when]
 * @property {string} [state]
 * @property {string} [mode]
 * @property {boolean} [only]
 */

/**
 * The theme an answer's commands are for: the one named, the only one, or
 * the one changed last; with none, a theme the answer first makes. The
 * engine supplies what the theme builds to and the checks its steps pass.
 * @param {any} ctx
 * @param {string | undefined} name
 */
export async function howTheme(ctx, name) {
  const store = ctx.store;
  const themes = store.editedThemes('changed');
  let data = null;
  let slug = name ?? themes[0] ?? EXAMPLE_THEME;
  let note = null;
  if (name === '')
    throw new ThemeEditorError(
      '--theme was given no name.',
      [{name: `${P} how --list kinds`, reason: 'or leave --theme out'}],
      ERROR_CODES.ERR_INVALID_ARGUMENT,
    );
  if (name) data = store.loadTheme(name);
  else if (themes.length) {
    try {
      data = store.loadTheme(slug);
    } catch (e) {
      if (!(e instanceof ThemeEditorError)) throw e;
      note = `${slug} cannot be read (${e.message}); the commands are checked against a new theme instead`;
    }
    if (themes.length > 1 && !note)
      note = `the commands are for ${slug}, the theme changed last; --theme picks another of: ${themes.join(', ')}`;
  }
  // With no editor theme, the theme the app shows now is what the answer
  // starts from, when it is a base the editor can start from.
  const appDefault = (() => {
    try {
      const d = store.appDefault();
      return d && LIKE.includes(d) ? d : null;
    } catch {
      return null;
    }
  })();
  const startLike = appDefault ?? LIKE[0];
  if (!name && !themes.length)
    note = `the app has no theme yet; the commands are for a theme named ${EXAMPLE_THEME}, made first with: ${P} new ${EXAMPLE_THEME} --like ${startLike}${appDefault ? ` (${appDefault} is the theme the app shows now)` : ''}`;
  const exists = Boolean(data);
  if (!data) {
    if (!themes.length) slug = EXAMPLE_THEME;
    data = {name: slug, like: startLike, mode: 'both', settings: []};
  }
  const built = await ctx.engine.theme(slug, data, {exists});
  return {
    slug,
    exists,
    themes,
    note,
    previewDamage: store.previewDamage?.() ?? null,
    chosenBy: name ? 'named' : !themes.length ? 'none' : themes.length === 1 ? 'only' : 'last-changed',
    data,
    base: built.base,
    own: built.own,
    undoSteps: exists ? (store.undoSteps?.(slug) ?? 0) : 0,
    bodyFontReachesHeadings: built.bodyFontReachesHeadings,
    /** @param {Step[]} steps @returns {{ok: true} | {ok: false, why: string, run?: string[]}} */
    check: steps => built.check(steps),
    /** The states set takes on a part, for this theme. @param {string} part */
    settableStates: part => built.settableStates(part),
    ...(built.measure ? {measure: built.measure} : {}),
    ...(built.valueAfter ? {valueAfter: built.valueAfter} : {}),
  };
}

/**
 * A step as the command a person runs.
 * @param {Step} st
 * @param {string} slug
 */
export function render(st, slug) {
  return [
    P,
    st.verb,
    slug,
    quoteCommandArgument(st.thing),
    ...(st.value != null ? [quoteCommandArgument(st.value)] : []),
    ...(st.on ? ['--on', st.on] : []),
    ...(st.when ? ['--when', st.when] : []),
    ...(st.state ? ['--state', st.state] : []),
    ...(st.mode ? ['--mode', st.mode] : []),
    ...(st.only ? ['--only'] : []),
  ].join(' ');
}

/**
 * Parse a dial example (`set my corners pill --on button`) into a step.
 * @param {string} example
 * @returns {Step | null}
 */
export function exampleStep(example) {
  const words = [...example.matchAll(/"((?:[^"\\]|\\.)*)"|(\S+)/g)].map(m => m[1] ?? m[2]);
  const [verb, , thing, ...rest] = words;
  if (verb !== 'set' || !thing) return null;
  /** @type {Step} */
  const st = {verb: 'set', thing};
  const flag = rest.findIndex(w => w.startsWith('--'));
  const value = (flag < 0 ? rest : rest.slice(0, flag)).join(' ');
  if (value) st.value = value;
  for (let i = flag < 0 ? rest.length : flag; i < rest.length; i += 2) {
    const k = rest[i].slice(2);
    if (k === 'on' || k === 'when' || k === 'state' || k === 'mode') st[k] = rest[i + 1];
  }
  return st;
}

/**
 * Keep the alternatives that pass, and render them for the theme.
 * @param {{slug: string, check: (steps: Step[]) => {ok: boolean, why?: string, run?: string[]}}} env
 * @param {Step[][]} options each a list of steps run in order
 * @returns {{commands: string[], refused: Array<{command: string, why: string, run?: string[]}>}}
 */
export function checked(env, options) {
  const commands = [];
  const refused = [];
  for (const steps of options) {
    const text = steps.map(st => render(st, env.slug));
    const r = env.check(steps);
    if (r.ok) commands.push(...text.filter(c => !commands.includes(c)));
    else
      refused.push({
        command: text.join(' && '),
        why: r.why,
        ...(r.run ? {run: r.run} : {}),
      });
  }
  return {commands, refused};
}
