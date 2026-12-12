// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file normalize.mjs
 * @output normalizeHtml / normalizeClassList / normalizeStyleAttribute /
 *         normalizeCssValue / isGeneratedId / diffTrees / formatTree
 * @position L2（DOM 结构级）一致性校验的归一化核心；也被 parity-css 复用来做值的等价归一化。
 *
 * 归一化目标：让「React 官方 SSR 输出」与「Vue SSR 输出」在同一份 fixtures 下可比。
 * 归一化规则（与 docs/06-verification.md 对齐）：
 * 1. 忽略官方 StyleX 原子类哈希（/^x[0-9a-z]+$/）与我们的内部类（astryx-<name>__*）；
 *    保留 .astryx-* 稳定类与调用方传入的普通类名。
 * 2. 属性按名字排序；class 内按字典序排序；style 解析为声明集后排序。
 * 3. style 中的自定义属性（CSS 变量）**忽略哈希变量名差异、保留存在性与数量**：
 *    自定义属性按（归一化后的）值排序，然后重命名为 --custom-0 … --custom-N。
 * 4. 空白归一：文本折叠连续空白并去掉首尾空白；空白文本节点丢弃。
 * 5. 忽略 React 注入的资源预加载 <link rel="preload">（React 19 SSR 会为 <img> 自动注入）
 *    与 React/Vue 注入的注释节点（<!-- --> / <!--[--> 等）。
 * 6. id 与引用型属性（`aria-labelledby/…`、`for`、`popovertarget`、`href="#…"`）：
 *    - **已存在的生成 id** 按文档顺序映射为 `id-0`、`id-1`…（React `_R_0_` ≡ Vue `v-0`）；
 *      只识别已知生成形态（`_R_[0-9A-Za-z]+` / `v-[0-9]+`，含嵌在语义前缀里的形式，
 *      如 `astryx-hint-_R_0_` ≡ `astryx-hint-v-0`）；**其它 id 字面值严格比较**，
 *      避免归一化掩盖真差异。
 *    - 只有完整的 React / Vue 自动生成 ID 允许在目标尚未挂载时按出现顺序映射为
 *      `#ref-0`、`#ref-1`…。同一 token 复用同一编号，两侧独立计数。
 *      显式引用保留字面值，引用位置、顺序和数量仍然参与比较。
 */

import {JSDOM} from 'jsdom';

/** 生成 id 的引用型属性：这些属性的值是 id 列表，需要与 id 归一化保持一致。 */
const ID_REFERENCE_ATTRIBUTES = new Set([
  'aria-labelledby',
  'aria-describedby',
  'aria-controls',
  'aria-owns',
  'aria-activedescendant',
  'aria-details',
  'aria-errormessage',
  'aria-flowto',
  'for',
  'form',
  'list',
  'headers',
  'popovertarget',
]);

/**
 * 已知生成 id 形态（`__` 边界用于避免把 `v-0abc` 之类字面 id 的前缀吃掉）：
 * - React 19 `useId()`：`_R_0_`、`_R_0H1_`、`_R_2ddH1_`（tree hash 编码在尾部）；
 * - Vue 3.5 `useId()`：`v-0`、`v-1`…
 * 允许它们出现在语义前缀之后（`astryx-step-description-_R_0_`），只替换生成段、
 * 保留前缀（前缀差异仍会被严格比较）。
 */
const GENERATED_ID_TOKEN_PATTERN = '_R_[0-9A-Za-z]+_?(?![0-9A-Za-z])|v-[0-9]+(?![0-9A-Za-z])';
const GENERATED_ID_FULL_RE = /^(?:_R_[0-9A-Za-z]+_?|v-[0-9]+)$/;
// A missing target gives us no corroborating DOM id. Require the full Vue
// counter or React 19 base-32 tree path with its optional hook number. Caller
// prefixes, suffixes and malformed lookalikes must remain distinguishable.
const UNMOUNTED_FRAMEWORK_ID = /^(?:v-[0-9]+|_R_[0-9a-v]+(?:H[0-9a-v]+)?_)$/;

/** 是否整体是一个生成 id（用于文档顺序计数时的语义判断/测试可读性）。 */
export function isGeneratedId(value) {
  return GENERATED_ID_FULL_RE.test(String(value ?? ''));
}

/** 官方 StyleX 编译产物原子类：x1n2onr6、xh8yej3 … */
export const STYLEX_HASH_CLASS_RE = /^x[0-9a-z]+$/;
/** 我们的内部结构/修饰类：astryx-aspect-ratio__child、astryx-text--display-inline …
 * （BEM 的 `__` 元素与 `--` 修饰符，文档不承诺稳定，不参与 parity；
 * 官方主题契约只使用基础稳定类 `.astryx-<name>` + data-* 属性） */
export const INTERNAL_CLASS_RE = /^astryx-[a-z0-9-]+(?:__|--)[A-Za-z0-9_-]+$/;

/** `position: absolute` 的 `8` ≡ `8px`、`0` ≡ `0px` 等价规则只对这些「长度类」属性生效。 */
export const UNITLESS_PROPERTIES = new Set([
  'aspect-ratio',
  'border-image-outset',
  'border-image-slice',
  'border-image-width',
  'box-flex',
  'box-flex-group',
  'box-ordinal-group',
  'column-count',
  'columns',
  'flex',
  'flex-grow',
  'flex-shrink',
  'font-weight',
  'fill-opacity',
  'stroke-opacity',
  'stop-opacity',
  'animation-iteration-count',
  'animation-name',
  'will-change',
  'grid-area',
  'grid-column',
  'grid-column-end',
  'grid-column-start',
  'grid-row',
  'grid-row-end',
  'grid-row-start',
  '-webkit-line-clamp',
  'line-clamp',
  'line-height',
  'opacity',
  'order',
  'orphans',
  'scale',
  'tab-size',
  'widows',
  'z-index',
  'zoom',
]);

/** CSS 属性名归一化：camelCase → kebab-case，去空白转小写。 */
export function normalizePropertyName(name) {
  const trimmed = String(name).trim();
  if (trimmed.startsWith('--')) return trimmed;
  return trimmed
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/^ms-/, '-ms-')
    .toLowerCase();
}

