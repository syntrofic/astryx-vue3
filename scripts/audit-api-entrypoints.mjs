// Static audit of Astryx package declarations and renderer-independent type shapes.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, statSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';
import ts from 'typescript';
import {parse as parseSfc} from 'vue/compiler-sfc';

const currentCommit = '3141e144832bf0e10a9ab9ffceb3b5e2dac395d1';
const legacyCommit = '0b48882df9c0bf8e49c8f7306737b6972c8dcd15';
const packages = ['core', 'lab', 'charts', 'richtext', 'vega'];
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const isFile = file => statSync(file, {throwIfNoEntry: false})?.isFile();
const posixRelative = (base, file) => relative(base, file).replaceAll('\\', '/');

function gitBlobs(root, treeFile, pinnedCommit) {
  if (treeFile) {
    const snapshot = json(treeFile);
    if (snapshot.sha !== pinnedCommit) throw new Error(`Expected Astryx Git tree ${pinnedCommit}`);
    return new Map(snapshot.tree.filter(entry => entry.type === 'blob').map(entry => [entry.path, entry.sha]));
  }
  const rows = execFileSync('git', ['ls-tree', '-rz', pinnedCommit, 'packages'], {cwd: root, encoding: 'utf8'});
  return new Map(rows.split('\0').flatMap(row => {
    const blob = /^\d+ blob ([\da-f]+)\t([\s\S]+)$/u.exec(row);
    return blob ? [[blob[2], blob[1]]] : [];
  }));
}

function sourceReader(referenceRoot, blobs) {
  return file => {
    const bytes = readFileSync(file);
    const path = posixRelative(referenceRoot, file);
    if (path.startsWith('packages/')) {
      const hash = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
      if (blobs.get(path) !== hash) throw new Error(`Expected pinned Astryx source for ${path}`);
    }
    return bytes.toString('utf8');
  };
}

function relativeImport(from, specifier) {
  if (!specifier.startsWith('.')) return;
  const target = resolve(dirname(from), specifier);
  const stem = target.replace(/\.[cm]?js$/u, '');
  return [...['.d.ts', '.ts', '.tsx', '.vue', '.mjs'].map(extension => stem + extension),
    ...['index.d.ts', 'index.ts', 'index.tsx'].map(name => join(stem, name)), target].find(isFile);
}

function literalValues(node, objectKeys) {
  if (ts.isParenthesizedTypeNode(node)) return literalValues(node.type, objectKeys);
  if (ts.isTypeOperatorNode(node) && node.operator === ts.SyntaxKind.KeyOfKeyword &&
      ts.isTypeQueryNode(node.type) && ts.isIdentifier(node.type.exprName) && !node.type.typeArguments?.length) {
    return objectKeys.get(node.type.exprName.text);
  }
  if (ts.isUnionTypeNode(node)) {
    const members = node.types.map(member => literalValues(member, objectKeys));
    if (members.some(values => values == null)) return undefined;
    return [...new Set(members.flat())].sort();
  }
  if (node.kind === ts.SyntaxKind.UndefinedKeyword) return ['undefined'];
  if (!ts.isLiteralTypeNode(node)) return undefined;
  const literal = node.literal;
  if (ts.isStringLiteral(literal)) return [JSON.stringify(literal.text)];
  if (ts.isNumericLiteral(literal)) return [String(Number(literal.text))];
  if (ts.isPrefixUnaryExpression(literal) && literal.operator === ts.SyntaxKind.MinusToken &&
      ts.isNumericLiteral(literal.operand)) return [String(-Number(literal.operand.text))];
  if (literal.kind === ts.SyntaxKind.TrueKeyword) return ['true'];
  if (literal.kind === ts.SyntaxKind.FalseKeyword) return ['false'];
  if (literal.kind === ts.SyntaxKind.NullKeyword) return ['null'];
}

function knownObjectKeys(statements) {
  const keys = new Map();
  const ownsReadonly = statements.some(statement => {
    if ((ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement) || ts.isClassDeclaration(statement)) &&
        statement.name?.text === 'Readonly') return true;
    if (!ts.isImportDeclaration(statement)) return false;
    const clause = statement.importClause;
    const named = clause?.namedBindings;
    return clause?.name?.text === 'Readonly' || named && (ts.isNamespaceImport(named)
      ? named.name.text === 'Readonly' : named.elements.some(entry => entry.name.text === 'Readonly'));
  });
  for (const statement of statements) {
    if (!ts.isVariableStatement(statement) || !(statement.declarationList.flags & ts.NodeFlags.Const)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name)) continue;
      let expression = declaration.initializer;
      while (expression && (ts.isParenthesizedExpression(expression) ||
          ts.isAsExpression(expression) && expression.type.getText() === 'const' || ts.isSatisfiesExpression(expression))) {
        expression = expression.expression;
      }
      let type = declaration.type;
      if (!ownsReadonly && type && ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName) &&
          type.typeName.text === 'Readonly' && type.typeArguments?.length === 1) [type] = type.typeArguments;
      const properties = type
        ? ts.isTypeLiteralNode(type) ? type.members : undefined
        : expression && ts.isObjectLiteralExpression(expression) ? expression.properties : undefined;
      if (!properties) continue;
      const names = properties.map(property => {
        const name = property.name;
        if (!name) return undefined;
        if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return JSON.stringify(name.text);
        if (ts.isNumericLiteral(name)) return String(Number(name.text));
      });
      if (names.every(name => name != null)) keys.set(declaration.name.text, [...new Set(names)].sort());
    }
  }
  return keys;
}

function constTuples(statements) {
  const tuples = new Map();
  for (const statement of statements) {
    if (!ts.isVariableStatement(statement) || !(statement.declarationList.flags & ts.NodeFlags.Const)) continue;
    for (const {name, type, initializer} of statement.declarationList.declarations) {
      if (!ts.isIdentifier(name)) continue;
      if (type) {
        if (ts.isTypeOperatorNode(type) && type.operator === ts.SyntaxKind.ReadonlyKeyword && ts.isTupleTypeNode(type.type)) {
          const elements = type.type.elements.map(element => literalValues(element, new Map()));
          if (elements.every(values => values?.length === 1)) {
            tuples.set(name.text, {tuple: elements.map(literals => ({type: {literals}, optional: false, rest: false})), readonly: true});
          }
        }
        continue;
      }
      if (!initializer) continue;
      let expression = initializer;
      while (ts.isParenthesizedExpression(expression)) expression = expression.expression;
      if (!ts.isAsExpression(expression) || expression.type.getText() !== 'const' ||
          !ts.isArrayLiteralExpression(expression.expression)) continue;
      const tuple = [];
      for (const element of expression.expression.elements) {
        const values = literalValues(ts.factory.createLiteralTypeNode(element), new Map());
        if (!values) break;
        tuple.push({type: {literals: values}, optional: false, rest: false});
      }
      if (tuple.length === expression.expression.elements.length) tuples.set(name.text, {tuple, readonly: true});
    }
  }
  return tuples;
}

const simpleKeywords = new Set([
  ts.SyntaxKind.AnyKeyword, ts.SyntaxKind.BigIntKeyword, ts.SyntaxKind.BooleanKeyword,
  ts.SyntaxKind.NeverKeyword, ts.SyntaxKind.NumberKeyword, ts.SyntaxKind.ObjectKeyword,
  ts.SyntaxKind.StringKeyword, ts.SyntaxKind.SymbolKeyword, ts.SyntaxKind.UnknownKeyword,
  ts.SyntaxKind.VoidKeyword,
]);

function recordProperties(members, typeOf, allowsMethods = false, bindings, inScope) {
  if (!members.length) return undefined;
  const fields = [];
  const names = new Set();
  for (const member of members) {
    const method = allowsMethods && ts.isMethodSignature(member);
    if ((!method && !ts.isPropertySignature(member)) || !member.type) return undefined;
    const name = member.name;
    let property;
    if (ts.isIdentifier(name) || ts.isStringLiteral(name)) property = JSON.stringify(name.text);
    else if (ts.isNumericLiteral(name)) property = String(Number(name.text));
    else if (ts.isComputedPropertyName(name) && ts.isIdentifier(name.expression)) {
      const binding = bindings?.get(name.expression.text);
      property = binding?.uniqueSymbol
        ? `[unique symbol ${name.expression.text}]`
        : `[computed ${name.expression.text}]`;
    }
    if (property === undefined || names.has(property)) return undefined;
    names.add(property);
    const methodTypeOf = member.typeParameters?.length ? inScope?.(member.typeParameters) : typeOf;
    const signature = method && methodTypeOf
      ? callSignature(member, methodTypeOf, member.typeParameters ?? [])
      : undefined;
    const type = method ? signature && {callback: signature} : typeOf(member.type);
    if (type === undefined) {
      if (process.env.AUDIT_DEBUG_TYPES) {
        console.error(`TYPEMEMBER ${member.getSourceFile().fileName} ${property}`, member.type.getText());
      }
      return undefined;
    }
    fields.push({
      name: property,
      optional: member.questionToken != null,
      readonly: member.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ReadonlyKeyword) ?? false,
      type,
    });
  }
  return fields.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}

function unionShape(members) {
  const flattened = members.flatMap(member => member.union?.map(value => JSON.parse(value)) ?? [member]);
  const literals = [...new Set(flattened.flatMap(member => member.literals ?? []))].sort();
  // T | never has exactly the inhabitants of T. Keep never when it is the
  // only type, including the case of several forbidden union branches.
  const others = flattened.filter(member => !member.literals && member !== 'never');
  if (!others.length && !literals.length && flattened.includes('never')) return 'never';
  if (!others.length) return {literals};
  if (literals.length) others.push({literals});
  const sorted = [...new Set(others.map(member => JSON.stringify(member)))].sort();
  return sorted.length === 1 ? JSON.parse(sorted[0]) : {union: sorted};
}

function callRecordMembers(members, typeOf, bindings, inScope) {
  const indexes = members.filter(ts.isIndexSignatureDeclaration);
  if (indexes.length > 1) return;
  const signatures = members.filter(ts.isCallSignatureDeclaration);
  const overloads = signatures.map(signature => {
    const scopedTypeOf = signature.typeParameters?.length ? inScope?.(signature.typeParameters) : typeOf;
    return scopedTypeOf && callSignature(signature, scopedTypeOf, signature.typeParameters ?? []);
  });
  if (overloads.includes(undefined)) return;
  const [index] = indexes;
  const fields = members.filter(member => !ts.isIndexSignatureDeclaration(member) && !ts.isCallSignatureDeclaration(member));
  const properties = fields.length ? recordProperties(fields, typeOf, true, bindings, inScope) : [];
  if (!properties) return;
  let record;
  if (!index) record = {properties};
  else {
    if (index.parameters.length !== 1) return;
    const [parameter] = index.parameters;
    const key = parameter.type && typeOf(parameter.type);
    const value = index.type && typeOf(index.type);
    if (key === undefined || value === undefined) return;
    record = {
      ...(properties.length && {properties}),
      indexSignature: {
        key, value, readonly: index.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ReadonlyKeyword) ?? false,
      },
    };
  }
  if (!overloads.length) return record;
  if (!fields.length && !index) return overloads.length === 1 ? {callback: overloads[0]} : {overloads};
  return {overloads, ...record};
}

function simpleType(node, objectKeys, resolveLiterals, resolveSpecial) {
  const resolveType = type => simpleType(type, objectKeys, resolveLiterals, resolveSpecial);
  if (ts.isParenthesizedTypeNode(node)) return resolveType(node.type);
  const literals = literalValues(node, objectKeys);
  if (literals) return {literals};
  if (simpleKeywords.has(node.kind)) return ts.tokenToString(node.kind);
  if (ts.isTemplateLiteralTypeNode(node)) {
    const spans = node.templateSpans.map(span => ({type: resolveType(span.type), text: span.literal.text}));
    if (spans.every(span => span.type !== undefined)) return {template: {head: node.head.text, spans}};
  }
  const special = resolveSpecial?.(node, resolveType);
  if (special !== undefined) return special;
  if (ts.isTypeReferenceNode(node) && ts.isIdentifier(node.typeName) && !node.typeArguments?.length) {
    const values = resolveLiterals(node.typeName.text);
    if (values) return {literals: values};
  }
  if (ts.isUnionTypeNode(node)) {
    const members = node.types.map(resolveType);
    if (!members.includes(undefined)) return unionShape(members);
  }
  if (ts.isTypeLiteralNode(node)) {
    if (resolveSpecial) {
      const signatures = node.members.filter(ts.isCallSignatureDeclaration);
      if (signatures.length) {
        const overloads = signatures.map(signature => signature.typeParameters?.length
          ? undefined : callSignature(signature, resolveType));
        if (overloads.includes(undefined)) return undefined;
        const fields = node.members.filter(member => !ts.isCallSignatureDeclaration(member));
        if (!fields.length) return overloads.length === 1 ? {callback: overloads[0]} : {overloads};
        const shape = callRecordMembers(fields, resolveType);
        return shape && {overloads, ...shape};
      }
      return callRecordMembers(node.members, resolveType);
    }
    const properties = recordProperties(node.members, resolveType);
    if (properties) return {properties};
  }
  const array = ts.isArrayTypeNode(node) ? node :
    ts.isTypeOperatorNode(node) && node.operator === ts.SyntaxKind.ReadonlyKeyword &&
      ts.isArrayTypeNode(node.type) ? node.type : undefined;
  if (array) {
    const item = resolveType(array.elementType);
    if (item !== undefined) return {array: item, readonly: array !== node};
  }
}

function primitiveInitializerType(initializer) {
  if (!initializer) return undefined;
  if (ts.isStringLiteralLike(initializer)) return 'string';
  if (ts.isNumericLiteral(initializer)) return 'number';
  if (ts.isPrefixUnaryExpression(initializer) &&
      (initializer.operator === ts.SyntaxKind.PlusToken || initializer.operator === ts.SyntaxKind.MinusToken) &&
      ts.isNumericLiteral(initializer.operand)) return 'number';
  if (initializer.kind === ts.SyntaxKind.TrueKeyword || initializer.kind === ts.SyntaxKind.FalseKeyword) return 'boolean';
}

function withoutOptionalUndefined(type) {
  const members = type.union?.map(member => JSON.parse(member)) ?? [type];
  const retained = members.flatMap(member => {
    if (!member.literals?.includes('undefined')) return [member];
    const literals = member.literals.filter(value => value !== 'undefined');
    return literals.length ? [{literals}] : [];
  });
  return retained.length ? unionShape(retained) : type;
}

function returnShape(node, typeOf) {
  const type = node.type;
  if (!ts.isTypePredicateNode(type)) return typeOf(type, 'return');
  const assertedType = type.type && typeOf(type.type, 'return');
  if (type.type && assertedType === undefined) return undefined;
  const name = type.parameterName;
  const parameter = ts.isIdentifier(name)
    ? node.parameters.findIndex(entry => ts.isIdentifier(entry.name) && entry.name.text === name.text)
    : 'this';
  if (parameter === -1) return undefined;
  return {predicate: {parameter, asserts: type.assertsModifier != null, ...(assertedType !== undefined && {type: assertedType})}};
}

// Some hooks return an inferred object. For the virtualized table the complete
// field set is visible on a 'satisfies Partial<TableProps<T>>' literal, and
// each exposed method declares its parameters. Resolve only that pattern.
// New fields, non-void methods, mismatched providers or a lost constraint
// must produce a different shape or an unresolved signature.
function inferTableWindow(node, typeOf) {
  if (node.name?.text !== 'useTableInfinityVirtualization' || !node.body?.statements ||
      node.typeParameters?.length !== 1 || node.parameters.length !== 1) return;
  const variables = new Map();
  for (const statement of node.body.statements) {
    if (ts.isVariableStatement(statement)) {
      for (const variable of statement.declarationList.declarations) {
        if (ts.isIdentifier(variable.name)) variables.set(variable.name.text, variable.initializer);
      }
    }
  }
  const identifier = expr => ts.isIdentifier(expr) ? expr.text :
    ts.isPropertyAccessExpression(expr) && expr.name.text === 'value' &&
      ts.isIdentifier(expr.expression) ? expr.expression.text : undefined;
  const memo = init => init && ts.isCallExpression(init) && ts.isIdentifier(init.expression) &&
    ['computed', 'useMemo'].includes(init.expression.text) && ts.isArrowFunction(init.arguments[0])
    ? init.arguments[0].body : undefined;
  const field = (name, type) => ({name: JSON.stringify(name), optional: false, readonly: false, type});
  const sorted = properties => ({properties: properties.sort((a, b) => a.name.localeCompare(b.name))});
  const returned = body => {
    const returns = body.statements.filter(ts.isReturnStatement);
    if (returns.length === 1) return returns[0].expression;
  };
  const result = returned(node.body);
  if (!result || !ts.isObjectLiteralExpression(result)) return;
  const properties = [];
  for (const member of result.properties) {
    if (!member.name || !ts.isIdentifier(member.name)) return;
    const name = member.name.text;
    if (ts.isMethodDeclaration(member) && member.body) {
      const hasValueReturn = n => ts.isReturnStatement(n) && n.expression != null || ts.forEachChild(n, hasValueReturn);
      if (member.asteriskToken || member.modifiers?.length || member.type || hasValueReturn(member.body)) return;
      const parameters = member.parameters.map(arg => ({
        type: arg.type && typeOf(arg.type, 'parameter'),
        optional: !!(arg.questionToken || arg.initializer), rest: !!arg.dotDotDotToken,
      }));
      if (parameters.some(arg => !arg.type)) return;
      properties.push(field(name, {callback: {parameters, returns: 'void'}}));
      continue;
    }
    const value = ts.isGetAccessorDeclaration(member) && member.body ? returned(member.body) :
      ts.isShorthandPropertyAssignment(member) ? member.name : undefined;
    if (!value || !identifier(value)) return;
    const decl = variables.get(identifier(value));
    let expr = memo(decl) ?? decl;
    if (!expr) return;
    while (ts.isParenthesizedExpression(expr)) expr = expr.expression;
    if (!ts.isSatisfiesExpression(expr) || !ts.isObjectLiteralExpression(expr.expression)) return;
    const constraint = ts.isIntersectionTypeNode(expr.type) ? expr.type.types[0] : expr.type;
    const generic = node.typeParameters[0].name.text;
    if (constraint.getText().replaceAll(/\s/gu, '') !== `Partial<TableProps<${generic}>>`) return;
    const picked = [];
    for (const prop of expr.expression.properties) {
      if (!prop.name || !ts.isIdentifier(prop.name)) return;
      const key = prop.name.text;
      const init = ts.isPropertyAssignment(prop) ? prop.initializer :
        ts.isShorthandPropertyAssignment(prop) ? prop.name : undefined;
      if (!init) return;
      const ref = identifier(init);
      let type;
      if (key === 'data' || key === 'columns') {
        const body = memo(variables.get(ref));
        const provider = key === 'data' ? 'getRow' : 'getColumn';
        const usesProvider = n => ts.isCallExpression(n) && (
          ts.isIdentifier(n.expression) ? n.expression.text : n.expression.name?.text
        ) === provider || ts.forEachChild(n, usesProvider);
        if (!body || !usesProvider(body)) return;
        type = {array: {returnOf: provider}};
      } else if (key === 'plugins' && ts.isObjectLiteralExpression(init)) {
        const plugins = [];
        for (const plugin of init.properties) {
          if (!ts.isPropertyAssignment(plugin) || !ts.isIdentifier(plugin.name)) return;
          const fn = variables.get(identifier(plugin.initializer));
          if (!memo(fn) || fn.typeArguments?.length !== 1) return;
          const genericType = typeOf(fn.typeArguments[0], 'return');
          if (!genericType) return;
          plugins.push(field(plugin.name.text, genericType));
        }
        type = sorted(plugins);
      } else if (ts.isConditionalExpression(init) && ts.isStringLiteral(init.whenTrue) &&
          ts.isStringLiteral(init.whenFalse)) {
        type = {literals: [init.whenTrue, init.whenFalse].map(n => JSON.stringify(n.text)).sort()};
      } else if (ts.isStringLiteral(init)) {
        type = {literals: [JSON.stringify(init.text)]};
      } else if (['rowCount', 'rowIndexStart'].includes(key) && ts.isBinaryExpression(init) &&
          init.operatorToken.kind === ts.SyntaxKind.PlusToken && ts.isNumericLiteral(init.right)) {
        type = 'number';
      } else if (['ref', 'scrollWrapper'].includes(key) && ref) {
        // The renderer type is enforced by the satisfies clause and checked
        // again when spreading tableProps into Table in the consumer tests.
        type = {indexedAccess: 'TableProps', key, row: {parameter: 0}};
      } else return;
      picked.push(field(key, type));
    }
    properties.push(field(name, sorted(picked)));
  }
  return sorted(properties);
}

function inferredComponentReturn(node) {
  const name = (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node)) && node.name?.text;
  if (name && /^[A-Z]/u.test(name)) return {library: 'react', symbol: 'JSX.Element', arguments: []};
}

function callSignature(node, typeOf, typeParameters = []) {
  const debug = (reason, detail) => {
    if (!process.env.AUDIT_DEBUG_SIGNATURE) return;
    const source = node.getSourceFile?.().fileName;
    const name = ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) ? node.name?.text :
      node.parent?.name?.text;
    console.error(`SIGNATURE ${source}${name ? `:${name}` : ''} ${reason}`, detail ?? '');
  };
  const generics = [];
  for (const parameter of typeParameters) {
    const constraint = parameter.constraint && typeOf(parameter.constraint, 'constraint');
    const fallback = parameter.default && typeOf(parameter.default, 'default');
    if (parameter.constraint && constraint === undefined || parameter.default && fallback === undefined) {
      debug('generic', parameter.name.text);
      return undefined;
    }
    generics.push({
      ...(constraint !== undefined ? {constraint} : {}),
      ...(fallback !== undefined ? {default: fallback} : {}),
      ...(parameter.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ConstKeyword) ? {const: true} : {}),
    });
  }
  const returns = node.type ? returnShape(node, typeOf) : inferredComponentReturn(node) ?? inferTableWindow(node, typeOf);
  if (returns === undefined) {
    debug('return', node.type?.getText());
    return undefined;
  }
  const parameters = [];
  for (const parameter of node.parameters) {
    if (ts.isIdentifier(parameter.name) && parameter.name.text === 'this') {
      debug('this');
      return undefined;
    }
    const type = parameter.type ? typeOf(parameter.type, 'parameter') : primitiveInitializerType(parameter.initializer);
    if (type === undefined) {
      debug('parameter', parameter.type?.getText() ?? parameter.getText());
      return undefined;
    }
    const optional = parameter.questionToken != null || parameter.initializer != null;
    parameters.push({
      type: optional ? withoutOptionalUndefined(type) : type,
      optional,
      rest: parameter.dotDotDotToken != null,
    });
  }
  return {...(generics.length ? {generics} : {}), parameters, returns};
}

const knownGlobalReferences = new Map([
  ['AbortController', 0], ['AbortSignal', 0], ['AudioContext', 0], ['Date', 0], ['Document', 0], ['DOMRect', 0], ['Element', 0], ['Event', 0], ['File', 0],
  ['Error', 0], ['EventTarget', 0], ['FocusEvent', 0], ['FocusOptions', 0], ['Highlight', 0], ['HTMLDivElement', 0], ['HTMLElement', 0],
  ['HTMLAnchorElement', 0], ['HTMLAudioElement', 0], ['HTMLButtonElement', 0], ['HTMLCanvasElement', 0], ['HTMLDialogElement', 0],
  ['HTMLHeadingElement', 0], ['HTMLImageElement', 0], ['HTMLInputElement', 0], ['HTMLLIElement', 0],
  ['HTMLLabelElement', 0], ['HTMLMediaElement', 0], ['HTMLOListElement', 0], ['HTMLPreElement', 0], ['HTMLQuoteElement', 0], ['HTMLSelectElement', 0], ['HTMLSpanElement', 0],
  ['HTMLTableCellElement', 0], ['HTMLTableElement', 0], ['HTMLTableRowElement', 0], ['HTMLTableSectionElement', 0], ['HTMLTimeElement', 0], ['HTMLUListElement', 0],
  ['HTMLTextAreaElement', 0], ['HTMLVideoElement', 0], ['TouchEvent', 0], ['WheelEvent', 0],
  ['AnimationEvent', 0], ['ClipboardEvent', 0], ['CompositionEvent', 0], ['DragEvent', 0], ['InputEvent', 0],
  ['KeyboardEvent', 0], ['MouseEvent', 0], ['MutationObserverInit', 0], ['MutationRecord', 0], ['Node', 0], ['PointerEvent', 0],
  ['SubmitEvent', 0], ['ToggleEvent', 0], ['TransitionEvent', 0], ['UIEvent', 0],
  ['PropertyKey', 0], ['Range', 0], ['ReferrerPolicy', 0], ['RegExp', 0], ['RegExpExecArray', 0], ['RegExpMatchArray', 0], ['ResizeObserverEntry', 0], ['ShadowRoot', 0], ['SVGElement', 0], ['SVGGElement', 0], ['SVGSVGElement', 0], ['Window', 0],
  ['Intl.Collator', 0], ['Intl.CollatorOptions', 0], ['Intl.DateTimeFormat', 0], ['Intl.DateTimeFormatOptions', 0], ['Intl.DateTimeFormatPart', 0],
  ['Intl.ListFormat', 0], ['Intl.ListFormatOptions', 0], ['Intl.NumberFormat', 0], ['Intl.NumberFormatOptions', 0],
  ['Array', 1], ['Iterable', 1], ['ReadonlyArray', 1], ['Promise', 1], ['Record', 2],
  ['Map', 2], ['ReadonlyMap', 2], ['ReadonlySet', 1], ['Set', 1],
  ['Exclude', 2], ['Extract', 2], ['NonNullable', 1], ['Omit', 2], ['Partial', 1], ['Pick', 2], ['Readonly', 1], ['Required', 1],
]);

// Keep the package and full export name for types whose declarations live
// outside the audited packages. Renderer-specific types stay distinguishable.
const libraryReferences = new Map([
  ['d3-scale', new Set(['ScaleBand', 'ScaleLinear', 'ScaleTime'])],
  ['lexical', new Set([
    'AnyLexicalExtension', 'EditorState', 'EditorThemeClasses', 'Klass', 'LexicalEditor', 'LexicalNode',
    'SerializedEditorState',
  ])],
  ['@lexical/link', new Set(['LinkMatcher'])],
  ['@lexical/markdown', new Set(['Transformer'])],
  ['@lexical/react/LexicalAutoLinkPlugin', new Set(['LinkMatcher'])],
  ['react', new Set([
    'AriaRole', 'AudioHTMLAttributes', 'ChangeEvent', 'ChangeEventHandler', 'ClipboardEvent', 'ComponentProps',
    'ComponentPropsWithoutRef', 'ComponentType', 'Context', 'CSSProperties', 'Dispatch', 'ElementType',
    'FocusEvent', 'FocusEventHandler', 'ForwardedRef',
    'HTMLAttributeReferrerPolicy', 'HTMLAttributes', 'InputHTMLAttributes', 'JSX.Element', 'JSXElementConstructor',
    'KeyboardEvent', 'KeyboardEventHandler', 'VideoHTMLAttributes',
    'Key', 'MouseEvent', 'MouseEventHandler', 'MutableRefObject', 'PointerEvent', 'PointerEventHandler', 'ReactElement', 'ReactNode', 'Ref', 'RefCallback',
    'RefAttributes', 'RefObject', 'SetStateAction', 'SVGProps', 'SyntheticEvent', 'TdHTMLAttributes', 'TextareaHTMLAttributes', 'ThHTMLAttributes', 'TouchEvent', 'WheelEvent',
    'FunctionComponentElement',
  ])],
  ['@stylexjs/stylex', new Set(['CompiledStyles', 'InlineStyles', 'StyleXArray', 'StyleXClassNameFor', 'StyleXStyles', 'StyleXVar', 'VarGroup'])],
  ['vega', new Set(['Config', 'Spec', 'View', 'ViewOptions'])],
  ['vega-lite', new Set(['Config', 'TopLevelSpec'])],
  ['vega-util', new Set(['LoggerInterface'])],
  ['vue', new Set([
    'Component', 'ComponentPublicInstance', 'ComputedRef', 'CSSProperties', 'Events', 'HTMLAttributes', 'InjectionKey', 'MaybeRef',
    'MaybeRefOrGetter', 'Reactive', 'Ref', 'ShallowRef', 'Slot', 'Slots', 'StyleValue', 'TemplateRef',
    'VNode', 'VNodeArrayChildren', 'VNodeChild', 'VNodeRef', 'WatchStopHandle',
  ])],
]);

