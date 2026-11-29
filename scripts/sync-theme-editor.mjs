#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue adaptation of Astryx 0.7.17's theme editor app copy.
import {createHash, randomUUID} from 'node:crypto';
import {accessSync, constants as fsConstants, existsSync, mkdirSync, readFileSync, readlinkSync, realpathSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {lstat, mkdir, readFile, realpath, rename, rm, writeFile} from 'node:fs/promises';
import {hostname} from 'node:os';
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import ts from 'typescript';
import {planAppThemeModule, readAppThemeRegistry, readNamedAppThemeBase, themeBinding} from './theme-editor-app-module.mjs';
import {packagedThemeBase} from './theme-editor-packaged-base.mjs';
import {paletteConfigName} from './theme-editor-palette-config.mjs';
import {editorSettingsLineage, readEditorSettingsAsMeant, themeEditorVersionFacts} from './theme-editor-settings.mjs';

const builtEndings = ['.css', '.css.d.ts', '.js', '.d.ts', '.variants.d.ts', '.base-fonts.css'];
const moduleEndings = ['', '.js', '.mjs', '.cjs', '.json'];
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const reservedName = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const posix = path => path.split(sep).join('/');
const fail = message => Object.assign(new Error(message), {code: 'ERR_THEME_COPY'});
const digest = content => createHash('sha256').update(content).digest('hex');

// The canonical spellings the fixed editor's reader persists, as Astryx
// 0.7.17 readAsMeant and savedForm write them: field spellings and twins,
// typed-entry forms, swapped pairs, names in other forms, state/mode/on/
// source/only words, missing sources, dial spellings, the headings axis, a
// meaningless only, and the file's mode and base. Used for the lineage
// digest (a build stamped from the settings matches the file as read) and
// for the rewrite a publishing sync persists, the way the fixed editor
// rewrites its settings file on every change. As upstream, a saved font
// value keeps its copy debris and whitespace: that is typed-input
// persistence, not a reading of the saved file.
// `bases` names the editor themes the app registered, which a settings
// file may build on besides the built-in bases.
function canonicalLineageSettings(settings, bases) {
  return readEditorSettingsAsMeant(settings, {bases}).settings;
}
const lineageDigest = (settings, bases) =>
  digest(Buffer.from(JSON.stringify(editorSettingsLineage(settings, {bases}))));

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Astryx 0.7.17 theme locks (api/theme-edit/_adapter.mjs lockDir/withLock,
// foundation/release/folder-lock.mjs withFolderLock, cache.mjs tryLock and
// lock-lease.mjs): one lock folder per theme in the project's
// node_modules/.cache/astryx-theme/locks, named
// `<hash16>-theme-<slug>.lock`, with an `owner.json` record of the holder
// ({pid, host, at, ns?}) that the holder renews every 10 seconds (`beat`).
// A waiting command takes a lock over when its holder is gone, or when its
// record has stood unrenewed for 30 seconds and the holder is not a live
// process here. The names and folder are upstream's, so this sync and the
// fixed CLI keep two commands on one theme apart the same way.

/** How often a holder renews its record (lock-lease.mjs LEASE_RENEW_MS). */
export const LEASE_RENEW_MS = 10_000;
/** How long a held lock's record may stand unrenewed (folder-lock.mjs SILENT_MS). */
export const SILENT_MS = 3 * LEASE_RENEW_MS;
/** How long one holder may keep a lock before a waiting command is busy. */
export const BUSY_WAIT_MS = 30_000;
const LEASE_SILENCE_MS = 60_000;
const STALE_LOCK_MS = 30 * 60_000;
const FOREIGN_LOCK_MS = 20 * 60_000;
const UNOWNED_LOCK_MS = 10_000;
const CORE_REACH = 5;
const CORE_PACKAGES = ['@syntrofic/core', '@astryxdesign/core'];

function packageName(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))?.name ?? null;
  } catch {
    return null;
  }
}

// The Core the project reads, as Astryx 0.7.17 findNearbyCoreDir finds it:
// the start folder and the four above it, each searched for Core's own
// source (packages/core) first and then an installed copy. This port's
// Core is @syntrofic/core; the fixed one is read too, so a project that
// installs either finds the same cache.
function projectCoreDir(start) {
  let dir = resolve(start);
  for (let reach = 0; reach < CORE_REACH; reach++) {
    for (const name of CORE_PACKAGES) {
      const source = join(dir, 'packages', 'core');
      if (packageName(source) === name) return source;
      const installed = join(dir, 'node_modules', ...name.split('/'));
      if (existsSync(join(installed, 'package.json'))) return installed;
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

function nodeModulesRoot(start) {
  for (let dir = resolve(start); ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'node_modules'))) return dir;
    if (dirname(dir) === dir) return null;
  }
}

/**
 * The theme editor's cache folder for a project (Astryx 0.7.17
 * themeCacheRoot): `.cache/astryx-theme` in the node_modules holding the
 * Core the project reads, or in the project's own node_modules when Core is
 * read from source. Local adaptation: this sync writes even without Core,
 * so without one the nearest node_modules keeps the locks; with no
 * node_modules at all there is no lock, as upstream has none outside a
 * project.
 */
export function themeCacheRoot(root) {
  const core = projectCoreDir(root);
  if (core) {
    const modules = dirname(dirname(core));
    if (['@syntrofic', '@astryxdesign'].includes(basename(dirname(core))) && basename(modules) === 'node_modules') {
      return join(modules, '.cache', 'astryx-theme');
    }
  }
  const own = nodeModulesRoot(root);
  return own ? join(own, 'node_modules', '.cache', 'astryx-theme') : null;
}

const lockError = (message, code) => Object.assign(new Error(message), {code});

