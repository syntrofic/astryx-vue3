// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue adaptation of Astryx 0.7.17 theme-family registry discovery and module copying.
import {isBuiltin} from 'node:module';
import {readFile, realpath, stat} from 'node:fs/promises';
import {dirname, extname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import {compileScript, compileTemplate, parse as parseSfc} from 'vue/compiler-sfc';

export const themeRegistryFields = ['icons', '__icons', '__iconEntryVariants', 'componentIcons', '__componentIcons', 'indicators'];
const fields = themeRegistryFields;
const extensionOrder = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.json', '.vue'];
const moduleSource = /(?:\.[cm]?[jt]sx?|\.vue)$/i;
const compiledSource = /\.(?:ts|mts|tsx|vue)$/i;
const local = name => name.startsWith('.') || isAbsolute(name) || name.startsWith('file:');
const css = /\.(?:css|scss|sass|less|styl)(?:$|[?#])/i;
const posix = path => path.replaceAll(sep, '/');

function failure(message, cause) {
  return Object.assign(new Error(message, {cause}), {code: 'ERR_THEME_INVALID'});
}

function importPath(directory, file) {
  const path = posix(relative(directory, file));
  return path.startsWith('../') ? path : './' + path;
}

async function existingFile(path) {
  try {
    return (await stat(path)).isFile() ? await realpath(path) : null;
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
    throw error;
  }
}

function parse(source, file) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const error = tree.parseDiagnostics[0];
  if (error) throw failure(`Cannot inspect registry module ${file}: ${ts.flattenDiagnosticMessageText(error.messageText, '\n')}`);
  return tree;
}

function compileVueIcon(source, file) {
  const {descriptor, errors} = parseSfc(source, {filename: file});
  if (errors.length) throw failure(`Cannot parse registry component ${file}: ${errors[0]}`);
  const {script, scriptSetup, template, styles, customBlocks} = descriptor;
  if (styles.length || customBlocks.length || script?.src || scriptSetup?.src || template?.src ||
      template?.lang || [script, scriptSetup].some(block => block?.lang && !['js', 'ts'].includes(block.lang))) {
    throw failure(`Registry component ${file} must use inline HTML and JS/TS without style or custom blocks. Import the component's compiled JavaScript for other Vue SFC features.`);
  }

  try {
    const result = script || scriptSetup
      ? compileScript(descriptor, {id: 'syntrofic-family-icon', genDefaultAs: '__registryComponent'})
      : undefined;
    const scriptContent = result?.content ?? 'const __registryComponent = {};';
    if (!template) return scriptContent + '\nexport default __registryComponent;';
    const render = compileTemplate({
      filename: file,
      id: 'syntrofic-family-icon',
      source: template.content,
      compilerOptions: {bindingMetadata: result?.bindings},
    });
    if (render.errors.length) throw render.errors[0];
    return `${scriptContent}\n${render.code}\n__registryComponent.render = render;\nexport default __registryComponent;`;
  } catch (error) {
    throw failure(`Cannot compile registry component ${file}: ${error instanceof Error ? error.message : error}`, error);
  }
}

function runtimeImport(statement) {
  const clause = statement.importClause;
  const bindings = clause?.namedBindings;
  return !clause?.isTypeOnly && (!bindings || !ts.isNamedImports(bindings) || clause.name ||
    bindings.elements.length === 0 || bindings.elements.some(binding => !binding.isTypeOnly));
}

function moduleDependencies(tree) {
  const found = [];
  function add(node, names = []) {
    if (!node || (!ts.isStringLiteral(node) && !ts.isNoSubstitutionTemplateLiteral(node))) {
      throw failure(`Registry module ${tree.fileName} has a non-static dependency; the family compiler cannot inspect its graph.`);
    }
    if (css.test(node.text)) throw failure(`Theme family registry graph imports CSS: ${node.text} from ${tree.fileName}.`);
    found.push({node, specifier: node.text, names});
  }
  function visit(node) {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)) {
      throw failure(`Registry module ${tree.fileName} contains JSX. Use a Vue render function or import an already compiled JavaScript registry.`);
    }
    if (ts.isImportDeclaration(node) && runtimeImport(node)) {
      const clause = node.importClause;
      const named = clause?.namedBindings;
      const names = clause?.name ? ['default'] : [];
      if (named && ts.isNamedImports(named)) {
        for (const binding of named.elements) {
          if (!binding.isTypeOnly) names.push((binding.propertyName ?? binding.name).text);
        }
      }
      add(node.moduleSpecifier, names);
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && !node.isTypeOnly) {
      const clause = node.exportClause;
      const elements = clause && ts.isNamedExports(clause) ? clause.elements : undefined;
      if (!elements?.length || elements.some(binding => !binding.isTypeOnly)) {
        add(node.moduleSpecifier, elements?.filter(binding => !binding.isTypeOnly)
          .map(binding => (binding.propertyName ?? binding.name).text));
      }
    } else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      ts.isIdentifier(node.expression) && node.expression.text === 'require')) {
      if (compiledSource.test(tree.fileName) && ts.isIdentifier(node.expression)) {
        throw failure(`Registry module ${tree.fileName} uses CommonJS require(). Use an ESM import in TypeScript registry modules.`);
      }
      add(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return found;
}

function unwrap(input) {
  let node = input;
  while (node && (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) ||
    ts.isParenthesizedExpression(node) || ts.isTypeAssertionExpression(node) ||
    ts.isNonNullExpression(node))) node = node.expression;
  return node;
}