function entityNameParts(name) {
  return ts.isQualifiedName(name) ? [...entityNameParts(name.left), name.right.text] : [name.text];
}

function libraryReference(library, symbol, args, resolveType) {
  if (!libraryReferences.get(library)?.has(symbol)) return;
  const types = args.map(resolveType);
  if (types.includes(undefined)) return;
  // d3-scale defines Unknown = never when its third argument is omitted.
  if (library === 'd3-scale' && symbol === 'ScaleLinear' && types.length === 2) types.push('never');
  return {library, symbol, arguments: types};
}

function moduleValueName(specifier) {
  const base = specifier.split('/').filter(Boolean).pop() ?? specifier;
  return base.replace(/\.d\.ts$/u, '').replace(/\.(?:[cm]?ts|tsx|vue|[cm]?js)$/u, '');
}

function canonicalTypeofName(name, scope) {
  if (scope.local.has(name)) return name;
  const imported = scope.imports.get(name);
  if (!imported) return name;
  if (imported.name === 'default') return moduleValueName(imported.specifier);
  return imported.name === '*' ? name : imported.name;
}

function typeofImportShape(node) {
  if (!ts.isImportTypeNode(node) || !node.isTypeOf ||
      !ts.isLiteralTypeNode(node.argument) || !ts.isStringLiteral(node.argument.literal)) return;
  const specifier = node.argument.literal.text;
  const qualifier = node.qualifier && entityNameParts(node.qualifier).join('.');
  return {typeof: qualifier || moduleValueName(specifier)};
}

function inferTypeParameters(node, collected = []) {
  if (ts.isInferTypeNode(node)) collected.push(node.typeParameter);
  ts.forEachChild(node, child => {
    inferTypeParameters(child, collected);
  });
  return collected;
}

function complexCallType(node, resolveType, scope, resolveImportedType, position) {
  if (ts.isInferTypeNode(node)) {
    const constraint = node.typeParameter.constraint && resolveType(node.typeParameter.constraint);
    if (node.typeParameter.constraint && constraint === undefined) return;
    return {infer: node.typeParameter.name.text, ...(constraint !== undefined && {constraint})};
  }
  if (ts.isTypeQueryNode(node) && ts.isIdentifier(node.exprName) && !node.typeArguments?.length) {
    return scope.tuples?.get(node.exprName.text) ?? {typeof: canonicalTypeofName(node.exprName.text, scope)};
  }
  const typeOfImport = typeofImportShape(node);
  if (typeOfImport) return typeOfImport;
  if (ts.isImportTypeNode(node) && !node.isTypeOf && node.qualifier &&
      ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) {
    const types = (node.typeArguments ?? []).map(resolveType);
    if (!types.includes(undefined)) {
      const resolved = resolveImportedType?.(node.argument.literal.text, node.qualifier, types, position);
      if (resolved !== undefined) return resolved;
    }
    return libraryReference(node.argument.literal.text, entityNameParts(node.qualifier).join('.'),
      node.typeArguments ?? [], resolveType);
  }
  if (ts.isTypeReferenceNode(node)) {
    const [owner, ...members] = entityNameParts(node.typeName);
    const name = [owner, ...members].join('.');
    const args = node.typeArguments ?? [];
    if (scope.local.has(owner)) return;
    const imported = scope.imports.get(owner);
    if (imported) {
      const root = imported.name === '*' || imported.specifier === 'react' && imported.name === 'default' ? [] : [imported.name];
      return libraryReference(imported.specifier, [...root, ...members].join('.'), args, resolveType);
    }
    // Some published declarations retain the UMD types namespace with no import.
    if (owner === 'React' && members.length && scope.hasReactNamespace) {
      return libraryReference('react', members.join('.'), args, resolveType);
    }
    if (knownGlobalReferences.get(name) !== args.length) return;
    const types = args.map(resolveType);
    if (types.includes(undefined)) return;
    if (name === 'Array' || name === 'ReadonlyArray') return {array: types[0], readonly: name === 'ReadonlyArray'};
    return {reference: name, arguments: types};
  }
  if (ts.isTypeOperatorNode(node) && node.operator === ts.SyntaxKind.KeyOfKeyword) {
    const operand = resolveType(node.type);
    if (operand !== undefined) return {keyof: operand};
  }
  if (ts.isIntersectionTypeNode(node)) {
    const members = node.types.map(resolveType);
    if (!members.includes(undefined)) return {intersection: [...new Set(members.map(member => JSON.stringify(member)))].sort()};
  }
  if (ts.isIndexedAccessTypeNode(node)) {
    if (ts.isImportTypeNode(node.objectType) && node.objectType.isTypeOf &&
        ts.isLiteralTypeNode(node.indexType) && ts.isStringLiteral(node.indexType.literal) &&
        ts.isLiteralTypeNode(node.objectType.argument) && ts.isStringLiteral(node.objectType.argument.literal)) {
      const key = node.indexType.literal.text;
      return {typeof: key === 'default' ? moduleValueName(node.objectType.argument.literal.text) : key};
    }
    const object = resolveType(node.objectType);
    const index = resolveType(node.indexType);
    if (object?.readonly && object.tuple?.length && index === 'number' && object.tuple.every(element => !element.optional && !element.rest)) {
      return unionShape(object.tuple.map(element => element.type));
    }
    const indexValues = literalSet(index);
    if (object?.properties && indexValues) {
      const fields = object.properties.filter(field => indexValues.has(JSON.parse(field.name)));
      if (fields.length) {
        return unionShape(fields.map(field => field.optional
          ? unionShape([field.type, {literals: ['undefined']}]) : field.type));
      }
    }
    if (object !== undefined && index !== undefined) return {object, index};
  }
  const readonly = ts.isTypeOperatorNode(node) && node.operator === ts.SyntaxKind.ReadonlyKeyword;
  const tuple = readonly ? node.type : node;
  if (ts.isTupleTypeNode(tuple)) {
    const elements = tuple.elements.map(element => {
      const optional = ts.isOptionalTypeNode(element) || ts.isNamedTupleMember(element) && element.questionToken != null;
      const rest = ts.isRestTypeNode(element) || ts.isNamedTupleMember(element) && element.dotDotDotToken != null;
      const type = resolveType(ts.isNamedTupleMember(element) || optional || rest ? element.type : element);
      if (type !== undefined) return {type, optional, rest};
    });
    if (!elements.includes(undefined)) return {tuple: elements, readonly};
  }
}

function reactiveCallType(node, position, scope, resolveType) {
  if (!ts.isTypeReferenceNode(node) || !ts.isIdentifier(node.typeName) || node.typeArguments?.length !== 1) return undefined;
  const name = node.typeName.text;
  const [argument] = node.typeArguments;
  if (position === 'return' && name === 'Readonly' && !scope.local.has(name) && !scope.imports.has(name)) {
    const type = resolveType(argument);
    if (type?.vue === 'Ref') return {...type, vue: 'Readonly<Ref>'};
  }
  const imported = scope.imports.get(name);
  if (imported?.specifier !== 'vue') return undefined;
  const allowed = position === 'return' ? ['ComputedRef', 'Ref'] : ['Ref', 'MaybeRef', 'MaybeRefOrGetter'];
  if (!allowed.includes(imported.name)) return undefined;
  const value = resolveType(argument);
  return value === undefined ? undefined : {vue: imported.name, value};
}

function scopedType(node, position, resolveType, inScope, typeParameters) {
  if (ts.isFunctionTypeNode(node)) {
    const parameters = node.typeParameters ?? [];
    const typeOf = parameters.length ? inScope(parameters) : resolveType;
    const callback = callSignature(node, typeOf, parameters);
    return callback && {callback};
  }
  if (ts.isConditionalTypeNode(node)) {
    const inferred = inferTypeParameters(node.extendsType);
    if (process.env.AUDIT_DEBUG_SCOPE && node.getSourceFile().fileName.includes('defineTheme')) {
      console.error(`CONDINFER count=${inferred.length} extends=${node.extendsType.getText().slice(0, 160)}`);
    }
    const trueTypeOf = inferred.length ? inScope(inferred) : resolveType;
    // Conditional operands are compared, not evaluated. Keep project-owned
    // named types nominal there so a large interface's implementation detail
    // cannot make the public conditional shape unresolvable.
    const operandType = part => {
      if (ts.isTypeReferenceNode(part) && ts.isIdentifier(part.typeName) &&
          !typeParameters?.has(part.typeName.text)) {
        const args = part.typeArguments ?? [];
        if (knownGlobalReferences.get(part.typeName.text) !== args.length) {
          const types = args.map(resolveType);
          if (!types.includes(undefined)) return {reference: part.typeName.text, arguments: types};
        }
      }
      return resolveType(part);
    };
    const types = [
      operandType(node.checkType),
      operandType(node.extendsType),
      trueTypeOf(node.trueType, position),
      resolveType(node.falseType),
    ];
    if (!types.includes(undefined)) {
      const [check, extendsType, onTrue, onFalse] = types;
      return {conditional: {check, extends: extendsType, onTrue, onFalse}};
    }
    if (process.env.AUDIT_DEBUG_TYPES) {
      const labels = ['check', 'extends', 'true', 'false'];
      const parts = [node.checkType, node.extendsType, node.trueType, node.falseType];
      console.error(`CONDITIONAL ${node.getSourceFile().fileName}`, types.map((type, index) => type === undefined ? labels[index] : null).filter(Boolean).join(','), parts.map((part, index) => types[index] === undefined ? `${labels[index]}=${part.getText().slice(0, 180)}` : null).filter(Boolean).join(' | '));
    }
  }
  if (ts.isMappedTypeNode(node)) {
    if (node.members?.length || !node.type || !node.typeParameter.constraint) return;
    const constraint = resolveType(node.typeParameter.constraint);
    const resolve = inScope([node.typeParameter]);
    const item = resolve(node.type, position);
    const key = node.nameType && resolve(node.nameType, position);
    if (constraint === undefined || item === undefined || node.nameType && key === undefined) return;
    const modifier = token => token == null ? 'preserve' : token.kind === ts.SyntaxKind.MinusToken ? 'remove' : 'add';
    return {mapped: {
      constraint, item, ...(key !== undefined && {key}), optional: modifier(node.questionToken), readonly: modifier(node.readonlyToken),
    }};
  }
}

function callType(node, position, scope, resolveLiterals, typeParameters, resolveNamed, inScope, importedObjectKeys, resolveImportedType) {
  const {objectKeys} = scope;
  const resolveSpecial = typeParameters && ((type, resolveType) => {
    if (ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName)) {
      if (process.env.AUDIT_DEBUG_SCOPE && type.typeName.text === 'Variant') {
        console.error(`SCOPE Variant has=${typeParameters.has('Variant')} keys=${[...typeParameters.keys()].join(',')}`);
      }
      if (typeParameters.has(type.typeName.text)) return typeParameters.get(type.typeName.text);
    }
    if (ts.isTypeOperatorNode(type) && type.operator === ts.SyntaxKind.KeyOfKeyword &&
        ts.isTypeQueryNode(type.type) && ts.isIdentifier(type.type.exprName) && !type.type.typeArguments?.length) {
      const keys = importedObjectKeys(type.type.exprName.text);
      if (keys) return {literals: keys};
    }
    const shape = reactiveCallType(type, position, scope, resolveType) ??
      complexCallType(type, resolveType, scope, resolveImportedType, position) ?? scopedType(type, position, resolveType, inScope, typeParameters);
    if (shape !== undefined) return shape;
    if (!ts.isTypeReferenceNode(type) || !ts.isIdentifier(type.typeName)) {
      if (process.env.AUDIT_DEBUG_NODES) {
        console.error(`TYPENODE ${type.getSourceFile().fileName} ${ts.SyntaxKind[type.kind]}`, type.getText());
      }
      return;
    }
    const args = (type.typeArguments ?? []).map(resolveType);
    if (!args.includes(undefined)) return resolveNamed(type.typeName.text, args, position);
    if (process.env.AUDIT_DEBUG_NODES) {
      console.error(`TYPENODE ${type.getSourceFile().fileName} ${ts.SyntaxKind[type.kind]}`, type.getText());
    }
  });
  const simple = simpleType(node, objectKeys, resolveLiterals, resolveSpecial);
  return simple ?? reactiveCallType(node, position, scope, argument => simpleType(argument, objectKeys, resolveLiterals));
}

function matchingCurrentView(type, position) {
  const alternatives = position === 'return' ? type.intersection : type.union;
  if (alternatives?.length !== 2) return;
  const members = alternatives.map(member => JSON.parse(member));
  const readonly = position === 'return';
  const ref = members.find(member => member.vue === (readonly ? 'Readonly<Ref>' : 'Ref'));
  if (!ref) return;
  const current = {
    properties: [{name: '"current"', optional: false, readonly, type: ref.value}],
  };
  if (alternatives.includes(JSON.stringify(current))) return current;
}

// The Vue context getters expose the current reactive snapshot without a setter.
// Keep this exception scoped to the properties backed by those getters.
const readonlyGetter = {readonly: false};
const vueReturnFields = new Map([
  ['useChartRange', {file: 'src/Chart/useChartRange.ts', fields: {xDomain: readonlyGetter, yDomain: readonlyGetter}}],
  ['useCommandPaletteContext', {file: 'src/components/CommandPalette/CommandPalette.context.ts', fields: {
    highlightedIndex: readonlyGetter,
    isBusy: readonlyGetter,
    isOpen: readonlyGetter,
    listId: readonlyGetter,
    search: readonlyGetter,
    searchResults: readonlyGetter,
    selectableItems: readonlyGetter,
    value: readonlyGetter,
  }}],
  ['themeProps', {file: 'src/utils/themeProps.ts', fields: {
    class: {name: '"className"'},
  }}],
  ['useDropdownMenuContext', {file: 'src/components/DropdownMenu/menuContext.ts', fields: {
    'drillIn.host': readonlyGetter,
    'drillIn.isCompactTouch': readonlyGetter,
    'drillIn.viewStack': readonlyGetter,
  }}],
  ['useContainerReveal', {file: 'src/composables/useContainerReveal.ts', fields: {
    'getContainerProps.class': {name: '"className"'},
    'getContentRevealProps.class': {name: '"className"'},
  }}],
  ['useNavigationStack', {file: 'src/NavigationStack/navigationContext.ts', fields: {
    depth: readonlyGetter,
  }}],
  ['useResizable', {file: 'src/components/Resizable/useResizable.ts', fields: {
    isCollapsed: readonlyGetter,
    size: readonlyGetter,
  }}],
  ['useTour', {file: 'src/Tour/useTour.ts', fields: {
    activeStepIndex: readonlyGetter,
    isFirstStep: readonlyGetter,
    isLastStep: readonlyGetter,
    stepCount: readonlyGetter,
  }}],
  ['useListWindow', {file: 'src/virtualization/useListWindow.ts', fields: {
    segments: readonlyGetter,
    plan: readonlyGetter,
    isWindowed: readonlyGetter,
    snapshot: readonlyGetter,
  }}],
]);

const vueScheduleFactories = new Set([
  'createScheduleMonthlyView', 'createScheduleWeeklyView', 'createScheduleDayView', 'createScheduleListView',
]);
const selectorOptionBindings = new Map([
  ...['isOptionData', 'isDivider', 'isSection', 'normalizeOption'].map(name => [name, 'src/components/Selector/optionShape.ts']),
  ['getSelectableOptions', 'src/components/Selector/utils.ts'],
]);
const vueContentBindings = new Map([
  ['createMarkdownPlugin', 'src/components/Markdown/Markdown.pluginProtocol.ts'],
  ['createPowerSearchConfig', 'src/components/PowerSearch/powerSearchConfig.ts'],
  ['createStaticSource', 'src/components/Typeahead/createStaticSource.ts'],
  ['formatFilterValue', 'src/components/PowerSearch/format.ts'],
  ['createSwipe', 'src/components/Swipe/createSwipe.ts'],
  ['generateColumns', 'src/components/Table/columnUtils.ts'],
  ['getItemGroup', 'src/utils/groupItems.ts'],
  ['groupItems', 'src/utils/groupItems.ts'],
  ['isRenderable', 'src/utils/isRenderable.ts'],
  ['mergeProps', 'src/utils/mergeProps.ts'],
  ['registerIcons', 'src/components/Icon/registry.ts'],
  ['resolveColumnWidths', 'src/components/Table/columnUtils.ts'],
  ['resolveContextActions', 'src/components/Table/tableContextMenu.ts'],
  ['resolveOperatorLabel', 'src/components/PowerSearch/resolveOperatorLabel.ts'],
  ['renderIconSlot', 'src/components/Icon/renderIconSlot.ts'],
  ['toSearchFilters', 'src/components/Table/plugins/filtering.ts'],
  ['TabBarItem', 'src/TabBar/items.ts'],
  ['useCommandPaletteContext', 'src/components/CommandPalette/CommandPalette.context.ts'],
  ['useIcon', 'src/components/Icon/useIcon.ts'],
  ['useInputStatusIcon', 'src/composables/useInputStatusIcon.ts'],
  ['useLinkify', 'src/components/Link/useLinkify.ts'],
  ['usePopover', 'src/components/Popover/usePopover.ts'],
  ['usePopoverInternal', 'src/components/Popover/usePopover.ts'],
  ['useHoverCard', 'src/components/HoverCard/useHoverCard.ts'],
  ['usePowerSearchConfig', 'src/components/PowerSearch/powerSearchConfig.ts'],
  ['useScheduleContext', 'src/Schedule/context.ts'],
  ['useSchedulePaginationPlugin', 'src/Schedule/plugins.ts'],
  ['useScheduleViewSelectorPlugin', 'src/Schedule/plugins.ts'],
  ['useTableFiltering', 'src/components/Table/plugins/filtering.ts'],
  ['useTooltip', 'src/components/Tooltip/useTooltip.ts'],
  ['useToast', 'src/components/Toast/useToast.ts'],
]);

const themeRendererBindings = new Map([
  ['src/components/Icon/registry.ts', ['getIconRegistry', 'getIcon', 'getExtendedIcon']],
  ['src/theme/defineTheme.ts', ['defineTheme', 'isDefinedTheme']],
  ['src/theme/generateThemeRules.ts', ['generateThemeCSS', 'generateOnMediaCSS', 'generateAdaptationCSS', 'generateThemeRulesSplit']],
  ['src/theme/themeRegistry.ts', ['registerTheme', 'getRegisteredTheme', 'getRegisteredThemes']],
  ['src/theme/tokens.ts', ['resolveThemeToken', 'resolveThemeTokens']],
  ['src/Chart/getChartColors.ts', ['getChartColors']],
  ['src/getChartColors.ts', ['getChartColors']],
]);

const vueComponentContentBindings = new Set([
  'createPowerSearchConfig', 'createStaticSource', 'formatFilterValue', 'getItemGroup', 'groupItems', 'resolveOperatorLabel',
  'toSearchFilters', 'useCommandPaletteContext', 'usePowerSearchConfig', 'useTableFiltering', 'useToast',
]);
const reactNode = {library: 'react', symbol: 'ReactNode', arguments: []};
const isVueContent = (type, symbol) => type?.library === 'vue' && type.symbol === symbol && type.arguments.length === 0;

// These bindings use Vue refs or template ref callbacks at the same call sites
// where the upstream binding reads a React ref or forwards its callback.
const vueRefBindings = new Map([
  ['src/components/Chat/ChatContext.ts', {name: 'useChatComposerContext', current: ['inputControlRef.']}],
  ['src/components/Chat/ChatContext.ts', {name: 'useChatLayoutContext', outputs: ['scrollContainerRef.']}],
  ['src/components/Chat/useChatPasteAsToken.ts', {name: 'useChatPasteAsToken', inputs: ['0.inputRef.']}],
  ['src/components/Chat/useChatComposerTokens.ts', {name: 'useChatComposerTokens', inputs: ['0.editableRef.']}],
  ['src/components/Chat/useChatDictation.ts', {name: 'useChatDictation', inputs: ['0.inputRef.']}],
  ['src/components/Chat/useChatStreamScroll.ts', {name: 'useChatStreamScroll', inputs: ['0.scrollRef.']}],
  ['src/components/HoverCard/useHoverCard.ts', {name: 'useHoverCard', componentCallbacks: ['ref.', 'positionRef.', 'interactionRef.']}],
  ['src/components/Layer/useTouchTrigger.ts', {name: 'useTouchTrigger', inputs: ['0.triggerRef.'], outputs: ['isTouchPointerRef.']}],
  ['src/components/Outline/useOutlineFromDOM.ts', {name: 'useOutlineFromDOM', inputs: ['0.']}],
  ['src/components/Popover/usePopover.ts', {name: 'usePopover', outputs: ['contentRef.']}],
  ['src/components/Popover/usePopover.ts', {name: 'usePopoverInternal', outputs: ['contentRef.']}],
  ['src/components/Selector/useSelectedItemOffset.ts', {name: 'useSelectedItemOffset', inputs: ['0.anchorRef.', '0.listboxRef.']}],
  ['src/components/Text/useTruncation.ts', {name: 'useTruncation', callbacks: ['ref.']}],
  ['src/components/Text/useTruncationTooltipInterest.ts', {name: 'useTruncationTooltipInterest', current: ['interestRef.']}],
  ['src/components/Tooltip/useTooltip.ts', {name: 'useTooltip', componentCallbacks: ['ref.', 'positionRef.', 'interactionRef.']}],
  ['src/components/TreeList/useTreeFocus.ts', {name: 'useTreeFocus', outputs: ['treeRef.']}],
  ['src/composables/useAnimatedLayout.ts', {name: 'useAnimatedLayout', inputs: ['0.containerRef.']}],
  ['src/composables/useAnimator.ts', {name: 'useAnimator', inputs: ['0.']}],
  ['src/composables/useClickableContainer.ts', {name: 'useClickableContainer', inputs: ['0.containerRef.', '0.interactiveRef.']}],
  ['src/composables/useDragToSnapPoints.ts', {name: 'useDragToSnapPoints', inputs: ['0.']}],
  ['src/composables/useFingerScroll.ts', {name: 'useFingerScroll', inputs: ['0.'], directDocument: '0.'}],
  ['src/composables/useActionGroupTracking.ts', {name: 'useActionGroupTracking', inputs: ['0.']}],
  ['src/composables/useFocusTrap.ts', {name: 'useFocusTrap', outputs: ['containerRef.']}],
  ['src/composables/gestures/useGestureRecognizer.ts', {name: 'useGestureRecognizer', inputs: ['0.']}],
  ['src/composables/useGridFocus.ts', {name: 'useGridFocus', outputs: ['gridRef.']}],
  ['src/composables/useGroupPressTracking.ts', {name: 'useGroupPressTracking', inputs: ['0.'], componentCallbacks: ['hitAreaRef.']}],
  ['src/composables/useIndicatorFocusRing.ts', {name: 'useIndicatorFocusRing', inputs: ['0.']}],
  ['src/composables/useInputContainer.ts', {name: 'useInputContainer', inputs: ['0.containerRef.']}],
  ['src/composables/useListFocus.ts', {name: 'useListFocus', outputs: ['listRef.']}],
  ['src/composables/useMenuPress.ts', {name: 'useMenuPress', inputs: ['0.menuRef.', '0.triggerRef.']}],
  ['src/composables/useOverflow.ts', {name: 'useOverflow', componentCallbacks: ['containerRef.', 'measureRef.']}],
  ['src/composables/usePanGesture.ts', {name: 'usePanGesture', inputs: ['0.']}],
  ['src/composables/useTouchHitArea.ts', {name: 'useTouchHitArea', componentCallbacks: ['']}],
  ['src/utils/interactionModality.ts', {name: 'useInteractionModalityTracking', callbacks: ['ref.']}],
  ['src/RefreshControl/useRefreshControl.ts', {name: 'useRefreshControl', callbacks: ['contentRef.', 'indicatorRef.']}],
  ['src/ChartContext.ts', {name: 'useChart', outputs: ['svgRef.']}],
  ['src/Chart/ChartContext.ts', {name: 'useChart', outputs: ['svgRef.']}],
  ['src/virtualization/useListWindow.ts', {name: 'useListWindow', inputs: ['0.focusContainer.', '0.viewport.']}],
].map(([file, {name, ...rule}]) => [`${file}:${name}`, rule]));

const vueNativeEventBindings = new Map([
  ['useTruncationTooltipInterest', {file: 'src/components/Text/useTruncationTooltipInterest.ts', paths: [
    'return:onBlur.', 'return:onFocus.', 'return:onPointerDown.', 'return:onPointerEnter.', 'return:onPointerMove.', 'return:onPointerLeave.',
  ], element: 'HTMLElement'}],
  ['useGridFocus', {file: 'src/composables/useGridFocus.ts', paths: [
    'parameter:0.onPageDown.', 'parameter:0.onPageUp.', 'return:handleFocus.', 'return:handleKeyDown.',
  ]}],
  ['useChatComposerTokens', {file: 'src/components/Chat/useChatComposerTokens.ts', paths: [
    'return:handleKeyDown.', 'return:handlePaste.',
  ]}],
  ['useChatPasteAsToken', {file: 'src/components/Chat/useChatPasteAsToken.ts', paths: ['return:onPaste.'], element: 'HTMLDivElement'}],
  ['useMenuPress', {file: 'src/composables/useMenuPress.ts', paths: [
    'return:menuProps.onPointerDown.', 'return:triggerProps.onPointerDown.', 'return:triggerProps.onContextMenu.',
  ], element: 'HTMLElement'}],
  ['useTreeFocus', {file: 'src/components/TreeList/useTreeFocus.ts', paths: ['return:handleKeyDown.', 'return:handleFocus.']}],
  ['useChart', {file: 'src/Chart/ChartContext.ts', paths: ['return:pointerToData.']}],
]);

function templateRefCallback(type, acceptsComponents = false) {
  const callback = type.callback;
  if (callback?.parameters.length !== 1) return;
  const returns = callback.returns.union?.map(member => JSON.parse(member)) ?? [callback.returns];
  if (!returns.every(value => value === 'void' ||
      value.callback?.parameters.length === 0 && value.callback.returns === 'void')) return;
  const [parameter] = callback.parameters;
  if (parameter.optional || parameter.rest || parameter.type.union?.length !== (acceptsComponents ? 4 : 2)) return;
  const members = parameter.type.union.map(member => JSON.parse(member));
  const nullable = members.some(member => member.literals?.length === 1 && member.literals[0] === 'null');
  const element = members.find(member => member.reference && member.arguments.length === 0 &&
    (!acceptsComponents || member.reference === 'HTMLElement'));
  if (acceptsComponents && !(members.some(member => isVueContent(member, 'ComponentPublicInstance')) &&
      members.some(member => member.reference === 'Element' && member.arguments.length === 0))) return;
  if (element && nullable) return {library: 'react', symbol: 'RefCallback', arguments: [element]};
}

const vueCssProperties = {library: 'vue', symbol: 'CSSProperties', arguments: []};
const vueXStyle = unionShape([vueCssProperties, {array: vueCssProperties, readonly: false}, {literals: ['null', 'undefined']}]);
const styleXStyles = {library: '@stylexjs/stylex', symbol: 'StyleXStyles', arguments: []};
const vueLinkElement = unionShape(['string', {library: 'vue', symbol: 'Component', arguments: []}]);
const entryAnimationClass = unionShape(['string', {literals: ['null']}]);
const cssFieldBindings = new Map([
  ['useContainerReveal', {file: 'src/composables/useContainerReveal.ts', fields: ['return:getContainerProps.style.', 'return:getContentRevealProps.style.']}],
  ['useFieldInputStyling', {file: 'src/components/Field/fieldParts.ts', fields: ['parameter:2.containerStyle.', 'return:container.style.']}],
  ['resolveColumnWidths', {file: 'src/components/Table/columnUtils.ts', fields: ['return:columns.style.']}],
]);

