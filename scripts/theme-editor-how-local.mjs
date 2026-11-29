// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file The local Vue host of `syntrofic theme editor how`: the project it
 * answers for and the engine its suggested commands are checked by.
 *
 * - The project: the nearest folder at or above the working folder whose
 *   package.json lists @syntrofic/core (or the Syntrofic workspace itself);
 *   its part data is the Vue census (scripts/theme-editor-census-render.mjs,
 *   cached), its targets the theme-target snapshot, its token defaults,
 *   token types and base themes read from the Vue Core through Vite (cached
 *   by content under node_modules/.cache/syntrofic-theme-how), and Core's
 *   stylesheet the CSS of packages/core/src.
 * - The store: the editor themes in themes/<slug>/ (scripts/theme-editor-
 *   edit.mjs loadTheme, editedThemes, readHistory).
 * - The engine: each step applied to the theme's settings and compiled by
 *   the Vue settings compiler (compileEditorSettings), before and after. A
 *   compile refusal is the step's refusal; a build that does not change is
 *   "it changes nothing". This is the local stand-in for the fixed editor's
 *   `set` check (Astryx 0.7.17 checkSetting); the `set` port can replace it
 *   through `options.engine`.
 *
 * @position scripts — loaded by scripts/theme-editor-how-context.mjs
 */
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {ERROR_CODES, refuse, ThemeEditorError} from './theme-editor-command.mjs';
import {makeHowCompiler, tokenTypesOf} from './theme-editor-how-compiler.mjs';
import {COMPONENT_DOCS, DIALS, LIKE} from './theme-editor-how-tables.mjs';
import {partStates} from './theme-editor-how-settings.mjs';

const repo = fileURLToPath(new URL('..', import.meta.url));
const coreRoot = path.join(repo, 'packages/core');
const cacheRoot = path.join(repo, 'node_modules/.cache/syntrofic-theme-how');

// ---------------------------------------------------------------------------
// The project.

/** @param {string} file */
const readJson = file => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};

/** Whether a package.json uses the Vue Core. @param {any} json */
const usesCore = json =>
  ['dependencies', 'devDependencies', 'peerDependencies'].some(k => json?.[k] && Object.hasOwn(json[k], '@syntrofic/core'));

/**
 * The project a folder belongs to: the nearest folder at or above it whose
 * package.json lists @syntrofic/core, or whose packages/core is the Core
 * (the Syntrofic workspace); never the home folder or above.
 * @param {string} start
 * @returns {string | null}
 */
export function projectRootOf(start) {
  const home = os.homedir();
  for (let dir = path.resolve(start); ; dir = path.dirname(dir)) {
    if (dir === home || dir === path.dirname(home)) return null;
    const json = readJson(path.join(dir, 'package.json'));
    if (json && (usesCore(json) || readJson(path.join(dir, 'packages/core/package.json'))?.name === '@syntrofic/core')) return dir;
    if (path.dirname(dir) === dir) return null;
  }
}

/** A content digest of files (path and bytes). @param {string[]} files */
function digestOf(files) {
  const h = createHash('sha256');
  for (const f of files.sort()) {
    h.update(f);
    try {
      h.update(fs.readFileSync(f));
    } catch {
      h.update('missing');
    }
  }
  return h.digest('hex').slice(0, 16);
}

/** Every file under a folder whose name passes a test. */
function filesUnder(dir, test) {
  const out = [];
  const walk = d => {
    for (const e of fs.readdirSync(d, {withFileTypes: true})) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (e.name !== 'node_modules' && e.name !== '__tests__') walk(p);
      } else if (test(e.name)) out.push(p);
    }
  };
  walk(dir);
  return out;
}

/**
 * The Core facts how reads: its token defaults and types, and each built-in
 * base resolved in light and dark with its part blocks. Read from the Vue
 * Core's own sources through Vite once per content digest.
 */
