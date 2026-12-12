// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file parity-css.mjs
 * @output L3（样式声明级）一致性校验：官方 StyleX 声明集合 vs Vue SFC `<style>` 声明集合。
 * @position `node scripts/parity/parity-css.mjs [Component ...] [--verbose]`
 *
 * 数据源：
 * 1. 首选 `docs/specs/css/<Name>.json`（由 gen:specs 生成；schema 见 scripts/parity/README.md）。
 * 2. 缺失时**即时从官方源码**（`.reference/.../src/<Name>/` 下所有 .ts/.tsx 的 `stylex.create`）
 *    提取（stylex-spec.mjs），并在输出中标注 `spec: live-extract`。
 *    这是为了在 gen:specs 落地前工具链即可工作；不改变“官方源码是唯一事实来源”。
 *
 * 判定（对齐 docs/06-verification.md）：
 * - 官方有、我们没有的属性 → ❌（缺失）
 * - 我们有、官方没有的属性 → ❌（多余）
 * - 两边都有、值不等价 → ⚠️（需在 docs/parity/<Name>.md 解释）
 * - 官方动态值（StyleX 函数样式）与我们的 `var(--astryx-*)` 间接 → ⚠️（ADR-4 已批准模式）
 * - 完全一致 → ✅
 * 值等价归一化：camel→kebab、`8` ≡ `8px`、`0` ≡ `0px`、引号/空白差异（normalize.mjs）。
 * 属性名：官方一侧按 StyleX 编译期别名换成 astryx.css 实际输出的名字
 * （`paddingBlockStart` → `padding-top`，见 normalize.mjs STYLEX_PROPERTY_ALIASES）；
 * Vue 一侧原样比较，所以 Vue 写源名（`padding-block-start`）会报缺失 + 多余。
 *
 * 退出码：0 无 ❌；1 存在 ❌；2 harness 失败。
 */

import {readdir, readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname, join, relative, resolve, sep} from 'node:path';

import {
  normalizeCssValue,
  normalizePropertyName,
  stylexCompiledPropertyName,
  UNITLESS_PROPERTIES,
} from './normalize.mjs';
import {extractStylexStyles} from './stylex-spec.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const COMPONENTS_DIR = join(ROOT, 'packages/core/src/components');
const OFFICIAL_SRC_DIR = join(
  ROOT,
  '.reference/node_modules/@astryxdesign/core/src',
);
const SPECS_DIR = join(ROOT, 'docs/specs/css');

const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const filters = args.filter(arg => !arg.startsWith('-'));
const knownFlags = new Set(['--verbose']);
const unknownFlags = args.filter(arg => arg.startsWith('-') && !knownFlags.has(arg));
if (unknownFlags.length > 0) {
  console.warn(`⚠️  忽略未知参数: ${unknownFlags.join(' ')}（支持 --verbose）`);
}

/** 不参与声明对比的 at-rule 内容（keyframes/font-face/@property）。 */
const SKIPPED_AT_RULE_RE = /^@(?:-webkit-)?keyframes\b|^@font-face\b|^@property\b/i;

function stripCssComments(cssText) {
  return String(cssText ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
}

/** 找括号/引号层级之外的第一个 `:`（区分选择器伪类与声明）。 */
function findTopLevelColon(text) {
  let depth = 0;
  let quote = '';
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quote) {
      if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '(' || char === '[') depth++;
    if (char === ')' || char === ']') depth = Math.max(0, depth - 1);
    if (char === ':' && depth === 0) return index;
  }
  return -1;
}

/**
 * 解析 CSS（支持 @layer 分组、CSS 嵌套、@media/@container/@supports），
 * 扁平化为「选择器路径 + 声明」列表。keyframes 等跳过。
 * @param {string} cssText
 * @returns {{selector: string, prop: string, value: string}[]}
 */
export function parseCssDeclarations(cssText) {
  const text = stripCssComments(cssText);
  const stack = [];
  const declarations = [];
  let buffer = '';
  let index = 0;

  const currentSelector = () =>
    stack
      .filter(entry => entry.kind === 'rule')
      .map(entry => entry.prelude)
      .join(' ');
  const insideSkippedAtRule = () =>
    stack.some(entry => entry.kind === 'at' && SKIPPED_AT_RULE_RE.test(entry.prelude));

  const flush = segment => {
    const trimmed = segment.trim();
    if (!trimmed) return;
    const colon = findTopLevelColon(trimmed);
    if (colon <= 0) return;
    const prop = normalizePropertyName(trimmed.slice(0, colon).trim());
    const value = trimmed.slice(colon + 1).trim();
    if (!value) return;
    if (insideSkippedAtRule()) return;
    declarations.push({selector: currentSelector() || '(root)', prop, value});
  };

  while (index < text.length) {
    const char = text[index];
    if (char === '{') {
      const prelude = buffer.trim();
      buffer = '';
      stack.push({kind: prelude.startsWith('@') ? 'at' : 'rule', prelude});
      index++;
      continue;
    }
    if (char === ';') {
      flush(buffer);
      buffer = '';
      index++;
      continue;
    }
    if (char === '}') {
      flush(buffer);
      buffer = '';
      stack.pop();
      index++;
      continue;
    }
    buffer += char;
    index++;
  }
  return declarations;
}

/** 从 .vue 源文件里抽取全部 `<style>` 块。 */
export function extractStyleBlocks(sfcSource, fileName = 'component.vue') {
  const blocks = [];
  const regex = /<style([^>]*)>([\s\S]*?)<\/style>/gi;
  let match;
  while ((match = regex.exec(sfcSource)) !== null) {
    blocks.push({
      fileName,
      attrs: (match[1] ?? '').trim(),
      scoped: /\bscoped\b/i.test(match[1] ?? ''),
      css: match[2] ?? '',
    });
  }
  return blocks;
}

async function collectVueCss(component) {
  const dir = join(COMPONENTS_DIR, component);
  const files = (await readdir(dir)).filter(name => name.endsWith('.vue')).sort();
  // Headless components can render through a composable without a Vue SFC.
  // Only collect stylesheets that really are imported by their implementation.
  if (files.length === 0) {
    const imported = new Set();
    for (const file of await readdir(dir)) {
      if (!file.endsWith('.ts') || SKIP_IMPLEMENTATION_FILE_RE.test(file)) continue;
      const source = await readFile(join(dir, file), 'utf8');
      for (const [, path] of source.matchAll(/^\s*import\s*['"](\.\/[^/'"]+\.css)['"]/gm)) imported.add(path);
    }
    return Promise.all([...imported].sort().map(async fileName => ({
      fileName, attrs: '', scoped: false, css: await readFile(join(dir, fileName), 'utf8'),
    })));
  }
  const blocks = [];
  const externalStyles = new Set();
  for (const fileName of files) {
    const source = await readFile(join(dir, fileName), 'utf8');
    for (const block of extractStyleBlocks(source, fileName)) {
      const stylesheet = /(?:^|\s)src\s*=\s*["'](\.\.?\/[^"']+\.css)["']/.exec(block.attrs)?.[1];
      if (stylesheet) {
        const path = join(dir, stylesheet);
        if (!block.scoped && externalStyles.has(path)) continue;
        if (!block.scoped) externalStyles.add(path);
        block.css = await readFile(path, 'utf8');
      }
      blocks.push(block);
    }
  }
  return blocks;
}

async function walkSourceFiles(dir, out = []) {
  const entries = await readdir(dir, {withFileTypes: true});
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      await walkSourceFiles(fullPath, out);
      continue;
    }
    if (!/\.(ts|tsx)$/i.test(entry.name)) continue;
    if (/\.(test|spec)\./i.test(entry.name)) continue;
    if (/\.d\.ts$/i.test(entry.name)) continue;
    if (/\.perf\.test\./i.test(entry.name)) continue;
    out.push(fullPath);
  }
  return out;
}