const genericRefValue = {parameter: 0};
const nullValue = {literals: ['null']};
const undefinedValue = {literals: ['undefined']};
const nullableRefValue = unionShape([genericRefValue, nullValue]);
const refCallback = (type, returns) => ({callback: {parameters: [{type, optional: false, rest: false}], returns}});
const iconNamespace = {template: {head: '', spans: [{type: 'string', text: ':'}, {type: 'string', text: ''}]}};
const reactIconComponent = {library: 'react', symbol: 'ComponentType', arguments: [
  {library: 'react', symbol: 'SVGProps', arguments: [{reference: 'SVGSVGElement', arguments: []}]},
]};
const vueVNodeChild = {library: 'vue', symbol: 'VNodeChild', arguments: []};
const vueLazyContent = unionShape([vueVNodeChild, {callback: {parameters: [], returns: vueVNodeChild}}]);
const vueFallthroughAttrs = {properties: [{
  name: '"attrs"', optional: true, readonly: false,
  type: {reference: 'Record', arguments: ['string', 'unknown']},
}]};
const layerXStyle = unionShape([vueCssProperties, {array: vueCssProperties, readonly: false}]);
const readonlySelection = {reference: 'ReadonlySet', arguments: ['string']};
const mutableSelection = {reference: 'Set', arguments: ['string']};
const selectionUpdater = refCallback(unionShape([
  readonlySelection,
  refCallback(readonlySelection, readonlySelection),
]), 'void');
const mergeRefInputs = [
  refCallback(nullableRefValue, 'unknown'),
  {properties: [{name: '"current"', optional: false, readonly: false, type: nullableRefValue}]},
  {vue: 'Ref', value: nullableRefValue},
  nullValue,
];
const mergeRefOutput = refCallback(unionShape([
  genericRefValue, nullValue, {reference: 'Element', arguments: []},
  {library: 'vue', symbol: 'ComponentPublicInstance', arguments: []},
]), unionShape([undefinedValue, {callback: {parameters: [], returns: 'void'}}]));

function normalizeMergedRef(type, position) {
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  const ref = symbol => ({library: 'react', symbol, arguments: [genericRefValue]});
  if (position === 'return' && equal(type, mergeRefOutput)) return ref('RefCallback');
  if (position !== 'parameter') return;
  if (equal(type, unionShape(mergeRefInputs))) return ref('Ref');
  if (type.array && !type.readonly && equal(type.array, unionShape([...mergeRefInputs, undefinedValue]))) {
    return {array: unionShape([ref('Ref'), undefinedValue]), readonly: false};
  }
}

function normalizeRefAlternatives(type, readonlyCurrent = false, acceptsWritable = false) {
  if (type.union?.length !== 2) return;
  const members = type.union.map(member => JSON.parse(member));
  const ref = members.find(member => member.vue === 'Readonly<Ref>' ||
    acceptsWritable && member.vue === 'Ref' ||
    member.reference === 'Readonly' && member.arguments.length === 1 && member.arguments[0].vue === 'Ref');
  if (!ref) return;
  const value = ref.value ?? ref.arguments[0].value;
  const current = {properties: [{name: '"current"', optional: false, readonly: readonlyCurrent, type: value}]};
  if (type.union.includes(JSON.stringify(current))) {
    return {library: 'react', symbol: 'RefObject', arguments: [value]};
  }
}

function normalizeStreamHandleRef(type) {
  const members = type.union?.map(member => JSON.parse(member));
  const writable = members?.find(member => member.vue === 'Ref');
  if (!writable) return;
  const handle = writable.value;
  const current = {properties: [{name: '"current"', optional: false, readonly: false, type: handle}]};
  const accepted = unionShape([writable, current, refCallback(handle, 'unknown'), nullValue, undefinedValue]);
  if (JSON.stringify(type) === JSON.stringify(accepted)) {
    return {library: 'react', symbol: 'MutableRefObject', arguments: [handle]};
  }
}

function normalizeIconContent(type) {
  if (!type.union) return;
  const members = type.union.map(member => JSON.parse(member));
  if (!members.some(member => isVueContent(member, 'VNodeChild')) ||
      !members.some(member => isVueContent(member, 'Component'))) return;
  const allowed = members.every(member => ['VNodeChild', 'VNode', 'Component'].some(symbol => isVueContent(member, symbol)) ||
    member.literals?.every(value => value.startsWith('"')) || JSON.stringify(member) === JSON.stringify(iconNamespace));
  if (allowed) return unionShape([reactNode, reactIconComponent]);
}

function paletteWithPairedTokens(type) {
  if (type.intersection?.length !== 2) return;
  const members = type.intersection.map(part => JSON.parse(part));
  const base = members.find(part => part.reference === 'Omit');
  const additions = members.find(part => part.properties);
  const keys = JSON.stringify({literals: ['"recipe"', '"tokens"']});
  if (!base || JSON.stringify(base.arguments[1]) !== keys || additions?.properties.length !== 2) return;
  const [palette] = base.arguments;
  const recipe = palette.properties?.find(field => field.name === '"recipe"');
  const tokens = palette.properties?.find(field => field.name === '"tokens"');
  const record = tokens?.type.arguments?.[0];
  if (!recipe || !tokens || tokens.type.reference !== 'Readonly' || record?.reference !== 'Record' ||
      record.arguments[0] !== 'string' || !record.arguments[1]?.tuple) return;
  const extended = {...tokens.type, arguments: [{...record, arguments: ['string', unionShape(['string', record.arguments[1]])]}]};
  const accepted = [
    {...recipe, optional: true, readonly: false},
    {...tokens, readonly: false, type: extended},
  ];
  if (JSON.stringify(additions.properties) === JSON.stringify(accepted)) return palette;
}

function unwrapVueCalls(shapes, evidence) {
  const rule = vueReturnFields.get(evidence.name);
  const fields = rule?.file === evidence.local ? rule?.fields : undefined;
  const resizable = evidence.name === 'useResizable' && evidence.local === 'src/components/Resizable/useResizable.ts';
  const chartMark = evidence.local === `src/marks/${evidence.name}.ts` &&
    evidence.upstream === `src/marks/${evidence.name}.tsx`;
  const scheduleFactory = evidence.local === 'src/Schedule/viewFactories.ts' && vueScheduleFactories.has(evidence.name);
  const selectorOptions = selectorOptionBindings.get(evidence.name) === evidence.local;
  const iconSlot = evidence.name === 'renderIconSlot' && evidence.local === 'src/components/Icon/renderIconSlot.ts';
  const themeRenderer = themeRendererBindings.get(evidence.local)?.includes(evidence.name);
  const usesVueContent = chartMark || scheduleFactory || selectorOptions || themeRenderer || vueContentBindings.get(evidence.name) === evidence.local;
  const refs = vueRefBindings.get(`${evidence.local}:${evidence.name}`);
  const nativeEventRule = vueNativeEventBindings.get(evidence.name);
  const entryAnimation = evidence.name === 'useEntryAnimation' && evidence.local === 'src/components/FieldStatus/useEntryAnimation.ts';
  const clickable = evidence.name === 'useClickableContainer' && evidence.local === 'src/composables/useClickableContainer.ts';
  const inputContainer = evidence.name === 'useInputContainer' && evidence.local === 'src/composables/useInputContainer.ts';
  const treeFocus = evidence.name === 'useTreeFocus' && evidence.local === 'src/components/TreeList/useTreeFocus.ts';
  const keyboardHint = evidence.name === 'useKeyboardHint' && evidence.local === 'src/composables/useKeyboardHint.ts';
  const indicatorFocus = evidence.name === 'useIndicatorFocusRing' && evidence.local === 'src/composables/useIndicatorFocusRing.ts';
  const commandPalette = evidence.name === 'useCommandPaletteContext' && evidence.local === 'src/components/CommandPalette/CommandPalette.context.ts';
  const longPress = evidence.name === 'useLongPress' && evidence.local === 'src/composables/useLongPress.ts';
  const listFocus = evidence.name === 'useListFocus' && evidence.local === 'src/composables/useListFocus.ts';
  const chartRange = evidence.name === 'useChartRange' && evidence.local === 'src/Chart/useChartRange.ts';
  const mergeProps = evidence.name === 'mergeProps' && evidence.local === 'src/utils/mergeProps.ts';
  const typeahead = evidence.name === 'useTypeahead' && evidence.local === 'src/components/Selector/hooks.ts';
  const linkElement = evidence.name === 'useLinkComponent' && evidence.local === 'src/components/Link/useLinkComponent.ts';
  const containerReveal = evidence.name === 'useContainerReveal' && evidence.local === 'src/composables/useContainerReveal.ts';
  const fieldStyling = evidence.name === 'useFieldInputStyling' && evidence.local === 'src/components/Field/fieldParts.ts';
  const tooltip = evidence.name === 'useTooltip' && evidence.local === 'src/components/Tooltip/useTooltip.ts';
  const popover = ['usePopover', 'usePopoverInternal'].includes(evidence.name) && evidence.local === 'src/components/Popover/usePopover.ts';
  const hoverCard = evidence.name === 'useHoverCard' && evidence.local === 'src/components/HoverCard/useHoverCard.ts';
  const contextRender = tooltip ? 'renderTooltip' : popover ? 'render' : hoverCard ? 'renderHoverCard' : undefined;
  const tableFilters = evidence.name === 'toSearchFilters' && evidence.local === 'src/components/Table/plugins/filtering.ts';
  const filterRenderer = tableFilters || usesVueContent && (
    evidence.local?.startsWith('src/components/PowerSearch/') || evidence.name === 'useTableFiltering');
  const mergesRefs = ['mergeRefs', 'useMergedRefs'].includes(evidence.name) && evidence.local === 'src/composables/useMergedRefs.ts';
  const css = cssFieldBindings.get(evidence.name);
  const cssFields = css?.file === evidence.local ? css.fields : undefined;
  function unwrap(type, position, path = '') {
    if (evidence.name === 'useTruncationTooltipInterest' &&
        evidence.local === 'src/components/Text/useTruncationTooltipInterest.ts') {
      if (position === 'parameter' && path === '2.') return normalizeRefAlternatives(type, false, true) ?? type;
      if (position === 'return' && path === 'tooltip.' && type.typeof === 'TruncationTooltipSurface') {
        return {typeof: 'UndescribedTooltip'};
      }
    }
    if (evidence.name === 'useTruncationTooltipInterest' && evidence.local === 'src/components/Text/useTruncationTooltipInterest.ts' &&
        position === 'return' && ['isWanted.', 'tooltip.'].includes(path) && type.reference === 'Readonly' &&
        type.arguments[0]?.vue === 'Ref') return unwrap(type.arguments[0].value, position, path);
    if (evidence.name === 'useTableSelectionState' && evidence.local === 'src/components/Table/plugins/selection.ts' && position === 'parameter') {
      if (path === '0.selectedKeys.' && JSON.stringify(type) === JSON.stringify(readonlySelection)) return mutableSelection;
      if (path === '0.setSelectedKeys.' && JSON.stringify(type) === JSON.stringify(selectionUpdater)) {
        return {library: 'react', symbol: 'Dispatch', arguments: [
          {library: 'react', symbol: 'SetStateAction', arguments: [mutableSelection]},
        ]};
      }
    }
    if (themeRenderer && evidence.name === 'defineTheme' && position === 'parameter' && path === '0.palette.') {
      return paletteWithPairedTokens(type) ?? type;
    }
    if (mergeProps && isVueContent(type, 'CSSProperties')) {
      return {library: 'react', symbol: 'CSSProperties', arguments: []};
    }
    if (inputContainer && position === 'parameter' && path === '0.inputRef.') {
      const mapped = normalizeRefAlternatives(type, true);
      if (mapped) return mapped;
    }
    if (resizable && ['parameter', 'constraint'].includes(position) && /^(0\.)?containerRef\.$/u.test(path)) {
      const mapped = normalizeRefAlternatives(type, true, true);
      if (mapped) return mapped;
    }
    if (evidence.name === 'useLinkify' && usesVueContent && position === 'return' && path === '' &&
        type.union?.length === 2) {
      const members = type.union.map(member => JSON.parse(member));
      if (members.includes('string') && members.some(member => isVueContent(member, 'VNode'))) return reactNode;
    }
    if (chartMark && evidence.name === 'streamGL' && position === 'parameter' && path === '0.handleRef.') {
      return normalizeStreamHandleRef(type) ?? type;
    }
    if (mergesRefs) {
      const merged = normalizeMergedRef(type, position);
      if (merged) return merged;
    }
    if (position === 'parameter' && refs?.inputs?.includes(path)) {
      const ref = type.reference === 'Readonly' && type.arguments.length === 1 ? type.arguments[0] : type;
      if (ref.vue === 'Ref' || ref.vue === 'Readonly<Ref>' || ref.vue === 'MaybeRefOrGetter') {
        let current = withoutOptionalUndefined(ref.value);
        const editable = {reference: 'HTMLElement', arguments: []};
        if (evidence.name === 'useChatComposerTokens' && path === '0.editableRef.' &&
            JSON.stringify(current) === JSON.stringify(unionShape([editable, nullValue]))) {
          current = unionShape([{reference: 'HTMLDivElement', arguments: []}, nullValue]);
        }
        const refObject = {library: 'react', symbol: 'RefObject', arguments: [current]};
        if (refs.directDocument === path) {
          const document = current.union?.map(member => JSON.parse(member))
            .find(member => member.reference === 'Document' && member.arguments.length === 0);
          if (document) return unionShape([refObject, document]);
        }
        return refObject;
      }
    }
    if (position === 'return' && refs?.callbacks?.includes(path)) {
      const callback = templateRefCallback(type);
      if (callback) return callback;
    }
    if (position === 'return' && refs?.componentCallbacks?.includes(path)) {
      const callback = templateRefCallback(type, true);
      if (callback) return callback;
    }
    if (position === 'return' && refs?.outputs?.includes(path)) {
      const value = ['Readonly<Ref>', 'Ref'].includes(type.vue) ? type.value
        : type.library === 'vue' && type.symbol === 'ShallowRef' && type.arguments.length === 1 ? type.arguments[0] : undefined;
      if (value !== undefined) return {library: 'react', symbol: 'RefObject', arguments: [value]};
    }
    const [currentField] = type.properties ?? [];
    if (position === 'return' && refs?.current?.includes(path) && type.properties?.length === 1 &&
        currentField.name === '"current"' && !currentField.readonly && !currentField.optional) {
      return {library: 'react', symbol: 'RefObject', arguments: [currentField.type]};
    }
    const nativeClickable = clickable && position === 'parameter' && path === '0.onClick.' ||
      (clickable || inputContainer) && position === 'return' && ['onClick.', 'onMouseUp.', 'onPointerDown.'].includes(path);
    const nativeKeyboard = keyboardHint && position === 'return' && ['onBlur.', 'onFocus.', 'onKeyDown.'].includes(path);
    const nativeIndicator = indicatorFocus && position === 'return' && path === 'focusProps.onFocus.';
    const nativeCommand = commandPalette && position === 'return' && path === 'onKeyDown.';
    const nativeListFocus = listFocus && position === 'return' && ['handleKeyDown.', 'handleFocus.', 'ownsEvent.'].includes(path);
    const nativeLongPress = longPress && position === 'return' && /^(onTouch(Start|Move|End|Cancel))\.$/u.test(path);
    if (nativeEventRule?.file === evidence.local && nativeEventRule.paths.includes(`${position}:${path}`) && type.callback) {
      const [first, ...rest] = type.callback.parameters;
      if (['FocusEvent', 'KeyboardEvent', 'ClipboardEvent', 'PointerEvent', 'MouseEvent'].includes(first?.type.reference) &&
          !first.type.arguments.length) {
        const event = {library: 'react', symbol: first.type.reference, arguments: nativeEventRule.element
          ? [{reference: nativeEventRule.element, arguments: []}] : []};
        const adaptsOptionalFocus = treeFocus && path === 'handleFocus.';
        return {callback: {...type.callback, parameters: [{...first, type: event,
          ...(adaptsOptionalFocus && {optional: false})}, ...rest]}};
      }
    }
    if (typeahead && position === 'return' && path === 'onKeyDown.' && type.callback) {
      const [event] = type.callback.parameters;
      if (type.callback.parameters.length === 1 && event.type.reference === 'KeyboardEvent' && !event.type.arguments.length) {
        const native = unionShape([event.type, {library: 'react', symbol: 'KeyboardEvent', arguments: []}]);
        return {callback: {...type.callback, parameters: [{...event, type: native}]}};
      }
    }
    if (type.callback && (nativeClickable || nativeKeyboard || nativeIndicator || nativeCommand || nativeListFocus || nativeLongPress)) {
      const callback = type.callback;
      const [first, ...rest] = callback.parameters;
      const native = first?.type.reference;
      const events = nativeClickable ? ['MouseEvent', 'PointerEvent'] : nativeLongPress ? ['TouchEvent'] : ['FocusEvent', 'KeyboardEvent'];
      if (events.includes(native) && first.type.arguments.length === 0) {
        const element = {reference: 'HTMLElement', arguments: []};
        const event = {library: 'react', symbol: native, arguments: nativeKeyboard || nativeCommand || nativeListFocus || nativeLongPress ? [] : [element]};
        return {callback: {...callback, parameters: [{...first, type: event}, ...rest]}};
      }
    }
    // The Vue preset supplies a native CSS class with the same scoped animation.
    if (entryAnimation && position === 'return' && path === '' && type.vue === 'ComputedRef' &&
        JSON.stringify(type.value) === JSON.stringify(entryAnimationClass)) {
      return unionShape([styleXStyles, {literals: ['null']}]);
    }
    if (fieldStyling && (position === 'parameter' && path === '2.containerXstyle.' ||
        position === 'return' && path === 'container.xstyle.') && JSON.stringify(type) === JSON.stringify(vueXStyle)) {
      return styleXStyles;
    }
    if (cssFields?.includes(`${position}:${path}`) && isVueContent(type, 'CSSProperties')) {
      return {library: 'react', symbol: 'CSSProperties', arguments: []};
    }
    if (popover && position === 'parameter') {
      if (path === '0.anchorRef.') return normalizeRefAlternatives(type) ?? type;
      if (path === '0.style.' && isVueContent(type, 'CSSProperties')) {
        return {library: 'react', symbol: 'CSSProperties', arguments: []};
      }
      if (path === '0.xstyle.' && JSON.stringify(type) === JSON.stringify(vueXStyle)) return styleXStyles;
    }
    if (popover && position === 'return') {
      if (path === 'triggerRef.' && type.callback?.returns === 'void') {
        const callback = templateRefCallback(type, true);
        if (callback) return refCallback(unionShape([callback.arguments[0], nullValue]), 'void');
      }
    }
    if (chartRange && position === 'return' && path === 'push.' && type.callback?.parameters.length === 3) {
      const [x, y, stream] = type.callback.parameters;
      const ref = normalizeRefAlternatives(stream.type, true);
      if (ref) return {callback: {...type.callback, parameters: [x, y, {...stream, type: ref}]}};
    }
    if (contextRender && position === 'return') {
      if (path === `${contextRender}.` && (isVueContent(type, 'VNode') ||
          (popover || hoverCard) && JSON.stringify(type) === JSON.stringify(vueLazyContent))) return reactNode;
      if (hoverCard && path === 'renderHoverCard.' && type.intersection?.length === 2 &&
          type.intersection.includes(JSON.stringify(vueFallthroughAttrs))) {
        const options = type.intersection.map(member => JSON.parse(member)).find(member => member.reference === 'Omit');
        if (options) return unwrap(options, position, path);
      }
      if (path === `${contextRender}.style.` && isVueContent(type, 'CSSProperties')) {
        return {library: 'react', symbol: 'CSSProperties', arguments: []};
      }
      if (path === `${contextRender}.xstyle.` && JSON.stringify(withoutOptionalUndefined(type)) === JSON.stringify(layerXStyle)) return styleXStyles;
      if ((path === `${contextRender}.onMouseEnter.` || path === `${contextRender}.onMouseLeave.`) &&
          JSON.stringify(type) === JSON.stringify(refCallback({reference: 'MouseEvent', arguments: []}, 'void'))) {
        return {library: 'react', symbol: 'MouseEventHandler', arguments: [{reference: 'HTMLElement', arguments: []}]};
      }
      if (path === `${contextRender}.` && type.properties?.some(field => field.name === '"aria-label"' && field.optional && field.type === 'string')) {
        type = {...type, properties: type.properties.filter(field => !(field.name === '"ariaLabel"' && field.optional && field.type === 'string'))};
      }
    }
    const current = matchingCurrentView(type, position);
    if (current) return current;
    if (type.vue) return unwrap(type.value, position, path);
    if (keyboardHint && position === 'return' && path === 'hintElement.' && isVueContent(type, 'VNode')) return reactNode;
    if (linkElement && (position === 'parameter' && path === '0.' || position === 'return' && path === '') &&
        JSON.stringify(withoutOptionalUndefined(type)) === JSON.stringify(vueLinkElement)) {
      return {library: 'react', symbol: 'ElementType', arguments: []};
    }
    if (usesVueContent) {
      if (iconSlot && position === 'parameter' && path === '0.' || selectorOptions && (path === 'icon.' || path.endsWith('.icon.'))) {
        const icon = normalizeIconContent(type);
        if (icon) return icon;
      }
      if (isVueContent(type, 'VNodeChild')) return reactNode;
      if (filterRenderer && path.endsWith('.Editor.') &&
          type.library === 'vue' && type.symbol === 'Component' && type.arguments.length === 1) {
        return {library: 'react', symbol: 'ComponentType', arguments: type.arguments.map(argument => unwrap(argument, position, path))};
      }
      // The view factory hands its single-props renderer to the Schedule host.
      if (scheduleFactory && position === 'return' && path === 'component.' &&
          type.library === 'vue' && type.symbol === 'Component' && type.arguments.length === 1) {
        return {callback: {
          parameters: [{type: unwrap(type.arguments[0], position, path), optional: false, rest: false}],
          returns: reactNode,
        }};
      }
      if ((evidence.name === 'registerIcons' || themeRenderer) && type.generatedIconGlyph) return reactNode;
      if (type.reference && type.arguments.length) {
        return {...type, arguments: type.arguments.map(argument => unwrap(argument, position, path))};
      }
      if (type.mapped) {
        return {mapped: {...type.mapped, item: unwrap(type.mapped.item, position, path)}};
      }
      if (type.conditional) {
        const {onTrue, onFalse, ...test} = type.conditional;
        return {conditional: {
          ...test,
          onTrue: unwrap(onTrue, position, path),
          onFalse: unwrap(onFalse, position, path),
        }};
      }
      if (type.union?.length === 2) {
        const members = type.union.map(member => JSON.parse(member));
        if ((selectorOptions || vueComponentContentBindings.has(evidence.name)) && members.some(member => isVueContent(member, 'VNodeChild')) &&
            members.some(member => isVueContent(member, 'Component'))) return reactNode;
        // The status icon renders an element, a fragment or nothing.
        if (evidence.name === 'useInputStatusIcon' && position === 'return' && path === 'statusIcon.' &&
            members.some(member => isVueContent(member, 'VNode')) &&
            members.some(member => member.literals?.length === 1 && member.literals[0] === 'null')) return reactNode;
      }
      if (type.array !== undefined) {
        // The traversal accepts Vue's readonly data as well as mutable arrays.
        const selectorInput = selectorOptions && evidence.name === 'getSelectableOptions' && position === 'parameter' && path === '0.';
        return {array: unwrap(type.array, position, path), readonly: selectorInput ? false : type.readonly};
      }
      if ((selectorOptions || themeRenderer) && type.predicate?.type) {
        return {predicate: {...type.predicate, type: unwrap(type.predicate.type, position, path)}};
      }
    }
    if ((usesVueContent || containerReveal) && type.callback) {
      return {callback: {
        ...type.callback,
        parameters: type.callback.parameters.map(parameter => ({...parameter, type: unwrap(parameter.type, position, path)})),
        returns: unwrap(type.callback.returns, position, path),
      }};
    }
    if (usesVueContent || resizable || (fields || refs?.current || refs?.outputs) && position === 'return') {
      const members = alternatives => alternatives.map(member => unwrap(JSON.parse(member), position, path));
      if (type.union) return unionShape(members(type.union));
      if (type.intersection) return {intersection: members(type.intersection).map(member => JSON.stringify(member)).sort()};
    }
    if (fields && position === 'return' && type.reference === 'Record' && type.arguments.length === 2) {
      const [key, value] = type.arguments;
      return {...type, arguments: [key, unwrap(value, position, path)]};
    }
    if (type.properties) return {...type, properties: type.properties.map(field => {
      const property = path + (field.name.startsWith('"') ? JSON.parse(field.name) : field.name);
      const value = unwrap(field.type, position, `${property}.`);
      const adaptation = position === 'return' && fields && Object.hasOwn(fields, property) ? fields[property] : undefined;
      return {...field, ...adaptation, type: field.optional ? withoutOptionalUndefined(value) : value};
    })};
    return type;
  }
  // The composer reads defaultPrevented on the event supplied by its renderer.
  const usesNativeEvents = evidence.name === 'composeEventHandlers' && evidence.local === 'src/composables/composeEventHandlers.ts';
  const unwrapGeneric = parameter => {
    const {constraint, default: fallback} = parameter;
    if (usesNativeEvents && constraint?.reference === 'Event' && constraint.arguments.length === 0) {
      return {...parameter, constraint: {library: 'react', symbol: 'SyntheticEvent', arguments: []}};
    }
    if (!usesVueContent && !resizable) return parameter;
    return {
      ...parameter,
      ...(constraint !== undefined && {constraint: unwrap(constraint, 'constraint')}),
      ...(fallback !== undefined && {default: unwrap(fallback, 'default')}),
    };
  };
  // The external tree-element overload is a Vue-only ref binding. Keep it
  // visible in the report while matching the portable direct-call overload.
  const contracts = treeFocus && shapes.length === 2 && shapes[0].parameters[0]?.type.intersection?.some(member => {
    const {properties} = JSON.parse(member);
    return properties?.length === 1 && properties[0].name === '"treeEl"' && properties[0].type.vue === 'Ref';
  }) ? shapes.slice(1) : shapes;
  return contracts.map(({generics, parameters, returns}) => ({
    ...(generics && {generics: generics.map(unwrapGeneric)}),
    parameters: parameters.map((parameter, index) => {
      const value = unwrap(parameter.type, 'parameter', `${index}.`);
      return {...parameter, type: parameter.optional ? withoutOptionalUndefined(value) : value};
    }),
    returns: unwrap(returns, 'return'),
  }));
}

