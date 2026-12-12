// Copyright (c) Meta Platforms, Inc. and affiliates.

import {readFileSync, realpathSync, statSync} from 'node:fs';
import {join, relative, sep} from 'node:path';
import ts from 'typescript';
import {isWithin, planVueSwizzle, references, resolveLocal, workspaceExports} from './module-graph.mjs';
import {listVueSwizzleTargets} from './registry.mjs';

const packageSource = /^packages\/(core|lab|charts|richtext|vega)\/src\//u;
const toolchain = /^(?:scripts\/swizzle\/|scripts\/release\/(?:plan-swizzle-proof|verify-swizzle-evidence)\.mjs$|packages\/(?:core|lab|charts|richtext|vega)\/(?:package\.json|vite\.config\.[cm]?[jt]s|tsconfig\.json)$|\.github\/workflows\/swizzle-proof\.yml$|apps\/playground\/public\/template-assets\/Nature-1\.mp4$|(?:package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|tsconfig\.base\.json)$)/u;
const localFixture = /(?:^|\/)(?:__tests__|__snapshots__|__fixtures__)\/|\.(?:test|spec|stories|fixtures|doc)\.[^/]+$|\.mdx?$/u;
const codeFile = /\.[cm]?[jt]sx?$/u;

function normalizedPaths(paths) {
  if (!Array.isArray(paths)) throw new Error('Expected a JSON array of changed workspace paths.');
  return [...new Set(paths.map(path => {
    if (typeof path !== 'string' || !path || path.startsWith('/') || path.includes('\\') ||
        path.includes('\0') || path.split('/').some(part => !part || part === '..' || part === '.')) {
      throw new Error(`Invalid changed workspace path: ${JSON.stringify(path)}`);
    }
    return path;
  }))];
}

function packageNameOf(specifier) {
  const match = /^@syntrofic\/(core|lab|charts|richtext|vega)(?:\/|$)/u.exec(specifier);
  return match?.[1];
}

