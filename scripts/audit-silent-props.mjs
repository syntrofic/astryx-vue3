#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file audit-silent-props.mjs
 * @input packages/core/src/components/<Name>/ 的 *.types.ts / *.vue / 实现 .ts
 *        + .reference/node_modules/@astryxdesign/core/src/<Name>/（官方源码）
 *        + docs/parity/<Name>.md 与组件 README（TEMP-PENDING 登记）
 * @output docs/silent-props.md（静默 prop 缺口审计报告；console 摘要）
 * @position 审计工具（Wave 15「声明了但没实现」专项）。只读源码，不改组件。
 *
 * 判定口径（详见 docs/silent-props.md §1）：
 *   A. 完全未被消费：defineProps 接受（运行时可传），但组件目录的实现代码里
 *      没有任何读取证据（props.x / props['x'] / toRef / 解构 / 模板表达式 / v-bind=props）。
 *   B. 只在类型里出现、运行时不读：*.types.ts 里声明了 interface XxxProps，
 *      但该接口从未进入任何 .vue 的 defineProps（含 extends 链）→ 运行时不接受。
 *   C. 接受了但降级：有读取证据，但该 prop 命中组件 README / parity 文档里的
 *      TEMP-PENDING 登记（可能只实现了一部分语义）。
 *
 * 证据来源：
 *   - 运行时 prop 名单：vue/compiler-sfc 的 compileScript（inlineTemplate: true）生成
 *     的 `props: {...}`，因此 extends / Omit / 交叉类型都会被解析（与真实运行时一致）。
 *   - 脚本读取：TypeScript AST（跳过类型节点 / import / 声明名 / 属性键），识别
 *     `props.x`、`props['x']`、`toRef(props,'x')`、`const {x} = props`、`toRefs(props)`、
 *     `{...props}`（整对象透传）。
 *   - 模板读取：vue/compiler-sfc 的模板 AST（directive exp / interpolation），
 *     逐表达式用 TS AST 收集引用（含模板里的 `props['x']`）。
 *   - 官方核对：对每个可疑 prop，在官方 src/<Name>/*.tsx 里用同一套 AST 引用检测，
 *     区分「官方真的实现」「官方也 no-op」「官方没有该 prop」。
 *   - 降级登记：README / parity 文档的 TEMP-PENDING 行与「TEMP-PENDING / 未覆盖」小节，
 *     命中 prop 名时抽取 G# / W10-A## 编号。
 *
 * 用法：node scripts/audit-silent-props.mjs [--verbose] [--no-md]
 */

import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const {parse: parseSFC, compileScript} = require('vue/compiler-sfc');

const ROOT = path.resolve(import.meta.dirname, '..');
const COMPONENTS_DIR = path.join(ROOT, 'packages/core/src/components');
const OFFICIAL_SRC = path.join(ROOT, '.reference/node_modules/@astryxdesign/core/src');
const DOCS_PARITY = path.join(ROOT, 'docs/parity');
const OUT_FILE = path.join(ROOT, 'docs/silent-props.md');
const VERBOSE = process.argv.includes('--verbose');
const WRITE_MD = !process.argv.includes('--no-md');

const SKIP_DIRS = new Set(['node_modules', 'tests', '__tests__', 'fixtures', 'assets']);

// ---------------------------------------------------------------------------
// 1. 通用工具
// ---------------------------------------------------------------------------
function walk(dir, predicate = () => true, out = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, {withFileTypes: true});
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, predicate, out);
    else if (predicate(full)) out.push(full);
  }
  return out;
}

function read(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}

function rel(p) {
  return path.relative(ROOT, p).split(path.sep).join('/');
}

const sfcFs = {
  fileExists(file) {
    try {
      return fs.statSync(file).isFile();
    } catch {
      return false;
    }
  },
  readFile(file) {
    try {
      return fs.readFileSync(file, 'utf8');
    } catch {
      return undefined;
    }
  },
};

function toId(file) {
  return 'audit-' + Buffer.from(rel(file)).toString('base64url').slice(0, 12);
}

// ---------------------------------------------------------------------------
// 2. TypeScript AST：引用 / props 读取证据
// ---------------------------------------------------------------------------
const RESERVED = new Set([
  'true', 'false', 'null', 'undefined', 'this', 'super', 'new', 'typeof', 'void',
  'in', 'of', 'instanceof', 'delete', 'function', 'return', 'if', 'else', 'for',
  'while', 'do', 'switch', 'case', 'break', 'continue', 'try', 'catch', 'finally',
  'throw', 'const', 'let', 'var', 'class', 'extends', 'implements', 'interface',
  'type', 'enum', 'import', 'export', 'as', 'from', 'default', 'async', 'await',
  'yield', 'static', 'public', 'private', 'protected', 'readonly', 'declare',
  'abstract', 'keyof', 'infer', 'is', 'asserts', 'satisfies', 'never', 'unknown',
  'any', 'string', 'number', 'boolean', 'object', 'symbol', 'bigint',
]);

function isTypeNodeKind(node) {
  try {
    return ts.isTypeNode(node);
  } catch {
    return false;
  }
}

/** 判断 Identifier 是否处在「读取引用」位置（跳过声明名 / 属性键 / import 等）。 */
function isReferenceIdentifier(node, parent) {
  if (!parent) return false;
  if (ts.isPropertyAccessExpression(parent)) return parent.expression === node;
  if (ts.isElementAccessExpression(parent)) {
    return parent.expression === node || parent.argumentExpression === node;
  }
  if (ts.isPropertyAssignment(parent)) return parent.initializer === node;
  if (ts.isShorthandPropertyAssignment(parent)) return parent.name === node;
  if (ts.isVariableDeclaration(parent)) return parent.initializer === node;
  if (ts.isBindingElement(parent)) return parent.initializer === node;
  if (ts.isParameter(parent)) return parent.initializer === node;
  if (ts.isFunctionDeclaration(parent) || ts.isFunctionExpression(parent) || ts.isClassDeclaration(parent) || ts.isClassExpression(parent)) {
    return parent.name !== node;
  }
  if (ts.isMethodDeclaration(parent) || ts.isPropertyDeclaration(parent) || ts.isGetAccessorDeclaration(parent) || ts.isSetAccessorDeclaration(parent) || ts.isMethodSignature(parent) || ts.isPropertySignature(parent)) {
    return parent.name !== node && parent.initializer === node;
  }
  if (ts.isImportSpecifier(parent) || ts.isImportClause(parent) || ts.isNamespaceImport(parent) || ts.isExportSpecifier(parent)) return false;
  if (ts.isLabeledStatement(parent) || ts.isBreakOrContinueStatement(parent)) return false;
  if (ts.isQualifiedName(parent)) return false;
  if (ts.isEnumMember(parent)) return parent.name !== node;
  if (ts.isJsxAttribute(parent)) return parent.initializer === node;
  if (ts.isJsxExpression(parent)) return parent.expression === node;
  return true;
}

function isDestructureFromProps(initializer, propsRoots, tsApi = ts) {
  if (!initializer) return false;
  if (tsApi.isIdentifier(initializer) && propsRoots.has(initializer.text)) return true;
  if (tsApi.isCallExpression(initializer)) {
    const callee = initializer.expression;
    const name = tsApi.isIdentifier(callee) ? callee.text : null;
    if (name === 'toRefs' || name === 'reactive' || name === 'readonly' || name === 'shallowReactive') {
      const first = initializer.arguments[0];
      return !!first && tsApi.isIdentifier(first) && propsRoots.has(first.text);
    }
  }
  return false;
}

function containsDefineProps(node) {
  let found = false;
  const visit = (n) => {
    if (found) return;
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'defineProps') {
      found = true;
      return;
    }
    ts.forEachChild(n, visit);
  };
  visit(node);
  return found;
}

function unwrapExpression(node) {
  while (node && (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) ||
    ts.isTypeAssertionExpression(node) || ts.isSatisfiesExpression(node) || ts.isNonNullExpression(node))) {
    node = node.expression;
  }
  return node;
}

/**
 * 收集一份 TS/TSX 源码里的「prop 读取证据」。
 * @returns {{explicit: Map<string, number[]>, destructured: Map<string, {local: string, line: number}>,
 *            refs: Map<string, number[]>, genericSpread: boolean, wholePropsPassed: boolean,
 *            propsRoots: Set<string>, declaredNames: Set<string>}}
 */
