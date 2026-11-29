// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file `syntrofic theme editor new`: start a theme in themes/<name>/,
 *   optionally on a built-in theme, with dial settings applied in the same
 *   build.
 * @input A theme name, `--like <base>`, `--png` and dial flags.
 * @output Vue adaptation of Astryx 0.7.17 api/theme-edit/_edit.mjs
 *   themeEditNew/newTheme: the same refusals and result, the settings file,
 *   the source in the Vue theme module form, the build and app copy made by
 *   the local compile and sync under the theme's lock.
 * @position scripts/ — routed by scripts/syntrofic.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';
import {dialValueFits, EDITOR_DIALS as DIALS} from './theme-editor-settings.mjs';
import {readColor} from './theme-editor-css-color.mjs';
import {
  E, HOW, LIKE, NAME_RULE, NEW_MARKER, P, THEME_SLUG_RE, ThemeEditorError,
  appWiring, baseWord, clearNewMarker, commitTheme, describe, editorMadeFolder, folderIsEmpty, freeThemeName,
  nearest, needsPart, namesSettingAsTyped, previewFields, quoteCommandArgument, refuse, refuseIfLockLost,
  settingsJson, settingsRemade, shown, slugFor, slugOk, themeFiles, themeNameReadings, themeSource,
  typedThemeName, usableNewName, withThemeLock, writeWhole,
} from './theme-editor-edit.mjs';

const PALETTE_DIALS = ['accent', 'neutral', 'success', 'warning', 'danger', 'info'];
const MODES = ['both', 'light-only', 'dark-only'];
const isGraySeed = value => {
  const read = readColor(String(value));
  if (!read) return false;
  const [r, g, b] = read.rgb;
  return Math.max(r, g, b) - Math.min(r, g, b) < 1;
};

/** The options of a `new` as flags, in the order given (Astryx 0.7.17 newFlagList). */
export function newFlagList(like, settings, png = false) {
  return [
    ...(like ? [`--like ${quoteCommandArgument(like)}`] : []),
    ...Object.entries(settings)
      .filter(([, v]) => v != null)
      .flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).map(x => [k, x]))
      .map(([k, v]) => `--${k} ${quoteCommandArgument(String(v))}`),
    ...(png ? ['--png'] : []),
  ];
}

const newFlags = (like, settings, png) => {
  const parts = newFlagList(like, settings, png);
  return parts.length ? ` ${parts.join(' ')}` : '';
};

/** A mode typed as set reads it: `light` is light-only, `dark` is dark-only. */
export function modeDialValue(v) {
  const w = String(v ?? '').trim().toLowerCase().replace(/[\s_]+/g, '-');
  if (MODES.includes(w)) return w;
  const m = /^(?:(light|dark)(?:-?only|-?mode)?|mode-?(light|dark))$/.exec(w);
  return m ? `${m[1] ?? m[2]}-only` : null;
}

/**
 * The editor files a folder holds that `new` makes again, and the files of
 * someone else's it keeps (Astryx 0.7.17 editorLeftovers); null when the
 * editor did not make the folder.
 */
function editorLeftovers(cwd, dir, slug, damaged = false) {
  if (!damaged && !editorMadeFolder(cwd, slug)) return null;
  const clear = [];
  const keep = [];
  const suffixes = ['settings.ts', 'settings.json', 'css', 'css.d.ts', 'js', 'd.ts', 'variants.d.ts', 'base-fonts.css', 'fonts.css', 'colors.json'];
  const named = n => n === NEW_MARKER || n === '.syntrofic-theme-build.json' ||
    suffixes.some(x => n === `${slug}.${x}`) ||
    /^(preview(-dark)?\.(html|png)|sheet(-[a-z-]+)?(-dark)?\.(html|png)|sheet-overlays-open(-dark)?\.html|palette\.config\.json)$/.test(n) ||
    /\.tmp$/.test(n);
  for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
    const p = path.join(dir, e.name);
    if (['.DS_Store', '.gitkeep', 'Thumbs.db', 'desktop.ini'].includes(e.name)) continue;
    if (damaged && e.name === `${slug}.settings.json`) continue;
    if (e.isDirectory() && e.name === 'tokens') {
      for (const t of fs.readdirSync(p, {withFileTypes: true})) (t.isFile() && t.name.startsWith(`${slug}.palette`) ? clear : keep).push(path.join(p, t.name));
      continue;
    }
    const mine = e.isFile() && (e.name === `${slug}.theme.ts`
      ? fs.readFileSync(p, 'utf8') === themeSource(slug)
      : e.name === `${slug}.history.json` ? false : named(e.name));
    (mine ? clear : keep).push(p);
  }
  return {clear, keep};
}