async function extractOfficial(component) {
  const dir = join(OFFICIAL_SRC_DIR, component);
  let files;
  try {
    files = await walkSourceFiles(dir);
  } catch (error) {
    throw new Error(`官方组件目录不存在或不可读: ${dir}（${error.code ?? error.message}）`);
  }
  if (files.length === 0) throw new Error(`官方组件目录没有 .ts/.tsx 源文件: ${dir}`);

  const groups = [];
  const warnings = [];
  const usedFiles = [];
  for (const file of files.sort()) {
    const sourceText = await readFile(file, 'utf8');
    const {groups: fileGroups, warnings: fileWarnings} = extractStylexStyles(
      sourceText,
      file,
    );
    warnings.push(...fileWarnings);
    if (fileGroups.length > 0) {
      usedFiles.push(relative(ROOT, file));
      groups.push(...fileGroups.map(group => ({...group, file: relative(ROOT, file)})));
    }
  }
  if (groups.length === 0) {
    throw new Error(
      `未能从官方源码提取 stylex.create 声明（${files.length} 个文件）：${relative(ROOT, dir)}`,
    );
  }
  return {groups, warnings, files: usedFiles, dir};
}

/** 官方样式组 → 可按 style key 报告的比较单元。 */
function buildOfficialEntries(groups) {
  const keyCount = new Map();
  for (const group of groups) {
    for (const key of group.keys) {
      keyCount.set(key.key, (keyCount.get(key.key) ?? 0) + 1);
    }
  }
  const entries = [];
  for (const group of groups) {
    for (const key of group.keys) {
      const label = keyCount.get(key.key) > 1 ? `${group.styleVar}.${key.key}` : key.key;
      entries.push({
        label,
        group: group.styleVar,
        selectors: [],
        key: key.key,
        dynamic: key.dynamic,
        file: group.file,
        declarations: key.declarations.map(declaration => ({
          prop: stylexCompiledPropertyName(declaration.prop),
          rawProp: declaration.prop,
          value: declaration.unresolved
            ? null
            : normalizeCssValue(declaration.prop, declaration.value),
          unresolved: declaration.unresolved,
          expression: declaration.expression,
          path: declaration.path,
        })),
      });
    }
  }
  return entries;
}

function aggregateDeclarations(declarations) {
  const map = new Map();
  for (const declaration of declarations) {
    if (!map.has(declaration.prop)) map.set(declaration.prop, new Set());
    // 两侧都用同一套值等价归一化（README §4：`8` ≡ `8px`、`0` ≡ `0px`、空白/引号）。
    // 官方 spec 的值在 normalizeSpecEntries 里已归一化；我们的 CSS 原样解析，必须
    // 在这里补上，否则 `0s` vs `0`、多行 `color-mix(…)` 的空白会变成假 ⚠️。
    map.get(declaration.prop).add(
      normalizeCssValue(declaration.prop, declaration.value),
    );
  }
  return map;
}

function aggregateOfficial(entries) {
  const resolved = new Map(); // prop -> Set(value)
  const unresolved = new Map(); // prop -> Set(expression)
  for (const entry of entries) {
    for (const declaration of entry.declarations) {
      if (declaration.unresolved) {
        if (!unresolved.has(declaration.prop)) unresolved.set(declaration.prop, new Set());
        unresolved.get(declaration.prop).add(declaration.expression || '(unresolved)');
        continue;
      }
      if (!resolved.has(declaration.prop)) resolved.set(declaration.prop, new Set());
      resolved.get(declaration.prop).add(declaration.value);
    }
  }
  return {resolved, unresolved};
}

const DYNAMIC_VAR_RE = /^var\(--[a-z0-9-]+\)$/;

/**
 * 比较单个 style key（声明属性集合 + 值），返回 {status, issues, notes, placeholder}。
 *
 * `oursByProp` 是全部规则的声明聚合；`reachableByProp` 只含**可被模板渲染**的规则
 * 的声明聚合。两者都有、但只出现在不可达规则里的声明，记 ⚠️「声明面占位（无实现）」
 * 而不是 ✅。
 */
function compareEntry(
  entry,
  oursByProp,
  reachableByProp = oursByProp,
  unreachableByProp = new Map(),
) {
  const issues = [];
  const notes = [];
  const placeholderSeen = new Set();
  const addPlaceholder = prop => {
    placeholderSeen.add(prop);
    issues.push({type: 'placeholder', prop});
  };
  for (const declaration of entry.declarations) {
    if (declaration.prop.startsWith('--')) {
      // StyleX 里的自定义属性声明（动态变量）通常以类声明 + 内联变量呈现，
      // Vue 侧对应 var() 引用。仅检查存在性。
      if (!oursByProp.has(declaration.prop)) {
        issues.push({
          type: 'missing',
          prop: declaration.prop,
          expected: declaration.unresolved ? declaration.expression : declaration.value,
        });
      }
      continue;
    }
    const reachableValues = reachableByProp.get(declaration.prop);
    const allValues = oursByProp.get(declaration.prop);
    if (!allValues || allValues.size === 0) {
      issues.push({
        type: 'missing',
        prop: declaration.prop,
        expected: declaration.unresolved ? declaration.expression : declaration.value,
      });
      continue;
    }
    if (declaration.unresolved) {
      const varRef = reachableValues
        ? [...reachableValues].find(value => DYNAMIC_VAR_RE.test(value))
        : undefined;
      if (varRef) {
        notes.push(
          `${declaration.prop}: 官方动态值 ${declaration.expression || '(unresolved)'} → ${varRef}（ADR-4：CSS 变量 + 类规则；已批准模式）`,
        );
      } else if (!reachableValues || reachableValues.size === 0) {
        addPlaceholder(declaration.prop);
      } else {
        notes.push(
          `${declaration.prop}: 官方值 ${declaration.expression || '(unresolved)'} 无法在源码层解析，当前值为 ${[...reachableValues].join(' | ')}（需人工核对）`,
        );
      }
      continue;
    }
    if (reachableValues && reachableValues.has(declaration.value)) {
      continue;
    }
    // 该值只出现在不可达规则里 → 声明面占位（不是实现）。
    if (allValues.has(declaration.value)) {
      addPlaceholder(declaration.prop);
      continue;
    }
    if (reachableValues && reachableValues.size > 0) {
      notes.push(
        `${declaration.prop}: 值不一致（官方 ${JSON.stringify(declaration.value)} / 我们 ${JSON.stringify([...reachableValues])}）`,
      );
      issues.push({
        type: 'value',
        prop: declaration.prop,
        expected: declaration.value,
        actual: [...reachableValues],
      });
      continue;
    }
    // 属性只存在于不可达规则里（值也对不上）→ 同样是占位。
    addPlaceholder(declaration.prop);
  }
  const placeholder = issues.some(issue => issue.type === 'placeholder');
  if (placeholder) {
    const props = [...placeholderSeen];
    const selectors = [
      ...new Set(
        props.flatMap(prop => [...(unreachableByProp.get(prop) ?? [])]),
      ),
    ];
    const shown = selectors.slice(0, 3);
    notes.push(
      `声明面占位（无实现）：${props.join(', ')} 只出现在不会被任何 .vue 模板渲染的选择器里` +
        (shown.length > 0
          ? `（${shown.join(' , ')}${selectors.length > 3 ? ' …' : ''}；--verbose 看全部不可渲染选择器）`
          : ''),
    );
  }
  let status = '✅';
  if (issues.some(issue => issue.type === 'missing')) status = '❌';
  else if (issues.length > 0 || notes.length > 0) status = '⚠️';
  return {
    status,
    issues,
    notes,
    placeholder,
    declarationCount: entry.declarations.length,
  };
}

