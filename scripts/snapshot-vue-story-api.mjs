#!/usr/bin/env node
// Generates Storybook's public Vue API tables from the workspace source.

import {existsSync, globSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {posix} from 'node:path';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
import {createCheckerByJson} from 'vue-component-meta';
import {parse} from 'vue/compiler-sfc';

const {join} = posix;
const root = join(import.meta.dirname.replaceAll('\\', '/'), '..');
const names = ['core', 'lab', 'charts', 'richtext', 'vega'];
const sourceRoots = names.map(name => `packages/${name}/src`);
const readManifest = directory => JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
const referenceCoreDirectory = join(root, '.reference/node_modules/@astryxdesign/core');
const referenceCore = readManifest(referenceCoreDirectory);
if (referenceCore.version !== '0.7.17') throw new Error(`Expected Astryx Core 0.7.17, got ${referenceCore.version}`);

function packageSubpaths(name) {
  const directory = join(root, 'packages', name);
  const {exports} = readManifest(directory);
  const byPath = new Map();
  for (const [key, value] of Object.entries(exports)) {
    if (!key.startsWith('./') || key.startsWith('./internal/')) continue;
    const target = typeof value === 'string' ? value : value.types ?? value.default;
    if (!target?.startsWith('./src/') || !/\.(?:tsx?|vue)$/.test(target)) continue;
    const pattern = join(directory, target);
    const star = pattern.indexOf('*');
    const suffix = pattern.length - star - 1;
    const files = star < 0 ? [pattern] : globSync(pattern);
    for (const file of files) {
      const entry = star < 0 ? key : key.replace('*', file.slice(star, suffix ? -suffix : undefined));
      if (star >= 0 && Object.hasOwn(exports, entry)) continue;
      if (name === 'core' && !Object.hasOwn(referenceCore.exports, entry)) continue;
      if (existsSync(file)) byPath.set(`@syntrofic/${name}/${entry.slice(2)}`, file);
    }
  }
  return byPath;
}

const subpaths = names.map(packageSubpaths);
const checker = createCheckerByJson(root, {
  extends: './tsconfig.base.json',
  compilerOptions: {types: ['vite/client', 'node']},
  include: [...sourceRoots.flatMap(dir => [`${dir}/index.ts`, `${dir}/**/*.vue`]),
    ...new Set(subpaths.flatMap(entries => [...entries.values()]))],
  exclude: ['**/node_modules', '**/dist'],
});
const program = checker.getProgram();
const typeChecker = program.getTypeChecker();

async function readReferenceHooks() {
  const hooks = new Map();
  const files = readdirSync(join(referenceCoreDirectory, 'src'), {recursive: true, withFileTypes: true});
  for (const file of files) {
    if (!file.isFile() || !/^use[A-Z]\w*\.doc\.mjs$/.test(file.name)) continue;
    const module = await import(pathToFileURL(join(file.parentPath, file.name)).href);
    const doc = module.docs ?? module.default;
    if (!doc?.name || !Array.isArray(doc.params) || !Array.isArray(doc.returns)) continue;
    hooks.set(doc.name, {usage: doc.usage, params: doc.params, returns: doc.returns});
  }
  return hooks;
}

function literalChoices(type) {
  if (!type.isUnion()) return undefined;
  const choices = type.types.filter(member => !(member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)));
  if (choices.length < 2 || !choices.every(member => member.isStringLiteral() || member.isNumberLiteral())) {
    return undefined;
  }
  return choices.map(member => member.value);
}

function componentApi(meta, typeParameters, defaults, setupSlots = []) {
  const props = meta.props.filter(prop => !prop.global).map(prop => ({
    name: prop.name,
    type: prop.type,
    required: prop.required,
    default: prop.default ?? defaults?.get(prop.name),
    description: prop.description || undefined,
    options: literalChoices(prop.getTypeObject()),
  }));
  const events = meta.events.map(event => ({name: event.name, type: event.type, description: event.description || undefined}));
  const slots = meta.slots.map(slot => ({name: slot.name, type: slot.type, description: slot.description || undefined}));
  slots.push(...setupSlots.filter(slot => !slots.some(item => item.name === slot.name)));
  const exposed = meta.exposed.map(member => ({name: member.name, type: member.type, description: member.description || undefined}));
  return {typeParameters, props, events, slots, exposed};
}