function matchesVueCallSignatures(expected, actual, evidence) {
  const adapted = unwrapVueCalls(actual, evidence);
  if (JSON.stringify(expected) === JSON.stringify(adapted) || matchesRendererReturn(expected, actual, evidence)) return true;
  // These bindings hold a row or event type through generic callbacks.
  // Compare the full generic constraints, parameter list and result, with
  // Vue's renderer types at the call sites (including nested row renderers).
  if (evidence.local === 'src/components/Table/plugins/filtering.ts' && evidence.name === 'useTableFiltering' ||
      evidence.local === 'src/utils/useFocusAcrossSwap.ts' && evidence.name === 'useFocusAcrossSwap' ||
      evidence.local === `src/marks/${evidence.name}.ts` && ['follow', 'streamGL'].includes(evidence.name) ||
      /^useTable(RowExpansionDataSource|TreeDataSource|ServerPagination|Prefetch|InfinityVirtualization)$/u.test(evidence.name) &&
        evidence.local === `src/${evidence.name.slice(3).replace(/Virtualization$/u, '')}/${evidence.name}.ts`) {
    if (matchesRendererCalls(expected, actual)) return true;
  }
  if (evidence.name === 'useTruncationTooltipInterest' &&
      evidence.local === 'src/components/Text/useTruncationTooltipInterest.ts' && adapted.length === 1) {
    // The extra 0.7.17 hover handler must have the same signature as the
    // current movement handler. Neither an absent move nor a wrong type passes.
    const fields = adapted[0].returns.properties;
    const enter = fields?.find(f => f.name === '"onPointerEnter"');
    const move = fields?.find(f => f.name === '"onPointerMove"');
    if (move && enter && !enter.optional && JSON.stringify(enter.type) === JSON.stringify(move.type) &&
        !expected[0].returns.properties?.some(f => f.name === enter.name)) {
      const returns = {properties: fields.filter(f => f !== enter)};
      return matchesRendererCalls(expected, [{...adapted[0], returns}]);
    }
  }
  if (evidence.name === 'layerClickBoundary' && evidence.local === 'src/components/Layer/layerClickBoundary.ts') {
    return matchesBoundaryEvents(expected, actual);
  }
  if (evidence.name === 'useLayer' && evidence.local === 'src/components/Layer/useLayer.ts') {
    return matchesLayerRenderer(expected, actual);
  }
  if (evidence.name === 'useIndicator' && evidence.local === 'src/components/Indicator/indicatorRegistry.ts') {
    return matchesIndicatorHook(expected, actual);
  }
  if (evidence.name === 'getIndicator' && evidence.local === 'src/components/Indicator/indicatorRegistry.ts') {
    return matchesIndicatorLookup(expected, actual);
  }
  if (evidence.name === 'useChart' && evidence.local === 'src/Chart/ChartContext.ts') {
    return matchesLabChartReturn(expected, adapted);
  }
  if (evidence.name === 'useLightbox' && evidence.local === 'src/components/Lightbox/useLightbox.ts') {
    return matchesLightboxCalls(expected, actual);
  }
  if (evidence.name === 'useScrollableArea' && evidence.local === 'src/composables/useScrollableArea.ts') {
    return matchesScrollableAreaCalls(expected, actual);
  }
  if (evidence.name === 'useCombobox' && evidence.local === 'src/components/Selector/hooks.ts' ||
      evidence.name === 'useMultiCombobox' && evidence.local === 'src/components/MultiSelector/hooks.ts') {
    return matchesComboboxCalls(expected, actual, evidence.name === 'useMultiCombobox');
  }
  if (evidence.name === 'useListReorderScope' && evidence.local === 'src/components/List/ListReorderScope.ts') {
    const [pinned] = expected;
    const [vue] = actual;
    const parts = vue?.returns.intersection?.map(member => JSON.parse(member));
    const ref = parts?.find(member => member.vue === 'ComputedRef');
    if (expected.length !== 1 || actual.length !== 1 || parts?.length !== 2 || !ref ||
        !matchesListReorderContext(pinned.returns, ref.value)) return false;
    return matchesRendererCalls(expected, [{...vue, returns: pinned.returns}]);
  }
  const imperativeDialog = evidence.name === 'useImperativeDialog' &&
    evidence.local === 'src/components/Dialog/useImperativeDialog.ts';
  const imperativeAlert = evidence.name === 'useImperativeAlertDialog' &&
    evidence.local === 'src/components/AlertDialog/useImperativeAlertDialog.ts';
  if (imperativeDialog || imperativeAlert) return matchesImperativeDialogCalls(expected, actual, imperativeAlert);
  if (evidence.local === vueContentBindings.get(evidence.name) &&
      ['resolveOperatorLabel', 'createPowerSearchConfig', 'usePowerSearchConfig', 'formatFilterValue'].includes(evidence.name)) {
    return matchesRendererCalls(expected, adapted.slice(0, expected.length));
  }
  const tableFiltering = evidence.name === 'useTableFiltering' && evidence.local === 'src/components/Table/plugins/filtering.ts';
  const tableRowStatus = evidence.name === 'useTableRowStatus' && evidence.local === 'src/components/Table/plugins/misc.ts';
  if (tableFiltering || tableRowStatus) return matchesTableConfig(expected, adapted, tableFiltering);
  if (evidence.local?.startsWith('src/components/Table/plugins/') && /^useTable[A-Z]/u.test(evidence.name) ||
      evidence.local === 'src/components/Table/useBaseTablePlugins.ts' && evidence.name === 'useBaseTablePlugins' ||
      evidence.local === `src/components/Chat/${evidence.name}.ts` && ['useChatComposerTokens', 'useChatDictation', 'useChatPasteAsToken'].includes(evidence.name) ||
      evidence.name === 'usePopoverInternal' && evidence.local === 'src/components/Popover/usePopover.ts' ||
      evidence.name === 'useOverlay' && evidence.local === 'src/components/Overlay/useOverlay.ts') {
    return matchesRendererCalls(expected, adapted);
  }
  if (!themeRendererBindings.get(evidence.local)?.includes(evidence.name)) return false;
  const project = shape => componentTypeShape(shape, new Map(), indicatorRendererShape);
  const candidate = evidence.local === 'src/components/Icon/registry.ts' ? definedIconSources(adapted) : adapted;
  return JSON.stringify(project(expected)) === JSON.stringify(project(candidate));
}

function matchesBoundaryEvents(expected, actual) {
  if (expected.length !== 1 || actual.length !== 1) return false;
  const [data, record] = expected[0].returns.intersection?.map(s => JSON.parse(s)) ?? [];
  if (!data || record?.reference !== 'Record' || !record.arguments[0]?.literals) return false;
  const reactKeys = record.arguments[0].literals.map(k => JSON.parse(k));
  const vueKeys = reactKeys.map(name => name === 'onDoubleClick' ? 'onDblclick'
    : name.slice(0, 3) + name.slice(3).toLowerCase());
  const keys = {literals: [...new Set([...reactKeys, ...vueKeys])].sort().map(k => JSON.stringify(k))};
  const callback = record.arguments[1].callback;
  const event = callback?.parameters[0];
  if (callback?.parameters.length !== 1 || event?.type?.library !== 'react' || event.type.symbol !== 'SyntheticEvent') return false;
  const native = {...callback, parameters: [{...event, type: {reference: 'Event', arguments: []}}]};
  const returns = {intersection: [JSON.stringify(data), JSON.stringify({...record, arguments: [keys, {callback: native}]})]};
  return matchesRendererCalls([{...expected[0], returns}], actual);
}

function matchesLightboxCalls(expected, actual) {
  const [pinned] = expected;
  const [vue] = actual;
  if (expected.length !== 1 || actual.length !== 1 || pinned.parameters.length !== 1 || vue.parameters.length !== 1) return false;
  const [input] = vue.parameters;
  const upstream = pinned.parameters[0].type;
  const local = input.type.vue === 'MaybeRefOrGetter' && input.type.value;
  if (!local || upstream.extends?.length !== 1 || local.extends?.length !== 2 ||
      upstream.properties?.length !== 1 || upstream.properties[0].name !== '"media"' || local.properties?.length !== 1 ||
      !vueTypeEquivalent({properties: upstream.properties}, {properties: local.properties})) return false;
  const oldOptions = JSON.parse(upstream.extends[0]);
  const localOptions = local.extends.map(parent => JSON.parse(parent));
  const declared = localOptions.find(parent => parent.reference === 'Omit' && parent.arguments[0].properties);
  const attrs = localOptions.find(parent => parent.reference === 'Omit' && parent.arguments[0].library === 'vue' &&
    parent.arguments[0].symbol === 'HTMLAttributes');
  const controlKeys = ['defaultIndex', 'index', 'isOpen', 'media'];
  const keysEqual = (shape, keys) => JSON.stringify([...(literalSet(shape) ?? [])].sort()) === JSON.stringify(keys);
  if (oldOptions.reference !== 'Omit' || !declared || !attrs ||
      !keysEqual(oldOptions.arguments[1], [...controlKeys, 'onIndexChange', 'onOpenChange']) ||
      !keysEqual(declared.arguments[1], controlKeys) ||
      JSON.stringify(attrs.arguments[1].keyof) !== JSON.stringify(declared.arguments[0])) return false;
  const [oldProps] = oldOptions.arguments;
  if (!matchingNativeBase(oldProps, {element: 'HTMLDialogElement', omitted: []})) return false;
  const remaining = (properties, prefix) => ({properties: properties.filter(field => !prefix.includes(JSON.parse(field.name)))});
  const declaredProps = remaining(declared.arguments[0].properties, controlKeys);
  const wanted = remaining(oldProps.properties, [...controlKeys, 'onIndexChange', 'onOpenChange']);
  if (!vueTypeEquivalent(wanted, declaredProps) || declaredProps.properties.some(field =>
    !field.optional || !['className', 'data-testid', 'elementRef', 'hasAutoPlay', 'hasZoom', 'style', 'xstyle'].includes(JSON.parse(field.name)))) return false;
  return matchesRendererCalls(expected, [{...vue, parameters: [{...input, type: upstream}]}]);
}

function matchesImperativeDialogCalls(expected, actual, alert) {
  if (expected.length !== 1 || actual.length !== 1) return false;
  const [pinned] = expected;
  const [vue] = actual;
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  const named = (shape, name) => shape.properties?.find(field => field.name === JSON.stringify(name))?.type;
  const show = call => named(call.returns, 'show')?.callback;
  const localShow = show(vue);
  const pinnedShow = show(pinned);
  const keys = alert ? ['isOpen', 'onOpenChange'] : ['children', 'isOpen', 'onOpenChange'];
  if (localShow?.parameters.length !== (alert ? 1 : 2) || pinnedShow?.parameters.length !== localShow.parameters.length) return false;
  const keysMatch = value => equal([...(literalSet(value) ?? [])].sort(), keys);
  const element = {reference: 'HTMLDialogElement', arguments: []};
  const nativeAttrs = type => type?.reference === 'Omit' &&
    equal(type.arguments, [{library: 'vue', symbol: 'HTMLAttributes', arguments: [element]}, {literals: ['"children"']}]);
  function checkedOptions(upstream, local) {
    const parts = alert ? local.intersection?.map(part => JSON.parse(part)) : [local];
    const options = parts?.find(part => part.reference === 'Omit' && keysMatch(part.arguments[1]));
    if (upstream.reference !== 'Omit' || !keysMatch(upstream.arguments[1]) || !options) return false;
    const [wanted] = upstream.arguments;
    const [candidate] = options.arguments;
    if (!matchingNativeBase(wanted, {element: element.reference, omitted: []}) || !candidate.properties) return false;
    if (alert) {
      const attrs = parts.find(part => part.reference === 'Omit' && part.arguments[1]?.keyof);
      const ref = parts.find(part => part.properties?.length === 1 && part.properties[0].name === '"ref"');
      if (parts.length !== 3 || !attrs || !ref?.properties[0].optional ||
          !equal(attrs.arguments[1].keyof, candidate) ||
          !vueTypeEquivalent(named(wanted, 'ref'), withoutOptionalUndefined(named(ref, 'ref'))) ||
          !nativeAttrs(attrs.arguments[0])) return false;
    } else if (candidate.extends?.length !== 1 || !nativeAttrs(JSON.parse(candidate.extends[0]))) {
      return false;
    }
    const filtered = properties => ({properties: properties.filter(field => !keys.includes(JSON.parse(field.name)))});
    const required = filtered(wanted.properties);
    const declared = filtered(candidate.properties);
    const allowed = new Set([...required.properties.map(field => JSON.parse(field.name)),
      'className', 'data-testid', 'elementRef', 'style']);
    return declared.properties.every(field => allowed.has(JSON.parse(field.name))) &&
      vueTypeEquivalent(required, declared);
  }
  const pinnedOptions = pinnedShow.parameters.at(-1);
  const localOptions = localShow.parameters.at(-1);
  if (pinnedOptions.optional !== localOptions.optional || !checkedOptions(pinnedOptions.type, localOptions.type)) return false;
  if (vue.parameters.length !== (alert ? 0 : 1) || pinned.parameters.length !== vue.parameters.length) return false;
  if (!alert && (!vue.parameters[0].optional || !checkedOptions(pinned.parameters[0].type, vue.parameters[0].type))) return false;
  const projectedShow = {
    ...localShow,
    parameters: [...localShow.parameters.slice(0, -1), {...localOptions, type: pinnedOptions.type}],
  };
  const returns = {...vue.returns, properties: vue.returns.properties.map(field =>
    field.name === '"show"' ? {...field, type: {callback: projectedShow}} : field)};
  const parameters = vue.parameters.map((parameter, index) => ({...parameter, type: pinned.parameters[index].type}));
  return matchesRendererCalls(expected, [{...vue, parameters, returns}]);
}

function matchesScrollableAreaCalls(expected, actual) {
  if (expected.length !== 1 || actual.length !== 1) return false;
  const [pinned] = expected;
  const [vue] = actual;
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  const element = {reference: 'HTMLElement', arguments: []};
  const parameter = {scopedParameter: {depth: 0, index: 0}};
  const reactRef = {library: 'react', symbol: 'RefAttributes', arguments: [parameter]};
  const vueRef = {vue: 'Ref', value: unionShape([element, nullValue])};
  const named = (type, name) => type.properties?.find(field => field.name === JSON.stringify(name))?.type;
  const names = type => type.properties?.map(field => JSON.parse(field.name));
  if (!equal(names(vue.returns), ['contentRef', 'getContentProps', 'getViewportProps', 'state', 'viewportRef']) ||
      !equal(names(pinned.returns), ['getContentProps', 'getViewportProps', 'state']) ||
      !equal(named(vue.returns, 'contentRef'), vueRef) || !equal(named(vue.returns, 'viewportRef'), vueRef) ||
      !vueTypeEquivalent(named(pinned.returns, 'state'), named(vue.returns, 'state'))) return false;
  const markers = {
    getContentProps: ['data-scroll-content'],
    getViewportProps: [
      'aria-label', 'data-scroll-axis', 'data-scroll-block-end', 'data-scroll-block-start',
      'data-scroll-inline-end', 'data-scroll-inline-start', 'data-scrollable-block',
      'data-scrollable-inline', 'role', 'tabindex',
    ],
  };
  for (const [name, keys] of Object.entries(markers)) {
    const upstream = named(pinned.returns, name)?.callback;
    const local = named(vue.returns, name)?.callback;
    const [pInput] = upstream?.parameters ?? [];
    const [vInput] = local?.parameters ?? [];
    if (!equal(upstream?.generics, [{constraint: element}]) || local?.generics ||
        upstream.parameters.length !== 1 || local?.parameters.length !== 1 ||
        !pInput.optional || pInput.rest || !vInput.optional || vInput.rest ||
        !equal(pInput.type, upstream.returns)) return false;
    const fields = upstream.returns.intersection?.map(part => JSON.parse(part));
    const vueFields = local.returns.intersection?.map(part => JSON.parse(part));
    const base = fields?.find(field => field.extends?.length === 1);
    const attrs = base?.extends && JSON.parse(base.extends[0]);
    if (fields?.length !== 2 || !fields.some(field => equal(field, reactRef)) ||
        attrs?.reference !== 'Omit' ||
        !equal(attrs.arguments[0], {library: 'react', symbol: 'HTMLAttributes', arguments: [parameter]}) ||
        !equal(named(base, 'xstyle'), styleXStyles) ||
        !equal(vInput.type, {properties: [{name: '"style"', optional: true, readonly: false, type: vueCssProperties}],
          indexSignature: {key: 'string', value: 'unknown', readonly: false}}) ||
        vueFields?.length !== 2 || !vueFields.some(field => equal(field, vInput.type)) ||
        !vueFields.some(field => equal(names(field), keys))) return false;
  }
  return matchesRendererCalls(expected, [{...vue, returns: pinned.returns}]);
}

function matchesComboboxCalls(expected, actual, multi) {
  if (expected.length !== 1 || actual.length !== 1) return false;
  const [pinned] = expected;
  const [vue] = actual;
  if (pinned.parameters.length !== 1 || vue.parameters.length !== 1 || !vue.returns.properties) return false;
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  const aliases = {'"onKeydown"': '"onKeyDown"', '"onMousedown"': '"onMouseDown"', '"onMousemove"': '"onMouseMove"'};
  const normalize = type => componentTypeShape(type, new Map(), value => {
    const properties = value.properties?.map(field => {
      if (Object.hasOwn(aliases, field.name)) return {...field, name: aliases[field.name]};
      if (field.name === '"icon"') {
        const icon = normalizeIconContent(field.type);
        if (icon) return {...field, type: icon};
      }
      const members = field.type.union?.map(part => JSON.parse(part));
      if (['"action"', '"description"'].includes(field.name) && members?.length === 2 &&
          members.some(member => isVueContent(member, 'VNodeChild')) &&
          members.some(member => isVueContent(member, 'Component'))) return {...field, type: reactNode};
      return field;
    });
    if (properties?.some((field, index) => field !== value.properties[index])) {
      return {...value, properties: properties.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)};
    }
  });
  const [input] = vue.parameters;
  const inputModes = multi ? [input.type] : input.type.union?.map(member => JSON.parse(member));
  if (!inputModes || inputModes.length !== (multi ? 1 : 2)) return false;
  const fieldMode = inputModes.find(mode => mode.properties?.some(field => field.name === '"selectableItems"'));
  if (!fieldMode) return false;
  if (!multi && !inputModes.some(mode => equal(mode.properties?.filter(field => ['"getSelectableItems"', '"getIsOpen"', '"getValue"'].includes(field.name))
    .map(field => field.name), ['"getIsOpen"', '"getSelectableItems"', '"getValue"']))) return false;
  const options = {...fieldMode, properties: fieldMode.properties.map(field =>
    !multi && field.name === '"value"' && field.optional && field.type.vue === 'MaybeRefOrGetter' &&
      equal(field.type.value, unionShape(['string', nullValue, undefinedValue])) ? {...field, type: 'string'} : field)};
  const generics = vue.generics?.map(generic => ({...generic, default: normalize(generic.default)}));
  const returns = {...vue.returns, properties: vue.returns.properties.map(field => {
    const callback = field.type.callback;
    if (!multi && field.name === '"onItemMouseEnter"' && callback?.parameters.length === 3 &&
        equal(callback.parameters[2], {type: {callback: {parameters: [], returns: 'void'}}, optional: true, rest: false})) {
      return {...field, type: {callback: {...callback, parameters: callback.parameters.slice(0, 2)}}};
    }
    return field;
  })};
  return matchesRendererCalls(expected, [{
    ...vue,
    ...(generics && {generics}),
    parameters: [{...input, type: normalize(options)}],
    returns: normalize(returns),
  }]);
}

function definedIconSources(signatures) {
  const fields = ['"__componentIcons"', '"__iconEntryVariants"', '"__icons"', '"componentIcons"', '"iconVariants"', '"icons"'];
  return signatures.map(signature => {
    const last = signature.parameters.at(-1);
    if (!last?.optional || !last.type.union) return signature;
    const members = last.type.union.map(part => JSON.parse(part));
    const standalone = members.find(part => part.properties?.length === fields.length &&
      part.properties.every((field, i) => field.name === fields[i] && field.optional && field.readonly));
    if (!standalone) return signature;
    const type = unionShape(members.filter(part => part !== standalone));
    return {...signature, parameters: [...signature.parameters.slice(0, -1), {...last, type}]};
  });
}

function matchesRendererCalls(expected, actual) {
  if (expected.length !== actual.length) return false;
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  return expected.every((pinned, index) => {
    const vue = actual[index];
    const expectedGenerics = pinned.generics ?? [];
    const localGenerics = vue.generics ?? [];
    const genericsMatch = expectedGenerics.length === localGenerics.length && expectedGenerics.every((entry, position) => {
      const {default: fallback, ...local} = localGenerics[position];
      // Several Vue table composables default an uninferred row type to its
      // existing constraint. Explicitly supplied and inferred row types agree.
      return equal(entry, localGenerics[position]) ||
        entry.default === undefined && fallback !== undefined && equal(fallback, local.constraint) && equal(entry, local);
    });
    return genericsMatch &&
      pinned.parameters.length === vue.parameters.length && pinned.parameters.every((input, position) => {
        const local = vue.parameters[position];
        return (!input.optional || local.optional) && input.rest === local.rest && vueTypeEquivalent(input.type, local.type);
      }) && vueTypeEquivalent(pinned.returns, vue.returns);
  });
}

function matchesTableConfig(expected, actual, filtering) {
  if (expected.length !== 1 || actual.length !== 1) return false;
  const [pinned] = expected;
  const [vue] = actual;
  if (pinned.parameters.length !== 1 || vue.parameters.length !== 1) return false;
  const key = filtering ? '"searchConfig"' : '"getStatus"';
  const upstream = pinned.parameters[0].type.properties;
  const candidate = vue.parameters[0].type.properties;
  const wanted = upstream?.find(field => field.name === key);
  const local = candidate?.find(field => field.name === key);
  if (!wanted || !local) return false;
  let type;
  if (filtering) {
    // Filtering consumes field definitions. A full search configuration is
    // accepted as input, alongside any object that supplies those same fields.
    const fields = wanted.type.properties?.find(field => field.name === '"fields"');
    if (!fields || local.type.reference !== 'Pick' ||
        JSON.stringify(local.type.arguments[1]) !== JSON.stringify({literals: ['"fields"']})) return false;
    type = {properties: [fields]};
  } else {
    // Marker names can reference the Vue icon registry and CSS color strings.
    const project = value => componentTypeShape(value, new Map(), shape => {
      if (!shape.properties?.some(field => field.name === '"color"' && !field.optional)) return;
      const properties = shape.properties.map(field => {
        const members = field.type.union?.map(member => JSON.parse(member));
        const cssColor = members?.some(member => member.intersection?.includes(JSON.stringify('string')) &&
          member.intersection.includes(JSON.stringify({properties: []})));
        if (field.name === '"color"' && cssColor || field.name === '"icon"' &&
            literalSet(field.type)?.size) return {...field, type: 'string'};
        return field;
      });
      if (properties.some((field, index) => field !== shape.properties[index])) return {...shape, properties};
    });
    type = project(wanted.type);
  }
  const input = pinned.parameters[0];
  return matchesRendererCalls([{...pinned, parameters: [{...input, type: {...input.type,
    properties: upstream.map(field => field === wanted ? {...field, type} : field)}}]}], actual);
}

function matchesIndicatorLookup(expected, actual) {
  if (expected.length !== 2 || actual.length !== 2) return false;
  const shape = value => JSON.stringify(componentTypeShape(value, new Map(), indicatorRendererShape));
  return expected.every((pinned, index) => {
    const vue = actual[index];
    const input = vue.parameters[1];
    const source = pinned.parameters[1];
    if (pinned.parameters.length !== 2 || vue.parameters.length !== 2 ||
        !source.optional || !input.optional || !input.type.union || !source.type.union) return false;
    const narrowed = input.type.union.map(part => JSON.parse(part)).find(part => part.properties);
    const defined = source.type.union.map(part => JSON.parse(part)).find(part => part.properties);
    if (!defined || narrowed?.properties.length !== 2) return false;
    const [indicators, name] = narrowed.properties;
    if (name.name !== '"name"' || indicators.name !== '"indicators"' || name.type !== 'string' ||
        narrowed.properties.some(field => !field.readonly || !field.optional)) return false;
    const pinnedIndicators = defined.properties.find(field => field.name === '"indicators"');
    if (!pinnedIndicators?.optional || shape(pinnedIndicators.type) !== shape(indicators.type)) return false;
    const type = unionShape(input.type.union.map(part => JSON.parse(part)).map(part => part.properties ? defined : part));
    return shape(pinned) === shape({...vue, parameters: [vue.parameters[0], {...input, type}]});
  });
}

function matchesLabChartReturn(expected, actual) {
  if (expected.length !== 1 || actual.length !== 1) return false;
  const [pinned] = expected;
  const [vue] = actual;
  if (!pinned.returns.properties || !vue.returns.properties) return false;
  const clip = vue.returns.properties.find(field => field.name === '"clipPathId"');
  if (clip?.type !== 'string' || clip.optional || clip.readonly) return false;
  const x = pinned.returns.properties.find(field => field.name === '"xScale"');
  const scaleTime = JSON.stringify({library: 'd3-scale', symbol: 'ScaleTime', arguments: ['number', 'number']});
  if (!x?.type.union?.includes(scaleTime)) return false;
  // Both Chart implementations construct only band and linear scales.
  const properties = pinned.returns.properties.map(field => field === x
    ? {...x, type: {union: x.type.union.filter(member => member !== scaleTime)}} : field);
  return JSON.stringify({...pinned, returns: {properties}}) === JSON.stringify({...vue, returns: {
    properties: vue.returns.properties.filter(field => field !== clip),
  }});
}

function matchesIndicatorHook(expected, actual) {
  if (expected.length !== 2 || actual.length !== 4) return false;
  const shape = value => JSON.stringify(componentTypeShape(value, new Map(), indicatorRendererShape));
  if (shape(expected) !== shape(actual.slice(0, 2))) return false;
  const option = {type: {properties: [{name: '"reactive"', optional: false, readonly: false, type: {literals: ['true']}}]}, optional: false, rest: false};
  return actual.slice(2).every((signature, index) => {
    const direct = actual[index];
    return shape(signature) === shape({
      generics: direct.generics,
      parameters: [...direct.parameters, option],
      returns: {vue: 'ComputedRef', value: direct.returns},
    });
  });
}

function matchesLayerRenderer(expected, actual) {
  // Vue exposes the mounting and dismissal controls in a broader overload.
  // Both pinned modes must still accept every original option and render shape.
  if (expected.length !== 2 || actual.length !== 3 || !actual[2].parameters[0]?.optional) return false;
  return expected.every(({generics, parameters, returns}, index) => {
    const current = actual[index];
    const input = current.parameters[0];
    if (generics || current.generics || parameters.length !== 1 || current.parameters.length !== 1 ||
        input.optional || input.rest || !input.type.properties || !returns.properties || !current.returns.properties) return false;
    if (!input.type.properties.every(field => field.name === '"mode"' || field.optional) ||
        !vueTypeEquivalent(parameters[0].type, input.type)) return false;

    const output = new Map(current.returns.properties.map(field => [field.name, field]));
    return returns.properties.every(({name, type}) => {
      const field = output.get(name);
      if (!field || field.optional) return false;
      const value = field.type;
      if (name === '"ref"' && type.library === 'react' && type.symbol === 'RefCallback') {
        return isVueRefValue(value, type.arguments[0]) && value.callback?.returns === 'void';
      }
      if (name === '"hide"' && type.callback?.parameters.length === 0) {
        return value.callback?.parameters.every(parameter => parameter.optional && !parameter.rest) &&
          value.callback.returns === type.callback.returns;
      }
      if (name === '"render"') {
        const pinned = type.callback;
        const vue = value.callback;
        if (pinned?.parameters.length !== 2 || vue?.parameters.length !== 2 ||
            !vueTypeEquivalent(pinned.returns, vue.returns) || !vueTypeEquivalent(pinned.parameters[0].type, vue.parameters[0].type)) return false;
        const props = vue.parameters[1].type;
        const variants = props.union?.map(part => JSON.parse(part)) ?? [props];
        return variants.some(part => vueTypeEquivalent(pinned.parameters[1].type, part));
      }
      return vueTypeEquivalent(type, value);
    });
  });
}

const styleCompositionBindings = new Map([
  ['container', {local: 'src/components/Layout/container.stylex.ts', upstream: /Layout\/container\.stylex\./u}],
  ['stack', {local: 'src/components/Stack/stack.stylex.ts', upstream: /Stack\/stack\.stylex\./u}],
  ['stackItem', {local: 'src/components/Stack/stackItem.stylex.ts', upstream: /Stack\/stackItem\.stylex\./u}],
]);

function isStyleXComposition(type) {
  if (type.union) return type.union.every(member => isStyleXComposition(JSON.parse(member)));
  if (type.tuple) return type.tuple.every(part => !part.optional && !part.rest && isStyleXComposition(part.type));
  if (type.reference === 'Readonly' && type.arguments.length === 1) {
    const fields = type.arguments[0].properties;
    return fields?.length > 0 && fields.every(field => !field.optional &&
      field.type.library === '@stylexjs/stylex' && field.type.symbol === 'StyleXClassNameFor' &&
      field.type.arguments.length === 2 && field.type.arguments[0].literals?.[0] === field.name);
  }
  return type.library === '@stylexjs/stylex' && type.symbol === 'InlineStyles' ||
    type.literals?.length > 0 && type.literals.every(value => ['null', 'false', 'undefined'].includes(value));
}

