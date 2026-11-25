#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue adaptation of Astryx 0.7.17's theme editor app copy.
import {createHash, randomUUID} from 'node:crypto';
import {lstat, mkdir, open, readFile, realpath, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {parseArgs} from 'node:util';
import ts from 'typescript';
import {planAppThemeModule, readNamedAppThemeBase, themeBinding} from './theme-editor-app-module.mjs';
import {packagedThemeBase} from './theme-editor-packaged-base.mjs';
import {paletteConfigName} from './theme-editor-palette-config.mjs';

const builtEndings = ['.css', '.css.d.ts', '.js', '.d.ts', '.variants.d.ts', '.base-fonts.css'];
const moduleEndings = ['', '.js', '.mjs', '.cjs', '.json'];
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const reservedName = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const posix = path => path.split(sep).join('/');
const fail = message => Object.assign(new Error(message), {code: 'ERR_THEME_COPY'});
const digest = content => createHash('sha256').update(content).digest('hex');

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
  if (!/^[a-zA-Z_$][\w$]*$/.test(name)) throw fail(`Theme "${slug}" cannot be used as a standalone ESM export.`);
  if (options.compile) {
    const rel = `${slug}.theme.ts`;
    const authorSource = await sourceFile(rel);
    if (!authorSource && !options['from-settings']) throw fail(`Missing Vue theme source themes/${slug}/${rel}.`);
    const {compileThemeEditorSource, buildMarker} = await import('./theme-editor-compile.mjs');
    const jsonReceipt = '.syntrofic-theme-build.json';
    const receipt = await readRegular(cwd, join(source, jsonReceipt));
    let previousBuildJson = new Map();
    let previousVibrancy;
    if (receipt) {
      try {
        const record = JSON.parse(receipt.toString('utf8'));
        if (record.owner !== buildMarker || !record.jsonModules || typeof record.jsonModules !== 'object' ||
            Array.isArray(record.jsonModules)) throw new Error();
        previousBuildJson = new Map(Object.entries(record.jsonModules));
        previousVibrancy = record.paletteVibrancy;
      } catch {
        throw fail(`themes/${slug}/${jsonReceipt} is not an owned build receipt.`);
      }
    }
    const paletteConfig = options['from-settings'] ? await sourceFile(paletteConfigName) : undefined;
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
    const like = options['from-settings'] ? parsed.like : undefined;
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
    const result = await compileThemeEditorSource({
      cwd, folder: source, slug, binding: name, file: join(source, rel), fail,
      settings: options['from-settings'] ? parsed : undefined,
      paletteInput: options['from-settings'] ? {config, previousVibrancy} : undefined,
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
    warnings = result.warnings;
    const compiledJson = [...compiled].filter(([rel]) => rel.endsWith('.json'));
    if (compiledJson.length || options['from-settings']) {
      const next = new Map(previousBuildJson);
      for (const [rel, buffer] of compiledJson) next.set(rel, digest(buffer));
      if (options['from-settings']) {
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
      if (receipt || next.size) {
        const paletteVibrancy = options['from-settings'] ? result.paletteVibrancy : previousVibrancy;
        compiled.set(jsonReceipt, Buffer.from(JSON.stringify({owner: buildMarker,
          jsonModules: Object.fromEntries([...next].sort(([left], [right]) => left.localeCompare(right))),
          ...(paletteVibrancy != null ? {paletteVibrancy} : {}),
        }, null, 2) + '\n'));
      }
    }
    for (const [rel, desired] of compiled) {
      const file = join(source, rel);
      const path = posix(relative(cwd, file));
      const existing = await readRegular(cwd, file);
      if (rel === paletteConfigName && options['from-settings']) {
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
    const content = ending === '.base-fonts.css' && options.compile ? compiled.get(rel) : await sourceFile(rel);
    if (content !== undefined) build.set(rel, content);
  }
  for (const required of [entryName, `${slug}.css`]) {
    if (!build.has(required)) throw fail(`Missing standalone build artifact themes/${slug}/${required}.`);
  }

  const modules = new Map(build);
  const palette = options['from-settings'] ? compiled.get(colors) : await sourceFile(colors);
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
  const currentFonts = await readRegular(cwd, join(destination, fonts));
  files.set(fonts, sourceFonts ??
    (currentFonts?.toString('utf8').startsWith(header)
      ? currentFonts.subarray(Buffer.byteLength(header)) : '/* No font stylesheets. */\n'));

  const expected = new Map([...files].map(([rel, content]) => [
    rel,
    // JSON is not commentable. Its ownership is recorded in the manifest.
    Buffer.concat([rel.endsWith('.json') ? Buffer.alloc(0) : Buffer.from(header), Buffer.from(content)]),
  ]));
  const manifestName = '.syntrofic-theme-editor.json';
  const oldManifest = await readRegular(cwd, join(destination, manifestName));
  let previouslyCopied = new Map();
  if (oldManifest) {
    try {
      const manifest = JSON.parse(oldManifest.toString('utf8'));
      if (manifest.owner !== prefix || !manifest.jsonModules || typeof manifest.jsonModules !== 'object' ||
          Array.isArray(manifest.jsonModules)) throw new Error();
      previouslyCopied = new Map(Object.entries(manifest.jsonModules));
    } catch {
      throw fail(`src/themes/${slug}/${manifestName} is not an owned app-copy manifest.`);
    }
  }
  const jsonModules = [...expected.keys()].filter(rel => rel.endsWith('.json')).sort()
    .map(rel => [rel, digest(expected.get(rel))]);
  if (jsonModules.length || oldManifest) {
    expected.set(manifestName, Buffer.from(JSON.stringify({owner: prefix, jsonModules: Object.fromEntries(jsonModules)}, null, 2) + '\n'));
  }
  const entries = compiledEntries;
  for (const rel of new Set([...known, ...expected.keys()])) {
    const file = join(destination, rel);
    const existing = await readRegular(cwd, file);
    const desired = expected.get(rel);
    const owned = rel === manifestName || existing?.toString('utf8').startsWith(header) ||
      rel.endsWith('.json') && existing && previouslyCopied.get(rel) === digest(existing);
    if (existing !== undefined && desired !== undefined && !owned) {
      throw fail(`${posix(relative(cwd, file))} is not owned by this theme editor. Move it before synchronizing.`);
    }
    if (!desired && !owned) continue;
    if (existing === undefined && desired === undefined || existing && desired && existing.equals(desired)) continue;
    entries.push({path: posix(relative(cwd, file)), file, existing, desired});
  }
  let registry;
  if (options.register) {
    registry = await planAppThemeModule({
      cwd, slug, mode: colorMode, makeDefault: options.default,
      readRegular, isDirectory: async file => (await entry(file))?.isDirectory(), fail,
    });
    if (!registry.existing?.equals(registry.desired)) entries.push(registry);
  }
  return {entries, registry: registry?.path, warnings};
}

async function publish(entries) {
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

const {values, positionals} = parseArgs({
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
  if (values['from-settings'] && !values.compile) throw fail('--from-settings requires --compile.');
  let plan;
  if (values.check) plan = await planCopy(cwd, slug, values);
  else {
    const lockPath = join(cwd, '.syntrofic-theme-editor.lock');
    const lock = await open(lockPath, 'wx').catch(error => {
      if (error.code !== 'EEXIST') throw error;
      throw fail('This app already has a theme synchronization lock.');
    });
    try {
      plan = await planCopy(cwd, slug, values);
      await publish(plan.entries);
    } finally {
      await lock.close();
      await rm(lockPath, {force: true});
    }
  }
  const changes = plan.entries.map(({path, existing, desired}) => ({
    path, reason: desired === undefined ? 'obsolete' : existing === undefined ? 'missing' : 'stale',
  }));
  const upToDate = changes.length === 0 || !values.check;
  if (values.json) console.log(JSON.stringify({
    theme: slug, upToDate, registry: plan.registry, changes,
    ...(plan.warnings.length ? {warnings: plan.warnings} : {}),
  }, null, 2));
  else {
    for (const warning of plan.warnings) console.error(`[warn] ${warning}`);
    if (changes.length) for (const {path, reason} of changes) console.log(`[${values.check ? reason : 'synced'}] ${path}`);
    else console.log(`[ok] src/themes/${slug} is up to date.`);
  }
  if (!upToDate) process.exitCode = 1;
} catch (error) {
  if (values.json) console.error(JSON.stringify({code: error.code ?? 'ERR_THEME_COPY', message: error.message}));
  else console.error(error.message);
  process.exitCode = 1;
}
