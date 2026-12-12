// Copyright (c) Meta Platforms, Inc. and affiliates.

import {readFileSync, readdirSync, realpathSync, statSync} from 'node:fs';
import {createRequire, isBuiltin} from 'node:module';
import {dirname, extname, join, relative, resolve, sep} from 'node:path';
import ts from 'typescript';
import {isWithin, rewriteImports} from '../../packages/cli/src/swizzle.mjs';
export {isWithin};

const {parse} = createRequire(import.meta.url)('vue/compiler-sfc');
const codeFile = /\.[cm]?[jt]sx?$/u;
const extensions = ['.ts', '.tsx', '.vue', '.mjs', '.js', '.json'];
const isFile = name => statSync(name, {throwIfNoEntry: false})?.isFile() === true;
const posix = path => path.split(sep).join('/');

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
  return ['source', 'development', 'default', 'import', 'types'].flatMap(condition => sourceTargets(definition[condition]));
}

export function workspaceExports(packageRoot, manifest) {
  const publicByFile = new Map();
  const fileByPublic = new Map();
  // `./internal/*` is executable package surface for integration packages, but it
  // is not public component API. Keep it apart so a swizzle copy carries those
  // modules instead of importing them as if they were public.
  const fileByExport = new Map();
  const explicit = new Set(Object.keys(manifest.exports).filter(key => !key.includes('*')));
  const internal = key => key === './internal' || key.startsWith('./internal/');
  function register(key, path) {
    if (!path.startsWith('./src/')) return false;
    const candidate = resolve(packageRoot, path);
    if (!isWithin(join(packageRoot, 'src'), candidate) || !isFile(candidate)) return false;
    const file = realpathSync(candidate);
    if (!isWithin(packageRoot, file)) return false;
    const specifier = key === '.' ? manifest.name : `${manifest.name}/${key.slice(2)}`;
    fileByExport.set(specifier, file);
    if (internal(key)) return true;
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
        if (!name || explicit.has(publicKey) || fileByExport.has(`${manifest.name}/${publicKey.slice(2)}`)) continue;
        register(publicKey, parent + candidate + (nested ?? ''));
      }
    }
  }
  return {publicByFile, fileByPublic, fileByExport};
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

const stylexFile = /\.stylex\.[cm]?[jt]sx?$/u;

