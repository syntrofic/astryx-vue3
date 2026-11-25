// Copyright (c) Meta Platforms, Inc. and affiliates.
// Usage: node snapshotStoryMetadata.mjs <pinned stories directory> <pinned Git tree JSON>
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import ts from 'typescript';

const [sourceDirectory, treeFile] = process.argv.slice(2);
if (!sourceDirectory || !treeFile) {
  throw new Error('Provide the pinned stories directory and its Git tree JSON.');
}
const readLocal = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const index = readLocal('./officialStories.generated.json');
const tree = JSON.parse(readFileSync(treeFile, 'utf8'));
if (tree.sha !== index.commit) throw new Error(`Expected the pinned Git tree ${index.commit}, received ${tree.sha}.`);
const blobs = new Map(tree.tree.map(entry => [entry.path, entry.sha]));
const argDescriptions = new Map();

function descriptionIndex(value) {
  if (!argDescriptions.has(value)) argDescriptions.set(value, argDescriptions.size);
  return argDescriptions.get(value);
}

function readStorySource(path) {
  const relative = path.replace(/^apps\/storybook\/stories\//u, '');
  const locations = [join(sourceDirectory, relative), join(sourceDirectory, relative.replaceAll('/', '_'))];
  for (const location of locations) {
    let data;
    try { data = readFileSync(location); } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      continue;
    }
    const gitHash = createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');
    if (gitHash === blobs.get(path)) return data.toString('utf8');
  }
  throw new Error(`Could not find the pinned blob for ${path}`);
}

