import {readFileSync, statSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, extname, relative, resolve} from 'node:path';
import ts from 'typescript';
import {parse} from 'vue/compiler-sfc';

const extensions = ['.ts', '.tsx', '.mts', '.vue', '.js', '.mjs', '.css', '.json'];
const stylesheets = /@import\s+(?:url\(\s*)?(['"])(.*?)\1/gu;
const isFile = file => statSync(file, {throwIfNoEntry: false})?.isFile() === true;

export function createSourceDependencies(root) {
  const factsByFile = new Map();
  const resolvedByFile = new Map();

  function resolveImport(file, specifier) {
    const id = specifier.replace(/\?.*$/u, '');
    if (id.startsWith('.')) {
      const target = resolve(dirname(file), id);
      const stem = target.replace(/\.[cm]?js$/u, '');
      return [target, ...extensions.map(extension => stem + extension), resolve(target, 'index.ts')].find(isFile);
    }
    if (!id.startsWith('@syntrofic/')) return;
    try {
      return createRequire(file).resolve(id);
    } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND' && error.code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED') throw error;
    }
  }

  function resolvedImport(file, specifier) {
    let resolved = resolvedByFile.get(file);
    if (!resolved) resolvedByFile.set(file, resolved = new Map());
    if (!resolved.has(specifier)) resolved.set(specifier, resolveImport(file, specifier));
    return resolved.get(specifier);
  }

  function factsFor(file) {
    if (factsByFile.has(file)) return factsByFile.get(file);
    const imports = [];
    const named = new Map();
    const stars = [];
    const facts = {imports, named, stars};
    factsByFile.set(file, facts);
    if (!isFile(file)) return facts;
    const extension = extname(file);
    if (!extensions.includes(extension) || extension === '.json') return facts;
    const source = readFileSync(file, 'utf8');
    function collectStyles(content) {
      for (const match of content.matchAll(stylesheets)) imports.push([match[2]]);
    }
    if (extension === '.css') {
      collectStyles(source);
      return facts;
    }
    let scripts = [source];
    if (extension === '.vue') {
      const {descriptor} = parse(source, {filename: file});
      scripts = [descriptor.script, descriptor.scriptSetup].flatMap(block => {
        if (block?.src) imports.push([block.src]);
        return block?.content ? [block.content] : [];
      });
      if (descriptor.template?.src) imports.push([descriptor.template.src]);
      for (const style of descriptor.styles) {
        if (style.src) imports.push([style.src]);
        collectStyles(style.content);
      }
    }
    for (const script of scripts) {
      const tree = ts.createSourceFile(file, script, ts.ScriptTarget.Latest, true,
        extension === '.tsx' ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      function visit(node) {
        if (ts.isImportDeclaration(node) && ts.isStringLiteralLike(node.moduleSpecifier)) {
          const {importClause: clause} = node;
          const specifier = node.moduleSpecifier.text;
          if (clause?.isTypeOnly) return;
          if (clause?.name) imports.push([specifier, 'default']);
          const bindings = clause?.namedBindings;
          if (!clause || bindings && ts.isNamespaceImport(bindings)) imports.push([specifier]);
          if (bindings && ts.isNamedImports(bindings)) {
            for (const binding of bindings.elements) {
              if (!binding.isTypeOnly) imports.push([specifier, (binding.propertyName ?? binding.name).text]);
            }
          }
          return;
        }
        if (ts.isExportDeclaration(node) && !node.isTypeOnly && node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) {
          const specifier = node.moduleSpecifier.text;
          if (!node.exportClause) stars.push(specifier);
          else if (ts.isNamespaceExport(node.exportClause)) named.set(node.exportClause.name.text, [specifier]);
          else for (const binding of node.exportClause.elements) {
            if (!binding.isTypeOnly) named.set(binding.name.text, [specifier, (binding.propertyName ?? binding.name).text]);
          }
          return;
        }
        if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
          const target = node.arguments[0];
          if (target && ts.isStringLiteralLike(target)) imports.push([target.text]);
        }
        ts.forEachChild(node, visit);
      }
      visit(tree);
    }
    return facts;
  }

  function dependenciesOf(entry) {
    const files = new Set();
    const visited = new Set();
    function visit(file, binding) {
      const name = relative(root, file).replaceAll('\\', '/');
      if (name.startsWith('../') || name.startsWith('node_modules/')) return;
      const key = `${file}\0${binding ?? ''}`;
      if (visited.has(key)) return;
      visited.add(key);
      files.add(name);
      const {imports, named, stars} = factsFor(file);
      function follow([specifier, nextBinding]) {
        const target = resolvedImport(file, specifier);
        if (target) visit(target, nextBinding);
      }
      imports.forEach(follow);
      if (binding && named.has(binding)) follow(named.get(binding));
      else stars.forEach(specifier => follow([specifier, binding]));
      if (!binding) named.forEach(follow);
    }
    visit(resolve(root, entry));
    return files;
  }

  return dependenciesOf;
}
