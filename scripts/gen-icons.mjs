#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file gen-icons.mjs
 * @input
 *   - .reference/node_modules/@astryxdesign/core/src/Icon/defaultIcons.tsx（官方内置兜底图标，JSX 内联 SVG）
 *   - .reference/node_modules/@astryxdesign/theme-<slug>/src/icons.tsx（7 套官方主题的图标注册表，引用 lucide-react 组件）
 *   - .reference/node_modules/lucide-react/dist/esm/lucide-react.mjs + icons/*.mjs（主题图标的真实 SVG path 数据）
 * @output
 *   - packages/core/src/icons/generated.ts（自动生成，勿手改）：defaultIconGlyphs / lucideIconGlyphs /
 *     themeIconMappings / iconGeneration 元信息
 * @position 图标数据生成器。用 TypeScript AST（根 node_modules 的 typescript 5.9）静态解析官方源码，
 *   不执行任何官方 React 组件，保证结果确定、可重复（幂等）。
 *
 * 用法：
 *   node scripts/gen-icons.mjs            # 生成（内容无变化时不改写文件）
 *   node scripts/gen-icons.mjs --check    # 只校验磁盘文件是否与生成结果一致（CI/测试用）
 *   node scripts/gen-icons.mjs --json     # 打印生成数据（调试/外部核对用，不写文件）
 *
 * 解析失败项会写入 iconGeneration.unparsed，并以退出码 1 提示；生成文件仍会写出，便于排查。
 */

import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
export const root = join(scriptDir, '..');
const require = createRequire(join(root, 'package.json'));

/** TypeScript 只用根依赖里的 5.9（禁止升级到 7，与 vue-tsc 不兼容）。 */
const ts = require('typescript');

export const REFERENCE = join(root, '.reference', 'node_modules');
export const CORE_ICON_DIR = join(REFERENCE, '@astryxdesign', 'core-next', 'src', 'Icon');
export const THEME_SCOPE = join(REFERENCE, '@astryxdesign');
export const OUTPUT_FILE = join(root, 'packages', 'core', 'src', 'icons', 'generated.ts');

const OFFICIAL_CORE_VERSION = '0.7.23';
const LUCIDE_PACKAGE = 'lucide-react';

// =============================================================================
// 通用 AST 工具
// =============================================================================

/** 值保留为 DOM 属性名的 React SVG props（camelCase 会被误转 kebab）。 */
const PRESERVE_ATTRIBUTE_NAMES = new Set([
  'viewBox',
  'xmlns',
  'xmlnsXlink',
  'preserveAspectRatio',
  'patternUnits',
  'patternContentUnits',
  'patternTransform',
  'gradientUnits',
  'gradientTransform',
  'markerWidth',
  'markerHeight',
  'markerUnits',
  'refX',
  'refY',
  'spreadMethod',
  'startOffset',
  'textLength',
  'lengthAdjust',
  'baseFrequency',
  'numOctaves',
  'stitchTiles',
  'stdDeviation',
  'surfaceScale',
  'specularConstant',
  'specularExponent',
  'diffuseConstant',
  'kernelMatrix',
  'kernelUnitLength',
  'tableValues',
  'pointsAtX',
  'pointsAtY',
  'pointsAtZ',
  'xChannelSelector',
  'yChannelSelector',
]);

/** React 的 DOM 属性名（camelCase / 特殊名）→ DOM attribute 名。 */
export function toDomAttributeName(name) {
  if (PRESERVE_ATTRIBUTE_NAMES.has(name)) return name;
  if (name === 'className') return 'class';
  if (name === 'htmlFor') return 'for';
  if (name.startsWith('aria-') || name.startsWith('data-')) return name;
  if (/[A-Z]/.test(name)) {
    return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  }
  return name;
}

function parseSource(file, scriptKind = ts.ScriptKind.TSX) {
  return ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, scriptKind);
}