function matchesRendererReturn(expected, actual, evidence) {
  if (expected.length !== 1 || actual.length !== 1) return false;
  const [pinned] = expected;
  const [vue] = actual;
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  if (!equal(pinned.parameters, vue.parameters) || !equal(pinned.generics, vue.generics)) return false;
  const composition = styleCompositionBindings.get(evidence.name);
  if (composition?.local === evidence.local && composition.upstream.test(evidence.upstream) &&
      pinned.returns.tuple && isStyleXComposition(pinned.returns)) {
    if (evidence.name !== 'container') return isVueContent(vue.returns, 'CSSProperties');
    return equal(vue.returns, {properties: [
      {name: '"class"', optional: false, readonly: false, type: 'string'},
      {name: '"style"', optional: false, readonly: false, type: vueCssProperties},
    ]});
  }
  if (evidence.name !== 'createSharedContext' || evidence.local !== 'src/utils/sharedContext.ts' ||
      !equal(pinned.returns, {library: 'react', symbol: 'Context', arguments: [{parameter: 0}]})) return false;
  const value = pinned.returns.arguments[0];
  return equal(vue.returns, {properties: [
    {name: '"inject"', optional: false, readonly: true, type: {callback: {parameters: [], returns: value}}},
    {name: '"key"', optional: false, readonly: true, type: {library: 'vue', symbol: 'InjectionKey', arguments: [value]}},
    {name: '"provide"', optional: false, readonly: true, type: refCallback(value, 'void')},
  ]});
}

function unwrapVueRecord(fields) {
  return fields.map(field => {
    const {optional, type} = field;
    if (!['MaybeRef', 'MaybeRefOrGetter'].includes(type.vue)) return field;
    return {...field, type: optional ? withoutOptionalUndefined(type.value) : type.value};
  });
}

function localCallBindings(statements, file) {
  const bindings = new Map();
  for (const node of statements) {
    if (ts.isFunctionDeclaration(node)) {
      const name = node.name?.text ?? 'default';
      let record = bindings.get(name);
      if (!record) {
        record = {kind: 'value', file, calls: []};
        bindings.set(name, record);
      }
      record.calls.push(node);
    }
    if (!ts.isVariableStatement(node)) continue;
    for (const declaration of node.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name)) continue;
      const {type, initializer} = declaration;
      if (type && ts.isFunctionTypeNode(type)) {
        bindings.set(declaration.name.text, {kind: 'value', file, calls: [type]});
      } else if (!type && initializer && (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer))) {
        bindings.set(declaration.name.text, {kind: 'value', file, calls: [initializer]});
      } else if (!type && initializer && ts.isIdentifier(initializer)) {
        bindings.set(declaration.name.text, {kind: 'value', file, valueAlias: initializer.text});
      } else if (!type && initializer && ts.isCallExpression(initializer) && (
        ts.isIdentifier(initializer.expression) && initializer.expression.text === 'Symbol' ||
        ts.isPropertyAccessExpression(initializer.expression) && ts.isIdentifier(initializer.expression.expression) &&
        initializer.expression.expression.text === 'Symbol' && initializer.expression.name.text === 'for'
      )) {
        bindings.set(declaration.name.text, {kind: 'value', file, uniqueSymbol: true});
      } else if (!type && initializer && ts.isCallExpression(initializer) && ts.isIdentifier(initializer.expression) &&
                 initializer.expression.text === 'defineComponent') {
        bindings.set(declaration.name.text, {kind: 'value', file, vueDefinition: initializer});
      } else if (initializer && ts.isCallExpression(initializer) &&
                 ts.isPropertyAccessExpression(initializer.expression) &&
                 ts.isIdentifier(initializer.expression.expression) && initializer.expression.expression.text === 'Object' &&
                 initializer.expression.name.text === 'assign' && initializer.arguments.length &&
                 ts.isIdentifier(initializer.arguments[0])) {
        bindings.set(declaration.name.text, {kind: 'value', file, valueAlias: initializer.arguments[0].text});
      } else if (node.declarationList.flags & ts.NodeFlags.Const && type && ts.isTypeOperatorNode(type) &&
                 type.operator === ts.SyntaxKind.UniqueKeyword && type.type.kind === ts.SyntaxKind.SymbolKeyword) {
        bindings.set(declaration.name.text, {kind: 'value', file, uniqueSymbol: true});
      }
    }
  }
  return bindings;
}

function declarationRecord(node, file, objectKeys, records) {
  const kind = ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node) ? 'type' : 'value';
  if (!objectKeys) return {kind, file};
  const schema = kind === 'type' || ts.isClassDeclaration(node) || ts.isEnumDeclaration(node) ? node : undefined;
  if (ts.isInterfaceDeclaration(node) && records && !node.typeParameters?.length && !node.heritageClauses?.length) {
    return {kind, file, schema, members: node.members};
  }
  if (!ts.isTypeAliasDeclaration(node) || node.typeParameters?.length) return {kind, file, schema};
  const literals = literalValues(node.type, objectKeys);
  const alias = ts.isTypeReferenceNode(node.type) && ts.isIdentifier(node.type.typeName) && !node.type.typeArguments?.length
    ? node.type.typeName.text : undefined;
  const members = records && ts.isTypeLiteralNode(node.type) ? node.type.members : undefined;
  return {kind, file, schema, literals, alias, members};
}

function exportKind(record, typeOnly) {
  if (typeOnly) {
    const {valueExport, ...type} = record;
    return {...type, kind: 'type'};
  }
  return record;
}

function unwrapExpression(expression) {
  while (expression && (
    ts.isAsExpression(expression) || ts.isSatisfiesExpression(expression) ||
    ts.isParenthesizedExpression(expression) || ts.isNonNullExpression(expression)
  )) expression = expression.expression;
  return expression;
}

function setupMacro(statements, name) {
  for (const statement of statements) {
    const expressions = ts.isVariableStatement(statement)
      ? statement.declarationList.declarations.map(declaration => declaration.initializer)
      : ts.isExpressionStatement(statement) ? [statement.expression] : [];
    for (let expression of expressions) {
      expression = unwrapExpression(expression);
      if (!expression || !ts.isCallExpression(expression) || !ts.isIdentifier(expression.expression)) continue;
      if (name === 'defineProps' && expression.expression.text === 'withDefaults') {
        expression = unwrapExpression(expression.arguments[0]);
      }
      if (expression && ts.isCallExpression(expression) && ts.isIdentifier(expression.expression) &&
          expression.expression.text === name) return expression;
    }
  }
}

function addEmitNames(type, emits) {
  if (type && (ts.isTypeLiteralNode(type) || ts.isInterfaceDeclaration(type))) {
    for (const member of type.members) {
      if (ts.isPropertySignature(member) && (ts.isIdentifier(member.name) || ts.isStringLiteral(member.name))) {
        emits.add(member.name.text);
      } else if (ts.isCallSignatureDeclaration(member)) {
        const event = member.parameters[0]?.type;
        if (event && ts.isLiteralTypeNode(event) && ts.isStringLiteral(event.literal)) emits.add(event.literal.text);
      }
    }
  }
}

function vueBindings(source, template) {
  const emits = new Set();
  const macro = setupMacro(source.statements, 'defineEmits');
  const emitType = macro?.typeArguments?.[0];
  addEmitNames(emitType, emits);
  const names = macro?.arguments[0];
  if (names && ts.isArrayLiteralExpression(names)) {
    for (const name of names.elements.filter(ts.isStringLiteral)) emits.add(name.text);
  }
  function hasDefaultOutlet(node) {
    if (node?.tag === 'slot' && !node.props.some(prop => prop.name === 'name' ||
        prop.name === 'bind' && (!prop.arg?.isStatic || prop.arg.content === 'name'))) return true;
    return Array.isArray(node?.children) && node.children.some(hasDefaultOutlet);
  }
  const slotBindings = new Set();
  let usesAttrs = false;
  for (const statement of source.statements.filter(ts.isVariableStatement)) {
    for (const declaration of statement.declarationList.declarations) {
      const {name} = declaration;
      const initializer = unwrapExpression(declaration.initializer);
      if (ts.isIdentifier(name) && initializer && ts.isCallExpression(initializer) &&
          ts.isIdentifier(initializer.expression) && initializer.expression.text === 'useSlots') slotBindings.add(name.text);
      if (initializer && ts.isCallExpression(initializer) && ts.isIdentifier(initializer.expression) &&
          initializer.expression.text === 'useAttrs') usesAttrs = true;
    }
  }
  let callsDefaultSlot = false;
  function visit(node) {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const slot = node.expression;
      if (ts.isIdentifier(slot.expression) && slot.name.text === 'default' && slotBindings.has(slot.expression.text)) {
        callsDefaultSlot = true;
        return;
      }
    }
    if (!callsDefaultSlot) ts.forEachChild(node, visit);
  }
  const hasOutlet = hasDefaultOutlet(template);
  if (slotBindings.size && !hasOutlet) visit(source);
  const expose = setupMacro(source.statements, 'defineExpose')?.arguments[0];
  const options = setupMacro(source.statements, 'defineOptions')?.arguments[0];
  const slots = setupMacro(source.statements, 'defineSlots')?.typeArguments?.[0];
  const defaultSlotType = slots && ts.isTypeLiteralNode(slots) && slots.members.find(member =>
    ts.isMethodSignature(member) && ts.isIdentifier(member.name) && member.name.text === 'default' &&
    !member.questionToken && member.parameters.length === 0)?.type;
  const typedDefaultSlot = defaultSlotType && ts.isTypeReferenceNode(defaultSlotType) &&
    ts.isIdentifier(defaultSlotType.typeName) && !defaultSlotType.typeArguments?.length &&
    source.statements.some(node => {
      if (!ts.isImportDeclaration(node) || node.moduleSpecifier.text !== 'vue') return false;
      const names = node.importClause?.namedBindings;
      return names && ts.isNamedImports(names) && names.elements.some(name =>
        (name.propertyName ?? name.name).text === 'VNodeChild' && name.name.text === defaultSlotType.typeName.text);
    });
  return {
    emits,
    emitType,
    defaultSlot: hasOutlet || callsDefaultSlot,
    typedDefaultSlot,
    inheritsAttrs: options && ts.isObjectLiteralExpression(options)
      ? namedInitializer(options, 'inheritAttrs')?.kind !== ts.SyntaxKind.FalseKeyword
      : true,
    exposesRef: expose !== undefined,
    exposesElement: expose && ts.isObjectLiteralExpression(expose) && expose.properties.some(member =>
      (ts.isPropertyAssignment(member) || ts.isShorthandPropertyAssignment(member)) &&
      ts.isIdentifier(member.name) && member.name.text === 'el'),
    usesAttrs,
    mergedRootProps: setupMacro(source.statements, 'useMergedRootProps') !== undefined,
    forwardsElementRef: setupMacro(source.statements, 'useElementRef')?.arguments.length === 2,
  };
}

function namedInitializer(object, name) {
  return object.properties.find(member => ts.isPropertyAssignment(member) &&
    (ts.isIdentifier(member.name) || ts.isStringLiteral(member.name)) && member.name.text === name)?.initializer;
}

function vueOptions(call) {
  if (!call || !ts.isCallExpression(call) || !ts.isIdentifier(call.expression) || call.expression.text !== 'defineComponent') return;
  const options = call.arguments[0];
  if (options && ts.isObjectLiteralExpression(options)) return options;
}

function runtimeVueProps(options) {
  if (!options) return;
  const fields = namedInitializer(options, 'props');
  if (!fields || !ts.isObjectLiteralExpression(fields)) return;
  const props = new Map();
  for (const member of fields.properties) {
    if (!ts.isPropertyAssignment(member) || !ts.isIdentifier(member.name) && !ts.isStringLiteral(member.name)) return;
    const configured = ts.isObjectLiteralExpression(member.initializer);
    const required = configured ? namedInitializer(member.initializer, 'required') : undefined;
    if (required && required.kind !== ts.SyntaxKind.TrueKeyword && required.kind !== ts.SyntaxKind.FalseKeyword) return;
    const type = configured ? namedInitializer(member.initializer, 'type') : member.initializer;
    props.set(member.name.text, {optional: required?.kind !== ts.SyntaxKind.TrueKeyword, constructor: type});
  }
  return props;
}

function intersectPropBranches(left, right) {
  if (left.length * right.length > 64) return;
  return left.flatMap(first => right.map(second => {
    const props = new Map(first);
    for (const [name, field] of second) {
      const first = props.get(name);
      if (!first) props.set(name, field);
      else {
        const types = [first.type, field.type];
        const intersection = [...new Set(types.flatMap(type => type?.intersection ?? [JSON.stringify(type)]))].sort();
        props.set(name, {
          optional: first.optional && field.optional,
          type: types.includes(undefined) ? undefined
            : intersection.length === 1 ? JSON.parse(intersection[0]) : {intersection},
        });
      }
    }
    return props;
  }));
}

function summarizePropBranches(branches) {
  const names = new Set(branches.flatMap(branch => [...branch.keys()]));
  const props = new Map();
  const types = new Map();
  for (const name of names) {
    props.set(name, branches.some(branch => branch.get(name)?.optional !== false));
    const fields = branches.flatMap(branch => branch.has(name) ? [branch.get(name)] : []);
    const type = propTypeUnion(fields);
    if (type !== undefined) types.set(name, type);
  }
  const shapes = [...new Set(branches.map(branch => JSON.stringify(
    [...branch].map(([name, field]) => [name, field.optional]).sort(),
  )))].sort();
  return {props, branches: shapes, types};
}

function propTypeUnion(fields) {
  if (fields.some(field => field.type === undefined || JSON.stringify(field.type).includes('unresolvedTypeParameter'))) return;
  return unionShape(fields.map(field => field.optional ? withoutOptionalUndefined(field.type) : field.type));
}

function collectExports(read, {literals, records, signatures}, resolvePackageType, hasPinnedReact = () => false) {
  const collectShapes = literals || records || signatures;
  const cache = new Map();
  const scopes = new Map();
  const propertyShapes = new WeakMap();
  const callShapes = new WeakMap();
  const componentPropShapes = new WeakMap();
  function importedType(file, imports, name, visited) {
    const imported = imports.get(name);
    const owner = imported && (relativeImport(file, imported.specifier) ?? resolvePackageType(imported.specifier));
    return owner && fromFile(owner, visited).get(imported.name);
  }

  function lookupBinding(file, name) {
    const {local, imports} = scopes.get(file);
    return local.get(name) ?? importedType(file, imports, name);
  }

  function valueBinding(record) {
    const seen = new Set();
    while (record?.valueAlias && !seen.has(record)) {
      seen.add(record);
      const target = lookupBinding(record.file, record.valueAlias);
      if (target?.kind !== 'value') break;
      record = target;
    }
    return record;
  }

  function callableBinding(record) {
    const value = valueBinding(record);
    return value?.calls ? value : undefined;
  }

  // Compare project-declared names and optional flags. Renderer DOM types and
  // shared DOM event mappings have their own contracts.
  function propBranches(type, file, seen = new Set(), parameters = new Map()) {
    if (!type || seen.has(type)) return;
    const visited = new Set(seen).add(type);
    const collect = node => propBranches(node, file, visited, parameters);
    const typeOf = callTypeResolver(file, parameters);
    if (ts.isParenthesizedTypeNode(type) || ts.isTypeAliasDeclaration(type)) return collect(type.type);
    if (ts.isTypeReferenceNode(type)) {
      const name = type.typeName;
      const owner = ts.isQualifiedName(name) ? name.left : name;
      if (!ts.isIdentifier(owner)) return;
      const external = scopes.get(file).imports.get(owner.text)?.specifier;
      if (external === 'react' || external === 'vue') return [new Map()];
      if (ts.isQualifiedName(name)) return;
      if (parameters.has(name.text)) return;
      const target = lookupBinding(file, name.text);
      if (target) {
        const ownerFile = target.file.replaceAll('\\', '/');
        if (ownerFile.endsWith('/packages/core/src/BaseProps.ts') ||
            ownerFile.endsWith('/@astryxdesign/core/dist/BaseProps.d.ts')) return [new Map()];
        const inherited = new Map();
        const resolveDefault = callTypeResolver(target.file, inherited);
        for (const [index, parameter] of (target.schema?.typeParameters ?? []).entries()) {
          const argument = type.typeArguments?.[index];
          const shape = argument ? typeOf(argument, 'parameter') : parameter.default && resolveDefault(parameter.default, 'default');
          inherited.set(parameter.name.text, shape ?? {unresolvedTypeParameter: true});
        }
        return propBranches(target.schema, target.file, visited, inherited);
      }
      const [base, keys] = type.typeArguments ?? [];
      if (!base || !['Omit', 'Pick', 'Partial', 'Required', 'Readonly'].includes(name.text)) return;
      const branches = collect(base);
      if (!branches || name.text === 'Readonly') return branches;
      if (name.text === 'Partial' || name.text === 'Required') {
        return branches.map(branch => new Map([...branch].map(([key, field]) => [key, {...field, optional: name.text === 'Partial'}])));
      }
      // Pick and Omit use the keys shared by all branches of their input.
      const shared = [...branches[0].keys()].filter(key => branches.every(branch => branch.has(key)));
      if (shared.length === 0) return [new Map()];
      const values = keys && (literalValues(keys, scopes.get(file).objectKeys) ??
        (ts.isTypeReferenceNode(keys) && ts.isIdentifier(keys.typeName) &&
          shapeFor(lookupBinding(file, keys.typeName.text), 'literals')));
      if (!values || values.some(value => !value.startsWith('"'))) return;
      const selected = new Set(values.map(value => JSON.parse(value)));
      const kept = shared.filter(key => selected.has(key) === (name.text === 'Pick'));
      return [new Map(kept.map(key => {
        const fields = branches.map(branch => branch.get(key));
        return [key, {optional: fields.some(field => field.optional), type: propTypeUnion(fields)}];
      }))];
    }
    if (ts.isUnionTypeNode(type)) {
      const branches = type.types.map(collect);
      if (branches.includes(undefined)) return;
      const union = branches.flat();
      if (union.length <= 64) return union;
      return;
    }
    if (ts.isIntersectionTypeNode(type)) {
      let branches = [new Map()];
      for (const part of type.types) {
        const fields = collect(part);
        if (!fields) return;
        branches = intersectPropBranches(branches, fields);
        if (!branches) return;
      }
      return branches;
    }
    if (!ts.isInterfaceDeclaration(type) && !ts.isTypeLiteralNode(type)) return;
    let branches = [new Map()];
    for (const parent of type.heritageClauses?.flatMap(clause => [...clause.types]) ?? []) {
      const {expression} = parent;
      const name = ts.isPropertyAccessExpression(expression) && ts.isIdentifier(expression.expression) && ts.isIdentifier(expression.name)
        ? ts.factory.createQualifiedName(expression.expression, expression.name) : expression;
      const fields = collect(ts.factory.createTypeReferenceNode(name, parent.typeArguments));
      if (!fields) return;
      branches = intersectPropBranches(branches, fields);
      if (!branches) return;
    }
    const own = new Map();
    for (const member of type.members) {
      if (ts.isIndexSignatureDeclaration(member)) continue;
      if (!ts.isPropertySignature(member) && !ts.isMethodSignature(member)) return;
      const {name} = member;
      if (!ts.isIdentifier(name) && !ts.isStringLiteral(name)) return;
      if (own.has(name.text)) return;
      const scopedTypeOf = ts.isMethodSignature(member) && member.typeParameters?.length
        ? typeOf.inScope?.(member.typeParameters)
        : typeOf;
      const resolved = ts.isMethodSignature(member)
        ? scopedTypeOf && callSignature(member, scopedTypeOf, member.typeParameters ?? [])
        : member.type && typeOf(member.type, 'parameter');
      own.set(name.text, {
        optional: member.questionToken != null,
        type: ts.isMethodSignature(member) ? resolved ? {callback: resolved} : undefined : resolved,
      });
    }
    return branches.map(props => new Map([...props, ...own]));
  }

  function componentProps(record) {
    const binding = record.file.endsWith('.vue') ? record : callableBinding(record);
    if (!binding) return;
    if (!componentPropShapes.has(binding)) {
      const calls = binding.calls?.filter(node => !node.body);
      const declarations = calls?.length ? calls : binding.calls;
      const contracts = binding.propsType ? [{type: binding.propsType, generics: binding.propsGenerics}] : (declarations ?? [])
        .map(declaration => ({
          type: declaration.parameters.length === 1 ? declaration.parameters[0].type : undefined,
          generics: declaration.typeParameters,
        }));
      const parts = binding.runtimeProps ? [[binding.runtimeProps]] : contracts.map(({type, generics}) => {
        const parameters = new Map((generics ?? []).map((parameter, index) => [parameter.name.text, {parameter: index}]));
        return propBranches(type, binding.file, new Set(), parameters);
      });
      const branches = parts.length && !parts.includes(undefined) ? parts.flat() : [];
      componentPropShapes.set(binding, branches.length ? summarizePropBranches(branches) : undefined);
    }
    return componentPropShapes.get(binding);
  }

  function vueComponentParameters(binding, {includeInherited = false} = {}) {
    const resolve = callTypeResolver(binding.file, new Map());
    if (binding.propsType && !binding.propsGenerics?.length) return resolve(binding.propsType, 'parameter');
    const options = vueOptions(binding.vueDefinition);
    const {imports, local} = scopes.get(binding.file) ?? {};
    const renderer = imports?.get('defineComponent');
    if (renderer?.specifier !== 'vue' || renderer.name !== 'defineComponent' || !options ||
        !includeInherited && namedInitializer(options, 'inheritAttrs')?.kind !== ts.SyntaxKind.FalseKeyword) return;
    if (!namedInitializer(options, 'props')) return {properties: []};
    const runtime = runtimeVueProps(options);
    if (!runtime) return;
    const properties = [];
    for (const [name, field] of runtime) {
      const constructor = field.constructor;
      let type;
      if (constructor && ts.isAsExpression(constructor)) {
        const node = constructor.type;
        if (!ts.isTypeReferenceNode(node) || !ts.isIdentifier(node.typeName) || node.typeArguments?.length !== 1) return;
        const propType = imports.get(node.typeName.text);
        if (propType?.specifier !== 'vue' || propType.name !== 'PropType') return;
        type = resolve(node.typeArguments[0], 'parameter');
      } else if (constructor && ts.isIdentifier(constructor) &&
          !local.has(constructor.text) && !imports.has(constructor.text)) {
        const primitives = {String: 'string', Number: 'number', Boolean: 'boolean'};
        if (Object.hasOwn(primitives, constructor.text)) type = primitives[constructor.text];
      }
      if (type === undefined) return;
      properties.push({name: JSON.stringify(name), optional: field.optional, readonly: true, type});
    }
    return {properties: properties.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)};
  }

  function vueNativeBase(binding) {
    function find(node, file, seen = new Set()) {
      if (!node || seen.has(node)) return;
      const visited = new Set(seen).add(node);
      if (ts.isTypeAliasDeclaration(node)) return find(node.type, file, visited);
      if (ts.isInterfaceDeclaration(node)) {
        const parents = node.heritageClauses?.flatMap(clause => [...clause.types]);
        const parent = parents?.length === 1 ? parents[0] : undefined;
        if (parent && ts.isIdentifier(parent.expression)) {
          return find(ts.factory.createTypeReferenceNode(parent.expression, parent.typeArguments), file, visited);
        }
        return;
      }
      if (!ts.isTypeReferenceNode(node) || !ts.isIdentifier(node.typeName)) return;
      const [arg, keys] = node.typeArguments ?? [];
      const target = lookupBinding(file, node.typeName.text);
      if (target?.file.replaceAll('\\', '/').endsWith('/packages/core/src/BaseProps.ts') &&
          target.schema?.name.text === 'BaseProps' && arg && ts.isTypeReferenceNode(arg) && ts.isIdentifier(arg.typeName)) {
        return {element: arg.typeName.text, omitted: []};
      }
      if (target) return find(target.schema, target.file, visited);
      if (node.typeName.text !== 'Omit' || !keys) return;
      const base = find(arg, file, visited);
      const literals = literalValues(keys, scopes.get(file).objectKeys);
      if (base && literals?.every(key => key.startsWith('"'))) {
        return {...base, omitted: [...base.omitted, ...literals.map(key => JSON.parse(key))]};
      }
    }
    return find(binding.propsType, binding.file);
  }

  function interfaceProperties(schema, resolve, position, bindings) {
    const fields = new Map();
    const bases = new Set();
    let indexSignature;
    function mergeIndex(index) {
      if (indexSignature && JSON.stringify(indexSignature) !== JSON.stringify(index)) return false;
      indexSignature = index;
      return true;
    }
    function mergeBase(inherited) {
      if (inherited.intersection) return inherited.intersection.every(member => mergeBase(JSON.parse(member)));
      if (inherited.reference || inherited.library) {
        bases.add(JSON.stringify(inherited));
        return true;
      }
      if (inherited.overloads || !inherited.properties && !inherited.indexSignature) return false;
      if (inherited.indexSignature && !mergeIndex(inherited.indexSignature)) return false;
      for (const base of inherited.extends ?? []) bases.add(base);
      for (const field of inherited.properties ?? []) {
        const previous = fields.get(field.name);
        if (previous && JSON.stringify(previous) !== JSON.stringify(field)) return false;
        fields.set(field.name, field);
      }
      return true;
    }
    function heritageName(expression) {
      if (ts.isIdentifier(expression)) return expression;
      if (!ts.isPropertyAccessExpression(expression) || !ts.isIdentifier(expression.name)) return;
      const left = heritageName(expression.expression);
      return left && ts.factory.createQualifiedName(left, expression.name);
    }
    for (const clause of schema.heritageClauses ?? []) {
      for (const parent of clause.types) {
        const name = heritageName(parent.expression);
        if (!name) return;
        const inherited = resolve(ts.factory.createTypeReferenceNode(name, parent.typeArguments), position);
        if (!inherited || !mergeBase(inherited)) return;
      }
    }
    const own = callRecordMembers(schema.members, member => resolve(member, position), bindings, resolve.inScope);
    if (!own || own.indexSignature && !mergeIndex(own.indexSignature)) return;
    for (const field of own.properties ?? []) fields.set(field.name, field);
    const properties = [...fields.values()].sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    return {
      ...(!indexSignature || properties.length ? {properties} : {}),
      ...(indexSignature && {indexSignature}),
      ...(bases.size && {extends: [...bases].sort()}),
    };
  }

  function callTypeResolver(file, typeParameters, expanded = new Map(), depth = 0) {
    const scope = scopes.get(file);
    const lookup = name => lookupBinding(file, name);
    const resolveLiterals = name => shapeFor(lookup(name), 'literals');
    const importedObjectKeys = name => {
      const binding = scope.imports.get(name);
      if (!binding || scope.local.has(name)) return;
      const owner = relativeImport(file, binding.specifier) ?? resolvePackageType(binding.specifier);
      const value = owner && fromFile(owner).get(binding.name);
      if (value?.kind === 'value' && value.file === owner) return scopes.get(owner)?.objectKeys.get(binding.name);
    };
    const resolveRecord = (record, args, position) => {
      const schema = record?.schema;
      if (!schema || args.length > (schema.typeParameters?.length ?? 0)) return;
      const active = expanded.get(schema);
      if (active) {
        // Compare a recursive reference only when it reuses the active instantiation.
        if (!active.arguments || JSON.stringify(active.arguments) !== JSON.stringify(args)) {
          // Mutually recursive instantiations (for example strong/emphasis/delete
          // nodes in the Markdown union) still need a finite representation.
          active.referenced = true;
          return {recursiveReference: active.id, ...(args.length && {arguments: args})};
        }
        active.referenced = true;
        return {recursiveReference: active.id};
      }
      // IconEntryRenderer converts this generated SVG format into a Vue node.
      if (schema.name.text === 'IconGlyph' &&
          record.file.replaceAll('\\', '/').endsWith('/packages/core/src/icons/generated.ts')) {
        return {generatedIconGlyph: true};
      }
      // The Vue base-props carrier mirrors upstream BaseProps, but its event
      // surface is expressed with Vue mapped types over `keyof Events`. Keep it
      // as a nominal HTML-attributes carrier so component props can expand
      // without treating renderer event implementation details as public API.
      if (schema.name.text === 'BaseProps' && record.file.replaceAll('\\', '/').endsWith('/packages/core/src/BaseProps.ts')) {
        return {reference: 'Omit', arguments: [
          {library: 'vue', symbol: 'HTMLAttributes', arguments: [args[0] ?? {reference: 'HTMLElement', arguments: []}]},
          {literals: ['"children"']},
        ]};
      }
      // Classes and enums are nominal public types. Expanding their private or
      // constructor members would make implementation details look like API.
      if (ts.isClassDeclaration(schema) || ts.isEnumDeclaration(schema)) {
        return {
          [ts.isClassDeclaration(schema) ? 'class' : 'enum']: schema.name.text,
          ...(args.length && {arguments: args}),
        };
      }
      const parameters = new Map();
      const frame = {id: expanded.size, referenced: false, arguments: undefined};
      const nested = new Map(expanded).set(schema, frame);
      const resolve = callTypeResolver(record.file, parameters, nested, depth);
      for (const [index, parameter] of (schema.typeParameters ?? []).entries()) {
        const argument = args[index] ?? (parameter.default && resolve(parameter.default, 'default'));
        if (argument === undefined) return;
        parameters.set(parameter.name.text, argument);
      }
      frame.arguments = [...parameters.values()];
      const shape = ts.isTypeAliasDeclaration(schema)
        ? resolve(schema.type, position)
        : interfaceProperties(schema, resolve, position, scopes.get(record.file).local);
      if (shape === undefined && process.env.AUDIT_DEBUG_TYPES) {
        console.error(`TYPERECORD ${record.file} ${schema.name?.text}`, ts.isTypeAliasDeclaration(schema) ? schema.type.getText() : 'interface');
      }
      return shape !== undefined && frame.referenced ? {recursive: {id: frame.id, shape}} : shape;
    };
    const resolveNamed = (name, args, position) => resolveRecord(lookup(name), args, position);
    const resolveImportedType = (specifier, qualifier, args, position) => {
      const owner = relativeImport(file, specifier) ?? resolvePackageType(specifier);
      const parts = entityNameParts(qualifier);
      if (!owner || parts.length !== 1) return;
      return resolveRecord(fromFile(owner).get(parts[0]), args, position);
    };
    const inScope = declarations => {
      const parameters = new Map(typeParameters);
      declarations.forEach((parameter, index) => parameters.set(parameter.name.text, {scopedParameter: {depth, index}}));
      if (process.env.AUDIT_DEBUG_SCOPE && declarations.some(parameter => parameter.name.text === 'Variant')) {
        console.error(`SCOPE register Variant depth=${depth} keys=${[...parameters.keys()].join(',')}`);
      }
      return callTypeResolver(file, parameters, expanded, depth + 1);
    };
    const resolver = (node, position) => callType(
      node, position, scope, resolveLiterals, typeParameters, resolveNamed, inScope, importedObjectKeys, resolveImportedType,
    );
    resolver.inScope = inScope;
    return resolver;
  }

  function shapeFor(record, key) {
    if (key === 'calls') record = callableBinding(record);
    const visited = new Set();
    while (record && !visited.has(record)) {
      if (key === 'literals' && record.literals) return record.literals;
      if (key === 'calls' && record.calls) {
        if (!callShapes.has(record)) {
          const overloads = record.calls.filter(node => !node.body);
          const declarations = overloads.length ? overloads : record.calls;
          const shapes = declarations.map(node => {
            const declarations = node.typeParameters ?? [];
            const typeParameters = new Map(declarations.map((parameter, index) => [parameter.name.text, {parameter: index}]));
            const typeOf = callTypeResolver(record.file, typeParameters);
            return callSignature(node, typeOf, declarations);
          });
          callShapes.set(record, shapes.every(shape => shape !== undefined) ? shapes : undefined);
        }
        return callShapes.get(record);
      }
      if (key === 'properties' && record.members) {
        if (!propertyShapes.has(record)) {
          const scope = scopes.get(record.file);
          const {local, imports} = scope;
          const resolveLiterals = name => shapeFor(local.get(name) ?? importedType(record.file, imports, name), 'literals');
          propertyShapes.set(record, recordProperties(record.members, type => callType(type, 'parameter', scope, resolveLiterals)));
        }
        return propertyShapes.get(record);
      }
      if (!record.alias) return undefined;
      visited.add(record);
      const {local, imports} = scopes.get(record.file);
      record = local.get(record.alias) ?? importedType(record.file, imports, record.alias);
    }
  }

  function fromFile(file, ancestors = new Set()) {
    if (ancestors.has(file)) return new Map();
    if (cache.has(file)) return cache.get(file);
    const isSfc = file.endsWith('.vue');
    const bindings = new Map();
    if (isSfc) bindings.set('default', {kind: 'value', file});
    if (isSfc && !signatures) return bindings;
    const stars = [];
    const visited = new Set(ancestors).add(file);
    const contents = read(file);
    const sfc = isSfc ? parseSfc(contents, {filename: file}) : undefined;
    if (sfc?.errors.length) throw new Error(`Unable to parse Vue component in ${file}`);
    const source = ts.createSourceFile(isSfc ? `${file}.ts` : file,
      sfc ? sfc.descriptor.scriptSetup?.content ?? sfc.descriptor.script?.content ?? '' : contents, ts.ScriptTarget.Latest, true);
    if (source.parseDiagnostics.length) throw new Error(`Unable to parse API declarations in ${file}`);
    if (isSfc) {
      const component = bindings.get('default');
      component.propsType = setupMacro(source.statements, 'defineProps')?.typeArguments?.[0];
      const generic = sfc.descriptor.scriptSetup?.attrs.generic;
      if (typeof generic === 'string') {
        const declaration = ts.createSourceFile(`${file}.generics.ts`, `type Props<${generic}> = never`, ts.ScriptTarget.Latest);
        if (!declaration.parseDiagnostics.length) component.propsGenerics = declaration.statements[0]?.typeParameters;
      }
      if (!sfc.descriptor.scriptSetup) {
        const declaration = source.statements.find(ts.isExportAssignment);
        component.runtimeProps = runtimeVueProps(vueOptions(declaration?.expression));
      }
      component.vueBindings = vueBindings(source, sfc.descriptor.template?.ast);
      component.template = sfc.descriptor.template?.ast;
    }
    const objectKeys = collectShapes ? knownObjectKeys(source.statements) : undefined;
    const values = signatures ? localCallBindings(source.statements, file) : new Map();
    const local = new Map(values);
    const imports = new Map();
    if (collectShapes) {
      const hasReactNamespace = hasPinnedReact(file);
      scopes.set(file, {local, imports, objectKeys, hasReactNamespace, ...(signatures && {tuples: constTuples(source.statements)})});
      for (const node of source.statements) {
        if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node) ||
            (ts.isClassDeclaration(node) || ts.isEnumDeclaration(node) || ts.isModuleDeclaration(node)) && node.name) {
          const name = node.name.text;
          if (ts.isModuleDeclaration(node) && local.has(name)) continue;
          const record = declarationRecord(node, file, objectKeys, records);
          if (local.get(name)?.schema !== undefined || local.get(name)?.merged) {
            record.schema = undefined;
            record.merged = true;
          }
          local.set(name, record);
        }
        if (ts.isImportDeclaration(node)) {
          const named = node.importClause?.namedBindings;
          const specifier = node.moduleSpecifier.text;
          const defaultName = node.importClause?.name?.text;
          if (defaultName) imports.set(defaultName, {specifier, name: 'default'});
          if (!named) continue;
          if (ts.isNamespaceImport(named)) {
            imports.set(named.name.text, {specifier, name: '*'});
            continue;
          }
          for (const binding of named.elements) {
            imports.set(binding.name.text, {specifier, name: (binding.propertyName ?? binding.name).text});
          }
        }
      }
    }
    if (isSfc) {
      cache.set(file, bindings);
      const {emits, emitType} = bindings.get('default').vueBindings;
      if (emitType && ts.isTypeReferenceNode(emitType) && ts.isIdentifier(emitType.typeName)) {
        const schema = lookupBinding(file, emitType.typeName.text)?.schema;
        addEmitNames(schema && ts.isTypeAliasDeclaration(schema) ? schema.type : schema, emits);
      }
      return bindings;
    }
    for (const node of source.statements) {
      if (ts.isExportDeclaration(node)) {
        const specifier = node.moduleSpecifier?.text;
        const target = specifier ? relativeImport(file, specifier) ?? resolvePackageType(specifier) : undefined;
        if (!target && specifier?.startsWith('.')) throw new Error(`Unresolved re-export ${specifier} in ${file}`);
        if (!node.exportClause) {
          if (!target) throw new Error(`Cannot expand star export ${specifier} in ${file}`);
          stars.push({target, typeOnly: node.isTypeOnly});
        } else if (ts.isNamespaceExport(node.exportClause)) {
          bindings.set(node.exportClause.name.text, {kind: node.isTypeOnly ? 'type' : 'value', file});
        } else {
          const types = target ? fromFile(target, visited) : undefined;
          for (const binding of node.exportClause.elements) {
            const name = (binding.propertyName ?? binding.name).text;
            let record = target ? types?.get(name) : local.get(name);
            if (!record && !specifier) {
              record = importedType(file, imports, name, visited);
            }
            record ??= {kind: 'value', file};
            bindings.set(binding.name.text, exportKind(record, node.isTypeOnly || binding.isTypeOnly));
          }
        }
        continue;
      }
      if (ts.isExportAssignment(node)) {
        const name = ts.isIdentifier(node.expression) ? node.expression.text : undefined;
        bindings.set('default', local.get(name) ?? {kind: 'value', file});
        continue;
      }
      if (!node.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
      const isDefault = node.modifiers.some(modifier => modifier.kind === ts.SyntaxKind.DefaultKeyword);
      const record = local.get(node.name?.text ?? (isDefault ? 'default' : undefined)) ?? declarationRecord(node, file, objectKeys, records);
      if (isDefault) bindings.set('default', record);
      else if (node.name && ts.isIdentifier(node.name)) {
        const previous = bindings.get(node.name.text);
        bindings.set(node.name.text, previous?.valueExport ? {...record, valueExport: previous.valueExport} : record);
      }
      else if (ts.isVariableStatement(node)) {
        function bind(name) {
          if (ts.isIdentifier(name)) {
            // TypeScript has independent namespaces. A public type can also
            // have a component of the same name, e.g. the legacy TourStep.
            const symbol = local.get(name.text) ?? record;
            bindings.set(name.text, symbol.kind === 'type'
              ? {...symbol, valueExport: values.get(name.text) ?? record}
              : symbol);
          } else for (const element of name.elements) if (ts.isBindingElement(element)) bind(element.name);
        }
        for (const declaration of node.declarationList.declarations) bind(declaration.name);
      }
    }
    for (const {target, typeOnly} of stars) {
      for (const [name, record] of fromFile(target, visited)) {
        if (name !== 'default' && !bindings.has(name)) bindings.set(name, exportKind(record, typeOnly));
      }
    }
    cache.set(file, bindings);
    return bindings;
  }
  return {fromFile, shapeFor, callableBinding, valueBinding, componentProps, vueComponentParameters, vueNativeBase};
}