/**
 * StyleX 编译期属性别名（kebab-case）：源名 → astryx.css 里实际输出的属性名。
 *
 * 取自 @stylexjs/babel-plugin 0.19.2 默认 `styleResolution: 'property-specificity'`
 * 的 `aliases` 表（`flatMapExpandedShorthands` 用它展开每个声明；官方构建未改
 * styleResolution）。只收单目标别名：`(v) => [['height', v]]`。块轴逻辑长属性与
 * 逻辑尺寸因此编译为物理名（`paddingBlockStart` → `padding-top`、`blockSize` →
 * `height`、`overflowInline` → `overflow-x`），astryx.css 不含任何源名。
 * normalize.test.mjs 逐条对照编译器源码与 astryx.css 校验本表。
 */
export const STYLEX_PROPERTY_ALIASES = Object.freeze({
  'block-size': 'height',
  'inline-size': 'width',
  'min-block-size': 'min-height',
  'min-inline-size': 'min-width',
  'max-block-size': 'max-height',
  'max-inline-size': 'max-width',
  'border-horizontal-width': 'border-inline-width',
  'border-horizontal-style': 'border-inline-style',
  'border-horizontal-color': 'border-inline-color',
  'border-vertical-width': 'border-block-width',
  'border-vertical-style': 'border-block-style',
  'border-vertical-color': 'border-block-color',
  'border-block-start-color': 'border-top-color',
  'border-block-end-color': 'border-bottom-color',
  'border-block-start-style': 'border-top-style',
  'border-block-end-style': 'border-bottom-style',
  'border-block-start-width': 'border-top-width',
  'border-block-end-width': 'border-bottom-width',
  'border-start-color': 'border-inline-start-color',
  'border-end-color': 'border-inline-end-color',
  'border-start-style': 'border-inline-start-style',
  'border-end-style': 'border-inline-end-style',
  'border-start-width': 'border-inline-start-width',
  'border-end-width': 'border-inline-end-width',
  'border-top-start-radius': 'border-start-start-radius',
  'border-top-end-radius': 'border-start-end-radius',
  'border-bottom-start-radius': 'border-end-start-radius',
  'border-bottom-end-radius': 'border-end-end-radius',
  'contain-intrinsic-block-size': 'contain-intrinsic-height',
  'contain-intrinsic-inline-size': 'contain-intrinsic-width',
  'margin-block-start': 'margin-top',
  'margin-block-end': 'margin-bottom',
  'margin-start': 'margin-inline-start',
  'margin-end': 'margin-inline-end',
  'margin-horizontal': 'margin-inline',
  'margin-vertical': 'margin-block',
  'overflow-block': 'overflow-y',
  'overflow-inline': 'overflow-x',
  'padding-block-start': 'padding-top',
  'padding-block-end': 'padding-bottom',
  'padding-start': 'padding-inline-start',
  'padding-end': 'padding-inline-end',
  'padding-horizontal': 'padding-inline',
  'padding-vertical': 'padding-block',
  'scroll-margin-block-start': 'scroll-margin-top',
  'scroll-margin-block-end': 'scroll-margin-bottom',
  'inset-block-start': 'top',
  'inset-block-end': 'bottom',
  start: 'inset-inline-start',
  end: 'inset-inline-end',
});