function normalizeSelector(selector) {
  return String(selector ?? '')
    .replace(/["']/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([>+~])\s*/g, '$1')
    .trim();
}

function findRulesForSelector(selector, rules) {
  const wanted = normalizeSelector(selector);
  if (!wanted) return [];
  return rules.filter(rule => {
    const candidate = normalizeSelector(rule.selector);
    return candidate === wanted || candidate.includes(wanted);
  });
}

// =============================================================================
// 声明必须可渲染（placeholder / 声明面占位）
// =============================================================================
/**
 * 判定「官方 spec 有该 style key、我们 CSS 里也有满足它的声明，但那些声明只出现在
 * **任何 .vue 模板都不会渲染**的选择器里」的情况 —— 这不是实现，只是声明面占位
 * （为了对齐 L3 而抄了官方样式，DOM 尚未移植）。它不再算 ✅，而是 ⚠️。
 *
 * 做法：
 * 1. 从组件目录的实现文件（`.vue`/`.ts`，排除 `<style>` 块、测试、fixtures）收集
 *    **可发射的类名**：精确字面量 + 动态前缀（模板字符串 / 字符串拼接片段）；
 * 2. 跨组件的**稳定基类**（`astryx-<name>`，不含 `__`/`--`）视为可达：CSS 里
 *    `.astryx-markdown-table .astryx-table` 这类规则由子组件渲染，不是占位；
 * 3. 一条规则的每个 class token 都可达 → 该规则可达；逗号选择器组里任一分支可达即可。
 *
 * 已知限制（记录在 README §7）：
 * - `data-*` / `aria-*` 属性选择器不参与可达性判定：data-* 由 `themeProps()` 计算属性
 *   输出，源码里通常没有字面量，误判成本太高；
 * - 动态类只能按前缀放宽：`astryx-x__${k}` 会让所有 `astryx-x__*` 视为可达；
 * - 「另一个组件渲染的稳定基类」被一律视为可达，因此跨组件的伪占位可能漏检。
 */
const IMPLEMENTATION_FILE_RE = /\.(vue|ts)$/i;
const SKIP_IMPLEMENTATION_FILE_RE = /(\.(?:test|spec|fixtures|perf)\.|\.d\.ts$)/i;
const STYLE_BLOCK_RE = /<style\b[^>]*>[\s\S]*?<\/style>/gi;
/** 类名 token：基础名 + 可选的 `__part` / `--modifier`（与契约 §3.12 的命名一致）。 */
const CLASS_TOKEN_RE = /astryx-[a-z0-9]+(?:-[a-z0-9]+)*(?:(?:__|--)[a-z0-9_-]+)?/g;
/** 选择器里的 class 选择器（`.5` 这类数字不会被误当类名）。 */
const SELECTOR_CLASS_RE = /\.(-?[_a-zA-Z][A-Za-z0-9_-]*)/g;
/**
 * 稳定类名的运行时构造调用（命名唯一事实来源）：`themeProps('bottom-sheet')` /
 * `stableClassName('bottom-sheet')` → `astryx-bottom-sheet`。源码里没有类名字面量，
 * 必须解析实参，否则根类（`.astryx-blockquote` 等）会被误判为不可渲染。
 */
const THEME_CLASS_CALL_RE = /\b(?:themeProps|stableClassName)\(\s*['"]([a-z0-9-]+)['"]/g;
/** 组件实现文件里的 import 说明符（跨组件内部类可达性判定用）。 */
const IMPORT_SPECIFIER_RE = /\bfrom\s+['"]([^'"]+)['"]/g;

/** 去掉 SFC 的 `<style>` 块：只从模板/脚本判断「能渲染什么」。 */
function stripStyleBlocks(source) {
  return String(source ?? '').replace(STYLE_BLOCK_RE, '');
}

async function walkImplementationFiles(dir, out = []) {
  const entries = await readdir(dir, {withFileTypes: true});
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__tests__') continue;
      await walkImplementationFiles(fullPath, out);
      continue;
    }
    if (!IMPLEMENTATION_FILE_RE.test(entry.name)) continue;
    if (SKIP_IMPLEMENTATION_FILE_RE.test(entry.name)) continue;
    out.push(fullPath);
  }
  return out;
}

/**
 * 把一段实现源码里的 `astryx-*` 字面量分成「精确类名」与「动态前缀」。
 * @param {string} source
 * @returns {{exact: Set<string>, prefixes: Set<string>}}
 */
function collectClassTokens(source) {
  const exact = new Set();
  const prefixes = new Set();
  const text = String(source ?? '');
  CLASS_TOKEN_RE.lastIndex = 0;
  let match;
  while ((match = CLASS_TOKEN_RE.exec(text)) !== null) {
    const token = match[0];
    const end = match.index + token.length;
    // 跳过 data-astryx-* 这类私有属性名里嵌的 token（不是类名）。
    if (text.slice(Math.max(0, match.index - 5), match.index) === 'data-') continue;
    const rest = text.slice(end);
    // 模板字符串插值：`astryx-x__${k}` / `astryx-x-${k}`
    if (rest.startsWith('${')) {
      prefixes.add(token);
      continue;
    }
    // 分隔符之后是插值或字符串拼接：`astryx-x__${k}`、`'astryx-x--' + k`
    const sep = /^(?:__|--|-)/.exec(rest);
    if (sep) {
      const afterSep = rest.slice(sep[0].length);
      const literal = /^[a-z0-9_-]*/.exec(afterSep)?.[0] ?? '';
      const afterLiteral = afterSep.slice(literal.length);
      if (afterLiteral.startsWith('${') || /^['"`]\s*\+/.test(afterLiteral)) {
        prefixes.add(token + sep[0] + literal);
        continue;
      }
    }
    // 拼接片段本身以分隔符结尾：`'astryx-x--' + k`
    if (/[-_]$/.test(token)) {
      prefixes.add(token);
      continue;
    }
    exact.add(token);
  }
  // `themeProps('x')` / `stableClassName('x')` → 稳定类 `astryx-x`（无字面量类名）。
  THEME_CLASS_CALL_RE.lastIndex = 0;
  while ((match = THEME_CLASS_CALL_RE.exec(text)) !== null) {
    exact.add(`astryx-${match[1]}`);
  }
  return {exact, prefixes};
}

function classTokenIsReachable(token, emission) {
  if (emission.exact.has(token)) return true;
  for (const prefix of emission.prefixes) {
    if (token.length > prefix.length && token.startsWith(prefix)) return true;
  }
  // 子组件渲染的内部类：本组件 import 的组件（传递闭包）能够发射的类也算可达，
  // 例如 Tokenizer 的 `.astryx-base-typeahead__input`（由 Typeahead/BaseTypeahead 渲染）。
  if (emission.importedExact?.has(token)) return true;
  for (const prefix of emission.importedPrefixes ?? []) {
    if (token.length > prefix.length && token.startsWith(prefix)) return true;
  }
  // 跨组件稳定基类（无 `__`/`--`）由子组件渲染，例如 `.astryx-markdown-table .astryx-table`。
  if (!token.includes('__') && !token.includes('--')) {
    return emission.globalStable.has(token);
  }
  return false;
}

/** 逗号分隔的选择器组（忽略 `:is(a, b)` 内部的逗号）。 */
function splitSelectorAlternatives(selector) {
  const parts = [];
  let depth = 0;
  let buffer = '';
  for (const char of String(selector ?? '')) {
    if (char === '(' || char === '[') depth++;
    else if (char === ')' || char === ']') depth = Math.max(0, depth - 1);
    if (char === ',' && depth === 0) {
      parts.push(buffer);
      buffer = '';
    } else {
      buffer += char;
    }
  }
  if (buffer.trim()) parts.push(buffer);
  return parts;
}

/** 选择器组是否至少有一个分支的所有 class token 都可发射。 */
function selectorIsReachable(selector, emission) {
  const alternatives = splitSelectorAlternatives(selector);
  if (alternatives.length === 0) return true;
  return alternatives.some(alternative => {
    SELECTOR_CLASS_RE.lastIndex = 0;
    let match;
    while ((match = SELECTOR_CLASS_RE.exec(alternative)) !== null) {
      if (!classTokenIsReachable(match[1], emission)) return false;
    }
    // `:not([stylex-hack])` 之类的无 class 选择器不涉及类可达性。
    return true;
  });
}

const globalStableCache = new Map();
/** 所有组件实现源码里出现过的稳定基类（`astryx-<name>`，无 `__`/`--`）。 */
async function collectGlobalStableClasses() {
  if (globalStableCache.has('all')) return globalStableCache.get('all');
  const stable = new Set();
  const entries = await readdir(COMPONENTS_DIR, {withFileTypes: true});
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dir = join(COMPONENTS_DIR, entry.name);
    let files;
    try {
      files = await walkImplementationFiles(dir);
    } catch {
      continue;
    }
    for (const file of files) {
      const source = stripStyleBlocks(await readFile(file, 'utf8'));
      const tokens = collectClassTokens(source);
      for (const token of tokens.exact) {
        if (!token.includes('__') && !token.includes('--')) stable.add(token);
      }
      for (const prefix of tokens.prefixes) {
        // 前缀本身不构成稳定基类；只登记它的稳定基名部分。
        const base = /^astryx-[a-z0-9]+(?:-[a-z0-9]+)*/.exec(prefix)?.[0];
        if (base && !base.includes('__') && !base.includes('--')) stable.add(base);
      }
    }
  }
  globalStableCache.set('all', stable);
  return stable;
}

const localEmissionCache = new Map();
const allEmissionCache = new Map();

/** 每个组件目录自己的可发射类名（精确 + 动态前缀），全量扫描一次。 */
async function collectAllComponentEmission() {
  if (allEmissionCache.has('all')) return allEmissionCache.get('all');
  const map = new Map();
  const entries = await readdir(COMPONENTS_DIR, {withFileTypes: true});
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dir = join(COMPONENTS_DIR, entry.name);
    let files;
    try {
      files = await walkImplementationFiles(dir);
    } catch {
      continue;
    }
    const exact = new Set();
    const prefixes = new Set();
    for (const file of files) {
      const source = stripStyleBlocks(await readFile(file, 'utf8'));
      const tokens = collectClassTokens(source);
      for (const token of tokens.exact) exact.add(token);
      for (const prefix of tokens.prefixes) prefixes.add(prefix);
    }
    map.set(entry.name, {exact, prefixes, files});
  }
  allEmissionCache.set('all', map);
  return map;
}

/** 把 import 说明符解析为组件目录名（`../Typeahead` → `Typeahead`）；非组件 import 返回 null。 */
function resolveImportedComponent(specifier, fromFile) {
  const spec = String(specifier ?? '');
  if (!spec || spec.startsWith('node:')) return null;
  let resolved = null;
  if (spec.startsWith('.')) {
    resolved = resolve(dirname(fromFile), spec);
  } else {
    const marker = '/components/';
    const index = spec.indexOf(marker);
    if (index >= 0) resolved = join(COMPONENTS_DIR, spec.slice(index + marker.length));
    else if (spec.startsWith('@/components/')) {
      resolved = join(COMPONENTS_DIR, spec.slice('@/components/'.length));
    } else return null;
  }
  const rel = relative(COMPONENTS_DIR, resolved);
  if (!rel || rel.startsWith('..')) return null;
  const name = rel.split(sep)[0];
  return name || null;
}

const directImportCache = new Map();
/** 组件实现文件直接 import 的组件目录名。 */
async function collectDirectComponentImports(component, files) {
  if (directImportCache.has(component)) return directImportCache.get(component);
  const imports = new Set();
  for (const file of files ?? []) {
    const source = await readFile(file, 'utf8');
    IMPORT_SPECIFIER_RE.lastIndex = 0;
    let match;
    while ((match = IMPORT_SPECIFIER_RE.exec(source)) !== null) {
      const name = resolveImportedComponent(match[1], file);
      if (name && name !== component) imports.add(name);
    }
  }
  directImportCache.set(component, imports);
  return imports;
}

const importedClosureCache = new Map();
/** 组件 import 的组件传递闭包（用于跨组件内部类可达性）。 */
async function collectImportedComponentClosure(component) {
  if (importedClosureCache.has(component)) return importedClosureCache.get(component);
  const registry = await collectAllComponentEmission();
  const closure = new Set();
  const queue = [...(await collectDirectComponentImports(component, registry.get(component)?.files))];
  while (queue.length > 0) {
    const name = queue.pop();
    if (closure.has(name) || name === component) continue;
    const entry = registry.get(name);
    if (!entry) continue;
    closure.add(name);
    for (const child of await collectDirectComponentImports(name, entry.files)) {
      if (!closure.has(child)) queue.push(child);
    }
  }
  importedClosureCache.set(component, closure);
  return closure;
}

/** 组件本地可发射类名 + import 闭包可发射类名 + 全局稳定基类。 */
async function getEmission(component) {
  if (localEmissionCache.has(component)) return localEmissionCache.get(component);
  const dir = join(COMPONENTS_DIR, component);
  const files = await walkImplementationFiles(dir);
  const exact = new Set();
  const prefixes = new Set();
  for (const file of files) {
    const source = stripStyleBlocks(await readFile(file, 'utf8'));
    const tokens = collectClassTokens(source);
    for (const token of tokens.exact) exact.add(token);
    for (const prefix of tokens.prefixes) prefixes.add(prefix);
  }
  const importedExact = new Set();
  const importedPrefixes = new Set();
  const registry = await collectAllComponentEmission();
  for (const imported of await collectImportedComponentClosure(component)) {
    const entry = registry.get(imported);
    if (!entry) continue;
    for (const token of entry.exact) importedExact.add(token);
    for (const prefix of entry.prefixes) importedPrefixes.add(prefix);
  }
  const emission = {
    exact,
    prefixes,
    importedExact,
    importedPrefixes,
    globalStable: await collectGlobalStableClasses(),
  };
  localEmissionCache.set(component, emission);
  return emission;
}

/**
 * 把组件 CSS 规则分成可达 / 不可达两组，并算出两套声明聚合。
 * @returns {Promise<{rules: object[], reachableByProp: Map, unreachableSelectors: string[]}>}
 */
async function buildReachability(component, rules, extraExact = new Set()) {
  const baseEmission = await getEmission(component);
  const emission =
    extraExact.size === 0
      ? baseEmission
      : {
          ...baseEmission,
          exact: new Set([...baseEmission.exact, ...extraExact]),
        };
  const cache = new Map();
  const reachableRules = [];
  const reachableRuleSet = new Set();
  const unreachableRules = [];
  const unreachableSelectors = [];
  const seenUnreachable = new Set();
  for (const rule of rules) {
    let reachable = cache.get(rule.selector);
    if (reachable === undefined) {
      reachable = selectorIsReachable(rule.selector, emission);
      cache.set(rule.selector, reachable);
    }
    if (reachable) {
      reachableRules.push(rule);
      reachableRuleSet.add(rule);
    } else {
      unreachableRules.push(rule);
      if (!seenUnreachable.has(rule.selector)) {
        seenUnreachable.add(rule.selector);
        unreachableSelectors.push(rule.selector);
      }
    }
  }
  /** prop → 只出现在不可渲染规则里的选择器集合（给占位提示定位用）。 */
  const unreachableByProp = new Map();
  for (const rule of unreachableRules) {
    if (!unreachableByProp.has(rule.prop)) unreachableByProp.set(rule.prop, new Set());
    unreachableByProp.get(rule.prop).add(rule.selector);
  }
  return {
    rules: reachableRules,
    reachableRuleSet,
    reachableByProp: aggregateDeclarations(reachableRules),
    unreachableByProp,
    unreachableSelectors,
  };
}

// =============================================================================
// 正式 n/a 登记机制
// =============================================================================
/**
 * 组件目录下 `parity-css.config.json`（或 `docs/specs/css/<Name>.json` 顶层同名
 * 字段）可以正式登记「未移植子系统但保留了官方声明」的 n/a：
 *
 * ```json
 * {
 *   "n/a": true,
 *   "reason": "整个组件未移植，声明面按官方保留",
 *   "n/aKeys": {"bottomSheetTrigger": "bottom-sheet 呈现未移植（TEMP-PENDING）"},
 *   "renderClasses": {"astryx-x__part": "由 XX 组件在运行时拼接渲染（静态分析无法识别）"},
 *   "notes": ["可选：补充说明"]
 * }
 * ```
 *
 * - `n/a: true`：整个组件判 n/a（不算 ✅/❌，也不算失败）；
 * - `n/aKeys`：只登记某些 style key（按 spec 的 style key label 匹配）；
 * - `renderClasses`：可达性白名单——登记静态分析识别不到、但运行时会渲染的类名
 *   （工具误报兜底；每条必须写原因）。优先修工具（如 themeProps 解析），最后才用白名单。
 */
const PARITY_CONFIG_FILE = 'parity-css.config.json';

function normalizeRegistration(raw, sourceLabel) {
  const registration = {
    registeredNa: raw?.['n/a'] === true,
    reason: typeof raw?.reason === 'string' ? raw.reason : '',
    naKeys: new Map(),
    renderClasses: new Map(),
    extraProps: new Map(),
    notes: Array.isArray(raw?.notes) ? raw.notes.filter(note => typeof note === 'string') : [],
    errors: [],
    sourceLabel,
  };
  if (raw?.['n/a'] !== undefined && typeof raw['n/a'] !== 'boolean') {
    registration.errors.push('n/a 必须是布尔值');
  }
  if (registration.registeredNa && !registration.reason) {
    registration.errors.push('n/a: true 时必须提供 reason');
  }
  const naKeys = raw?.['n/aKeys'];
  if (naKeys !== undefined) {
    if (naKeys === null || typeof naKeys !== 'object' || Array.isArray(naKeys)) {
      registration.errors.push('n/aKeys 必须是 {styleKey: reason} 对象');
    } else {
      for (const [key, value] of Object.entries(naKeys)) {
        if (typeof value === 'string' && value.trim()) registration.naKeys.set(key, value.trim());
        else registration.errors.push(`n/aKeys["${key}"] 的 reason 必须是非空字符串`);
      }
    }
  }
  const renderClasses = raw?.renderClasses;
  if (renderClasses !== undefined) {
    if (renderClasses === null || typeof renderClasses !== 'object' || Array.isArray(renderClasses)) {
      registration.errors.push('renderClasses 必须是 {className: reason} 对象');
    } else {
      for (const [className, value] of Object.entries(renderClasses)) {
        if (!/^astryx-/.test(className)) {
          registration.errors.push(`renderClasses["${className}"] 必须是 astryx-* 类名`);
        } else if (typeof value === 'string' && value.trim()) {
          registration.renderClasses.set(className, value.trim());
        } else {
          registration.errors.push(`renderClasses["${className}"] 的 reason 必须是非空字符串`);
        }
      }
    }
  }
  const extraProps = raw?.extraProps;
  if (extraProps !== undefined) {
    if (extraProps === null || typeof extraProps !== 'object' || Array.isArray(extraProps)) {
      registration.errors.push('extraProps 必须是 {cssProperty: reason} 对象');
    } else {
      for (const [prop, value] of Object.entries(extraProps)) {
        if (typeof value === 'string' && value.trim()) registration.extraProps.set(prop, value.trim());
        else registration.errors.push(`extraProps["${prop}"] 的 reason 必须是非空字符串`);
      }
    }
  }
  return registration;
}

async function loadRegistration(component, specRaw) {
  const configPath = join(COMPONENTS_DIR, component, PARITY_CONFIG_FILE);
  const configLabel = relative(ROOT, configPath);
  let raw = null;
  let sourceLabel = null;
  try {
    raw = JSON.parse(await readFile(configPath, 'utf8'));
    sourceLabel = configLabel;
  } catch (error) {
    if (error.code !== 'ENOENT') {
      return {
        ...normalizeRegistration(null, configLabel),
        errors: [`${configLabel} 解析失败：${error.message}`],
      };
    }
  }
  if (
    raw === null &&
    specRaw &&
    (specRaw['n/a'] !== undefined ||
      specRaw['n/aKeys'] !== undefined ||
      specRaw['renderClasses'] !== undefined)
  ) {
    raw = specRaw;
    sourceLabel = `docs/specs/css/${component}.json`;
  }
  if (raw === null) {
    return normalizeRegistration(null, null);
  }
  return normalizeRegistration(raw, sourceLabel);
}

/** docs/specs/css/<Name>.json → 统一 entries（支持几种常见 schema）。 */
function normalizeSpecEntries(spec, component) {
  const entries = [];
  const pushEntry = (label, rawEntry, groupName) => {
    if (rawEntry == null) return;
    let rawDeclarations = rawEntry.declarations ?? rawEntry.decls ?? rawEntry;
    if (Array.isArray(rawDeclarations)) {
      const object = {};
      for (const item of rawDeclarations) {
        if (item && typeof item === 'object') {
          if (Object.prototype.hasOwnProperty.call(item, 'prop')) object[item.prop] = item.value;
          else if (Object.prototype.hasOwnProperty.call(item, 'property')) {
            object[item.property] = item.value;
          }
        }
      }
      rawDeclarations = object;
    }
    if (typeof rawDeclarations !== 'object' || rawDeclarations === null) return;
    const declarations = [];
    for (const [prop, rawValue] of Object.entries(rawDeclarations)) {
      if (['selector', 'selectors', 'file', 'source'].includes(prop)) continue;
      if (rawValue === null || rawValue === undefined) continue;
      let value = rawValue;
      let unresolved = false;
      let expression = '';
      if (typeof rawValue === 'object') {
        if ('value' in rawValue || 'unresolved' in rawValue || 'expression' in rawValue) {
          value = rawValue.value;
          unresolved = Boolean(rawValue.unresolved) || value === undefined || value === null;
          expression = rawValue.expression ?? '';
          if (unresolved && !expression && typeof value === 'string') expression = value;
        } else {
          // 条件值对象：取全部具体值
          for (const [condition, conditionValue] of Object.entries(rawValue)) {
            if (conditionValue === null || conditionValue === undefined) continue;
            declarations.push({
              prop: stylexCompiledPropertyName(prop),
              value: normalizeCssValue(prop, conditionValue),
              unresolved: false,
              expression: '',
            });
          }
          continue;
        }
      }
      declarations.push({
        prop: stylexCompiledPropertyName(prop),
        value: unresolved ? null : normalizeCssValue(prop, value),
        unresolved,
        expression,
      });
    }
    const selectorSource = rawEntry.selector ?? rawEntry.selectors ?? null;
    const selector = Array.isArray(selectorSource) ? selectorSource[0] : selectorSource;
    entries.push({
      label,
      group: groupName ?? 'spec',
      dynamic: /dynamic/i.test(label),
      selectors: selector ? (Array.isArray(selector) ? selector : [selector]) : [],
      declarations,
    });
  };

  if (spec.styleKeys && typeof spec.styleKeys === 'object') {
    for (const [label, rawEntry] of Object.entries(spec.styleKeys)) {
      pushEntry(label, rawEntry, 'styles');
    }
    return entries;
  }
  if (spec.styles && typeof spec.styles === 'object') {
    for (const [groupName, groupValue] of Object.entries(spec.styles)) {
      if (groupValue && typeof groupValue === 'object') {
        for (const [label, rawEntry] of Object.entries(groupValue)) {
          pushEntry(label, rawEntry, groupName);
        }
      }
    }
    return entries;
  }
  for (const [label, rawEntry] of Object.entries(spec)) {
    if (['component', 'source', 'apiVersion', 'extractedBy', 'type'].includes(label)) continue;
    pushEntry(label, rawEntry);
  }
  if (entries.length === 0) {
    throw new Error(`spec 文件中没有可解析的 style key（${component}）`);
  }
  return entries;
}

async function loadSpec(component) {
  const specPath = join(SPECS_DIR, `${component}.json`);
  let sourceText;
  try {
    sourceText = await readFile(specPath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
  const spec = JSON.parse(sourceText);
  return {
    path: relative(ROOT, specPath),
    source: spec.source ?? null,
    entries: normalizeSpecEntries(spec, component),
    raw: spec,
  };
}

/**
 * 递归收集 spec 的 `importedStyleModules` 所引用共享模块（utils.json / Text.json …）的
 * 全部声明属性名。用途：组件把共享 .stylex.ts 的声明内联进自己的 SFC 时（Vue 无法像
 * StyleX 那样跨模块复用 atom），这些声明不应被误判为「多余属性」。
 */
async function collectImportedSpecProps(rawSpec, depth = 0, seen = new Set()) {
  const props = new Set();
  if (!rawSpec || depth > 3) return props;
  const moduleSpecs = [
    ...new Set((rawSpec.importedStyleModules ?? []).map(item => item?.spec).filter(Boolean)),
  ];
  for (const moduleSpecName of moduleSpecs) {
    if (seen.has(moduleSpecName)) continue;
    seen.add(moduleSpecName);
    let moduleSpec;
    try {
      moduleSpec = JSON.parse(await readFile(join(SPECS_DIR, moduleSpecName), 'utf8'));
    } catch {
      continue;
    }
    const styleKeys = moduleSpec.styleKeys ?? {};
    for (const entry of Object.values(styleKeys)) {
      const declarations = entry?.declarations ?? entry;
      if (!declarations || typeof declarations !== 'object' || Array.isArray(declarations)) {
        continue;
      }
      for (const prop of Object.keys(declarations)) props.add(stylexCompiledPropertyName(prop));
    }
    const nested = await collectImportedSpecProps(moduleSpec, depth + 1, seen);
    for (const prop of nested) props.add(prop);
  }
  return props;
}

function formatValueForLog(value) {
  if (value === null || value === undefined) return '(unresolved)';
  if (Array.isArray(value)) return value.join(' | ');
  return String(value);
}

async function compareComponent(component) {
  const vueBlocks = await collectVueCss(component);
  const allCss = vueBlocks.map(block => block.css).join('\n');
  const rules = parseCssDeclarations(allCss);
  const oursByProp = aggregateDeclarations(rules);

  const spec = await loadSpec(component);
  // 正式 n/a 登记（组件目录 parity-css.config.json 或 spec 顶层字段）。
  const registration = await loadRegistration(component, spec?.raw ?? null);

  let entries;
  let dataSource;
  let official = null;
  let specSource = null;

  if (spec) {
    entries = spec.entries;
    dataSource = `spec: ${spec.path}`;
    specSource = spec.source;
  } else {
    official = await extractOfficial(component);
    entries = buildOfficialEntries(official.groups);
    dataSource = 'spec: live-extract (0.7.23)';
    specSource = official.files;
  }

  // 声明必须可渲染：把 CSS 规则分成「任何 .vue 模板都能渲染」与「声明面占位」两组。
  // `renderClasses` 是误报白名单（静态分析识别不到的运行时类名，需在 config 里写原因）。
  if (component === 'Swipe') {
    // SwipeActionsLayer composes this helper into each action after its own
    // StyleX styles. It is not part of the local Swipe style group.
    const focusVisible = (await loadSpec('utils'))?.raw.styleKeys.focusVisible;
    if (focusVisible?.group !== 'focusOutlineStyles') throw new Error('Missing swipe action focus ring');
    entries = [...entries, ...normalizeSpecEntries({styleKeys: {focusVisible}}, component)];
  }

  if (component === 'Heading') {
    // Heading has no local StyleX declarations. It consumes the Text groups
    // recorded by the importer. Check the declarations, not just their names.
    const shared = await loadSpec('Text');
    const imported = spec?.raw.importedStyleModules?.find(item => item.spec === 'Text.json');
    if (!shared || !imported?.names.length) throw new Error('Missing Heading text style dependencies');
    // The two type maps include Text-only variants such as body and code.
    // Heading indexes them exclusively after the upstream builtin type guard.
    const source = await readFile(join(OFFICIAL_SRC_DIR, 'Heading/Heading.tsx'), 'utf8');
    const union = source.match(/type BuiltinHeadingType\s*=\s*([^;]+);/)?.[1];
    const types = union?.split('|').map(item => item.trim().replace(/['"]/g, ''));
    if (!types?.length) throw new Error('Missing BuiltinHeadingType union');
    const typeGroups = ['sizeByTypeStyles', 'defaultWeightByTypeStyles'];
    const keys = Object.entries(shared.raw.styleKeys).filter(([key, entry]) =>
      entry.file === imported.module && imported.names.includes(entry.group) &&
      (!typeGroups.includes(entry.group) || types.includes(key.split('.').at(-1))));
    for (const group of typeGroups) {
      for (const type of types) {
        if (!keys.some(([key]) => key === group + '.' + type)) throw new Error('Missing heading style: ' + type);
      }
    }
    for (const group of imported.names) {
      if (!keys.some(([, entry]) => entry.group === group)) throw new Error('Missing text style group: ' + group);
    }
    entries = [...entries, ...normalizeSpecEntries({styleKeys: Object.fromEntries(keys)}, component)];
  }

  // AppShell applies layoutReset, a composition of two external StyleX groups.
  // Compare their values as well as their names, even when using cached specs.
  if (component === 'AppShell') {
    const layout = join(OFFICIAL_SRC_DIR, 'Layout');
    const shared = [];
    for (const name of ['overlayPaddingReset.stylex.ts', 'layoutReset.ts']) {
      const file = join(layout, name);
      const {groups} = extractStylexStyles(await readFile(file, 'utf8'), file);
      if (!groups.length) throw new Error(`Missing shared layout reset: ${name}`);
      shared.push(...groups);
    }
    entries = [...entries, ...buildOfficialEntries(shared)];
  }

  const reachability =
    rules.length > 0
      ? await buildReachability(component, rules, new Set(registration.renderClasses.keys()))
      : {rules: [], reachableByProp: new Map(), unreachableSelectors: []};
  const reachableRuleSet = new Set(reachability.rules);

  // 契约检查（与 style key 无关，先算）
  const contractIssues = [];
  if (vueBlocks.length > 0 && rules.length > 0) {
    if (vueBlocks.some(block => block.scoped)) {
      contractIssues.push({level: '❌', text: '存在 <style scoped>（契约 §3.3 要求非 scoped）'});
    }
    if (!/@layer\s+astryx-base\b/.test(allCss)) {
      contractIssues.push({level: '❌', text: '样式未包裹在 @layer astryx-base 中（ADR-3 / 契约 §3.3）'});
    }
  }
  const officialText = official
    ? (
        await Promise.all(
          official.files.map(file => readFile(join(ROOT, file), 'utf8').catch(() => '')),
        )
      ).join('\n')
    : '';
  if (/!important/.test(allCss) && !/!important/.test(officialText)) {
    contractIssues.push({level: '⚠️', text: '使用了 !important（官方源码没有；契约 §3.9）'});
  }
  for (const error of registration.errors) {
    contractIssues.push({level: '❌', text: `n/a 登记无效（${registration.sourceLabel ?? 'config'}）：${error}`});
  }

  // 正式 n/a：整个组件按登记跳过声明比较（不算 ✅/❌，也不算失败）。
  if (registration.registeredNa) {
    return {
      component,
      vueBlocks,
      rules,
      entries,
      results: [],
      extraProps: [],
      toleratedNotes: [],
      coverage: {
        status: 'registered-na',
        notes: [registration.reason, ...registration.notes],
      },
      contractIssues,
      dataSource,
      specSource,
      official,
      warnings: official?.warnings ?? [],
      registration,
      reachability,
      staleNaKeys: [],
      placeholderCount: 0,
      naKeyCount: 0,
    };
  }

  // spec 没有可用 style key 的三种情况：
  // 1. 官方与我们都没有声明 → n/a（组件无自有样式）；
  // 2. 样式来自 importedStyleModules（共享 .stylex.ts）→ 覆盖不足 ⚠️（不是实现缺陷，
  //    不能把共享模块的声明算成“多余属性”）；
  // 3. 官方确实没有样式、我们却有声明 → 真·多余声明 ❌。
  let coverage = null;
  if (entries.length === 0) {
    const importedModules = spec?.raw?.importedStyleModules ?? [];
    const importedSpecs = [...new Set(importedModules.map(item => item?.spec).filter(Boolean))];
    if (rules.length === 0) {
      coverage = {
        status: 'n/a',
        notes: ['组件无自有样式：官方 StyleX 无声明，Vue SFC <style> 也无声明（无需 L3 比较）'],
      };
    } else if (importedSpecs.length > 0) {
      coverage = {
        status: 'gap',
        notes: [
          `spec 无本地 styleKeys（样式来自共享模块：${importedSpecs.join(', ')}）`,
          'L3 覆盖不足：建议 gen:css-specs 展开 importedStyleModules 到组件实际使用点，或在 docs/parity/<Name>.md 登记未覆盖',
        ],
      };
    } else {
      coverage = {
        status: 'fail',
        notes: ['官方源码无 StyleX 声明，但我们的 <style> 有声明'],
        extraProps: [...oursByProp.keys()],
      };
    }
  }

  const extraProps = coverage ? (coverage.extraProps ?? []) : [];
  const toleratedNotes = [];
  const results = [];
  const reportExtras = {staleNaKeys: []};
  const registrationNotes = []; // 仅登记校验问题（未命中 key 等）；登记的说明文字单独打印
  if (!coverage) {
    const {resolved: officialResolved, unresolved: officialUnresolved} = aggregateOfficial(entries);
    const allOfficialProps = new Set([...officialResolved.keys(), ...officialUnresolved.keys()]);
    // 共享样式模块（官方 import 的 .stylex.ts）允许出现在我们的 SFC 里（Vue 需内联）
    const importedProps = spec ? await collectImportedSpecProps(spec.raw) : new Set();
    for (const prop of oursByProp.keys()) {
      if (!allOfficialProps.has(prop) && !importedProps.has(prop)) {
        if (registration.extraProps.has(prop)) {
          toleratedNotes.push(`extraProps 已登记 ${prop}：${registration.extraProps.get(prop)}`);
          continue;
        }
        // 抽取器对 `animationName: someKeyframesIdentifier` 这类无法静态求值的值会丢弃，
        // 因此官方 spec 可能缺 animation-name；若官方该 key 有其它 animation-* 声明，
        // 说明编译产物必然含 animation-name（StyleX 会输出），按 ⚠️ 容忍而非 ❌。
        const officialHasAnimationSibling = [...allOfficialProps].some(p =>
          ['animation', 'animation-duration', 'animation-timing-function', 'animation-iteration-count', 'animation-delay'].includes(p),
        );
        if (prop === 'animation-name' && officialHasAnimationSibling) {
          toleratedNotes.push('animation-name 由抽取器丢弃（官方为 keyframes 标识符），已按等价容忍');
          continue;
        }
        extraProps.push(prop);
      }
    }
    const matchedNaKeys = new Set();
    const staleNaKeys = [];
    /** 单个 style key 的比较（n/a 登记也要先比较，才能在实现落地后自动失效，不掩盖新实现）。 */
    const runEntryComparison = entry => {
      if (spec && entry.selectors.length > 0) {
        // spec 模式且带选择器：按选择器定位我们的规则后比较（选择器是 advisory）
        const matchedRules = [];
        for (const selector of entry.selectors) {
          matchedRules.push(...findRulesForSelector(selector, rules));
        }
        if (matchedRules.length === 0) {
          const aggregateResult = compareEntry(
            entry,
            oursByProp,
            reachability.reachableByProp,
            reachability.unreachableByProp,
          );
          return {
            status: aggregateResult.status === '❌' ? '❌' : '⚠️',
            issues: aggregateResult.issues,
            placeholder: aggregateResult.placeholder,
            notes: [
              ...aggregateResult.notes,
              `selector 未匹配：${entry.selectors.join(' | ')}（按聚合声明集比较）`,
            ],
          };
        }
        const matchedByProp = aggregateDeclarations(matchedRules);
        const matchedReachableByProp = aggregateDeclarations(
          matchedRules.filter(rule => reachableRuleSet.has(rule)),
        );
        const matchedResult = compareEntry(
          entry,
          matchedByProp,
          matchedReachableByProp,
          reachability.unreachableByProp,
        );
        return {
          status: matchedResult.status,
          issues: matchedResult.issues,
          notes: matchedResult.notes,
          placeholder: matchedResult.placeholder,
        };
      }
      const result = compareEntry(
        entry,
        oursByProp,
        reachability.reachableByProp,
        reachability.unreachableByProp,
      );
      return {
        status: result.status,
        issues: result.issues,
        notes: result.notes,
        placeholder: result.placeholder,
      };
    };
    for (const entry of entries) {
      // 正式 n/a 登记：未移植子系统但保留了官方声明。登记不是「跳过比较」——先比较，
      // 若该 key 已经可渲染（✅ 且非占位），说明实现已落地 → 登记自动失效并提示清理。
      const naReason = registration.naKeys.get(entry.label);
      if (naReason !== undefined) {
        matchedNaKeys.add(entry.label);
        const compared = runEntryComparison(entry);
        if (compared.status === '✅' && !compared.placeholder) {
          staleNaKeys.push(entry.label);
          results.push({
            entry,
            ...compared,
            notes: [
              ...compared.notes,
              'n/a 登记已失效（该 key 已可渲染，建议从 parity-css.config.json 移除）',
            ],
          });
        } else {
          results.push({
            entry,
            status: 'n/a',
            issues: [],
            notes: [`n/a（已登记）：${naReason}`],
            placeholder: false,
            registeredNa: true,
          });
        }
        continue;
      }
      results.push({entry, ...runEntryComparison(entry)});
    }
    for (const key of registration.naKeys.keys()) {
      if (!matchedNaKeys.has(key)) {
        registrationNotes.push(`⚠️ n/aKeys 未命中任何 style key：${key}（检查 key 拼写）`);
      }
    }
    reportExtras.staleNaKeys = staleNaKeys;
  }

  const placeholderResults = results.filter(result => result.placeholder);
  const naKeyResults = results.filter(result => result.registeredNa);

  return {
    component,
    vueBlocks,
    rules,
    entries,
    results,
    extraProps,
    toleratedNotes,
    coverage,
    contractIssues,
    dataSource,
    specSource,
    official,
    warnings: official?.warnings ?? [],
    registration,
    registrationNotes,
    reachability,
    staleNaKeys: reportExtras.staleNaKeys ?? [],
    placeholderCount: placeholderResults.length,
    naKeyCount: naKeyResults.length,
  };
}

function printComponentReport(report) {
  console.log(`  ${report.component}  [${report.dataSource}]`);
  if (report.specSource) {
    const sourceText = Array.isArray(report.specSource)
      ? report.specSource.join(', ')
      : report.specSource;
    if (sourceText) console.log(`    官方来源: ${sourceText}`);
  }
  if (report.registration?.sourceLabel) {
    console.log(`    n/a 登记: ${report.registration.sourceLabel}`);
  }
  for (const [className, reason] of report.registration?.renderClasses ?? []) {
    console.log(`    · 渲染白名单（renderClasses）: ${className} — ${reason}`);
  }
  for (const note of report.registration?.notes ?? []) {
    console.log(`    · 登记说明: ${note}`);
  }
  for (const note of report.registrationNotes ?? []) {
    console.log(`    ⚠️ 登记提示: ${note}`);
  }
  for (const key of report.staleNaKeys ?? []) {
    console.log(`    · n/a 登记已失效：${key}（该 key 已可渲染，建议移除登记）`);
  }
  const hasContractFailure = report.contractIssues.some(issue => issue.level === '❌');
  if (report.coverage) {
    const coverage = report.coverage;
    const coverageLabel =
      coverage.status === 'n/a'
        ? '无自有样式（n/a）'
        : coverage.status === 'registered-na'
          ? 'n/a（已登记）'
          : coverage.status === 'gap'
            ? '覆盖不足（非实现缺陷）'
            : '实现多余声明';
    const icon =
      coverage.status === 'n/a' || coverage.status === 'registered-na'
        ? '✅'
        : coverage.status === 'gap'
          ? '⚠️'
          : '❌';
    console.log(`    ${icon} ${coverageLabel}`);
    for (const note of coverage.notes) {
      console.log(`         ${coverage.status === 'gap' ? '⚠️' : '·'} ${note}`);
    }
    if (report.extraProps.length > 0) {
      console.log(`    ❌ 多余属性（我们 CSS 有、官方 StyleX 没有）: ${report.extraProps.join(', ')}`);
    }
    for (const warning of report.warnings) console.log(`    ⚠️ 提取提示: ${warning}`);
    for (const issue of report.contractIssues) {
      console.log(`    ${issue.level} 契约: ${issue.text}`);
    }
    const coverageState =
      coverage.status === 'n/a' || coverage.status === 'registered-na'
        ? '✅ n/a'
        : coverage.status === 'gap'
          ? '⚠️ 不足'
          : '❌';
    console.log(
      `    ── 汇总: keys 0 · 覆盖 ${coverageState} · @layer astryx-base ${coverage.status === 'n/a' || coverage.status === 'registered-na' ? 'n/a' : report.contractIssues.some(issue => issue.text.includes('@layer')) ? '❌' : '✅'}`,
    );
    return coverage.status === 'fail' || hasContractFailure;
  }
  const counts = {'✅': 0, '⚠️': 0, '❌': 0};
  for (const result of report.results) {
    if (result.status === 'n/a') {
      console.log(
        `    ✅ ${result.entry.label}（n/a 已登记） — ${result.entry.declarations.length} decls`,
      );
      for (const note of result.notes) console.log(`         · ${note}`);
      continue;
    }
    counts[result.status] = (counts[result.status] ?? 0) + 1;
    const valueInfo = result.issues
      .filter(issue => issue.type === 'missing')
      .map(issue => `缺失 ${issue.prop}`)
      .join('、');
    console.log(
      `    ${result.status} ${result.entry.label}${result.entry.dynamic ? ' (dynamic)' : ''} — ${result.entry.declarations.length} decls${valueInfo ? ` — ${valueInfo}` : ''}`,
    );
    for (const note of result.notes) {
      console.log(`         ${result.status === '⚠️' ? '⚠️' : '·'} ${note}`);
    }
    for (const issue of result.issues) {
      if (issue.type === 'missing') {
        console.log(
          `         ❌ 缺少属性 ${issue.prop}（官方 ${formatValueForLog(issue.expected)}）`,
        );
      }
    }
    if (verbose) {
      console.log(`         declarations: ${JSON.stringify(result.entry.declarations)}`);
    }
  }
  if (report.extraProps.length > 0) {
    console.log(`    ❌ 多余属性（我们 CSS 有、官方 StyleX 没有）: ${report.extraProps.join(', ')}`);
  }
  for (const warning of report.warnings) console.log(`    ⚠️ 提取提示: ${warning}`);
  for (const issue of report.contractIssues) {
    console.log(`    ${issue.level} 契约: ${issue.text}`);
  }
  if (verbose && report.reachability.unreachableSelectors.length > 0) {
    // --verbose 输出全部不可渲染选择器（默认报告只列前 3 个做提示）。
    console.log(
      `    ⚠️ 不可渲染选择器（${report.reachability.unreachableSelectors.length}）:`,
    );
    for (const selector of report.reachability.unreachableSelectors) {
      console.log(`         ${selector}`);
    }
  }
  const failed = counts['❌'] > 0 || report.extraProps.length > 0;
  const naKeyPart = report.naKeyCount > 0 ? ` · n/a(登记) ${report.naKeyCount}` : '';
  const placeholderPart =
    report.placeholderCount > 0 ? ` · ⚠️ 占位 ${report.placeholderCount}` : '';
  const stalePart =
    (report.staleNaKeys?.length ?? 0) > 0
      ? ` · n/a 失效 ${report.staleNaKeys.length}（可清理）`
      : '';
  console.log(
    `    ── 汇总: keys ${report.results.length} · ✅ ${counts['✅'] ?? 0} · ⚠️ ${counts['⚠️'] ?? 0} · ❌ ${counts['❌'] ?? 0}${naKeyPart}${placeholderPart}${stalePart} · 多余属性 ${report.extraProps.length} · @layer astryx-base ${report.contractIssues.some(issue => issue.text.includes('@layer')) ? '❌' : '✅'}`,
  );
  return failed || hasContractFailure;
}

async function discoverComponents() {
  const entries = await readdir(COMPONENTS_DIR, {withFileTypes: true});
  const components = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const files = await readdir(join(COMPONENTS_DIR, entry.name));
    if (!files.some(file => /\.(?:vue|css)$/.test(file))) continue;
    components.push(entry.name);
  }
  return components.sort();
}

function selectComponents(names) {
  if (filters.length === 0) return names;
  const wanted = filters.map(name => name.toLowerCase());
  const matched = names.filter(name => wanted.includes(name.toLowerCase()));
  const missing = filters.filter(
    name => !names.some(candidate => candidate.toLowerCase() === name.toLowerCase()),
  );
  if (missing.length > 0) console.warn(`⚠️  没有找到组件: ${missing.join(', ')}`);
  if (matched.length === 0) {
    throw new Error(`指定的组件均不存在: ${missing.join(', ')}`);
  }
  return matched;
}

async function main() {
  let components;
  try {
    components = selectComponents(await discoverComponents());
  } catch (error) {
    console.error(`❌ 无法确定要校验的组件: ${error.message}`);
    process.exitCode = 2;
    return;
  }
  if (components.length === 0) {
    console.log('parity:css — 没有发现带 .vue 的组件（扫描 packages/core/src/components/*）。');
    return;
  }

  console.log('parity:css (L3) — 官方 StyleX 声明集 vs Vue SFC <style> 声明集');
  console.log('值等价：8 ≡ 8px、0 ≡ 0px、引号/空白；缺失/多余属性 ❌，值不同 ⚠️\n');

  let failedComponents = 0;
  let coverageGaps = 0;
  let registeredNaComponents = 0;
  let naKeyComponents = 0;
  let placeholderComponents = 0;
  let staleRegistrations = 0;
  for (const component of components) {
    try {
      const report = await compareComponent(component);
      const failed = printComponentReport(report);
      if (failed) failedComponents++;
      else if (report.coverage?.status === 'gap') coverageGaps++;
      if (report.coverage?.status === 'registered-na') registeredNaComponents++;
      if (report.naKeyCount > 0) naKeyComponents++;
      if (report.placeholderCount > 0) placeholderComponents++;
      staleRegistrations += report.staleNaKeys?.length ?? 0;
    } catch (error) {
      failedComponents++;
      console.log(`  ${component}  ❌ ${error.message}\n`);
      if (process.env.PARITY_DEBUG) console.error(error.stack);
    }
  }

  console.log('──────────────────────────────────────────────');
  const extras = [];
  if (coverageGaps > 0) extras.push(`${coverageGaps} 个 ⚠️ 覆盖不足（共享样式模块，见 README）`);
  if (placeholderComponents > 0) {
    extras.push(`${placeholderComponents} 个 ⚠️ 声明面占位（无实现，见 README §4.3）`);
  }
  if (staleRegistrations > 0) {
    extras.push(`${staleRegistrations} 条 n/a 登记已失效（实现已落地，可移除登记）`);
  }
  if (naKeyComponents > 0) extras.push(`${naKeyComponents} 个含 n/a(登记) style key`);
  if (registeredNaComponents > 0) extras.push(`${registeredNaComponents} 个 n/a（已登记）`);
  console.log(
    `结果: 组件 ${components.length - failedComponents}/${components.length} 无 ❌ · ${failedComponents} 个存在 ❌${extras.length > 0 ? ` · ${extras.join(' · ')}` : ''}`,
  );
  if (failedComponents > 0) process.exitCode = 1;
}

main().catch(error => {
  console.error(`❌ parity:css 失败: ${error?.stack ?? error}`);
  process.exitCode = 2;
});

export {UNITLESS_PROPERTIES};