function collectEvidence(source, filename, {tsx = false, propsRoots = null} = {}) {
  const kind = tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, kind);
  const roots = new Set(propsRoots ?? ['props']);
  const lines = source.split('\n');

  // pass 1：找 defineProps 结果变量名（`const props = withDefaults(defineProps<...>())`）
  const visitRoots = (node) => {
    if (isTypeNodeKind(node)) return;
    if (ts.isVariableDeclaration(node) && node.initializer && containsDefineProps(node.initializer) && ts.isIdentifier(node.name)) {
      roots.add(node.name.text);
    }
    ts.forEachChild(node, visitRoots);
  };
  visitRoots(sf);

  const out = {
    explicit: new Map(),
    destructured: new Map(),
    refs: new Map(),
    genericSpread: false,
    restPassthrough: false,
    restNames: new Set(),
    wholePropsPassed: false,
    genericLine: null,
    propsRoots: roots,
    declaredNames: new Set(),
  };
  const add = (map, key, line) => {
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(line);
  };
  const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
  const isPropsRoot = (node) => {
    const expression = unwrapExpression(node);
    return expression && ts.isIdentifier(expression) && roots.has(expression.text);
  };

  const visit = (node, parent) => {
    if (!node) return;
    if (isTypeNodeKind(node)) return;
    if (ts.isImportDeclaration(node) || ts.isImportEqualsDeclaration(node) || ts.isExportDeclaration(node) || ts.isExportSpecifier(node)) return;

    if (ts.isPropertyAccessExpression(node) && isPropsRoot(node.expression)) {
      if (!ts.isPrivateIdentifier(node.name)) add(out.explicit, node.name.text, lineOf(node));
    }
    if (ts.isElementAccessExpression(node) && isPropsRoot(node.expression)) {
      const arg = unwrapExpression(node.argumentExpression);
      if (arg && (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg))) {
        add(out.explicit, arg.text, lineOf(node));
      }
    }
    if (ts.isCallExpression(node)) {
      if (ts.isIdentifier(node.expression)) {
        const callee = node.expression.text;
        if (callee === 'toRef') {
          const obj = node.arguments[0];
          const key = node.arguments[1];
          if (obj && ts.isIdentifier(obj) && roots.has(obj.text) && key && ts.isStringLiteral(key)) {
            add(out.explicit, key.text, lineOf(node));
          }
        }
      }
      // 整对象传给 helper（`useXxx(props)` / `render(props)`）→ 无法逐 prop 判定
      for (const arg of node.arguments) {
        if (ts.isIdentifier(arg) && roots.has(arg.text)) {
          out.wholePropsPassed = true;
          out.genericLine = out.genericLine ?? lineOf(arg);
        }
      }
    }
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isObjectBindingPattern(node.name) && isDestructureFromProps(node.initializer, roots)) {
      for (const el of node.name.elements) {
        if (ts.isBindingElement(el)) {
          if (el.dotDotDotToken && ts.isIdentifier(el.name)) {
            out.restNames.add(el.name.text);
            continue;
          }
          const propKey = el.propertyName;
          const key = propKey && (ts.isIdentifier(propKey) || ts.isStringLiteral(propKey)) ? propKey.text : ts.isIdentifier(el.name) ? el.name.text : null;
          const local = ts.isIdentifier(el.name) ? el.name.text : null;
          if (key) {
            out.destructured.set(key, {local: local ?? key, line: lineOf(el)});
            add(out.explicit, key, lineOf(el));
          }
        }
      }
    }
    // 对象字面量 spread 是 SpreadAssignment（不是 SpreadElement）；TSX 里是 JsxSpreadAttribute
    if (ts.isSpreadElement(node) || ts.isSpreadAssignment(node) || ts.isJsxSpreadAttribute(node)) {
      const expr = node.expression;
      if (ts.isIdentifier(expr) && (roots.has(expr.text) || out.restNames.has(expr.text))) {
        out.genericSpread = true;
        out.genericLine = out.genericLine ?? lineOf(node);
      }
    }

    if (ts.isIdentifier(node) && isReferenceIdentifier(node, parent)) {
      add(out.refs, node.text, lineOf(node));
    }

    ts.forEachChild(node, (child) => visit(child, node));
  };
  visit(sf, null);
  // `const {icon: _icon, ...rest} = props` 且 rest 被引用（常见：return rest / 再 spread 给子组件）
  for (const name of out.restNames) {
    if (out.refs.has(name) || out.genericSpread) out.restPassthrough = true;
  }
  return out;
}