function sourceBindings(tree) {
  const constants = new Map();
  const imports = new Map();
  const aliases = new Map();
  for (const node of tree.statements) {
    if (ts.isVariableStatement(node) && (node.declarationList.flags & ts.NodeFlags.Const)) {
      for (const declaration of node.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) constants.set(declaration.name.text, declaration.initializer);
      }
    } else if (ts.isImportDeclaration(node) && runtimeImport(node)) {
      const specifier = node.moduleSpecifier.text;
      const clause = node.importClause;
      if (clause?.name) imports.set(clause.name.text, {specifier, name: 'default'});
      const named = clause?.namedBindings;
      if (named && ts.isNamespaceImport(named)) imports.set(named.name.text, {specifier, name: '*'});
      if (named && ts.isNamedImports(named)) {
        for (const entry of named.elements) {
          if (!entry.isTypeOnly) imports.set(entry.name.text, {specifier, name: (entry.propertyName ?? entry.name).text});
        }
      }
    } else if (ts.isExportDeclaration(node) && !node.moduleSpecifier &&
      node.exportClause && ts.isNamedExports(node.exportClause)) {
      for (const entry of node.exportClause.elements) aliases.set(entry.name.text, (entry.propertyName ?? entry.name).text);
    }
  }
  return {constants, imports, aliases};
}

function sourceInput(tree, exportName) {
  const {constants, imports, aliases} = sourceBindings(tree);
  function dereference(input, seen = new Set()) {
    const node = unwrap(input);
    if (!node || !ts.isIdentifier(node) || !constants.has(node.text) || seen.has(node.text)) return node;
    return dereference(constants.get(node.text), new Set([...seen, node.text]));
  }
  const call = dereference(constants.get(aliases.get(exportName) ?? exportName));
  if (!call || !ts.isCallExpression(call)) return null;
  const callee = unwrap(call.expression);
  if (!ts.isIdentifier(callee) && !ts.isPropertyAccessExpression(callee)) return null;
  const method = ts.isIdentifier(callee) ? imports.get(callee.text)?.name ?? callee.text : callee.name.text;
  if (method !== 'defineTheme') return null;
  const input = dereference(call.arguments[0]);
  if (!input || !ts.isObjectLiteralExpression(input)) return null;

  function entries(object, seen = new Set()) {
    const result = new Map();
    for (const property of object.properties) {
      if (ts.isSpreadAssignment(property)) {
        const spread = dereference(property.expression);
        if (!spread || !ts.isObjectLiteralExpression(spread) || seen.has(spread)) return null;
        const inherited = entries(spread, new Set([...seen, spread]));
        if (!inherited) return null;
        for (const [key, value] of inherited) result.set(key, value);
      } else if ((ts.isPropertyAssignment(property) || ts.isShorthandPropertyAssignment(property)) &&
        (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))) {
        result.set(property.name.text, ts.isPropertyAssignment(property) ? property.initializer : property.name);
      } else return null;
    }
    return result;
  }
  const properties = entries(input, new Set([input]));
  return properties && {constants, imports, properties};
}

