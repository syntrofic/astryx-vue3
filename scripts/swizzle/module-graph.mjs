// Copyright (c) Meta Platforms, Inc. and affiliates.

import {readFileSync, readdirSync, realpathSync, statSync} from 'node:fs';
import {createRequire, isBuiltin} from 'node:module';
import {dirname, extname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import ts from 'typescript';

const {parse} = createRequire(import.meta.url)('vue/compiler-sfc');
const codeFile = /\.[cm]?[jt]sx?$/u;
const extensions = ['.ts', '.tsx', '.vue', '.mjs', '.js', '.json'];
const isFile = name => statSync(name, {throwIfNoEntry: false})?.isFile() === true;
const posix = path => path.split(sep).join('/');

export function isWithin(parent, child) {
  const rel = relative(parent, child);
  return rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
}

function relativeSpecifier(from, to) {
  const rel = posix(relative(dirname(from), to));
  return rel.startsWith('.') ? rel : `./${rel}`;
}

export function resolveLocal(from, specifier) {
  const target = resolve(dirname(from), specifier);
  const stem = target.replace(/\.[cm]?js$/u, '');
  return [target, ...extensions.map(ext => stem + ext),
    ...extensions.map(ext => join(target, `index${ext}`))].find(isFile);
}

function sourceTargets(definition) {
  if (typeof definition === 'string') return [definition];
  if (Array.isArray(definition)) return definition.flatMap(sourceTargets);
  if (definition == null || typeof definition !== 'object') return [];
  return ['source', 'default', 'import', 'types'].flatMap(condition => sourceTargets(definition[condition]));
}

export function workspaceExports(packageRoot, manifest) {
  const publicByFile = new Map();
  const fileByPublic = new Map();
  const explicit = new Set(Object.keys(manifest.exports).filter(key => !key.includes('*')));
  function register(key, path) {
    if (!path.startsWith('./src/')) return false;
    const candidate = resolve(packageRoot, path);
    if (!isWithin(join(packageRoot, 'src'), candidate) || !isFile(candidate)) return false;
    const file = realpathSync(candidate);
    if (!isWithin(packageRoot, file)) return false;
    const specifier = key === '.' ? manifest.name : `${manifest.name}/${key.slice(2)}`;
    fileByPublic.set(specifier, file);
    if (!publicByFile.has(file)) publicByFile.set(file, specifier);
    return true;
  }

  for (const [key, definition] of Object.entries(manifest.exports)) {
    const targets = sourceTargets(definition);
    if (!key.includes('*')) {
      targets.some(path => register(key, path));
      continue;
    }
    // Match the workspace's component and generated-locale exports to files.
    for (const path of targets) {
      const wildcard = /^(.*\/)([^/]*?)\*([^/]*)(\/.*)?$/u.exec(path);
      if (!wildcard || !path.startsWith('./src/')) continue;
      const [, parent, prefix, suffix, nested] = wildcard;
      const folder = resolve(packageRoot, parent);
      if (!statSync(folder, {throwIfNoEntry: false})?.isDirectory()) continue;
      for (const candidate of readdirSync(folder)) {
        if (!candidate.startsWith(prefix) || !candidate.endsWith(suffix)) continue;
        const name = candidate.slice(prefix.length, suffix ? -suffix.length : undefined);
        const publicKey = key.replace('*', name);
        if (!name || explicit.has(publicKey) || fileByPublic.has(`${manifest.name}/${publicKey.slice(2)}`)) continue;
        register(publicKey, parent + candidate + (nested ?? ''));
      }
    }
  }
  return {publicByFile, fileByPublic};
}

function exportedAliases(publicByFile) {
  const files = new Map();
  for (const [entry, specifier] of publicByFile) {
    if (!codeFile.test(entry)) continue;
    const ast = ts.createSourceFile(entry, readFileSync(entry, 'utf8'), ts.ScriptTarget.Latest, true);
    for (const node of ast.statements) {
      if (!ts.isExportDeclaration(node) || !node.exportClause || !ts.isNamedExports(node.exportClause) ||
          !node.moduleSpecifier || !ts.isStringLiteralLike(node.moduleSpecifier) || !node.moduleSpecifier.text.startsWith('.')) continue;
      const file = resolveLocal(entry, node.moduleSpecifier.text);
      if (!file) continue;
      let entries = files.get(file);
      if (!entries) files.set(file, entries = new Map());
      let bindings = entries.get(specifier);
      if (!bindings) entries.set(specifier, bindings = new Map());
      for (const binding of node.exportClause.elements) {
        const name = (binding.propertyName ?? binding.name).text;
        const typeOnly = node.isTypeOnly || binding.isTypeOnly;
        if (!bindings.has(name) || !typeOnly) bindings.set(name, {exported: binding.name.text, typeOnly});
      }
    }
  }
  return files;
}

function importBindings(node, ast, offset) {
  const clause = node.importClause;
  if (!clause || node.attributes || clause.namedBindings && !ts.isNamedImports(clause.namedBindings)) return {};
  const bindings = [];
  if (clause.name) bindings.push({name: 'default', local: clause.name.text, typeOnly: clause.isTypeOnly});
  for (const element of clause.namedBindings?.elements ?? []) {
    bindings.push({name: (element.propertyName ?? element.name).text, local: element.name.text,
      typeOnly: clause.isTypeOnly || element.isTypeOnly});
  }
  return bindings.length ? {bindings, typeOnly: clause.isTypeOnly, statementStart: offset + node.getStart(ast), statementEnd: offset + node.end} : {};
}

function publicImport(entries, ref) {
  if (!entries || !ref.bindings) return undefined;
  for (const [specifier, exports] of entries) {
    if (!ref.bindings.every(binding => {
      const external = exports.get(binding.name);
      return external && (binding.typeOnly || !external.typeOnly);
    })) continue;
    const names = ref.bindings.map(binding => {
      const {exported} = exports.get(binding.name);
      const prefix = !ref.typeOnly && binding.typeOnly ? 'type ' : '';
      return `${prefix}${exported}${exported === binding.local ? '' : ` as ${binding.local}`}`;
    });
    return {specifier, start: ref.statementStart, end: ref.statementEnd,
      replacement: `import ${ref.typeOnly ? 'type ' : ''}{${names.join(', ')}} from ${JSON.stringify(specifier)};`};
  }
}

function scriptReferences(source, filename, offset, refs) {
  const kind = /\.[jt]sx$/u.test(filename) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const ast = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, kind);
  if (ast.parseDiagnostics.length > 0) throw new Error(`Unable to parse Swizzle source ${filename}`);

  function add(token, options = {}) {
    if (!token || !ts.isStringLiteralLike(token)) return;
    refs.push({specifier: token.text, start: offset + token.getStart(ast) + 1, end: offset + token.end - 1, ...options});
  }

  function visit(node) {
    if (ts.isImportDeclaration(node)) add(node.moduleSpecifier, importBindings(node, ast, offset));
    else if (ts.isExportDeclaration(node)) add(node.moduleSpecifier);
    else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) add(node.argument.literal);
    else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      add(node.moduleReference.expression);
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [argument] = node.arguments;
      if (!argument || !ts.isStringLiteralLike(argument)) {
        throw new Error(`A dynamic import in ${filename} needs an explicit Swizzle source path.`);
      }
      add(argument);
    } else if (ts.isNewExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'URL' &&
        node.arguments?.[1]?.getText(ast) === 'import.meta.url') {
      add(node.arguments[0], {asset: true});
    } else if (ts.isCallExpression(node) && node.expression.getText(ast) === 'import.meta.glob') {
      throw new Error(`A Vite glob in ${filename} needs an explicit Swizzle source path.`);
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
}