/** 找出 `const <name> = <ObjectLiteral>` 的初始化节点。 */
function findObjectVariable(sourceFile, name) {
  let found = null;
  const visit = (node) => {
    if (found) return;
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name) {
      const init = node.initializer;
      if (init && ts.isObjectLiteralExpression(init)) found = init;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}

function propertyKeyText(name) {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) {
    return name.text;
  }
  throw new Error(`不支持的属性名节点：${ts.SyntaxKind[name.kind]}`);
}

/** 静态求值表达式：只接受字面量、标识符引用、数组、对象字面量。 */
function evalExpression(expr, scope, file) {
  if (!expr) throw new Error('空表达式');
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) return expr.text;
  if (ts.isNumericLiteral(expr)) return Number(expr.text);
  if (expr.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (expr.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (ts.isIdentifier(expr)) {
    if (scope && Object.prototype.hasOwnProperty.call(scope, expr.text)) return scope[expr.text];
    throw new Error(`未知标识符 ${expr.text}（${file}）`);
  }
  if (ts.isParenthesizedExpression(expr)) return evalExpression(expr.expression, scope, file);
  if (ts.isAsExpression(expr) || ts.isSatisfiesExpression(expr)) {
    return evalExpression(expr.expression, scope, file);
  }
  if (ts.isTypeAssertionExpression(expr)) return evalExpression(expr.expression, scope, file);
  if (ts.isNonNullExpression(expr)) return evalExpression(expr.expression, scope, file);
  if (ts.isArrayLiteralExpression(expr)) {
    return expr.elements.map((element) => evalExpression(element, scope, file));
  }
  if (ts.isObjectLiteralExpression(expr)) {
    const out = {};
    for (const prop of expr.properties) {
      if (!ts.isPropertyAssignment(prop)) {
        throw new Error(`不支持的属性成员：${ts.SyntaxKind[prop.kind]}（${file}）`);
      }
      out[propertyKeyText(prop.name)] = evalExpression(prop.initializer, scope, file);
    }
    return out;
  }
  throw new Error(`不支持的表达式：${ts.SyntaxKind[expr.kind]}（${file}）`);
}

/** JSX 属性值 → 字符串；无 initializer 的布尔属性为 true。 */
function jsxAttributeValue(attr, file) {
  if (!attr.initializer) return true;
  const init = attr.initializer;
  if (ts.isStringLiteral(init)) return init.text;
  if (ts.isJsxExpression(init)) {
    if (!init.expression) return true;
    const value = evalExpression(init.expression, null, file);
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    return String(value);
  }
  throw new Error(`不支持的 JSX 属性值：${ts.SyntaxKind[init.kind]}（${file}）`);
}

/**
 * 把 JSX 元素（svg/path/rect/circle…）转成可渲染节点：
 * `{tag, attrs: {domName: string}, children: [...]}`。支持 `{...spread}` 展开已知对象。
 */
function jsxElementToNode(element, scope, file) {
  const isSelfClosing = ts.isJsxSelfClosingElement(element);
  const opening = isSelfClosing ? element : element.openingElement;
  const tag = opening.tagName.getText();
  const attrs = {};
  for (const attr of opening.attributes.properties) {
    if (ts.isJsxSpreadAttribute(attr)) {
      const spread = evalExpression(attr.expression, scope, file);
      if (spread == null || typeof spread !== 'object' || Array.isArray(spread)) {
        throw new Error(`spread 目标不是对象（${file}）`);
      }
      for (const [key, value] of Object.entries(spread)) {
        attrs[toDomAttributeName(key)] = typeof value === 'boolean' ? String(value) : String(value);
      }
      continue;
    }
    if (!ts.isJsxAttribute(attr)) throw new Error(`不支持的 JSX 属性（${file}）`);
    const name = attr.name.getText();
    const value = jsxAttributeValue(attr, file);
    attrs[toDomAttributeName(name)] = typeof value === 'boolean' ? String(value) : String(value);
  }
  const children = [];
  if (!isSelfClosing) {
    for (const child of element.children) {
      if (ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child)) {
        children.push(jsxElementToNode(child, scope, file));
      } else if (ts.isJsxText(child)) {
        const text = child.getText().trim();
        if (text) throw new Error(`不支持的 JSX 文本节点：${text.slice(0, 24)}（${file}）`);
      } else if (ts.isJsxExpression(child)) {
        if (child.expression) throw new Error(`不支持的 JSX 表达式子节点（${file}）`);
      }
    }
  }
  return {tag, attrs, children};
}