function registryExpression(tree, input, root, bindingFor, key, seen = new Set()) {
  const node = unwrap(root);
  const render = child => registryExpression(tree, input, child, bindingFor, key, seen);
  if (!node) return 'undefined';
  if (ts.isIdentifier(node)) {
    const binding = input.imports.get(node.text);
    if (binding) return bindingFor(binding);
    if (input.constants.has(node.text) && !seen.has(node.text)) {
      return registryExpression(tree, input, input.constants.get(node.text), bindingFor, key, new Set([...seen, node.text]));
    }
    if (node.text === 'undefined') return 'undefined';
  } else if (ts.isPropertyAccessExpression(node)) {
    return `(${render(node.expression)})${node.questionDotToken ? '?.' : '.'}${node.name.text}`;
  } else if (ts.isElementAccessExpression(node) && ts.isStringLiteral(node.argumentExpression)) {
    return `(${render(node.expression)})${node.questionDotToken ? '?.' : ''}[${JSON.stringify(node.argumentExpression.text)}]`;
  } else if (ts.isObjectLiteralExpression(node)) {
    const values = node.properties.map(property => {
      if (ts.isSpreadAssignment(property)) return '...' + render(property.expression);
      if (ts.isShorthandPropertyAssignment(property)) return `[${JSON.stringify(property.name.text)}]: ${render(property.name)}`;
      if (ts.isPropertyAssignment(property) && !ts.isComputedPropertyName(property.name)) {
        const name = property.name.text;
        return `[${JSON.stringify(name)}]: ${render(property.initializer)}`;
      }
      throw failure(`Theme ${tree.fileName} cannot carry dynamic "${key}" properties. Export the registry or slot from a separate module and import it.`);
    });
    return '{' + values.join(', ') + '}';
  } else if (ts.isArrayLiteralExpression(node)) {
    return '[' + node.elements.map(element => ts.isSpreadElement(element) ? '...' + render(element.expression) : render(element)).join(', ') + ']';
  } else if (ts.isStringLiteralLike(node) || ts.isNumericLiteral(node) || node.kind === ts.SyntaxKind.TrueKeyword ||
    node.kind === ts.SyntaxKind.FalseKeyword || node.kind === ts.SyntaxKind.NullKeyword ||
    ts.isPrefixUnaryExpression(node) && (node.operator === ts.SyntaxKind.PlusToken || node.operator === ts.SyntaxKind.MinusToken) &&
    ts.isNumericLiteral(node.operand)) {
    return node.getText(tree);
  }
  throw failure(`Theme ${tree.fileName} cannot carry "${key}" from ${node.getText(tree)}. Export the registry or slot from a separate module and import it.`);
}

function sharedField(theme, parent, key) {
  return parent && (theme[key] === parent[key] ||
    key === 'icons' && theme.__icons !== undefined && theme.__icons === parent.__icons ||
    key === 'componentIcons' && theme.__componentIcons !== undefined && theme.__componentIcons === parent.__componentIcons);
}

export function inheritsSameThemeRegistry(theme, parent) {
  return theme.iconVariants === parent.iconVariants && fields.every(key => {
    if (sharedField(theme, parent, key)) return true;
    if (key !== '__iconEntryVariants' || !theme[key] || !parent[key]) return false;
    const entries = Object.entries(theme[key]);
    return entries.length === Object.keys(parent[key]).length &&
      entries.every(([name, variants]) => Object.hasOwn(parent[key], name) && parent[key][name] === variants);
  });
}

