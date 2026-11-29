// Copyright (c) Meta Platforms, Inc. and affiliates.
// Source-level diagnostics for an authored `.theme.ts`, ported from Astryx
// 0.7.17 api/theme-edit/_edit.mjs and api/theme/build/input-fields.mjs:
// misspelled defineTheme/onDark/typography fields with a nearest-field
// suggestion, pseudo-class keys a browser would never match, and pseudo
// block keys written without their colon. Fields are read from the Vue
// core's own type sources with the TypeScript parser, so the lists cannot
// drift from what defineTheme takes.

import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

/**
 * The edit distance between `a` and `b` when it is at most `max`, or
 * `max + 1` when it is more. With `swaps`, two adjacent letters swapped cost
 * one edit, not two (the optimal string alignment distance).
 * Astryx 0.7.17 foundation/text/levenshtein.mjs.
 */
export function levenshteinDistance(a, b, max, {swaps = false} = {}) {
  const over = max + 1;
  if (Math.abs(a.length - b.length) > max) return over;
  let before = new Array(b.length + 1).fill(over);
  let previous = new Array(b.length + 1).fill(over);
  let current = new Array(b.length + 1).fill(over);
  for (let j = 0; j <= Math.min(b.length, max); j++) previous[j] = j;
  for (let i = 1; i <= a.length; i++) {
    current.fill(over);
    const from = Math.max(1, i - max);
    const to = Math.min(b.length, i + max);
    if (i <= max) current[0] = i;
    let rowMin = current[0];
    for (let j = from; j <= to; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(
        previous[j - 1] + cost,
        previous[j] + 1,
        current[j - 1] + 1,
        over,
      );
      if (swaps && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, before[j - 2] + 1);
      }
      current[j] = value;
      if (value < rowMin) rowMin = value;
    }
    // Every later cell costs at least this row's least.
    if (rowMin >= over) return over;
    [before, previous, current] = [previous, current, before];
  }
  return Math.min(previous[b.length], over);
}

/** The edits a typo of a typed word may hold. Astryx 0.7.17 _normal.mjs typoLimit. */
export const typoLimit = typed => {
  const n = String(typed).trim().replace(/^-+/, '').length;
  return n < 4 ? 0 : n <= 5 ? 1 : 2;
};

/**
 * Up to `n` names close to `x`, nearest by edit distance first, within the
 * one typo limit. Astryx 0.7.17 _settings.mjs nearest, minus its negation
 * exclusion, which is a settings-reading concern that does not apply to
 * field and pseudo names.
 */
export function nearestTypo(x, list, n = 3) {
  if (String(x).length > 64) return [];
  const limit = typoLimit(x);
  const typed = String(x).toLowerCase();
  if (!limit) {
    return [...list]
      .filter(c => c.toLowerCase() === typed && c !== x)
      .slice(0, n);
  }
  return [...list]
    .filter(c => c.length > 2)
    .map(c => [c, levenshteinDistance(typed, c.toLowerCase(), limit, {swaps: true})])
    .filter(([, d]) => d <= limit)
    .sort((a, b) => a[1] - b[1])
    .slice(0, n)
    .map(([c]) => c);
}

/** The field a misspelled one is near, or null. Astryx 0.7.17 input-fields.mjs nearField. */
export function nearField(name, fields) {
  const typed = String(name).toLowerCase();
  const limit = typed.length > 5 ? 2 : 1;
  let best = null;
  let bestDistance = Infinity;
  for (const field of fields) {
    if (field.startsWith('__')) continue;
    const d = levenshteinDistance(typed, field.toLowerCase(), limit, {swaps: true});
    if (d <= limit && d < bestDistance) {
      best = field;
      bestDistance = d;
    }
  }
  return best;
}

// Astryx 0.7.17 _tables.mjs: the pseudo-classes of CSS Selectors (Level 4
// and 5, and the HTML, media, view-transition, scroll-marker and interest
// states browsers ship), by name.
export const CSS_PSEUDO_CLASSES = new Set([
  'active', 'active-view-transition', 'active-view-transition-type', 'any-link', 'autofill',
  'blank', 'buffering', 'checked', 'closed', 'current', 'default', 'defined', 'dir', 'disabled',
  'empty', 'enabled', 'first', 'first-child', 'first-of-type', 'focus', 'focus-visible',
  'focus-within', 'fullscreen', 'future', 'has', 'has-slotted', 'heading', 'host', 'host-context',
  'hover', 'in-range', 'indeterminate', 'interest-source', 'interest-target', 'invalid', 'is',
  'lang', 'last-child', 'last-of-type', 'left', 'link', 'local-link', 'modal', 'muted', 'not',
  'nth-child', 'nth-col', 'nth-last-child', 'nth-last-col', 'nth-last-of-type', 'nth-of-type',
  'only-child', 'only-of-type', 'open', 'optional', 'out-of-range', 'past', 'paused',
  'picture-in-picture', 'placeholder-shown', 'playing', 'popover-open', 'read-only', 'read-write',
  'required', 'right', 'root', 'scope', 'seeking', 'stalled', 'state', 'target', 'target-after',
  'target-before', 'target-current', 'target-within', 'user-invalid', 'user-valid', 'valid',
  'visited', 'volume-locked', 'where', 'xr-overlay',
]);

// Astryx 0.7.17 _tables.mjs: the pseudo-elements of CSS (the `::name`
// forms browsers ship), by name. The four CSS 2 ones also take one colon.
export const CSS_PSEUDO_ELEMENTS = new Set([
  'after', 'backdrop', 'before', 'checkmark', 'column', 'cue', 'cue-region', 'details-content',
  'file-selector-button', 'first-letter', 'first-line', 'grammar-error', 'highlight', 'marker',
  'part', 'picker', 'picker-icon', 'placeholder', 'scroll-button', 'scroll-marker',
  'scroll-marker-group', 'search-text', 'selection', 'slotted', 'spelling-error', 'target-text',
  'view-transition', 'view-transition-group', 'view-transition-image-pair', 'view-transition-new',
  'view-transition-old',
]);

/** The pseudo-elements CSS 2 wrote with one colon, which browsers still read. */
export const ONE_COLON_PSEUDO_ELEMENTS = new Set(['after', 'before', 'first-letter', 'first-line']);

/** States every part takes, beyond the ones its doc lists. Astryx 0.7.17 _tables.mjs. */
export const COMMON_STATES = ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'];

/**
 * The first pseudo-class or pseudo-element in a selector key (`:hover`,
 * `::before`, `:hover:focus-visible`, `:not(:hover)`) that browsers do not
 * know and that is one typo from one they know (or from a state the part
 * takes): the name as written, and the key with that name corrected. Null
 * when every name is known, vendor-prefixed, or near none.
 * Astryx 0.7.17 _edit.mjs pseudoTypo.
 * @param {string} key
 * @param {string[]} states the states the part takes
 * @returns {{written: string, fixed: string, element: boolean} | null}
 */
export function pseudoTypo(key, states = []) {
  // Attribute selectors and quoted text may hold colons of their own.
  const bare = key.replace(/\[[^\]]*\]|"[^"]*"|'[^']*'/g, m => ' '.repeat(m.length));
  for (const m of bare.matchAll(/(::?)([a-z-]+)/gi)) {
    const [whole, colons, raw] = m;
    const name = raw.toLowerCase();
    if (name.startsWith('-')) continue;
    const element = colons === '::';
    const known = element
      ? CSS_PSEUDO_ELEMENTS.has(name)
      : CSS_PSEUDO_CLASSES.has(name) || ONE_COLON_PSEUDO_ELEMENTS.has(name);
    if (known) continue;
    const near = element
      ? nearestTypo(name, [...CSS_PSEUDO_ELEMENTS])[0]
      : (nearestTypo(name, [...states, ...COMMON_STATES])[0] ?? nearestTypo(name, [...CSS_PSEUDO_CLASSES])[0]);
    if (!near || near === name) continue;
    const at = /** @type {number} */ (m.index);
    return {
      written: `${colons}${raw}`,
      fixed: `${key.slice(0, at)}${colons}${near}${key.slice(at + whole.length)}`,
      element,
    };
  }
  return null;
}

const coreThemeSource = name => fileURLToPath(new URL(`../packages/core/src/theme/${name}`, import.meta.url));

let cachedFields;

/**
 * The fields the Vue core's theme input takes, read from its type sources
 * (defineTheme.ts, onMediaTokens.ts, types.ts) with the TypeScript parser:
 * the same interfaces Astryx 0.7.17 input-fields.mjs inputFieldsFrom reads
 * from the installed Core's declarations, so the lists track what
 * defineTheme takes instead of drifting from it.
 */
export function editorThemeInputFields() {
  if (cachedFields) return cachedFields;
  const interfaces = new Map();
  for (const name of ['defineTheme.ts', 'onMediaTokens.ts', 'types.ts']) {
    let text;
    try {
      text = readFileSync(coreThemeSource(name), 'utf8');
    } catch {
      continue;
    }
    const ast = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    for (const node of ast.statements) {
      if (ts.isInterfaceDeclaration(node)) interfaces.set(node.name.text, [...node.members]);
    }
  }
  const names = members => (members ?? [])
    .filter(m => ts.isPropertySignature(m) && (ts.isIdentifier(m.name) || ts.isStringLiteral(m.name)))
    .map(m => m.name.text);
  const member = (iface, name) => (interfaces.get(iface) ?? []).find(
    m => ts.isPropertySignature(m) && m.name?.text === name,
  );
  const theme = names(interfaces.get('DefineThemeInput'));
  const surface = names(interfaces.get('OnMediaOverrides'));
  const typography = names(interfaces.get('TypographyConfig'));
  const role = names(interfaces.get('TypographyRole'));
  const scaleNode = member('TypographyConfig', 'scale')?.type;
  const scale = scaleNode && ts.isTypeLiteralNode(scaleNode) ? names(scaleNode.members) : [];
  // The numeric literals a type names (the levels of Record<1 | 2, …>).
  const numbers = node => {
    if (!node) return [];
    if (ts.isLiteralTypeNode(node) && ts.isNumericLiteral(node.literal)) return [node.literal.text];
    if (ts.isUnionTypeNode(node)) return node.types.flatMap(numbers);
    if (ts.isTypeReferenceNode(node) && node.typeArguments) return node.typeArguments.flatMap(numbers);
    return [];
  };
  const levels = numbers(member('TypographyRole', 'weights')?.type);
  cachedFields = {
    theme: [...new Set([...theme, ...names(interfaces.get('DefinedTheme'))])],
    surface, typography, role, scale, levels,
  };
  return cachedFields;
}

/** Reset the cached input fields (tests only). */
export function resetEditorThemeInputFields() {
  cachedFields = undefined;
}

/** Wrappers a value can sit in and keep its place (`as`, `satisfies`, parentheses). */
function unwrapTs(node) {
  let n = node;
  while (n && (
    ts.isAsExpression(n) || ts.isSatisfiesExpression(n) ||
    ts.isNonNullExpression(n) || ts.isParenthesizedExpression(n) ||
    n.kind === ts.SyntaxKind.TypeAssertionExpression
  )) n = n.expression;
  return n;
}

/** The field a property writes, or null for a computed or spread key. */
function keyOfTs(p) {
  if (!ts.isPropertyAssignment(p) && !ts.isMethodDeclaration(p) && !ts.isShorthandPropertyAssignment(p)) return null;
  const name = p.name;
  if (!name || ts.isComputedPropertyName(name)) return null;
  if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return name.text;
  if (ts.isNumericLiteral(name)) return name.text;
  return null;
}

/**
 * One module of a theme's sources, read for what a field check follows:
 * its consts, its imports and its exports. Astryx 0.7.17 input-fields.mjs
 * readModule, on the TypeScript syntax tree.
 */
function readTsModule(file, source) {
  let ast;
  try {
    ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true,
      file.endsWith('.tsx') ? ts.ScriptKind.TSX : file.endsWith('.js') || file.endsWith('.mjs') ? ts.ScriptKind.JS : ts.ScriptKind.TS);
  } catch {
    return null;
  }
  const consts = new Map();
  const imports = new Map();
  const exported = new Map();
  const defineNames = new Set(['defineTheme']);
  const coreTheme = /^@syntrofic\/core(?:\/theme)?$/;
  for (const st of ast.statements) {
    if (ts.isVariableStatement(st)) {
      const isExported = st.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword);
      for (const d of st.declarationList.declarations) {
        if (ts.isIdentifier(d.name) && d.initializer) {
          consts.set(d.name.text, d.initializer);
          if (isExported) exported.set(d.name.text, d.initializer);
        }
      }
    }
    // A top-level assignment gives a name its value from there on.
    if (ts.isExpressionStatement(st) && ts.isBinaryExpression(st.expression) &&
        st.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
        ts.isIdentifier(st.expression.left)) {
      consts.set(st.expression.left.text, st.expression.right);
    }
    if (ts.isImportDeclaration(st) && st.importClause && !st.importClause.isTypeOnly) {
      const specifier = ts.isStringLiteral(st.moduleSpecifier) ? st.moduleSpecifier.text : '';
      const named = [];
      if (st.importClause.name) named.push({local: st.importClause.name.text, imported: 'default'});
      const bindings = st.importClause.namedBindings;
      if (bindings && ts.isNamedImports(bindings)) {
        for (const x of bindings.elements) {
          named.push({local: x.name.text, imported: (x.propertyName ?? x.name).text});
        }
      }
      for (const {local, imported} of named) {
        imports.set(local, {specifier, imported});
        if (coreTheme.test(specifier) && imported === 'defineTheme') defineNames.add(local);
      }
    }
    if (ts.isExportAssignment(st) && !st.isExportEquals) exported.set('default', st.expression);
    if (ts.isExportDeclaration(st) && !st.moduleSpecifier && st.exportClause && ts.isNamedExports(st.exportClause)) {
      for (const x of st.exportClause.elements) {
        exported.set(x.name.text, ts.factory.createIdentifier((x.propertyName ?? x.name).text));
      }
    }
  }
  return {file, ast, consts, imports, exported, defineNames};
}

/**
 * The object literals a theme source gives as theme input, each with the
 * module-local reading of values: every object given to defineTheme() (by
 * any local name it is imported as), followed where the source holds it in
 * a const. Astryx 0.7.17 input-fields.mjs themeInputs, bounded to one file
 * (the authored theme module), which is where the editor writes the input.
 */