/** 模板表达式：解析成 `const __e = (expr)` 后复用 collectEvidence。 */
function collectExpressionEvidence(expr, filename) {
  const trimmed = String(expr ?? '').trim();
  if (!trimmed) return {refs: new Map(), explicit: new Map(), propsRoots: new Set(['props'])};
  const source = `const __expr = (${trimmed});`;
  const sf = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const hasSyntaxError = (sf.parseDiagnostics ?? []).length > 0;
  if (!hasSyntaxError) {
    const ev = collectEvidence(source, filename, {propsRoots: ['props']});
    ev.refs.delete('__expr');
    return ev;
  }
  // 兜底：去字符串 / 注释后抓标识符
  const cleaned = trimmed
    .replace(/'[^']*'/g, "''")
    .replace(/"[^"]*"/g, '""')
    .replace(/`[^`]*`/g, '``')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/.*$/gm, ' ');
  const refs = new Map();
  for (const m of cleaned.matchAll(/[A-Za-z_$][\w$]*/g)) {
    if (!RESERVED.has(m[0])) refs.set(m[0], new Set([1]));
  }
  return {refs, explicit: new Map(), propsRoots: new Set(['props'])};
}

// ---------------------------------------------------------------------------
// 3. 运行时 props：从 compileScript 产物里提取
// ---------------------------------------------------------------------------
function extractRuntimeProps(compiledContent, filename) {
  const sf = ts.createSourceFile(filename + '.compiled.ts', compiledContent, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const props = new Map();
  let found = false;
  const visit = (node) => {
    if (found) return;
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === '_defineComponent') {
      const arg = node.arguments[0];
      if (arg && ts.isObjectLiteralExpression(arg)) {
        for (const prop of arg.properties) {
          if (ts.isPropertyAssignment(prop) && ((ts.isIdentifier(prop.name) && prop.name.text === 'props') || (ts.isStringLiteral(prop.name) && prop.name.text === 'props'))) {
            found = true;
            const value = prop.initializer;
            if (ts.isObjectLiteralExpression(value)) {
              for (const key of value.properties) {
                if (ts.isPropertyAssignment(key) || ts.isShorthandPropertyAssignment(key) || ts.isMethodDeclaration(key)) {
                  const name = ts.isIdentifier(key.name) || ts.isStringLiteral(key.name) ? key.name.text : null;
                  if (name) props.set(name, {defaultText: defaultOf(key)});
                }
              }
            } else if (ts.isArrayLiteralExpression(value)) {
              for (const el of value.elements) {
                if (ts.isStringLiteral(el)) props.set(el.text, {defaultText: null});
              }
            }
            return;
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found ? props : null;
}

/** 从 compileScript 产物里提取 emits 名单（字符串数组 / 对象键两种形态）。 */
function extractEmits(compiledContent) {
  const sf = ts.createSourceFile('emits.ts', compiledContent, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const emits = new Set();
  let found = false;
  const visit = (node) => {
    if (found) return;
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === '_defineComponent') {
      const arg = node.arguments[0];
      if (arg && ts.isObjectLiteralExpression(arg)) {
        for (const prop of arg.properties) {
          const isEmits = (ts.isPropertyAssignment(prop) && ((ts.isIdentifier(prop.name) && prop.name.text === 'emits') || (ts.isStringLiteral(prop.name) && prop.name.text === 'emits')));
          if (!isEmits) continue;
          found = true;
          const value = prop.initializer;
          if (ts.isArrayLiteralExpression(value)) {
            for (const el of value.elements) if (ts.isStringLiteral(el)) emits.add(el.text);
          } else if (ts.isObjectLiteralExpression(value)) {
            for (const key of value.properties) {
              if (key.name && (ts.isIdentifier(key.name) || ts.isStringLiteral(key.name))) emits.add(key.name.text);
            }
          }
          return;
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return emits;
}

const normEvent = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

/** 官方 React 回调 prop（onX）在 Vue 侧通常由 `emit('x')` 激发（emit 会命中 vnode props 上的 onX）。 */
function emitMatchesProp(propName, emits) {
  if (!/^on[A-Z]/.test(propName) || !emits || emits.size === 0) return null;
  const raw = propName.slice(2);
  const target = normEvent(raw);
  for (const event of emits) {
    if (event.startsWith('update:')) {
      if (normEvent(event.slice(7)) === target) return event;
    } else if (normEvent(event) === target) {
      return event;
    }
  }
  return null;
}

function defaultOf(propNode) {
  if (!ts.isPropertyAssignment(propNode)) return null;
  const init = propNode.initializer;
  if (!ts.isObjectLiteralExpression(init)) return null;
  for (const p of init.properties) {
    if (ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === 'default') {
      return p.initializer.getText();
    }
  }
  return null;
}

/** 兜底：compileScript 失败时，从脚本源码里找 defineProps 的类型参数并收集成员。 */
function fallbackRuntimeProps(descriptor) {
  const props = new Map();
  const contents = [descriptor.script?.content ?? '', descriptor.scriptSetup?.content ?? ''].join('\n');
  const sf = ts.createSourceFile('fallback.ts', contents, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const typeRefs = [];
  const visit = (node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'defineProps') {
      const typeArg = node.typeArguments?.[0];
      if (typeArg) typeRefs.push(typeArg);
      const arg0 = node.arguments[0];
      if (arg0 && ts.isObjectLiteralExpression(arg0)) {
        for (const p of arg0.properties) {
          const name = p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : null;
          if (name) props.set(name, {defaultText: null});
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  // 同名 interface / type 字面量成员
  const members = new Map();
  const visitDecl = (node) => {
    if (ts.isInterfaceDeclaration(node)) members.set(node.name.text, node);
    if (ts.isTypeAliasDeclaration(node)) members.set(node.name.text, node);
    ts.forEachChild(node, visitDecl);
  };
  visitDecl(sf);
  const addType = (typeNode, depth = 0) => {
    if (!typeNode || depth > 6) return;
    if (ts.isTypeReferenceNode(typeNode) && ts.isIdentifier(typeNode.typeName)) {
      const decl = members.get(typeNode.typeName.text);
      if (decl && ts.isInterfaceDeclaration(decl)) {
        for (const m of decl.members) {
          if (ts.isPropertySignature(m) && m.name && (ts.isIdentifier(m.name) || ts.isStringLiteral(m.name))) props.set(m.name.text, {defaultText: null});
        }
        for (const h of decl.heritageClauses ?? []) for (const t of h.types) addType(t, depth + 1);
      }
    } else if (ts.isTypeLiteralNode(typeNode)) {
      for (const m of typeNode.members) {
        if (ts.isPropertySignature(m) && m.name && (ts.isIdentifier(m.name) || ts.isStringLiteral(m.name))) props.set(m.name.text, {defaultText: null});
      }
    } else if (ts.isIntersectionTypeNode(typeNode)) {
      for (const t of typeNode.types) addType(t, depth + 1);
    }
  };
  for (const t of typeRefs) addType(t);
  return props;
}

// ---------------------------------------------------------------------------
// 4. 单个 .vue 分析
// ---------------------------------------------------------------------------
function templateExpressions(templateAst) {
  const exprs = [];
  const generic = [];
  let defaultSlot = false;
  const visit = (node) => {
    if (!node) return;
    // ELEMENT
    if (node.type === 1) {
      if (node.tag === 'slot') {
        const staticName = node.props.find(prop => prop.type === 6 && prop.name === 'name');
        const dynamicName = node.props.some(prop => prop.type === 7 && prop.name === 'bind' &&
          (!prop.arg || !prop.arg.isStatic || prop.arg.content === 'name'));
        defaultSlot ||= !dynamicName && (!staticName || staticName.value?.content === 'default');
      }
      for (const prop of node.props ?? []) {
        if (prop.type === 7) {
          // DIRECTIVE
          const dirName = prop.name;
          if (dirName === 'slot') continue; // v-slot / # 声明插槽作用域变量
          const exp = prop.exp?.content ?? '';
          if (dirName === 'for') {
            const m = exp.match(/^\s*(?:\([^)]*\)|[\w$]+)\s+(?:in|of)\s+([\s\S]+)$/);
            if (m) exprs.push(m[1]);
            continue;
          }
          if (dirName === 'bind' && !prop.arg) {
            // v-bind="obj"
            const trimmed = exp.trim();
            if (trimmed === 'props' || trimmed === '$props') generic.push(trimmed);
            else exprs.push(exp);
            continue;
          }
          exprs.push(exp);
        } else if (prop.type === 6 && prop.name === 'class') {
          // 静态 class 不引用 setup 绑定
        }
      }
    } else if (node.type === 5) {
      // INTERPOLATION
      exprs.push(node.content?.content ?? '');
    }
    for (const child of node.children ?? []) visit(child);
    if (node.branches) for (const b of node.branches) visit(b);
  };
  visit(templateAst);
  return {exprs: exprs.filter((e) => String(e).trim()), generic, defaultSlot};
}

function analyzeVueFile(file, dirName) {
  const source = read(file);
  const {descriptor, errors} = parseSFC(source, {filename: file});
  if (!descriptor.scriptSetup && !descriptor.script) return null;

  // ⚠️ 必须在 compileScript 之前采集模板表达式：compileScript({inlineTemplate:true})
  // 会就地改写 descriptor.template.ast 的表达式（`label` → `__props.label`），
  // 改写后的 AST 只覆盖部分指令，不能作为「模板是否引用某 prop」的依据。
  const templateAst = descriptor.template?.ast;
  const templateExprs = templateAst ? templateExpressions(templateAst) : {exprs: [], generic: [], defaultSlot: false};

  let compiled = null;
  let compileError = null;
  try {
    compiled = compileScript(descriptor, {id: toId(file), inlineTemplate: true, fs: sfcFs});
  } catch (error) {
    compileError = error.message.split('\n')[0];
  }

  let runtimeProps = compiled ? extractRuntimeProps(compiled.content, file) : null;
  if (!runtimeProps) runtimeProps = fallbackRuntimeProps(descriptor);
  const emits = compiled ? extractEmits(compiled.content) : new Set();

  // ---- 脚本证据 ----
  const scriptParts = [descriptor.script?.content ?? '', descriptor.scriptSetup?.content ?? ''];
  const scriptSource = scriptParts.join('\n');
  const scriptEv = collectEvidence(scriptSource, file.replace(/\.vue$/, '.script.ts'));

  // ---- 模板证据（使用 compileScript 之前的原始表达式）----
  const templateEv = {
    refs: new Map(),
    explicit: new Map(),
    generic: false,
    genericLine: null,
  };
  if (templateExprs.generic.length > 0) {
    templateEv.generic = true;
    templateEv.genericLine = templateExprs.generic[0];
  }
  for (const expr of templateExprs.exprs) {
    const ev = collectExpressionEvidence(expr, file.replace(/\.vue$/, '.template.ts'));
    for (const [key, lines] of ev.refs) {
      if (!templateEv.refs.has(key)) templateEv.refs.set(key, new Set());
      for (const l of lines) templateEv.refs.get(key).add(l);
    }
    for (const [key, lines] of ev.explicit) {
      if (!templateEv.explicit.has(key)) templateEv.explicit.set(key, new Set());
      for (const l of lines) templateEv.explicit.get(key).add(l);
    }
  }

  const props = [];
  const accepted = new Set();
  for (const [name, meta] of runtimeProps ?? []) {
    accepted.add(name);
    const explicitLines = new Set([...(scriptEv.explicit.get(name) ?? []), ...(templateEv.explicit.get(name) ?? [])]);
    const templateLines = templateEv.refs.get(name) ?? new Set();
    const destructured = scriptEv.destructured.get(name) ?? null;
    const eventChannel = emitMatchesProp(name, emits);
    const defaultSlot = name === 'children' && templateExprs.defaultSlot;
    const genericSpread = scriptEv.genericSpread || scriptEv.restPassthrough || templateEv.generic;
    const direct = explicitLines.size > 0 || !!destructured || templateLines.size > 0 || !!eventChannel || defaultSlot;
    const passthroughOnly = !direct && (genericSpread || scriptEv.wholePropsPassed);
    const consumed = direct || passthroughOnly;
    props.push({
      name,
      file,
      dirName,
      defaultValue: meta?.defaultText ?? null,
      consumed: !!consumed,
      passthroughOnly,
      evidence: {
        explicit: explicitLines.size,
        template: templateLines.size,
        destructured: destructured != null,
        eventChannel,
        defaultSlot,
        genericSpread,
        restPassthrough: scriptEv.restPassthrough,
        wholePropsPassed: scriptEv.wholePropsPassed,
      },
      detail: {
        explicitLines: [...explicitLines].slice(0, 6),
        templateLines: [...templateLines].slice(0, 6),
        destructuredLine: destructured?.line ?? null,
      },
    });
  }

  return {
    file,
    dirName,
    descriptor,
    compileError,
    accepted,
    props,
    genericPassThrough: scriptEv.genericSpread || scriptEv.restPassthrough || templateEv.generic,
    wholePropsPassed: scriptEv.wholePropsPassed,
    emits: [...emits],
    definePropsTypes: [...definePropsTypeNames(descriptor)],
    scriptRefs: scriptEv.refs,
  };
}

/** 从 defineProps 的直接类型及组合类型中提取组件参数契约。 */
function definePropsTypeNames(descriptor) {
  const contents = [descriptor.script?.content ?? '', descriptor.scriptSetup?.content ?? ''].join('\n');
  const sf = ts.createSourceFile('dp.ts', contents, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const names = new Set();
  const addType = (type) => {
    if (ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName)) {
      names.add(type.typeName.text);
    } else if (ts.isParenthesizedTypeNode(type)) {
      addType(type.type);
    } else if (ts.isIntersectionTypeNode(type) || ts.isUnionTypeNode(type)) {
      for (const member of type.types) addType(member);
    }
  };
  const visit = (node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'defineProps') {
      const typeArg = node.typeArguments?.[0];
      if (typeArg) addType(typeArg);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return names;
}

// ---------------------------------------------------------------------------
// 5. 类型面：*.types.ts 的 *Props 接口与「是否进入 defineProps」
// ---------------------------------------------------------------------------
function typeDeclarations(dirFiles) {
  const declarations = new Map(); // name -> {file, kind, members:[{name,line}], heritage:[name], startLine}
  const references = []; // {name, file} 引用位置（非声明）
  for (const file of dirFiles.filter((f) => f.endsWith('.ts'))) {
    const source = read(file);
    if (!source) continue;
    const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const visit = (node) => {
      if (ts.isInterfaceDeclaration(node)) {
        const members = [];
        for (const m of node.members) {
          if (ts.isPropertySignature(m) && m.name && (ts.isIdentifier(m.name) || ts.isStringLiteral(m.name))) {
            members.push({name: m.name.text, line: sf.getLineAndCharacterOfPosition(m.getStart(sf)).line + 1});
          }
        }
        const heritage = [];
        for (const h of node.heritageClauses ?? []) {
          for (const t of h.types) {
            if (ts.isIdentifier(t.expression)) heritage.push(t.expression.text);
            else if (ts.isPropertyAccessExpression(t.expression) && ts.isIdentifier(t.expression.name)) heritage.push(t.expression.name.text);
          }
        }
        if (node.name.text.endsWith('Props')) {
          declarations.set(node.name.text, {file, kind: 'interface', members, heritage, line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1, exported: hasExport(node)});
        }
      } else if (ts.isTypeAliasDeclaration(node) && node.name.text.endsWith('Props')) {
        const members = [];
        const collectMembers = (tn) => {
          if (ts.isTypeLiteralNode(tn)) {
            for (const m of tn.members) {
              if (ts.isPropertySignature(m) && m.name && (ts.isIdentifier(m.name) || ts.isStringLiteral(m.name))) {
                members.push({name: m.name.text, line: sf.getLineAndCharacterOfPosition(m.getStart(sf)).line + 1});
              }
            }
          } else if (ts.isIntersectionTypeNode(tn)) {
            for (const t of tn.types) collectMembers(t);
          }
        };
        collectMembers(node.type);
        declarations.set(node.name.text, {file, kind: 'type', members, heritage: [], line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1, exported: hasExport(node)});
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }
  return declarations;
}

function hasExport(node) {
  return !!(node.modifiers ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
}

// ---------------------------------------------------------------------------
// 6. 官方源码核对
// ---------------------------------------------------------------------------
const officialCache = new Map();

function officialFilesFor(dirName, vueStem) {
  const officialDir = dirName === 'InternationalizationProvider' ? 'i18n' : dirName;
  const dir = path.join(OFFICIAL_SRC, officialDir);
  if (!fs.existsSync(dir)) return [];
  const files = walk(dir, (f) => /\.(tsx|ts)$/.test(f) && !/\.(doc|sampling)\./.test(f) && !/\.(test|spec)\./.test(f));
  const exact = files.filter(file => path.basename(file, path.extname(file)) === vueStem);
  return exact.length ? exact : files;
}

function analyzeOfficialUsage(dirName, propName, vueStem) {
  const key = `${dirName}::${vueStem}::${propName}`;
  if (officialCache.has(key)) return officialCache.get(key);
  const files = officialFilesFor(dirName, vueStem);
  const result = {
    status: 'official-absent',
    files: [],
    declaredIn: [],
    readIn: [],
    destructureOnly: false,
    passthrough: false,
  };
  if (files.length === 0) {
    officialCache.set(key, result);
    return result;
  }
  for (const file of files) {
    const source = read(file);
    if (!source) continue;
    const isTsx = file.endsWith('.tsx');
    const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, isTsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const lines = source.split('\n');
    const usage = collectEvidence(source, file, {tsx: isTsx, propsRoots: ['props']});
    if (usage.genericSpread || usage.restPassthrough) result.passthrough = true;
    // 声明位置：interface / type 成员
    const declaredLines = [];
    const visitDecl = (node) => {
      if (ts.isPropertySignature(node)) {
        const name = ts.isIdentifier(node.name) || ts.isStringLiteral(node.name) ? node.name.text : null;
        if (name === propName) declaredLines.push(sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1);
      }
      ts.forEachChild(node, visitDecl);
    };
    visitDecl(sf);
    // 函数参数 / 变量解构（官方实现风格）
    const destructures = [];
    const visitDestructure = (node) => {
      if (ts.isParameter(node) && ts.isObjectBindingPattern(node.name)) {
        for (const el of node.name.elements) {
          if (ts.isBindingElement(el)) {
            const pn = el.propertyName;
            const keyName = pn && (ts.isIdentifier(pn) || ts.isStringLiteral(pn)) ? pn.text : ts.isIdentifier(el.name) ? el.name.text : null;
            const localName = ts.isIdentifier(el.name) ? el.name.text : null;
            if (keyName === propName) destructures.push({line: sf.getLineAndCharacterOfPosition(el.getStart(sf)).line + 1, local: localName});
          }
        }
      } else if (ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name)) {
        for (const el of node.name.elements) {
          if (ts.isBindingElement(el)) {
            const pn = el.propertyName;
            const keyName = pn && (ts.isIdentifier(pn) || ts.isStringLiteral(pn)) ? pn.text : ts.isIdentifier(el.name) ? el.name.text : null;
            const localName = ts.isIdentifier(el.name) ? el.name.text : null;
            if (keyName === propName) destructures.push({line: sf.getLineAndCharacterOfPosition(el.getStart(sf)).line + 1, local: localName});
          }
        }
      }
      ts.forEachChild(node, visitDestructure);
    };
    visitDestructure(sf);

    const refLines = [];
    for (const [name, lns] of usage.refs) {
      if (name === propName) refLines.push(...lns);
    }
    for (const d of destructures) {
      if (d.local && usage.refs.has(d.local)) refLines.push(...usage.refs.get(d.local));
    }
    const explicitLines = [...(usage.explicit.get(propName) ?? [])];
    const allRead = [...new Set([...refLines, ...explicitLines])].sort((a, b) => a - b);
    if (declaredLines.length) result.declaredIn.push({file, lines: declaredLines});
    if (allRead.length) {
      result.readIn.push({file, lines: allRead.slice(0, 8), snippets: allRead.slice(0, 3).map((l) => (lines[l - 1] ?? '').trim().slice(0, 160))});
    } else if (destructures.length) {
      result.destructureOnly = true;
      result.readIn.push({file, lines: destructures.map((d) => d.line), destructuredOnly: true, snippets: destructures.slice(0, 2).map((d) => (lines[d.line - 1] ?? '').trim().slice(0, 160))});
    }
  }
  if (result.readIn.some((r) => !r.destructuredOnly)) result.status = 'implemented';
  else if (result.destructureOnly) result.status = 'destructured-noop';
  else if (result.passthrough) result.status = 'passthrough';
  else if (result.declaredIn.length) result.status = 'declared-noop';
  officialCache.set(key, result);
  return result;
}

// ---------------------------------------------------------------------------
// 7. TEMP-PENDING 登记
// ---------------------------------------------------------------------------
// 常见英文/属性词：TEMP-PENDING 段落里的普通散文会命中它们，不能当作「该 prop 被登记」。
const COMMON_PROP_WORDS = new Set([
  'style', 'size', 'type', 'name', 'value', 'label', 'title', 'width', 'height', 'color', 'content',
  'position', 'display', 'density', 'align', 'icon', 'items', 'options', 'state', 'status', 'mode',
  'open', 'close', 'disabled', 'active', 'selected', 'loading', 'children', 'value', 'label',
  'start', 'end', 'step', 'min', 'max', 'text', 'ref', 'onclick', 'onchange', 'direction', 'level',
]);

/**
 * 判断一条 TEMP-PENDING 登记是否真的点名了某个 prop：
 *  - 反引号包裹（`` `prop` ``）优先；
 *  - 否则仅接受「足够有辨识度的 camelCase 名」（避免散文里的 style/position 等词误命中）。
 */
function tempPendingMentionsProp(text, propName, {codeOnly = false} = {}) {
  const esc = propName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // 反引号包裹 / `props.name` / `:name=` 三种「代码级点名」形态始终有效
  if (new RegExp('`' + esc + '`').test(text)) return true;
  if (new RegExp('`props\\.' + esc + '`|props\\.' + esc + '\\b').test(text)) return true;
  if (new RegExp('`:' + esc + '`').test(text)) return true;
  if (codeOnly) return false;
  const distinctive = propName.length >= 6 && (/[A-Z]/.test(propName) || /(Streaming|Options|Variant|Message|Change|Behavior|Layout|Column|Action|Content|Source|Handle|Ref|Mode|Style|Class|Icon|Label|Value|Error|Query|Token)/.test(propName));
  if (!distinctive || COMMON_PROP_WORDS.has(propName.toLowerCase())) return false;
  return new RegExp('\\b' + esc + '\\b').test(text);
}

function tempPendingFor(dirName, dirPath = path.join(COMPONENTS_DIR, dirName)) {
  const docFiles = [path.join(DOCS_PARITY, dirName + '.md'), path.join(dirPath, 'README.md')].filter((f) => fs.existsSync(f));
  const blocks = [];
  const DEGRADE = /(TEMP-PENDING|未实现|未移植|未接线|未接通|接受但|仅接受|待补|\b(?:no-op|noop)\b|降级)/i;
  const sourceFiles = walk(dirPath, (f) => /\.(vue|ts)$/.test(f) && !/\.(test|fixtures)\./.test(f) && !/\.types\.ts$/.test(f));
  for (const file of [...docFiles, ...sourceFiles]) {
    const lines = read(file).split('\n');
    for (let i = 0; i < lines.length; i++) {
      const text = lines[i];
      if (/^#{1,6}\s/.test(text) || !DEGRADE.test(text)) continue;
      blocks.push({file, codeOnly: true, line: i + 1, text});
    }
  }
  return blocks;
}

// ---------------------------------------------------------------------------
// 8. 分类 / 严重度
// ---------------------------------------------------------------------------
const SEVERITY_WEIGHT = {user: 3, visual: 2, internal: 1};

function propKind(name) {
  if (/^on[A-Z]/.test(name) || /^on(click|change|input|keydown|keyup|focus|blur|submit|open|close|select)$/i.test(name)) return 'callback';
  if (/^(aria[A-Z]|role$|alt$|label$|aria-|title$|description$|htmlFor$|id$)/.test(name)) return 'a11y';
  if (/^(xstyle|style|className|class|color|size|variant|density|align|justify|display|weight|width|height|gap|radius|elevation|tone|emphasis)/.test(name)) return 'visual';
  if (/^(data[-A-Z]|id$|testId|dataTestid)/.test(name)) return 'internal';
  if (/^(is[A-Z]|has[A-Z]|should[A-Z]|default[A-Z]|disabled$|readOnly$|required$|loading$|open$|selected$|checked$|expanded$|active$|value$|modelValue$|children$|content$|items$|options$|plugins$|codeLanguages$|autolink$)/.test(name)) return 'behavior';
  return 'behavior';
}

function severityOf(prop, official) {
  const kind = propKind(prop.name);
  // 用户可见行为 > 纯视觉 > 内部
  let group = 'user';
  if (kind === 'visual') group = 'visual';
  else if (kind === 'internal') group = 'internal';
  let score = SEVERITY_WEIGHT[group] * 10;
  if (official?.status === 'implemented') score += 5;
  if (/^on[A-Z]/.test(prop.name)) score += 4;
  if (/(isStreaming|plugins|inlinePlugins|codeLanguages|autolink|onLinkClick|sources|citationStyle|contentWidth|contentAlign)/i.test(prop.name)) score += 6;
  if (official?.status === 'declared-noop' || official?.status === 'destructured-noop') score -= 3;
  return {group, score, kind};
}

const SEVERITY_LABEL = {
  callback: '回调/事件',
  behavior: '行为/内容',
  a11y: '可访问性',
  visual: '视觉',
  internal: '内部/测试',
};


// ---------------------------------------------------------------------------
// 8.5 prop 家族分类（用于把「Vue 机制映射 / BaseProps / 内部适配器」与真缺口分开）
// ---------------------------------------------------------------------------
const FIELD_STYLE_PROPS = new Set([
  'controlClassName', 'controlStyle', 'controlXstyle',
  'containerClassName', 'containerStyle', 'containerXstyle',
  'contentClassName', 'contentStyle', 'contentXstyle',
  'labelClassName', 'labelStyle',
]);
const ADAPTIVE_PROPS = new Set(['presentation', 'nativePicker', 'nativeMode']);
const BASEPROPS = new Set(['style', 'className', 'xstyle']);

function publicVueFiles(dirPath, dirFiles) {
  const files = new Set();
  const mainVue = path.basename(dirPath) + '.vue';
  if (dirFiles.some((f) => path.basename(f) === mainVue)) files.add(mainVue);
  const indexFile = path.join(dirPath, 'index.ts');
  const src = read(indexFile);
  for (const m of src.matchAll(/from\s+['"]\.\/([^'"]+\.vue)['"]/g)) files.add(path.basename(m[1]));
  // `export {X} from './X'`（无扩展名）且目录里存在 X.vue 时也算公开
  for (const m of src.matchAll(/from\s+['"]\.\/([^'"/]+)['"]/g)) {
    const candidate = m[1] + '.vue';
    if (dirFiles.some((f) => path.basename(f) === candidate)) files.add(candidate);
  }
  return files;
}

function familyOf(prop, isPublic) {
  const name = prop.name;
  if (BASEPROPS.has(name)) return 'baseprops';
  if (name === 'children') return 'vue-slot';
  if (name === 'handleRef') return 'vue-ref';
  if (/^data[-A-Z]/.test(name)) return 'react-data';
  if (/^on[A-Z]/.test(name)) return 'event-prop';
  if (FIELD_STYLE_PROPS.has(name)) return 'field-style';
  if (ADAPTIVE_PROPS.has(name)) return 'adaptive';
  if (name === 'disabledMessage') return 'tooltip-disabled';
  if (!isPublic) return 'internal-adapter';
  return 'unclassified';
}

const FAMILY_LABEL = {
  baseprops: 'BaseProps 三件套',
  'vue-slot': 'Vue 映射：children→插槽',
  'vue-ref': 'Vue 映射：ref 回调→defineExpose',
  'react-data': 'React 别名：data-*',
  'event-prop': '事件回调 prop',
  'field-style': 'Field 样式别名',
  adaptive: '自适应呈现未接线',
  'tooltip-disabled': 'Tooltip 未接线',
  'internal-adapter': '内部适配器 props',
  unclassified: '未归类',
};

const FAMILY_NON_GAP = new Set(['baseprops', 'vue-slot', 'vue-ref', 'react-data', 'internal-adapter']);

// ---------------------------------------------------------------------------
// 9. 主流程
// ---------------------------------------------------------------------------
function main() {
  const dirs = fs
    .readdirSync(COMPONENTS_DIR, {withFileTypes: true})
    .filter((d) => d.isDirectory() && !SKIP_DIRS.has(d.name))
    .map((d) => d.name)
    .sort();

  const model = [];
  const allProps = [];
  const compileErrors = [];
  let vueFileCount = 0;

  for (const dirName of dirs) {
    const dirPath = path.join(COMPONENTS_DIR, dirName);
    const dirFiles = walk(dirPath);
    const vueFiles = dirFiles.filter((f) => f.endsWith('.vue')).sort();
    vueFileCount += vueFiles.length;
    const analyzedFiles = [];
    for (const file of vueFiles) {
      const analysis = analyzeVueFile(file, dirName);
      if (!analysis) continue;
      analyzedFiles.push(analysis);
      if (analysis.compileError) compileErrors.push({file: rel(file), error: analysis.compileError});
      for (const prop of analysis.props) allProps.push(prop);
    }

    // 类型面
    const decls = typeDeclarations(dirFiles);
    const runtimeProps = new Set();
    for (const a of analyzedFiles) for (const p of a.accepted) runtimeProps.add(p);
    // 只有「真正作为 defineProps 类型参数」的 interface 链才是组件 props 契约；
    // 其余 *Props interface（RenderTriggerProps / ButtonProps / CalendarSingleProps 等）
    // 是函数参数 / 配置对象 / 判别联合的公共类型，官方同样只导出类型，不是运行时缺口。
    const propsTypeNames = new Set();
    for (const analysis of analyzedFiles) {
      for (const name of analysis.definePropsTypes ?? []) propsTypeNames.add(name);
    }
    const wiredTypes = new Set();
    const queue = [...propsTypeNames];
    while (queue.length) {
      const name = queue.pop();
      if (wiredTypes.has(name)) continue;
      wiredTypes.add(name);
      const decl = decls.get(name);
      if (decl) for (const parent of decl.heritage) if (!wiredTypes.has(parent)) queue.push(parent);
    }

    const typeOnly = [];
    for (const [name, decl] of decls) {
      if (!wiredTypes.has(name)) {
        typeOnly.push({dirName, file: decl.file, interfaceName: name, name: null, line: decl.line, reason: 'utility-type'});
        continue;
      }
      // 已进入 defineProps 链：检查每个成员是否真的在运行时 props 里
      const missing = decl.members.filter((m) => !runtimeProps.has(m.name));
      for (const m of missing) typeOnly.push({dirName, file: decl.file, interfaceName: name, name: m.name, line: m.line, reason: 'member-missing-from-runtime'});
    }

    model.push({
      dirName,
      dirPath,
      vueFiles: vueFiles.map((f) => rel(f)),
      files: analyzedFiles,
      runtimeProps,
      typeOnly,
      publicFiles: publicVueFiles(dirPath, dirFiles),
      tempPending: tempPendingFor(dirName),
    });
  }

  // ---- 逐个 prop 归类 + 官方核对 + TEMP-PENDING ----
  const dirMap = new Map(model.map((m) => [m.dirName, m]));
  const results = [];
  for (const prop of allProps) {
    const dir = dirMap.get(prop.dirName);
    const vueStem = path.basename(prop.file, '.vue');
    const official = analyzeOfficialUsage(prop.dirName, prop.name, vueStem);
    const registered = [];
    for (const block of dir.tempPending) {
      if (!tempPendingMentionsProp(block.text, prop.name, {codeOnly: block.codeOnly})) continue;
      const ids = [...new Set((block.text.match(/\b(G\d+|W10-A\d+)\b/g) ?? []))];
      registered.push({
        file: rel(block.file),
        line: block.line,
        ids,
        snippet: block.text.replace(/\s+/g, ' ').trim().slice(0, 240),
      });
    }
    // 去重（同一行的多个上下文块）
    const seenReg = new Set();
    const uniqueRegistered = registered.filter((x) => {
      const key = x.file + ':' + x.line;
      if (seenReg.has(key)) return false;
      seenReg.add(key);
      return true;
    });
    const registration = uniqueRegistered;
    const isPublic = dir.publicFiles.has(path.basename(prop.file));
    const family = familyOf(prop, isPublic);
    const sev = severityOf(prop, official);
    // 严重度修正：Vue 机制映射/内部适配器不算用户可见缺口；已核定的重点项加权
    if (FAMILY_NON_GAP.has(family)) sev.score -= 12;
    if (registration.length === 0) sev.score += 2;
    const category = !prop.consumed ? 'silent' : registration.length > 0 ? 'degraded' : prop.passthroughOnly ? 'passthrough' : 'ok';
    results.push({
      ...prop,
      dirName: prop.dirName,
      official,
      registered: registration,
      family,
      isPublic,
      severity: sev,
      category,
    });
  }

  // 按严重度排序（silent 在前，其次 degraded，再 ok；组内 score 降序）
  const catRank = {silent: 0, degraded: 1, ok: 2};
  results.sort((a, b) => {
    if (catRank[a.category] !== catRank[b.category]) return catRank[a.category] - catRank[b.category];
    if (b.severity.score !== a.severity.score) return b.severity.score - a.severity.score;
    return a.dirName.localeCompare(b.dirName) || a.name.localeCompare(b.name);
  });

  const silent = results.filter((r) => r.category === 'silent');
  const degraded = results.filter((r) => r.category === 'degraded');
  const passthrough = results.filter((r) => r.category === 'passthrough');
  const typeOnly = model.flatMap((m) => m.typeOnly);
  const missingMembers = typeOnly.filter((r) => r.reason === 'member-missing-from-runtime');

  // ---- 官方核对统计 ----
  const officialStats = {implemented: 0, passthrough: 0, declaredNoop: 0, destructuredNoop: 0, absent: 0};
  for (const r of silent) {
    if (r.official.status === 'implemented') officialStats.implemented++;
    else if (r.official.status === 'passthrough') officialStats.passthrough++;
    else if (r.official.status === 'declared-noop') officialStats.declaredNoop++;
    else if (r.official.status === 'destructured-noop') officialStats.destructuredNoop++;
    else officialStats.absent++;
  }

  // ---- 输出 ----
  if (VERBOSE) {
    console.log('\n=== silent props (unconsumed) ===');
    for (const r of silent) {
      console.log(`${r.dirName}/${r.name} | official=${r.official.status} | file=${rel(r.file)} | registered=${r.registered.map((x) => x.ids.join(',')).join(';')}`);
    }
    console.log('\n=== degraded props ===');
    for (const r of degraded) {
      const evidence = r.registered.map(x => `${x.file}:${x.line}${x.ids.length ? ' (' + x.ids.join(',') + ')' : ''}`);
      console.log(`${r.dirName}/${r.name} | file=${rel(r.file)} | evidence=${evidence.join('; ')}`);
    }
    console.log('\n=== missing runtime props (组件声明成员待核对) ===');
    for (const r of missingMembers) {
      console.log(`${r.dirName}/${r.interfaceName}.${r.name} | ${rel(r.file)}:${r.line}`);
    }
    console.log('\n=== passthrough-only props (整对象透传，无法逐 prop 验证) ===');
    for (const r of passthrough) console.log(`${r.dirName}/${r.name}`);
  }

  if (WRITE_MD) {
    writeReport({dirs, model, allProps, results, silent, degraded, passthrough, typeOnly, officialStats, compileErrors, vueFileCount});
  }

  console.log(`\n扫描：${dirs.length} 个组件目录 / ${vueFileCount} 个 .vue / ${allProps.length} 个运行时 prop（去重后 ${new Set(allProps.map((p) => p.dirName + '/' + p.name)).size}）`);
  console.log(`完全未被消费：${silent.length}`);
  console.log(`接受但降级（TEMP-PENDING）：${degraded.length}`);
  console.log(`已关联到组件的类型成员缺失：${missingMembers.length}`);
  console.log(`未直接关联到组件参数的类型声明：${typeOnly.length - missingMembers.length}`);
  console.log(`官方核对：implemented=${officialStats.implemented} / passthrough=${officialStats.passthrough} / declared-noop=${officialStats.declaredNoop} / destructured-noop=${officialStats.destructuredNoop} / absent=${officialStats.absent}`);
  console.log(`整对象透传（不判为静默）：${new Set(passthrough.map((p) => p.dirName + '/' + p.name)).size}`);
  console.log(`有默认插槽映射的 children：${results.filter(prop => prop.evidence.defaultSlot).length}`);
  console.log(`compileScript 失败：${compileErrors.length}`);
  if (compileErrors.length) for (const e of compileErrors.slice(0, 10)) console.log('  -', e.file, e.error);
  if (WRITE_MD) console.log(`\n写入 ${rel(OUT_FILE)}`);
}

// ---------------------------------------------------------------------------
// 10. 报告生成
// ---------------------------------------------------------------------------
function fmtEvidence(r) {
  const parts = [];
  if (r.evidence.explicit) parts.push(`props.x ×${r.evidence.explicit}`);
  if (r.evidence.template) parts.push(`模板 ×${r.evidence.template}`);
  if (r.evidence.destructured) parts.push('解构');
  if (r.evidence.eventChannel) parts.push(`emit('${r.evidence.eventChannel}')`);
  if (r.evidence.defaultSlot) parts.push('默认插槽');
  if (r.evidence.genericSpread) parts.push('整对象透传');
  if (r.evidence.wholePropsPassed) parts.push('props 传给 helper');
  return parts.join(' + ') || '—';
}

function fmtOfficial(official) {
  const labels = {
    implemented: '✅ 官方已实现',
    passthrough: '↪️ 官方整对象透传',
    'declared-noop': '⚠️ 官方也仅声明',
    'destructured-noop': '⚠️ 官方解构未读',
    'official-absent': '➖ 官方无此 prop',
  };
  return labels[official.status] ?? official.status;
}

function officialEvidence(official) {
  const read = official.readIn.filter((x) => !x.destructuredOnly).flatMap((x) => x.snippets ?? []);
  const decl = official.declaredIn.flatMap((x) => x.lines.map((l) => `${rel(x.file).split('/').pop()}:${l}`));
  const bits = [];
  if (read.length) bits.push(`读: \`${read[0]}\``);
  if (decl.length) bits.push(`声明: ${decl.slice(0, 2).join(', ')}`);
  return bits.join('；') || '—';
}