/** 从 svg 节点拆出 viewBox 与其余属性（生成的 IconGlyph 形状）。 */
function svgNodeToGlyph(node, name, file) {
  if (node.tag !== 'svg') throw new Error(`根元素不是 svg：${node.tag}（${file}）`);
  const viewBox = node.attrs.viewBox;
  if (!viewBox) throw new Error(`svg 缺少 viewBox：${name}（${file}）`);
  const attrs = {...node.attrs};
  delete attrs.viewBox;
  return {viewBox, attrs, nodes: node.children.map(stripChildren)};
}

function stripChildren(node) {
  const out = {tag: node.tag, attrs: node.attrs};
  if (node.children.length > 0) out.children = node.children.map(stripChildren);
  return out;
}

// =============================================================================
// 1. 官方内置兜底图标：core/src/Icon/defaultIcons.tsx
// =============================================================================

const DEFAULT_ICON_FILE = join(CORE_ICON_DIR, 'defaultIcons.tsx');

/** 官方 svgProps / solidSvgProps 对象字面量 → 属性表（DOM 名）。 */
function parseSvgPropsRecords(sourceFile, file) {
  const records = {};
  for (const name of ['svgProps', 'solidSvgProps']) {
    const objectLiteral = findObjectVariable(sourceFile, name);
    if (!objectLiteral) throw new Error(`找不到 ${name} 定义（${file}）`);
    const raw = evalExpression(objectLiteral, null, file);
    const attrs = {};
    for (const [key, value] of Object.entries(raw)) {
      attrs[toDomAttributeName(key)] = typeof value === 'boolean' ? String(value) : String(value);
    }
    records[name] = attrs;
  }
  return records;
}

export function parseDefaultIcons() {
  const file = DEFAULT_ICON_FILE;
  const unparsed = [];
  if (!existsSync(file)) {
    throw new Error(`缺少官方源码：${file}（先运行 node scripts/setup-reference.mjs）`);
  }
  const sourceFile = parseSource(file);
  const baseRecords = parseSvgPropsRecords(sourceFile, file);
  const iconProps = findObjectVariable(sourceFile, 'defaultIcons');
  if (!iconProps) throw new Error('找不到 defaultIcons 定义');

  const glyphs = {};
  const order = [];
  for (const prop of iconProps.properties) {
    const name = propertyKeyText(prop.name);
    try {
      if (!ts.isPropertyAssignment(prop)) throw new Error('不是属性赋值');
      const value = prop.initializer;
      let jsx = null;
      if (ts.isJsxElement(value) || ts.isJsxSelfClosingElement(value)) jsx = value;
      else if (ts.isParenthesizedExpression(value) && (ts.isJsxElement(value.expression) || ts.isJsxSelfClosingElement(value.expression))) jsx = value.expression;
      if (!jsx) throw new Error(`图标值不是 JSX：${ts.SyntaxKind[value.kind]}`);
      const node = jsxElementToNode(jsx, baseRecords, file);
      glyphs[name] = svgNodeToGlyph(node, name, file);
      order.push(name);
    } catch (error) {
      unparsed.push({file: relative(file), name, error: String(error && error.message ? error.message : error)});
    }
  }
  return {glyphs, order, unparsed, file};
}

// =============================================================================
// 2. 主题图标注册表：theme-*/src/icons.tsx
// =============================================================================

function listThemePackages() {
  const entries = readdirSync(THEME_SCOPE, {withFileTypes: true});
  return entries
    .filter((entry) => entry.name.startsWith('theme-'))
    .map((entry) => entry.name.slice('theme-'.length))
    .sort();
}