function componentPropComparison(upstream, local, {emits, defaultSlot, exposesRef}, componentName) {
  const {props: expected} = upstream;
  const {props: actual} = local;
  const missing = [...expected.keys()].filter(name => !actual.has(name)).sort();
  const extra = [...actual.keys()].filter(name => !expected.has(name)).sort();
  const optionality = [...expected.keys()].filter(name => actual.has(name) && expected.get(name) !== actual.get(name)).sort();
  const observedVueBindings = {};
  for (const name of missing) {
    const camel = name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    if (camel !== name && actual.has(camel) && expected.get(name) === actual.get(camel)) {
      observedVueBindings[name] = {prop: camel};
    } else if (name === 'data-testid' && actual.has('testId') && expected.get(name) === actual.get('testId')) {
      observedVueBindings[name] = {prop: 'testId'};
    } else if (name === 'children' && defaultSlot) {
      observedVueBindings[name] = {slot: 'default'};
    } else if (name === 'ref' && exposesRef) {
      observedVueBindings[name] = {macro: 'defineExpose'};
    } else if (/^on[A-Z]/u.test(name)) {
      const event = name[2].toLowerCase() + name.slice(3);
      const kebab = event.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
      const emitted = [event, kebab].find(value => emits.has(value));
      if (emitted) observedVueBindings[name] = {emit: emitted};
    }
  }
  // Branch shapes are a union-structure check, not a second place to reject
  // documented renderer adaptations. Slots, expose refs, emitted callbacks,
  // v-model/uncontrolled additions, attrs, and renderer style props are checked
  // by the prop/binding comparisons above. Here they are normalized away so
  // they do not obscure real discriminated-union differences.
  // Earlier Lab callers can use selectionMode. Require both canonical
  // discriminants and a genuinely optional alias before mapping that field.
  const selectionAlias = componentName === 'SelectableCardGroup' && !expected.has('selectionMode') &&
    expected.has('type') && actual.has('type') && actual.get('selectionMode') === true &&
    local.types.has('selectionMode') &&
    JSON.stringify(withoutOptionalUndefined(local.types.get('selectionMode'))) ===
      JSON.stringify({literals: ['"multiple"', '"single"']});
  const branchNoise = name =>
    selectionAlias && name === 'selectionMode' ||
    vueBasePropExtras.has(name) || domPropExtras.has(name) || name === 'ref' ||
    name === 'containerRef' || name === 'dialogRef' || name === 'defaultValue' || name === 'modelValue' || name.startsWith('onUpdate:');
  const canonicalBranches = (branches, side) => [...new Set(branches.map(shape => JSON.stringify(
    JSON.parse(shape)
      .map(([name]) => name)
      .filter(name => !branchNoise(name) &&
        !(side === 'upstream' && observedVueBindings[name]?.emit))
      .sort(),
  )))].sort();
  const upstreamBranches = canonicalBranches(upstream.branches, 'upstream');
  const localBranches = canonicalBranches(local.branches, 'local');
  // React refs cannot be passed as Vue props in the same shape. The porting
  // contract documents named ref projections (for example `containerRef` and
  // `dialogRef`) and element aliases for object refs (for example
  // `interactiveEl` beside the official `interactiveRef`). Treat those as
  // renderer adaptations only when the corresponding official prop exists.
  const observedVueExtraBindings = {};
  for (const name of extra) {
    if ((name === 'containerRef' || name === 'dialogRef') && expected.has('ref')) {
      observedVueExtraBindings[name] = {refProjection: 'ref'};
    }
    const alias = name.endsWith('El') ? `${name.slice(0, -2)}Ref` : name === 'anchor' ? 'anchorRef' : undefined;
    if (alias && expected.has(alias) && actual.has(alias)) {
      observedVueExtraBindings[name] = {elementAlias: alias};
    }
    if (selectionAlias && name === 'selectionMode') {
      observedVueExtraBindings[name] = {legacyLabAlias: 'type'};
    }
    if (componentName === 'CommentPin' && ['isSelected', 'isResolved', 'isDimmed'].includes(name) &&
        actual.get(name) === true && local.types.get(name) === 'boolean' && expected.has('isHighlighted')) {
      observedVueExtraBindings[name] = {legacyLabBoolean: name};
    }
    if (componentName === 'Tokenizer' && name === 'tokens' && expected.has('value') && actual.has('value')) {
      observedVueExtraBindings[name] = {vueAlias: 'value'};
    }
    if (componentName === 'Tooltip' && name === 'id' && expected.has('content')) {
      observedVueExtraBindings[name] = {internalProjection: 'tooltip-id'};
    }
  }

  const branchDifference = (upstream.branches.length > 1 || local.branches.length > 1) &&
    JSON.stringify(upstreamBranches) !== JSON.stringify(localBranches);
  const branches = branchDifference ? {
    upstream: upstream.branches.map(branch => JSON.parse(branch)),
    local: local.branches.map(branch => JSON.parse(branch)),
  } : undefined;
  return {missing, extra, optionality, observedVueBindings, observedVueExtraBindings, ...(branches && {branches})};
}

function compareComponentPropTypes(upstream, local) {
  let matched = 0;
  const rendererTypes = [];
  const differences = [];
  const unresolved = [];
  for (const name of [...upstream.props.keys()].filter(name => local.props.has(name)).sort()) {
    const expected = upstream.types.get(name);
    const actual = local.types.get(name);
    if (expected === undefined || actual === undefined) {
      const side = expected === undefined && actual === undefined ? 'both' : expected === undefined ? 'upstream' : 'local';
      unresolved.push({name, side});
    } else if (JSON.stringify(expected) === JSON.stringify(actual)) matched++;
    else if (JSON.stringify(expected) === JSON.stringify(reactNode) && isVueContent(actual, 'VNodeChild')) rendererTypes.push(name);
    else differences.push({name, expected, actual});
  }
  return {matched, rendererTypes, differences, unresolved};
}

const vueComponentAdapters = new Map([
  ['ListReorderScope', {file: 'src/components/List/ListReorderScope.ts', renderer: 'provider', returns: 'ReactNode', slot: true}],
  ['LayerDepthProvider', {file: 'src/components/Layer/layerScopedContext.ts', renderer: 'provider', returns: 'JSX.Element', slot: true}],
  ['LayerProvider', {file: 'src/components/Layer/LayerProvider.vue', renderer: 'fragment', returns: 'JSX.Element', slot: true}],
  ['MediaTheme', {file: 'src/theme/MediaTheme.vue', renderer: 'element', returns: 'ReactElement', slot: true}],
  ['SyntaxTheme', {file: 'src/theme/syntax/SyntaxTheme.vue', renderer: 'element', returns: 'ReactElement', slot: true}],
  ['MarkdownPluginNodeRenderer', {file: 'src/components/Markdown/MarkdownPluginNodeRenderer.ts', renderer: 'content', returns: 'ReactNode'}],
  ['NavigationScreen', {file: 'src/NavigationStack/NavigationScreen.vue', renderer: 'descriptor', returns: 'ReactNode'}],
]);

const nativeComponentAdapters = new Map([
  ['AspectRatio', {file: 'src/components/AspectRatio/AspectRatio.vue', roots: ['div'], element: 'HTMLDivElement', returns: 'JSX.Element', typedChildrenSlot: true}],
  ['Blockquote', {file: 'src/components/Blockquote/Blockquote.vue', roots: ['blockquote'], element: 'HTMLQuoteElement', returns: 'JSX.Element', childrenSlot: true}],
  ...['BreadcrumbMenuDivider', 'DropdownMenuDivider'].map(name => [name, {
    file: 'src/components/DropdownMenu/DropdownMenuDivider.vue', roots: ['Divider'], element: 'HTMLDivElement', returns: 'JSX.Element',
  }]),
  ...['BreadcrumbMenuGroup', 'DropdownMenuGroup'].map(name => [name, {
    file: 'src/components/DropdownMenu/DropdownMenuGroup.vue', roots: ['div'], element: 'HTMLDivElement', returns: 'JSX.Element', labelReference: true,
  }]),
  ['Kbd', {file: 'src/components/Kbd/Kbd.vue', roots: ['span'], element: 'HTMLSpanElement', returns: 'JSX.Element'}],
  ['AvatarStatusDot', {file: 'src/components/Avatar/AvatarStatusDot.vue', roots: ['div'], element: 'HTMLDivElement', returns: 'JSX.Element'}],
  ['AvatarGroupOverflow', {file: 'src/components/AvatarGroup/AvatarGroupOverflow.vue', roots: ['component'], element: 'HTMLElement', returns: 'ReactNode'}],
  ['CheckboxIndicator', {file: 'src/components/Indicator/CheckboxIndicator.vue', roots: ['span'], element: 'HTMLSpanElement', returns: 'JSX.Element'}],
  ['CheckIndicator', {file: 'src/components/Indicator/CheckIndicator.vue', roots: ['span', 'Icon'], element: 'HTMLSpanElement', returns: 'JSX.Element', nullable: true}],
  ['RadioIndicator', {file: 'src/components/Indicator/RadioIndicator.vue', roots: ['span'], element: 'HTMLSpanElement', returns: 'JSX.Element'}],
  ['ChatLayoutScrollButton', {file: 'src/components/Chat/ChatLayoutScrollButton.vue', roots: ['div'], element: 'HTMLDivElement', returns: 'JSX.Element'}],
  ['ChatDictationButton', {file: 'src/components/Chat/ChatDictationButton.vue', roots: ['span'], element: 'HTMLSpanElement', returns: 'JSX.Element', nullable: true, mergedRootProps: true}],
  ['Citation', {file: 'src/components/Citation/Citation.vue', roots: ['component'], element: 'HTMLElement', returns: 'ReactElement', tag: 'tag', nestedContent: 'source.icon'}],
  ['InputGroupText', {file: 'src/components/InputGroup/InputGroupText.vue', roots: ['div'], element: 'HTMLDivElement', returns: 'JSX.Element', childrenSlot: true}],
]);

function rendersDefaultSetupSlot(definition, conditional = false) {
  const setup = vueOptions(definition)?.properties.find(node => ts.isMethodDeclaration(node) &&
    ts.isIdentifier(node.name) && node.name.text === 'setup');
  const context = setup?.parameters[1]?.name;
  if (!context || !ts.isObjectBindingPattern(context) || !context.elements.some(element => !element.propertyName &&
      ts.isIdentifier(element.name) && element.name.text === 'slots')) return false;
  const returns = setup.body?.statements.filter(ts.isReturnStatement);
  const renderer = returns?.length === 1 ? returns[0].expression : undefined;
  if (!renderer || !ts.isArrowFunction(renderer)) return false;
  function callsSlot(node) {
    if (!ts.isCallExpression(node)) return false;
    const target = node.expression;
    return ts.isPropertyAccessExpression(target) && target.name.text === 'default' &&
      ts.isIdentifier(target.expression) && target.expression.text === 'slots';
  }
  if (callsSlot(renderer.body)) return true;
  if (!conditional || !ts.isBlock(renderer.body)) return false;
  function findSlot(node) {
    return callsSlot(node) || Boolean(ts.forEachChild(node, child => findSlot(child) || undefined));
  }
  return findSlot(renderer.body);
}

function componentTypeShape(type, recursion = new Map(), project) {
  if (type == null || typeof type !== 'object') return type;
  if (Array.isArray(type)) return type.map(member => componentTypeShape(member, recursion, project));
  const projected = project?.(type);
  if (projected) return componentTypeShape(projected, recursion, project);
  if (type.recursive) {
    const {id, shape} = type.recursive;
    const canonical = recursion.size;
    return {recursive: {id: canonical, shape: componentTypeShape(shape, new Map(recursion).set(id, canonical), project)}};
  }
  if (type.recursiveReference !== undefined && recursion.has(type.recursiveReference)) {
    return {recursiveReference: recursion.get(type.recursiveReference)};
  }
  return Object.fromEntries(Object.entries(type).map(([key, value]) => [key,
    Array.isArray(value) && ['union', 'intersection', 'extends'].includes(key)
      ? [...new Set(value.map(member => JSON.stringify(componentTypeShape(JSON.parse(member), recursion, project))))].sort()
      : componentTypeShape(value, recursion, project),
  ]));
}

const indicatorNativeBase = {
  element: 'HTMLSpanElement', omitted: ['aria-hidden', 'aria-label', 'aria-labelledby', 'role', 'tabIndex'],
};

function indicatorRendererShape(type) {
  const react = type.library === 'react' && type.symbol === 'ComponentType';
  const vue = type.library === 'vue' && type.symbol === 'Component';
  if ((!react && !vue) || type.arguments.length !== 1) return;
  const [props] = type.arguments;
  if (!props.properties || props.extends?.length !== 1) return;
  const names = props.properties.map(field => JSON.parse(field.name));
  const allowed = react ? ['children', 'isDisabled', 'ref', 'size', 'state'] :
    ['className', 'elementRef', 'isDisabled', 'size', 'state', 'xstyle'];
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  if (!equal(names, allowed) || props.properties.some(field => field.optional === (field.name === '"state"') || field.readonly)) return;
  const fields = new Map(props.properties.map(field => [JSON.parse(field.name), field.type]));
  const element = {reference: indicatorNativeBase.element, arguments: []};
  if (react) {
    if (!matchingNativeBase(props, indicatorNativeBase) || !equal(fields.get('children'), reactNode) ||
        !equal(fields.get('ref'), {library: 'react', symbol: 'Ref', arguments: [element]})) return;
  } else {
    const base = JSON.parse(props.extends[0]);
    const [attributes, omitted] = base.arguments ?? [];
    const keys = omitted?.literals?.map(key => JSON.parse(key).toLowerCase());
    const native = {reference: 'Omit', arguments: [
      {library: 'vue', symbol: 'HTMLAttributes', arguments: [element]},
      {literals: ['"children"']},
    ]};
    if (base.reference !== 'Omit' || !keys ||
        !equal([...new Set(keys)].sort(), indicatorNativeBase.omitted.map(key => key.toLowerCase()).sort()) ||
        !equal(attributes, native) || fields.get('className') !== 'string' || !equal(fields.get('xstyle'), vueXStyle)) return;
    const nullableElement = unionShape([element, nullValue]);
    const nativeRef = unionShape([
      refCallback(nullableElement, 'unknown'), nullValue,
      {properties: [{name: '"current"', optional: false, readonly: false, type: nullableElement}]},
      {vue: 'Ref', value: nullableElement},
    ]);
    if (!equal(withoutOptionalUndefined(fields.get('elementRef')), nativeRef)) return;
  }
  return {indicator: {state: fields.get('state'), size: fields.get('size'), disabled: fields.get('isDisabled')}};
}

function matchingNativeBase(expected, local) {
  if (!local || expected.extends?.length !== 1) return false;
  const parent = JSON.parse(expected.extends[0]);
  if (parent.reference !== 'Omit' || parent.arguments.length !== 2) return false;
  const [source, keys] = parent.arguments;
  const fields = source.library === 'react' ? expected : source;
  const host = source.library === 'react' ? parent : fields.extends?.length === 1 && JSON.parse(fields.extends[0]);
  if (host?.reference !== 'Omit' || host.arguments.length !== 2) return false;
  const [attributes, excluded] = host.arguments;
  if (attributes.library !== 'react' || attributes.symbol !== 'HTMLAttributes' || attributes.arguments.length !== 1 ||
      attributes.arguments[0].reference !== local.element || !excluded.literals?.length) return false;
  const dataIndex = fields.indexSignature;
  const dataKey = {template: {head: 'data-', spans: [{type: 'string', text: ''}]}};
  if (!dataIndex || dataIndex.readonly || JSON.stringify(dataIndex.key) !== JSON.stringify(dataKey) ||
      JSON.stringify(dataIndex.value) !== JSON.stringify(unionShape(['string', undefinedValue]))) return false;
  const xstyle = fields.properties?.find(field => field.name === '"xstyle"');
  if (!xstyle?.optional || JSON.stringify(xstyle.type) !== JSON.stringify(styleXStyles)) return false;
  const set = values => [...new Set(values.map(value => value.toLowerCase()))].sort();
  const want = source.library === 'react' ? [] : keys.literals?.map(key => JSON.parse(key));
  return want && JSON.stringify(set(want)) === JSON.stringify(set(local.omitted));
}