function storyMetadata(source) {
  const names = new Map();
  const assignments = new Map();
  const rtlParameterHelpers = new Set();
  const importedComponents = new Map();
  let factoryBindings = new Map();
  let meta;
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      const specifier = statement.moduleSpecifier.text;
      const packageName = /^@astryxdesign\/(core|lab|charts|richtext|vega)(?:\/|$)/.exec(specifier)?.[1];
      const imports = statement.importClause?.namedBindings;
      if (!statement.importClause?.isTypeOnly && imports && ts.isNamedImports(imports)) {
        for (const binding of imports.elements) {
          const imported = (binding.propertyName ?? binding.name).text;
          if (specifier.endsWith('/rtl-audit/story-parameters') && imported === 'rtlAuditParameters') {
            rtlParameterHelpers.add(binding.name.text);
          }
          if (packageName && !binding.isTypeOnly && /^[A-Z][A-Za-z0-9]*$/.test(imported)) {
            importedComponents.set(binding.name.text, `${packageName}/${imported}`);
          }
        }
      }
    }
    if (ts.isExportAssignment(statement) && !statement.isExportEquals) meta = statement.expression;
    if (ts.isFunctionDeclaration(statement) && statement.name) names.set(statement.name.text, statement);
    if (ts.isVariableStatement(statement)) for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name)) names.set(declaration.name.text, declaration.initializer);
    }
    if (ts.isExpressionStatement(statement) && ts.isBinaryExpression(statement.expression)) {
      const {left, right, operatorToken} = statement.expression;
      if (operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isPropertyAccessExpression(left) && ts.isIdentifier(left.expression)) {
        const story = left.expression.text;
        if (!assignments.has(story)) assignments.set(story, new Map());
        assignments.get(story).set(left.name.text, right);
      }
    }
  }

  function unwrap(node) {
    while (node && (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node))) {
      node = node.expression;
    }
    return node;
  }

  function localFactory(call) {
    if (!call || !ts.isCallExpression(call) || !ts.isIdentifier(call.expression)) return;
    const factory = names.get(call.expression.text);
    if (factory && (ts.isArrowFunction(factory) || ts.isFunctionExpression(factory) || ts.isFunctionDeclaration(factory))) {
      return factory;
    }
  }

  function bindingsForStory(initializer) {
    const bindings = new Map();
    const visit = expression => {
      const node = unwrap(expression);
      if (!node) return;
      if (ts.isObjectLiteralExpression(node)) {
        for (const member of node.properties) {
          if (ts.isSpreadAssignment(member)) visit(member.expression);
        }
        return;
      }
      const factory = localFactory(node);
      if (!factory || !factory.parameters.every(parameter => ts.isIdentifier(parameter.name) && !parameter.dotDotDotToken)) return;
      // A reused factory would give the same body nodes different meanings.
      // Leave those calls unresolved until their metadata can be kept separate.
      if (bindings.has(factory)) bindings.set(factory, new Map());
      else bindings.set(factory, new Map(factory.parameters.map((parameter, index) =>
        [parameter.name.text, node.arguments[index] ?? parameter.initializer],
      )));
    };
    visit(initializer);
    return bindings;
  }

  function boundIdentifier(node) {
    for (let parent = node.parent; parent; parent = parent.parent) {
      if (!ts.isFunctionLike(parent)) continue;
      if (parent.parameters.some(parameter => ts.isIdentifier(parameter.name) && parameter.name.text === node.text)) {
        return {node: factoryBindings.get(parent)?.get(node.text)};
      }
    }
  }

  function literalObject(node, parents = new Set()) {
    if (!node || parents.has(node)) return new Map();
    const visited = new Set([...parents, node]);
    if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) {
      return literalObject(node.expression, visited);
    }
    if (ts.isIdentifier(node)) {
      const binding = boundIdentifier(node);
      return literalObject(binding ? binding.node : names.get(node.text), visited);
    }
    if (ts.isPropertyAccessExpression(node)) {
      const property = literalObject(node.expression, visited).get(node.name.text);
      return literalObject(property, visited);
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      if (rtlParameterHelpers.has(node.expression.text) && node.arguments.length === 1) {
        // The pinned helper returns {rtlAudit: argument} without transforming it.
        return new Map([['rtlAudit', node.arguments[0]]]);
      }
      const factory = localFactory(node);
      if (factory) {
        const body = factory.body;
        if (body && !ts.isBlock(body)) return literalObject(body, visited);
        const returns = body?.statements.filter(ts.isReturnStatement) ?? [];
        if (returns.length === 1) return literalObject(returns[0].expression, visited);
      }
    }
    if (!ts.isObjectLiteralExpression(node)) return new Map();
    const properties = new Map();
    for (const member of node.properties) {
      if (ts.isSpreadAssignment(member)) {
        for (const [key, value] of literalObject(member.expression, visited)) properties.set(key, value);
      } else if (member.name && (ts.isIdentifier(member.name) || ts.isStringLiteralLike(member.name))) {
        properties.set(member.name.text, ts.isPropertyAssignment(member) ? member.initializer
          : ts.isShorthandPropertyAssignment(member) ? member.name : member);
      }
    }
    return properties;
  }

  function literalString(node, ancestors = new Set()) {
    node = staticNode(node);
    if (!node || ancestors.has(node)) return undefined;
    if (ts.isStringLiteralLike(node)) return node.text;
    if (ts.isTemplateExpression(node)) {
      let text = node.head.text;
      for (const span of node.templateSpans) {
        const value = scalar(span.expression);
        if (value === undefined) return undefined;
        text += String(value) + span.literal.text;
      }
      return text;
    }
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
      const seen = new Set(ancestors).add(node);
      const left = literalString(node.left, seen);
      const right = literalString(node.right, seen);
      if (left !== undefined && right !== undefined) return left + right;
    }
    return undefined;
  }
  function literalStringArray(node) {
    const array = staticNode(node);
    if (!array || !ts.isArrayLiteralExpression(array)) return;
    const strings = array.elements.map(item => literalString(item));
    return strings.every(item => item !== undefined) ? strings : undefined;
  }
  function staticNode(node, seen = new Set()) {
    while (node && !seen.has(node)) {
      seen.add(node);
      if (ts.isIdentifier(node)) {
        const binding = boundIdentifier(node);
        node = binding ? binding.node : names.get(node.text);
      } else if (ts.isPropertyAccessExpression(node) && !node.questionDotToken) {
        node = literalObject(node.expression, seen).get(node.name.text);
      } else if (ts.isElementAccessExpression(node) && !node.questionDotToken) {
        const key = staticNode(node.argumentExpression, new Set(seen));
        if (key && ts.isNumericLiteral(key)) {
          const array = staticNode(node.expression, new Set(seen));
          if (!array || !ts.isArrayLiteralExpression(array) ||
              array.elements.some(element => ts.isSpreadElement(element))) return;
          node = array.elements[Number(key.text)];
        } else if (key && ts.isStringLiteralLike(key)) {
          node = literalObject(node.expression, seen).get(key.text);
        } else return;
      }
      else if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) {
        node = node.expression;
      } else return node;
    }
    return undefined;
  }

  function scalar(node) {
    node = staticNode(node);
    if (!node) return undefined;
    if (ts.isStringLiteralLike(node)) return node.text;
    if (ts.isNumericLiteral(node)) return Number(node.text);
    if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken &&
      ts.isNumericLiteral(node.operand)) return -Number(node.operand.text);
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (node.kind === ts.SyntaxKind.NullKeyword) return null;
    return undefined;
  }

  function serializableArg(node, ancestors = new Set()) {
    node = staticNode(node);
    if (!node || ancestors.has(node)) return undefined;
    const primitive = scalar(node);
    if (primitive !== undefined) return typeof primitive === 'number' && !Number.isFinite(primitive) ? undefined : primitive;
    const seen = new Set(ancestors).add(node);
    if (ts.isArrayLiteralExpression(node)) {
      const values = [];
      for (const element of node.elements) {
        const spread = ts.isSpreadElement(element);
        const value = serializableArg(spread ? element.expression : element, seen);
        if (value === undefined || spread && !Array.isArray(value)) return undefined;
        if (spread) values.push(...value);
        else values.push(value);
      }
      return values;
    }
    if (!ts.isObjectLiteralExpression(node)) return undefined;
    const values = new Map();
    for (const property of node.properties) {
      if (ts.isSpreadAssignment(property)) {
        const value = serializableArg(property.expression, seen);
        if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
        for (const [key, item] of Object.entries(value)) values.set(key, item);
        continue;
      }
      const name = property.name;
      if (!name || !ts.isIdentifier(name) && !ts.isStringLiteralLike(name) && !ts.isNumericLiteral(name)) return undefined;
      const expression = ts.isPropertyAssignment(property) ? property.initializer
        : ts.isShorthandPropertyAssignment(property) ? property.name : undefined;
      const value = serializableArg(expression, seen);
      if (value === undefined) return undefined;
      values.set(name.text, value);
    }
    return Object.fromEntries(values);
  }

  function captureDefaultArgs(module, story) {
    const args = new Map([...literalObject(module.get('args')), ...literalObject(story.get('args'))]);
    return Object.fromEntries([...args].flatMap(([name, expression]) => {
      // The snapshot is descriptive. Framework objects and executable defaults
      // stay in their authored stories and are supplied by the Vue fixtures.
      const value = serializableArg(expression);
      return value === undefined ? [] : [[name, value]];
    }));
  }

  const controlTypes = new Set(['range', 'color', 'select', 'inline-radio', 'radio', 'boolean', 'text', 'number', 'object']);
  function captureCondition(node) {
    const object = literalObject(node);
    const arg = literalString(object.get('arg'));
    const global = literalString(object.get('global'));
    if (Boolean(arg) === Boolean(global)) return;
    const tests = ['exists', 'eq', 'neq', 'truthy'].flatMap(key => {
      const value = scalar(object.get(key));
      return value === undefined || (key === 'exists' || key === 'truthy') && typeof value !== 'boolean'
        ? [] : [[key, value]];
    });
    if (tests.length > 1 || object.size !== tests.length + 1) return;
    return {...(arg ? {arg} : {global}), ...Object.fromEntries(tests)};
  }

  function captureArgTypes(module, story) {
    const moduleTypes = literalObject(module.get('argTypes'));
    const storyTypes = literalObject(story.get('argTypes'));
    const result = [];
    for (const name of new Set([...moduleTypes.keys(), ...storyTypes.keys()])) {
      const fields = new Map([...literalObject(moduleTypes.get(name)), ...literalObject(storyTypes.get(name))]);
      const control = fields.get('control');
      const definition = literalObject(control);
      const type = scalar(control) ?? scalar(definition.get('type'));
      const range = type === 'range' ? Object.fromEntries(
        ['min', 'max', 'step'].flatMap(key => {
          const value = scalar(definition.get(key));
          return typeof value === 'number' && Number.isFinite(value) ? [[key, value]] : [];
        }),
      ) : {};
      const optionNode = staticNode(fields.get('options'));
      const options = optionNode && ts.isArrayLiteralExpression(optionNode) ? optionNode.elements.map(scalar) : undefined;
      const table = literalObject(fields.get('table'));
      const tableDisabled = scalar(table.get('disable')) === true;
      const category = literalString(table.get('category'));
      const hasMapping = literalObject(fields.get('mapping')).size > 0;
      const description = literalString(fields.get('description'));
      const condition = captureCondition(fields.get('if'));
      const entry = {
        ...(type === false ? {control: false} : controlTypes.has(type) ? {control: {type, ...range}} : {}),
        ...(options?.length && options.every(option => option !== undefined) ? {options} : {}),
        ...(tableDisabled ? {tableDisabled: true} : {}),
        ...(category ? {category} : {}),
        ...(hasMapping ? {hasMapping: true} : {}),
        ...(description ? {descriptionIndex: descriptionIndex(description)} : {}),
        ...(condition ? {condition} : {}),
      };
      if (Object.keys(entry).length) result.push([name, entry]);
    }
    return Object.fromEntries(result);
  }

  const tagsOf = properties => literalStringArray(properties.get('tags')) ?? [];
  const controlsOf = properties => literalObject(literalObject(properties.get('parameters')).get('controls'));
  const module = literalObject(meta);
  const component = module.get('component');
  const primaryComponent = component && ts.isIdentifier(component) ? importedComponents.get(component.text) : undefined;
  const moduleTags = tagsOf(module);
  const moduleParameters = literalObject(module.get('parameters'));
  const moduleDocs = literalObject(moduleParameters.get('docs'));
  const componentDescription = literalString(literalObject(moduleDocs.get('description')).get('component'));
  const renderOnlyModule = [...module.keys()].every(key => key === 'title' || key === 'component');

  function captureViewportOptions(moduleParameters, parameters) {
    const optionsOf = parameters => literalObject(literalObject(parameters.get('viewport')).get('options'));
    return [...new Map([...optionsOf(moduleParameters), ...optionsOf(parameters)])].flatMap(([id, node]) => {
      const config = literalObject(node);
      const label = literalString(config.get('name'));
      const styles = literalObject(config.get('styles'));
      const width = /^(\d+)px$/u.exec(literalString(styles.get('width')) ?? '')?.[1];
      const height = /^(\d+)px$/u.exec(literalString(styles.get('height')) ?? '')?.[1];
      return label && width && height ? [{id, label, width: Number(width), height: Number(height)}] : [];
    });
  }

  function getStory(name) {
    factoryBindings = bindingsForStory(names.get(name));
    const story = new Map([...literalObject(names.get(name)), ...(assignments.get(name) ?? [])]);
    const tags = new Set();
    const excludedTags = new Set();
    for (const tag of [...moduleTags, ...tagsOf(story)]) {
      if (tag.startsWith('!')) {
        tags.delete(tag.slice(1));
        excludedTags.add(tag.slice(1));
      } else {
        excludedTags.delete(tag);
        tags.add(tag);
      }
    }
    const parameters = literalObject(story.get('parameters'));
    const globals = new Map([...literalObject(module.get('globals')), ...literalObject(story.get('globals'))]);
    const direction = literalString(globals.get('direction'));
    const viewportGlobal = literalObject(globals.get('viewport'));
    const viewportName = literalString(viewportGlobal.get('value')) ??
      literalString(literalObject(parameters.get('viewport')).get('defaultViewport')) ??
      literalString(literalObject(moduleParameters.get('viewport')).get('defaultViewport'));
    const viewport = viewportName === 'mobile1' || viewportName === 'mobile2' ? {
      name: viewportName,
      ...(viewportGlobal.get('isRotated')?.kind === ts.SyntaxKind.TrueKeyword ? {rotated: true} : {}),
    } : undefined;
    const viewportOptions = captureViewportOptions(moduleParameters, parameters);
    const pageFrameValue = parameters.get('pageFrame') ?? moduleParameters.get('pageFrame');
    const pageFrame = pageFrameValue?.kind === ts.SyntaxKind.TrueKeyword ? true
      : pageFrameValue?.kind === ts.SyntaxKind.FalseKeyword ? false : undefined;
    const rtlParameters = new Map([
      ...literalObject(moduleParameters.get('rtlAudit')),
      ...literalObject(parameters.get('rtlAudit')),
    ]);
    const d1 = literalObject(rtlParameters.get('D1'));
    const applicability = d1.get('applicable')?.kind;
    const reason = literalString(d1.get('reason'));
    const d5 = literalObject(rtlParameters.get('D5'));
    const physical = literalString(d5.get('physical'));
    const within = literalString(d5.get('within'));
    const rtlAudit = {
      ...(applicability === ts.SyntaxKind.TrueKeyword ? {D1: {applicable: true, ...(reason ? {reason} : {})}}
        : applicability === ts.SyntaxKind.FalseKeyword && reason ? {D1: {applicable: false, reason}} : {}),
      ...(physical === 'chart' && within ? {D5: {physical, within}} : {}),
    };
    const storyDocs = literalObject(parameters.get('docs'));
    const docs = new Map([...moduleDocs, ...storyDocs]);
    const docsStory = new Map([...literalObject(moduleDocs.get('story')), ...literalObject(storyDocs.get('story'))]);
    const docsHeight = literalString(docsStory.get('height') ?? docsStory.get('iframeHeight'));
    const sourceConfig = literalObject(docs.get('source'));
    const docsSource = literalString(sourceConfig.get('code'));
    const docsDisabled = scalar(docs.get('disable')) === true;
    const docsFrame = scalar(docsStory.get('inline')) === false && /^\d+px$/u.test(docsHeight ?? '')
      ? Number.parseInt(docsHeight, 10) : undefined;
    const layout = literalString(parameters.get('layout')) ??
      literalString(moduleParameters.get('layout'));
    const description = literalString(literalObject(docs.get('description')).get('story'));
    const displayName = literalString(story.get('name'));
    const controls = new Map([...controlsOf(module), ...controlsOf(story)]);
    const disableControl = controls.get('disable');
    const argTypes = captureArgTypes(module, story);
    const defaultArgs = captureDefaultArgs(module, story);
    const disable = disableControl?.kind === ts.SyntaxKind.TrueKeyword;
    const include = literalStringArray(controls.get('include'));
    const exclude = literalStringArray(controls.get('exclude'));
    const metadata = {
      ...(direction === 'ltr' || direction === 'rtl' ? {direction} : {}),
      ...(viewport ? {viewport} : {}),
      ...(viewportOptions.length ? {viewportOptions} : {}),
      ...(pageFrame !== undefined ? {pageFrame} : {}),
      ...(Object.keys(rtlAudit).length > 0 ? {rtlAudit} : {}),
      ...(['centered', 'padded', 'fullscreen'].includes(layout) ? {layout} : {}),
      ...(disable || include || exclude ? {controls: {
        ...(disable ? {disable} : {}),
        ...(include ? {include} : {}),
        ...(exclude ? {exclude} : {}),
      }} : {}),
      ...(Object.keys(argTypes).length ? {argTypes} : {}),
      ...(Object.keys(defaultArgs).length ? {defaultArgs} : {}),
      ...(excludedTags.size ? {excludedTags: [...excludedTags]} : {}),
      ...(tags.size ? {tags: [...tags]} : {}),
      ...(description ? {description} : {}),
      ...(displayName ? {displayName} : {}),
      ...(componentDescription ? {componentDescription} : {}),
      ...(story.has('play') ? {hasPlay: true} : {}),
      ...(docsDisabled ? {docsDisabled: true} : {}),
      ...(docsFrame ? {docsFrame} : {}),
      ...(docsSource ? {docsSource} : {}),
    };
    factoryBindings = new Map();
    return {metadata, renderOnly: renderOnlyModule && story.size === 1 && story.has('render')};
  }
  return {getStory, primaryComponent, importedComponents: [...new Set(importedComponents.values())]};
}