/** Resolve public name origins so a named import does not depend on every export in a barrel. */
function sourceReader(root) {
  const manifests = new Map();
  const syntax = new Map();
  const origins = new Map();

  function readModule(file) {
    if (!syntax.has(file)) {
      const text = readFileSync(file, 'utf8');
      const imports = references(text, file);
      const ast = codeFile.test(file) ? ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true) : null;
      syntax.set(file, {imports, ast});
    }
    return syntax.get(file);
  }

  function publicEntry(specifier) {
    const short = packageNameOf(specifier);
    if (!short) return undefined;
    if (!manifests.has(short)) {
      const directory = join(root, 'packages', short);
      const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
      const exports = workspaceExports(directory, manifest);
      // Swizzle copies non-StyleX internal modules and keeps exported StyleX
      // modules external; either way their source participates in impact tracing.
      manifests.set(short, exports.fileByExport ?? exports.fileByPublic);
    }
    return manifests.get(short).get(specifier);
  }

  function localOrPublic(file, specifier) {
    return specifier.startsWith('.') ? resolveLocal(file, specifier) : publicEntry(specifier);
  }

  function exportedHere(node, name) {
    if (!node.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) return false;
    if (name === 'default' && node.modifiers.some(modifier => modifier.kind === ts.SyntaxKind.DefaultKeyword)) return true;
    if (node.name?.text === name) return true;
    return ts.isVariableStatement(node) && node.declarationList.declarations.some(item => item.name.text === name);
  }

  function findOrigin(file, name, stack = new Set()) {
    const key = `${file}\0${name}`;
    if (origins.has(key)) return origins.get(key);
    if (stack.has(key)) return null;
    if (file.endsWith('.vue')) return name === 'default' ? [file] : null;
    const nextStack = new Set(stack).add(key);
    const {ast, imports} = readModule(file);
    if (!ast) return null;

    function search() {
      const starExports = [];
      for (const node of ast.statements) {
        if (exportedHere(node, name)) return [file];
        if (ts.isExportAssignment(node) && name === 'default') return [file];
        if (!ts.isExportDeclaration(node)) continue;
        const specifier = node.moduleSpecifier?.text;
        if (!node.exportClause && specifier) starExports.push(specifier);
        if (!node.exportClause || !ts.isNamedExports(node.exportClause)) continue;
        const binding = node.exportClause.elements.find(item => item.name.text === name);
        if (!binding) continue;
        const original = (binding.propertyName ?? binding.name).text;
        if (specifier) {
          const resolved = localOrPublic(file, specifier);
          const origin = resolved && findOrigin(resolved, original, nextStack);
          return origin ? [file, ...origin] : null;
        }
        const imported = imports.find(ref => ref.bindings?.some(item => item.local === original));
        if (!imported) return [file];
        const importedName = imported.bindings.find(item => item.local === original).name;
        const resolved = localOrPublic(file, imported.specifier);
        const origin = resolved && findOrigin(resolved, importedName, nextStack);
        return origin ? [file, ...origin] : null;
      }
      if (name === 'default') return null;
      for (const specifier of starExports) {
        const resolved = localOrPublic(file, specifier);
        const origin = resolved && findOrigin(resolved, name, nextStack);
        if (origin) return [file, ...origin];
      }
      return null;
    }

    const origin = search();
    if (origin) origins.set(key, origin);
    return origin;
  }

  function trace(plan) {
    const seen = new Set(plan.sourceFiles);
    const scanned = new Set(plan.sourceFiles);
    const unresolvedPackages = new Set();

    function follow(file, names, knownOrigin) {
      file = realpathSync(file);
      if (!isWithin(root, file)) throw new Error(`Swizzle proof dependency is outside the workspace: ${file}`);
      seen.add(file);
      const locations = knownOrigin ? [[file, knownOrigin]] : names?.map(name => findOrigin(file, name));
      if (locations?.length && locations.every(Boolean)) {
        for (const path of locations) {
          for (const intermediate of path) seen.add(intermediate);
          scan(path.at(-1));
        }
      } else scan(file);
    }

    function followPublic(specifier, names, origin) {
      const entry = publicEntry(specifier);
      if (entry) follow(entry, names, origin);
      else if (packageNameOf(specifier)) unresolvedPackages.add(packageNameOf(specifier));
    }

    function scan(file) {
      if (scanned.has(file)) return;
      scanned.add(file);
      for (const ref of readModule(file).imports) {
        const specifier = ref.specifier.split(/[?#]/u, 1)[0];
        if (!specifier) continue;
        const names = ref.bindings?.map(item => item.name);
        if (ref.asset || specifier.startsWith('.')) {
          const dependency = resolveLocal(file, specifier);
          if (!dependency) throw new Error(`Unresolved Swizzle proof source ${specifier} from ${file}`);
          follow(dependency, names);
        } else {
          followPublic(specifier, names);
        }
      }
    }

    for (const {specifier, names, origin} of plan.publicImports) followPublic(specifier, names, origin);
    return {seen, unresolvedPackages};
  }

  return trace;
}

export function selectVueSwizzleScope(root, paths) {
  const workspace = realpathSync(root);
  const changed = normalizedPaths(paths);
  const tool = changed.find(path => toolchain.test(path) || path.startsWith('packages/cli/src/'));
  if (tool) return {mode: 'all', reason: `${tool} changes the Vue Swizzle toolchain`};
  const relevant = changed.filter(path => packageSource.test(path) && !localFixture.test(path));
  if (!relevant.length) return {mode: 'none', reason: 'No shipped workspace source changes', targets: []};
  const removed = relevant.find(path => !statSync(join(workspace, path), {throwIfNoEntry: false}));
  if (removed) return {mode: 'all', reason: `${removed} may have been a dependency before removal`};

  const changes = new Set(relevant.map(path => join(workspace, path)));
  const changedPackages = new Set(relevant.map(path => packageSource.exec(path)[1]));
  const trace = sourceReader(workspace);
  const cache = new Map();
  const targets = [];
  const conservative = [];
  for (const entry of listVueSwizzleTargets(workspace)) {
    const key = `${entry.packageName.split('/')[1]}__${entry.component}`;
    try {
      const {seen, unresolvedPackages} = trace(planVueSwizzle(workspace, entry, cache));
      if ([...changes].some(file => seen.has(file))) targets.push(key);
      else if ([...changedPackages].some(name => unresolvedPackages.has(name))) {
        targets.push(key);
        conservative.push({key, reason: 'A changed package has a non-source public export'});
      }
    } catch (error) {
      targets.push(key);
      conservative.push({key, reason: error.message.replaceAll(workspace + sep, '')});
    }
  }
  return {mode: targets.length === 0 ? 'none' : 'affected', reason: `${changes.size} changed shipped source files`, targets, conservative};
}