// Keep literal glyphs and other data-only entries inline. Vue VNodes and
// executable entries still need their original registry module.
export function serializableThemeRegistry(theme) {
  const visited = new Set();
  function plainData(value) {
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
    if (typeof value === 'number') return Number.isFinite(value) && !Object.is(value, -0);
    if (typeof value !== 'object' || visited.has(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    const array = Array.isArray(value);
    if (array ? prototype !== Array.prototype : prototype !== Object.prototype && prototype !== null) return false;
    if (Object.hasOwn(value, '__v_isVNode')) return false;
    const keys = Reflect.ownKeys(value).filter(key => !array || key !== 'length');
    if (array && keys.length !== value.length) return false;
    visited.add(value);
    const allData = keys.every(key => {
      if (typeof key !== 'string' || key === '__proto__' || array && !/^(0|[1-9][0-9]*)$/.test(key)) return false;
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      return descriptor?.enumerable && 'value' in descriptor && plainData(descriptor.value);
    });
    visited.delete(value);
    return allData;
  }
  const entries = fields.flatMap(field => theme[field] === undefined ? [] : [[field, theme[field]]]);
  return entries.every(([, value]) => plainData(value)) ? Object.fromEntries(entries) : undefined;
}

function importedRoot(input, expression, seen = new Set()) {
  const node = unwrap(expression);
  if (!node) return;
  if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
    return importedRoot(input, node.expression, seen);
  }
  if (!ts.isIdentifier(node) || seen.has(node.text)) return;
  seen.add(node.text);
  return input.imports.get(node.text) ?? importedRoot(input, input.constants.get(node.text), seen);
}

function commonDirectory(dirs) {
  let directory = dirs[0];
  for (const dir of dirs.slice(1)) {
    while (dir !== directory && !dir.startsWith(directory.endsWith(sep) ? directory : directory + sep)) {
      const up = dirname(directory);
      if (up === directory) throw failure('Registry source files must be on the same volume.');
      directory = up;
    }
  }
  return directory;
}

function registryModule(own, base) {
  const assignment = name => own.get(name) ?? 'undefined';
  return `const base = ${base ?? 'undefined'};
const ownIcons = ${assignment('icons')};
const inheritedIcons = base?.__icons ?? base?.icons;
const entries = ownIcons && inheritedIcons ? {...inheritedIcons, ...ownIcons} : ownIcons ?? inheritedIcons;
const icons = entries && Object.values(entries).some(value => typeof value === 'function')
  ? Object.fromEntries(Object.entries(entries).map(([name, value]) =>
      [name, typeof value === 'function' ? value({size: 'md'}) : value]))
  : entries;
const ownVariants = ${assignment('iconVariants')};
const variants = ownVariants === undefined ? base?.iconVariants : [...ownVariants];
let entryVariants;
if (entries && base) {
  for (const [name, value] of Object.entries(entries)) {
    if (typeof value !== 'function' || (ownIcons && Object.hasOwn(ownIcons, name))) continue;
    const inherited = base.__iconEntryVariants;
    const defining = inherited && Object.hasOwn(inherited, name) ? inherited[name] : base.iconVariants;
    if (defining !== variants) (entryVariants ??= {})[name] = defining;
  }
}
const ownSlots = ${assignment('componentIcons')};
const inheritedSlots = base?.__componentIcons ?? base?.componentIcons;
const slots = ownSlots === undefined ? inheritedSlots
  : {...inheritedSlots, ...Object.fromEntries(Object.entries(ownSlots).filter(([, value]) => value !== undefined))};
const componentIcons = slots && Object.values(slots).some(value => typeof value === 'function')
  ? Object.fromEntries(Object.entries(slots).filter(([, value]) => typeof value !== 'function'))
  : slots;
const ownIndicators = ${assignment('indicators')};
const indicators = ownIndicators && base?.indicators ? {...base.indicators, ...ownIndicators} : ownIndicators ?? base?.indicators;
export const registry = {
  icons, __icons: entries === icons ? undefined : entries,
  iconVariants: variants, __iconEntryVariants: entryVariants,
  componentIcons, __componentIcons: slots === componentIcons ? undefined : slots, indicators,
};
`;
}

export async function planFamilyRegistries(members, {
  folder, key, marker, load, resolvePackage, registeredBase, readSource = file => readFile(file, 'utf8'),
}) {
  const modules = new Map();
  const checks = new Map();
  const bridges = new Map();
  const bridgeRoot = join(folder, `${key}.modules`);
  const aggregate = join(folder, `${key}.js`);
  const registeredRoot = registeredBase && dirname(registeredBase.file);
  function insideRegisteredBase(file) {
    if (!registeredRoot) return false;
    const at = relative(registeredRoot, file);
    return at !== '' && !isAbsolute(at) && at.split(sep)[0] !== '..';
  }

  async function locate(specifier, importer) {
    if (isBuiltin(specifier)) return null;
    if (local(specifier)) {
      if (css.test(specifier)) throw failure(`Theme family registry graph imports CSS: ${specifier} from ${importer}.`);
      const target = specifier.startsWith('file:') ? fileURLToPath(specifier) : resolve(dirname(importer), specifier);
      const name = extname(target);
      const candidates = !name
        ? [...extensionOrder.map(ext => target + ext), target, ...extensionOrder.map(ext => join(target, 'index' + ext))]
        : [target, ...(name === '.js' ? ['.ts', '.tsx'].map(ext => target.slice(0, -3) + ext) :
          name === '.mjs' ? [target.slice(0, -4) + '.mts'] : [])];
      for (const file of candidates) {
        const found = await existingFile(file);
        if (found) return found;
      }
    } else {
      const found = await resolvePackage(specifier, importer);
      if (found) return found;
    }
    throw failure(`Cannot resolve registry import "${specifier}" from ${importer}.`);
  }

  async function traverse(specifier, importer, names, canCompile = true) {
    if (css.test(specifier)) throw failure(`Theme family registry graph imports CSS: ${specifier} from ${importer}.`);
    const file = await locate(specifier, importer);
    if (!file) return file;
    if (css.test(file)) throw failure(`Theme family registry graph imports CSS: ${file}.`);
    const external = !local(specifier);
    const copied = !external && insideRegisteredBase(file);
    if (!external && insideRegisteredBase(importer) && !copied) {
      throw failure(`Registered base registry ${importer} has a local import outside its synchronized theme folder: ${specifier}.`);
    }
    const runtimePeer = external && /^(?:vue|@syntrofic\/core)(?:\/|$)/.test(specifier);
    if (names.length) {
      const check = checks.get(file) ?? new Set();
      for (const name of names) check.add(name);
      checks.set(file, check);
    }
    if (runtimePeer) return file;
    if (!moduleSource.test(file) && !/\.json$/i.test(file) || /\.cts$/i.test(file)) {
      throw failure(`Unsupported registry module ${file}. Use an ESM JavaScript or TypeScript module.`);
    }
    if (/\.vue$/i.test(file) && external) {
      throw failure(`Registry package ${specifier} exposes Vue source at ${file}. Use its compiled JavaScript entry.`);
    }
    if (!canCompile && !external && compiledSource.test(file)) {
      throw failure(`Plain JavaScript registry module ${importer} imports uncompiled source ${file}. Use a compiled registry dependency or author the importing module in TypeScript.`);
    }
    if (modules.has(file)) return file;
    if (/\.json$/i.test(file)) {
      if (copied) modules.set(file, {file, copied, content: await readFile(file)});
      return file;
    }
    const source = await readFile(file, 'utf8');
    const tree = /\.vue$/i.test(file) ? parse(compileVueIcon(source, file), file + '.ts') : parse(source, file);
    const compiled = !external && compiledSource.test(file);
    const info = {file, tree, copied, compiled, edges: moduleDependencies(tree)};
    modules.set(file, info);
    for (const edge of info.edges) {
      edge.target = await traverse(edge.specifier, file, edge.names, compiled);
    }
    return file;
  }

  const bindings = new Map();
  const inheritedBindings = new Map();
  const explicitChecks = [];
  for (const member of members) {
    const {theme, filePath, exportName, sourceParent, parentName, registry} = member;
    if (registry) {
      const target = await traverse(registry.specifier, aggregate, [registry.exportName]);
      if (!target) throw failure(`Theme "${theme.name}" requires a module exporting its registry.`);
      bindings.set(theme.name, {registry, target});
      inheritedBindings.set(theme.name, bindings.get(theme.name));
      explicitChecks.push({theme, selectedParent: parentName && sourceParent, target, exportName: registry.exportName});
      continue;
    }

    const selectedParent = parentName && sourceParent;
    if (!fields.some(field => theme[field] !== undefined && !sharedField(theme, selectedParent, field))) {
      const inherited = inheritedBindings.get(parentName);
      if (inherited) inheritedBindings.set(theme.name, inherited);
      continue;
    }
    const tree = parse(await readSource(filePath), filePath);
    const input = sourceInput(tree, exportName);
    if (!input) throw failure(`Cannot discover the registry for theme "${theme.name}" in ${filePath}. Use a named defineTheme() call with a statically inspectable argument or pass --registry.`);
    const imports = new Map();
    function bind(binding) {
      const id = `${binding.specifier}\0${binding.name}`;
      if (!imports.has(id)) imports.set(id, {...binding, id: `registryImport${imports.size}`});
      return imports.get(id).id;
    }
    const own = new Map();
    for (const field of ['icons', 'componentIcons', 'indicators', 'iconVariants']) {
      if (input.properties.has(field)) {
        own.set(field, registryExpression(tree, input, input.properties.get(field), bind, field));
      }
    }
    let base;
    if (sourceParent && fields.some(field => sourceParent[field] !== undefined)) {
      const parent = inheritedBindings.get(parentName);
      if (parent) {
        base = 'baseRegistry';
      } else {
        const data = serializableThemeRegistry(sourceParent);
        if (data) {
          base = JSON.stringify(data);
        } else if (registeredBase && registeredBase.parent === sourceParent) {
          base = bind({specifier: registeredBase.file, name: registeredBase.binding});
        } else {
          const inherited = input.properties.get('extends');
          const binding = importedRoot(input, inherited);
          if (!binding || local(binding.specifier)) {
            throw failure(`Theme "${theme.name}" inherits a registry from "${sourceParent.name}". Select that theme or import its registry-bearing base from a package.`);
          }
          base = registryExpression(tree, input, inherited, bind, 'extends');
        }
      }
    }
    const output = join(bridgeRoot, `registry-${theme.name}.js`);
    const bridge = {output, imports: [...imports.values()], base, parent: base === 'baseRegistry' ? inheritedBindings.get(parentName) : undefined, own};
    bridges.set(theme.name, bridge);
    bindings.set(theme.name, {output});
    inheritedBindings.set(theme.name, bindings.get(theme.name));
    for (const binding of bridge.imports) binding.target = await traverse(binding.specifier, filePath, binding.name === '*' ? [] : [binding.name]);
  }

  const namespaces = new Map();
  for (const [file, names] of checks) {
    let namespace;
    try {
      namespace = await load(file);
    } catch (error) {
      throw failure(`Cannot import family registry ${file}: ${error instanceof Error ? error.message : String(error)}`, error);
    }
    for (const name of names) {
      if (!(name in namespace)) throw failure(`Family registry ${file} does not export "${name}".`);
    }
    namespaces.set(file, namespace);
  }
  for (const {theme, selectedParent, target, exportName} of explicitChecks) {
    const registry = namespaces.get(target)[exportName];
    for (const field of fields) {
      if (theme[field] !== undefined && !sharedField(theme, selectedParent, field) && registry?.[field] === undefined) {
        throw failure(`Family registry "${exportName}" in ${target} is missing "${field}" for theme "${theme.name}".`);
      }
    }
  }

  const shipping = [...modules.values()].filter(info => info.compiled || info.copied);
  const root = commonDirectory([...members.map(member => dirname(member.filePath)),
    ...shipping.filter(info => !info.copied).map(info => dirname(info.file))]);
  const destinations = new Map(shipping.map(info => [
    info.file, info.copied ? join(bridgeRoot, 'registered-base', relative(registeredRoot, info.file))
      : join(bridgeRoot, 'source', posix(relative(root, info.file)) + '.js'),
  ]));
  const files = [];
  const header = `// ${marker}\n`;
  function rewrite(specifier, target, importer) {
    return target && local(specifier) ? importPath(dirname(importer), destinations.get(target) ?? target) : specifier;
  }
  for (const info of shipping) {
    const destination = destinations.get(info.file);
    if (info.content !== undefined) {
      files.push([posix(relative(folder, destination)), info.content]);
      continue;
    }
    let source = info.tree.text;
    for (const edge of [...info.edges].sort((a, b) => b.node.getStart(info.tree) - a.node.getStart(info.tree))) {
      const value = rewrite(edge.specifier, edge.target, destination);
      source = source.slice(0, edge.node.getStart(info.tree)) + JSON.stringify(value) + source.slice(edge.node.end);
    }
    if (!info.compiled) {
      files.push([posix(relative(folder, destination)), header + source]);
      continue;
    }
    const result = ts.transpileModule(source, {
      fileName: info.tree.fileName,
      compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, verbatimModuleSyntax: true},
      reportDiagnostics: true,
    });
    const invalid = result.diagnostics?.find(item => item.category === ts.DiagnosticCategory.Error);
    if (invalid) throw failure(`Cannot compile registry module ${info.file}: ${ts.flattenDiagnosticMessageText(invalid.messageText, '\n')}`);
    files.push([posix(relative(folder, destination)), header + result.outputText]);
  }
  function outputBinding(entry, importer) {
    if (entry.output) return {specifier: importPath(dirname(importer), entry.output), exportName: 'registry'};
    return {...entry.registry, specifier: rewrite(entry.registry.specifier, entry.target, importer)};
  }
  for (const bridge of bridges.values()) {
    const lines = bridge.imports.map(({specifier, name, id, target}) => `import ${name === '*' ? `* as ${id}` :
      `{${/^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name)} as ${id}}`}
      from ${JSON.stringify(rewrite(specifier, target, bridge.output))};`);
    if (bridge.parent) {
      const parent = outputBinding(bridge.parent, bridge.output);
      lines.push(`import {${parent.exportName} as baseRegistry} from ${JSON.stringify(parent.specifier)};`);
    }
    files.push([posix(relative(folder, bridge.output)), header + lines.join('\n') + '\n' + registryModule(bridge.own, bridge.base)]);
  }

  return {
    files,
    protectedFiles: [...modules.keys(), ...checks.keys()],
    bindings: new Map([...bindings].map(([name, entry]) => [name, outputBinding(entry, aggregate)])),
  };
}