function cssReferences(source, offset, refs) {
  // Keep asset/function and quoted import paths in their original CSS context.
  const pattern = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))\s*\)|@import\s+(?:"([^"]*)"|'([^']*)')/giu;
  for (const match of source.matchAll(pattern)) {
    const specifier = match.slice(1).find(value => value != null);
    if (!specifier || specifier.startsWith('#') || specifier.startsWith('/') || /^[a-z][a-z\d+.-]*:/iu.test(specifier)) continue;
    const contentStart = match[0].search(/[('"]/u) + 1;
    const start = offset + match.index + contentStart + match[0].slice(contentStart).indexOf(specifier);
    refs.push({specifier, start, end: start + specifier.length, asset: true});
  }
}

function vueReferences(code, file, refs) {
  const {descriptor, errors} = parse(code, {filename: file});
  if (errors.length > 0) throw new Error(`Unable to parse Swizzle source ${file}: ${errors.join('\n')}`);
  for (const block of [descriptor.script, descriptor.scriptSetup, descriptor.template, ...descriptor.styles]) {
    if (!block) continue;
    if (block.src) {
      const blockStart = code.lastIndexOf(`<${block.type}`, block.loc.start.offset);
      const declaration = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/u.exec(code.slice(blockStart, block.loc.start.offset));
      if (!declaration) throw new Error(`Unsupported external ${block.type} in ${file}.`);
      const specifier = declaration[1] ?? declaration[2];
      const start = blockStart + declaration.index + declaration[0].length - specifier.length - 1;
      refs.push({specifier, start, end: start + specifier.length, asset: true});
    }
    if (block.type === 'script') {
      scriptReferences(block.content, `${file}.${block.lang ?? 'js'}`, block.loc.start.offset, refs);
    } else if (block.type === 'style') {
      cssReferences(block.content, block.loc.start.offset, refs);
    }
  }
}

export function references(code, file) {
  const refs = [];
  if (codeFile.test(file)) scriptReferences(code, file, 0, refs);
  else if (file.endsWith('.vue')) vueReferences(code, file, refs);
  else if (file.endsWith('.css')) cssReferences(code, 0, refs);
  return refs;
}

function findOwner(root, source, name) {
  for (let folder = dirname(source); isWithin(root, folder); folder = dirname(folder)) {
    const file = join(folder, 'package.json');
    if (isFile(file)) {
      const manifest = JSON.parse(readFileSync(file, 'utf8'));
      if (manifest.name === name) return {folder, manifest};
    }
    if (folder === root || dirname(folder) === folder) break;
  }
  throw new Error(`Unable to locate ${name}'s manifest for ${source}.`);
}

function packageOf(specifier) {
  const [first, second] = specifier.split('/');
  return first?.startsWith('@') ? `${first}/${second}` : first;
}

/** A read-only graph of the Vue family entry and the local source it needs. */
export function planVueSwizzle(root, target) {
  const entry = realpathSync(target.source);
  const {folder, manifest} = findOwner(realpathSync(root), entry, target.packageName);
  const {publicByFile, fileByPublic} = workspaceExports(folder, manifest);
  const aliasesByFile = exportedAliases(publicByFile);
  const sourceRoot = join(folder, 'src');
  const isComponentFile = dirname(entry) === sourceRoot
    ? file => file === entry
    : file => isWithin(dirname(entry), file);
  const files = new Map();
  const dependencies = new Map();
  const publicImports = [];
  const versions = {...manifest.devDependencies, ...manifest.dependencies, ...manifest.peerDependencies};

  function rememberDependency(specifier, ref, origin) {
    if (specifier.startsWith('#') || isBuiltin(specifier)) return;
    const name = packageOf(specifier);
    if (!name) return;
    if (!dependencies.has(name)) {
      const range = versions[name];
      let dependencyVersion = range ?? '*';
      if (range?.startsWith('workspace:')) {
        const short = /^@syntrofic\/([a-z-]+)$/u.exec(name)?.[1];
        const path = short && join(root, 'packages', short, 'package.json');
        const version = path && isFile(path) ? JSON.parse(readFileSync(path, 'utf8')).version : null;
        const operator = range.slice('workspace:'.length);
        dependencyVersion = operator === '*' ? version ?? '*' :
          operator === '^' || operator === '~' ? version ? operator + version : '*' : operator;
      }
      dependencies.set(name, name === manifest.name ? manifest.version : dependencyVersion);
    }
    if (name.startsWith('@syntrofic/')) {
      publicImports.push({specifier, names: ref.bindings?.map(binding => binding.name), origin});
    }
  }

  function visit(file) {
    if (!isWithin(folder, file) || file === join(folder, 'package.json')) {
      throw new Error(`Swizzle source escapes its package: ${file}`);
    }
    if (files.has(file)) return;
    const bytes = readFileSync(file);
    files.set(file, bytes);
    const code = bytes.toString('utf8');
    const edits = [];
    for (const ref of references(code, file)) {
      const [specifier] = ref.specifier.split(/[?#]/u, 1);
      const suffix = ref.specifier.slice(specifier.length);
      if (!specifier) continue;
      let dependency;
      if (specifier.startsWith('.') || ref.asset) {
        dependency = resolveLocal(file, specifier);
        if (!dependency) throw new Error(`Cannot resolve ${ref.specifier} from ${posix(relative(folder, file))}.`);
      } else {
        dependency = fileByPublic.get(specifier);
        if (!dependency || !isComponentFile(dependency)) {
          rememberDependency(specifier, ref);
          continue;
        }
      }
      dependency = realpathSync(dependency);
      if (!isWithin(folder, dependency)) throw new Error(`Swizzle source escapes its package: ${dependency}`);
      if (!ref.asset && !suffix && !isComponentFile(dependency)) {
        const asPublic = publicByFile.get(dependency);
        const rewrite = asPublic ? {start: ref.start, end: ref.end, replacement: asPublic, specifier: asPublic}
          : publicImport(aliasesByFile.get(dependency), ref);
        if (rewrite) {
          rememberDependency(rewrite.specifier, ref, asPublic ? undefined : dependency);
          edits.push(rewrite);
          continue;
        }
      }
      visit(dependency);
      // Relative asset and module paths already work in the mirrored tree.
      if (!ref.asset && !specifier.startsWith('.')) {
        edits.push({...ref, replacement: relativeSpecifier(file, dependency) + suffix});
      }
    }
    if (edits.length > 0) {
      let rewritten = code;
      for (const {start, end, replacement} of edits.sort((a, b) => b.start - a.start)) {
        rewritten = rewritten.slice(0, start) + replacement + rewritten.slice(end);
      }
      files.set(file, Buffer.from(rewritten));
    }
  }

  visit(entry);
  const publicEntry = relativeSpecifier(join(folder, 'index.ts'), entry).replace(codeFile, '');
  const barrel = entry.endsWith('.vue')
    ? `export {default as ${target.component}} from '${publicEntry}';\n`
    : `export * from '${publicEntry}';\n`;
  const sources = new Map([...files].map(([file, bytes]) => [posix(relative(folder, file)), bytes]));
  sources.set('index.ts', Buffer.from(barrel));
  return {files: sources, sourceFiles: [...files.keys()], publicImports,
    dependencies: Object.fromEntries([...dependencies].sort(([a], [b]) => a.localeCompare(b))), version: manifest.version};
}