async function coreFacts() {
  const themeDir = path.join(coreRoot, 'src/theme');
  const sources = [
    ...fs.readdirSync(themeDir).filter(n => n.endsWith('.ts') && !n.endsWith('.test.ts')).map(n => path.join(themeDir, n)),
    path.join(repo, 'scripts/theme-editor-builtins.generated.json'),
  ];
  const key = digestOf(sources);
  const file = path.join(cacheRoot, `core-${key}.json`);
  const hit = readJson(file);
  if (hit) return hit;
  const {createServer} = await import('vite');
  const server = await createServer({
    root: repo, configFile: false, logLevel: 'silent', appType: 'custom',
    optimizeDeps: {noDiscovery: true, include: []},
    server: {middlewareMode: true, watch: null, ws: false},
  });
  try {
    const load = p => server.ssrLoadModule(`/@fs${p.split(path.sep).join('/')}`);
    const vars = await load(path.join(themeDir, 'tokens.stylex.ts'));
    const {tokenDefaults} = await load(path.join(themeDir, 'tokenDefaults.ts'));
    const {resolveThemeTokens} = await load(path.join(themeDir, 'tokens.ts'));
    const {defineTheme} = await load(path.join(themeDir, 'defineTheme.ts'));
    const {packagedThemeBase} = await import('./theme-editor-packaged-base.mjs');
    const defaults = Object.fromEntries(Object.entries(tokenDefaults).map(([k, v]) => [k, String(v)]));
    const tokenTypes = tokenTypesOf({...vars, tokenDefaults});
    const resolved = descriptor => ({
      light: resolveThemeTokens(descriptor, {mode: 'light'}),
      dark: resolveThemeTokens(descriptor, {mode: 'dark'}),
      components: descriptor.components ?? {},
      tokens: descriptor.tokens ?? {},
    });
    const bases = {none: resolved(defineTheme({name: 'syntrofic-editor-defaults'}))};
    for (const slug of LIKE) {
      const packaged = packagedThemeBase(slug);
      if (packaged) bases[slug] = resolved(packaged.descriptor);
    }
    const facts = JSON.parse(JSON.stringify({tokenDefaults: defaults, tokenTypes, bases}));
    fs.mkdirSync(cacheRoot, {recursive: true});
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(facts));
    fs.renameSync(tmp, file);
    return facts;
  } finally {
    await server.close();
  }
}

/**
 * Core's palette tools (palette/mapping.ts and palette/generator.ts, as the
 * editor compile reads them), bundled once per content digest into one
 * self-contained CommonJS file; null when they cannot be built.
 */