function mdEscape(s) {
  return String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function writeReport({dirs, model, allProps, results, silent, degraded, passthrough, typeOnly, officialStats, compileErrors, vueFileCount}) {
  const keyOf = (p) => p.dirName + '/' + p.name;
  const uniq = (arr) => new Set(arr.map(keyOf));
  const totalRuntime = uniq(allProps);
  const uniqueSilent = uniq(silent);
  const uniqueDegraded = uniq(degraded);
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const memberMissing = typeOnly.filter((t) => t.reason === 'member-missing-from-runtime');
  const utilityTypes = typeOnly.filter((t) => t.reason === 'utility-type');

  const gapFamilies = (r) => !FAMILY_NON_GAP.has(r.family);
  const silentTrue = silent.filter((r) => gapFamilies(r) && r.registered.length === 0 && r.official.status === 'implemented');
  const silentRegistered = silent.filter((r) => r.registered.length > 0);
  const dedupeTop = (list) => {
    const seen = new Set();
    return list.filter((r) => {
      const k = r.dirName + '/' + r.name;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };
  const top = dedupeTop(silent.filter((r) =>
    gapFamilies(r) && r.official.status === 'implemented',
  )).slice(0, 10);

  const L = [];
  // ===== 标题与摘要 =====
  L.push('# 静默 prop 缺口审计（Silent Props Audit）');
  L.push('');
  L.push('> 目标：找出「`defineProps` / `interface XxxProps` 声明了，但实现代码根本不读」的**假实现 prop**（用户可传、无效果）。');
  L.push(`> 生成命令：\`node scripts/audit-silent-props.mjs\`；生成时间：${now}。`);
  L.push('> 性质：**只读审计**——本次唯一产物是 `scripts/audit-silent-props.mjs` 与本文件，未改动任何组件代码。');
  L.push('> 关联：[docs/09-known-gaps.md](09-known-gaps.md)（G#/W10-A##）、[docs/10-todo.md](10-todo.md)、[docs/02-porting-conventions.md](02-porting-conventions.md)。');
  L.push('');
  L.push('## 0. 结论摘要');
  L.push('');
  L.push('| 指标 | 数量 |');
  L.push('| --- | ---: |');
  L.push(`| 扫描组件目录 | ${dirs.length} |`);
  L.push(`| 扫描 \`.vue\`（含 \`defineProps\` 运行时声明） | ${vueFileCount} |`);
  L.push(`| 运行时 prop 声明总数（按「目录/prop」去重） | ${totalRuntime.size} |`);
  L.push(`| **完全未被消费（A 类）** | **${uniqueSilent.size}** |`);
  L.push(`| ├─ 其中有登记（README/parity/注释点名过） | ${uniq(silentRegistered).size} |`);
  L.push(`| ├─ **真·静默未登记（官方已实现、文档未点名）** | **${uniq(silentTrue).size}** |`);
  L.push(`| ├─ Vue 机制映射 / BaseProps / 内部适配器（不算用户缺口） | ${uniq(silent.filter((r) => !gapFamilies(r))).size} |`);
  L.push(`| 接受但降级（C 类：已读取 + 有登记） | ${uniqueDegraded.size} |`);
  L.push(`| 仅整对象透传（无法逐 prop 验证，未计入静默） | ${uniq(passthrough).size} |`);
  L.push(`| 类型面：成员从运行时名单丢失 | ${memberMissing.length} |`);
  L.push(`| 非组件 props 的 \`*Props\` 公共类型（正常形态） | ${utilityTypes.length} |`);
  L.push(`| 官方核对（A 类）：官方已实现 / 官方也 no-op / 官方无此 prop | ${officialStats.implemented} / ${officialStats.declaredNoop + officialStats.destructuredNoop} / ${officialStats.absent} |`);
  L.push(`| \`compileScript\` 解析失败 | ${compileErrors.length} |`);
  L.push('');
  L.push('静态扫描仅识别源码读取证据和待办标记。调用方可能通过插槽、间接读取或子组件获得同一行为，具体分支需要对照固定版本核对。');
  L.push('');
  // ===== 1. 口径 =====
  L.push('## 1. 审计口径与方法');
  L.push('');
  L.push('### 1.1 「消费」判定（任一证据即视为已实现）');
  L.push('');
  L.push('1. 脚本显式读取：`props.x` / `props[\'x\']` / `toRef(props, \'x\')`；');
  L.push('2. 解构读取：`const {x} = props` / `const {x} = toRefs(props)` / `const {x, ...rest} = props`（`rest` 再展开 → 整对象透传）；');
  L.push('3. 模板表达式引用：`{{ x }}`、`:foo="x"`、`v-if="x"`、`@click="x()"`、模板里的 `props.x` / `props[\'x\']`；');
  L.push('4. 事件通道：`emit(\'x\')` 命中声明的 `onX` 回调 prop（Vue 的 `emit` 会调用 vnode props 上的 `onX`，不是死 prop）；');
  L.push('5. 整对象透传：`<Child v-bind="props">` / `v-bind="$props"` / `{...props}` / `useXxx(props)`（标注为 passthrough，不判静默）。');
  L.push('');
  L.push('**不计为消费**：JSDoc / 注释、`interface`/`type` 声明、`*.types.ts`、测试、fixtures、props 声明本身、`withDefaults` 默认值表、纯字符串。');
  L.push('');
  L.push('### 1.2 运行时 prop 名单来源');
  L.push('');
  L.push('用 `vue/compiler-sfc` 的 `compileScript({inlineTemplate: true})` 编译每个 `.vue`，从产物 `_defineComponent({props: {...}})` 取**真实运行时 prop 名**；`extends BaseProps` / `Omit<>` / 交叉类型 / `withDefaults` 都按 Vue 实际行为展开（不是手写类型解析）。');
  L.push('模板证据在 `compileScript` **之前**采集——编译会就地改写模板 AST 表达式（`label` → `__props.label`），改写后的 AST 不能当作用户模板的引用依据。');
  L.push('');
  L.push('### 1.3 分类');
  L.push('');
  L.push('| 类别 | 定义 | 处理 |');
  L.push('| --- | --- | --- |');
  L.push('| **A. 完全未被消费** | `defineProps` 接受、运行时可传，但同目录实现零读取 | 真缺口，§2 全量 + §3 未登记重点 |');
  L.push('| **B. 只在类型里出现** | `*Props` 成员从未进入任何 `defineProps` 链 | 只用 defineProps 链判定；render-prop/配置类型不算缺口（§8.3） |');
  L.push('| **C. 接受但降级** | 有读取证据，但 README/parity/注释登记其语义不完整 | §4 按编号列出 |');
  L.push('| 映射 / BaseProps / 内部适配器 | `children`→插槽、`handleRef`→`defineExpose`、`data-*` React 别名、`style/className/xstyle`、内部 `*Field` 适配器套装 | 不算用户缺口，但单独审计（§5–§7） |');
  L.push('');
  L.push('### 1.4 官方交叉核对');
  L.push('');
  L.push('对每个 A 类 prop，在官方 `src/<Name>/*.tsx` 用同一套 TS AST 引用检测判定：');
  L.push('');
  L.push('- `✅ 官方已实现`：官方在表达式位置读取该 prop（我们侧是真缺口 / 漏接）；');
  L.push('- `↪️ 官方整对象透传`：官方靠 `{...props}`/`{...rest}` 委派（需确认 Vue 侧也委派）；');
  L.push('- `⚠️ 官方也仅声明 / 解构未读`：官方也只声明不读 → **不算 parity 缺口**；');
  L.push('- `➖ 官方无此 prop`：Vue 映射形态 / 内部实现 prop / 跨文件通用 prop，需人工确认。');
  L.push('');
  // ===== 2. A 类全表 =====
  L.push('## 2. 完全未被消费的 props（A 类 · 全量）');
  L.push('');
  L.push(`共 **${uniqueSilent.size}** 个（按「目录/prop」去重）。「家族」列用于区分真缺口与 Vue 机制映射/内部适配器；按严重度排序（用户可见行为 > 视觉 > 内部）。`);
  L.push('');
  L.push('| # | 组件 | prop | 声明处 | 家族 | 登记（TEMP-PENDING/G#） | 官方 |');
  L.push('| ---: | --- | --- | --- | --- | --- | --- |');
  silent.forEach((r, i) => {
    const reg = r.registered.length ? r.registered.map((x) => `${x.ids.join(',') || '已登记'} @ ${x.file}:${x.line}`).join('<br>') : '—';
    L.push(`| ${i + 1} | ${r.dirName} | \`${r.name}\` | ${rel(r.file)} | ${FAMILY_LABEL[r.family] ?? r.family} | ${mdEscape(reg)} | ${fmtOfficial(r.official)} |`);
  });
  L.push('');
  // ===== 3. 真静默 =====
  L.push('## 3. 真·静默未登记（官方已实现 + 文档未点名 + 非映射）');
  L.push('');
  L.push(`共 **${uniq(silentTrue).size}** 个：官方确实实现，我们的实现零读取，且组件 README / parity 文档 / 源码注释**没有**任何登记（含 G#/W10-A##）。这类是风险最高的「假实现」。`);
  L.push('');
  if (silentTrue.length === 0) L.push('无。');
  else {
    L.push('| # | 组件 | prop | 声明处 | 官方读取证据 | 影响面 |');
    L.push('| ---: | --- | --- | --- | --- | --- |');
    silentTrue.forEach((r, i) => {
      L.push(`| ${i + 1} | ${r.dirName} | \`${r.name}\` | ${rel(r.file)} | ${mdEscape(officialEvidence(r.official))} | ${SEVERITY_LABEL[r.severity.kind] ?? r.severity.kind} |`);
    });
  }
  L.push('');
  // ===== 4. C 类 =====
  L.push('## 4. 接受但降级（C 类 · 有读取 + 有登记）');
  L.push('');
  L.push(`共 **${uniqueDegraded.size}** 个：prop 确实被读取，但 README/parity/注释登记其语义只实现了一部分（或依赖未移植子系统）。`);
  L.push('');
  if (degraded.length === 0) L.push('无。');
  else {
    L.push('| # | 组件 | prop | 读取证据 | 登记编号 / 位置 | 登记摘要 |');
    L.push('| ---: | --- | --- | --- | --- | --- |');
    degraded.forEach((r, i) => {
      const reg = r.registered.map((x) => `${x.ids.join(',') || '—'} @ ${x.file}:${x.line}`).join('<br>');
      L.push(`| ${i + 1} | ${r.dirName} | \`${r.name}\` | ${fmtEvidence(r)} | ${mdEscape(reg)} | ${mdEscape(r.registered[0]?.snippet ?? '')} |`);
    });
  }
  L.push('');
  // ===== 5. BaseProps =====
  const baseRows = [];
  for (const r of silent.filter((x) => x.family === 'baseprops')) {
    let row = baseRows.find((x) => x.dir === r.dirName);
    if (!row) {
      row = {dir: r.dirName, props: new Set(), files: new Set()};
      baseRows.push(row);
    }
    row.props.add(r.name);
    row.files.add(rel(r.file));
  }
  L.push('## 5. 家族审计 ①：BaseProps 三件套（`className` / `style` / `xstyle`）');
  L.push('');
  L.push('`BaseProps`（定义在 `Text/Text.types.ts`，被大量组件 `extends`）承诺：`className` / `style` 由 Vue attrs 合并、`xstyle` 走内联样式合并（docs/02 §3.10）。');
  L.push('**但 `style`/`className` 一旦被 `defineProps` 声明，Vue 就不会把它们留在 `attrs`**——组件若只读 `attrs.style` 而不读 `props.style`，调用方的 `style` 会被 props 截获后丢弃（已用 `createSSRApp` 实测：declared `style` prop 能收到样式，`attrs.style` 为空）。');
  L.push('');
  if (baseRows.length === 0) L.push('无。');
  else {
    L.push(`共 **${uniq(silent.filter((x) => x.family === 'baseprops')).size}** 个（${baseRows.length} 个目录）：`);
    L.push('');
    L.push('| 组件 | 未消费的 BaseProps | 声明文件 | 影响 |');
    L.push('| --- | --- | --- | --- |');
    for (const row of baseRows.sort((a, b) => b.props.size - a.props.size)) {
      const hasStyle = row.props.has('style');
      L.push(`| ${row.dir} | ${[...row.props].map((p) => '`' + p + '`').join('、')} | ${[...row.files].slice(0, 2).join('<br>')} | ${hasStyle ? '**`style` 属性静默丢失**（已声明为 prop，Vue 不再落到 attrs）' : 'React 迁移别名（`class`/`:style` 仍可用）；`xstyle` 为官方迁移入口' } |`);
    }
    L.push('');
    L.push('> 说明：`className` / `xstyle` 是 React 迁移别名（Vue 用户可用 `class`/`:style` 绕过），但 `style` 不同——用户写 `style="…"` 时会被已声明的 prop 截获，组件不读就**完全丢失**。这类应优先修：在根 `rootAttrs`/`toStyle` 合并里补 `props.style`（或按 docs/02 §3.10 从 `BaseProps` 移除 `style` 声明）。');
  }
  L.push('');
  // ===== 6. Vue 映射 =====
  const mapping = silent.filter((r) => ['vue-slot', 'vue-ref', 'react-data'].includes(r.family));
  L.push('## 6. 家族审计 ②：Vue 机制映射（不算用户缺口）');
  L.push('');
  L.push('这些 prop 是 React → Vue 映射的产物，官方语义在 Vue 里由插槽 / 模板 ref / DOM 属性承担：');
  L.push('');
  L.push(`共 **${uniq(mapping).size}** 个。`);
  L.push('');
  if (mapping.length === 0) L.push('无。');
  else {
    L.push('| 组件 | prop | 家族 | 说明 |');
    L.push('| --- | --- | --- | --- |');
    for (const r of mapping) {
      const note = r.family === 'vue-slot' ? 'children 由默认插槽承担；`children` prop 保留给 parity fixtures/React 迁移' : r.family === 'vue-ref' ? 'ref 回调由模板 ref / `defineExpose` 承担' : '`data-*` 走 attrs 透传；`data-testid` 的 React 别名形态不再必要';
      L.push(`| ${r.dirName} | \`${r.name}\` | ${FAMILY_LABEL[r.family]} | ${note} |`);
    }
  }
  L.push('');
  // ===== 7. internal adapter =====
  const internal = silent.filter((r) => r.family === 'internal-adapter');
  L.push('## 7. 家族审计 ③：内部子组件适配器 props');
  L.push('');
  L.push('这些 `.vue` 不从目录 `index.ts` 导出（内部适配器），父组件把「整套 props」透传给它们；其中一部分只在特定分支有意义（如 native 表面不读 `numberOfMonths`），另一部分确实是某分支漏接。');
  L.push('审计建议：逐项对照官方同一分支的实现确认，不直接当作用户缺口；但若父组件自身也不读该 prop，则用户传参会在这条分支静默丢失。');
  L.push('');
  L.push(`共 **${uniq(internal).size}** 个（${new Set(internal.map((r) => r.dirName)).size} 个目录）。`);
  L.push('');
  if (internal.length === 0) L.push('无。');
  else {
    L.push('| 组件 | prop 列表 | 说明 |');
    L.push('| --- | --- | --- |');
    const byDirInternal = new Map();
    for (const r of internal) {
      if (!byDirInternal.has(r.dirName)) byDirInternal.set(r.dirName, []);
      byDirInternal.get(r.dirName).push(r);
    }
    for (const [dirName, items] of [...byDirInternal.entries()].sort((a, b) => b[1].length - a[1].length)) {
      const names = [...new Set(items.map((x) => x.name))];
      L.push(`| ${dirName} | ${names.map((p) => '`' + p + '`').join('、')} | ${dirName === 'DateTimeInput' || dirName === 'DateInput' ? '三表面（native / pointer / touch）各自整包接收 props，部分 prop 只对另一表面有意义' : '内部适配器整包接收父级 props'} |`);
    }
  }
  L.push('');
  // ===== 8. 官方核对 =====
  L.push('## 8. 官方核对结论');
  L.push('');
  L.push('> 目的：避免把「官方也 no-op」误报成迁移缺口。只统计 A 类（' + uniqueSilent.size + ' 个）。');
  L.push('');
  L.push('| 官方状态 | 数量 | 结论 |');
  L.push('| --- | ---: | --- |');
  L.push(`| ✅ 官方已实现 | ${officialStats.implemented} | 真缺口：我们漏读/漏接（应补）；其中 ${uniq(silentTrue).size} 个文档未登记 |`);
  L.push(`| ↪️ 官方整对象透传 | ${officialStats.passthrough} | 官方靠 \`{...props}\` 委派；需确认 Vue 侧是否也委派 |`);
  L.push(`| ⚠️ 官方也仅声明（declared-noop） | ${officialStats.declaredNoop} | 官方 API 也接受但无效果 → 保留类型即可，不算 parity 缺口 |`);
  L.push(`| ⚠️ 官方解构未读（destructured-noop） | ${officialStats.destructuredNoop} | 官方取到变量但未使用 → 同上 |`);
  L.push(`| ➖ 官方无此 prop | ${officialStats.absent} | Vue 映射形态 / 内部实现 / 跨文件通用 prop → 人工确认 |`);
  L.push('');
  const confirmed = silent.filter((r) => r.official.status === 'implemented');
  L.push('### 8.1 官方已实现、我方未消费（真缺口清单）');
  L.push('');
  L.push(`共 **${uniq(confirmed).size}** 个：`);
  L.push('');
  L.push('| # | 组件 | prop | 家族 | 官方读取位置（证据） | 我方声明处 |');
  L.push('| ---: | --- | --- | --- | --- | --- |');
  confirmed.forEach((r, i) => {
    const read = r.official.readIn.filter((x) => !x.destructuredOnly);
    const evidence = read.slice(0, 2).map((x) => `${rel(x.file).split('/').pop()}:${x.lines.slice(0, 3).join(',')}${x.snippets?.[0] ? ` (\`${x.snippets[0].slice(0, 90)}\`)` : ''}`).join('<br>');
    L.push(`| ${i + 1} | ${r.dirName} | \`${r.name}\` | ${FAMILY_LABEL[r.family] ?? r.family} | ${mdEscape(evidence)} | ${rel(r.file)} |`);
  });
  L.push('');
  const notGap = silent.filter((r) => r.official.status === 'declared-noop' || r.official.status === 'destructured-noop');
  L.push(`### 8.2 官方也 no-op（不构成 parity 缺口，${notGap.length} 个）`);
  L.push('');
  if (notGap.length === 0) L.push('无。');
  else {
    L.push('| 组件 | prop | 官方证据 |');
    L.push('| --- | --- | --- |');
    for (const r of notGap) L.push(`| ${r.dirName} | \`${r.name}\` | ${mdEscape(officialEvidence(r.official))} |`);
  }
  L.push('');
  const absent = silent.filter((r) => r.official.status === 'official-absent');
  L.push(`### 8.3 官方无此 prop（Vue 映射 / 内部实现，${absent.length} 个，人工确认）`);
  L.push('');
  if (absent.length === 0) L.push('无。');
  else {
    L.push('| 组件 | prop | 说明 |');
    L.push('| --- | --- | --- |');
    for (const r of absent) L.push(`| ${r.dirName} | \`${r.name}\` | 官方源码未出现该 prop：可能是 Vue 机制层映射、内部子组件 prop、或跨文件通用 prop（BaseProps/Field） |`);
  }
  L.push('');
  // ===== 9. Top 10 =====
  L.push('## 9. 优先核对的 10 条候选');
  L.push('');
  L.push('按用户可见行为、视觉和内部参数的次序排序。');
  L.push('');
  top.forEach((r, i) => {
    const reg = r.registered.map(x => `${x.ids.join(',') || '已登记'} @ ${x.file}:${x.line}`).join(' / ');
    L.push(`### ${i + 1}. \`${r.dirName}/${r.name}\`（${SEVERITY_LABEL[r.severity.kind] ?? r.severity.kind}）`);
    L.push('');
    L.push(`- 声明：${rel(r.file)}（运行时接受，默认值 \`${r.defaultValue ?? '无'}\`）`);
    L.push(`- 官方：${fmtOfficial(r.official)}${officialEvidence(r.official) !== '—' ? '；' + officialEvidence(r.official) : ''}`);
    if (reg) L.push(`- 登记：${reg}`);
    L.push(`- 核对建议：${genericRecommendation(r)}`);
    L.push('');
  });
  // ===== 10. 附录 =====
  L.push('## 10. 附录 A：A 类全量明细（按组件目录）');
  L.push('');
  const byDir = new Map();
  for (const r of silent) {
    if (!byDir.has(r.dirName)) byDir.set(r.dirName, []);
    byDir.get(r.dirName).push(r);
  }
  L.push('| 组件 | prop 数 | prop 列表（家族） |');
  L.push('| --- | ---: | --- |');
  for (const [dirName, items] of [...byDir.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))) {
    L.push(`| ${dirName} | ${items.length} | ${items.map((x) => '`' + x.name + '`（' + (FAMILY_LABEL[x.family] ?? x.family) + '）').join('、')} |`);
  }
  L.push('');
  L.push('## 11. 附录 B：C 类（降级）明细（按组件目录）');
  L.push('');
  const degByDir = new Map();
  for (const r of degraded) {
    if (!degByDir.has(r.dirName)) degByDir.set(r.dirName, []);
    degByDir.get(r.dirName).push(r);
  }
  if (degByDir.size === 0) L.push('无。');
  else {
    L.push('| 组件 | prop 数 | prop 列表 | TEMP-PENDING 编号 |');
    L.push('| --- | ---: | --- | --- |');
    for (const [dirName, items] of [...degByDir.entries()].sort((a, b) => b[1].length - a[1].length)) {
      const ids = [...new Set(items.flatMap((x) => x.registered.flatMap((y) => y.ids)))];
      L.push(`| ${dirName} | ${items.length} | ${items.map((x) => '`' + x.name + '`').join('、')} | ${ids.join(', ') || '—'} |`);
    }
  }
  L.push('');
  L.push('## 12. 附录 C：仅整对象透传的 props（不判静默，需抽查下游）');
  L.push('');
  if (passthrough.length === 0) L.push('无。');
  else {
    L.push(`共 **${uniq(passthrough).size}** 个：这些 prop 只通过「整个 \`props\` 对象展开/传入」被消费（\`{...props}\` / \`v-bind="$props"\` / \`useXxx(props)\`）。逐 prop 语义取决于下游消费方，建议在对应 parity 文档抽查。`);
    L.push('');
    L.push('| 组件 | prop | 机制 |');
    L.push('| --- | --- | --- |');
    const seen = new Set();
    for (const r of passthrough) {
      const key = r.dirName + '/' + r.name;
      if (seen.has(key)) continue;
      seen.add(key);
      const how = [r.evidence.genericSpread ? '`{...props}`' : '', r.evidence.wholePropsPassed ? '`useXxx(props)`' : ''].filter(Boolean).join(' + ');
      L.push(`| ${r.dirName} | \`${r.name}\` | ${how} |`);
    }
  }
  L.push('');
  // ===== 12. 复现 =====
  L.push('## 13. 复现与局限');
  L.push('');
  L.push('```bash');
  L.push('# 必需：仓库内 ad-hoc 重签的 node（否则 rolldown 原生模块加载失败）');
  L.push('export PATH=$PWD/.tools/node/bin:$PATH');
  L.push('node scripts/audit-silent-props.mjs            # 生成 docs/silent-props.md');
  L.push('node scripts/audit-silent-props.mjs --verbose  # 额外打印逐项明细');
  L.push('```');
  L.push('');
  L.push('已知局限：');
  L.push('');
  L.push('1. **动态形态无法静态判定**：`props[name]`（变量下标）、`const p = props.x; p`、ref/代理间接读取等按 AST 只能保守判定；「整对象透传」单列（附录 C）。');
  L.push('2. **模板表达式与 setup 局部变量同名**：模板同时可访问 props 与 setup 绑定，同名遮蔽（极少）会把 prop 误判为已消费；Appx A 可按目录人工复核。');
  L.push('3. **内部 `.ts` 渲染辅助文件**的 `props.x` 不计入主组件消费证据（避免「内部子组件同名 prop」误判）；若主组件把整个 `props` 传给 helper，标 `整对象透传`。');
  L.push('4. **官方核对优先同名文件**：同一家族没有同名文件时扫描家族目录。聚合目录和内部适配组件仍需人工核对对应关系。');
  L.push('5. **`TEMP-PENDING`/登记匹配是启发式**：只认「代码级点名」（反引号 / `props.x` / `:x=`）与组件 README/parity/源码注释的降级行；语义降级但文档没点名的项会落入 §3 真·静默（例如 SideNav 的 `selectedIcon` 就属这类：README 只写了「同名映射」，没写未实现）。');
  L.push('6. **源码标记**：候选项来自当前源码及组件文档中的待办文字。文件、行号和分支需要人工复核。');
  L.push('7. **默认插槽**：静态默认插槽可作为 React `children` 的 Vue 对应入口。动态插槽及跨组件映射需人工确认。');
  L.push('');

  fs.writeFileSync(OUT_FILE, L.join('\n'), 'utf8');
}

function officialHasType(dirName, interfaceName) {
  const dir = path.join(OFFICIAL_SRC, dirName);
  if (!fs.existsSync(dir)) return '➖ 官方目录缺失';
  const files = walk(dir, (f) => /\.(tsx|ts)$/.test(f) && !/\.(doc|sampling)\./.test(f));
  const name = interfaceName.replace(/Props$/, '');
  for (const file of files) {
    const source = read(file);
    if (new RegExp(`\\b${interfaceName}\\b`).test(source)) return '✅ 官方同名导出';
    if (new RegExp(`\\b${name}\\b`).test(source) && new RegExp(`interface\\s+\\w*${name}\\w*`).test(source)) return '✅ 官方有对应类型';
  }
  return '➖ 官方无同名类型';
}

function genericRecommendation(r) {
  if (r.official.status === 'implemented') {
    const read = r.official.readIn.find((x) => !x.destructuredOnly);
    const where = read ? `${rel(read.file)}:${read.lines[0]}` : '官方源码';
    return `按官方 ${where} 的读取语义补齐：在 Vue 侧把该 prop 接入同一计算/分支（逐行对照官方 TSX），并补 1 条 vitest 断言该 prop 改变输出/行为。`;
  }
  if (r.official.status === 'official-absent') {
    return '官方无此 prop：确认是 Vue 映射形态还是多余类型；若是内部实现细节，建议从公开 `*Props` 面移除或标注 `@internal`，避免误导。';
  }
  return '官方同样无效果：在 README/类型注释里显式标注「与官方一致，接受但无行为」，并从「假实现」清单中排除。';
}

export {
  analyzeVueFile,
  collectEvidence,
  collectExpressionEvidence,
  extractRuntimeProps,
  templateExpressions,
  typeDeclarations,
  analyzeOfficialUsage,
  tempPendingFor,
  propKind,
};

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) main();