function compareVueNativeSignature(name, expected, record, local, base) {
  const adapter = nativeComponentAdapters.get(name);
  if (expected.length !== 1) return;
  const [signature] = expected;
  const [input] = signature.parameters;
  if (signature.generics || signature.parameters.length !== 1 || input.optional || input.rest ||
      !input.type.properties || !local || base?.element !== adapter.element || !matchingNativeBase(input.type, base)) return;
  const rendered = {library: 'react', symbol: adapter.returns, arguments: []};
  const returns = adapter.nullable ? unionShape([rendered, nullValue]) : rendered;
  if (JSON.stringify(signature.returns) !== JSON.stringify(returns)) return;

  const bindings = record.vueBindings;
  const roots = record.template?.children.filter(node => node.type === 1);
  const directAttrs = roots?.some(node => node.props.some(prop => prop.name === 'bind' && !prop.arg && prop.exp?.content === '$attrs'));
  const binds = (node, attribute) => node.props.some(prop => prop.name === attribute ||
    prop.name === 'bind' && (attribute === 'attrs' ? !prop.arg : prop.arg?.content === attribute));
  const usesAttrs = bindings?.usesAttrs || directAttrs || adapter.mergedRootProps && bindings?.mergedRootProps ||
    bindings?.inheritsAttrs && roots?.length === 1 && roots[0].tag !== 'component';
  if (!usesAttrs || !bindings.exposesElement || !bindings.forwardsElementRef ||
      JSON.stringify(roots?.map(node => node.tag)) !== JSON.stringify(adapter.roots) ||
      !binds(roots[0], 'ref') || roots.some(node => !binds(node, 'attrs'))) return;
  if (adapter.nullable && !roots[0].props.some(prop => prop.name === 'if') ||
      adapter.roots[0] === 'component' && !roots[0].props.some(prop =>
        prop.name === 'bind' && prop.arg?.content === 'is' && prop.exp?.content === (adapter.tag ?? "isButton ? 'button' : 'span'"))) return;

  const element = {reference: adapter.element, arguments: []};
  const nullableElement = unionShape([element, nullValue]);
  const vueRef = unionShape([
    refCallback(nullableElement, 'unknown'), nullValue,
    {properties: [{name: '"current"', optional: false, readonly: false, type: nullableElement}]},
    {vue: 'Ref', value: nullableElement},
  ]);
  const equal = (left, right) => JSON.stringify(componentTypeShape(left)) === JSON.stringify(componentTypeShape(right));
  const type = name => local.types.get(name);
  if (local.props.get('elementRef') !== true || !equal(type('elementRef'), vueRef) ||
      local.props.get('className') !== true || type('className') !== 'string' ||
      local.props.get('xstyle') !== true || !equal(type('xstyle'), withoutOptionalUndefined(vueXStyle)) ||
      local.props.has('style') && (local.props.get('style') !== true ||
        !equal(type('style'), vueCssProperties) && !(type('style') && isVueContent(type('style'), 'StyleValue')))) return;
  const fields = new Map(input.type.properties.map(field => [JSON.parse(field.name), field]));
  const expectedRef = fields.get('ref');
  if (!expectedRef?.optional || !equal(expectedRef.type, {library: 'react', symbol: 'Ref', arguments: [element]})) return;
  const bindingFields = new Set(['elementRef', 'className', 'style', 'xstyle']);
  if (adapter.labelReference) {
    for (const key of ['aria-labelledby', 'ariaLabelledby']) {
      if (local.props.get(key) !== true || type(key) !== 'string') return;
      bindingFields.add(key);
    }
  }
  if ([...local.props.keys()].some(key => !bindingFields.has(key) && !fields.has(key))) return;
  for (const [key, field] of fields) {
    if (key === 'ref' || key === 'xstyle') continue;
    if (local.props.has(key) && local.props.get(key) === field.optional &&
        (equal(type(key), field.type) || equal(field.type, reactNode) && type(key) && isVueContent(type(key), 'VNodeChild'))) continue;
    if (adapter.nestedContent?.startsWith(`${key}.`) && local.props.get(key) === field.optional && type(key)?.properties) {
      const nested = type(key).properties.map(value => `${key}.${JSON.parse(value.name)}` === adapter.nestedContent &&
        isVueContent(value.type, 'VNodeChild') ? {...value, type: reactNode} : value);
      if (equal({...type(key), properties: nested}, field.type)) continue;
    }
    if (key === 'children' && adapter.childrenSlot && bindings.defaultSlot && equal(field.type, reactNode) &&
        type(key) && isVueContent(type(key), 'VNodeChild')) continue;
    if (key === 'children' && adapter.typedChildrenSlot && bindings.defaultSlot && equal(field.type, reactNode) &&
        bindings.typedDefaultSlot && !local.props.has(key)) continue;
    if (key !== 'children' || !field.optional || !equal(field.type, reactNode) || !bindings.defaultSlot || local.props.has(key)) return;
  }
  return {renderer: 'native', props: Object.fromEntries(local.types), exposes: 'el', nativeRef: 'elementRef'};
}

function compareResizeHandleSignature(expected, record, options) {
  const [pinned] = expected;
  if (expected.length !== 1 || pinned.generics || pinned.parameters.length !== 1 || !options?.properties ||
      !matchingNativeBase(pinned.parameters[0].type, {element: 'HTMLDivElement', omitted: ['style']}) ||
      pinned.returns.library !== 'react' || pinned.returns.symbol !== 'JSX.Element') return;
  const setup = vueOptions(record.vueDefinition)?.properties.find(node => ts.isMethodDeclaration(node) &&
    ts.isIdentifier(node.name) && node.name.text === 'setup');
  const renderer = setup?.body?.statements.findLast(ts.isReturnStatement)?.expression;
  const root = renderer && ts.isArrowFunction(renderer) && ts.isBlock(renderer.body)
    ? renderer.body.statements.findLast(ts.isReturnStatement)?.expression : undefined;
  if (!root || !ts.isCallExpression(root) || !ts.isIdentifier(root.expression) || root.expression.text !== 'h' ||
      !ts.isStringLiteral(root.arguments[0]) || root.arguments[0].text !== 'div') return;
  const setupCalls = setup.body.statements.filter(ts.isExpressionStatement).map(node => node.expression).filter(ts.isCallExpression);
  if (!setupCalls.some(call => ts.isIdentifier(call.expression) && call.expression.text === 'expose' &&
      call.arguments[0]?.getText() === '{el: handleRef}') ||
      !setupCalls.some(call => ts.isIdentifier(call.expression) && call.expression.text === 'useElementRef' &&
        call.arguments.some(argument => ts.isArrowFunction(argument) && argument.body.getText() === 'props.elementRef'))) return;
  const props = new Map(options.properties.map(field => [JSON.parse(field.name), field]));
  if (props.get('className')?.type !== 'string' || !props.get('className').optional ||
      !props.get('xstyle')?.optional || !isVueStyleType(props.get('xstyle').type)) return;
  props.delete('className');
  props.delete('xstyle');
  const original = pinned.parameters[0].type.properties;
  if (props.size !== original.length || !original.every(field => {
    const name = JSON.parse(field.name);
    const local = props.get(name === 'ref' ? 'elementRef' : name);
    return local?.optional === field.optional && vueTypeEquivalent(field.type, local.type);
  })) return;
  return {renderer: 'native', element: 'div', props: options.properties, exposes: 'el', nativeRef: 'elementRef'};
}

function compareVueComponentSignature(evidence, expected, record, parameters) {
  if (evidence.name === 'ListReorderScope' && evidence.local === 'src/components/List/ListReorderScope.ts') {
    const [signature] = expected;
    const props = signature?.parameters[0]?.type.properties;
    const reorder = parameters?.properties?.find(field => field.name === '"reorder"');
    if (expected.length === 1 && signature.parameters.length === 1 && JSON.stringify(signature.returns) === JSON.stringify(reactNode) &&
        props?.length === 2 && props[0].name === '"children"' && !props[0].optional &&
        JSON.stringify(props[0].type) === JSON.stringify(reactNode) && props[1].name === '"reorder"' && !props[1].optional &&
        parameters?.properties?.length === 1 && reorder && rendersDefaultSetupSlot(record.vueDefinition, true) &&
        matchesListReorderContext(props[1].type, withoutOptionalUndefined(reorder.type))) {
      return {properties: parameters.properties, renderer: 'provider', slot: 'default'};
    }
    return;
  }
  const adapter = vueComponentAdapters.get(evidence.name);
  if (adapter?.file !== evidence.local || expected.length !== 1 || !parameters?.properties ||
      parameters.indexSignature || parameters.extends) return;
  const [signature] = expected;
  const [props] = signature.parameters;
  if (signature.generics || signature.parameters.length !== 1 || props.optional || props.rest ||
      !props.type.properties || props.type.indexSignature || props.type.extends ||
      signature.returns.library !== 'react' || signature.returns.symbol !== adapter.returns || signature.returns.arguments.length) return;

  const roots = record.template?.children.filter(node => node.type !== 3 && (node.type !== 2 || node.content.trim()));
  const first = roots?.[0];
  if (adapter.renderer === 'element' && (roots?.length !== 1 || first.tag !== 'div')) return;
  if (adapter.renderer === 'fragment' && (roots?.length !== 2 || first.tag !== 'slot')) return;
  if (adapter.renderer === 'descriptor' && (roots?.length !== 1 || first.tag !== 'slot' ||
      !first.props.some(prop => prop.name === 'if' && prop.exp?.content === 'false'))) return;
  const defaultSlot = adapter.renderer === 'provider' ? rendersDefaultSetupSlot(record.vueDefinition) : record.vueBindings?.defaultSlot;

  let fields = parameters.properties;
  if (adapter.slot) {
    if (!defaultSlot || fields.some(field => field.name === '"children"')) return;
    fields = [{name: '"children"', optional: false, readonly: false, type: reactNode}, ...fields];
  }
  if (adapter.renderer === 'descriptor') {
    fields = fields.map(field => ['"children"', '"endContent"'].includes(field.name) && isVueContent(field.type, 'VNodeChild')
      ? {...field, type: reactNode} : field);
  }
  if (JSON.stringify(componentTypeShape(fields)) !== JSON.stringify(componentTypeShape(props.type.properties))) return;
  return {properties: parameters.properties, renderer: adapter.renderer, ...(adapter.slot && {slot: 'default'})};
}

function matchesListReorderContext(expected, actual) {
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  const get = (shape, name) => shape?.properties?.find(field => field.name === JSON.stringify(name))?.type;
  function nullable(shape) {
    const members = shape?.union?.map(member => JSON.parse(member));
    if (members?.some(member => equal(member, nullValue))) {
      return members.find(member => get(member.recursive?.shape, 'session'))?.recursive;
    }
  }
  const pinned = nullable(expected);
  const vue = nullable(actual);
  const upstream = get(pinned?.shape, 'session');
  const local = get(vue?.shape, 'session');
  const controller = get(vue?.shape, 'controller');
  if (!upstream || !local || !controller || ![7, 9].includes(upstream.properties.length) ||
      !equal(upstream.properties.map(f => f.name), local.properties.map(f => f.name))) return false;
  if (upstream.properties.length === 9) {
    // StyleX returns a class and the Vue row also carries its scope attribute.
    const classField = {name: '"class"', optional: false, readonly: false, type: 'string'};
    for (const name of ['listLayout', 'rowLayout']) {
      const upstreamLayout = get(upstream, name)?.callback;
      const localLayout = get(local, name)?.callback;
      if (!upstreamLayout || !localLayout) return false;
      const row = name === 'rowLayout';
      const style = row ? get(upstreamLayout.returns, 'rowStyle') : upstreamLayout.returns;
      if (!equal(style, styleXStyles)) return false;
      const attributes = {properties: row ? [classField, ...get(local, 'rowStyle').properties] : [classField]};
      const returns = !row ? attributes : {properties: upstreamLayout.returns.properties.map(field =>
        field.name === '"rowStyle"' ? {...field, type: attributes} : field)};
      if (!matchesRendererCalls([{...upstreamLayout, returns}], [localLayout])) return false;
    }
  }
  const props = (shape, framework, symbol, name) => {
    const component = get(shape, name);
    return component?.library === framework && component.symbol === symbol &&
      component.arguments.length === 1 ? component.arguments[0] : undefined;
  };
  const pinnedProps = name => props(upstream, 'react', 'ComponentType', name);
  const vueProps = name => props(local, 'vue', 'Component', name);
  const key = unionShape(['number', 'string']);
  const domain = type => componentTypeShape(type, new Map(), member =>
    member.library === 'react' && member.symbol === 'Key' && member.arguments.length === 0 ? key : undefined);
  // The scope keys come from the Reorderable constructor, which accepts string
  // and number keys. Vue resolves row names from the element ref or a getter.
  const row = get(vueProps('RowName'), 'row');
  const rowRef = get(pinnedProps('RowName'), 'row');
  const element = row?.vue === 'MaybeRefOrGetter' ? row.value :
    row?.library === 'vue' && row.symbol === 'MaybeRefOrGetter' && row.arguments.length === 1 ? row.arguments[0] : undefined;
  if (!element || rowRef?.library !== 'react' || rowRef.symbol !== 'RefObject' ||
      !equal([element], rowRef.arguments) ||
      !vueTypeEquivalent(get(pinnedProps('RowName'), 'label'), get(vueProps('RowName'), 'label')) ||
      !vueTypeEquivalent(domain(pinnedProps('Handle')), vueProps('Handle')) ||
      !equal(get(pinnedProps('Host'), 'reorder'), {recursiveReference: pinned.id}) ||
      !equal(get(vueProps('Host'), 'reorder'), {recursiveReference: vue.id})) return false;
  for (const name of ['commit', 'ownsCommit']) {
    if (!equal(get(upstream, name), get(local, name)) || !equal(get(local, name), get(controller, name))) return false;
  }
  const oldOptions = get(pinned.shape, 'options')?.recursive;
  const options = get(vue.shape, 'options');
  const origin = oldOptions?.shape.properties.find(field => field.name === '"startedBy"');
  if (!origin?.optional || !equal(origin.type, {recursiveReference: oldOptions.id}) ||
      !vueTypeEquivalent(domain({properties: oldOptions.shape.properties.filter(field => field !== origin)}), options)) return false;
  const exactField = (name, value) => ({properties: [{name: JSON.stringify(name), optional: false, readonly: false,
    type: {literals: [JSON.stringify(value)]}}]});
  return equal(get(upstream, 'rowStyle'), styleXStyles) &&
    equal(get(local, 'rowStyle'), exactField('data-astryx-reorder-scope-row', '')) &&
    equal(get(upstream, 'listStyle'), {typeof: 'reorderListStyle'}) &&
    equal(get(local, 'listStyle'), exactField('class', 'astryx-list__reorder-scope'));
}

const vueRenderable = type => isVueContent(type, 'VNodeChild') || isVueContent(type, 'VNodeArrayChildren') ||
  isVueContent(type, 'VNode') || isVueContent(type, 'Component') || isVueContent(type, 'DefineComponent');
const nullOrUndefined = type => type?.literals?.length > 0 &&
  type.literals.every(value => ['null', 'undefined'].includes(value));
const scalarRenderable = type => ['string', 'number', 'boolean', 'bigint', 'symbol', 'unknown'].includes(type) ||
  nullOrUndefined(type) ||
  type?.literals?.every(value => {
    const parsed = JSON.parse(value);
    return parsed == null || ['string', 'number', 'boolean'].includes(typeof parsed);
  });

function isVueRenderable(type, expectedSymbol = 'ReactNode') {
  if (type == null) return false;
  if (vueRenderable(type)) return true;
  if (expectedSymbol === 'ReactNode' && scalarRenderable(type)) return true;
  if (expectedSymbol !== 'ReactNode' && nullOrUndefined(type)) return true;
  if (type.union) {
    return type.union.map(member => JSON.parse(member)).every(member => isVueRenderable(member, expectedSymbol));
  }
  if (type.array) return expectedSymbol === 'ReactNode' && isVueRenderable(type.array, expectedSymbol);
  if (type.template) return expectedSymbol === 'ReactNode';
  if (type.callback) return isVueRenderable(type.callback.returns, expectedSymbol);
  return false;
}

function isVueElementType(type) {
  if (type === 'string' || vueRenderable(type) || type?.template) return true;
  if (type?.literals?.every(value => typeof JSON.parse(value) === 'string')) return true;
  if (type.union) return type.union.map(member => JSON.parse(member)).every(isVueElementType);
  return false;
}

function eventSymbol(symbol) {
  return symbol.endsWith('EventHandler') ? symbol.slice(0, -'Handler'.length) : symbol;
}

function isVueStyleType(type) {
  if (isVueContent(type, 'CSSProperties') || isVueContent(type, 'StyleValue')) return true;
  if (type?.reference === 'Record' && type.arguments?.[0] === 'string') {
    const value = type.arguments[1];
    return value === 'string' || value === 'number' ||
      value?.union?.map(member => JSON.parse(member)).every(member =>
        ['string', 'number'].includes(member) || nullOrUndefined(member));
  }
  if (type?.array) return isVueStyleType(type.array);
  if (type?.union) return type.union.map(member => JSON.parse(member)).every(isVueStyleType);
  return nullOrUndefined(type);
}

function isNativeEvent(type, symbol) {
  if (type?.intersection) {
    return type.intersection.some(member => isNativeEvent(JSON.parse(member), symbol));
  }
  const expected = eventSymbol(symbol);
  const native = expected === 'SyntheticEvent' || expected === 'ChangeEvent' ? 'Event' : expected;
  return type?.reference === native && type.arguments.length === 0;
}

function isVueRefValue(type, expectedValue) {
  if (type == null) return false;
  if (vueTypeEquivalent(expectedValue, type)) return true;
  if (type.reference === 'Readonly' && type.arguments[0]?.vue === 'Ref') {
    return isVueRefValue(type.arguments[0], expectedValue);
  }
  if (type.vue === 'Ref' || type.vue === 'MaybeRef' || type.vue === 'MaybeRefOrGetter' ||
      type.vue === 'ComputedRef' || type.vue === 'Readonly<Ref>') {
    return vueTypeEquivalent(expectedValue, type.value) ||
      type.value?.union?.map(member => JSON.parse(member)).some(member => vueTypeEquivalent(expectedValue, member));
  }
  if (type.callback?.parameters.length === 1) {
    const [parameter] = type.callback.parameters;
    return !parameter.optional && !parameter.rest &&
      (vueTypeEquivalent(unionShape([expectedValue, nullValue]), parameter.type) ||
       parameter.type?.union?.map(member => JSON.parse(member)).some(member =>
         vueTypeEquivalent(expectedValue, member) || nullOrUndefined(member)));
  }
  if (type.properties?.length === 1 && type.properties[0].name === '"current"' &&
      !type.properties[0].optional) {
    return vueTypeEquivalent(unionShape([expectedValue, nullValue]), type.properties[0].type);
  }
  return nullOrUndefined(type);
}

function literalSet(type) {
  if (!type) return;
  if (type.literals?.every(value => value.startsWith('"'))) {
    return new Set(type.literals.map(value => JSON.parse(value)));
  }
  if (!type.union) return;
  const values = new Set();
  for (const member of type.union) {
    const literals = literalSet(JSON.parse(member));
    if (!literals) return;
    for (const value of literals) values.add(value);
  }
  return values;
}

function unionLiterals(values) {
  return values.length ? {literals: values.map(value => JSON.stringify(value)).sort()} : 'never';
}

function resolveUtilityType(type) {
  if (!['Extract', 'Exclude', 'Pick', 'Omit'].includes(type?.reference)) return;
  const [source, selection] = type.arguments ?? [];
  if (!source) return;
  if (type.reference === 'Extract' || type.reference === 'Exclude') {
    const literals = literalSet(selection);
    if (!literals) return;
    const sourceLiterals = literalSet(source);
    if (sourceLiterals) {
      const kept = [...sourceLiterals].filter(value =>
        literals.has(value) === (type.reference === 'Extract'));
      return unionLiterals(kept);
    }
    const members = source.union?.map(member => JSON.parse(member));
    if (!members) return;
    const kept = members.flatMap(member => type.reference === 'Exclude' ? [member] : []);
    return kept.length === 1 ? kept[0] : {union: kept.map(member => JSON.stringify(member)).sort()};
  }
  const selected = literalSet(selection);
  if (!selected) return;
  // A direct Pick can resolve its own declared keys when the interface also
  // inherits renderer attributes whose full shape is unavailable.
  const declared = source.properties;
  const ownKeys = new Set(declared?.map(field => JSON.parse(field.name)));
  const sourceProperties = type.reference === 'Pick' && [...selected].every(key => ownKeys.has(key))
    ? declared : expandedProperties(source);
  if (!sourceProperties) return;
  return {
    properties: sourceProperties.filter(field =>
      selected.has(JSON.parse(field.name)) === (type.reference === 'Pick')),
  };
}

function expandedProperties(type, depth = 0) {
  if (!type || depth > 8) return type?.properties;
  const resolved = resolveUtilityType(type);
  if (resolved) return expandedProperties(resolved, depth + 1);
  if (type.intersection) {
    const fields = new Map();
    for (const member of type.intersection.map(value => JSON.parse(value))) {
      const expanded = expandedProperties(member, depth + 1);
      if (!expanded) return;
      for (const field of expanded) fields.set(field.name, field);
    }
    return [...fields.values()];
  }
  if (type.union || !type.properties && !type.extends) return;
  const fields = new Map((type.properties ?? []).map(field => [field.name, field]));
  for (const parent of type.extends ?? []) {
    const expanded = expandedProperties(resolveUtilityType(JSON.parse(parent)) ?? JSON.parse(parent), depth + 1);
    if (!expanded) return;
    for (const field of expanded) fields.set(field.name, field);
  }
  return [...fields.values()];
}

function indexedFields(type) {
  const keys = literalSet(type.index);
  if (!keys?.size || !type.object) return;
  function find(object, key, depth = 0) {
    if (!object || depth > 8) return;
    if (object.union) {
      const members = object.union.map(member => find(JSON.parse(member), key, depth + 1));
      if (!members.every(Boolean)) return;
      return {type: unionShape(members.map(field => field.type)), optional: members.some(field => field.optional)};
    }
    const field = object.properties?.find(property => property.name === JSON.stringify(key));
    if (field) return field;
    if (object.reference === 'Omit' || object.reference === 'Pick') {
      const [base, selection] = object.arguments;
      const included = literalSet(selection)?.has(key);
      if (included === (object.reference === 'Pick')) return find(base, key, depth + 1);
    }
    const bases = object.extends?.map(parent => find(JSON.parse(parent), key, depth + 1)).filter(Boolean);
    if (bases?.length && bases.every(parent => JSON.stringify(parent) === JSON.stringify(bases[0]))) return bases[0];
  }
  const fields = [...keys].map(key => find(type.object, key));
  if (fields.every(Boolean)) return unionShape(fields.flatMap(field => field.optional ? [field.type, undefinedValue] : [field.type]));
}

function isReactHtmlAttributesCarrier(type) {
  if (type?.library === 'react' && ['HTMLAttributes', 'ThHTMLAttributes', 'TdHTMLAttributes'].includes(type.symbol)) return true;
  if (!type?.intersection) return false;
  return type.intersection.map(member => JSON.parse(member)).every(member =>
    isReactHtmlAttributesCarrier(member) ||
    member.properties?.every(field => field.name === '"ref"' && field.optional));
}

function isVueAttributesCarrier(type) {
  if (type?.reference === 'Record' && type.arguments?.[0] === 'string') return true;
  if (type?.properties?.every(field =>
      ['"class"', '"style"', '"ref"'].includes(field.name))) return true;
  if (!type?.intersection) return false;
  return type.intersection.map(member => JSON.parse(member)).every(isVueAttributesCarrier);
}

function chatBadgeToken(type) {
  if (type.intersection?.length !== 2) return;
  const parts = type.intersection.map(part => JSON.parse(part));
  const own = parts.find(part => part.properties?.some(field => field.name === '"value"'));
  const badge = parts.find(part => part.reference === 'Omit');
  if (!own || !badge || badge.arguments.length !== 2) return;
  const [props, omitted] = badge.arguments;
  const map = values => new Map(values?.map(field => [JSON.parse(field.name), field]));
  const ownProps = map(own.properties);
  const badgeProps = map(props.properties);
  const value = ownProps.get('value');
  const label = badgeProps.get('label');
  const icon = ownProps.get('icon') ?? badgeProps.get('icon');
  const variant = badgeProps.get('variant');
  const exclusions = [...(literalSet(omitted) ?? [])].sort().join(' ');
  if (!value || value.optional || value.type !== 'string' || !label || !icon?.optional || !variant?.optional ||
      (ownProps.size !== 1 && !(ownProps.size === 2 && ownProps.has('icon'))) ||
      exclusions !== (ownProps.has('icon') ? 'className icon ref style xstyle' : 'className ref style xstyle')) return;
  const rendererContent = input => {
    const members = input.union?.map(part => JSON.parse(part)) ?? [input];
    return members.some(part => JSON.stringify(part) === JSON.stringify(reactNode)) || isVueRenderable(input, 'ReactNode');
  };
  if (rendererContent(label.type) && rendererContent(icon.type)) return variant.type;
}