// Where a project's locks are (Astryx 0.7.17 lockDir); a folder that
// cannot be written is refused, naming it.
function themeLockFolder(root) {
  const cache = themeCacheRoot(root);
  if (!cache) return null;
  const dir = join(cache, 'locks');
  try {
    mkdirSync(dir, {recursive: true});
    accessSync(dir, fsConstants.W_OK);
    return dir;
  } catch (error) {
    throw lockError(`Could not write ${relative(root, dir)} (${error.code ?? String(error)}), where the lock that keeps two commands on one theme apart is kept. Fix its permission, then run the command again. Nothing was changed.`, 'ERR_WRITE_FAILED');
  }
}

/** The lock name of a theme, as Astryx 0.7.17 lockName. */
export const themeLockName = slug => `theme-${String(slug ?? '').replace(/[^a-z0-9-]/gi, '_').slice(0, 80)}`;

/**
 * The lock folder for `name` in the project at `root`: named for the
 * project as seen from the lock folder (a project reached through two paths
 * has one lock), `<sha256(relative path)[0..16]>-<name>.lock`.
 */
export function themeLockPath(root, name, dir = themeLockFolder(root)) {
  if (!dir) return null;
  const real = path => {
    try {
      return realpathSync(path);
    } catch {
      return resolve(path);
    }
  };
  const key = createHash('sha256').update(relative(real(dir), real(root)).split(sep).join('/')).digest('hex').slice(0, 16);
  return join(dir, `${key}-${name}.lock`);
}

function pidSpace() {
  try {
    return readlinkSync('/proc/self/ns/pid');
  } catch {
    return null;
  }
}

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

const readOwner = file => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};

function ownerText(lockDir) {
  try {
    return readFileSync(join(lockDir, 'owner.json'), 'utf8');
  } catch {
    return '';
  }
}

// Which lock folder this is: its identity on disk and its record. A rename
// keeps them; a lock made again in its place differs.
function lockIdentity(lockDir) {
  try {
    const status = statSync(lockDir, {bigint: true});
    return `${status.dev}:${status.ino}:${status.birthtimeNs}:${ownerText(lockDir)}`;
  } catch {
    return null;
  }
}

// What this process last saw of each lock record, and since when.
const observed = new Map();

function foreignLockIsSilent(lockDir, now, window = LEASE_SILENCE_MS) {
  const text = ownerText(lockDir);
  const seen = observed.get(lockDir);
  if (!seen || seen.text !== text) {
    observed.set(lockDir, {text, since: now});
    return false;
  }
  return now - seen.since >= window;
}

function lockIsStale(lockDir, now, host) {
  let age;
  try {
    age = now - statSync(lockDir).mtimeMs;
  } catch {
    return false;
  }
  if (age > STALE_LOCK_MS) return true;
  const owner = readOwner(join(lockDir, 'owner.json'));
  if (!owner) return age > UNOWNED_LOCK_MS;
  if (owner.host !== host || !Number.isInteger(owner.pid)) return age > FOREIGN_LOCK_MS || foreignLockIsSilent(lockDir, now);
  if (isAlive(owner.pid)) return false;
  const ns = pidSpace();
  if (ns === null || !owner.ns || owner.ns === ns) return true;
  try {
    return now - statSync(join(lockDir, 'owner.json')).mtimeMs > 3 * LEASE_RENEW_MS;
  } catch {
    return true;
  }
}