async function paletteTools() {
  const dir = path.join(coreRoot, 'src/theme/palette');
  const files = filesUnder(dir, n => n.endsWith('.ts') && !n.endsWith('.test.ts'));
  const file = path.join(cacheRoot, `palette-${digestOf([...files, ...fs.readdirSync(path.join(coreRoot, 'src/theme')).filter(n => n.endsWith('.ts')).map(n => path.join(coreRoot, 'src/theme', n))])}.cjs`);
  const require = createRequire(import.meta.url);
  if (!fs.existsSync(file)) {
    try {
      const {build} = await import('vite');
      const id = '\0syntrofic-how-palette';
      const result = await build({
        root: repo, configFile: false, logLevel: 'silent', appType: 'custom',
        plugins: [{
          name: 'syntrofic-how-palette',
          resolveId: x => (x === 'virtual:syntrofic-how-palette' ? id : null),
          load: x => (x === id
            ? `import * as m from ${JSON.stringify(path.join(dir, 'mapping.ts'))};\nimport * as g from ${JSON.stringify(path.join(dir, 'generator.ts'))};\nexport default {...m, ...g};\n`
            : null),
        }],
        ssr: {noExternal: true},
        build: {write: false, ssr: true, minify: false, rollupOptions: {input: 'virtual:syntrofic-how-palette', output: {format: 'cjs', exports: 'default'}}},
      });
      const chunk = [result].flat().flatMap(r => r.output ?? []).find(o => o.type === 'chunk');
      if (!chunk) return null;
      fs.mkdirSync(cacheRoot, {recursive: true});
      const tmp = `${file}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, chunk.code);
      fs.renameSync(tmp, file);
    } catch {
      return null;
    }
  }
  try {
    const tools = require(file);
    return tools?.PALETTE_DIALS ? tools : (tools?.default ?? null);
  } catch {
    return null;
  }
}

/** The tokens Core's stylesheet reads (`var(<token>,` or `var(<token>)`), from the Vue Core's CSS. */
function stylesheetTokens() {
  const files = filesUnder(path.join(coreRoot, 'src'), n => n.endsWith('.css') || n.endsWith('.vue'));
  const key = digestOf(files);
  const file = path.join(cacheRoot, `sheet-${key}.json`);
  const hit = readJson(file);
  if (hit) return new Set(hit);
  const found = new Set();
  for (const f of files) {
    let css = fs.readFileSync(f, 'utf8');
    if (f.endsWith('.vue')) css = [...css.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
    for (const m of css.matchAll(/var\((--[\w-]+)[,)]/g)) found.add(m[1]);
  }
  fs.mkdirSync(cacheRoot, {recursive: true});
  fs.writeFileSync(file, JSON.stringify([...found].sort()));
  return found;
}

// ---------------------------------------------------------------------------
// The engine.

/** The rungs a dial steps through with more and less, from its values. @param {string} dial */
const rungsOf = dial =>
  String(DIALS[dial]?.values ?? '')
    .split('|')
    .filter(v => v && !/^(more|less)$/.test(v) && !v.startsWith('<'));

/** A setting's key: its thing and scope (Astryx 0.7.17 keyOf). */
const keyOf = s => [s.thing, s.thing === 'headings' ? (s.axis ?? 'weight') : '', s.on ?? '', s.when ?? '', s.state ?? '', s.mode ?? '', s.only ? 'only' : ''].join('|');

/** The local compile's first line, as set's refusal reads. @param {unknown} message */
const firstLine = message =>
  String(message ?? '')
    .split('\n')[0]
    .replace(/^themes\/[^/]+\/[^/]+\.settings\.json: (?:settings\[\d+\]:? )?/, '')
    .replace(/ Nothing was changed\.?$/, '');

/**
 * The engine over the Vue settings compiler.
 * @param {string} cwd
 * @param {any} facts
 * @param {any} paletteTools
 */
function compileEngine(cwd, facts, paletteTools) {
  let compileEditorSettings = null;
  const compilerReady = import('./theme-editor-settings.mjs').then(m => (compileEditorSettings = m.compileEditorSettings));
  /** The theme as built, as one comparable value (the generated descriptor and palette). */
  const built = (slug, data) => {
    const like = data.like && facts.bases[data.like] ? data.like : 'none';
    const base = facts.bases[like];
    const result = compileEditorSettings({
      slug,
      binding: `${slug.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())}Theme`,
      folder: path.join(cwd, 'themes', slug),
      settings: {like: data.like ?? 'none', mode: data.mode ?? 'both', settings: data.settings ?? []},
      base: like === 'none' ? undefined : {slug: like},
      needsSource: false,
      tokenDefaults: facts.tokenDefaults,
      baseTokens: {light: base.light, dark: base.dark, components: base.components},
      baseRawTokens: base.tokens,
      paletteTools,
      paletteInput: {},
      analyzeDeclarationValue: () => ({}),
      fail: message => new ThemeEditorError(message, [], ERROR_CODES.ERR_INVALID_ARGUMENT),
    });
    const source = result.files.get(result.settingsFile) ?? [...result.files.values()][0] ?? '';
    const at = source.indexOf('defineTheme(');
    const end = source.indexOf(');\nexport const colorModes');
    let descriptor = null;
    if (at >= 0 && end > at) {
      // The generated module reads its palette stops through `palette`: each
      // stop stands for itself, so two builds compare by what they write.
      const palette = new Proxy({}, {get: (_, k) => new Proxy({}, {get: (__, j) => `palette.${String(k)}.${String(j)}`})});
      try {
        descriptor = vm.runInNewContext(`(${source.slice(at + 'defineTheme('.length, end)})`, {palette});
      } catch {
        descriptor = source.replace(/^\/\/ Built .*$/gm, '');
      }
    }
    return {descriptor, colors: result.colors?.candidate ?? null, base};
  };
  return {
    async theme(slug, data) {
      await compilerReady;
      const like = data.like && facts.bases[data.like] ? data.like : 'none';
      const base = facts.bases[like];
      const key = d => {
        const b = built(slug, d);
        return JSON.stringify([b.descriptor, b.colors, d.mode]);
      };
      let before = null;
      const beforeKey = () => (before ??= key(data));
      /** The theme's own token values: the base's with the build's tokens over them. */
      const own = (() => {
        try {
          const tokens = built(slug, data).descriptor?.tokens ?? {};
          const out = {light: {...base.light}, dark: {...base.dark}};
          for (const [k, v] of Object.entries(tokens)) {
            const pair = Array.isArray(v) ? v : v && typeof v === 'object' ? [v.light, v.dark] : [v, v];
            if (typeof pair[0] === 'string') out.light[k] = pair[0];
            if (typeof pair[1] === 'string') out.dark[k] = pair[1];
          }
          return out;
        } catch {
          return {light: {...base.light}, dark: {...base.dark}};
        }
      })();
      /** One step applied to settings in memory, as set and undo would. */
      const apply = (d, st) => {
        if (st.verb !== 'undo' && st.thing === 'base')
          throw new ThemeEditorError('how does not check a change of base', [], ERROR_CODES.ERR_INVALID_ARGUMENT);
        if (st.verb !== 'undo' && st.thing === 'mode' && !st.on) {
          if (!['both', 'light-only', 'dark-only'].includes(String(st.value)))
            throw new ThemeEditorError(`mode takes ${DIALS.mode.values.split('|').join(', ')}, not "${st.value}"`, [], ERROR_CODES.ERR_INVALID_ARGUMENT);
          d.mode = st.value;
          return;
        }
        const source = Object.hasOwn(DIALS, st.thing) ? 'dial' : st.thing.startsWith('--') ? 'token' : 'property';
        const row = {source, thing: st.thing, ...(st.value != null ? {value: st.value} : {}),
          ...(st.on ? {on: st.on} : {}), ...(st.when ? {when: st.when} : {}), ...(st.state ? {state: st.state} : {}),
          ...(st.mode ? {mode: st.mode} : {}), ...(st.only ? {only: true} : {})};
        const i = d.settings.findIndex(x => keyOf(x) === keyOf(row));
        if (st.verb === 'undo') {
          if (i < 0)
            throw new ThemeEditorError(`the theme does not set ${st.thing}${st.on ? ` on ${st.on}` : ''}`, [], ERROR_CODES.ERR_THEME_NOT_SET);
          d.settings.splice(i, 1);
          return;
        }
        // more and less step from the rung the theme sets now (else the
        // middle rung) to the next one.
        if (source === 'dial' && /^(more|less)$/.test(String(st.value))) {
          const rungs = rungsOf(st.thing);
          if (rungs.length) {
            const now = i >= 0 ? rungs.indexOf(String(d.settings[i].value)) : -1;
            const from = now >= 0 ? now : Math.floor((rungs.length - 1) / 2);
            const to = Math.max(0, Math.min(rungs.length - 1, from + (st.value === 'more' ? 1 : -1)));
            row.value = rungs[to];
          }
        }
        if (i >= 0) d.settings[i] = row;
        else d.settings.push(row);
      };
      const check = steps => {
        const d = JSON.parse(JSON.stringify({...data, settings: data.settings ?? []}));
        try {
          for (const st of steps) apply(d, st);
          if (key(d) === beforeKey()) return {ok: false, why: 'it changes nothing: the theme already looks that way'};
          return {ok: true};
        } catch (e) {
          if (e instanceof ThemeEditorError) return {ok: false, why: firstLine(e.message)};
          throw e;
        }
      };
      const takes = (part, state) => {
        const d = {...data, settings: [...(data.settings ?? []), {source: 'property', thing: 'opacity', value: '1', on: part, ...(state ? {state} : {})}]};
        try {
          built(slug, d);
          return true;
        } catch (e) {
          if (e instanceof ThemeEditorError) return false;
          throw e;
        }
      };
      return {
        base: {light: base.light, dark: base.dark, components: base.components},
        own,
        // The local build writes the base theme's heading font beside a body
        // font of its own, as the fixed editor does: a body font never
        // reaches headings there.
        bodyFontReachesHeadings: false,
        check,
        settableStates: part => {
          const plain = takes(part);
          return this.partStates(part).filter(state => !plain || takes(part, state));
        },
      };
    },
  };
}

// ---------------------------------------------------------------------------
// The host.

/**
 * The local host for a how call.
 * @param {{cwd?: string, engine?: any, parts?: any}} options
 */
export async function localHowHost(options = {}) {
  const from = path.resolve(options.cwd ?? process.cwd());
  const root = projectRootOf(from);
  const cwd = root ?? from;
  const edit = () => import('./theme-editor-edit.mjs');
  const editModule = fs.existsSync(path.join(cwd, 'themes')) ? await edit() : null;
  const store = {
    editedThemes(order = 'name') {
      if (!editModule) return [];
      const names = editModule.editedThemes(cwd);
      if (order === 'name') return names;
      const when = d => {
        const f = editModule.themeFiles(cwd, d);
        const t = [f.history, f.settingsTs, f.settings].find(x => fs.existsSync(x)) ?? f.settings;
        return fs.statSync(t).mtimeMs;
      };
      return names.map(d => ({d, t: when(d)})).sort((a, b) => b.t - a.t || (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)).map(x => x.d);
    },
    loadTheme(name) {
      if (!editModule) {
        refuse(ERROR_CODES.ERR_UNKNOWN_THEME, `There is no theme "${name}" made by this command (no themes/${name}/${name}.settings.json).`, {run: [`syntrofic theme editor new ${name}`]});
      }
      return editModule.loadTheme(cwd, name).data;
    },
    themeSourceParseError: () => null,
    themeSourceProblem: async () => null,
    appDefault: () => null,
    undoSteps(slug) {
      return editModule ? editModule.readHistory(editModule.themeFiles(cwd, slug).history).steps.length : 0;
    },
    previewDamage: () => null,
  };
  let context = null;
  return {
    cwd,
    store,
    requireProject() {
      if (!root)
        refuse(
          'ERR_PROJECT_REQUIRED',
          `${from} is not in a project that uses @syntrofic/core, so there are no parts or themes to explain here. Run how in your app's folder (the one whose package.json lists @syntrofic/core).`,
          {run: ['pnpm add @syntrofic/core']},
        );
    },
    context: () => (context ??= buildContext(cwd, store, options)),
  };
}

