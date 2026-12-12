// Copyright (c) Meta Platforms, Inc. and affiliates.

import {createHash} from 'node:crypto';
import {cpSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const markerName = 'syntrofic-swizzle.json';

export function isWithin(parent, child) {
  const rel = relative(parent, child);
  return rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
}

function outputFolder(cwd, output, component) {
  const folder = resolve(cwd, output, component);
  if (!isWithin(cwd, folder) || folder === cwd) throw new Error('Swizzle output must be inside the current project.');
  let current = cwd;
  for (const segment of relative(cwd, folder).split(sep)) {
    current = join(current, segment);
    const stat = lstatSync(current, {throwIfNoEntry: false});
    if (stat && !stat.isDirectory()) throw new Error(`Swizzle output crosses a file or symlink: ${current}`);
  }
  return folder;
}

function outputFile(folder, path) {
  const file = resolve(folder, path);
  if (!isWithin(folder, file) || file === folder) throw new Error(`Invalid Swizzle output file: ${path}`);
  let current = folder;
  const parts = relative(folder, file).split(sep);
  for (const [index, segment] of parts.entries()) {
    current = join(current, segment);
    const stat = lstatSync(current, {throwIfNoEntry: false});
    if (!stat) break;
    const valid = index === parts.length - 1 ? stat.isFile() : stat.isDirectory();
    if (!valid) throw new Error(`Swizzle output crosses a symlink or incompatible file: ${current}`);
  }
  return file;
}

function inspectOutput(folder, files, marker) {
  const previousMarkerPath = outputFile(folder, markerName);
  const originalMarker = lstatSync(previousMarkerPath, {throwIfNoEntry: false})
    ? readFileSync(previousMarkerPath, 'utf8') : null;
  if (originalMarker != null) {
    const previous = JSON.parse(originalMarker);
    if (previous.package !== marker.package || previous.component !== marker.component) {
      throw new Error(`Another Swizzle target owns ${folder}. Choose a different --output directory.`);
    }
  }
  const existing = [];
  const unchanged = new Set();
  for (const [path, bytes] of files) {
    const file = outputFile(folder, path);
    if (lstatSync(file, {throwIfNoEntry: false})) {
      existing.push(path);
      if (readFileSync(file).equals(bytes)) unchanged.add(path);
    }
  }
  const nextMarker = JSON.stringify(marker, null, 2) + '\n';
  return {existing, unchanged, nextMarker, markerChanged: nextMarker !== originalMarker};
}

function swapDirectory(staged, folder, backup) {
  let movedOriginal = false;
  if (lstatSync(folder, {throwIfNoEntry: false})) {
    renameSync(folder, backup);
    movedOriginal = true;
  }
  try {
    renameSync(staged, folder);
  } catch (error) {
    if (movedOriginal) {
      try {
        renameSync(backup, folder);
      } catch (restoreError) {
        throw new AggregateError([error, restoreError], `Swizzle could not restore ${folder}. The original is at ${backup}.`);
      }
    }
    throw error;
  }
  if (movedOriginal) rmSync(backup, {force: true, recursive: true});
}

function directoryStamp(folder) {
  if (!lstatSync(folder, {throwIfNoEntry: false})) return null;
  const digest = createHash('sha256');
  function visit(path) {
    const stat = lstatSync(path, {bigint: true});
    digest.update(relative(folder, path) + '\0');
    digest.update(`${stat.ino}:${stat.size}:${stat.mode}:${stat.mtimeNs}:${stat.ctimeNs}\0`);
    if (stat.isDirectory()) for (const entry of readdirSync(path).sort()) visit(join(path, entry));
  }
  visit(folder);
  return digest.digest('hex');
}

function publishCopy(cwd, output, target, files, marker, overwrite) {
  const folder = outputFolder(cwd, output, target.component);
  const parent = dirname(folder);
  mkdirSync(parent, {recursive: true});
  const lock = join(parent, `.${basename(folder)}.syntrofic-swizzle-lock`);
  try {
    mkdirSync(lock);
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error(`A Swizzle transaction already owns ${folder}.`);
    throw error;
  }

  let transaction;
  let backup;
  try {
    outputFolder(cwd, output, target.component);
    const before = directoryStamp(folder);
    const {existing, unchanged, nextMarker, markerChanged} = inspectOutput(folder, files, marker);
    if (existing.length && !overwrite) {
      throw new Error(`Swizzle would replace ${existing.length} existing files in ${folder}. Pass --overwrite to update them.`);
    }
    const filesCopied = files.size - unchanged.size;
    if (filesCopied === 0 && !markerChanged) return 0;

    transaction = mkdtempSync(join(parent, '.syntrofic-swizzle-'));
    const staged = join(transaction, 'next');
    backup = join(transaction, 'original');
    if (lstatSync(folder, {throwIfNoEntry: false})) {
      cpSync(folder, staged, {recursive: true, verbatimSymlinks: true, preserveTimestamps: true});
    } else {
      mkdirSync(staged);
    }
    for (const [path, bytes] of files) {
      if (unchanged.has(path)) continue;
      const file = outputFile(staged, path);
      mkdirSync(dirname(file), {recursive: true});
      writeFileSync(file, bytes);
    }
    if (markerChanged) writeFileSync(outputFile(staged, markerName), nextMarker);
    if (directoryStamp(folder) !== before) throw new Error(`Swizzle output changed while preparing the update: ${folder}`);
    swapDirectory(staged, folder, backup);
    return filesCopied;
  } finally {
    // If a platform error prevented rollback, keep the original tree recoverable.
    if (transaction && !lstatSync(backup, {throwIfNoEntry: false})) rmSync(transaction, {force: true, recursive: true});
    rmSync(lock, {force: true, recursive: true});
  }
}

export const swizzleOptions = {
  list: {type: 'boolean'},
  plan: {type: 'boolean'},
  output: {type: 'string', short: 'o'},
  package: {type: 'string'},
  overwrite: {type: 'boolean', short: 'f'},
};

export function swizzle({values, positionals}, cwd, {targets: registry, plan}) {
  const output = values.output ?? './components/syntrofic';
  const list = values.list || positionals.length === 0;
  if (positionals.length > 1 || (list && (positionals.length || values.plan || values.overwrite || values.output))) {
    throw new Error('Usage: swizzle --list [--package PACKAGE] | swizzle COMPONENT [--package PACKAGE] [--output DIRECTORY] [--plan] [--overwrite]');
  }
  const packageName = values.package?.replace(/^@astryxdesign\//, '@syntrofic/') ?? (list ? '@syntrofic/core' : undefined);
  const targets = registry.filter(target => !packageName || target.packageName === packageName);
  if (targets.length === 0) throw new Error(`No Vue Swizzle targets are registered for ${packageName}.`);
  if (list) {
    return {type: 'swizzle.list', package: packageName, data: targets.map(target => target.component)};
  }

  const [component] = positionals;
  const candidates = targets.filter(item => item.component === component || `XDS${item.component}` === component);
  const core = candidates.find(item => item.packageName === '@syntrofic/core');
  const matches = core ? [core] : candidates;
  if (matches.length === 0) throw new Error(`Unknown Swizzle target ${component}. Pass --list to see the registered families.`);
  if (matches.length > 1) {
    throw new Error(`Swizzle target ${component} is ambiguous. Use --package with ${matches.map(item => item.packageName).join(', ')}.`);
  }
  const [target] = matches;
  cwd = realpathSync(cwd);
  const folder = outputFolder(cwd, output, target.component);
  const {files, dependencies, version} = plan(target);
  const marker = {component: target.component, package: target.packageName, version, sourceImport: target.exportPath,
    files: [...files.keys()].sort(), dependencies};
  const existingFiles = values.plan ? inspectOutput(folder, files, marker).existing : undefined;
  const filesCopied = values.plan ? 0 : publishCopy(cwd, output, target, files, marker, values.overwrite);
  return {type: values.plan ? 'swizzle.plan' : 'swizzle.copy', data: {
    ...marker, outputDir: folder, filesCopied, existingFiles,
  }};
}

// GitHub releases include the original sources and an index of the import
// rewrites. Replaying the build-time plan needs no TypeScript or Vue compiler.
export function releaseSwizzleSource(
  {targets, sources} = JSON.parse(readFileSync(new URL('../dist/swizzle.json', import.meta.url), 'utf8')),
  base = fileURLToPath(new URL('../../', import.meta.url)),
) {
  return {targets, plan: target => {
    const files = new Map();
    for (const [name, index] of Object.entries(target.files)) {
      const {path, edits, hash} = sources[index];
      const file = realpathSync(join(base, path));
      if (!isWithin(base, file)) throw new Error(`Invalid release source: ${path}`);
      const bytes = rewriteImports(readFileSync(file), edits);
      if (createHash('sha256').update(bytes).digest('hex') !== hash) {
        throw new Error(`Swizzle source differs from the GitHub release: ${path}`);
      }
      files.set(name, bytes);
    }
    files.set('index.ts', Buffer.from(target.barrel));
    return {files, dependencies: target.dependencies, version: target.version};
  }};
}

export function rewriteImports(bytes, edits) {
  if (!edits?.length) return bytes;
  let text = bytes.toString('utf8');
  for (const {start, end, replacement} of edits) text = text.slice(0, start) + replacement + text.slice(end);
  return Buffer.from(text);
}