// Take a lock folder, or return false while another live run holds it
// (Astryx 0.7.17 tryLock, leased).
function tryLock(lockDir, {now, host}) {
  mkdirSync(dirname(lockDir), {recursive: true});
  try {
    mkdirSync(lockDir);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const judged = lockIdentity(lockDir);
    if (!judged || !lockIsStale(lockDir, now, host)) return false;
    const aside = `${lockDir}.stale-${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      renameSync(lockDir, aside);
    } catch {
      return false;
    }
    if (lockIdentity(aside) !== judged) {
      try {
        renameSync(aside, lockDir);
      } catch {
        // Left for its run.
      }
      return false;
    }
    rmSync(aside, {recursive: true, force: true});
    try {
      mkdirSync(lockDir);
    } catch {
      return false;
    }
  }
  try {
    const ns = pidSpace();
    writeFileSync(join(lockDir, 'owner.json'), JSON.stringify({pid: process.pid, host, at: Date.now(), ...(ns ? {ns} : {})}));
  } catch {
    // Without a record the lock still expires on its own.
  }
  return true;
}

// Renew the holder's record with a counter that changes on every renewal.
function renewLock(lockDir) {
  const file = join(lockDir, 'owner.json');
  try {
    const owner = JSON.parse(readFileSync(file, 'utf8'));
    const next = {...owner, beat: (Number(owner.beat) || 0) + 1};
    const temporary = `${file}.${process.pid}.tmp`;
    writeFileSync(temporary, JSON.stringify(next));
    renameSync(temporary, file);
  } catch {
    // A lock taken over or removed has no record to renew.
  }
}

function takeOver(lockDir, judged) {
  const aside = `${lockDir}.silent-${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    renameSync(lockDir, aside);
  } catch {
    return;
  }
  if (lockIdentity(aside) !== judged) {
    try {
      renameSync(aside, lockDir);
    } catch {
      // Left for its run.
    }
    return;
  }
  rmSync(aside, {recursive: true, force: true});
}

// A holder that runs on this computer, in this process space, is alive
// however long its record stands unrenewed (stopped with Ctrl-Z, a debugger).
function aliveHere(owner, host) {
  if (!owner || owner.host !== host || !Number.isInteger(owner.pid)) return false;
  const ns = pidSpace();
  if (owner.ns && ns && owner.ns !== ns) return false;
  return isAlive(owner.pid);
}

function busyError(lockDir, name, owner, held, again) {
  const error = lockError(`Another command has been changing ${name.replace(/^theme-/, '')} for 30 seconds${owner ? ` (process ${owner.pid} on ${owner.host}${held != null ? `, holding it ${held} s` : ''})` : ''}. Nothing was changed; run this command again once the other one ends. If no astryx command is running, the lock is left from one that stopped: remove the folder ${lockDir}.`, 'ERR_THEME_BUSY');
  // Every editor command takes the lock, so none of them works meanwhile:
  // the same command, once the other ends (Astryx 0.7.17 withLock onBusy).
  if (again) error.suggestions = [{name: again, reason: 'run it again once the other command ends'}];
  return error;
}

// Wait for one lock as Astryx 0.7.17 withFolderLock does: the wait starts
// again each time the lock changes hands, a silent foreign holder is taken
// over, and one holder kept past the window makes this command busy.
async function acquireFolderLock(lockDir, name, options) {
  const ownerFile = join(lockDir, 'owner.json');
  const held = () => {
    const at = readOwner(ownerFile)?.at;
    return typeof at === 'number' ? Math.max(0, Math.round((options.now() - at) / 1000)) : null;
  };
  const holderOf = () => {
    const owner = readOwner(ownerFile);
    return JSON.stringify([owner?.pid ?? null, owner?.host ?? null, owner?.at ?? null]);
  };
  let holder = holderOf();
  for (let waited = 0; !tryLock(lockDir, {now: options.now(), host: options.host}); waited += options.pollMs) {
    const judged = lockIdentity(lockDir);
    if (judged && foreignLockIsSilent(lockDir, options.now(), options.silentMs) && !aliveHere(readOwner(ownerFile), options.host)) {
      takeOver(lockDir, judged);
      continue;
    }
    const now = holderOf();
    if (now !== holder) {
      holder = now;
      waited = 0;
    }
    if (waited > options.waitMs) throw busyError(lockDir, name, readOwner(ownerFile), held(), options.again);
    await sleep(options.pollMs);
  }
  const mine = readOwner(ownerFile);
  const same = owner => owner != null && mine != null && owner.pid === mine.pid && owner.host === mine.host && owner.at === mine.at;
  const lease = setInterval(() => {
    if (same(readOwner(ownerFile))) renewLock(lockDir);
  }, options.renewMs);
  lease.unref();
  return {
    path: lockDir,
    name,
    holds: () => same(readOwner(ownerFile)),
    release: () => {
      clearInterval(lease);
      try {
        if (same(readOwner(ownerFile))) rmSync(lockDir, {recursive: true, force: true});
      } catch {
        // Gone already.
      }
    },
  };
}

/**
 * Run `fn` holding the theme locks `names` of the project at `root`. The
 * locks are taken one after the other in sorted order, so two commands that
 * need some of the same themes never wait on each other; each is renewed
 * while `fn` runs; all of them go when it ends, fails, or the process is
 * stopped by a signal or exits, and only while each is still this run's
 * own. `fn` receives the held locks (for refuseIfLockLost). The timing
 * options exist for tests; the window defaults to the fixed editor's 30
 * seconds and SYNTROFIC_THEME_SYNC_LOCK_WAIT_MS shortens it. `again` is the
 * command a busy refusal suggests running once the other one ends.
 */
export async function withThemeLocks(root, names, fn, {
  waitMs = /^\d+$/.test(process.env.SYNTROFIC_THEME_SYNC_LOCK_WAIT_MS ?? '') ? Number(process.env.SYNTROFIC_THEME_SYNC_LOCK_WAIT_MS) : BUSY_WAIT_MS,
  renewMs = LEASE_RENEW_MS,
  silentMs = SILENT_MS,
  pollMs = 50,
  host = hostname(),
  now = Date.now,
  again = null,
} = {}) {
  const ordered = [...new Set(names)].sort();
  if (!ordered.length) return fn([]);
  const dir = themeLockFolder(root);
  if (!dir) return fn([]);
  const options = {waitMs, renewMs, silentMs, pollMs, host, now, again};
  const held = [];
  const releaseAll = () => {
    for (const lock of held.splice(0).reverse()) lock.release();
  };
  const onSignal = signal => {
    releaseAll();
    process.kill(process.pid, signal);
  };
  process.once('exit', releaseAll);
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);
  try {
    for (const name of ordered) {
      const lockDir = themeLockPath(root, name, dir);
      try {
        held.push(await acquireFolderLock(lockDir, name, options));
      } catch (error) {
        if (error.code === 'ERR_THEME_BUSY') throw error;
        throw lockError(`Could not take the lock ${lockDir} (${error.code ?? String(error)}). Nothing was changed; fix the folder, then run the command again.`, 'ERR_WRITE_FAILED');
      }
    }
    return await fn([...held]);
  } finally {
    releaseAll();
    process.removeListener('exit', releaseAll);
    process.removeListener('SIGINT', onSignal);
    process.removeListener('SIGTERM', onSignal);
  }
}

/**
 * Refuse to write once another command took a held lock over while this one
 * was stopped (Astryx 0.7.17 refuseIfLockLost), so it touches nothing more.
 */
export function refuseIfLockLost(held) {
  if (held.every(lock => lock.holds())) return;
  throw lockError("Another command took over the theme's lock while this one was stopped (Ctrl-Z, a sleeping computer, a debugger). This command's change was not applied, and it touched nothing more: the files stay as the other command left them. Run it again if you still want it.", 'ERR_THEME_BUSY');
}

/**
 * The locks one synchronization takes, sorted: its theme's; the app theme
 * registry's when it registers (a file every registered theme shares, so a
 * second registration never loses the first); and, when it compiles from
 * settings on a base the app registered, that base theme's, so it never
 * reads the base half written.
 */