/**
 * 官方声明的编译后属性名：先 camel→kebab，再套 StyleX 编译期别名。
 * 自定义属性原样返回。parity-css 只对官方（StyleX 源）一侧调用它。
 */
export function stylexCompiledPropertyName(name) {
  const prop = normalizePropertyName(name);
  if (prop.startsWith('--')) return prop;
  return STYLEX_PROPERTY_ALIASES[prop] ?? prop;
}

/** 去掉值两端的引号（整体或每段引号），折叠空白。 */
function stripQuotes(value) {
  return value
    .replace(/'([^']*)'/g, '$1')
    .replace(/"([^"]*)"/g, '$1');
}

/**
 * CSS 值等价归一化（DOM 的 style 属性与 parity-css 共用）：
 * - 折叠空白、去首尾空白；
 * - `0` / `0px` / `0%` → `0`；
 * - 长度类属性的裸数字补 `px`（`8` ≡ `8px`）；
 * - 去掉值内的引号（`'Inter'` ≡ `Inter`）；
 * - 数字规范化（`1.50` → `1.5`，`1` 保持 `1`）。
 *
 * 注意：不改变颜色/关键字/var() 引用本身；`var(--x)` 与字面值不视为等价
 * （ADR-4 的动态 CSS 变量间接由 parity-css 单独判定为 ⚠️）。
 */