function resolveLucidePackageDir() {
  const pinned = join(REFERENCE, LUCIDE_PACKAGE);
  if (existsSync(join(pinned, 'package.json'))) return pinned;
  // 从官方主题包解析 lucide-react（pnpm 布局下 symlink 会指向真实安装目录）。
  const themeDir = join(THEME_SCOPE, 'theme-neutral');
  try {
    const pkgJson = require.resolve(`${LUCIDE_PACKAGE}/package.json`, {paths: [themeDir]});
    return dirname(pkgJson);
  } catch {
    // 退化：在 .reference/node_modules/.pnpm 中查找 lucide-react@*
    const pnpmDir = join(REFERENCE, '.pnpm');
    const match = readdirSync(pnpmDir).find((name) => name.startsWith(`${LUCIDE_PACKAGE}@`));
    if (!match) throw new Error('找不到 lucide-react（先运行 node scripts/setup-reference.mjs）');
    return join(pnpmDir, match, 'node_modules', LUCIDE_PACKAGE);
  }
}

/** 解析 lucide-react 主入口的 `export {A, B as C} from './icons/x.mjs'` → 导出名到模块路径。 */
export function buildLucideExportMap(lucideDir) {
  const entryFile = join(lucideDir, 'dist', 'esm', 'lucide-react.mjs');
  const source = readFileSync(entryFile, 'utf8');
  const exportMap = new Map();
  const re = /export\s*\{([^}]*)\}\s*from\s*'(\.\/icons\/[^']+)';/g;
  let match;
  while ((match = re.exec(source))) {
    const modulePath = join(lucideDir, 'dist', 'esm', match[2].replace(/^\.\//, ''));
    for (const raw of match[1].split(',')) {
      const specifier = raw.trim();
      if (!specifier) continue;
      const alias = specifier.match(/^(\S+)\s+as\s+(\S+)$/);
      const exportedName = alias ? alias[2] : specifier;
      const localName = alias ? alias[1] : specifier;
      // 只记录 default 导出的别名（图标组件都是 default）。
      if (localName !== 'default' && localName !== exportedName) continue;
      if (!exportMap.has(exportedName)) exportMap.set(exportedName, modulePath);
    }
  }
  return exportMap;
}

function parseLucideIconModule(moduleFile, cache) {
  if (cache.has(moduleFile)) return cache.get(moduleFile);
  const sourceFile = parseSource(moduleFile, ts.ScriptKind.JS);
  const objectLiteral = findObjectVariable(sourceFile, '__iconData');
  if (!objectLiteral) {
    // 别名模块：`export { default } from './x.mjs'`
    const text = readFileSync(moduleFile, 'utf8');
    const reExport = text.match(/export\s*\{\s*default\s*\}\s*from\s*'([^']+)'/);
    if (!reExport) throw new Error(`lucide 模块缺少 __iconData：${moduleFile}`);
    const target = join(dirname(moduleFile), reExport[1]);
    const result = parseLucideIconModule(target, cache);
    cache.set(moduleFile, result);
    return result;
  }
  const raw = evalExpression(objectLiteral, null, moduleFile);
  if (typeof raw.name !== 'string' || !Array.isArray(raw.node)) {
    throw new Error(`lucide __iconData 形状异常：${moduleFile}`);
  }
  const aliases = Array.isArray(raw.aliases) ? raw.aliases.filter((alias) => typeof alias === 'string' && alias.trim() !== '') : [];
  const result = {
    name: raw.name,
    size: typeof raw.size === 'number' ? raw.size : 24,
    node: raw.node,
    aliases,
  };
  cache.set(moduleFile, result);
  return result;
}