const entries = {};
const files = {};
const coverage = {captured: 0, renderOnly: 0, unresolved: 0};
for (const file of index.entries) {
  const source = ts.createSourceFile(file.path, readStorySource(file.path), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const {getStory, primaryComponent, importedComponents} = storyMetadata(source);
  if (importedComponents.length) files[file.path] = {primaryComponent, importedComponents};
  for (const name of file.stories) {
    const {metadata, renderOnly} = getStory(name);
    if (Object.keys(metadata).length) {
      entries[`${file.path}:${name}`] = metadata;
      coverage.captured += 1;
    } else {
      coverage[renderOnly ? 'renderOnly' : 'unresolved'] += 1;
    }
  }
}
const rows = Object.entries(entries).map(([key, value]) => `    ${JSON.stringify(key)}: ${JSON.stringify(value)}`);
const fileRows = Object.entries(files).map(([key, value]) => `    ${JSON.stringify(key)}: ${JSON.stringify(value)}`);
writeFileSync(new URL('./officialStoryMetadata.generated.json', import.meta.url),
  `{\n  "commit": ${JSON.stringify(index.commit)},\n  "coverage": ${JSON.stringify(coverage)},\n  "argDescriptions": ${JSON.stringify([...argDescriptions.keys()])},\n  "files": {\n${fileRows.join(',\n')}\n  },\n  "entries": {\n${rows.join(',\n')}\n  }\n}\n`);
process.stdout.write(`Captured ${coverage.captured} stories, ${coverage.renderOnly} render-only, ${coverage.unresolved} uncategorized.\n`);