export async function syncLockNames(cwd, slug, options = {}) {
  const names = new Set([themeLockName(slug)]);
  if (options.register) names.add('app-themes');
  const compile = options.compile || options.check;
  const fromSettings = options['from-settings'] || options.check;
  if (compile && fromSettings) {
    try {
      const registry = await readAppThemeRegistry({cwd, readRegular, isDirectory: async file => (await entry(file))?.isDirectory(), fail});
      const bases = Object.keys(registry?.themes ?? {});
      const saved = await readRegular(cwd, join(cwd, 'themes', slug, `${slug}.settings.json`));
      const like = saved ? readEditorSettingsAsMeant(JSON.parse(saved.toString('utf8')), {bases}).settings.like : undefined;
      if (typeof like === 'string' && like !== slug && bases.includes(like)) names.add(themeLockName(like));
    } catch {
      // A registry or settings file that does not read takes no extra lock;
      // the synchronization itself names what is wrong with it.
    }
  }
  return [...names].sort();
}


async function entry(file) {
  try {
    return await lstat(file);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  }
}

function under(root, file) {
  const path = relative(root, file);
  if (isAbsolute(path) || path.split(sep)[0] === '..') {
    throw fail(`${file} is outside ${root}.`);
  }
  return path;
}

async function checkParents(root, folder) {
  let current = root;
  for (const part of under(root, folder).split(sep).filter(Boolean)) {
    current = join(current, part);
    const status = await entry(current);
    if (status && !status.isDirectory()) {
      throw fail(`${current} must be a directory. App copy cannot write through a link or file.`);
    }
  }
}

async function readRegular(root, file) {
  await checkParents(root, dirname(file));
  const status = await entry(file);
  if (!status) return undefined;
  if (!status.isFile()) throw fail(`${file} must be a regular file.`);
  return readFile(file);
}