/** lucide 的 node 数组 → IconGlyphNode[]；React 的 `key` 不进入 DOM。 */
function lucideNodeToGlyphNodes(nodes) {
  return nodes.map((child) => {
    if (!Array.isArray(child) || child.length < 2) throw new Error('lucide node 形状异常');
    const [tag, rawAttrs, children] = child;
    const attrs = {};
    for (const [key, value] of Object.entries(rawAttrs ?? {})) {
      if (key === 'key') continue;
      attrs[toDomAttributeName(key)] = typeof value === 'boolean' ? String(value) : String(value);
    }
    const node = {tag, attrs};
    if (Array.isArray(children) && children.length > 0) node.children = lucideNodeToGlyphNodes(children);
    return node;
  });
}

/**
 * 按官方 lucide-react@1.78 的 buildLucideIconNode 语义，计算主题图标最终 svg 属性：
 * 主题条目是 `<LucideIcon size="1em" aria-hidden />`，lucide Icon 默认：
 * xmlns/width/height/viewBox/fill/stroke/stroke-width/stroke-linecap/stroke-linejoin +
 * class="lucide lucide-<name>" + attributes 展开（含 aria-hidden）→ aria-hidden="true"。
 */
export function lucideGlyphFromIconData(iconData, iconProps) {
  const size = iconProps.size ?? 24;
  const attrs = {
    xmlns: 'http://www.w3.org/2000/svg',
    width: String(size),
    height: String(size),
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': String(iconProps.strokeWidth ?? 2),
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    class: ['lucide', `lucide-${iconData.name}`, ...(iconData.aliases ?? []).map((alias) => `lucide-${alias}`)].join(' '),
  };
  const a11y = iconProps.attributes ?? {};
  for (const [key, value] of Object.entries(a11y)) {
    attrs[toDomAttributeName(key)] = typeof value === 'boolean' ? String(value) : String(value);
  }
  const viewBoxSize = iconData.size ?? 24;
  return {
    viewBox: `0 0 ${viewBoxSize} ${viewBoxSize}`,
    attrs,
    nodes: lucideNodeToGlyphNodes(iconData.node),
  };
}