function singleFileApi(file) {
  const {descriptor: {scriptSetup}} = parse(readFileSync(file, 'utf8'), {filename: file});
  const typeParameters = typeof scriptSetup?.attrs.generic === 'string' ? scriptSetup.attrs.generic : undefined;
  return componentApi(checker.getComponentMeta(file), typeParameters);
}

function isComponentType(type) {
  // Do not count the icon and Markdown helpers that happen to return VNodes.
  if (type.symbol?.name === 'FunctionalComponent' && type.getCallSignatures().length) return true;
  return type.getConstructSignatures().some(signature => {
    const instance = signature.getReturnType();
    return instance.getProperty('$props') && instance.getProperty('$emit');
  });
}

function propertyName(node) {
  return ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNumericLiteral(node) ? node.text : undefined;
}

function objectProperty(object, name) {
  if (!object || !ts.isObjectLiteralExpression(object)) return undefined;
  return object.properties.find(property => ts.isPropertyAssignment(property) && propertyName(property.name) === name)?.initializer;
}

function typescriptComponentOptions(declaration) {
  const expression = ts.isExportAssignment(declaration) ? declaration.expression
    : ts.isVariableDeclaration(declaration) ? declaration.initializer : undefined;
  if (!expression || !ts.isCallExpression(expression)) return {};
  const [setupOrOptions, setupOptions] = expression.arguments;
  const setup = setupOrOptions && (ts.isFunctionExpression(setupOrOptions) || ts.isArrowFunction(setupOrOptions))
    ? setupOrOptions : undefined;
  const typeParameters = setup?.typeParameters?.map(parameter => parameter.getText()).join(', ');
  const props = objectProperty(setupOptions ?? setupOrOptions, 'props');
  const defaults = new Map();
  if (props && ts.isObjectLiteralExpression(props)) {
    for (const property of props.properties) {
      if (!ts.isPropertyAssignment(property)) continue;
      const name = propertyName(property.name);
      const value = objectProperty(property.initializer, 'default');
      if (name && value) defaults.set(name, value.getText());
    }
  }
  const context = setup?.parameters[1];
  const signatureSlots = context?.type && typeChecker.getTypeAtLocation(context).getProperty('slots');
  const slots = signatureSlots && typeChecker.getTypeOfSymbolAtLocation(signatureSlots, context).getProperties().map(slot => ({
    name: slot.name,
    type: typeChecker.typeToString(typeChecker.getTypeOfSymbolAtLocation(slot, context), context, ts.TypeFormatFlags.NoTruncation),
    description: ts.displayPartsToString(slot.getDocumentationComment(typeChecker)) || undefined,
  }));
  return {typeParameters, defaults, slots};
}