function themeInputsIn(module_) {
  const inputs = [];
  const objectOf = (node, depth = 0) => objectsOf(node, depth)[0] ?? null;
  const objectsOf = (node, depth = 0) => {
    const value = unwrapTs(node);
    if (!value || depth > 8) return [];
    if (ts.isObjectLiteralExpression(value)) return [value];
    if (ts.isConditionalExpression(value)) {
      return [...objectsOf(value.whenTrue, depth + 1), ...objectsOf(value.whenFalse, depth + 1)];
    }
    if (ts.isBinaryExpression(value) &&
        (value.operatorToken.kind === ts.SyntaxKind.BarBarToken ||
         value.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken)) {
      return [...objectsOf(value.left, depth + 1), ...objectsOf(value.right, depth + 1)];
    }
    if (ts.isCallExpression(value) && ts.isPropertyAccessExpression(value.expression) &&
        ts.isIdentifier(value.expression.expression) && value.expression.expression.text === 'Object' &&
        value.expression.name.text === 'assign') {
      return value.arguments.flatMap(a => objectsOf(a, depth + 1));
    }
    if (ts.isIdentifier(value) && module_.consts.has(value.text)) {
      return objectsOf(module_.consts.get(value.text), depth + 1);
    }
    return [];
  };
  const literalOf = (node, depth = 0) => {
    const value = unwrapTs(node);
    if (!value || depth > 8) return value ?? null;
    if (ts.isIdentifier(value) && module_.consts.has(value.text)) return literalOf(module_.consts.get(value.text), depth + 1);
    return value;
  };
  const visit = node => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) &&
        module_.defineNames.has(node.expression.text) && node.arguments.length) {
      for (const object of objectsOf(node.arguments[0])) {
        inputs.push({node: object, mod: module_});
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(module_.ast);
  return {inputs, objectOf, objectsOf, literalOf};
}

/**
 * Each misspelled field a theme source writes, with its line and the field
 * it is near. Astryx 0.7.17 input-fields.mjs sourceFieldProblems, bounded
 * to the theme module itself (the editor writes the input there).
 * @param {string} file the theme source path, for messages
 * @param {string} source its text
 * @returns {Array<{path: string[], file: string, line: number | null, why: string}>}
 */
export function sourceFieldProblems(file, source) {
  const module_ = readTsModule(file, source);
  if (!module_) return [];
  const fields = editorThemeInputFields();
  const {inputs, objectOf, literalOf} = themeInputsIn(module_);
  const out = [];
  const checking = new Set();
  const check = (object, at, takes, why, values_ = false) => {
    const values = new Map();
    if (checking.has(object)) return values;
    checking.add(object);
    for (const p of object.properties) {
      if (ts.isSpreadAssignment(p)) {
        const spread = objectOf(p.expression);
        if (spread) {
          for (const [k, v] of check(spread, at, takes, why, values_)) values.set(k, v);
        }
        continue;
      }
      const k = keyOfTs(p);
      if (k == null) continue;
      const literal = ts.isPropertyAssignment(p) ? literalOf(p.initializer) : null;
      const lineOf = node => {
        try {
          return module_.ast.getLineAndCharacterOfPosition(node.getStart(module_.ast)).line + 1;
        } catch {
          return null;
        }
      };
      // A Map or a Set: defineTheme reads an object's own keys.
      if (takes.includes(k) && literal && ts.isNewExpression(literal) && ts.isIdentifier(literal.expression) &&
          ['Map', 'Set', 'WeakMap', 'WeakSet'].includes(literal.expression.text)) {
        out.push({
          path: [...at, k], file, line: lineOf(p),
          why: `${k} holds a ${literal.expression.text}, whose entries defineTheme does not read: it reads an object's own keys, so give ${k} as a plain object`,
        });
        continue;
      }
      if (values_ && takes.includes(k) && literal && literal.kind === ts.SyntaxKind.BigIntLiteral) {
        const text = literal.getText(module_.ast).replace(/n$/, '');
        out.push({
          path: [...at, k], file, line: lineOf(p),
          why: `${k} holds ${text}n, a BigInt, which is no CSS value: give it a CSS value in quotes, such as '${text}'`,
        });
        continue;
      }
      if (takes.includes(k)) {
        const value = ts.isPropertyAssignment(p) ? objectOf(p.initializer) : null;
        if (value) values.set(k, value);
        continue;
      }
      out.push({
        path: [...at, k], file, line: lineOf(p),
        why: why(k, nearField(k, takes)),
      });
    }
    checking.delete(object);
    return values;
  };
  const did = near => near ? `; did you mean ${near}?` : '';
  for (const input of inputs) {
    const top = check(
      input.node, [], fields.theme,
      (k, near) => `${k} is no field defineTheme takes, so the build reads nothing from it${did(near)}`,
    );
    for (const surface of ['onDark', 'onLight']) {
      const block = top.get(surface);
      if (block) {
        check(
          block, [surface], fields.surface,
          (k, near) => `${k} is no field ${surface} takes, so the build reads nothing from it${did(near)}`,
        );
      }
    }
    const typography = top.get('typography');
    if (!typography) continue;
    const roles = check(
      typography, ['typography'], fields.typography,
      (k, near) => `${k} is no field typography takes (${fields.typography.join(', ')}), so Core builds nothing from it${did(near)}`,
    );
    for (const [role, block] of roles) {
      const takes = role === 'scale' ? fields.scale : fields.role;
      if (!takes.length) continue;
      check(
        block, ['typography', role], takes,
        (k, near) => `${k} is no field typography.${role} takes (${takes.join(', ')}), so Core builds nothing from it${did(near)}`,
        true,
      );
    }
  }
  return out;
}

/**
 * The lines of a theme source that write each key of the theme input.
 * Every object given to defineTheme() is walked as the build reads it —
 * through spreads, module consts, Object.assign, conditionals and arrays —
 * and each property recorded with its key path from the input's root, the
 * line that writes it, and the theme its input names. Astryx 0.7.17
 * _settings.mjs ownPageTokens, bounded to key positions (the fixed editor
 * reads the same positions for its `(line N)` refusal text).
 * @param {string} file the theme source path, for the TypeScript parse
 * @param {string} source its text
 * @returns {{entries: Array<{segments: string[], key: string, line: number | null, themeName: string | null}>, lineFor: (segments: string[], key: string, themeName?: string) => number | null}}
 */
export function sourceWriteLines(file, source) {
  const module_ = readTsModule(file, source);
  if (!module_) return {entries: [], lineFor: () => null};
  const {inputs, objectsOf, literalOf} = themeInputsIn(module_);
  /** @type {Array<{segments: string[], key: string, line: number | null, themeName: string | null}>} */
  const entries = [];
  const lineOf = node => {
    try {
      return module_.ast.getLineAndCharacterOfPosition(node.getStart(module_.ast)).line + 1;
    } catch {
      return null;
    }
  };
  for (const input of inputs) {
    let themeName = null;
    for (const p of input.node.properties) {
      if (ts.isPropertyAssignment(p) && keyOfTs(p) === 'name') {
        const literal = literalOf(p.initializer);
        if (literal && ts.isStringLiteral(literal)) themeName = literal.text;
      }
    }
    const walk = (object, segments, stack, depth) => {
      if (!object || depth > 12 || stack.has(object)) return;
      stack.add(object);
      for (const p of object.properties) {
        if (ts.isSpreadAssignment(p)) {
          // A spread's keys are written where the spread object is written.
          for (const spread of objectsOf(p.expression, depth + 1)) {
            walk(spread, segments, stack, depth + 1);
          }
          continue;
        }
        const key = keyOfTs(p);
        if (key == null) continue;
        entries.push({segments, key, line: lineOf(p), themeName});
        if (!ts.isPropertyAssignment(p)) continue;
        const value = unwrapTs(p.initializer);
        if (value && ts.isArrayLiteralExpression(value)) {
          value.elements.forEach((element, index) => {
            for (const item of objectsOf(element, depth + 1)) {
              entries.push({segments: [...segments, key], key: String(index), line: lineOf(element), themeName});
              walk(item, [...segments, key, String(index)], stack, depth + 1);
            }
          });
          continue;
        }
        for (const resolved of objectsOf(p.initializer, depth + 1)) {
          walk(resolved, [...segments, key], stack, depth + 1);
        }
      }
      stack.delete(object);
    };
    walk(input.node, [], new Set(), 0);
  }
  const index = new Map();
  for (const entry of entries) {
    const id = JSON.stringify([...entry.segments, entry.key]);
    if (!index.has(id)) index.set(id, []);
    index.get(id).push(entry);
  }
  /**
   * The line that writes `key` at `segments` in a theme input, or the line
   * of the nearest enclosing block when the key itself is not read (a
   * computed key, a spread from another file). A key written in several
   * inputs is the one of the input whose theme is `themeName` when given,
   * else the last in source order; a key written twice in one input is
   * the last, which is the one the build reads. Null when nothing about
   * the path is read.
   */
  const lineFor = (segments, key, themeName = undefined) => {
    const path = [...segments, key];
    for (let depth = path.length; depth >= 1; depth--) {
      const matches = index.get(JSON.stringify(path.slice(0, depth)));
      if (!matches?.length) continue;
      const own = themeName != null ? matches.filter(e => e.themeName === themeName) : [];
      const chosen = own.length ? own : matches;
      return chosen[chosen.length - 1].line;
    }
    return null;
  };
  return {entries, lineFor};
}

/**
 * The problems in an authored theme's component blocks that the build
 * would write as selectors or declarations nothing reads: a pseudo-class
 * key one typo from one browsers know, and a bare state or pseudo name
 * holding a block, which belongs behind a colon. Astryx 0.7.17 _edit.mjs
 * judgeBlock's key checks. Runs on the loaded theme object, so only keys
 * the author actually wrote reach it.
 * @param {Record<string, Record<string, any>>} components the authored layers' own components
 * @param {(part: string) => string[]} [statesOf] the states a part takes
 * @returns {Array<{path: string, key: string, why: string}>}
 */
export function componentPseudoKeyProblems(components, statesOf = () => [], prefix = 'components') {
  const out = [];
  if (!components || typeof components !== 'object') return out;
  const scanBlock = (block, path, segs, states, depth) => {
    if (!block || typeof block !== 'object' || depth > 12) return;
    for (const [k, v] of Object.entries(block)) {
      if (!v || typeof v !== 'object') continue;
      // Inside a style key, a block under a pseudo-class's bare name is
      // that pseudo-class without its colon.
      if (/^[a-z-]+$/i.test(k) && (CSS_PSEUDO_CLASSES.has(k.toLowerCase()) || states.includes(k))) {
        out.push({
          path, key: k, segments: [...segs],
          why: `${k} holds a block, and a pseudo-class starts with a colon: write it as ':${k}'`,
        });
        continue;
      }
      if (k.startsWith(':')) {
        const typo = pseudoTypo(k, states);
        if (typo) {
          out.push({
            path, key: k, segments: [...segs],
            why: `${typo.written} is no ${typo.element ? 'pseudo-element' : 'pseudo-class'} a browser knows, so the build writes a selector that never matches; did you mean ${typo.fixed}?`,
          });
          continue;
        }
      }
      if ((k === '@light' || k === '@dark' || k.startsWith(':')) && v && typeof v === 'object') {
        scanBlock(v, `${path}[${JSON.stringify(k)}]`, [...segs, k], states, depth + 1);
      }
    }
  };
  const base = prefix.split('.');
  for (const [part, rules] of Object.entries(components)) {
    if (!rules || typeof rules !== 'object') continue;
    const states = statesOf(part);
    for (const [styleKey, block] of Object.entries(rules)) {
      if (!block || typeof block !== 'object') continue;
      scanBlock(block, `${prefix}.${part}.${styleKey}`, [...base, part, styleKey], states, 0);
    }
  }
  return out;
}

/**
 * The pseudo-key problems of the surface and adaptation component blocks a
 * loaded theme carries: its onDark/onLight surfaces and each adaptation
 * rule's value, which is a block too (Astryx 0.7.17 _edit.mjs judgeBlock's
 * reach). Resolved blocks are scanned as they are: inherited ones come
 * from the generated settings, a built base, or an authored intermediate
 * layer, each of which is either already clean or the person's own writing.
 * @param {any} theme the loaded theme object
 * @param {(part: string) => string[]} statesOf
 */
export function themeSurfacePseudoKeyProblems(theme, statesOf) {
  const out = [];
  for (const [surface, key] of [['onDark', '__onDark'], ['onLight', '__onLight']]) {
    out.push(...componentPseudoKeyProblems(theme?.[key]?.components, statesOf, `${surface}.components`));
  }
  for (const rule of theme?.__adaptationRules ?? []) {
    out.push(...componentPseudoKeyProblems(rule?.value?.components, statesOf, 'adaptations.components'));
  }
  return out;
}

const VAR_READ = /var\(\s*(--(?:[\w-]|[^\x00-\x7F])+)/g;

/**
 * Every custom property a var() anywhere in a value tree reads. A name the
 * theme reads is the theme's own helper, never a typo of another (Astryx
 * 0.7.17 _edit.mjs collectReads).
 * @param {unknown} node
 * @param {Set<string>} into
 * @param {number} [depth]
 */
export function collectVarReads(node, into = new Set(), depth = 0) {
  if (typeof node === 'string') {
    for (const m of node.matchAll(new RegExp(VAR_READ.source, 'g'))) into.add(m[1]);
  } else if (Array.isArray(node)) {
    if (depth < 24) for (const v of node) collectVarReads(v, into, depth + 1);
  } else if (node && typeof node === 'object' && depth < 24) {
    for (const v of Object.values(node)) collectVarReads(v, into, depth + 1);
  }
  return into;
}

/**
 * The private variables in a tokens map that hold exactly what Core derives
 * from the map's own public tokens or with none set: a map spread from a
 * defined theme's `tokens` carries them, and they change nothing, so they
 * are no write of the author's. Astryx 0.7.17 foundation/config/
 * theme-private-vars.mjs derivedPrivateCopies.
 * @param {Record<string, unknown>} tokens
 * @param {((input: any) => any) | undefined} defineTheme Core's defineTheme
 * @returns {Set<string>}
 */
// The derivations cost one or two defineTheme runs and a compile scans the
// same map once a pass, so the copies of a map are remembered by its text.
const copiesCache = new Map();

export function derivedPrivateCopies(tokens, defineTheme) {
  const names = Object.keys(tokens ?? {}).filter(name => name.startsWith('--_'));
  if (names.length === 0 || typeof defineTheme !== 'function') return new Set();
  const cacheKey = JSON.stringify(Object.entries(tokens).sort((a, b) => a[0] < b[0] ? -1 : 1));
  if (copiesCache.has(cacheKey)) return copiesCache.get(cacheKey);
  const result = deriveCopies(tokens, defineTheme, names);
  if (copiesCache.size > 32) copiesCache.delete(copiesCache.keys().next().value);
  copiesCache.set(cacheKey, result);
  return result;
}

function deriveCopies(tokens, defineTheme, names) {
  let derived = {};
  try {
    derived = defineTheme({
      name: 'derived-private-copies',
      motion: {tempo: 1},
      tokens: Object.fromEntries(Object.entries(tokens).filter(([name]) => !name.startsWith('--_'))),
    })?.tokens ?? {};
  } catch {
    return new Set();
  }
  // The value Core reads with none set: a tempo of 1. Core derives the
  // motion copies only for a theme that takes motion, so the comparison
  // theme carries the default motion explicitly (in fixed Core the copies
  // are derived either way).
  let unset = {};
  for (const input of [{name: 'derived-private-copies', motion: {tempo: 1}}, {name: 'derived-private-copies'}]) {
    try {
      unset = defineTheme(input)?.tokens ?? {};
      if (Object.keys(unset).some(k => k.startsWith('--_'))) break;
    } catch {
      // No theme without tokens: only derived copies count.
    }
  }
  return new Set(names.filter(name => [derived[name], unset[name]].includes(String(tokens[name]))));
}

/**
 * The problems in an authored layer's own tokens map: a key one typo from a
 * design token is that token misspelled, which the build writes as a custom
 * property nothing reads (the theme's own go in localTokens), and a private
 * --_* variable, which Core sets itself. A key a var() anywhere in the
 * theme reads is the theme's own helper and never a typo. Keys near nothing
 * are the theme's own business and pass, as the fixed editor passes them.
 * Astryx 0.7.17 _edit.mjs judgeBlock's tokens-map checks.
 * @param {Record<string, unknown>} tokens the layer's own tokens map
 * @param {string[]} knownTokens the design tokens Core knows
 * @param {Set<string>} reads every custom property a var() in the theme reads
 * @param {string} [path] what names the map in a refusal
 * @param {{defineTheme?: (input: any) => any, privateVars?: boolean}} [options] Core's defineTheme, to tell its own copies; privateVars false scans no --_* keys (a resolved surface carries the base's compiler output, which is not the author's write)
 * @returns {Array<{path: string, key: string, why: string}>}
 */
export function sourceTokenKeyProblems(tokens, knownTokens, reads, path = 'tokens', {defineTheme, privateVars = true, designMap = true} = {}) {
  const out = [];
  if (!tokens || typeof tokens !== 'object') return out;
  const known = new Set(knownTokens);
  const copies = privateVars ? derivedPrivateCopies(tokens, defineTheme) : new Set();
  const segments = path.split('.');
  for (const [k, v] of Object.entries(tokens)) {
    if (v === undefined) continue;
    // The theme's own names go in localTokens, so only a part variable's
    // exact name there is that variable, shadowed on its own element.
    if (!designMap) {
      const partVar = shadowedPartVariable(k, false);
      if (partVar) {
        out.push({path, key: k, segments, why: shadowedRefusal(k, v, partVar, "in the page's localTokens")});
        continue;
      }
    }
    if (privateVars && k.startsWith('--_')) {
      if (copies.has(k)) continue;
      out.push({
        path, key: k, segments,
        why: copies.size > 0
          ? `${k} is a private variable (--_*) that a defined theme's tokens carry, as they carry Core's own copies such as ${[...copies][0]}: the map is spread from one, so spread only the tokens you change, or extend that theme with extends`
          : `${k} is a private variable (--_*), which Core sets itself, so the build refuses a theme that sets one: remove it`,
      });
      continue;
    }
    if (known.has(k) || reads.has(k)) continue;
    const near = nearestTypo(k, knownTokens)[0];
    if (near) {
      out.push({
        path, key: k, segments,
        why: `"${k}" is not a design token, so the build writes a custom property nothing reads; did you mean ${near}? A custom property of the theme's own goes in localTokens`,
      });
      continue;
    }
    // A name one typo from a part variable is that variable misspelled,
    // shadowed by the component's own element wherever it is set here.
    if (designMap) {
      const partVar = shadowedPartVariable(k, true);
      if (partVar) {
        out.push({path, key: k, segments, why: shadowedRefusal(k, v, partVar, "in the page's tokens")});
      }
    }
  }
  return out;
}


// ---------------------------------------------------------------------------
// Astryx 0.7.17 pinned target tables (scripts/theme-editor-targets.generated.json):
// the component keys Core themes, the public variables components read and
// which of them Core sets on the components' own elements, and the CSS
// property names a browser knows.
let cachedTables;
export function editorTargetTables() {
  if (cachedTables) return cachedTables;
  let data = {targets: [], vars: [], ariaStates: {}, cssProperties: [], vendorProperties: []};
  try {
    data = JSON.parse(readFileSync(fileURLToPath(new URL('theme-editor-targets.generated.json', import.meta.url)), 'utf8'));
  } catch {
    // No generated table: every check that reads it passes silently.
  }
  const keys = new Set();
  const classNames = new Map();
  const targetComponent = new Map();
  const keyComponent = new Map();
  for (const t of data.targets ?? []) {
    keys.add(t.key);
    classNames.set(`.${t.className}`, t.key);
    if (!targetComponent.has(t.component)) targetComponent.set(t.component, t.key);
    if (!keyComponent.has(t.key)) keyComponent.set(t.key, t.component);
  }
  cachedTables = {
    keys,
    classNames,
    targetComponent,
    keyComponent,
    targets: data.targets ?? [],
    vars: (data.vars ?? []).map(v => ({...v})),
    elementVars: new Set((data.vars ?? []).filter(v => v.elementSet).map(v => v.name)),
    ariaStates: data.ariaStates ?? {},
    cssProperties: new Set(data.cssProperties ?? []),
    vendorProperties: new Set(data.vendorProperties ?? []),
  };
  return cachedTables;
}

/** Reset the cached target tables (tests only). */
export function resetEditorTargetTables() {
  cachedTables = undefined;
}

/**
 * Why a value is no text a token can hold, or null. Astryx 0.7.17
 * _settings.mjs describeValue, for refusal messages.
 */
export function describeEditorValue(value) {
  if (typeof value === 'bigint') return `${value}n`;
  if (typeof value === 'number' && !Number.isFinite(value)) return String(value);
  if (typeof value === 'symbol') return String(value);
  if (typeof value === 'function') return 'a function';
  if (value === undefined) return 'undefined';
  try {
    return JSON.stringify(value, (_k, v) =>
      typeof v === 'bigint' ? `${v}n` : typeof v === 'symbol' ? String(v) : v);
  } catch {
    return String(value);
  }
}

// Astryx 0.7.17 build/style-keys.mjs partCustomPropertyProblem: the build
// writes a part's property names in kebab case, and custom properties are
// case-sensitive, so a name with capitals would be set under another name
// than var() reads.
export function partCustomPropertyProblem(name) {
  if (name === '--') {
    return `-- is no custom property name (CSS keeps it for itself), so the browser drops the declaration: give the property a name after the dashes, such as --my-value`;
  }
  if (!/[A-Z]/.test(name)) return null;
  const built = name.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
  const lower = /[a-z][A-Z]/.test(name) ? built : name.toLowerCase();
  return `${name} has capitals, and the build writes a part's property names in kebab case, so it would set ${built} while var(${name}) reads ${name} (custom properties are case-sensitive): name it in lower case, such as ${lower}, wherever the theme sets or reads it`;
}

// Astryx 0.7.17 build/style-keys.mjs partPropertyNameProblem: a vendor
// prefix written without its leading dash builds a property no browser
// reads, and a name that builds dash-first without a vendor prefix is no
// property.
export function partPropertyNameProblem(name) {
  const built = name.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
  if (/^(webkit|moz|ms|o)-/.test(built)) {
    return `${name} builds ${built}, with no leading dash, a property no browser reads: a vendor prefix starts with a dash, so write '-${built}'`;
  }
  if (built.startsWith('-') && !/^-(webkit|moz|ms|o|khtml)-[a-z]/.test(built)) {
    const meant = /[a-z]/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name.toLowerCase();
    return `${name} builds ${built}, a property no browser reads: a property name starts with a lower-case letter${/^[A-Za-z]/.test(name) ? `, such as ${meant}` : ''}`;
  }
  return null;
}

const SELECTOR_CLOSERS = {'(': ')', '[': ']', '{': '}'};

// What may follow a pseudo-element in its compound selector, as CSS
// Pseudo-Elements 4 defines it, for the pseudo-elements that take anything.
// Astryx 0.7.17 build/style-keys.mjs AFTER_PSEUDO_ELEMENT.
const AFTER_PSEUDO_ELEMENT = {
  'file-selector-button': {classes: true, elements: true},
  'details-content': {classes: true, elements: true},
  selection: {classes: ['window-inactive'], elements: false},
  'search-text': {classes: ['current'], elements: false},
  'scroll-marker': {classes: ['target-current'], elements: false},
  'scroll-marker-group': {classes: true, elements: false},
};

// What may follow a functional pseudo-element, by name: a custom highlight
// takes no pseudo-class. Astryx 0.7.17 AFTER_FUNCTIONAL_PSEUDO_ELEMENT.
const AFTER_FUNCTIONAL_PSEUDO_ELEMENT = {
  highlight: {classes: [], elements: false},
};

/** The pseudo-classes whose argument is a selector list. Astryx 0.7.17 SELECTOR_LIST_PSEUDO_CLASSES. */
const SELECTOR_LIST_PSEUDO_CLASSES = ['is', 'where', 'not', 'has'];

/** The pseudo-classes Core reads by name, as written. Astryx 0.7.17 CORE_READ_PSEUDO_CLASSES. */
const CORE_READ_PSEUDO_CLASSES = ['hover', 'active'];

/**
 * The simple-selector structure of a pseudo key, scanned without a full
 * selector grammar: pseudo-classes and pseudo-elements with their names,
 * raw text and argument spans, and the combinators at the key's top level.
 * Bracket contents and strings are skipped, escapes honored. This is the
 * subset of css-tree's selector parse that the structural checks of
 * Astryx 0.7.17 build/style-keys.mjs compoundProblem need.
 * @param {string} key
 * @param {number} [base] offset of the key inside the text `key` was sliced from
 */
function selectorStructure(key, base = 0) {
  /** @type {Array<{element: boolean, name: string, raw: string, start: number, end: number, argFrom: number | null, argTo: number | null, depth: number}>} */
  const pseudos = [];
  /** @type {number[]} positions of combinators at depth 0 (whitespace runs included as their first char) */
  const combinators = [];
  let i = 0;
  let depth = 0;
  let bracket = 0;
  let quote = null;
  let combinatorPending = false;
  const noteSpace = () => {
    if (depth === 0 && bracket === 0 && !combinatorPending && combinators.every(at => at !== i)) {
      // one combinator per whitespace run, marked at its first space
    }
  };
  while (i < key.length) {
    const c = key[i];
    if (quote) {
      if (c === '\\') i += 2;
      else if (c === quote) { quote = null; i++; }
      else i++;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; i++; continue; }
    if (c === '[') { bracket++; i++; continue; }
    if (c === ']') { bracket = Math.max(0, bracket - 1); i++; continue; }
    if (bracket > 0) { i++; continue; }
    if (c === '(') { depth++; i++; continue; }
    if (c === ')') { depth = Math.max(0, depth - 1); i++; continue; }
    if (depth === 0) {
      if (c === '>' || c === '+' || c === '~') {
        combinators.push(i);
        combinatorPending = true;
        i++;
        continue;
      }
      if (/\s/.test(c)) {
        // A whitespace combinator: one entry per run, only when something
        // precedes it and it is not beside another combinator.
        const before = key.slice(0, i).trimEnd();
        const last = before[before.length - 1];
        if (before && last !== '>' && last !== '+' && last !== '~' &&
            !combinators.includes(before.length - 1) && !combinatorPending) {
          combinators.push(i);
        }
        i++;
        continue;
      }
      if (!/\s/.test(c)) combinatorPending = false;
    }
    if (c === ':') {
      const start = i;
      let colons = 1;
      if (key[i + 1] === ':') colons = 2;
      i += colons;
      const nameStart = i;
      // A pseudo name as CSS reads one: letters, digits, dashes, underscores,
      // non-ASCII and escapes (validity of its start is a separate check).
      while (i < key.length && /[\w-]|[^\x00-\x7F]|\\/.test(key[i])) {
        if (key[i] === '\\') {
          // A hex escape of up to six digits consumes one whitespace after
          // it, so \65 r names one identifier css-tree keeps whole.
          const hex = /^[0-9a-fA-F]{1,6}\s?/.exec(key.slice(i + 1, i + 8));
          i += hex && /^[0-9a-fA-F]/.test(key[i + 1] ?? '') ? 1 + hex[0].length : 2;
        } else i++;
      }
      const name = key.slice(nameStart, i);
      let argFrom = null;
      let argTo = null;
      if (key[i] === '(') {
        argFrom = i + 1;
        let argDepth = 1;
        let j = i + 1;
        let argQuote = null;
        let argBracket = 0;
        while (j < key.length && argDepth > 0) {
          const a = key[j];
          if (argQuote) {
            if (a === '\\') j += 2;
            else if (a === argQuote) { argQuote = null; j++; }
            else j++;
            continue;
          }
          if (a === '"' || a === "'") { argQuote = a; j++; continue; }
          if (a === '[') { argBracket++; j++; continue; }
          if (a === ']') { argBracket = Math.max(0, argBracket - 1); j++; continue; }
          if (argBracket === 0) {
            if (a === '(') argDepth++;
            if (a === ')') argDepth--;
          }
          j++;
        }
        argTo = j - 1;
        i = j;
      }
      pseudos.push({
        element: colons === 2,
        name,
        raw: key.slice(start, i),
        start: start + base,
        end: i + base,
        argFrom: argFrom == null ? null : argFrom + base,
        argTo: argTo == null ? null : argTo + base,
        depth,
      });
      continue;
    }
    i++;
  }
  return {pseudos, combinators, key};
}

/** The pseudo-elements browsers know, lower case: the CLI's table. Astryx 0.7.17 knownPseudoElements. */
const knownPseudoElements = () => new Set([
  ...CSS_PSEUDO_ELEMENTS,
  ...Object.keys(AFTER_PSEUDO_ELEMENT),
  ...Object.keys(AFTER_FUNCTIONAL_PSEUDO_ELEMENT),
]);

/** What may follow a pseudo-element. Astryx 0.7.17 afterPseudoElement. */
const afterPseudoElement = element => {
  const lower = element.name.toLowerCase();
  return element.name.startsWith('-') || !knownPseudoElements().has(lower)
    ? {classes: true, elements: true}
    : element.argFrom != null
      ? (AFTER_FUNCTIONAL_PSEUDO_ELEMENT[lower] ?? {classes: true, elements: true})
      : (AFTER_PSEUDO_ELEMENT[lower] ?? {classes: [], elements: false});
};

/**
 * The structural selector problems of a pseudo key that reads as one
 * selector: a pseudo-class Core reads written in capitals, an escaped
 * pseudo name, a pseudo-element inside the selector argument of
 * is/where/not/has, a pseudo-class after a pseudo-element that takes none,
 * or two pseudo-elements in one compound. Astryx 0.7.17
 * build/style-keys.mjs compoundProblem, on the port's own scan of the
 * selector's structure instead of css-tree's parse. Only the checks the
 * scan proves are reported; anything it cannot read passes.
 * @param {string} key
 * @param {number} [depth] recursion guard for the moved-key suggestion
 */
function compoundSelectorProblem(key, depth = 0) {
  const {pseudos, combinators} = selectorStructure(key);
  // An escaped character in a pseudo name: the browser reads a name it
  // does not know.
  for (const node of pseudos) {
    if (node.name.includes('\\')) {
      const colons = node.element ? '::' : ':';
      return `${key} escapes a character in ${colons}${node.name}, so the browser reads a pseudo name "${node.name.replace(/\\(.)/g, '$1')}" it does not know and drops the rule`;
    }
  }
  // A pseudo-element in a selector-list argument matches no element.
  for (const node of pseudos) {
    if (node.element || !SELECTOR_LIST_PSEUDO_CLASSES.includes(node.name.toLowerCase()) || node.argFrom == null) continue;
    const inner = selectorStructure(key.slice(node.argFrom, node.argTo), node.argFrom);
    const first = inner.pseudos.find(x => x.element);
    if (first) {
      const text = key.slice(first.start, first.end);
      return `${key} puts ${text} inside :${node.name}(), and a pseudo-element matches no element there, so the rule never applies${['is', 'where'].includes(node.name.toLowerCase()) ? '' : ' (the browser drops it)'}: write the pseudo-element on its own, after the part`;
    }
  }
  // What follows a pseudo-element in its compound: only what it takes.
  const compounds = [];
  let current = {events: [], hasCombinator: false};
  // Walk pseudos in order, splitting compounds at combinators by position.
  const combinatorList = [...combinators].sort((a, b) => a - b);
  let combinatorIndex = 0;
  for (const node of pseudos) {
    while (combinatorIndex < combinatorList.length && combinatorList[combinatorIndex] < node.start) {
      compounds.push(current);
      current = {events: [], hasCombinator: true};
      combinatorIndex++;
    }
    current.events.push(node);
    // A combinator swallowed between two pseudos of one compound still
    // splits it: check positions between the last pseudo and this one.
  }
  compounds.push(current);
  for (const compound of compounds) {
    let element = null;
    const classes = [];
    for (const node of compound.events) {
      const takes = element ? afterPseudoElement(element) : null;
      if (node.element) {
        if (takes && !takes.elements) {
          return `${key} holds two pseudo-elements (${key.slice(element.start, element.end)}, ${key.slice(node.start, node.end)}), and ${key.slice(element.start, element.end)} takes none after it, so the browser drops the rule: give each its own key`;
        }
        element = node;
      } else if (takes && takes.classes !== true && !takes.classes.includes(node.name.toLowerCase())) {
        classes.push(node);
        const last = compound.events[compound.events.length - 1];
        const single = compounds.filter(c => c.events.length).length === 1 && !combinatorList.length && last === node;
        const moved = single && depth < 4
          ? `${key.slice(0, element.start)}${classes.map(c => key.slice(c.start, c.end)).join('')}${key.slice(element.start, element.end)}`
          : null;
        const suggestion = moved && depth < 4 && !compoundSelectorProblem(moved, depth + 1) && !pseudoSelectorProblemTokenizer(moved)
          ? `; to style it while the part is ${key.slice(node.start, node.end)}, write '${moved}'` : '';
        return `${key} puts ${key.slice(node.start, node.end)} after ${key.slice(element.start, element.end)}, which takes ${takes.classes.length ? `only ${takes.classes.map(c => `:${c}`).join(', ')}` : 'no pseudo-class'} after it, so the browser drops the rule${suggestion}`;
      }
    }
  }
  // A pseudo-class Core reads by its lower-case name, written in capitals.
  const capitals = pseudos.filter(node =>
    !node.element && node.name !== node.name.toLowerCase() &&
    CORE_READ_PSEUDO_CLASSES.includes(node.name.toLowerCase()));
  if (capitals.length) {
    let fixed = key;
    for (const node of [...capitals].reverse()) {
      const at = node.start + (node.element ? 2 : 1);
      fixed = fixed.slice(0, at) + fixed.slice(at, at + node.name.length).toLowerCase() + fixed.slice(at + node.name.length);
    }
    return `${key} writes ${capitals.map(n => `:${n.name}`).join(', ')} in capitals, which a browser reads either way, but Core reads :hover and :active by their lower-case names (a disabled part's hover guard, the press model): write '${fixed}'`;
  }
  return null;
}

// --- css-tree 3.2.1 selectorList parse, ported branch by branch -------
// The pinned build validates a pseudo key by parsing `.p${key}` in
// css-tree's selectorList context and quoting the parse error's reason.
// This section ports css-tree 3.2.1's tokenizer (lib/tokenizer/), token
// stream balance (TokenStream.js) and the selector grammar nodes
// (lib/syntax/node/) faithfully, so every parse-error reason — the nth
// microsyntax, selector-list arguments of :not()/:is()/:has(), the `of`
// clause's selector list, attribute selectors, type selectors and the
// bare-parenthesis cases — is exactly the oracle's, not a bounded proof.

const TT = {
  EOF: 0, Ident: 1, Function: 2, AtKeyword: 3, Hash: 4, String: 5,
  BadString: 6, Url: 7, BadUrl: 8, Delim: 9, Number: 10, Percentage: 11,
  Dimension: 12, WhiteSpace: 13, CDO: 14, CDC: 15, Colon: 16, Semicolon: 17,
  Comma: 18, LeftSquareBracket: 19, RightSquareBracket: 20,
  LeftParenthesis: 21, RightParenthesis: 22, LeftCurlyBracket: 23,
  RightCurlyBracket: 24, Comment: 25,
};

const tokenNames = [
  'EOF-token', 'ident-token', 'function-token', 'at-keyword-token',
  'hash-token', 'string-token', 'bad-string-token', 'url-token',
  'bad-url-token', 'delim-token', 'number-token', 'percentage-token',
  'dimension-token', 'whitespace-token', 'CDO-token', 'CDC-token',
  'colon-token', 'semicolon-token', 'comma-token', '[-token', ']-token',
  '(-token', ')-token', '{-token', '}-token', 'comment-token',
];

// css-tree 3.2.1 char-code-definitions.js.
const ctIsDigit = code => code >= 0x30 && code <= 0x39;
const ctIsHexDigit = code => ctIsDigit(code) || (code >= 0x41 && code <= 0x46) || (code >= 0x61 && code <= 0x66);
const ctIsUppercase = code => code >= 0x41 && code <= 0x5A;
const ctIsLetter = code => ctIsUppercase(code) || (code >= 0x61 && code <= 0x7A);
const ctIsNonAscii = code => code >= 0x80;
const ctIsNameStart = code => ctIsLetter(code) || ctIsNonAscii(code) || code === 0x5F;
const ctIsName = code => ctIsNameStart(code) || ctIsDigit(code) || code === 0x2D;
const ctIsNewline = code => code === 0x0A || code === 0x0D || code === 0x0C;
const ctIsWhiteSpace = code => ctIsNewline(code) || code === 0x20 || code === 0x09;
function ctIsValidEscape(first, second) {
  if (first !== 0x5C) return false;
  if (ctIsNewline(second) || second === 0) return false;
  return true;
}
function ctIsIdentifierStart(first, second, third) {
  if (first === 0x2D) {
    return ctIsNameStart(second) || second === 0x2D || ctIsValidEscape(second, third);
  }
  if (ctIsNameStart(first)) return true;
  if (first === 0x5C) return ctIsValidEscape(first, second);
  return false;
}
function ctIsNumberStart(first, second, third) {
  if (first === 0x2B || first === 0x2D) {
    if (ctIsDigit(second)) return 2;
    return second === 0x2E && ctIsDigit(third) ? 3 : 0;
  }
  if (first === 0x2E) return ctIsDigit(second) ? 2 : 0;
  if (ctIsDigit(first)) return 1;
  return 0;
}
const ctIsBOM = code => code === 0xFEFF || code === 0xFFFE ? 1 : 0;
const CT_WHITESPACE_CATEGORY = 0x82;
const CT_DIGIT_CATEGORY = 0x83;
const CT_NAME_START_CATEGORY = 0x84;
const CT_NONPRINTABLE_CATEGORY = 0x85;
const CT_CATEGORY = new Array(0x80);
for (let i = 0; i < CT_CATEGORY.length; i++) {
  CT_CATEGORY[i] =
    ctIsWhiteSpace(i) && CT_WHITESPACE_CATEGORY ||
    ctIsDigit(i) && CT_DIGIT_CATEGORY ||
    ctIsNameStart(i) && CT_NAME_START_CATEGORY ||
    ((code => (code >= 0x00 && code <= 0x08) || code === 0x0B || (code >= 0x0E && code <= 0x1F) || code === 0x7F)(i)) && CT_NONPRINTABLE_CATEGORY ||
    i || 0x80;
}
const ctCharCodeCategory = code => code < 0x80 ? CT_CATEGORY[code] : CT_NAME_START_CATEGORY;

// css-tree 3.2.1 tokenizer/utils.js.
function ctGetNewlineLength(source, offset, code) {
  if (code === 13 && offset + 1 < source.length && source.charCodeAt(offset + 1) === 10) return 2;
  return 1;
}
function ctCmpChar(testStr, offset, referenceCode) {
  let code = testStr.charCodeAt(offset);
  if (ctIsUppercase(code)) code = code | 32;
  return code === referenceCode;
}
function ctCmpStr(testStr, start, end, referenceStr) {
  if (end - start !== referenceStr.length) return false;
  if (start < 0 || end > testStr.length) return false;
  for (let i = start; i < end; i++) {
    const referenceCode = referenceStr.charCodeAt(i - start);
    let testCode = testStr.charCodeAt(i);
    if (ctIsUppercase(testCode)) testCode = testCode | 32;
    if (testCode !== referenceCode) return false;
  }
  return true;
}
function ctFindWhiteSpaceEnd(source, offset) {
  for (; offset < source.length; offset++) {
    if (!ctIsWhiteSpace(source.charCodeAt(offset))) break;
  }
  return offset;
}
function ctFindDecimalNumberEnd(source, offset) {
  for (; offset < source.length; offset++) {
    if (!ctIsDigit(source.charCodeAt(offset))) break;
  }
  return offset;
}
function ctConsumeEscaped(source, offset) {
  offset += 2;
  if (ctIsHexDigit(offset < source.length ? source.charCodeAt(offset - 1) : 0)) {
    for (const maxOffset = Math.min(source.length, offset + 5); offset < maxOffset; offset++) {
      if (!ctIsHexDigit(source.charCodeAt(offset))) break;
    }
    const code = offset < source.length ? source.charCodeAt(offset) : 0;
    if (ctIsWhiteSpace(code)) offset += ctGetNewlineLength(source, offset, code);
  }
  return offset;
}
function ctConsumeName(source, offset) {
  for (; offset < source.length; offset++) {
    const code = source.charCodeAt(offset);
    if (ctIsName(code)) continue;
    if (ctIsValidEscape(code, offset + 1 < source.length ? source.charCodeAt(offset + 1) : 0)) {
      offset = ctConsumeEscaped(source, offset) - 1;
      continue;
    }
    break;
  }
  return offset;
}
function ctConsumeNumber(source, offset) {
  let code = source.charCodeAt(offset);
  if (code === 0x2B || code === 0x2D) code = source.charCodeAt(offset += 1);
  if (ctIsDigit(code)) {
    offset = ctFindDecimalNumberEnd(source, offset + 1);
    code = source.charCodeAt(offset);
  }
  if (code === 0x2E && ctIsDigit(source.charCodeAt(offset + 1))) {
    offset += 2;
    offset = ctFindDecimalNumberEnd(source, offset);
  }
  if (ctCmpChar(source, offset, 101)) {
    let sign = 0;
    code = source.charCodeAt(offset + 1);
    if (code === 0x2D || code === 0x2B) {
      sign = 1;
      code = source.charCodeAt(offset + 2);
    }
    if (ctIsDigit(code)) {
      offset = ctFindDecimalNumberEnd(source, offset + 1 + sign + 1);
    }
  }
  return offset;
}
function ctConsumeBadUrlRemnants(source, offset) {
  for (; offset < source.length; offset++) {
    const code = source.charCodeAt(offset);
    if (code === 0x29) {
      offset++;
      break;
    }
    if (ctIsValidEscape(code, offset + 1 < source.length ? source.charCodeAt(offset + 1) : 0)) {
      offset = ctConsumeEscaped(source, offset);
    }
  }
  return offset;
}

// css-tree 3.2.1 tokenizer/index.js tokenize(), ported loop for loop.
function cssTreeTokenize(source, onToken) {
  source = String(source || '');
  const getCharCode = offset => offset < sourceLength ? source.charCodeAt(offset) : 0;
  let offset;
  let type;
  const sourceLength = source.length;

  function consumeNumericToken() {
    offset = ctConsumeNumber(source, offset);
    if (ctIsIdentifierStart(getCharCode(offset), getCharCode(offset + 1), getCharCode(offset + 2))) {
      type = TT.Dimension;
      offset = ctConsumeName(source, offset);
      return;
    }
    if (getCharCode(offset) === 0x25) {
      type = TT.Percentage;
      offset++;
      return;
    }
    type = TT.Number;
  }
  function consumeIdentLikeToken() {
    const nameStartOffset = offset;
    offset = ctConsumeName(source, offset);
    if (ctCmpStr(source, nameStartOffset, offset, 'url') && getCharCode(offset) === 0x28) {
      offset = ctFindWhiteSpaceEnd(source, offset + 1);
      if (getCharCode(offset) === 0x22 || getCharCode(offset) === 0x27) {
        type = TT.Function;
        offset = nameStartOffset + 4;
        return;
      }
      consumeUrlToken();
      return;
    }
    if (getCharCode(offset) === 0x28) {
      type = TT.Function;
      offset++;
      return;
    }
    type = TT.Ident;
  }
  function consumeStringToken(endingCodePoint) {
    if (!endingCodePoint) endingCodePoint = getCharCode(offset++);
    type = TT.String;
    for (; offset < source.length; offset++) {
      const code = source.charCodeAt(offset);
      if (ctCharCodeCategory(code) === endingCodePoint || code === endingCodePoint) {
        offset++;
        return;
      }
      if (ctCharCodeCategory(code) === CT_WHITESPACE_CATEGORY && ctIsNewline(code)) {
        offset += ctGetNewlineLength(source, offset, code);
        type = TT.BadString;
        return;
      }
      if (code === 0x5C) {
        if (offset === source.length - 1) continue;
        const nextCode = getCharCode(offset + 1);
        if (ctIsNewline(nextCode)) {
          offset += ctGetNewlineLength(source, offset + 1, nextCode);
        } else if (ctIsValidEscape(code, nextCode)) {
          offset = ctConsumeEscaped(source, offset) - 1;
        }
      }
    }
  }
  function consumeUrlToken() {
    type = TT.Url;
    offset = ctFindWhiteSpaceEnd(source, offset);
    for (; offset < source.length; offset++) {
      const code = source.charCodeAt(offset);
      const category = ctCharCodeCategory(code);
      if (code === 0x29) {
        offset++;
        return;
      }
      if (category === CT_WHITESPACE_CATEGORY) {
        offset = ctFindWhiteSpaceEnd(source, offset);
        if (getCharCode(offset) === 0x29 || offset >= source.length) {
          if (offset < source.length) offset++;
          return;
        }
        offset = ctConsumeBadUrlRemnants(source, offset);
        type = TT.BadUrl;
        return;
      }
      if (code === 0x22 || code === 0x27 || code === 0x28 || category === CT_NONPRINTABLE_CATEGORY) {
        offset = ctConsumeBadUrlRemnants(source, offset);
        type = TT.BadUrl;
        return;
      }
      if (code === 0x5C) {
        if (ctIsValidEscape(code, getCharCode(offset + 1))) {
          offset = ctConsumeEscaped(source, offset) - 1;
          continue;
        }
        offset = ctConsumeBadUrlRemnants(source, offset);
        type = TT.BadUrl;
        return;
      }
    }
  }

  let start = ctIsBOM(getCharCode(0));
  offset = start;
  while (offset < sourceLength) {
    const code = source.charCodeAt(offset);
    const category = ctCharCodeCategory(code);
    if (category === CT_WHITESPACE_CATEGORY) {
      type = TT.WhiteSpace;
      offset = ctFindWhiteSpaceEnd(source, offset + 1);
    } else if (code === 0x22 || code === 0x27) {
      consumeStringToken();
    } else if (code === 0x23) {
      if (ctIsName(getCharCode(offset + 1)) || ctIsValidEscape(getCharCode(offset + 1), getCharCode(offset + 2))) {
        type = TT.Hash;
        offset = ctConsumeName(source, offset + 1);
      } else {
        type = TT.Delim;
        offset++;
      }
    } else if (code === 0x28) {
      type = TT.LeftParenthesis;
      offset++;
    } else if (code === 0x29) {
      type = TT.RightParenthesis;
      offset++;
    } else if (code === 0x2B) {
      if (ctIsNumberStart(code, getCharCode(offset + 1), getCharCode(offset + 2))) consumeNumericToken();
      else { type = TT.Delim; offset++; }
    } else if (code === 0x2C) {
      type = TT.Comma;
      offset++;
    } else if (code === 0x2D) {
      if (ctIsNumberStart(code, getCharCode(offset + 1), getCharCode(offset + 2))) {
        consumeNumericToken();
      } else if (getCharCode(offset + 1) === 0x2D && getCharCode(offset + 2) === 0x3E) {
        type = TT.CDC;
        offset = offset + 3;
      } else if (ctIsIdentifierStart(code, getCharCode(offset + 1), getCharCode(offset + 2))) {
        consumeIdentLikeToken();
      } else {
        type = TT.Delim;
        offset++;
      }
    } else if (code === 0x2E) {
      if (ctIsNumberStart(code, getCharCode(offset + 1), getCharCode(offset + 2))) consumeNumericToken();
      else { type = TT.Delim; offset++; }
    } else if (code === 0x2F) {
      if (getCharCode(offset + 1) === 0x2A) {
        type = TT.Comment;
        offset = source.indexOf('*/', offset + 2);
        offset = offset === -1 ? source.length : offset + 2;
      } else {
        type = TT.Delim;
        offset++;
      }
    } else if (code === 0x3A) {
      type = TT.Colon;
      offset++;
    } else if (code === 0x3B) {
      type = TT.Semicolon;
      offset++;
    } else if (code === 0x3C) {
      if (getCharCode(offset + 1) === 0x21 && getCharCode(offset + 2) === 0x2D && getCharCode(offset + 3) === 0x2D) {
        type = TT.CDO;
        offset = offset + 4;
      } else {
        type = TT.Delim;
        offset++;
      }
    } else if (code === 0x40) {
      if (ctIsIdentifierStart(getCharCode(offset + 1), getCharCode(offset + 2), getCharCode(offset + 3))) {
        type = TT.AtKeyword;
        offset = ctConsumeName(source, offset + 1);
      } else {
        type = TT.Delim;
        offset++;
      }
    } else if (code === 0x5B) {
      type = TT.LeftSquareBracket;
      offset++;
    } else if (code === 0x5C) {
      if (ctIsValidEscape(code, getCharCode(offset + 1))) consumeIdentLikeToken();
      else { type = TT.Delim; offset++; }
    } else if (code === 0x5D) {
      type = TT.RightSquareBracket;
      offset++;
    } else if (code === 0x7B) {
      type = TT.LeftCurlyBracket;
      offset++;
    } else if (code === 0x7D) {
      type = TT.RightCurlyBracket;
      offset++;
    } else if (category === CT_DIGIT_CATEGORY) {
      consumeNumericToken();
    } else if (category === CT_NAME_START_CATEGORY) {
      consumeIdentLikeToken();
    } else {
      type = TT.Delim;
      offset++;
    }
    onToken(type, start, start = offset);
  }
}

// css-tree 3.2.1 TokenStream.js: the same offset/type and balance arrays,
// with only the navigation the selector grammar reads.
const CT_TYPE_SHIFT = 24;
const CT_OFFSET_MASK = 0x00FFFFFF;
const ctBalancePair = new Uint8Array(32);
ctBalancePair[TT.Function] = TT.RightParenthesis;
ctBalancePair[TT.LeftParenthesis] = TT.RightParenthesis;
ctBalancePair[TT.LeftSquareBracket] = TT.RightSquareBracket;
ctBalancePair[TT.LeftCurlyBracket] = TT.RightCurlyBracket;

class CssTreeStream {
  constructor(source) {
    this.source = source;
    const sourceLength = source.length;
    const offsetAndType = new Array(sourceLength + 1).fill(0);
    const balance = new Array(sourceLength + 1).fill(0);
    let tokenCount = 0;
    let firstCharOffset = -1;
    let balanceCloseType = 0;
    let balanceStart = source.length;
    const isOpener = t => t === TT.Function || t === TT.LeftParenthesis || t === TT.LeftSquareBracket || t === TT.LeftCurlyBracket;
    cssTreeTokenize(source, (type, start, end) => {
      const index = tokenCount++;
      offsetAndType[index] = (type << CT_TYPE_SHIFT) | end;
      if (firstCharOffset === -1) firstCharOffset = start;
      balance[index] = balanceStart;
      if (type === balanceCloseType) {
        const prevBalanceStart = balance[balanceStart];
        balance[balanceStart] = index;
        balanceStart = prevBalanceStart;
        balanceCloseType = ctBalancePair[offsetAndType[prevBalanceStart] >> CT_TYPE_SHIFT];
      } else if (isOpener(type)) {
        balanceStart = index;
        balanceCloseType = ctBalancePair[type];
      }
    });
    offsetAndType[tokenCount] = (TT.EOF << CT_TYPE_SHIFT) | sourceLength;
    balance[tokenCount] = tokenCount;
    for (let i = 0; i < tokenCount; i++) {
      const startOf = balance[i];
      if (startOf <= i) {
        const balanceEnd = balance[startOf];
        if (balanceEnd !== i) balance[i] = balanceEnd;
      } else if (startOf > tokenCount) {
        balance[i] = tokenCount;
      }
    }
    this.firstCharOffset = firstCharOffset === -1 ? 0 : firstCharOffset;
    this.tokenCount = tokenCount;
    this.offsetAndType = offsetAndType;
    this.balance = balance;
    this.eof = false;
    this.tokenIndex = -1;
    this.tokenType = 0;
    this.tokenStart = this.firstCharOffset;
    this.tokenEnd = this.firstCharOffset;
    this.next();
  }
  lookupType(offset) {
    offset += this.tokenIndex;
    if (offset < this.tokenCount) return this.offsetAndType[offset] >> CT_TYPE_SHIFT;
    return TT.EOF;
  }
  lookupNonWSType(offset) {
    let type;
    do {
      type = this.lookupType(offset++);
      if (type !== TT.WhiteSpace && type !== TT.Comment) return type;
    } while (type !== TT.EOF);
    return TT.EOF;
  }
  lookupOffset(offset) {
    offset += this.tokenIndex;
    if (offset < this.tokenCount) return this.offsetAndType[offset - 1] & CT_OFFSET_MASK;
    return this.source.length;
  }
  lookupValue(offset, referenceStr) {
    offset += this.tokenIndex;
    if (offset < this.tokenCount) {
      return ctCmpStr(
        this.source,
        this.offsetAndType[offset - 1] & CT_OFFSET_MASK,
        this.offsetAndType[offset] & CT_OFFSET_MASK,
        referenceStr,
      );
    }
    return false;
  }
  getTokenStart(tokenIndex) {
    if (tokenIndex === this.tokenIndex) return this.tokenStart;
    if (tokenIndex > 0) {
      return tokenIndex < this.tokenCount
        ? this.offsetAndType[tokenIndex - 1] & CT_OFFSET_MASK
        : this.offsetAndType[this.tokenCount] & CT_OFFSET_MASK;
    }
    return this.firstCharOffset;
  }
  charCodeAt(offset) {
    return offset >= 0 && offset < this.source.length ? this.source.charCodeAt(offset) : 0;
  }
  substring(a, b) {
    return this.source.substring(a, b);
  }
  substrToCursor(start) {
    return this.source.substring(start, this.tokenStart);
  }
  cmpChar(offset, charCode) {
    return ctCmpChar(this.source, offset, charCode);
  }
  isDelim(code, offset) {
    if (offset) {
      return this.lookupType(offset) === TT.Delim && this.source.charCodeAt(this.lookupOffset(offset)) === code;
    }
    return this.tokenType === TT.Delim && this.source.charCodeAt(this.tokenStart) === code;
  }
  skip(tokenCount) {
    let next = this.tokenIndex + tokenCount;
    if (next < this.tokenCount) {
      this.tokenIndex = next;
      this.tokenStart = this.offsetAndType[next - 1] & CT_OFFSET_MASK;
      next = this.offsetAndType[next];
      this.tokenType = next >> CT_TYPE_SHIFT;
      this.tokenEnd = next & CT_OFFSET_MASK;
    } else {
      this.tokenIndex = this.tokenCount;
      this.next();
    }
  }
  next() {
    let next = this.tokenIndex + 1;
    if (next < this.tokenCount) {
      this.tokenIndex = next;
      this.tokenStart = this.tokenEnd;
      next = this.offsetAndType[next];
      this.tokenType = next >> CT_TYPE_SHIFT;
      this.tokenEnd = next & CT_OFFSET_MASK;
    } else {
      this.eof = true;
      this.tokenIndex = this.tokenCount;
      this.tokenType = TT.EOF;
      this.tokenStart = this.tokenEnd = this.source.length;
    }
  }
  skipSC() {
    while (this.tokenType === TT.WhiteSpace || this.tokenType === TT.Comment) this.next();
  }
  skipUntilBalanced(startToken, stopConsume) {
    let cursor = startToken;
    let balanceEnd = 0;
    let offset = 0;
    for (; cursor < this.tokenCount; cursor++) {
      balanceEnd = this.balance[cursor];
      if (balanceEnd < startToken) break;
      offset = cursor > 0 ? this.offsetAndType[cursor - 1] & CT_OFFSET_MASK : this.firstCharOffset;
      const stop = stopConsume(this.source.charCodeAt(offset));
      if (stop === 1) break;
      if (stop === 2) {
        cursor++;
        break;
      }
      const type = this.offsetAndType[cursor] >> CT_TYPE_SHIFT;
      if (type === TT.Function || type === TT.LeftParenthesis || type === TT.LeftSquareBracket || type === TT.LeftCurlyBracket) {
        cursor = balanceEnd;
      }
    }
    this.skip(cursor - this.tokenIndex);
  }
}

// css-tree 3.2.1 parser/create.js: eat/consume/error, and the selector
// grammar of lib/syntax/node/ + scope/selector.js, ported as a closure
// over one token stream. Throws {reason} at the first parse error.
function cssTreeParseSelectorList(source) {
  const s = new CssTreeStream(source);
  const fail = reason => {
    throw {reason};
  };
  const error = (message, _offset) => {
    fail(message || 'Unexpected input');
  };
  const NUMBERSIGN = 0x23;
  function eat(tokenType) {
    if (s.tokenType !== tokenType) {
      const tokenName = tokenNames[tokenType].slice(0, -6).replace(/-/g, ' ').replace(/^./, m => m.toUpperCase());
      let message = `${/[[\](){}]/.test(tokenName) ? `"${tokenName}"` : tokenName} is expected`;
      if (tokenType === TT.Ident) {
        if (s.tokenType === TT.Function || s.tokenType === TT.Url) {
          message = 'Identifier is expected but function found';
        } else {
          message = 'Identifier is expected';
        }
      } else if (tokenType === TT.Hash) {
        if (s.isDelim(NUMBERSIGN)) {
          s.next();
          message = 'Name is expected';
        }
      } else if (tokenType === TT.Percentage) {
        if (s.tokenType === TT.Number) {
          message = 'Percent sign is expected';
        }
      }
      error(message, s.tokenStart);
    }
    s.next();
  }
  function eatIdent(name) {
    if (s.tokenType !== TT.Ident || s.lookupValue(0, name) === false) {
      error(`Identifier "${name}" is expected`);
    }
    s.next();
  }
  function eatDelim(code) {
    if (!s.isDelim(code)) {
      error(`Delim "${String.fromCharCode(code)}" is expected`);
    }
    s.next();
  }
  function consume(tokenType) {
    const start = s.tokenStart;
    eat(tokenType);
    return s.substrToCursor(start);
  }
  function consumeFunctionName() {
    const name = source.substring(s.tokenStart, s.tokenEnd - 1);
    eat(TT.Function);
    return name;
  }

  // --- the selector scope's node dispatch (scope/selector.js) ---
  const FULLSTOP = 0x2E;
  const AMPERSAND = 0x26;
  const ASTERISK = 0x2A;
  const PLUSSIGN = 0x2B;
  const SOLIDUS = 0x2F;
  const GREATERTHAN = 0x3E;
  const VERTICALLINE = 0x7C;
  const TILDE = 0x7E;
  const HYPHENMINUS = 0x2D;
  const N_CHAR = 0x6E;

  function readSequence() {
    // readSequence(scope.Selector), minus the list bookkeeping the error
    // fidelity does not read: only whether anything was consumed matters.
    let consumed = 0;
    while (!s.eof) {
      if (s.tokenType === TT.Comment || s.tokenType === TT.WhiteSpace) {
        s.next();
        continue;
      }
      if (!scopeGetNode()) break;
      consumed++;
    }
    return consumed;
  }
  function scopeGetNode() {
    switch (s.tokenType) {
      case TT.LeftSquareBracket:
        AttributeSelector();
        return true;
      case TT.Hash:
        IdSelector();
        return true;
      case TT.Colon:
        if (s.lookupType(1) === TT.Colon) PseudoElementSelector();
        else PseudoClassSelector();
        return true;
      case TT.Ident:
        TypeSelector();
        return true;
      case TT.Number:
      case TT.Percentage:
        PercentageNode();
        return true;
      case TT.Dimension:
        if (s.charCodeAt(s.tokenStart) === FULLSTOP) {
          error('Identifier is expected', s.tokenStart + 1);
        }
        return false;
      case TT.Delim: {
        const code = s.charCodeAt(s.tokenStart);
        switch (code) {
          case PLUSSIGN:
          case GREATERTHAN:
          case TILDE:
          case SOLIDUS:
            Combinator();
            return true;
          case FULLSTOP:
            ClassSelector();
            return true;
          case ASTERISK:
          case VERTICALLINE:
            TypeSelector();
            return true;
          case NUMBERSIGN:
            IdSelector();
            return true;
          case AMPERSAND:
            eatDelim(AMPERSAND);
            return true;
        }
        return false;
      }
      default:
        return false;
    }
  }

  function Selector() {
    const consumed = readSequence();
    if (consumed === 0) error('Selector is expected');
  }
  function SelectorList() {
    while (!s.eof) {
      Selector();
      if (s.tokenType === TT.Comma) {
        s.next();
        continue;
      }
      break;
    }
  }
  function ClassSelector() {
    eatDelim(FULLSTOP);
    consume(TT.Ident);
  }
  function IdSelector() {
    const start = s.tokenStart;
    eat(TT.Hash);
    s.substrToCursor(start + 1);
  }
  function eatIdentifierOrAsterisk() {
    if (s.tokenType !== TT.Ident && !s.isDelim(ASTERISK)) {
      error('Identifier or asterisk is expected');
    }
    s.next();
  }
  function TypeSelector() {
    if (s.isDelim(VERTICALLINE)) {
      s.next();
      eatIdentifierOrAsterisk();
    } else {
      eatIdentifierOrAsterisk();
      if (s.isDelim(VERTICALLINE)) {
        s.next();
        eatIdentifierOrAsterisk();
      }
    }
  }
  function PercentageNode() {
    // consumeNumber(Percentage): the number text, then eat(Percentage).
    eat(TT.Percentage);
  }
  function Combinator() {
    if (s.tokenType === TT.Delim) {
      const code = s.charCodeAt(s.tokenStart);
      if (code === GREATERTHAN || code === PLUSSIGN || code === TILDE) {
        s.next();
      } else if (code === SOLIDUS) {
        s.next();
        eatIdent('deep');
        eatDelim(SOLIDUS);
      } else {
        error('Combinator is expected');
      }
    }
  }

  // --- AttributeSelector.js ---
  function getAttributeName() {
    if (s.eof) error('Unexpected end of input');
    let expectIdent = false;
    if (s.isDelim(ASTERISK)) {
      expectIdent = true;
      s.next();
    } else if (!s.isDelim(VERTICALLINE)) {
      eat(TT.Ident);
    }
    if (s.isDelim(VERTICALLINE)) {
      if (s.charCodeAt(s.tokenStart + 1) !== 0x3D) {
        s.next();
        eat(TT.Ident);
      } else if (expectIdent) {
        error('Identifier is expected', s.tokenEnd);
      }
    } else if (expectIdent) {
      error('Vertical line is expected');
    }
  }
  function getOperator() {
    const code = s.charCodeAt(s.tokenStart);
    if (code !== 0x3D && code !== TILDE && code !== 0x5E && code !== 0x24 && code !== ASTERISK && code !== VERTICALLINE) {
      error('Attribute selector (=, ~=, ^=, $=, *=, |=) is expected');
    }
    s.next();
    if (code !== 0x3D) {
      if (!s.isDelim(0x3D)) error('Equal sign is expected');
      s.next();
    }
  }
  function AttributeSelector() {
    eat(TT.LeftSquareBracket);
    s.skipSC();
    getAttributeName();
    s.skipSC();
    if (s.tokenType !== TT.RightSquareBracket) {
      // avoid case `[name i]`
      if (s.tokenType !== TT.Ident) {
        getOperator();
        s.skipSC();
        if (s.tokenType === TT.String) consume(TT.String);
        else consume(TT.Ident);
        s.skipSC();
      }
      if (s.tokenType === TT.Ident) {
        consume(TT.Ident);
        s.skipSC();
      }
    }
    eat(TT.RightSquareBracket);
  }

  // --- the functional pseudo dispatch (pseudo/index.js) ---
  function pseudoSelectorListArg() {
    SelectorList();
  }
  function pseudoSingleSelectorArg() {
    Selector();
  }
  function pseudoIdentListArg() {
    consume(TT.Ident);
  }
  function pseudoLangArg() {
    s.skipSC();
    while (!s.eof) {
      if (s.tokenType === TT.Ident) {
        consume(TT.Ident);
      } else if (s.tokenType === TT.String) {
        consume(TT.String);
      } else if (s.tokenType === TT.Comma) {
        s.next();
      } else if (s.tokenType === TT.RightParenthesis) {
        break;
      } else {
        error('Identifier, string or comma is expected');
      }
      s.skipSC();
    }
  }
  function pseudoNthArg() {
    Nth();
  }
  const PSEUDO_TABLE = {
    'dir': pseudoIdentListArg,
    'has': pseudoSelectorListArg,
    'lang': pseudoLangArg,
    'matches': pseudoSelectorListArg,
    'is': pseudoSelectorListArg,
    '-moz-any': pseudoSelectorListArg,
    '-webkit-any': pseudoSelectorListArg,
    'where': pseudoSelectorListArg,
    'not': pseudoSelectorListArg,
    'nth-child': pseudoNthArg,
    'nth-last-child': pseudoNthArg,
    'nth-last-of-type': pseudoNthArg,
    'nth-of-type': pseudoNthArg,
    'slotted': pseudoSingleSelectorArg,
    'host': pseudoSingleSelectorArg,
    'host-context': pseudoSingleSelectorArg,
  };
  function functionalPseudoBody() {
    const name = consumeFunctionName();
    const nameLowerCase = name.toLowerCase();
    if (s.lookupNonWSType(0) === TT.RightParenthesis) {
      // children = empty list
    } else if (Object.hasOwn(PSEUDO_TABLE, nameLowerCase)) {
      s.skipSC();
      PSEUDO_TABLE[nameLowerCase]();
      s.skipSC();
    } else {
      // Raw: consume everything balanced; never errors within a balanced key.
      s.skipUntilBalanced(s.tokenIndex, () => 0);
    }
    eat(TT.RightParenthesis);
  }
  function PseudoClassSelector() {
    eat(TT.Colon);
    if (s.tokenType === TT.Function) {
      functionalPseudoBody();
    } else {
      consume(TT.Ident);
    }
  }
  function PseudoElementSelector() {
    eat(TT.Colon);
    eat(TT.Colon);
    if (s.tokenType === TT.Function) {
      functionalPseudoBody();
    } else {
      consume(TT.Ident);
    }
  }

  // --- Nth.js and AnPlusB.js ---
  function Nth() {
    s.skipSC();
    if (s.lookupValue(0, 'odd') || s.lookupValue(0, 'even')) {
      consume(TT.Ident);
    } else {
      AnPlusB();
    }
    s.skipSC();
    if (s.lookupValue(0, 'of')) {
      s.next();
      SelectorList();
    }
  }
  function checkInteger(offset, disallowSign) {
    let pos = s.tokenStart + offset;
    const code = s.charCodeAt(pos);
    if (code === PLUSSIGN || code === HYPHENMINUS) {
      if (disallowSign) error('Number sign is not allowed');
      pos++;
    }
    for (; pos < s.tokenEnd; pos++) {
      if (!ctIsDigit(s.charCodeAt(pos))) error('Integer is expected', pos);
    }
  }
  function expectCharCode(offset, code) {
    if (!s.cmpChar(s.tokenStart + offset, code)) {
      const msg = code === N_CHAR ? 'N is expected' : 'HyphenMinus is expected';
      error(msg, s.tokenStart + offset);
    }
  }
  function consumeB() {
    let offset = 0;
    let sign = 0;
    let type = s.tokenType;
    while (type === TT.WhiteSpace || type === TT.Comment) {
      type = s.lookupType(++offset);
    }
    if (type !== TT.Number) {
      if (s.isDelim(PLUSSIGN, offset) || s.isDelim(HYPHENMINUS, offset)) {
        sign = s.isDelim(PLUSSIGN, offset) ? PLUSSIGN : HYPHENMINUS;
        do {
          type = s.lookupType(++offset);
        } while (type === TT.WhiteSpace || type === TT.Comment);
        if (type !== TT.Number) {
          s.skip(offset);
          checkInteger(0, true);
          // Falls through: when the sign-separated integer check passes on
          // a non-number token there is none, so this errors first.
        }
      } else {
        return;
      }
    }
    if (offset > 0) s.skip(offset);
    if (sign === 0) {
      type = s.charCodeAt(s.tokenStart);
      if (type !== PLUSSIGN && type !== HYPHENMINUS) {
        error('Number sign is expected');
      }
    }
    checkInteger(0, sign !== 0);
    consume(TT.Number);
  }
  function AnPlusB() {
    if (s.tokenType === TT.Number) {
      checkInteger(0, false);
      consume(TT.Number);
    } else if (s.tokenType === TT.Ident && s.cmpChar(s.tokenStart, HYPHENMINUS)) {
      expectCharCode(1, N_CHAR);
      switch (s.tokenEnd - s.tokenStart) {
        case 2:
          s.next();
          consumeB();
          break;
        case 3:
          expectCharCode(2, HYPHENMINUS);
          s.next();
          s.skipSC();
          checkInteger(0, true);
          consume(TT.Number);
          break;
        default:
          expectCharCode(2, HYPHENMINUS);
          checkInteger(3, true);
          s.next();
      }
    } else if (s.tokenType === TT.Ident || (s.isDelim(PLUSSIGN) && s.lookupType(1) === TT.Ident)) {
      let sign = 0;
      if (s.isDelim(PLUSSIGN)) {
        sign = 1;
        s.next();
      }
      expectCharCode(0, N_CHAR);
      switch (s.tokenEnd - s.tokenStart) {
        case 1:
          s.next();
          consumeB();
          break;
        case 2:
          expectCharCode(1, HYPHENMINUS);
          s.next();
          s.skipSC();
          checkInteger(0, true);
          consume(TT.Number);
          break;
        default:
          expectCharCode(1, HYPHENMINUS);
          checkInteger(2, true);
          s.next();
      }
    } else if (s.tokenType === TT.Dimension) {
      const code = s.charCodeAt(s.tokenStart);
      const sign = code === PLUSSIGN || code === HYPHENMINUS ? 1 : 0;
      let i = s.tokenStart + sign;
      for (; i < s.tokenEnd; i++) {
        if (!ctIsDigit(s.charCodeAt(i))) break;
      }
      if (i === s.tokenStart + sign) {
        error('Integer is expected', s.tokenStart + sign);
      }
      expectCharCode(i - s.tokenStart, N_CHAR);
      if (i + 1 === s.tokenEnd) {
        s.next();
        consumeB();
      } else {
        expectCharCode(i - s.tokenStart + 1, HYPHENMINUS);
        if (i + 2 === s.tokenEnd) {
          s.next();
          s.skipSC();
          checkInteger(0, true);
          consume(TT.Number);
        } else {
          checkInteger(i - s.tokenStart + 2, true);
          s.next();
        }
      }
    } else {
      error();
    }
  }

  // The parse entry: the selectorList context, then the eof check.
  SelectorList();
  if (!s.eof) error();
  return null;
}

/**
 * The css-tree parse error reason for a selector list as the pinned build
 * quotes it, or null when the text parses in css-tree 3.2.1's selectorList
 * context. Astryx 0.7.17 build/style-keys.mjs pseudoKeyProblem's parse
 * arm, on the faithful port of css-tree's tokenizer and selector grammar
 * above rather than a bounded proof of the malformed shapes.
 * @param {string} text what follows `.p` in the oracle's probe
 */
export function editorSelectorParseProblem(text) {
  try {
    cssTreeParseSelectorList(`.p${text}`);
    return null;
  } catch (e) {
    return typeof e?.reason === 'string' ? e.reason : 'Unexpected input';
  }
}


/**
 * The tokenizer-level pseudo key problem, for the moved-key cross-check.
 * @param {string} key
 */
function pseudoSelectorProblemTokenizer(key) {
  return pseudoSelectorProblemScan(key, false);
}

/**
 * Why a pseudo key cannot be written as one selector after the part's
 * selector, or null: a quote, comment, parenthesis or bracket left open,
 * which the browser reads on through the rules after it and drops them
 * all, or a selector list, whose later members would style every element
 * they match in the app. Astryx 0.7.17 build/style-keys.mjs
 * pseudoKeyProblem, at tokenizer level (the pinned build validates the
 * selector's grammar with css-tree besides, which this port does not
 * parse).
 * @param {string} key
 */
export function pseudoSelectorProblem(key) {
  return pseudoSelectorProblemScan(key, true);
}

/**
 * pseudoSelectorProblem, with the structural selector checks of the pinned
 * build's css-tree parse arm when `structure` is set (the checks are
 * skipped only from the moved-key recursion's tokenizer cross-check).
 */
function pseudoSelectorProblemScan(key, structure) {
  // The tokenizer scan the pinned build runs: css-tree's own tokens, so a
  // string, escape, comment or url() reads exactly as a browser reads it.
  // Astryx 0.7.17 build/style-keys.mjs pseudoKeyProblem's tokenize arm.
  const open = [];
  let unclosed = null;
  const commas = [];
  cssTreeTokenize(key, (type, start, end) => {
    const text = key.slice(start, end);
    if (type === TT.Function || type === TT.LeftParenthesis) open.push('(');
    else if (type === TT.LeftSquareBracket) open.push('[');
    else if (type === TT.LeftCurlyBracket) open.push('{');
    else if (
      (type === TT.RightParenthesis || type === TT.RightSquareBracket || type === TT.RightCurlyBracket) &&
      open.length > 0 && SELECTOR_CLOSERS[open[open.length - 1]] === text
    ) open.pop();
    else if (type === TT.Comma && open.length === 0) commas.push(start);
    else if ((type === TT.String && (text.length < 2 || text.at(-1) !== text[0])) || type === TT.BadString) {
      unclosed ??= 'a quote';
    } else if (type === TT.Comment && !/^\/\*[^]*\*\/$/.test(text)) {
      unclosed ??= 'a comment';
    }
  });
  const drops = `the build writes a selector the browser reads on through the rules after it, and it drops them all`;
  if (unclosed) return `${key} leaves ${unclosed} open, so ${drops}`;
  if (open.length) {
    const closed = key + open.map(o => SELECTOR_CLOSERS[o]).reverse().join('');
    const what = open[open.length - 1] === '(' ? 'a parenthesis' : 'a bracket';
    return `${key} leaves ${what} open, so ${drops}${pseudoSelectorProblem(closed) ? '' : `; did you mean '${closed}'?`}`;
  }
  // The css-tree parse of the selector list, before the members are read
  // as in the pinned build: the exact parse-error reason it quotes.
  if (structure) {
    const reason = editorSelectorParseProblem(key);
    if (reason) {
      return `${key} is no selector a browser reads (${reason.replace(/\.$/, '')}), so the build writes a rule the browser drops`;
    }
  }
  if (!commas.length) {
    return structure ? compoundSelectorProblem(key) : null;
  }
  const slots = [-1, ...commas]
    .map((at, x) => key.slice(at + 1, commas[x] ?? key.length).trim());
  const members = slots.filter(Boolean);
  if (members.length < 2) {
    return `${key} holds an empty selector, so the browser drops the rule${members[0] ? `: write '${members[0]}'` : ''}`;
  }
  return `${key} is a selector list, and the build puts the part's selector before its first member only, so ${members.slice(1).join(', ')} would style every element ${members.length > 2 ? 'they match' : 'it matches'} in the app: give each its own key, ${members.map(m => `'${m}': {…}`).join(', ')}`;
}

/** The block a key opens inside a block of `kind`. Astryx 0.7.17 style-keys.mjs innerBlock. */
const innerBlockKind = (key, kind) =>
  kind === 'style' && (key === '@light' || key === '@dark') ? 'mode' : 'pseudo';

/**
 * Why a key in a part's style block cannot be built as written, or null.
 * Astryx 0.7.17 build/style-keys.mjs partKeyProblem: an empty key, a custom
 * property whose name Core renames or CSS keeps, a block where none nests,
 * or a property name no browser reads.
 */
export function editorPartKeyProblem(key, value, kind) {
  if (value === undefined) return null;
  const isBlock = value !== null && typeof value === 'object' &&
    Object.prototype.toString.call(value) === '[object Object]';
  if (key.trim() === '') {
    return `an empty key holds ${isBlock ? 'a block' : 'a value'}, which the build writes as a declaration with no property, and the browser drops it: name the property or the pseudo key`;
  }
  if (key.startsWith('--')) return partCustomPropertyProblem(key);
  if (isBlock) {
    if (key.startsWith(':') && kind !== 'pseudo') return pseudoSelectorProblem(key);
    if (kind === 'style' && (key === '@light' || key === '@dark')) return null;
    return `${key} holds a block, but ${kind === 'pseudo' ? 'a pseudo key holds properties only' : `only a pseudo key (':hover', '::before')${kind === 'style' ? ' or @light / @dark' : ''} holds one here`}, so the build writes it as a declaration the browser drops`;
  }
  if (key.startsWith(':') || key.startsWith('@')) return null;
  return partPropertyNameProblem(key);
}

/**
 * The component key a variable's component is themed by, as the fixed
 * refusal writes it. Astryx 0.7.17 _edit.mjs refuseShadowed.
 */
function shadowedKeyOf(tables, component) {
  return tables.targetComponent.get(component) ?? component.toLowerCase();
}

/**
 * The refusal for a part variable set where its element's own value
 * shadows it. Astryx 0.7.17 _edit.mjs refuseShadowed.
 */
function shadowedRefusal(k, value, partVar, where) {
  const tables = editorTargetTables();
  const key = shadowedKeyOf(tables, partVar.component);
  const typo = partVar.name !== k;
  const written = typeof value === 'string' ? value
    : Array.isArray(value) && value.length === 2 && value.every(h => typeof h === 'string')
      ? `light-dark(${value.join(', ')})` : '…';
  return `${typo ? `"${k}" is not a design token; did you mean ${partVar.name}? ` : ''}${partVar.name} is a variable ${partVar.component} sets on its own element, so a value ${where} never reaches it: set it on the part, components: {${key}: {base: {'${partVar.name}': ${JSON.stringify(written)}}}}`;
}

/** The element-set part variable `k` names or is one typo of. Astryx 0.7.17 _edit.mjs shadowedPartVar. */
export function shadowedPartVariable(k, near) {
  const tables = editorTargetTables();
  const shadowed = tables.vars.filter(x => tables.elementVars.has(x.name));
  if (!near) return shadowed.find(x => x.name === k);
  const closest = nearestTypo(k, shadowed.map(y => y.name))[0];
  return shadowed.find(x => x.name === k) ?? shadowed.find(x => x.name === closest);
}

/**
 * The problems in a components map's own shape: a part given null or a
 * value that is no block of style keys, a style key holding null or a
 * value written outside one, and a components key that names no component
 * Core themes. Astryx 0.7.17 _edit.mjs judgeBlock's components loop.
 * @param {Record<string, any>} components
 * @param {string} [prefix]
 */
export function componentBlockShapeProblems(components, prefix = 'components') {
  const out = [];
  if (!components || typeof components !== 'object') return out;
  const tables = editorTargetTables();
  const base = prefix.split('.');
  for (const [name, styles] of Object.entries(components)) {
    if (styles === undefined) continue;
    if (!styles || typeof styles !== 'object' || Array.isArray(styles)) {
      out.push({
        path: prefix, key: name, segments: [...base],
        why: `${name} holds ${describeEditorValue(styles)}, which the build cannot read as a part's style keys: give it style keys, such as ${name}: {base: {…}}, or remove it`,
      });
      continue;
    }
    if (!tables.keys.has(name)) {
      const byClass = tables.classNames.get(name);
      const near = byClass ?? nearestTypo(name, [...tables.keys])[0];
      out.push({
        path: prefix, key: name, segments: [...base],
        why: `${name} is no component Core themes, so the build writes nothing for it${byClass ? `; the components map names a part by its key: ${byClass}` : near ? `; did you mean ${near}?` : ''}`,
      });
      continue;
    }
    for (const [key, block] of Object.entries(styles)) {
      if (block === null) {
        out.push({
          path: `${prefix}.${name}`, key, segments: [...base, name],
          why: `${key} holds null, which the build cannot read as a block: give it properties, such as ${key}: {color: …}, or remove it`,
        });
      } else if (block !== undefined && (typeof block !== 'object' || Array.isArray(block))) {
        out.push({
          path: `${prefix}.${name}`, key, segments: [...base, name],
          why: `${name}'s entries are style keys (such as base) that each hold a block of properties, and ${key} holds ${describeEditorValue(block)}, which the build cannot read as one: write it inside a style key, such as base: {${key}: ${JSON.stringify(block)}}`,
        });
      }
    }
  }
  return out;
}

/**
 * The problems in the keys of loaded part blocks that the build cannot
 * write as written, and the part variables a write shadows. Astryx 0.7.17
 * _edit.mjs judgeBlock's part() walk: bare pseudo or state names holding
 * blocks, pseudo-class typos, empty keys, custom properties with capitals,
 * blocks where none nest, selector lists and unclosed selectors, vendor
 * properties without their dash or no browser knows, keys that are no CSS
 * property, and element-set variables of another component.
 * @param {Record<string, Record<string, any>>} components
 * @param {(part: string) => string[]} [statesOf]
 * @param {string} [prefix]
 */
export function componentStyleKeyProblems(components, statesOf = () => [], prefix = 'components') {
  const out = [];
  if (!components || typeof components !== 'object') return out;
  const tables = editorTargetTables();
  const camelNames = [...tables.cssProperties].map(p => p.replace(/-([a-z])/g, (_m, c) => c.toUpperCase()));
  const scanBlock = (part, node, path, segs, states, kind, depth) => {
    if (!node || typeof node !== 'object' || depth > 12) return;
    for (const [k, v] of Object.entries(node)) {
      // Inside a style key, a block under a pseudo-class's bare name is
      // that pseudo-class without its colon.
      if (v && typeof v === 'object' && !Array.isArray(v) && /^[a-z-]+$/i.test(k) &&
          (CSS_PSEUDO_CLASSES.has(k.toLowerCase()) || states.includes(k))) {
        out.push({
          path, key: k, segments: [...segs],
          why: `${k} holds a block, and a pseudo-class starts with a colon: write it as ':${k}'`,
        });
        continue;
      }
      if (k.startsWith(':')) {
        const typo = pseudoTypo(k, states);
        if (typo) {
          out.push({
            path, key: k, segments: [...segs],
            why: `${typo.written} is no ${typo.element ? 'pseudo-element' : 'pseudo-class'} a browser knows, so the build writes a selector that never matches; did you mean ${typo.fixed}?`,
          });
          continue;
        }
      }
      const unwritable = editorPartKeyProblem(k, v, kind);
      if (unwritable) {
        out.push({path, key: k, segments: [...segs], why: unwritable});
        continue;
      }
      if (k.startsWith('--') && v !== undefined) {
        // Another component's variable that Core sets on that component's
        // own element: shadowed there, so it never applies.
        const other = shadowedPartVariable(k, false);
        if (other && other.component !== tables.keyComponent.get(part)) {
          out.push({path, key: k, segments: [...segs], why: shadowedRefusal(k, v, other, `on ${part}`)});
          continue;
        }
        continue;
      }
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        scanBlock(part, v, `${path}[${JSON.stringify(k)}]`, [...segs, k], states, innerBlockKind(k, kind), depth + 1);
        continue;
      }
      if (v === undefined) continue;
      const prop = k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
      // A vendor-prefixed property is the browser's own when the data
      // knows it or it is a prefixed CSS property; any other is a typo or
      // a name no browser reads.
      if (prop.startsWith('-') && !prop.startsWith('--')) {
        const bare = prop.replace(/^-[a-z]+-/, '');
        if (!tables.vendorProperties.has(prop) && !tables.cssProperties.has(bare)) {
          const near = nearestTypo(prop, [...tables.vendorProperties])[0];
          out.push({
            path, key: k, segments: [...segs],
            why: `${k} is no vendor property a browser knows, so the build writes a declaration no browser reads${near ? `; did you mean '${near}'?` : ''}`,
          });
        }
        continue;
      }
      // A null property leaves it unset (the build writes it as it is),
      // and a null pseudo-class or at-rule builds no block.
      if (v === null && (tables.cssProperties.has(prop) || /^[:@]/.test(k))) continue;
      if (k.startsWith(':') || k.startsWith('@') || k.startsWith('--')) continue;
      if (!tables.cssProperties.has(prop)) {
        const near = nearestTypo(k, camelNames)[0];
        out.push({
          path, key: k, segments: [...segs],
          why: `${k} is not a CSS property, so the build writes a declaration no browser reads${near ? `; did you mean ${near}?` : ''}`,
        });
      }
    }
  };
  const base = prefix.split('.');
  for (const [part, rules] of Object.entries(components)) {
    if (!rules || typeof rules !== 'object') continue;
    const states = statesOf(part);
    for (const [styleKey, block] of Object.entries(rules)) {
      if (!block || typeof block !== 'object' || Array.isArray(block)) continue;
      scanBlock(part, block, `${prefix}.${part}.${styleKey}`, [...base, part, styleKey], states, 'style', 1);
    }
  }
  return out;
}

/**
 * The style-key problems of the surface and adaptation component blocks a
 * loaded theme carries. Astryx 0.7.17 _edit.mjs judgeBlock's reach into
 * onDark/onLight and each adaptation rule's value.
 */
export function themeSurfaceStyleKeyProblems(theme, statesOf) {
  const out = [];
  for (const [surface, key] of [['onDark', '__onDark'], ['onLight', '__onLight']]) {
    out.push(...componentStyleKeyProblems(theme?.[key]?.components, statesOf, `${surface}.components`));
    out.push(...componentBlockShapeProblems(theme?.[key]?.components, `${surface}.components`));
  }
  for (const rule of theme?.__adaptationRules ?? []) {
    out.push(...componentStyleKeyProblems(rule?.value?.components, statesOf, 'adaptations.components'));
    out.push(...componentBlockShapeProblems(rule?.value?.components, 'adaptations.components'));
  }
  return out;
}


/**
 * The problems in the values of an authored layer's own tokens map.
 * Astryx 0.7.17 _edit.mjs judge: a token value is text or, only for a
 * color, a [light, dark] pair of two texts; any other value is no text.
 * Design-token values are checked as the settings compiler checks them
 * (unknown variables, invalid math, type mismatches); a custom property of
 * the theme's own passes its value on, so only a var() that reads nothing
 * is refused there.
 * @param {Record<string, unknown>} tokens the layer's own tokens or localTokens map
 * @param {object} context
 * @param {string[]} context.knownTokens the design tokens Core knows
 * @param {Record<string, string>} context.tokenTypes editorTokenType per design token
 * @param {Record<string, string>} context.variableKinds number/length/time kinds per token
 * @param {Set<string>} context.reads custom properties set where the values are read
 * @param {object} context.validators {editorValueProblem, editorColorValueProblem, editorVariableProblem, isColorToken}
 * @param {string} context.file what names the file in a refusal
 * @param {string} [path] what names the map in a refusal
 */
export function sourceTokenValueProblems(tokens, context, path = 'tokens') {
  const out = [];
  if (!tokens || typeof tokens !== 'object') return out;
  const {knownTokens, tokenTypes, variableKinds, reads, validators, file} = context;
  const {editorValueProblem, editorColorValueProblem, editorVariableProblem} = validators;
  const known = new Set(knownTokens);
  const segments = path.split('.');
  const isColorToken = token => tokenTypes?.[token] === 'color';
  // Astryx 0.7.17 checkCycle, bounded to one authored map: a token that
  // reads itself through another token in the same scope has no value at
  // all. Cross-scope resolution (a part reading a whole-theme token) is
  // compile integration's business and is deliberately not guessed here.
  const references = new Map();
  for (const [k, raw] of Object.entries(tokens)) {
    if (typeof raw !== 'string') continue;
    references.set(k, [...raw.matchAll(new RegExp(VAR_READ.source, 'g'))].map(m => m[1]));
  }
  const cycleFrom = start => {
    const visit = (at, trail) => {
      for (const next of references.get(at) ?? []) {
        if (next === start) return [...trail, next];
        if (!references.has(next) || trail.includes(next)) continue;
        const found = visit(next, [...trail, next]);
        if (found) return found;
      }
      return null;
    };
    return visit(start, [start]);
  };
  const cycles = new Map();
  for (const k of references.keys()) {
    const cycle = cycleFrom(k);
    if (cycle) cycles.set(k, cycle.slice(1, -1));
  }
  for (const [k, raw] of Object.entries(tokens)) {
    if (raw === undefined || raw === null) continue;
    const custom = !known.has(k);
    if (Array.isArray(raw)) {
      if (raw.length !== 2 || raw.some(h => typeof h !== 'string')) {
        const halves = raw.filter(h => typeof h === 'string');
        out.push({
          path, key: k, segments,
          why: `a [light, dark] pair holds exactly two values in quotes, and this holds ${raw.length}; the build would write ${raw.length < 2 ? 'light-dark() with an undefined half' : 'the first two and drop the rest'}`,
        });
        continue;
      }
      if (custom) continue;
      if (!isColorToken(k)) {
        out.push({
          path, key: k, segments,
          why: `${file} gives ${k} a [light, dark] pair, but only colors differ by mode: the build would write light-dark(), which browsers take only for colors; give it one value`,
        });
        continue;
      }
      for (const [i, h] of raw.entries()) {
        const why = editorColorValueProblem(k, h, {token: true, tokenTypes, variableKinds, reads, normalizeInput: false});
        if (why) {
          out.push({path, key: k, segments, why: `its ${i === 0 ? 'light' : 'dark'} half: ${why}`});
          break;
        }
      }
      continue;
    }
    if (typeof raw !== 'string') {
      if (raw && typeof raw === 'object') {
        out.push({
          path, key: k, segments,
          why: `${file} gives ${k} an object (${describeEditorValue(raw)}); a token value is a CSS value in quotes, such as '8px' (only a color takes a [light, dark] pair).`,
        });
      } else {
        const finite = typeof raw === 'number' && Number.isFinite(raw);
        const example = finite ? tokenTypes?.[k] === 'size' || /^--(?:spacing|size|radius|border)/.test(k) ? `'${raw}px'` : `'${raw}'` : null;
        out.push({
          path, key: k, segments,
          why: `${file} gives ${k} the value ${describeEditorValue(raw)}, which is not text: a token value is a CSS value in quotes${example ? ` (such as ${example})` : ''}.`,
        });
      }
      continue;
    }
    if (custom) {
      // A custom property of the theme's own passes its value on to what
      // reads it: a var() in it that reads nothing gives that nothing.
      const why = editorVariableProblem(raw, Object.fromEntries(knownTokens.map(t => [t, ''])), {reads, dial: false});
      if (why) out.push({path, key: k, segments, why: `${k} passes its value on to what reads it: ${why}`});
      continue;
    }
    if (cycles.has(k)) {
      const through = cycles.get(k).filter(x => x !== k);
      out.push({
        path, key: k, segments,
        why: `${k} would read itself${through.length ? ` through ${through.join(' and ')}` : ''}, so it would have no value at all.`,
      });
      continue;
    }
    if (/^light-dark\(/i.test(raw) && !isColorToken(k)) {
      out.push({
        path, key: k, segments,
        why: `${file} gives ${k} a [light, dark] pair, but only colors differ by mode: the build would write light-dark(), which browsers take only for colors; give it one value`,
      });
      continue;
    }
    const color = isColorToken(k);
    const why = color
      ? editorColorValueProblem(k, raw, {token: true, tokenTypes, variableKinds, reads, normalizeInput: false})
      : editorValueProblem('token', k, raw, {variableKinds, tokenTypes, reads, normalizeInput: false});
    if (why) out.push({path, key: k, segments, why});
  }
  return out;
}

/** Properties whose value is one plain color. Astryx 0.7.17 _tables.mjs COLOR_PROPS. */
const COLOR_PROPERTIES = /^(?:color|background-color|border(?:-(?:top|right|bottom|left|block|inline))?-color|outline-color|fill|stroke|caret-color|text-decoration-color)$/;

/** Functions whose value the bounded grammar cannot read statically. */
const DEFERRED_FUNCTION = /\b(?:var|env|attr|calc|calc-size|min|max|clamp|round|mod|rem|abs|sign|hypot|pow|sqrt|log|exp|sin|cos|tan|asin|acos|atan|atan2|anchor-size)\(/i;
const CSS_WIDE_KEYWORD = /^(?:inherit|initial|unset|revert|revert-layer)$/;

/**
 * The problems in the property values of an authored layers' own component
 * blocks. Astryx 0.7.17 _edit.mjs judgeProperty and the custom-property arm
 * of judgeBlock's token(): a custom property in a part block is judged as a
 * token value (text or a [light, dark] pair; a var() that reads nothing is
 * refused); a CSS property's string is refused when a var() in it reads
 * nothing, when the text a var() of the theme's own page variable stands
 * for does not fit the property, or when the bounded property grammar
 * rejects it; a number stands only where the property takes a bare number;
 * any other value is no text. Only the properties the bounded grammar
 * covers give grammar verdicts; everything else passes, so no valid theme
 * is refused on a guess.
 * @param {Record<string, Record<string, any>>} components the authored layers' own components
 * @param {object} context
 * @param {string[]} context.knownTokens the design tokens Core knows
 * @param {Record<string, string>} context.tokenTypes editorTokenType per design token
 * @param {Record<string, string>} context.variableKinds number/length/time kinds per token
 * @param {Set<string>} context.reads custom properties the page scope sets (root tokens and localTokens)
 * @param {Map<string, string>} context.ownText the text the page gives each custom property it sets
 * @param {object} context.validators {editorValueProblem, editorColorValueProblem, editorVariableProblem, editorPropertyRule}
 * @param {string} context.file what names the file in a refusal
 * @param {string} [prefix]
 */
export function componentPropertyValueProblems(components, context, prefix = 'components') {
  const out = [];
  if (!components || typeof components !== 'object') return out;
  const tables = editorTargetTables();
  const {knownTokens, tokenTypes, variableKinds, reads, ownText, validators, file} = context;
  const {editorValueProblem, editorColorValueProblem, editorVariableProblem, editorPropertyRule} = validators;
  const designTokens = Object.fromEntries((knownTokens ?? []).map(token => [token, '']));
  const scanBlock = (part, node, path, segs, inherited, depth) => {
    if (!node || typeof node !== 'object' || depth > 12) return;
    // A var() on the part reads what the page scope sets, the variables
    // Core sets on the part component's own element, and the custom
    // properties the blocks around the value set (their own element's).
    const here = new Set(inherited);
    for (const key of Object.keys(node)) if (key.startsWith('--')) here.add(key);
    // A part block's custom properties are token values, judged as the
    // tokens map judges them (a pair only for a color, no other non-text).
    const customs = Object.fromEntries(Object.entries(node).filter(([key]) => key.startsWith('--')));
    if (Object.keys(customs).length) {
      const tokenContext = {knownTokens, tokenTypes, variableKinds, reads: here, validators, file};
      for (const problem of sourceTokenValueProblems(customs, tokenContext, path)) {
        out.push({...problem, segments: [...segs]});
      }
    }
    for (const [k, v] of Object.entries(node)) {
      if (v === undefined || v === null) continue;
      if (v && typeof v === 'object' && !Array.isArray(v) && !k.startsWith('--')) {
        scanBlock(part, v, `${path}[${JSON.stringify(k)}]`, [...segs, k], here, depth + 1);
        continue;
      }
      if (k.startsWith('--') || k.startsWith(':') || k.startsWith('@')) continue;
      const prop = k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
      if (prop.startsWith('-') || !tables.cssProperties.has(prop)) continue;
      const rule = editorPropertyRule?.(prop) ?? null;
      if (typeof v === 'number') {
        if (!Number.isFinite(v)) {
          out.push({
            path, key: k, segments: [...segs],
            why: `${file} gives ${prop} ${v}, a number no CSS value holds (a computed value gone wrong, such as a division by zero), which the build writes as it is and the browser drops: give a CSS value in quotes`,
          });
        } else if (rule && !rule[1](String(v))) {
          out.push({
            path, key: k, segments: [...segs],
            why: `${file} gives ${prop} the number ${v}, which the build writes as it is (${prop}: ${v}) and ${prop} does not take, so the browser drops it; write it with a unit, such as '${v}px'`,
          });
        }
        continue;
      }
      if (typeof v !== 'string') {
        out.push({
          path, key: k, segments: [...segs],
          why: `${file} gives ${prop} the value ${describeEditorValue(v)}, which is not text: a part's property is a CSS value in quotes, such as '4px'`,
        });
        continue;
      }
      // A var() that reads nothing, wherever the value is read.
      const unresolved = editorVariableProblem(v, designTokens, {reads: here, dial: false});
      if (unresolved) {
        out.push({path, key: k, segments: [...segs], why: unresolved});
        continue;
      }
      // A var() of a custom property the theme's own page sets reads the
      // text it gives: the property must take that text there. Checked only
      // when the text is plain (no var/calc of its own, no CSS-wide
      // keyword) and the property's grammar is in the bounded table, so no
      // value a browser would take is refused on a partial reading.
      if (rule && ownText?.size) {
        // Substitute every page variable the value reads whole; a var() left
        // over (a design token or a variable the page does not write) keeps
        // the check unverifiable, and a part that fits its property alone is
        // never blamed for what only the combination breaks — the bounded
        // grammar reads plain texts, so both stay silent rather than guess.
        const loneVar = /var\(\s*(--(?:[\w-]|[^\x00-\x7F])+)\s*\)/gi;
        const matches = [...v.matchAll(loneVar)];
        const known = matches.filter(m => ownText.has(m[1]));
        if (known.length) {
          const fully = v.replace(loneVar, (m, name) => ownText.has(name) ? ownText.get(name) : m).trim().toLowerCase();
          const plain = text => !DEFERRED_FUNCTION.test(text) && !CSS_WIDE_KEYWORD.test(text);
          if (!DEFERRED_FUNCTION.test(fully) && !CSS_WIDE_KEYWORD.test(fully) && !rule[1](fully)) {
            const bad = known.find(m => {
              const text = ownText.get(m[1]).trim().toLowerCase();
              return plain(text) && !rule[1](text);
            });
            if (bad) {
              out.push({
                path, key: k, segments: [...segs],
                why: `${prop} does not take ${JSON.stringify(ownText.get(bad[1]))}, which ${bad[1]} holds (${file} sets it), so the browser would drop it`,
              });
              continue;
            }
          }
        }
      }
      const color = COLOR_PROPERTIES.test(prop);
      const why = color
        ? editorColorValueProblem(k, v, {token: false, tokenTypes, variableKinds, reads: here, normalizeInput: false})
        : editorValueProblem('property', k, v, {variableKinds, tokenTypes, reads: here, normalizeInput: false});
      if (why) out.push({path, key: k, segments: [...segs], why});
    }
  };
  const base = prefix.split('.');
  for (const [part, rules] of Object.entries(components)) {
    if (!rules || typeof rules !== 'object') continue;
    // The variables Core sets on this part component's own element read in
    // its blocks; anywhere else they are not set.
    const component = tables.keyComponent.get(part);
    const elementVars = new Set(
      tables.vars.filter(x => x.component === component && tables.elementVars.has(x.name)).map(x => x.name),
    );
    const scope = new Set([...(reads ?? []), ...elementVars]);
    for (const [styleKey, block] of Object.entries(rules)) {
      if (!block || typeof block !== 'object' || Array.isArray(block)) continue;
      scanBlock(part, block, `${prefix}.${part}.${styleKey}`, [...base, part, styleKey], scope, 1);
    }
  }
  return out;
}