function vueTypeEquivalent(expected, actual) {
  if (expected === undefined || actual === undefined) return false;
  const same = (left, right) => JSON.stringify(componentTypeShape(left)) === JSON.stringify(componentTypeShape(right));
  if (same(expected, actual)) return true;
  const badge = chatBadgeToken(expected);
  if (badge && same(badge, chatBadgeToken(actual))) return true;
  if (actual === 'boolean' && same(expected, {literals: ['false', 'true']})) return true;
  if (actual === 'string' && (
    expected.library === 'react' && expected.symbol === 'AriaRole' ||
    expected.object?.library === 'react' && ['InputHTMLAttributes', 'TextareaHTMLAttributes'].includes(expected.object.symbol) &&
      same(expected.index, {literals: ['"autoComplete"']})
  )) return true;
  const resolvedExpected = resolveUtilityType(expected);
  if (resolvedExpected && vueTypeEquivalent(resolvedExpected, actual)) return true;
  const resolvedActual = resolveUtilityType(actual);
  if (resolvedActual && vueTypeEquivalent(expected, resolvedActual)) return true;
  const indexedExpected = expected.object && indexedFields(expected);
  const indexedActual = actual.object && indexedFields(actual);
  if (indexedExpected && indexedActual && vueTypeEquivalent(indexedExpected, indexedActual)) return true;
  if (expected.keyof?.properties && actual.literals) {
    const expectedKeys = expected.keyof.properties.map(field => JSON.parse(field.name)).sort();
    const actualKeys = actual.literals.map(value => JSON.parse(value)).sort();
    return JSON.stringify(expectedKeys) === JSON.stringify(actualKeys);
  }
  if (expected.recursive && actual.recursive && expected.recursive.id === actual.recursive.id) {
    return vueTypeEquivalent(expected.recursive.shape, actual.recursive.shape);
  }
  if (actual.vue) {
    if (expected.library === 'react' && expected.symbol === 'Ref') return isVueRefValue(actual, expected.arguments[0]);
    if (expected.library === 'react' && expected.symbol === 'RefObject') return isVueRefValue(actual, expected.arguments[0]);
    return vueTypeEquivalent(expected, actual.value);
  }
  if (expected.library && expected.library === actual.library && expected.symbol === actual.symbol &&
      expected.arguments.length === actual.arguments.length &&
      expected.arguments.every((argument, index) => vueTypeEquivalent(argument, actual.arguments[index]))) return true;
  if (expected.library === 'react') {
    if (expected.symbol === 'HTMLAttributeReferrerPolicy' && same(actual, {reference: 'ReferrerPolicy', arguments: []})) return true;
    if (expected.symbol === 'Key' && same(actual, unionShape(['string', 'number', 'bigint']))) return true;
    if (['ReactNode', 'ReactElement', 'JSX.Element'].includes(expected.symbol)) {
      return isVueRenderable(actual, expected.symbol);
    }
    if (expected.symbol === 'ComponentType' && actual.library === 'vue' && actual.symbol === 'Component') {
      if (!expected.arguments.length || !actual.arguments.length) return true;
      return expected.arguments.length === actual.arguments.length &&
        expected.arguments.every((argument, index) => vueTypeEquivalent(argument, actual.arguments[index]));
    }
    if (expected.symbol === 'ElementType' || expected.symbol === 'ComponentType') return isVueElementType(actual);
    if (expected.symbol === 'Ref' || expected.symbol === 'RefObject') {
      if (actual.union) {
        const members = actual.union.map(member => JSON.parse(member));
        return members.every(member => isVueRefValue(member, expected.arguments[0]));
      }
      return isVueRefValue(actual, expected.arguments[0]);
    }
    if (expected.symbol === 'CSSProperties') return isVueStyleType(actual);
    if (expected.symbol.endsWith('EventHandler') && actual.callback) {
      const [parameter] = actual.callback.parameters;
      return actual.callback.parameters.length === 1 && !parameter.optional && !parameter.rest &&
        isNativeEvent(parameter.type, expected.symbol) && vueTypeEquivalent('void', actual.callback.returns);
    }
    if (expected.symbol.endsWith('Event')) return isNativeEvent(actual, expected.symbol);
  }
  if (expected.library === '@lexical/react/LexicalAutoLinkPlugin' && expected.symbol === 'LinkMatcher' &&
      actual.library === '@lexical/link' && actual.symbol === 'LinkMatcher') return true;
  if (expected.library === '@stylexjs/stylex' && expected.symbol === 'StyleXStyles') return isVueStyleType(actual);
  if (isReactHtmlAttributesCarrier(expected) && isVueAttributesCarrier(actual)) return true;
  if (expected.array === 'any' && actual.array && isVueStyleType(actual.array)) return true;
  if (actual.library === 'vue' && actual.symbol === 'Component' && actual.arguments.length === 1 &&
      expected.callback?.parameters.length === 1 && same(expected.callback.returns, reactNode)) {
    const [parameter] = expected.callback.parameters;
    return !parameter.optional && !parameter.rest && vueTypeEquivalent(parameter.type, actual.arguments[0]);
  }
  if (expected.callback && actual.callback) {
    return same(expected.callback.generics, actual.callback.generics) &&
      expected.callback.parameters.length === actual.callback.parameters.length &&
      expected.callback.parameters.every((parameter, index) => {
        const other = actual.callback.parameters[index];
        return (parameter.optional === other.optional || !parameter.optional && other.optional) &&
          parameter.rest === other.rest && vueTypeEquivalent(parameter.type, other.type);
      }) && (expected.callback.returns === 'void' ||
        vueTypeEquivalent(expected.callback.returns, actual.callback.returns));
  }
  if (expected.union) {
    const expectedMembers = expected.union.map(member => JSON.parse(member));
    const containsElementType = expectedMembers.some(member => member.library === 'react' && member.symbol === 'ElementType');
    if (containsElementType && expectedMembers.every(member => member.symbol === 'ElementType' || literalSet(member))) {
      return isVueElementType(actual);
    }
    const resolved = expectedMembers.map(member => resolveUtilityType(member) ?? member);
    if (resolved.some((member, index) => member !== expectedMembers[index])) {
      return vueTypeEquivalent(unionShape(resolved), actual);
    }
    const hasReactNode = expectedMembers.some(member =>
      member.library === 'react' && member.symbol === 'ReactNode');
    const equivalent = (wanted, candidate) => vueTypeEquivalent(wanted, candidate) ||
      hasReactNode && (wanted === 'boolean' || nullOrUndefined(wanted) ||
        wanted.literals?.length === 1 && ['true', 'false'].includes(wanted.literals[0])) &&
      isVueRenderable(candidate, 'ReactNode');
    if (!actual.union) return expectedMembers.some(member => equivalent(member, actual));
    const candidates = actual.union.map(member => JSON.parse(member));
    return expectedMembers.every(member => candidates.some(candidate => equivalent(member, candidate))) &&
      candidates.every(candidate => expectedMembers.some(member => equivalent(member, candidate)));
  }
  if (actual.union) {
    return actual.union.map(member => JSON.parse(member)).every(member => vueTypeEquivalent(expected, member));
  }
  if (expected.array && actual.array) {
    return (expected.readonly === actual.readonly || !expected.readonly && actual.readonly) &&
      vueTypeEquivalent(expected.array, actual.array);
  }
  const expectedFields = expandedProperties(expected);
  const actualFields = expandedProperties(actual);
  if (expectedFields && actualFields) {
    const localFields = new Map(actualFields.map(field => [field.name, field]));
    const aliases = new Map([['"ref"', '"elementRef"']]);
    return expectedFields.every(field => {
      const other = localFields.get(field.name) ?? localFields.get(aliases.get(field.name));
      return other && (field.optional === other.optional || !field.optional && other.optional) &&
        vueTypeEquivalent(field.type, other.type);
    });
  }
  if (expected.reference && actual.reference === expected.reference) {
    return expected.arguments.length === actual.arguments.length &&
      expected.arguments.every((argument, index) => vueTypeEquivalent(argument, actual.arguments[index]));
  }
  if (expected.predicate && actual.predicate) {
    return expected.predicate.parameter === actual.predicate.parameter &&
      expected.predicate.asserts === actual.predicate.asserts &&
      vueTypeEquivalent(expected.predicate.type, actual.predicate.type);
  }
  if (expected.library?.startsWith('react') && actual.reference) return isNativeEvent(actual, expected.symbol);
  return false;
}

function templateForwardsAttrs(template) {
  let found = false;
  function visit(node) {
    if (found || !node) return;
    if (node.props?.some(prop => prop.name === 'bind' && !prop.arg &&
        /(?<![\w$])\$attrs(?![\w$])/u.test(prop.exp?.content ?? ''))) {
      found = true;
      return;
    }
    for (const child of node.children ?? []) visit(child);
  }
  for (const child of template?.children ?? []) visit(child);
  return found;
}

const vueBasePropExtras = new Set([
  'className', 'xstyle', 'style', 'elementRef', 'dataTestid', 'data-testid', 'children',
]);

function hasInheritedAttributes(type, depth = 0) {
  if (!type || depth > 6) return false;
  if (type.indexSignature || type.extends?.length) return true;
  const members = type.union ?? type.intersection;
  return members?.some(member => hasInheritedAttributes(JSON.parse(member), depth + 1)) === true;
}

function isReactRenderer(type) {
  if (type?.library === 'react') {
    return ['ReactNode', 'ReactElement', 'JSX.Element', 'FunctionComponentElement'].includes(type.symbol);
  }
  if (type?.union) {
    return type.union.map(member => JSON.parse(member)).every(member =>
      isReactRenderer(member) || nullOrUndefined(member));
  }
  return false;
}

const domPropExtras = new Set([
  'id', 'role', 'tabIndex', 'title', 'slot', 'accessKey', 'autoFocus', 'contentEditable', 'dir',
  'draggable', 'hidden', 'inputMode', 'lang', 'spellCheck', 'translate',
  'href', 'target', 'rel', 'type', 'name', 'value', 'defaultValue', 'checked', 'defaultChecked',
  'selected', 'multiple', 'disabled', 'readOnly', 'required', 'placeholder', 'autoComplete',
  'autoCorrect', 'autoCapitalize', 'enterKeyHint', 'form', 'formAction', 'formEncType', 'formMethod',
  'formNoValidate', 'formTarget', 'list', 'max', 'maxLength', 'min', 'minLength', 'pattern',
  'step', 'wrap', 'rows', 'cols', 'accept', 'capture', 'download', 'referrerPolicy',
  'src', 'srcSet', 'alt', 'width', 'height', 'loading',
  'onClick', 'onDoubleClick', 'onKeyDown', 'onKeyUp', 'onBlur', 'onFocus', 'onInput', 'onChange',
  'onMouseDown', 'onMouseUp', 'onMouseEnter', 'onMouseLeave', 'onMouseMove', 'onMouseOver', 'onMouseOut',
  'onPointerDown', 'onPointerUp', 'onPointerEnter', 'onPointerLeave', 'onPointerMove', 'onPointerCancel',
  'onContextMenu', 'onSubmit', 'onScroll', 'onWheel',
  'onTouchStart', 'onTouchMove', 'onTouchEnd', 'onTouchCancel',
  'onClickCapture', 'onDoubleClickCapture', 'onKeyDownCapture', 'onKeyUpCapture',
  'onBlurCapture', 'onFocusCapture', 'onInputCapture', 'onChangeCapture',
  'onMouseDownCapture', 'onMouseUpCapture', 'onMouseEnterCapture', 'onMouseLeaveCapture',
  'onMouseMoveCapture', 'onMouseOverCapture', 'onMouseOutCapture',
  'onPointerDownCapture', 'onPointerUpCapture', 'onPointerEnterCapture', 'onPointerLeaveCapture',
  'onPointerMoveCapture', 'onPointerCancelCapture', 'onContextMenuCapture', 'onSubmitCapture',
]);

function isVueBasePropExtra(name, hasInheritedAttributes) {
  return vueBasePropExtras.has(name) || name === 'testId' || name.startsWith('onUpdate:') ||
    /^aria[-A-Z]/u.test(name) || /^data[-A-Z]/u.test(name) ||
    hasInheritedAttributes && domPropExtras.has(name);
}

function matchesDropdownItems(expected, actual) {
  const aliases = componentTypeShape(actual, new Map(), type => {
    if (!type.union) return;
    const members = type.union.map(member => JSON.parse(member));
    const known = member => member === 'string' || isVueContent(member, 'Component') || isVueContent(member, 'VNode') ||
      member.literals?.every(value => value.startsWith('"'));
    if (members.includes('string') &&
        members.some(member => isVueContent(member, 'VNode')) &&
        members.some(member => isVueContent(member, 'Component')) &&
        members.every(known)) return unionShape([reactNode, reactIconComponent]);
  });
  return vueTypeEquivalent(componentTypeShape(expected), aliases);
}

function matchesDropdownButton(expected, actual) {
  if (expected.reference !== 'Omit' || actual.intersection?.length !== 2) return false;
  const [wanted, excluded] = expected.arguments;
  const parts = actual.intersection.map(part => JSON.parse(part));
  const base = parts.find(part => part.reference === 'Omit');
  const content = parts.find(part => part.properties);
  const local = base?.arguments[0];
  const omitted = type => JSON.stringify(type) === JSON.stringify({literals: ['"onClick"']});
  if (!omitted(excluded) || !omitted(base?.arguments[1]) ||
      !matchingNativeBase(wanted, {element: 'HTMLButtonElement', omitted: []}) ||
      !local?.properties || JSON.stringify(content?.properties.map(field => field.name)) !== JSON.stringify(['"children"', '"ref"'])) {
    return false;
  }
  const fields = wanted.properties.filter(field => field.name !== '"onClick"');
  const candidate = [...local.properties.filter(field => field.name !== '"onClick"'), ...content.properties];
  const known = new Set([...fields.map(field => field.name), '"className"']);
  return candidate.every(field => known.has(field.name)) &&
    vueTypeEquivalent({properties: fields}, {properties: candidate});
}

function mappedComponentProp(evidence, name, wanted, received, record) {
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  const items = [
    ['BreadcrumbItem', 'src/components/Breadcrumbs/BreadcrumbItem.vue', 'menu'],
    ['ContextMenu', 'src/components/ContextMenu/ContextMenu.vue', 'items'],
    ['DropdownMenu', 'src/components/DropdownMenu/DropdownMenu.vue', 'items'],
    ['MoreMenu', 'src/components/MoreMenu/MoreMenu.vue', 'items'],
  ];
  if (items.some(([entry, file, prop]) => evidence.name === entry && evidence.local === file && name === prop)) {
    return matchesDropdownItems(wanted, received);
  }
  if (name === 'button' && evidence.local === 'src/components/DropdownMenu/DropdownMenu.vue') {
    return matchesDropdownButton(wanted, received);
  }
  if (name === 'renderTrigger' && ['ComplexSelector', 'MultiSelector'].includes(evidence.name) &&
      evidence.local === `src/components/${evidence.name}/${evidence.name}.vue`) {
    const callback = wanted.callback;
    const input = callback?.parameters[0];
    if (callback?.parameters.length !== 1 || input.type.extends?.length !== 1 || !input.type.properties) return false;
    const base = JSON.parse(input.type.extends[0]);
    if (base.reference !== 'Omit') return false;
    const members = base.arguments[0].intersection?.map(member => JSON.parse(member));
    const style = members?.find(member => member.properties);
    const attrs = members?.find(member => member.reference === 'Omit');
    const expectedStyles = ['containerClassName', 'containerStyle', 'containerXstyle', 'controlClassName', 'controlStyle', 'controlXstyle'];
    if (members?.length !== 2 || !equal(style?.properties.map(field => JSON.parse(field.name)), expectedStyles) ||
        !style.properties.every(field => field.optional) || !attrs?.arguments[0].extends ||
        !equal([...(literalSet(attrs.arguments[1]) ?? [])].sort(), ['className', 'style', 'xstyle'])) return false;
    return vueTypeEquivalent({callback: {...callback, parameters: [{...input, type: {properties: input.type.properties}}]}}, received);
  }
  if (name === 'participants' && evidence.local === 'src/components/CommentPin/CommentPin.vue' &&
      wanted.tuple?.length === 2 && received.tuple?.length === 2) {
    const avatar = {properties: [{name: '"avatarSrc"', optional: true, readonly: false, type: 'string'}]};
    const participant = wanted.tuple[0].type;
    if (!participant.properties?.some(field => field.name === '"src"' && field.optional && field.type === 'string')) return false;
    const compatible = {intersection: [JSON.stringify(participant), JSON.stringify(avatar)].sort()};
    if (!equal(wanted.tuple[1].type, {array: participant, readonly: false}) &&
        !equal(wanted.tuple[1].type, {array: participant})) return false;
    return equal({...wanted, tuple: [
      {...wanted.tuple[0], type: compatible},
      {...wanted.tuple[1], type: {...wanted.tuple[1].type, array: compatible}},
    ]}, received);
  }
  if (name === 'theme' && evidence.local === 'src/theme/Theme.vue') {
    if (received.union?.length === 2 && !wanted.union) {
      // Accept JSON from the theme builder in addition to the complete
      // DefinedTheme record. Keep the full record comparison below.
      const variants = received.union.map(part => JSON.parse(part));
      const fields = [
        ['__built', 'boolean'], ['name', 'string'],
        ['tokens', {reference: 'Readonly', arguments: [{reference: 'Record', arguments: ['string', 'string']}]}],
      ].map(([key, type]) => ({name: JSON.stringify(key), optional: false, readonly: true, type}));
      const built = variants.find(part => equal(part.properties, fields));
      if (!built) return false;
      received = variants.find(part => part !== built);
    }
    return matchesVueCallSignatures([{parameters: [], returns: wanted}], [{parameters: [], returns: received}],
      {name: 'getRegisteredTheme', local: 'src/theme/themeRegistry.ts'});
  }
  if (name === 'interest' && evidence.local === 'src/components/Text/TruncationTooltip.vue') {
    return matchesVueCallSignatures([{parameters: [], returns: wanted}], [{parameters: [], returns: received}],
      {name: 'useTruncationTooltipInterest', local: 'src/components/Text/useTruncationTooltipInterest.ts'});
  }
  if (name === 'anchorRef' && evidence.local === 'src/components/Popover/Popover.vue') {
    const element = {reference: 'HTMLElement', arguments: []};
    return equal(wanted, {library: 'react', symbol: 'RefObject', arguments: [element]}) && equal(received, unionShape([
      element, nullValue, {library: 'vue', symbol: 'ComponentPublicInstance', arguments: []},
      {reference: 'Readonly', arguments: [{vue: 'Ref', value: 'unknown'}]},
      {properties: [{name: '"current"', optional: false, readonly: true, type: 'unknown'}]},
    ]));
  }
  if (!['value', 'onChange'].includes(name) || !['BaseTypeahead', 'Typeahead'].includes(evidence.name) ||
      evidence.local !== `src/components/Typeahead/${evidence.name}.vue`) return false;
  const value = unionShape([{parameter: 0}, nullValue]);
  const extended = unionShape([{parameter: 0}, nullValue, 'string']);
  const signature = name === 'value' ? value : refCallback(value, 'void');
  const extension = name === 'value' ? extended : refCallback(extended, 'void');
  return equal(wanted, signature) && equal(received, extension) &&
    readFileSync(record.file, 'utf8').includes("const legacy = typeof props.value === 'string';");
}

function compareVueSfcSignature(evidence, expected, record, comparison) {
  const debug = process.env.AUDIT_DEBUG_SFC === '*' || process.env.AUDIT_DEBUG_SFC === evidence.name;
  const fail = (reason, details) => {
    if (debug) console.error(`SFC ${evidence.name}: ${reason}`, details === undefined ? '' : details);
    return {renderer: 'vue-sfc', mismatch: reason, ...(details !== undefined && {details})};
  };
  if (!record?.file.endsWith('.vue') || !expected.length || !comparison) {
    return fail('shape', {file: record?.file, signatures: expected.length, local: Boolean(comparison)});
  }
  const {upstreamProps, localProps} = comparison;
  if (expected.some(signature => signature.parameters.length !== 1)) {
    return fail('parameters', expected.map(signature => signature.parameters.length));
  }
  const inputs = expected.map(signature => signature.parameters[0]);
  if (inputs.some(input => input.optional || input.rest)) return fail('input');
  if (!expected.every(signature => isReactRenderer(signature.returns))) {
    return fail('returns', expected.map(signature => signature.returns));
  }
  const expectedGenerics = Math.max(0, ...expected.map(signature => signature.generics?.length ?? 0));
  const localGenerics = record.propsGenerics?.length ?? 0;
  if (expectedGenerics !== localGenerics) {
    return fail('generics', {expected: expectedGenerics, actual: localGenerics});
  }

  const bindings = record.vueBindings ?? {};
  const inheritedAttributes = inputs.some(input => hasInheritedAttributes(input.type));
  const forwardsAttributes = bindings.usesAttrs || bindings.inheritsAttrs || bindings.mergedRootProps ||
    templateForwardsAttrs(record.template);
  if (inheritedAttributes && !forwardsAttributes) return fail('attrs', bindings);

  const props = componentPropComparison(upstreamProps, localProps, bindings, evidence.name);
  const unmappedMissing = props.missing.filter(name => props.observedVueBindings[name] === undefined &&
    !(name === 'data-testid' && forwardsAttributes));
  const unmappedExtra = props.extra.filter(name => !isVueBasePropExtra(name, inheritedAttributes) &&
    props.observedVueExtraBindings[name] === undefined);
  const optionality = props.optionality.filter(name =>
    !(upstreamProps.props.get(name) === false && localProps.props.get(name) === true));
  if (unmappedMissing.length || unmappedExtra.length || optionality.length || props.branches) {
    return fail('props', {unmappedMissing, unmappedExtra, optionality, branches: props.branches});
  }

  const types = compareComponentPropTypes(upstreamProps, localProps);
  const typeFailures = types.differences.filter(({name, expected: upstreamType, actual: localType}) => {
    if (/[xX]style$/u.test(name) && isVueStyleType(localType)) {
      const variants = upstreamType.union?.map(part => JSON.parse(part)) ?? [upstreamType];
      if (variants.every(part => part === 'any' || part.array === 'any')) return false;
    }
    const acceptsOmission = upstreamProps.props.get(name) || localProps.props.get(name);
    const wanted = acceptsOmission ? withoutOptionalUndefined(upstreamType) : upstreamType;
    const received = localProps.props.get(name) ? withoutOptionalUndefined(localType) : localType;
    return !vueTypeEquivalent(wanted, received) && !mappedComponentProp(evidence, name, wanted, received, record);
  });
  if (types.unresolved.length || typeFailures.length) {
    return fail('types', {unresolved: types.unresolved, typeFailures});
  }

  return {
    renderer: 'vue-sfc',
    props: Object.fromEntries(localProps.types),
    ...(bindings.defaultSlot && {slot: 'default'}),
    ...(Object.keys(props.observedVueBindings).length && {bindings: props.observedVueBindings}),
    ...(Object.keys(props.observedVueExtraBindings).length && {extraBindings: props.observedVueExtraBindings}),
    ...(props.optionality.length && {relaxedOptionality: props.optionality}),
  };
}

function declarationEntry(directory, definition, installed) {
  const target = typeof definition === 'string' ? definition
    : installed ? definition?.types ?? definition?.source : definition?.source ?? definition?.types ?? definition?.default;
  if (typeof target === 'string' && /\.(?:[cm]?ts|tsx|vue)$/u.test(target)) return resolve(directory, target);
}

function localEntry(exports, key) {
  if (Object.hasOwn(exports, key)) return exports[key];
  for (const pattern of Object.keys(exports).filter(name => name.includes('*')).sort((a, b) => b.length - a.length)) {
    const [prefix, suffix] = pattern.split('*');
    if (!key.startsWith(prefix) || !key.endsWith(suffix)) continue;
    const capture = key.slice(prefix.length, suffix ? -suffix.length : undefined);
    const rule = exports[pattern];
    const substitute = target => typeof target === 'string' ? target.replaceAll('*', capture) : target;
    return typeof rule === 'string' ? substitute(rule)
      : Object.fromEntries(Object.entries(rule).map(([condition, target]) => [condition, substitute(target)]));
  }
}

function packageTypeResolver(packagesByName) {
  return specifier => {
    const match = /^(@[^/]+\/[^/]+)(\/.*)?$/u.exec(specifier);
    const owner = match && packagesByName.get(match[1]);
    if (!owner) return undefined;
    const key = match[2] ? `.${match[2]}` : '.';
    const file = declarationEntry(owner.directory, localEntry(owner.manifest.exports ?? {}, key), owner.installed);
    return file && isFile(file) ? file : undefined;
  };
}

export function auditApiEntrypoints(workspace, referenceRoot, treeFile, {literals = false, records = false, signatures = false, nextCore = false, legacy = false} = {}) {
  const pinnedCommit = legacy ? legacyCommit : currentCommit;
  // The additional Core-only comparison must never substitute a newer binary
  // for the pinned five-package check or label it with the older Git commit.
  const pinnedRead = nextCore ? file => readFileSync(file, 'utf8') : sourceReader(referenceRoot, gitBlobs(referenceRoot, treeFile, pinnedCommit));
  const packagePairs = (nextCore ? ['core'] : packages).map(name => {
    const installed = name === 'core';
    const reference = installed ? join(workspace, '.reference/node_modules/@astryxdesign', legacy ? 'core-legacy' : 'core') : join(referenceRoot, 'packages', name);
    const local = join(workspace, 'packages', name);
    const official = JSON.parse(pinnedRead(join(reference, 'package.json')));
    const target = legacy ? '0.7.17' : '0.7.23';
    if (installed && (official.version !== target || official.name !== '@astryxdesign/core')) {
      throw new Error(`Expected installed Astryx Core ${target}`);
    }
    return {
      name,
      upstream: {directory: reference, manifest: official, installed},
      current: {directory: local, manifest: json(join(local, 'package.json')), installed: false},
    };
  });
  const options = {literals, records, signatures};
  const resolver = side => packageTypeResolver(new Map(packagePairs.map(pair => [pair[side].manifest.name, pair[side]])));
  const reactDirectories = packagePairs.flatMap(({upstream: {directory, manifest}}) =>
    manifest.peerDependencies?.react || manifest.dependencies?.react ? [directory] : []);
  const pinnedExports = collectExports(pinnedRead, options, resolver('upstream'), file =>
    reactDirectories.some(directory => !posixRelative(directory, file).startsWith('../')));
  const localExports = collectExports(file => readFileSync(file, 'utf8'), options, resolver('current'));
  const reports = packagePairs.map(({name, upstream, current}) => {
    const {directory: reference, manifest: official, installed} = upstream;
    const {directory: local, manifest: localManifest} = current;
    const report = {name, entries: 0, types: 0, values: 0, gaps: []};
    const shapeReports = [];
    if (literals) {
      report.literalTypes = {matched: 0, differences: [], unresolved: []};
      shapeReports.push(['type', 'literals', report.literalTypes]);
    }
    if (records) {
      report.recordTypes = {matched: 0, vueAdaptations: [], differences: [], unresolved: []};
      shapeReports.push(['type', 'properties', report.recordTypes]);
    }
    if (signatures) {
      report.callSignatures = {matched: 0, vueAdaptations: [], differences: [], unresolved: [], unresolvedUpstream: []};
      report.componentProps = {matched: [], differences: [], unresolved: []};
      report.componentPropTypes = {matched: 0, rendererTypes: 0, differences: 0, unresolved: 0, components: []};
      shapeReports.push(['value', 'calls', report.callSignatures]);
    }
    for (const [key, definition] of Object.entries(official.exports)) {
      if (key.includes('*')) continue;
      const referenceEntry = declarationEntry(reference, definition, installed);
      if (!referenceEntry) continue;
      const localFile = declarationEntry(local, localEntry(localManifest.exports, key), false);
      const bindings = localFile && isFile(localFile) ? localExports.fromFile(localFile) : new Map();
      for (const [name, expected] of pinnedExports.fromFile(referenceEntry)) {
        const {kind} = expected;
        report[kind === 'type' ? 'types' : 'values']++;
        const binding = bindings.get(name);
        const actual = localExports.valueBinding(kind === 'value' ? binding?.valueExport ?? binding : binding);
        if (actual?.kind !== kind) report.gaps.push({key, name, expected: kind, actual: actual?.kind ?? 'missing'});
        let sfcComparison;
        if (signatures && actual?.file.endsWith('.vue') && pinnedExports.callableBinding(expected)) {
          const evidence = {
            key, name,
            upstream: posixRelative(reference, expected.file),
            local: posixRelative(local, actual.file),
          };
          const upstreamProps = pinnedExports.componentProps(expected);
          const localProps = localExports.componentProps(actual);
          sfcComparison = upstreamProps && localProps ? {upstreamProps, localProps} : undefined;
          if (!sfcComparison) report.componentProps.unresolved.push(evidence);
          else {
            const props = componentPropComparison(upstreamProps, localProps, actual.vueBindings, name);
            const result = props.missing.length || props.extra.length || props.optionality.length || props.branches
              ? 'differences' : 'matched';
            report.componentProps[result].push({...evidence, ...props});
            const types = compareComponentPropTypes(upstreamProps, localProps);
            const totals = report.componentPropTypes;
            totals.matched += types.matched;
            totals.rendererTypes += types.rendererTypes.length;
            totals.differences += types.differences.length;
            totals.unresolved += types.unresolved.length;
            totals.components.push({...evidence, ...types});
          }
        }
        for (const [shapeKind, shape, comparison] of shapeReports) {
          if (kind !== shapeKind) continue;
          const upstreamShape = pinnedExports.shapeFor(expected, shape);
          if (!upstreamShape) {
            if (shape === 'calls' && pinnedExports.callableBinding(expected)) {
              comparison.unresolvedUpstream.push({key, name, upstream: posixRelative(reference, expected.file)});
            }
            continue;
          }
          const localShape = localExports.shapeFor(actual, shape);
          const evidence = {
            key, name,
            expected: upstreamShape,
            upstream: posixRelative(reference, expected.file),
            ...(actual ? {local: posixRelative(local, actual.file)} : {}),
          };
          if (!localShape) {
            let adapter;
            if (shape === 'calls' && actual) {
              if (vueComponentAdapters.get(name)?.file === evidence.local) {
                adapter = compareVueComponentSignature(evidence, upstreamShape, actual, localExports.vueComponentParameters(actual));
              } else if (nativeComponentAdapters.get(name)?.file === evidence.local) {
                adapter = compareVueNativeSignature(name, upstreamShape, actual, localExports.componentProps(actual), localExports.vueNativeBase(actual));
              } else if (name === 'ResizeHandle' && evidence.local === 'src/components/Resizable/ResizeHandle.ts') {
                adapter = compareResizeHandleSignature(upstreamShape, actual, localExports.vueComponentParameters(actual));
              } else if (actual.file.endsWith('.vue')) {
                adapter = compareVueSfcSignature(evidence, upstreamShape, actual, sfcComparison);
              }
            }
            if (adapter?.mismatch) comparison.differences.push({...evidence, actual: adapter});
            else if (adapter) comparison.vueAdaptations.push({...evidence, actual: adapter});
            else if (shape === 'calls' && actual?.vueDefinition) {
              const parameters = localExports.vueComponentParameters(actual, {includeInherited: true});
              if (parameters) comparison.differences.push({...evidence, actual: {renderer: 'vue', parameters}});
              else comparison.unresolved.push(evidence);
            } else comparison.unresolved.push(evidence);
          }
          else if (JSON.stringify(upstreamShape) === JSON.stringify(localShape)) comparison.matched++;
          else if (shape === 'properties' && JSON.stringify(upstreamShape) === JSON.stringify(unwrapVueRecord(localShape))) {
            comparison.vueAdaptations.push({...evidence, actual: localShape});
          }
          else if (shape === 'calls' && matchesVueCallSignatures(upstreamShape, localShape, evidence)) {
            comparison.vueAdaptations.push({...evidence, actual: localShape});
          } else comparison.differences.push({...evidence, actual: localShape});
        }
      }
      report.entries++;
    }
    return report;
  });
  return {commit: pinnedCommit, reports};
}