function readableJson(file) {
  try {
    return !settingsRemade(settingsJson(fs.readFileSync(file, 'utf8')));
  } catch {
    return false;
  }
}

/**
 * The checks `new` gives each dial value (the ones `set` gives a dial on
 * a new theme). A refusal names the same `new` without the value, or with
 * the value read as meant.
 */
function checkNewSettings(slug, settings, like, png) {
  const given = Object.entries(settings).filter(([, v]) => v != null);
  for (const [thing] of given) {
    if (!DIALS[thing] || thing === 'base') {
      refuse(E.ERR_INVALID_ARGUMENT, thing === 'base'
        ? 'new takes the base theme as --like.'
        : `"${thing}" is not a setting new takes; it takes ${Object.keys(DIALS).filter(d => d !== 'base').join(', ')}.`,
      {didYouMean: nearest(thing, Object.keys(DIALS)), run: [`${P} new ${slug} --help`]});
    }
  }
  const without = (thing, value) => ({
    name: `${P} new ${slug}${newFlags(like, {...settings, [thing]: undefined}, png)}`,
    reason: `without --${thing} ${quoteCommandArgument(String(value))}`,
  });
  const order = ['mode', ...Object.keys(DIALS).filter(d => d !== 'mode')];
  const rows = [];
  let mode = 'both';
  for (const thing of order) {
    const values = settings[thing] == null ? [] : [settings[thing]].flat().map(String);
    for (const value of values) {
      if (thing === 'mode') {
        const read = MODES.includes(value.trim().toLowerCase()) ? value.trim().toLowerCase() : null;
        if (!read) {
          const meant = modeDialValue(value);
          throw new ThemeEditorError(`mode takes both, light-only, or dark-only, not "${value}". Nothing was changed.`, meant
            ? [{name: `${P} new ${slug}${newFlags(like, {...settings, mode: meant}, png)}`, reason: 'do this instead'}, {name: meant, reason: 'did you mean'}]
            : MODES.map(m => ({name: `${P} new ${slug}${newFlags(like, {...settings, mode: m}, png)}`, reason: 'do this instead'})),
          E.ERR_THEME_BAD_VALUE);
        }
        mode = read;
        continue;
      }
      if (PALETTE_DIALS.includes(thing) && !dialValueFits(thing, value)) {
        throw new ThemeEditorError(
          `"${value}" is not a CSS color. Give a hex, a color name, or an rgb(), hsl(), hwb(), lab(), lch(), oklab(), oklch() or color() color. Nothing was changed.`,
          [{...without(thing, value), reason: `do this instead, without --${thing} ${quoteCommandArgument(value)}, which no reading makes work`},
            {name: `${HOW} ${thing}`, reason: 'what it takes'}],
          E.ERR_THEME_BAD_VALUE);
      }
      if (!dialValueFits(thing, value)) {
        throw new ThemeEditorError(`${thing} takes ${DIALS[thing].values}, not "${value}". Nothing was changed.`,
          [{name: `${HOW} ${thing}`, reason: 'do this instead'}, without(thing, value)], E.ERR_THEME_BAD_VALUE);
      }
      if (thing === 'vibrancy' && !given.some(([k, v]) => PALETTE_DIALS.includes(k) && [v].flat().some(x => !isGraySeed(x)))) {
        throw new ThemeEditorError('vibrancy sets how saturated the generated colors are, and this theme sets no color yet. Set one first. Nothing was changed.',
          [{name: `${HOW} accent`, reason: 'do this instead'}, without(thing, value)], 'ERR_THEME_NO_EFFECT');
      }
      const row = {thing, value: value.trim(), source: 'dial'};
      const same = rows.find(x => x.thing === thing && (thing !== 'headings'));
      if (same) {
        refuse(E.ERR_INVALID_ARGUMENT, `--${thing} was given two values for the same thing (${same.value}, ${row.value}); give one.`,
          {run: [`${P} new ${slug}${newFlags(like, {...settings, [thing]: values[0]}, png)}`]});
      }
      rows.push(row);
    }
  }
  return {mode, rows};
}