export function normalizeCssValue(property, rawValue) {
  const prop = normalizePropertyName(property);
  let value = String(rawValue ?? '').trim().replace(/\s+/g, ' ');
  if (value === '') return '';

  if (/^(["']).*\1$/.test(value) && value.length >= 2) {
    value = stripQuotes(value);
  } else if (/["']/.test(value)) {
    value = stripQuotes(value);
  }

  // 纯数值 / 0 特例
  const numeric = /^-?(?:\d+\.?\d*|\.\d+)$/;
  const numericWithUnit = /^(-?(?:\d+\.?\d*|\.\d+))(px|%|em|rem|vh|vw|vmin|vmax|ch|ex|deg|s|ms)$/;

  if (numeric.test(value)) {
    const num = Number(value);
    if (Number.isNaN(num)) return value;
    if (num === 0) return '0';
    // CSS 自定义属性的数值永远不补单位（`--x:1` 与 `--x:1px` 语义不同）
    if (prop.startsWith('--')) return formatNumber(num);
    if (!UNITLESS_PROPERTIES.has(prop)) return `${formatNumber(num)}px`;
    return formatNumber(num);
  }

  const unitMatch = value.match(numericWithUnit);
  if (unitMatch) {
    const num = Number(unitMatch[1]);
    if (Number.isNaN(num)) return value;
    // 自定义属性保留单位（`--x:0` 与 `--x:0px` 语义不同）
    if (prop.startsWith('--')) return `${formatNumber(num)}${unitMatch[2]}`;
    if (num === 0) return '0';
    return `${formatNumber(num)}${unitMatch[2]}`;
  }

  // var(--x, fallback) 等：只折叠空白，不改语义
  return value;
}

function formatNumber(num) {
  // 去掉浮点噪声但保持与输入一致的十进制表示：1.7777777777777777 原样保留
  if (Number.isInteger(num)) return String(num);
  return String(num);
}

/** 解析 `style="a:b; c:d"` 为声明列表（最后一个同名声明生效）。 */
export function parseStyleDeclarations(styleText) {
  /** @type {Map<string, string>} */
  const declarations = new Map();
  const text = String(styleText ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return declarations;
  for (const segment of splitTopLevel(text, ';')) {
    const trimmed = segment.trim();
    if (!trimmed) continue;
    const colon = trimmed.indexOf(':');
    if (colon <= 0) continue;
    const prop = normalizePropertyName(trimmed.slice(0, colon));
    const value = trimmed.slice(colon + 1).trim();
    if (!value) continue;
    declarations.set(prop, value);
  }
  return declarations;
}

/** 在括号/引号层级之外按分隔符切分（值里可能含 `,` `;` 等）。 */
function splitTopLevel(text, separator) {
  const parts = [];
  let depth = 0;
  let quote = '';
  let current = '';
  for (const char of text) {
    if (quote) {
      current += char;
      if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      current += char;
      continue;
    }
    if (char === '(' || char === '[') depth++;
    if (char === ')' || char === ']') depth = Math.max(0, depth - 1);
    if (char === separator && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  if (current !== '') parts.push(current);
  return parts;
}

/**
 * 归一化 style 属性。
 * 自定义属性忽略变量名差异、保留存在性/数量/值；普通声明按属性名排序。
 *
 * @returns {string | undefined} 归一化后的声明串；空 style 返回 undefined（视为无属性）。
 */
export function normalizeStyleAttribute(styleText) {
  const declarations = parseStyleDeclarations(styleText);
  if (declarations.size === 0) return undefined;

  /** @type {{value: string}[]} */
  const customValues = [];
  /** @type {Map<string, string>} */
  const standard = new Map();
  for (const [prop, value] of declarations) {
    if (prop.startsWith('--')) {
      customValues.push({value: normalizeCssValue('--custom', value)});
    } else {
      standard.set(prop, normalizeCssValue(prop, value));
    }
  }

  const parts = [];
  // 忽略哈希变量名：按归一化值排序后重命名，使 `--x-aspectRatio` 与
  // `--astryx-aspect-ratio` 在数量与值一致时可比。名字差异本身不参与比较。
  customValues
    .map(entry => entry.value)
    .sort()
    .forEach((value, index) => parts.push(`--custom-${index}:${value}`));
  [...standard.keys()].sort().forEach(prop => parts.push(`${prop}:${standard.get(prop)}`));
  return parts.join(';');
}

/** 归一化 class 属性：丢弃 StyleX 哈希类与内部类，其余按字典序排序。 */
export function normalizeClassList(classText) {
  const classes = String(classText ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .filter(name => !STYLEX_HASH_CLASS_RE.test(name) && !INTERNAL_CLASS_RE.test(name));
  return [...new Set(classes)].sort().join(' ');
}

/** React 19 SSR 注入的资源预加载（`<link rel="preload" ...>`）不属于组件 DOM。 */
function isReactResourcePreload(element) {
  return (
    element.tagName === 'LINK' &&
    String(element.getAttribute('rel') ?? '').toLowerCase() === 'preload'
  );
}

function normalizeText(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * 把 id 字面值中的已知生成段（`_R_…` / `v-N`）替换为按文档顺序分配的 `id-N`。
 * 无生成段的 id 原样返回（严格比较）；语义前缀保留（`astryx-hint-` 差异仍可比）。
 */
function normalizeGeneratedIdValue(value, nextGeneratedId) {
  return String(value).replace(
    new RegExp(GENERATED_ID_TOKEN_PATTERN, 'g'),
    () => nextGeneratedId(),
  );
}

/**
 * 生成 id 的归一化映射：按文档顺序把**已知生成形态**的 id 映射为 `id-0`、`id-1`…
 *
 * 原因：React 19 `useId()` 产出 `_R_0_`、Vue `useId()` 产出 `v-0`；这是**框架产物**
 * 而非组件契约（官方 id 本身也不保证跨渲染稳定）。归一化后仍然保留「有 id」
 * 「有多少个 id」「aria 引用关系是否指向存在的 id」这些结构信息。
 *
 * 边界：不匹配已知生成形态的 id（调用方传入的 `id="email"`、`aria-labelledby`
 * 指向的显式 id 等）**保持字面值**，两侧必须逐字符相同——避免把真实差异
 * （例如一边有 id、另一边 id 拼写不同）归一化掉。
 */
function collectIdMap(rootElement) {
  const map = new Map();
  let generatedCount = 0;
  const walk = element => {
    const id = element.getAttribute('id');
    if (id && !map.has(id)) {
      map.set(id, normalizeGeneratedIdValue(id, () => `id-${generatedCount++}`));
    }
    for (const child of element.children) walk(child);
  };
  for (const child of rootElement.children) walk(child);
  return map;
}

/**
 * 引用型属性的归一化器。已有目标按文档中的 id 匹配，尚未挂载的框架 id
 * 按首次出现顺序分配编号，调用方指定的值保留原文。
 *
 * `href="#fragment"` 只归一化 fragment 部分（保留 `#` 前缀）；非 fragment href 不动。
 */
function createReferenceNormalizer(idMap) {
  let danglingCount = 0;
  /** @type {Map<string, string>} */
  const danglingTokens = new Map();
  const normalizeToken = token => {
    if (idMap.has(token)) return idMap.get(token);
    if (!UNMOUNTED_FRAMEWORK_ID.test(token)) return token;
    if (!danglingTokens.has(token)) {
      danglingTokens.set(token, `#ref-${danglingCount++}`);
    }
    return danglingTokens.get(token);
  };
  return (name, value) => {
    if (name === 'href') {
      const text = String(value);
      if (!text.startsWith('#')) return value;
      const fragment = text.slice(1);
      if (!fragment) return value;
      if (!idMap.has(fragment) && !UNMOUNTED_FRAMEWORK_ID.test(fragment)) return value;
      const normalizedFragment = normalizeToken(fragment);
      return idMap.has(fragment) ? `#${normalizedFragment}` : normalizedFragment;
    }
    return String(value)
      .split(/\s+/)
      .filter(Boolean)
      .map(normalizeToken)
      .join(' ');
  };
}

function normalizeAttributeValue(name, value, idMap, normalizeReference) {
  if (name === 'id') {
    return idMap.get(value) ?? value;
  }
  if (ID_REFERENCE_ATTRIBUTES.has(name) || (name === 'href' && String(value).startsWith('#'))) {
    return normalizeReference(name, value);
  }
  return value;
}

function normalizeElement(element, idMap, normalizeReference) {
  const attrs = {};
  const classValue = element.getAttribute('class');
  if (classValue != null) {
    const normalizedClass = normalizeClassList(classValue);
    if (normalizedClass) attrs.class = normalizedClass;
  }
  const styleValue = element.getAttribute('style');
  if (styleValue != null) {
    const normalizedStyle = normalizeStyleAttribute(styleValue);
    if (normalizedStyle) attrs.style = normalizedStyle;
  }
  // 属性名排序后遍历：悬空引用的「文档出现顺序」在两侧必须一致，不能依赖
  // React/Vue 各自的属性输出顺序（同一元素内按属性名规范化，跨元素按文档序）。
  const attributeNames = [...element.attributes]
    .map(attribute => attribute.name)
    .filter(name => name !== 'class' && name !== 'style')
    .sort();
  for (const name of attributeNames) {
    const attr = element.getAttributeNode(name);
    if (!attr) continue;
    // Framework-generated form group names carry the same identity relation
    // as generated ids. Keep literals intact and retain distinct group tokens.
    const generatedGroup = name === 'name' && element.tagName === 'INPUT' &&
      /^(radio|checkbox|hidden)$/.test(element.type) && GENERATED_ID_FULL_RE.test(attr.value) &&
      element.closest('.astryx-selectable-card-group') != null;
    attrs[name] = generatedGroup
      ? normalizeReference(name, attr.value)
      : normalizeAttributeValue(name, attr.value, idMap, normalizeReference);
  }
  // 属性排序，使序列化结果稳定可比
  const sortedAttrs = {};
  for (const key of Object.keys(attrs).sort()) sortedAttrs[key] = attrs[key];

  const children = [];
  for (const child of element.childNodes) {
    if (child.nodeType === 8) continue; // 注释节点（React/Vue 片段标记）
    if (child.nodeType === 3) {
      const text = normalizeText(child.nodeValue);
      if (text) children.push({type: 'text', text});
      continue;
    }
    if (child.nodeType === 1) {
      if (isReactResourcePreload(child)) continue;
      children.push(normalizeElement(child, idMap, normalizeReference));
    }
  }
  return {type: 'element', tag: element.tagName.toLowerCase(), attrs: sortedAttrs, children};
}

/**
 * HTML 片段 → 归一化树。
 * @param {string} html
 * @returns {{type: 'root', children: any[]}}
 */
export function normalizeHtml(html) {
  // matchMedia 等浏览器 API 在 jsdom 中按需补齐（官方组件 SSR 通常不访问，这里保持安全）
  const dom = new JSDOM(`<!doctype html><html><body>${html ?? ''}</body></html>`);
  const {document} = dom.window;
  const idMap = collectIdMap(document.body);
  const normalizeReference = createReferenceNormalizer(idMap);
  const root = {type: 'root', children: []};
  for (const child of document.body.childNodes) {
    if (child.nodeType === 8) continue;
    if (child.nodeType === 3) {
      const text = normalizeText(child.nodeValue);
      if (text) root.children.push({type: 'text', text});
      continue;
    }
    if (child.nodeType === 1) {
      if (isReactResourcePreload(child)) continue;
      root.children.push(normalizeElement(child, idMap, normalizeReference));
    }
  }
  dom.window.close();
  return root;
}

function describeValue(value) {
  if (value === undefined) return '(absent)';
  if (typeof value === 'string') return JSON.stringify(value);
  return JSON.stringify(value);
}

/**
 * 比较两棵归一化树，返回**首个差异**；一致返回 null。
 * @returns {null | {path: string, expected: any, actual: any, kind: string}}
 */
export function diffTrees(expected, actual, path = 'root') {
  if (!expected || !actual) {
    return {path, expected, actual, kind: 'missing-node'};
  }
  if (expected.type !== actual.type) {
    return {path, expected: expected.type, actual: actual.type, kind: 'node-type'};
  }
  if (expected.type === 'text') {
    if (expected.text !== actual.text) {
      return {path, expected: expected.text, actual: actual.text, kind: 'text'};
    }
    return null;
  }
  if (expected.type === 'element') {
    if (expected.tag !== actual.tag) {
      return {path, expected: `<${expected.tag}>`, actual: `<${actual.tag}>`, kind: 'tag'};
    }
    const expectedKeys = Object.keys(expected.attrs);
    const actualKeys = Object.keys(actual.attrs);
    for (const key of expectedKeys) {
      if (!(key in actual.attrs)) {
        return {
          path: `${path} > <${expected.tag}>@${key}`,
          expected: expected.attrs[key],
          actual: undefined,
          kind: 'attribute',
        };
      }
      if (expected.attrs[key] !== actual.attrs[key]) {
        return {
          path: `${path} > <${expected.tag}>@${key}`,
          expected: expected.attrs[key],
          actual: actual.attrs[key],
          kind: 'attribute',
        };
      }
    }
    for (const key of actualKeys) {
      if (!(key in expected.attrs)) {
        return {
          path: `${path} > <${expected.tag}>@${key}`,
          expected: undefined,
          actual: actual.attrs[key],
          kind: 'attribute',
        };
      }
    }
  }
  // root 与 element 都继续比较子节点（root 本身就是片段容器）
  if (expected.children && actual.children) {
    const length = Math.max(expected.children.length, actual.children.length);
    for (let index = 0; index < length; index++) {
      const expectedChild = expected.children[index];
      const actualChild = actual.children[index];
      if (!expectedChild || !actualChild) {
        return {
          path: `${path} > child[${index}]`,
          expected: expectedChild ? summarizeNode(expectedChild) : '(absent)',
          actual: actualChild ? summarizeNode(actualChild) : '(absent)',
          kind: 'children-length',
        };
      }
      const childDiff = diffTrees(expectedChild, actualChild, `${path} > child[${index}]`);
      if (childDiff) return childDiff;
    }
  }
  return null;
}

function summarizeNode(node) {
  if (node.type === 'text') return `text(${JSON.stringify(node.text)})`;
  if (node.type === 'element') return `<${node.tag}>`;
  return node.type;
}

/** 人类可读的归一化树（--verbose 输出）。 */
export function formatTree(node, indent = '') {
  if (node.type === 'text') return `${indent}${JSON.stringify(node.text)}`;
  if (node.type === 'root') {
    return node.children.map(child => formatTree(child, indent)).join('\n');
  }
  const attrs = Object.entries(node.attrs)
    .map(([key, value]) => ` ${key}=${JSON.stringify(value)}`)
    .join('');
  const head = `${indent}<${node.tag}${attrs}>`;
  if (node.children.length === 0) return head;
  return [head, ...node.children.map(child => formatTree(child, `${indent}  `))].join('\n');
}

/** 便于在失败信息里打印差异。 */
export function formatDiff(diff) {
  return [
    `  首个差异位置: ${diff.path} (${diff.kind})`,
    `  react(官方): ${describeValue(diff.expected)}`,
    `  vue(我们)  : ${describeValue(diff.actual)}`,
  ].join('\n');
}

export {splitTopLevel};