/** 解析单个主题的 icons.tsx：语义名 → lucide 组件名。 */
export function parseThemeIconSource(themeSlug, lucideExportMap, lucideCache) {
  const file = join(THEME_SCOPE, `theme-${themeSlug}`, 'src', 'icons.tsx');
  const unparsed = [];
  if (!existsSync(file)) {
    return {theme: themeSlug, file: null, entries: [], unresolved: [], unparsed: [{file: relative(file), name: '(file)', error: '文件不存在'}]};
  }
  const sourceFile = parseSource(file);
  const imports = new Map();
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const moduleName = statement.moduleSpecifier.getText().replace(/^['"]|['"]$/g, '');
    if (moduleName !== LUCIDE_PACKAGE && moduleName !== `${LUCIDE_PACKAGE}/icons`) continue;
    const named = statement.importClause && statement.importClause.namedBindings;
    if (!named || !ts.isNamedImports(named)) continue;
    for (const element of named.elements) {
      imports.set(element.name.text, (element.propertyName ?? element.name).text);
    }
  }
  const iconPropsLiteral = findObjectVariable(sourceFile, 'iconProps');
  const iconPropsRaw = iconPropsLiteral ? evalExpression(iconPropsLiteral, null, file) : {};
  const iconProps = {
    size: iconPropsRaw.size,
    strokeWidth: iconPropsRaw.strokeWidth,
    attributes: {},
  };
  for (const [key, value] of Object.entries(iconPropsRaw)) {
    if (key === 'size' || key === 'strokeWidth') continue;
    iconProps.attributes[key] = value;
  }

  const registryName = `theme-${themeSlug}`;
  const registryLiteral = findObjectVariable(sourceFile, `${themeSlug}IconRegistry`);
  if (!registryLiteral) {
    return {theme: themeSlug, file, entries: [], unresolved: [], unparsed: [{file: relative(file), name: `${themeSlug}IconRegistry`, error: '找不到注册表对象'}]};
  }
  const entries = [];
  const unresolved = [];
  for (const prop of registryLiteral.properties) {
    const semanticName = propertyKeyText(prop.name);
    try {
      if (!ts.isPropertyAssignment(prop)) throw new Error('不是属性赋值');
      const value = prop.initializer;
      if (!ts.isJsxElement(value) && !ts.isJsxSelfClosingElement(value)) {
        throw new Error(`条目不是 JSX 组件：${ts.SyntaxKind[value.kind]}`);
      }
      const jsx = ts.isJsxElement(value) ? value.openingElement : value;
      const localName = jsx.tagName.getText();
      const importedName = imports.get(localName) ?? localName;
      const lucide = lucideExportMap.get(importedName);
      if (!lucide) {
        unresolved.push({name: semanticName, component: importedName, error: 'lucide-react 未导出该组件'});
        continue;
      }
      const iconData = parseLucideIconModule(lucide, lucideCache);
      const glyph = lucideGlyphFromIconData(iconData, iconProps);
      entries.push({semanticName, lucideName: iconData.name, component: importedName, glyph});
    } catch (error) {
      unparsed.push({file: relative(file), name: semanticName, error: String(error && error.message ? error.message : error)});
    }
  }
  return {theme: themeSlug, registryName, file, iconProps, entries, unresolved, unparsed};
}

// =============================================================================
// 3. 构建 + 序列化
// =============================================================================

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function relative(file) {
  return file.replace(`${root}/`, '');
}

function stableStringify(value, indent = 2) {
  return JSON.stringify(value, null, indent);
}

/** 构建完整图标数据（纯函数，供测试/调试/生成共用）。 */
export function buildIconData() {
  const unparsed = [];

  const defaults = parseDefaultIcons();
  unparsed.push(...defaults.unparsed);

  const lucideDir = resolveLucidePackageDir();
  const lucideExportMap = buildLucideExportMap(lucideDir);
  const lucideCache = new Map();

  const themes = listThemePackages();
  const themeResults = [];
  const lucideGlyphs = {};
  for (const theme of themes) {
    const result = parseThemeIconSource(theme, lucideExportMap, lucideCache);
    unparsed.push(...result.unparsed);
    // The 0.7.23 registries all add GripVertical using the same theme props.
    if (!result.entries.some(entry => entry.semanticName === 'drag')) {
      const icon = parseLucideIconModule(lucideExportMap.get('GripVertical'), lucideCache);
      result.entries.push({semanticName: 'drag', lucideName: icon.name, component: 'GripVertical',
        glyph: lucideGlyphFromIconData(icon, result.iconProps)});
    }
    themeResults.push(result);
    for (const entry of [...result.entries, ...result.unresolved]) {
      if (entry.glyph) lucideGlyphs[entry.lucideName] = entry.glyph;
    }
    for (const miss of result.unresolved) {
      unparsed.push({file: relative(result.file ?? ''), name: miss.name, error: miss.error});
    }
  }

  const themeIconMappings = {};
  for (const result of themeResults) {
    const mapping = {};
    for (const entry of result.entries) mapping[entry.semanticName] = entry.lucideName;
    themeIconMappings[result.theme] = mapping;
  }

  const sortedLucideNames = Object.keys(lucideGlyphs).sort();
  const sortedThemes = [...themes].sort();
  const sortedDefaultNames = [...defaults.order].sort();

  const sortedLucideGlyphs = {};
  for (const name of sortedLucideNames) sortedLucideGlyphs[name] = lucideGlyphs[name];

  const sortedDefaultGlyphs = {};
  for (const name of sortedDefaultNames) sortedDefaultGlyphs[name] = defaults.glyphs[name];

  const sources = [
    {path: relative(DEFAULT_ICON_FILE), sha256: sha256(DEFAULT_ICON_FILE), icons: defaults.order.length},
    ...themeResults
      .filter((result) => result.file)
      .map((result) => ({path: relative(result.file), sha256: sha256(result.file), icons: result.entries.length, dragSource: `@astryxdesign/theme-${result.theme}@0.7.23`})),
    {path: 'lucide-react/package.json', version: lucideVersion(lucideDir)},
  ];

  return {
    defaultIconGlyphs: sortedDefaultGlyphs,
    lucideIconGlyphs: sortedLucideGlyphs,
    themeIconMappings,
    meta: {
      generator: 'scripts/gen-icons.mjs',
      officialCoreVersion: OFFICIAL_CORE_VERSION,
      lucideVersion: lucideVersion(lucideDir),
      themes: sortedThemes,
      defaultIconCount: sortedDefaultNames.length,
      lucideIconCount: sortedLucideNames.length,
      themeIconCountPerTheme: Object.values(themeIconMappings).map((mapping) => Object.keys(mapping).length),
      unparsed,
      sources,
    },
  };
}

function lucideVersion(lucideDir) {
  try {
    return JSON.parse(readFileSync(join(lucideDir, 'package.json'), 'utf8')).version;
  } catch {
    return 'unknown';
  }
}

/** 生成 TS 源码文本（确定性：不写时间戳，保证幂等）。 */
export function renderTypeScript(data) {
  const {defaultIconGlyphs, lucideIconGlyphs, themeIconMappings, meta} = data;
  const lines = [];
  lines.push('// Copyright (c) Meta Platforms, Inc. and affiliates.');
  lines.push('//');
  lines.push('// AUTO-GENERATED FILE — DO NOT EDIT BY HAND.');
  lines.push('// 由 `node scripts/gen-icons.mjs` 从官方源码生成（幂等）。');
  lines.push('//');
  lines.push('// 来源（sha256 见 iconGeneration.sources）：');
  lines.push(`//   - @astryxdesign/core@${meta.officialCoreVersion} src/Icon/defaultIcons.tsx（内置兜底图标）`);
  for (const source of meta.sources) {
    if (source.path.includes('theme-')) {
      lines.push(`//   - @astryxdesign/${source.path.split('/@astryxdesign/')[1]?.split('/')[0] ?? ''} src/icons.tsx（主题图标注册表，lucide 组件映射）`);
    }
  }
  lines.push(`//   - lucide-react@${meta.lucideVersion} dist/esm（主题图标的 SVG path 数据，ISC License）`);
  lines.push('//');
  lines.push('// 数据形状：语义名 → {viewBox, attrs, nodes}；attrs 已归一为 DOM 属性名（kebab-case），');
  lines.push('// nodes 为 SVG 子元素树。渲染由 packages/core/src/icons/index.ts 的 renderIconGlyph 完成。');
  lines.push('');
  lines.push('/** SVG 子元素（path / rect / circle / g …）。attrs 为 DOM 属性名 → 字符串值。 */');
  lines.push('export interface IconGlyphNode {');
  lines.push('  readonly tag: string;');
  lines.push('  readonly attrs: Readonly<Record<string, string>>;');
  lines.push('  readonly children?: readonly IconGlyphNode[];');
  lines.push('}');
  lines.push('');
  lines.push('/** 一个可渲染的图标图形（等价官方图标条目里的内联 SVG 节点）。 */');
  lines.push('export interface IconGlyph {');
  lines.push('  /** svg 的 viewBox，例如 `0 0 24 24`。 */');
  lines.push('  readonly viewBox: string;');
  lines.push('  /** svg 根元素其余属性（xmlns / fill / stroke / width / height / class / aria-hidden …）。 */');
  lines.push('  readonly attrs: Readonly<Record<string, string>>;');
  lines.push('  readonly nodes: readonly IconGlyphNode[];');
  lines.push('}');
  lines.push('');
  lines.push('/** 图标名 → 图形数据表。 */');
  lines.push('export type IconGlyphTable = Readonly<Record<string, IconGlyph>>;');
  lines.push('');
  lines.push('/** 生成元信息（来源、版本、解析失败清单）。 */');
  lines.push('export interface IconGenerationInfo {');
  lines.push('  readonly generator: string;');
  lines.push('  readonly officialCoreVersion: string;');
  lines.push('  readonly lucideVersion: string;');
  lines.push('  readonly themes: readonly string[];');
  lines.push('  readonly defaultIconCount: number;');
  lines.push('  readonly lucideIconCount: number;');
  lines.push('  readonly themeIconCountPerTheme: readonly number[];');
  lines.push('  readonly unparsed: readonly {readonly file: string; readonly name: string; readonly error: string}[];');
  lines.push('  readonly sources: readonly Readonly<Record<string, string | number>>[];');
  lines.push('}');
  lines.push('');
  lines.push(`/** 官方内置兜底图标（${meta.defaultIconCount} 个，含 1 个 namespaced 键 numberInput:stepperDown）。 */`);
  lines.push(`export const defaultIconGlyphs: IconGlyphTable = ${stableStringify(defaultIconGlyphs)};`);
  lines.push('');
  lines.push(`/** 主题图标用到的 lucide 图形（${meta.lucideIconCount} 个，lucide-react@${meta.lucideVersion}）。 */`);
  lines.push(`export const lucideIconGlyphs: IconGlyphTable = ${stableStringify(lucideIconGlyphs)};`);
  lines.push('');
  lines.push('/** 官方主题 slug 联合（随官方主题包清单生成）。 */');
  lines.push(`export type IconThemeSlug = ${meta.themes.map((theme) => JSON.stringify(theme)).join(' | ')};`);
  lines.push('');
  lines.push('/** 每个官方主题的语义图标名 → lucide 图形名映射。 */');
  lines.push(`export const themeIconMappings: Readonly<Record<IconThemeSlug, Readonly<Record<string, string>>>> = ${stableStringify(themeIconMappings)};`);
  lines.push('');
  lines.push('/** 生成元信息。 */');
  lines.push(`export const iconGeneration: IconGenerationInfo = ${stableStringify(meta)};`);
  lines.push('');
  return lines.join('\n');
}

/** 生成并返回文本（不写盘）。 */
export function generate() {
  const data = buildIconData();
  return {data, content: renderTypeScript(data)};
}

function main(argv) {
  const checkOnly = argv.includes('--check');
  const jsonOnly = argv.includes('--json');
  const {data, content} = generate();
  const meta = data.meta;
  const summary = [
    `默认图标：${meta.defaultIconCount}`,
    `lucide 图形：${meta.lucideIconCount}`,
    `主题：${meta.themes.length}（${meta.themes.join(', ')}）`,
    `每主题图标：${meta.themeIconCountPerTheme.join(' / ')}`,
    `解析失败：${meta.unparsed.length}`,
  ].join('；');

  if (jsonOnly) {
    process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
    return 0;
  }

  if (meta.unparsed.length > 0) {
    console.error(`✖ 图标解析失败 ${meta.unparsed.length} 项：`);
    for (const item of meta.unparsed) console.error(`  - ${item.file} :: ${item.name} — ${item.error}`);
  }

  if (checkOnly) {
    const current = existsSync(OUTPUT_FILE) ? readFileSync(OUTPUT_FILE, 'utf8') : '';
    if (current !== content) {
      console.error('✖ packages/core/src/icons/generated.ts 已过期，请运行 node scripts/gen-icons.mjs');
      return 1;
    }
    console.log(`✔ 图标数据与磁盘一致（${summary}）`);
    return meta.unparsed.length > 0 ? 1 : 0;
  }

  mkdirSync(dirname(OUTPUT_FILE), {recursive: true});
  const previous = existsSync(OUTPUT_FILE) ? readFileSync(OUTPUT_FILE, 'utf8') : null;
  if (previous !== content) writeFileSync(OUTPUT_FILE, content, 'utf8');
  console.log(`${previous === content ? '✔ 无变化' : '✔ 已生成'} packages/core/src/icons/generated.ts（${summary}）`);
  if (meta.unparsed.length > 0) return 1;
  return 0;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(`✖ 生成失败：${error && error.stack ? error.stack : error}`);
    process.exitCode = 1;
  }
}