/**
 * Start a theme in themes/<name>/, optionally on a built-in theme, with
 * any dial settings applied in the same build (Astryx 0.7.17
 * themeEditNew). Every check comes before anything is written; the build
 * and the app copy are made under the theme's lock.
 */
export async function themeEditNew(name, options = {}) {
  const {cwd = process.cwd(), png = false, settings = {}} = options;
  const likeWord = typeof options.like === 'string' ? baseWord(options.like) || options.like : options.like;
  const like = likeWord === 'none' ? undefined : likeWord;
  const likeFixed = like == null
    ? (likeWord === 'none' ? 'none' : undefined)
    : LIKE.includes(like) ? like
      : (nearest(like, LIKE)[0] ?? String(options.like ?? like).split(/[\s,|;]+/).map(w => w.toLowerCase()).find(w => LIKE.includes(w)) ?? null);
  // A dial value the dial does not take is left out of a suggested `new`,
  // and the refusal says so.
  const badValue = Object.entries(settings).flatMap(([k, v]) => [v].flat().filter(x => x != null)
    .map(x => [k, String(x)]).filter(([dial, x]) => DIALS[dial] && dial !== 'mode' && !dialValueFits(dial, x)));
  const colorGiven = Object.entries(settings).some(([k, v]) => PALETTE_DIALS.includes(k) &&
    [v].flat().filter(x => x != null).some(x => !badValue.some(([a, b]) => a === k && b === String(x)) && !isGraySeed(x)));
  const noEffect = settings.vibrancy != null && !colorGiven ? [settings.vibrancy].flat().map(x => ['vibrancy', String(x)]) : [];
  const unfit = [...badValue, ...noEffect];
  const isUnfit = (k, x) => unfit.some(([a, b]) => a === k && b === String(x));
  const fitSettings = Object.fromEntries(Object.entries(settings).map(([k, v]) => [k,
    Array.isArray(v) ? v.filter(x => !isUnfit(k, x)) : isUnfit(k, v) ? undefined : v]));
  const flag = ([k, x]) => `--${k} ${quoteCommandArgument(x)}`;
  const dropped = [
    badValue.length ? ` The suggestion leaves out ${badValue.map(flag).join(', ')}: not ${badValue.length === 1 ? 'a value its dial takes' : 'values their dials take'} (${[...new Set(badValue.map(([k]) => `${k} takes ${DIALS[k].values}`))].join('; ')}).` : '',
    noEffect.length ? ` The suggestion leaves out ${noEffect.map(flag).join(', ')}: vibrancy saturates the theme's colors, and no color that is not a gray is given, so it would change nothing.` : '',
  ].join('');
  const again = (newName, likeValue = likeFixed) => `${P} new ${newName}${newFlags(likeValue, fitSettings, png)}`;
  const asBase = typeof name === 'string' ? baseWord(name) : '';
  if (LIKE.includes(asBase) && name !== asBase) name = asBase;
  if (!slugOk(name)) {
    const asOption = /^--?(?:theme|name)=(.+)$/i.exec(String(name ?? ''));
    const typed = asOption ? asOption[1] : String(name ?? '');
    const isPath = /[\\/]/.test(typed);
    const readings = themeNameReadings(typed);
    const present = readings.find(n => fs.existsSync(themeFiles(cwd, n).settings));
    const fixed = present ?? readings[0] ?? slugFor(isPath ? typedThemeName(typed) : typed);
    refuse(E.ERR_INVALID_ARGUMENT,
      `"${String(name ?? '').slice(0, 80)}" is not a theme name (${NAME_RULE})${present ? `; ${fixed} is a theme here already` : ''}.${dropped}`,
      {run: present ? [`${P} show ${fixed}`] : [again(usableNewName(cwd, namesSettingAsTyped(typed) ? 'my-theme' : fixed))]});
  }
  if (!THEME_SLUG_RE.test(name)) {
    const cleaned = name.replace(/-{2,}/g, '-').replace(/-+$/, '');
    refuse(E.ERR_INVALID_ARGUMENT,
      `"${name}" is not a theme name the theme commands take: a dash only between letters or digits (no two in a row, none at the end), so its app copy in src/themes/ would be skipped by theme add, theme list and doctor.${dropped}`,
      {run: [again(usableNewName(cwd, cleaned))]});
  }
  if (LIKE.includes(name)) {
    const mine = fs.existsSync(themeFiles(cwd, `my-${name}`).dir) ? freeThemeName(cwd, `my-${name}`) : `my-${name}`;
    refuse(E.ERR_FILE_EXISTS,
      `${name} is a built-in theme; an editor theme needs a name of its own. To start from ${name}, build on it.${dropped}`,
      {run: [likeFixed !== undefined ? again(mine, likeFixed) : again(mine, name)]});
  }
  const f = themeFiles(cwd, name);
  const rootSt = fs.lstatSync(f.root, {throwIfNoEntry: false});
  if (rootSt && (rootSt.isSymbolicLink() || !rootSt.isDirectory())) {
    refuse(E.ERR_FILE_EXISTS,
      `themes in this app is ${rootSt.isSymbolicLink() ? `a link (to ${fs.readlinkSync(f.root)})` : 'a file'}, not a folder, so no editor theme can be made: every theme goes in themes/<name>/. Rename or move it, then run new again.`,
      {run: [`ls -la ${quoteCommandArgument(path.relative(cwd, f.root) || 'themes')}`]});
  }
  const dirSt = fs.lstatSync(f.dir, {throwIfNoEntry: false});
  if (dirSt && (dirSt.isSymbolicLink() || !dirSt.isDirectory())) {
    refuse(E.ERR_FILE_EXISTS, `themes/${name} is ${dirSt.isSymbolicLink() ? 'a link' : 'a file'}, so a theme is not made there.${dropped}`,
      {run: [again(freeThemeName(cwd, name))]});
  }
  const damaged = fs.existsSync(f.settings) && !readableJson(f.settings);
  if (fs.existsSync(f.settings) && !damaged) {
    refuse(E.ERR_FILE_EXISTS, `Theme "${name}" already exists.${dropped}`, {
      run: [`${P} show ${name}`, ...(likeFixed && LIKE.includes(likeFixed) ? [`${P} set ${name} base ${likeFixed}`] : []), again(freeThemeName(cwd, name))]
        .filter((r, i, all) => all.indexOf(r) === i),
    });
  }
  const left = fs.existsSync(f.dir) ? editorLeftovers(cwd, f.dir, name, damaged) : null;
  if (fs.existsSync(f.dir) && !left && !folderIsEmpty(f.dir)) {
    refuse(E.ERR_FILE_EXISTS, `themes/${name}/ already holds files this command did not make; choose another name.${dropped}`,
      {run: [again(freeThemeName(cwd, name))]});
  }
  if (like != null && !LIKE.includes(like)) {
    const message = `--like takes a built-in theme (${LIKE.join(', ')}), not "${String(options.like ?? '').trim()}"${fs.existsSync(themeFiles(cwd, String(like)).settings) ? `; ${like} is a theme made here, and a new theme builds only on a built-in one` : ''}. Nothing was changed.${dropped}`;
    throw new ThemeEditorError(message, [
      likeFixed && likeFixed !== 'none'
        ? {name: again(name, likeFixed), reason: 'do this instead'}
        : {name: again(name, likeFixed ?? null), reason: likeFixed ? 'do this instead' : 'build on no theme'},
      ...(likeFixed && baseWord(String(options.like ?? '').replace(/[\s'"`,.;:!?]+$/u, '')) !== likeFixed ? [{name: likeFixed, reason: 'did you mean'}] : []),
    ], E.ERR_THEME_BAD_VALUE);
  }
  const {mode, rows} = checkNewSettings(name, settings, likeFixed ?? undefined, png);
  const data = {name, ...(like ? {like} : {}), mode, settings: rows, lifted: []};
  const againWords = `${P} new ${quoteCommandArgument(name)} ${newFlagList(options.like, settings, png).join(' ')}`.trimEnd();
  return withThemeLock(cwd, name, async held => {
    // Read again under the lock: another command may have made it.
    if (fs.existsSync(f.settings) && readableJson(f.settings)) refuse(E.ERR_FILE_EXISTS, `Theme "${name}" already exists.`, {run: [`${P} show ${name}`, again(freeThemeName(cwd, name))]});
    const keptNotes = [];
    const leftNotes = [];
    const ownKept = (left?.keep ?? []).filter(p => path.basename(p) !== `${name}.history.json`);
    if (ownKept.length) leftNotes.push(`kept your own files in themes/${name}/: ${ownKept.slice(0, 4).map(p => path.relative(f.dir, p)).join(', ')}${ownKept.length > 4 ? ', …' : ''}`);
    if (left?.keep.some(p => path.basename(p) === `${name}.history.json`)) {
      leftNotes.push(`the history is kept in ${name}.history.json: \`${P} undo ${name}\` steps back to the settings from before the last change, and the last change itself is not kept`);
    }
    const dirMade = !fs.existsSync(f.dir);
    fs.mkdirSync(f.dir, {recursive: true});
    const marker = path.join(f.dir, NEW_MARKER);
    refuseIfLockLost(held);
    writeWhole(marker, JSON.stringify({pid: process.pid, started: Date.now()}));
    let aside = null;
    if (damaged) {
      let n = 1;
      const at = k => path.join(f.dir, `${name}.settings.damaged${k > 1 ? `-${k}` : ''}.json`);
      while (fs.existsSync(at(n))) n++;
      aside = at(n);
      fs.renameSync(f.settings, aside);
      keptNotes.push(`${name}.settings.json was damaged: it is kept as ${path.basename(aside)}, and the theme was made again`);
    }
    const before = new Map((left?.clear ?? []).map(p => [p, fs.statSync(p, {throwIfNoEntry: false})?.mtimeMs ?? null]));
    const sourceWritten = !fs.existsSync(f.ts);
    if (sourceWritten) writeWhole(f.ts, themeSource(name));
    let r;
    try {
      r = await commitTheme(cwd, name, data, {history: false, held});
    } catch (error) {
      if (!error?.lockLost) {
        if (sourceWritten) fs.rmSync(f.ts, {force: true});
        if (aside && !fs.existsSync(f.settings)) fs.renameSync(aside, f.settings);
        fs.rmSync(marker, {force: true});
        if (dirMade) {
          try {
            fs.rmdirSync(f.dir);
          } catch {
            // It holds something else now.
          }
        }
      }
      throw error;
    }
    if (left?.clear.length) {
      const outputs = ['css', 'js', 'd.ts', 'css.d.ts', 'settings.ts', 'theme.ts', 'settings.json'].map(x => `${name}.${x}`);
      const gone = left.clear.filter(p => {
        if (path.basename(p) === NEW_MARKER || outputs.includes(path.basename(p))) return false;
        const now = fs.statSync(p, {throwIfNoEntry: false})?.mtimeMs;
        return now != null && now === before.get(p);
      });
      refuseIfLockLost(held);
      for (const p of gone) fs.rmSync(p, {force: true});
      const stopped = left.clear.some(p => path.basename(p) === NEW_MARKER);
      const shownLeft = left.clear.filter(p => path.basename(p) !== NEW_MARKER);
      leftNotes.unshift(`made the theme again over ${shownLeft.length} file${shownLeft.length === 1 ? '' : 's'} ${stopped ? 'a stopped `new` left' : 'the editor had left'} in themes/${name}/ (${shownLeft.slice(0, 4).map(p => path.relative(f.dir, p)).join(', ')}${shownLeft.length > 4 ? ', …' : ''})`);
    }
    clearNewMarker(f.dir);
    const {fields} = await previewFields(cwd, name, r.build, {png});
    return {
      type: 'themeEdit.new',
      data: {
        theme: name,
        like: like ?? null,
        files: {settings: shown(cwd, f.settings), source: shown(cwd, f.ts), css: shown(cwd, f.css), module: shown(cwd, f.js)},
        settings: [...(settings.mode != null ? [`mode = ${data.mode} (whole theme)`] : []), ...data.settings.map(describe)],
        notes: [...keptNotes, ...leftNotes],
        problems: r.problems,
        ...fields,
        wiring: appWiring(cwd, name, data, r.build),
      },
    };
  }, {again: againWords});
}

/** The words a new typed after the name that are settings, for its refusal (Astryx 0.7.17 `later`). */
export function settingsAfterName(thing, value, slug) {
  return needsPart(thing)
    ? {name: `${HOW} ${quoteCommandArgument(`${value} ${thing}`)}`, reason: `then this: new takes no ${thing}, and set writes it on a part (--on)`}
    : {name: `${P} set ${quoteCommandArgument(slug)} ${quoteCommandArgument(thing)} ${quoteCommandArgument(value)}`, reason: `then this: new takes no ${thing}; set gives it`};
}
