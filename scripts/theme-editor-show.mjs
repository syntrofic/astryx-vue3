// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file `syntrofic theme editor show`: every setting of a theme, key
 *   resolved values, the problems it has, the sample page and the
 *   theme-building page with every component.
 * @input A theme name, `--section <name>` and `--png`.
 * @output Vue adaptation of Astryx 0.7.17 api/theme-edit/_edit.mjs
 *   themeEditShow: a build that does not match the settings is made again
 *   (the local compile and sync), the pages come from the Vue preview, and
 *   the result carries the fixed editor's fields.
 * @position scripts/ — routed by scripts/syntrofic.mjs.
 */
import fs, {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {editorSettingsHash, settingsMarker} from './theme-editor-settings.mjs';
import {normalizeTargetMeta, partsOf} from './theme-editor-contrast-tables.mjs';
import {
  E, KEY_TOKENS, P, ThemeEditorError, appCopyStaleField, appWiring, buildTheme, clearNewMarker, colorsReport, editedThemes,
  isModalToken, loadTheme, lookAtPictures, modesOf, quoteCommandArgument, refuse, renderPages, resolvedTokens,
  shown, stampSheet, themeFiles, withThemeLock,
} from './theme-editor-edit.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const sheetCatalog = () => JSON.parse(readFileSync(path.join(here, 'theme-editor-preview/sheet.generated.json'), 'utf8'));

/** The sheet's sections, in order (Astryx 0.7.17 showSections). */
export function showSections() {
  return sheetCatalog().groups.map(g => g.id);
}

/** Refuse a --section the sheet does not have (Astryx 0.7.17 checkSection). */
function checkSection(section, theme, tail) {
  if (section == null) return null;
  const sections = showSections();
  const word = String(section).trim().toLowerCase();
  if (sections.includes(word)) return word;
  const near = sections.filter(s => s.startsWith(word.slice(0, 3)));
  refuse(E.ERR_INVALID_ARGUMENT, `--section takes ${sections.join(', ')}, not "${section}"; show with no --section makes the whole sheet.`, {
    run: near.length ? near.map(s => `${P} show ${theme} --section ${s}${tail}`) : [`${P} show ${theme}${tail}`],
  });
}

let partScope;
/** The parts a setting reaches, from the census and the target table (Astryx 0.7.17 partsOf). */
function partsFor(setting) {
  if (!setting.on) return [];
  if (!partScope) {
    const census = JSON.parse(readFileSync(path.join(here, 'theme-editor-preview/oracle-census.generated.json'), 'utf8'));
    const targets = JSON.parse(readFileSync(path.join(here, 'theme-editor-targets.generated.json'), 'utf8'));
    partScope = {MAP: census.map ?? {}, target: normalizeTargetMeta(targets.targets)};
  }
  try {
    return partsOf(partScope, setting);
  } catch {
    return [setting.on];
  }
}

/** Why a build does not match its settings, or null (Astryx 0.7.17 staleBuild, the checks that read no build). */
function staleBuild(cwd, slug, raw) {
  const f = themeFiles(cwd, slug);
  for (const file of [f.settingsTs, f.css, f.js]) if (!fs.existsSync(file)) return `${path.relative(f.dir, file)} was missing`;
  const module = fs.readFileSync(f.settingsTs, 'utf8');
  if (!module.startsWith(`// ${settingsMarker}\n`)) {
    return `${slug}.settings.ts was edited by hand, though it is generated from ${slug}.settings.json and says not to edit it`;
  }
  const stamp = /^\/\/ Built from settings ([0-9a-f]{16})\b/m.exec(module)?.[1];
  const bases = editedThemes(cwd).filter(n => n !== slug);
  if (stamp && stamp !== editorSettingsHash(raw, {bases})) {
    return `${slug}.settings.json does not match the build (a command stopped part way, a hand edit, or another tool)`;
  }
  return null;
}

/** The components the sheet shows, counted by component (Astryx 0.7.17 renderSheet). */
function sheetComponents(section) {
  const groups = sheetCatalog().groups.filter(g => !section || g.id === section);
  return new Set(groups.flatMap(g => g.items.map(i => i.name))).size;
}

async function show(theme, {cwd, png, section}, held, readOnly) {
  const sectionRead = checkSection(section, theme, png ? ' --png' : '');
  const {data, notes: readNotes, raw} = loadTheme(cwd, theme);
  const f = themeFiles(cwd, theme);
  const stale = staleBuild(cwd, theme, raw);
  const rebuiltNotes = [];
  let build = null;
  if (!readOnly) {
    build = await buildTheme(cwd, theme, held);
    rebuiltNotes.push(...build.notes);
    clearNewMarker(f.dir);
  }
  let res = null;
  try {
    res = await resolvedTokens(cwd, theme);
  } catch (error) {
    throw new ThemeEditorError(
      `${theme} could not be read: ${shown(cwd, f.js)} does not load (${String(error?.message ?? error).split('\n')[0]}).`,
      [{name: `${P} show ${theme}`, reason: 'builds the theme again from its settings'}],
      E.ERR_THEME_INVALID,
    );
  }
  const pages = readOnly
    ? {preview: shown(cwd, f.preview), sheet: shown(cwd, sectionRead ? path.join(f.dir, `sheet-${sectionRead}.html`) : f.sheet), pictures: [], notes: [],
      pictureProblem: png ? 'no picture was taken: show ran read-only (the project or its install cannot be written, so it could not hold the theme lock), and the pages the pictures are taken of were not made; run show --png where the project can be written' : null}
    : await renderPages(cwd, theme, {sheet: true, section: sectionRead, png});
  if (!readOnly && pages.sheet) stampSheet(cwd, theme, path.join(cwd, pages.sheet));
  const modes = modesOf(data);
  const look = lookAtPictures(pages.pictures);
  const openProblems = (build?.problems ?? []).map(({problem, fix}) => ({problem, fix}));
  return {
    type: 'themeEdit.show',
    data: {
      theme,
      like: data.like ?? null,
      mode: data.mode,
      settings: data.settings.map(s => ({...s, parts: partsFor(s)})),
      notes: [
        ...readNotes,
        ...rebuiltNotes,
        ...pages.notes,
        ...(readOnly
          ? [`the theme lock could not be taken, so nothing was written: this is the last build as it is${stale ? ` (it does not match the settings: ${stale})` : ''}, and the pages were not made again`]
          : stale ? [`the build was not current (${stale}), so it was built again from the settings`] : []),
        ...(build?.checkNotes ?? []),
      ],
      resolved: Object.fromEntries(KEY_TOKENS.map(k => [k, isModalToken(k)
        ? Object.fromEntries(modes.map(m => [m, res[m][k] ?? null]))
        : (res[modes[0]][k] ?? null)])),
      ...(({vibrancy, colors}) => ({vibrancy, colors}))(colorsReport(cwd, theme, data, res)),
      colorNotes: build?.colorNotes ?? [],
      problems: openProblems.map(p => p.problem),
      openProblems,
      preview: pages.preview,
      previewStale: [],
      sheet: pages.sheet,
      sheetComponents: sheetComponents(sectionRead),
      skipped: [],
      pictures: pages.pictures,
      pictureProblem: pages.pictureProblem,
      ...(look ? {look} : {}),
      wiring: appWiring(cwd, theme, data, build),
      ...(build?.firstAppCopy ? {appCopy: {wrote: build.firstAppCopy}} : {}),
      ...appCopyStaleField(build),
      colorFiles: fs.existsSync(path.join(f.dir, 'palette.config.json')) ? {
        config: `themes/${theme}/palette.config.json`,
        module: `themes/${theme}/tokens/${theme}.palette.json`,
        receipt: `themes/${theme}/.syntrofic-theme-build.json`,
      } : null,
    },
  };
}

/**
 * Every setting of a theme, its key resolved values, the problems it has
 * and its pages (Astryx 0.7.17 themeEditShow). Show holds the theme's lock
 * when it can; without it, it writes nothing and reports the last build.
 */
export async function themeEditShow(theme, options = {}) {
  const {cwd = process.cwd(), png = false, section} = options;
  const again = `${P} show ${theme}${section ? ` --section ${quoteCommandArgument(String(section))}` : ''}${png ? ' --png' : ''}`;
  // A name that is no theme is refused before the lock (its folder may not be one).
  if (typeof theme !== 'string' || !fs.existsSync(themeFiles(cwd, theme).settings)) loadTheme(cwd, theme);
  try {
    return await withThemeLock(cwd, theme, held => show(theme, {cwd, png, section}, held, false), {again});
  } catch (error) {
    if (error?.code !== 'ERR_WRITE_FAILED' || !/the lock/.test(error.message)) throw error;
    return show(theme, {cwd, png, section}, [], true);
  }
}