const modules = new Map();
const entries = [];
const componentImportPaths = [];
const functionEntries = [];
const typescriptComponents = [];
const referenceHooks = await readReferenceHooks();
const resolvedExport = symbol => symbol.flags & ts.SymbolFlags.Alias ? typeChecker.getAliasedSymbol(symbol) : symbol;
for (const [index, name] of names.entries()) {
  const file = program.getSourceFile(join(root, sourceRoots[index], 'index.ts'));
  const symbol = file && typeChecker.getSymbolAtLocation(file);
  if (!symbol) throw new Error(`Missing @syntrofic/${name} source entry`);
  const exports = typeChecker.getExportsOfModule(symbol).sort((left, right) => left.name.localeCompare(right.name, 'en'));
  const publicBindings = new Map(exports.map(member => [member.name, resolvedExport(member)]));
  const importPaths = new Map();
  for (const [specifier, path] of subpaths[index]) {
    const source = program.getSourceFile(path);
    const module = source && typeChecker.getSymbolAtLocation(source);
    if (!module) continue;
    for (const member of typeChecker.getExportsOfModule(module)) {
      if (publicBindings.get(member.name) !== resolvedExport(member)) continue;
      const paths = importPaths.get(member.name) ?? [];
      paths.push(specifier);
      importPaths.set(member.name, paths);
    }
  }
  componentImportPaths.push(importPaths);
  const components = {};
  const functions = {};
  for (const exported of exports) {
    const resolved = publicBindings.get(exported.name);
    const declaration = resolved.valueDeclaration ?? resolved.declarations?.[0];
    const sourceFile = declaration?.getSourceFile().fileName;
    const match = sourceFile?.match(/^(.*\.vue)(?:\.[cm]?tsx?)?$/);
    const componentPath = match?.[1];
    if (componentPath && existsSync(componentPath)) {
      if (!modules.has(componentPath)) modules.set(componentPath, singleFileApi(componentPath));
      components[exported.name] = {...modules.get(componentPath), sourcePath: componentPath.slice(root.length + 1)};
      continue;
    }
    if (!declaration || !(resolved.flags & ts.SymbolFlags.Value) || !sourceFile?.startsWith(`${root}/packages/`)) continue;
    const type = typeChecker.getTypeOfSymbolAtLocation(resolved, declaration);
    if (isComponentType(type)) {
      typescriptComponents.push({index, name: exported.name, components, declaration});
      continue;
    }
    if (!/^use[A-Z]/.test(exported.name)) continue;
    const signatures = type.getCallSignatures();
    if (signatures.length === 0) continue;
    const flags = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
    functions[exported.name] = {
      callSignatures: signatures.map(signature => ({
        type: exported.name + typeChecker.signatureToString(signature, declaration, flags),
        description: ts.displayPartsToString(signature.getDocumentationComment(typeChecker)) || undefined,
      })),
      reference: name === 'core' ? referenceHooks.get(exported.name) : undefined,
    };
  }
  entries.push([name, components]);
  functionEntries.push([name, functions]);
}

// Give named and default TypeScript exports the same component-meta entry
// shape as an SFC. This also follows re-exports of wrapped components.
const metadataEntry = join(root, '.storybook-component-api.ts');
checker.updateFile(metadataEntry, [
  ...sourceRoots.map((dir, index) => `import * as package${index} from './${dir}/index';`),
  ...typescriptComponents.map(({index, name}, result) => `export const component${result} = package${index}[${JSON.stringify(name)}];`),
].join('\n'));
for (const [result, {name, components, declaration}] of typescriptComponents.entries()) {
  const {typeParameters, defaults, slots} = typescriptComponentOptions(declaration);
  components[name] = {
    ...componentApi(checker.getComponentMeta(metadataEntry, `component${result}`), typeParameters, defaults, slots),
    sourcePath: declaration.getSourceFile().fileName.slice(root.length + 1),
  };
}
for (const [index, [, components]] of entries.entries()) {
  for (const [name, api] of Object.entries(components)) {
    const imports = componentImportPaths[index].get(name);
    if (!imports?.length) continue;
    const focus = suffix => Number(suffix.endsWith(`/${name}`));
    imports.sort((a, b) => focus(b) - focus(a) || b.split('/').length - a.split('/').length || a.localeCompare(b, 'en'));
    components[name] = {...api, importPaths: imports};
  }
}

function writeSnapshot(filename, records) {
  const output = join(root, 'apps/playground/src/website/pages/storybook', filename);
  const packages = records.map(([name, members]) => {
    const rows = Object.entries(members).sort(([a], [b]) => a.localeCompare(b, 'en'))
      .map(([key, value]) => `    ${JSON.stringify(key)}: ${JSON.stringify(value)}`);
    return `  ${JSON.stringify(name)}: {\n${rows.join(',\n')}\n  }`;
  });
  writeFileSync(output, `{\n${packages.join(',\n')}\n}\n`);
  console.log(`${filename}: ${records.map(([name, members]) => `${name} ${Object.keys(members).length}`).join(', ')}`);
}

writeSnapshot('vueStoryApi.generated.json', entries);
writeSnapshot('vueStoryFunctionApi.generated.json', functionEntries);