async function buildContext(cwd, store, options) {
  const targets = JSON.parse(fs.readFileSync(path.join(repo, 'scripts/theme-editor-targets.generated.json'), 'utf8')).targets;
  const facts = await coreFacts();
  let parts = options.parts ?? null;
  let unchecked = null;
  const palette = await paletteTools();
  if (!parts) {
    try {
      const census = await import('./theme-editor-census-render.mjs');
      const r = await census.renderVueThemeCensus({cache: true});
      parts = r.census;
    } catch (e) {
      unchecked = `the components could not be rendered for the part data (${String(e?.message ?? e).split('\n')[0]})`;
      parts = {censusKey: '', coreKey: '', map: {}, pairs: [], rendered: 0, items: 0};
    }
  }
  const sheet = stylesheetTokens();
  const project = {
    cwd,
    targets,
    target: new Map(targets.map(t => [t.key, t])),
    components: COMPONENT_DOCS,
    core: {tokenDefaults: facts.tokenDefaults, tokenTypes: facts.tokenTypes},
    stylesheetReads: token => sheet.has(token),
    baseInstalled: b => fs.existsSync(path.join(repo, 'packages', `theme-${b}`, 'package.json')) ||
      fs.existsSync(path.join(cwd, 'node_modules', '@syntrofic', `theme-${b}`, 'package.json')),
    installLine: packages => `pnpm add ${packages.join(' ')}`,
  };
  const C = makeHowCompiler(project, parts);
  const ctx = {project, C, parts, unchecked, store, engine: null};
  const engine = options.engine ?? compileEngine(cwd, facts, palette);
  // The states every part takes before any is tested, for the engine.
  engine.partStates ??= part => partStates(ctx, part);
  ctx.engine = engine;
  return ctx;
}