/** A read-only graph of the Vue family entry and the local source it needs. */
export function planVueSwizzle(root, target, cache = new Map()) {
  const entry = realpathSync(target.source);
  const workspace = realpathSync(root);
  const {folder, manifest} = findOwner(workspace, entry, target.sourcePackageName ?? target.packageName);
  const sourceRoot = join(folder, 'src');
  const files = new Map();
  const dependencies = new Map();
  const publicImports = [];
  const sources = new Map();

  function makeContext(packageFolder, packageManifest) {
    if (!cache.has(packageFolder)) cache.set(packageFolder, {
      folder: packageFolder,
      manifest: packageManifest,
      ...workspaceExports(packageFolder, packageManifest),
      aliasesByFile: null,
      inputs: new Map(),
    });
    return cache.get(packageFolder);
  }

  const owner = makeContext(folder, manifest);
  const contexts = new Map([[manifest.name, owner]]);

  function contextForPackage(name) {
    if (!name?.startsWith('@syntrofic/')) return null;
    if (contexts.has(name)) return contexts.get(name);
    const short = name.slice('@syntrofic/'.length);
    if (!/^[a-z][a-z0-9-]*$/u.test(short)) return null;
    const packageFolder = join(workspace, 'packages', short);
    const manifestFile = join(packageFolder, 'package.json');
    if (!isFile(manifestFile)) return null;
    const packageManifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
    if (packageManifest.name !== name) return null;
    const realFolder = realpathSync(packageFolder);
    const context = makeContext(realFolder, packageManifest);
    contexts.set(name, context);
    return context;
  }

  function contextOfFile(file) {
    for (const context of contexts.values()) {
      if (isWithin(context.folder, file)) return context;
    }
    return null;
  }

  function aliasesFor(context) {
    if (!context.aliasesByFile) context.aliasesByFile = exportedAliases(context.publicByFile);
    return context.aliasesByFile;
  }

  function versionsFor(context) {
    return {...context.manifest.devDependencies, ...context.manifest.dependencies, ...context.manifest.peerDependencies};
  }

  const ownerComponentFile = dirname(entry) === sourceRoot
    ? file => file === entry
    : file => isWithin(dirname(entry), file);
  const isComponentFile = file => contextOfFile(file) === owner && ownerComponentFile(file);

  function outputPath(file) {
    const context = contextOfFile(file);
    if (!context) throw new Error(`Swizzle source escapes its workspace packages: ${file}`);
    const path = posix(relative(context.folder, file));
    return context === owner ? path : `${context.manifest.name.slice('@syntrofic/'.length)}/${path}`;
  }

  function rememberDependency(specifier, ref, origin, importer = owner) {
    if (specifier.startsWith('#') || isBuiltin(specifier)) return;
    const name = packageOf(specifier);
    if (!name) return;
    const versions = versionsFor(importer);
    const range = versions[name];
    let dependencyVersion = range ?? '*';
    if (range?.startsWith('workspace:')) {
      const short = /^@syntrofic\/([a-z-]+)$/u.exec(name)?.[1];
      const path = short && join(workspace, 'packages', short, 'package.json');
      const version = path && isFile(path) ? JSON.parse(readFileSync(path, 'utf8')).version : null;
      const operator = range.slice('workspace:'.length);
      dependencyVersion = operator === '*' ? version ?? '*' :
        operator === '^' || operator === '~' ? version ? operator + version : '*' : operator;
    }
    const next = name === importer.manifest.name ? importer.manifest.version : dependencyVersion;
    if (!dependencies.has(name) || dependencies.get(name) === '*') dependencies.set(name, next);
    if (name.startsWith('@syntrofic/')) {
      publicImports.push({specifier, names: ref.bindings?.map(binding => binding.name), origin});
    }
  }

  function internalTarget(specifier) {
    const name = packageOf(specifier);
    if (!name?.startsWith('@syntrofic/')) return null;
    const subpath = specifier.slice(name.length + 1);
    if (!/^internal(?:\/|$)/u.test(subpath)) return null;
    const context = contextForPackage(name);
    const target = context?.fileByExport.get(specifier);
    return target ? {context, target} : null;
  }

  function visit(file) {
    const importer = contextOfFile(file);
    if (!importer || file === join(importer.folder, 'package.json')) {
      throw new Error(`Swizzle source escapes its package: ${file}`);
    }
    if (files.has(file)) return;
    if (!importer.inputs.has(file)) {
      const bytes = readFileSync(file);
      importer.inputs.set(file, {bytes, refs: references(bytes.toString('utf8'), file)});
    }
    const {bytes, refs} = importer.inputs.get(file);
    files.set(file, bytes);
    const edits = [];
    for (const ref of refs) {
      const [specifier] = ref.specifier.split(/[?#]/u, 1);
      const suffix = ref.specifier.slice(specifier.length);
      if (!specifier) continue;
      let dependency;
      let carriedBareImport = false;
      if (specifier.startsWith('.') || ref.asset) {
        dependency = resolveLocal(file, specifier);
        if (!dependency) throw new Error(`Cannot resolve ${ref.specifier} from ${posix(relative(importer.folder, file))}.`);
      } else {
        const internal = internalTarget(specifier);
        if (!internal || stylexFile.test(internal.target)) {
          // Public package imports stay external. So does an exported StyleX
          // internal module: its module path is the style identity shared with
          // the package. Non-StyleX internal modules are carried below.
          rememberDependency(specifier, ref, undefined, importer);
          continue;
        }
        dependency = internal.target;
        carriedBareImport = true;
      }
      dependency = realpathSync(dependency);
      const dependencyContext = contextOfFile(dependency);
      if (!dependencyContext || dependency === join(dependencyContext.folder, 'package.json')) {
        throw new Error(`Swizzle source escapes its package: ${dependency}`);
      }
      const sharedReorder = dependencyContext.manifest.name === '@syntrofic/core' &&
        (dependency === dependencyContext.fileByExport.get('@syntrofic/core/internal/reorder') ||
          /^src\/reorderable\//u.test(posix(relative(dependencyContext.folder, dependency))));
      if (!ref.asset && sharedReorder) {
        const shared = '@syntrofic/core/internal/reorder';
        rememberDependency(shared, ref, undefined, importer);
        if (specifier !== shared) edits.push({...ref, replacement: shared});
        continue;
      }
      if (!ref.asset && !suffix && !isComponentFile(dependency)) {
        const asPublic = dependencyContext.publicByFile.get(dependency);
        const rewrite = asPublic ? {start: ref.start, end: ref.end, replacement: asPublic, specifier: asPublic}
          : publicImport(aliasesFor(dependencyContext).get(dependency), ref);
        if (rewrite) {
          rememberDependency(rewrite.specifier, ref, asPublic ? undefined : dependency, importer);
          edits.push(rewrite);
          continue;
        }
      }
      visit(dependency);
      // Paths mirrored inside one package already work in the output tree. A
      // carried bare internal import, or a path crossing a package boundary,
      // needs the output-relative specifier because the other package lives
      // under its own top-level folder in the copy.
      if (carriedBareImport || importer !== dependencyContext) {
        const outputSpecifier = relativeSpecifier(outputPath(file), outputPath(dependency));
        const replacement = ref.asset ? outputSpecifier : outputSpecifier.replace(codeFile, '');
        edits.push({...ref, replacement: replacement + suffix});
      }
    }
    const changes = edits.sort((a, b) => b.start - a.start)
      .map(({start, end, replacement}) => ({start, end, replacement}));
    files.set(file, rewriteImports(bytes, changes));
    sources.set(outputPath(file), {path: posix(relative(join(workspace, 'packages'), file)), edits: changes});
  }

  visit(entry);
  const publicEntry = relativeSpecifier(join(folder, 'index.ts'), entry).replace(codeFile, '');
  const barrel = entry.endsWith('.vue')
    ? `export {default as ${target.component}} from '${publicEntry}';\n`
    : `export * from '${publicEntry}';\n`;
  const output = new Map();
  for (const [file, bytes] of files) {
    const path = outputPath(file);
    if (output.has(path)) throw new Error(`Swizzle output path collision: ${path}`);
    output.set(path, bytes);
  }
  output.set('index.ts', Buffer.from(barrel));
  return {files: output, sources, sourceFiles: [...files.keys()], publicImports,
    dependencies: Object.fromEntries([...dependencies].sort(([a], [b]) => a.localeCompare(b))), version: manifest.version};
}