function moduleFacts(source, file) {
  const tree = ts.createSourceFile(file, source.toString('utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const invalid = tree.parseDiagnostics[0];
  if (invalid) throw fail(`Cannot inspect ${file}: ${ts.flattenDiagnosticMessageText(invalid.messageText, ' ')}`);
  const imports = new Set();
  const names = new Set();
  let mode;
  function dependency(node) {
    if (!node || !ts.isStringLiteralLike(node)) throw fail(`${file} has a dynamic import that the app copy cannot follow.`);
    imports.add(node.text);
  }
  function visit(node) {
    if (ts.isImportDeclaration(node)) dependency(node.moduleSpecifier);
    if (ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier) dependency(node.moduleSpecifier);
      if (node.exportClause && ts.isNamedExports(node.exportClause)) {
        for (const specifier of node.exportClause.elements) names.add(specifier.name.text);
      }
    }
    if (ts.isVariableStatement(node) && node.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) {
      for (const declaration of node.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name)) continue;
        names.add(declaration.name.text);
        const value = declaration.initializer;
        if (declaration.name.text === 'colorModes' && value && ts.isArrayLiteralExpression(value)) {
          const first = value.elements[0];
          if (value.elements.length === 1 && ts.isStringLiteral(first) &&
              (first.text === 'light' || first.text === 'dark')) mode = first.text;
        }
      }
    }
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        ts.isIdentifier(node.expression) && node.expression.text === 'require')) {
      dependency(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return {imports, names, mode};
}

async function planCopy(cwd, slug, options) {
  const source = join(cwd, 'themes', slug);
  const destination = join(cwd, 'src', 'themes', slug);
  // A check is the CI form of the editor build, not only a comparison of
  // files already copied: like the fixed CLI's `compile --check`, it reads
  // the current settings and authored source and compiles the same outputs
  // in memory. Compilation remains write-free because plan entries are not
  // published in check mode. `--compile` and `--from-settings` stay explicit
  // for a publishing sync; a bare check uses the settings as its input too,
  // since generated settings are themselves outputs of this editor chain.
  const compile = options.compile || options.check;
  const fromSettings = options['from-settings'] || options.check;
  const prefix = `Written by Syntrofic theme editor sync for ${slug}.`;
  const header = `/* ${prefix} Edit the source in themes/${slug}/. */\n`;
  const name = themeBinding(slug);
  const entryName = `${slug}.js`;
  const fonts = `${slug}.fonts.css`;
  const colors = `${slug}.colors.json`;
  const paletteFile = `tokens/${slug}.palette.json`;
  const known = [`${name}.ts`, `${name}.doc.mjs`, fonts, colors, ...builtEndings.map(ending => slug + ending)];
  const compiledEntries = [];
  let compiled = new Map();
  let warnings = [];
  let colorProblems = [];
  let newColorProblems = null;
  const sourceFile = file => compiled.get(file) ?? readRegular(cwd, join(source, file));
  const settings = await sourceFile(`${slug}.settings.json`);
  if (!settings) {
    throw fail(`themes/${slug}/${slug}.settings.json is required to identify a theme editor source.`);
  }
  let parsed;
  try {
    parsed = JSON.parse(settings.toString('utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Expected a settings object.');
  } catch (error) {
    throw fail(`Invalid settings in themes/${slug}/${slug}.settings.json: ${error.message}`);
  }
  // The app's registered editor themes, which the reader keeps as bases; a
  // registry that does not read registers none here (--register names it).
  let registeredBases = [];
  try {
    const registry = await readAppThemeRegistry({cwd, readRegular, isDirectory: async file => (await entry(file))?.isDirectory(), fail});
    registeredBases = Object.keys(registry?.themes ?? {}).filter(name => name !== slug);
  } catch {
    registeredBases = [];
  }
  const settingsLineageDigest = lineageDigest(parsed, registeredBases);
  const canonicalSettings = canonicalLineageSettings(parsed, registeredBases);
  const versionFacts = themeEditorVersionFacts(typeof canonicalSettings.like === 'string' ? canonicalSettings.like : undefined);
  if (!/^[a-zA-Z_$][\w$]*$/.test(name)) throw fail(`Theme "${slug}" cannot be used as a standalone ESM export.`);
  if (compile) {
    const rel = `${slug}.theme.ts`;
    const authorSource = await sourceFile(rel);
    if (!authorSource && !fromSettings) throw fail(`Missing Vue theme source themes/${slug}/${rel}.`);
    const {compileThemeEditorSource, buildMarker, themeEditorSetLine} = await import('./theme-editor-compile.mjs');
    const jsonReceipt = '.syntrofic-theme-build.json';
    const receipt = await readRegular(cwd, join(source, jsonReceipt));
    let previousBuildJson = new Map();
    let previousVibrancy;
    let previousSeeds;
    let previousMode;
    if (receipt) {
      try {
        const record = JSON.parse(receipt.toString('utf8'));
        if (record.owner !== buildMarker || !record.jsonModules || typeof record.jsonModules !== 'object' ||
            Array.isArray(record.jsonModules)) throw new Error();
        previousBuildJson = new Map(Object.entries(record.jsonModules));
        if (typeof record.settingsDigest === 'string' && record.settingsDigest !== settingsLineageDigest) {
          warnings.push('The build lineage did not match the settings as read, so the outputs were planned again from the current settings.');
        }
        if (JSON.stringify(record.versions ?? null) !== JSON.stringify(versionFacts)) {
          warnings.push('The build lineage came from other package versions or did not record them, so the outputs were planned again with the current package facts.');
        }
        previousVibrancy = record.paletteVibrancy;
        previousSeeds = record.paletteSeeds && typeof record.paletteSeeds === 'object' && !Array.isArray(record.paletteSeeds)
          ? record.paletteSeeds : undefined;
        previousMode = typeof record.paletteMode === 'string' ? record.paletteMode : undefined;
      } catch {
        throw fail(`themes/${slug}/${jsonReceipt} is not an owned build receipt.`);
      }
    }
    const paletteConfig = fromSettings ? await sourceFile(paletteConfigName) : undefined;
    let config;
    if (paletteConfig) {
      try {
        config = JSON.parse(paletteConfig.toString('utf8'));
        if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('Expected a palette configuration object.');
      } catch (error) {
        throw fail(`Invalid configuration in themes/${slug}/${paletteConfigName}: ${error.message}`);
      }
    }
    const findRegisteredBase = name => typeof name === 'string' && slugPattern.test(name) && !reservedName.test(name)
      ? readNamedAppThemeBase({
        cwd, slug: name, readRegular, isDirectory: async file => (await entry(file))?.isDirectory(), fail,
      }) : undefined;
    let base;
    const like = fromSettings ? canonicalSettings.like : undefined;
    if (like !== undefined && like !== 'none') {
      if (typeof like !== 'string' || !slugPattern.test(like) || reservedName.test(like)) {
        throw fail(`Invalid base theme "${String(like)}": expected a built-in or registered lower-kebab theme slug, or "none".`);
      }
      if (like === slug) throw fail(`Theme "${slug}" cannot use itself as its settings base.`);
      base = await findRegisteredBase(like) ?? packagedThemeBase(like);
      if (!base) {
        throw fail(`Base "${like}" has no Vue theme descriptor. Use a built-in theme or register its standalone build.`);
      }
    }
    const configWrittenByEditor = Boolean(paletteConfig &&
      previousBuildJson.get(paletteConfigName) === digest(paletteConfig));
    const paletteInput = fromSettings ? {
      config,
      previousVibrancy,
      previousSeeds,
      previousMode,
      configWrittenByEditor,
      configFile: `themes/${slug}/${paletteConfigName}`,
      ...(config?.vibrancy != null ? {
        vibrancyCommand: themeEditorSetLine(slug, 'vibrancy', config.vibrancy, {multipleModes: false}),
      } : {}),
    } : undefined;
    const result = await compileThemeEditorSource({
      cwd, folder: source, slug, binding: name, file: join(source, rel), fail,
      settings: fromSettings ? parsed : undefined,
      paletteInput,
      base,
      findRegisteredBase,
      needsSource: authorSource === undefined,
    });
    if (result.generatedSources) {
      const {settingsMarker} = await import('./theme-editor-settings.mjs');
      for (const [file, contents] of result.generatedSources) {
        const path = posix(relative(cwd, file));
        const existing = await readRegular(cwd, file);
        const desired = Buffer.from(contents);
        if (existing?.equals(desired)) continue;
        if (existing && (!file.endsWith('.settings.ts') || !existing.toString('utf8').startsWith(`// ${settingsMarker}\n`))) {
          throw fail(`Refusing to replace unowned theme source ${path}.`);
        }
        compiledEntries.push({path, file, existing, desired});
      }
    }
    compiled = result.output;
    warnings = [...warnings, ...result.warnings];
    colorProblems = result.colorProblems ?? [];
    newColorProblems = result.newColorProblems ?? [];
    // The settings file is the editor's own: once a change compiles, its
    // rows are persisted in the spellings the reader and set path read, as
    // the fixed editor rewrites <slug>.settings.json on every change. A
    // check is write-free verification of outputs, so it never plans this
    // rewrite; a refused compile ends above and rewrites nothing. The
    // compile itself threads the canonical object it read the rows in —
    // present exactly when the file's spellings differ from it — so the
    // rewrite decision and its content are the compile's own, not a second
    // reading compared here.
    if (fromSettings && !options.check) {
      const canonical = result.canonicalSettings;
      if (canonical) {
        const file = join(source, `${slug}.settings.json`);
        compiledEntries.push({
          path: posix(relative(cwd, file)), file, existing: settings,
          desired: Buffer.from(JSON.stringify(canonical, null, 2) + '\n'),
        });
      }
    }
    const compiledJson = [...compiled].filter(([rel]) => rel.endsWith('.json'));
    if (compiledJson.length || fromSettings) {
      const next = new Map(previousBuildJson);
      for (const [rel, buffer] of compiledJson) next.set(rel, digest(buffer));
      if (fromSettings) {
        for (const rel of [colors, paletteConfigName, paletteFile]) {
          if (compiled.has(rel) || !next.has(rel)) continue;
          const file = join(source, rel);
          const existing = await readRegular(cwd, file);
          const path = posix(relative(cwd, file));
          if (existing && digest(existing) !== next.get(rel)) {
            if (rel === colors) throw fail(`Refusing to remove edited compile output ${path}.`);
            warnings.push(`Kept edited palette file ${path}.`);
          } else if (existing) {
            if (result.paletteDependencies.has(rel)) throw fail(`The theme source still imports ${path}. Remove the import before clearing the generated palette.`);
            compiledEntries.push({path, file, existing});
          }
          next.delete(rel);
        }
      }
      if (receipt || next.size || fromSettings) {
        const paletteVibrancy = fromSettings ? result.paletteVibrancy : previousVibrancy;
        // The settings this build was made from, in the canonical spellings
        // the compile read them in: the next compile measures its contrast
        // problems against them, so a problem the theme already had is not
        // reported as newly caused. The compile threads its own canonical
        // object when the file's spellings differed; the file as read is
        // already canonical when it does not.
        const builtSettings = fromSettings ? (result.canonicalSettings ?? canonicalSettings) : undefined;
        // Contrast provenance worth keeping: which census measured this
        // build and what it found. Only deterministic content joins the
        // receipt — cache state and timings would make a clean build look
        // stale to the next check, and the newProblems count is a property
        // of the transition into this build, not of the build itself: the
        // first build measures against nothing, so its count can never
        // reproduce once the receipt it writes gives the next compile a
        // before state.
        const contrast = result.contrast ? Object.fromEntries([
          ['key', result.contrast.key],
          ['pairs', result.contrast.pairs],
          ['rendered', result.contrast.rendered],
          ['problems', result.contrast.problems],
          ['unchecked', result.contrast.unchecked],
          ...(result.contrast.mediaStripped ? [['mediaStripped', true]] : []),
        ].filter(([, value]) => value !== undefined)) : undefined;
        compiled.set(jsonReceipt, Buffer.from(JSON.stringify({owner: buildMarker,
          lineage: 'syntrofic-theme-editor-sync/1',
          settingsDigest: settingsLineageDigest,
          versions: versionFacts,
          jsonModules: Object.fromEntries([...next].sort(([left], [right]) => left.localeCompare(right))),
          ...(paletteVibrancy != null ? {paletteVibrancy} : {}),
          ...(result.paletteSeeds && Object.keys(result.paletteSeeds).length ? {paletteSeeds: result.paletteSeeds} : {}),
          ...(result.paletteMode ? {paletteMode: result.paletteMode} : {}),
          ...(builtSettings ? {canonicalSettings: builtSettings} : {}),
          ...(contrast && Object.keys(contrast).length ? {contrast} : {}),
        }, null, 2) + '\n'));
      }
    }
    for (const [rel, desired] of compiled) {
      const file = join(source, rel);
      const path = posix(relative(cwd, file));
      const existing = await readRegular(cwd, file);
      if (rel === paletteConfigName && fromSettings) {
        if (Boolean(existing) !== Boolean(paletteConfig) || existing && !existing.equals(paletteConfig)) {
          throw fail(`${path} changed while the settings were compiling.`);
        }
      } else if (existing && rel !== jsonReceipt && rel.endsWith('.json') && previousBuildJson.get(rel) !== digest(existing)) {
        if (rel === paletteFile && previousBuildJson.get(rel) === digest(desired)) {
          warnings.push(`Kept edited palette file ${path}. The theme uses the shades selected by the generator.`);
          continue;
        }
        if (rel === paletteFile) throw fail(`Refusing to replace edited palette ${path}. Move it to keep the edits, or delete it to regenerate the shades.`);
        throw fail(`Refusing to replace unowned compile output ${path}.`);
      }
      if (existing?.equals(desired)) continue;
      if (existing && (!rel.endsWith('.json') || rel === jsonReceipt) && !existing.toString('utf8', 0, 120).includes(buildMarker)) {
        throw fail(`Refusing to replace unowned compile output ${path}.`);
      }
      compiledEntries.push({path, file, existing, desired});
    }
  }
  const build = new Map();
  for (const ending of builtEndings) {
    const rel = slug + ending;
    const content = ending === '.base-fonts.css' && compile ? compiled.get(rel) : await sourceFile(rel);
    if (content !== undefined) build.set(rel, content);
  }
  for (const required of [entryName, `${slug}.css`]) {
    if (!build.has(required)) throw fail(`Missing standalone build artifact themes/${slug}/${required}.`);
  }

  const modules = new Map(build);
  const palette = fromSettings ? compiled.get(colors) : await sourceFile(colors);
  if (palette) modules.set(colors, palette);
  const sourceFonts = await sourceFile(fonts);
  if (sourceFonts !== undefined) modules.set(fonts, sourceFonts);
  const visited = new Set();
  let entryExports;
  let colorMode;
  async function visit(rel) {
    if (visited.has(rel)) return;
    visited.add(rel);
    if (!/\.[cm]?js$/i.test(rel)) return;
    const {imports, names, mode} = moduleFacts(modules.get(rel), `themes/${slug}/${rel}`);
    if (rel === entryName) {
      entryExports = names;
      colorMode = mode;
    }
    for (const specifier of imports) {
      if (/^(?:react(?:-dom)?|@astryxdesign\/core)(?:\/|$)/.test(specifier)) {
        throw fail(`themes/${slug}/${rel} imports "${specifier}". Provide a standalone Vue-compatible build.`);
      }
      if (!specifier.startsWith('.')) {
        if (isAbsolute(specifier) || specifier.startsWith('file:')) {
          throw fail(`themes/${slug}/${rel} imports "${specifier}" by absolute path.`);
        }
        continue;
      }
      const at = join(dirname(rel), specifier);
      under(source, resolve(source, at));
      const candidates = [...moduleEndings.map(ending => at + ending),
        ...moduleEndings.slice(1).map(ending => join(at, 'index' + ending))];
      let resolved;
      for (const candidate of candidates) {
        if (modules.has(candidate)) {
          resolved = candidate;
          break;
        }
        const file = join(source, candidate);
        await checkParents(cwd, dirname(file));
        const status = await entry(file);
        if (status?.isDirectory()) continue;
        const content = await sourceFile(candidate);
        if (content === undefined) continue;
        if (known.includes(candidate) || !/\.(?:[cm]?js|json)$/i.test(candidate)) {
          throw fail(`themes/${slug}/${rel} imports "${specifier}". Only local built JavaScript, JSON and known build artifacts can be copied.`);
        }
        modules.set(candidate, content);
        resolved = candidate;
        break;
      }
      if (!resolved) throw fail(`themes/${slug}/${rel} imports "${specifier}", which could not be resolved in its theme folder.`);
      await visit(resolved);
    }
  }
  await visit(entryName);
  if (!entryExports?.has(name)) throw fail(`themes/${slug}/${entryName} must export "${name}".`);

  const files = new Map(modules);
  files.set(`${name}.ts`, `export {${name}${entryExports.has('colorModes') ? ', colorModes' : ''}} from './${slug}.js';\n`);
  files.set(`${name}.doc.mjs`, `export default ${JSON.stringify({
    type: 'theme', name: slug, displayName: slug,
    description: `The ${slug} theme from themes/${slug}/.`, maintained: false,
  }, null, 2)};\n`);
  // A file of the user's at an app-copy name keeps the copy behind; it is
  // not a hard copy error. This is Astryx 0.7.17 appCopyStale: source build
  // outputs still publish transactionally, while every app-copy write is
  // withheld together so no foreign file is ever replaced.
  let copyBlocker = null;
  const readCopyRegular = async file => {
    if (copyBlocker) return undefined;
    try {
      return await readRegular(cwd, file);
    } catch (error) {
      copyBlocker = error.message;
      return undefined;
    }
  };
  const currentFonts = await readCopyRegular(join(destination, fonts));
  files.set(fonts, sourceFonts ??
    (currentFonts?.toString('utf8').startsWith(header)
      ? currentFonts.subarray(Buffer.byteLength(header)) : '/* No font stylesheets. */\n'));

  const expected = new Map([...files].map(([rel, content]) => [
    rel,
    // JSON is not commentable. Its ownership is recorded in the manifest.
    Buffer.concat([rel.endsWith('.json') ? Buffer.alloc(0) : Buffer.from(header), Buffer.from(content)]),
  ]));
  const manifestName = '.syntrofic-theme-editor.json';
  const oldManifest = await readCopyRegular(join(destination, manifestName));
  let previouslyCopied = new Map();
  if (oldManifest) {
    try {
      const manifest = JSON.parse(oldManifest.toString('utf8'));
      if (manifest.owner !== prefix || !manifest.jsonModules || typeof manifest.jsonModules !== 'object' ||
          Array.isArray(manifest.jsonModules)) throw new Error();
      previouslyCopied = new Map(Object.entries(manifest.jsonModules));
    } catch {
      copyBlocker ??= `src/themes/${slug}/${manifestName} is not an owned app-copy manifest`;
    }
  }
  const jsonModules = [...expected.keys()].filter(rel => rel.endsWith('.json')).sort()
    .map(rel => [rel, digest(expected.get(rel))]);
  if (jsonModules.length || oldManifest) {
    expected.set(manifestName, Buffer.from(JSON.stringify({owner: prefix, jsonModules: Object.fromEntries(jsonModules)}, null, 2) + '\n'));
  }
  const entries = [...compiledEntries];
  const copyEntries = [];
  for (const rel of new Set([...known, ...expected.keys()])) {
    const file = join(destination, rel);
    const existing = await readCopyRegular(file);
    const desired = expected.get(rel);
    const owned = rel === manifestName || existing?.toString('utf8').startsWith(header) ||
      rel.endsWith('.json') && existing && previouslyCopied.get(rel) === digest(existing);
    if (existing !== undefined && !owned) {
      copyBlocker ??= `${posix(relative(cwd, file))} is yours, at a name the app copy uses, and the editor never writes over your files`;
      continue;
    }
    if (!desired && !owned) continue;
    if (existing === undefined && desired === undefined || existing && desired && existing.equals(desired)) continue;
    copyEntries.push({path: posix(relative(cwd, file)), file, existing, desired});
  }
  let appCopyStale;
  if (copyBlocker) {
    const why = copyBlocker.replace(/[.\s]+$/, '');
    appCopyStale = `the app copy in src/themes/${slug}/ was not updated: ${why}. The app keeps the theme as it was until that is out of the way; then the next synchronization writes it.`;
    warnings.push(appCopyStale);
  } else {
    entries.push(...copyEntries);
  }
  let registry;
  if (options.register) {
    registry = await planAppThemeModule({
      cwd, slug, mode: colorMode, makeDefault: options.default,
      readRegular, isDirectory: async file => (await entry(file))?.isDirectory(), fail,
    });
    if (!registry.existing?.equals(registry.desired)) entries.push(registry);
  }
  return {entries, registry: registry?.path, warnings, colorProblems, newColorProblems, appCopyStale};
}

async function publish(entries, stillHeld = () => {}) {
  const prepared = [];
  const written = [];
  try {
    for (const entry of entries) {
      const {file, desired} = entry;
      await mkdir(dirname(file), {recursive: true});
      const temporary = `${file}.${randomUUID()}.tmp`;
      const output = {...entry, temporary};
      prepared.push(output);
      if (desired !== undefined) await writeFile(temporary, desired, {flag: 'wx'});
    }
    // The last check before anything is replaced: a lock another command
    // took over while this one was stopped means nothing is written.
    stillHeld();
    for (const {file, temporary, existing, desired} of prepared) {
      if (desired === undefined) await rm(file);
      else await rename(temporary, file);
      written.push({file, existing});
    }
  } catch (error) {
    const rollback = await Promise.allSettled(written.map(({file, existing}) =>
      existing === undefined ? rm(file, {force: true}) : writeFile(file, existing),
    ));
    const failed = rollback.find(result => result.status === 'rejected');
    if (failed) throw new AggregateError([error, failed.reason],
      `Theme app copy publication failed and some prior files could not be restored: ${failed.reason.message}`);
    throw error;
  } finally {
    await Promise.all(prepared.map(({temporary}) => rm(temporary, {force: true})));
  }
}

/**
 * One build of an editor theme and its app copy, as every editor command
 * that changes a theme makes it (Astryx 0.7.17 commitTheme's buildTheme and
 * writeAppCopy): the outputs compiled from the settings, then published.
 * The caller holds the theme's locks and passes them, so a lock taken over
 * meanwhile stops the write. Returns the plan and what was written.
 */
export async function buildThemeEditorOutputs(cwd, slug, held = [], options = {}) {
  const values = {compile: true, 'from-settings': true, ...options};
  const plan = await planCopy(cwd, slug, values);
  if (!values.check) {
    refuseIfLockLost(held);
    await publish(plan.entries, () => refuseIfLockLost(held));
  }
  const changes = plan.entries.map(({path, existing, desired}) => ({
    path, reason: desired === undefined ? 'obsolete' : existing === undefined ? 'missing' : 'stale',
  }));
  return {plan, changes};
}

/** The error a run prints with --json: its code, message and refusal metadata. */
export function syncErrorJson(error) {
  return {
    code: error.code ?? 'ERR_THEME_COPY',
    message: error.message,
    ...(error.suggestions ? {suggestions: error.suggestions} : {}),
    ...(error.refusal ? {refusal: error.refusal} : {}),
  };
}

/** The command: `sync-theme-editor.mjs <slug> [options]`, from `argv`. */
export async function main(argv = process.argv.slice(2)) {
  const {values, positionals} = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      check: {type: 'boolean', short: 'c'}, json: {type: 'boolean'},
      compile: {type: 'boolean'}, register: {type: 'boolean'}, default: {type: 'boolean'},
      'from-settings': {type: 'boolean'},
    },
  });
  const [slug] = positionals;
  const cwd = await realpath(process.cwd());
  try {
    if (positionals.length !== 1 || !slugPattern.test(slug) || reservedName.test(slug)) {
      throw fail('Usage: node scripts/sync-theme-editor.mjs <theme-slug> [--compile [--from-settings]] [--register [--default]] [--check] [--json]');
    }
    if (values.default && !values.register) throw fail('--default requires --register.');
    if (values['from-settings'] && !values.compile && !values.check) throw fail('--from-settings requires --compile or --check.');
    // A check holds the same theme locks as a publishing sync, as the fixed
    // editor's compile --check holds them: it waits for a change in progress
    // so it never reads one half written, and it writes nothing.
    let plan;
    await withThemeLocks(cwd, await syncLockNames(cwd, slug, values), async held => {
      plan = await planCopy(cwd, slug, values);
      if (values.check) return;
      refuseIfLockLost(held);
      await publish(plan.entries, () => refuseIfLockLost(held));
    });
    const changes = plan.entries.map(({path, existing, desired}) => ({
      path, reason: desired === undefined ? 'obsolete' : existing === undefined ? 'missing' : 'stale',
    }));
    const copyBehind = Boolean(values.check && plan.appCopyStale);
    const upToDate = (changes.length === 0 && !copyBehind) || !values.check;
    if (values.json) console.log(JSON.stringify({
      theme: slug, upToDate, registry: plan.registry, changes,
      ...(values.check && (changes.length || copyBehind) ? {code: 'ERR_THEME_STALE'} : {}),
      ...(plan.appCopyStale ? {appCopyStale: plan.appCopyStale} : {}),
      ...(plan.warnings.length ? {warnings: plan.warnings} : {}),
      ...(plan.colorProblems.length ? {colorProblems: plan.colorProblems} : {}),
      // The change receipt beside the full list, as the fixed editor reports
      // newProblems next to problems on a change: only the problems this
      // sync's inputs newly caused, measured against the last build the
      // receipt records. Present whenever a compile ran, empty included.
      ...(plan.newColorProblems ? {newColorProblems: plan.newColorProblems} : {}),
    }, null, 2));
    else {
      for (const warning of plan.warnings) console.error(`[warn] ${warning}`);
      for (const {fix} of plan.colorProblems) if (fix) console.error(`[fix] ${fix}`);
      if (values.check && (changes.length || copyBehind)) console.error(`[fail] src/themes/${slug} is not up to date.`);
      if (changes.length) for (const {path, reason} of changes) console.log(`[${values.check ? reason : 'synced'}] ${path}`);
      else console.log(`[ok] src/themes/${slug} is up to date.`);
    }
    if (!upToDate) process.exitCode = 1;
  } catch (error) {
    if (values.json) console.error(JSON.stringify(syncErrorJson(error)));
    else console.error(error.message);
    process.exitCode = 1;
  }
}

// Run as a command; imported (the lock tests), it only exports.
const invokedAs = (() => {
  try {
    return process.argv[1] ? realpathSync(process.argv[1]) : null;
  } catch {
    return null;
  }
})();
if (invokedAs === realpathSync(fileURLToPath(import.meta.url))) await main();
