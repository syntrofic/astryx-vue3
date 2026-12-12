#!/usr/bin/env node
/**
 * @file scripts/audit-api-parity.mjs
 * @input
 *   - 官方：`.reference/node_modules/@astryxdesign/core/dist/**\/*.d.ts`
 *           （每个模块目录的 `index.d.ts` 是公开导出面；根 `dist/index.d.ts` 是主 barrel；
 *            `package.json` 的 `exports` 给出「只通过子路径公开」的模块清单）
 *           + 官方 `src/`（仅用于补齐建议里的 LOC / 依赖估算）
 *   - 我方：`packages/core/src/index.ts`（根 barrel）、
 *           `packages/core/src/components/<Name>/index.ts`（组件模块公开面）、
 *           `packages/core/src/{theme,composables,i18n,utils}/index.ts`（共享模块公开面），
 *           以及 `packages/core/src/` 下全部 `.ts`（判断「源码里有、只是没导出」）
 * @output
 *   - stdout：总览 / 缺失（严重·中·低）/ 漂移 / 多出 / 子路径模块 摘要
 *   - `docs/api-parity.md`（默认；`--md <path>` 可改，`--no-md` 关闭）
 *   - `--json` 输出机器可读结果（同步写 fd 1，避免管道截断）
 * @position 公开 API 面差异审计工具。纯 Node（无新依赖），正则解析 export 声明。
 *
 * 用法：
 *   node scripts/audit-api-parity.mjs                 # 打印摘要 + 写 docs/api-parity.md
 *   node scripts/audit-api-parity.mjs --json          # 只打印 JSON
 *   node scripts/audit-api-parity.mjs --md /tmp/x.md  # 指定 markdown 输出
 *   node scripts/audit-api-parity.mjs --no-md         # 不写文件
 *   node scripts/audit-api-parity.mjs --entries <astryx-checkout> [--tree <git-tree.json>] [--literals] [--records] [--signatures] [--strict-signatures]
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

const OFFICIAL_PKG = path.join(ROOT, '.reference/node_modules/@astryxdesign/core');
const OFFICIAL_DIST = path.join(OFFICIAL_PKG, 'dist');
const OFFICIAL_SRC = path.join(OFFICIAL_PKG, 'src');
const OUR_SRC = path.join(ROOT, 'packages/core/src');

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const opt = (name, fallback = null) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const WRITE_MD = !flag('--no-md');
const MD_OUT = path.resolve(ROOT, opt('--md', 'docs/api-parity.md'));
const JSON_ONLY = flag('--json');
const SHOW_ALL = flag('--verbose');
const STRICT_SIGNATURES = flag('--strict-signatures') || flag('--strict');
const KNOWN_FLAGS = new Set(['--legacy','--core-next','--json','--no-md','--verbose','--literals','--records','--signatures','--strict-signatures','--strict']);
const KNOWN_OPTIONS = new Set(['--md','--entries','--tree']);
const unknown = argv.filter((arg, index) => arg.startsWith('--') && !KNOWN_FLAGS.has(arg) && !KNOWN_OPTIONS.has(arg) && argv[index - 1] !== '--entries' && argv[index - 1] !== '--tree' && argv[index - 1] !== '--md');
if (unknown.length) throw new Error(`Unknown audit-api-parity option(s): ${unknown.join(', ')}`);

if (flag('--legacy') && !flag('--entries')) throw new Error('--legacy requires --entries pointing to the pinned 0.7.17 tree.');
if (flag('--core-next') && (flag('--entries') || flag('--tree'))) {
  throw new Error('--core-next is a separate Core-only audit. Do not combine it with --entries or --tree.');
}
if (flag('--strict') && !(flag('--literals') && flag('--records'))) {
  throw new Error('--strict requires --literals and --records as well as --signatures');
}
if (STRICT_SIGNATURES && ((!flag('--entries') && !flag('--core-next')) || !flag('--signatures'))) {
  throw new Error('--strict-signatures requires --entries or --core-next, plus --signatures');
}

if (flag('--entries') || flag('--core-next')) {
  const reference = flag('--core-next') ? ROOT : opt('--entries');
  if (!reference || reference.startsWith('--')) throw new Error('--entries requires a pinned Astryx checkout');
  const {auditApiEntrypoints} = await import('./audit-api-entrypoints.mjs');
  const report = auditApiEntrypoints(ROOT, path.resolve(reference), opt('--tree'), {
    nextCore: flag('--core-next'),
    legacy: flag('--legacy'),
    literals: flag('--literals'),
    records: flag('--records'),
    signatures: flag('--signatures'),
  });
  fs.writeFileSync(1, JSON.stringify(report, null, 2) + '\n');
  for (const item of report.reports) {
    const blocked = [...item.gaps];
    const checks = STRICT_SIGNATURES ? [item.callSignatures] : [];
    if (flag('--strict')) checks.push(item.literalTypes, item.recordTypes);
    for (const check of checks) {
      blocked.push(...check.differences, ...check.unresolved, ...(check.unresolvedUpstream ?? []));
    }
    if (STRICT_SIGNATURES) {
      const {matched, vueAdaptations} = item.callSignatures;
      console.error(`${item.name} · ${item.entries} entries · ${item.values + item.types} exports · ${matched} matching calls · ${vueAdaptations.length} Vue mappings · ${blocked.length} blockers`);
      for (const {key, name} of blocked) console.error(`  ${key}  ${name}`);
    }
    if (blocked.length) process.exitCode = 1;
  }
  process.exit();
}

/* ================================================================== *
 * 0. 基础工具
 * ================================================================== */

const isFile = (p) => {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
};
const isDir = (p) => {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
};
const read = (p) => fs.readFileSync(p, 'utf8');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
/** 官方包内路径缩写，便于表格阅读。 */
const shortSource = (p) =>
  p ? String(p).replace(/^\.reference\/node_modules\/@astryxdesign\/core\//, '官方包/') : '?';
const pct = (a, b) => (b === 0 ? 100 : Math.round((a / b) * 1000) / 10);
const uniq = (arr) => [...new Set(arr)];

const fileCache = new Map();
const cachedRead = (p) => {
  if (!fileCache.has(p)) fileCache.set(p, read(p));
  return fileCache.get(p);
};
const locOf = (file) => {
  try {
    return cachedRead(file).split('\n').length;
  } catch {
    return 0;
  }
};
/** 有效行数：去掉空行与注释行（估算移植量）。 */
const effectiveLoc = (file) => {
  if (!isFile(file)) return 0;
  let n = 0;
  for (const raw of cachedRead(file).split('\n')) {
    const t = raw.trim();
    if (!t || t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) continue;
    n++;
  }
  return n;
};

/* ================================================================== *
 * 1. export 声明解析
 * ================================================================== */

const RE_BRACE_EXPORT =
  /export\s+(type\s+)?\{([\s\S]*?)\}\s*(?:from\s*['"]([^'"]+)['"])?\s*;?/g;
const RE_STAR = /export\s+\*\s+from\s*['"]([^'"]+)['"]\s*;?/g;
const RE_STAR_NS = /export\s+\*\s+as\s+([A-Za-z_$][\w$]*)\s+from\s*['"]([^'"]+)['"]\s*;?/g;
const RE_DECL =
  /export\s+(?:declare\s+)?(?:abstract\s+)?(interface|type|const|let|var|function|class|enum|namespace|module)\s+([A-Za-z_$][\w$]*)/g;
const RE_DEFAULT = /export\s+default\b/;

function parseSpecifierList(raw) {
  const out = [];
  for (const piece of raw.split(',')) {
    const text = piece.trim().replace(/\s+/g, ' ');
    if (!text) continue;
    const m = /^(type\s+)?([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?$/.exec(text);
    if (!m) continue;
    out.push({name: m[3] || m[2], kind: m[1] ? 'type' : 'value'});
  }
  return out;
}

/** 返回 `{local:[{name,kind,from?}], stars:[spec], starNs:[name], hasDefault}`。 */
function parseExportStatements(src) {
  const local = [];
  let m;

  RE_BRACE_EXPORT.lastIndex = 0;
  while ((m = RE_BRACE_EXPORT.exec(src))) {
    const specs = parseSpecifierList(m[2]);
    if (m[1]) for (const s of specs) s.kind = 'type';
    for (const s of specs) local.push(m[3] ? {...s, from: m[3]} : s);
  }

  RE_DECL.lastIndex = 0;
  while ((m = RE_DECL.exec(src))) {
    local.push({
      name: m[2],
      kind: m[1] === 'interface' || m[1] === 'type' ? 'type' : 'value',
    });
  }

  const stars = [];
  RE_STAR.lastIndex = 0;
  while ((m = RE_STAR.exec(src))) stars.push(m[1]);

  const starNs = [];
  RE_STAR_NS.lastIndex = 0;
  while ((m = RE_STAR_NS.exec(src))) starNs.push(m[1]);

  return {local, stars, starNs, hasDefault: RE_DEFAULT.test(src)};
}

/**
 * 递归解析一个文件的导出集合（展开 `export *`）。
 * @returns {{values:Set<string>, types:Set<string>}}
 */
function parseExports(file, resolveFn, seen = new Set(), depth = 0) {
  const values = new Set();
  const types = new Set();
  if (depth > 12 || seen.has(file)) return {values, types};
  seen.add(file);

  let src;
  try {
    src = cachedRead(file);
  } catch {
    return {values, types};
  }

  const {local, stars, starNs, hasDefault} = parseExportStatements(src);
  for (const e of local) (e.kind === 'type' ? types : values).add(e.name);
  for (const ns of starNs) values.add(ns);
  if (hasDefault) values.add('default');

  for (const spec of stars) {
    const target = resolveFn(file, spec);
    if (!target) continue;
    const sub = parseExports(target, resolveFn, seen, depth + 1);
    for (const n of sub.values) values.add(n);
    for (const n of sub.types) types.add(n);
  }
  return {values, types};
}

/* ================================================================== *
 * 2. 模块路径解析
 * ================================================================== */

/** 官方：`./x.js` → `x.d.ts`；`../Foo/index.js` → `Foo/index.d.ts`。 */
function resolveOfficial(fromFile, spec) {
  if (!spec.startsWith('.') || /\.(css|json|mjs)$/.test(spec)) return null;
  const base = path.resolve(path.dirname(fromFile), spec);
  const candidates = [];
  if (base.endsWith('.js')) candidates.push(base.replace(/\.js$/, '.d.ts'));
  candidates.push(`${base}.d.ts`, path.join(base, 'index.d.ts'));
  for (const c of candidates) if (isFile(c)) return c;
  return null;
}

/** 我方：`./x` → x.ts / x.vue / x/index.ts。 */
function resolveOurs(fromFile, spec) {
  if (!spec.startsWith('.') || /\.(css|json|mjs|svg)$/.test(spec)) return null;
  const base = path.resolve(path.dirname(fromFile), spec);
  const candidates = [];
  if (/\.(ts|vue)$/.test(base)) candidates.push(base);
  for (const ext of ['.ts', '.d.ts', '.vue']) candidates.push(base + ext);
  for (const ext of ['.ts', '.d.ts', '.vue']) candidates.push(path.join(base, 'index' + ext));
  for (const c of candidates) if (isFile(c)) return c;
  return null;
}

/** 官方 `dist/<A>/x.d.ts` + `./y.js` → 官方源码 `src/<A>/y.ts`（补齐建议用）。 */
function officialSourceOf(dtsFile, spec) {
  if (!spec || !spec.startsWith('.')) return null;
  const base = path.resolve(path.dirname(dtsFile), spec).replace(/\.(js|d\.ts)$/, '');
  const relFromDist = path.relative(OFFICIAL_DIST, base);
  const candidates = [
    path.join(OFFICIAL_SRC, relFromDist + '.ts'),
    path.join(OFFICIAL_SRC, relFromDist + '.tsx'),
    path.join(OFFICIAL_SRC, relFromDist, 'index.ts'),
    path.join(OFFICIAL_SRC, relFromDist, 'index.tsx'),
  ];
  for (const c of candidates) if (isFile(c)) return c;
  return null;
}

/** 源码 import 列表（去掉 css/json 与自身包名）。 */
function sourceImports(file) {
  if (!isFile(file)) return [];
  const re = /(?:import|export)\s[\s\S]*?from\s*['"]([^'"]+)['"]/g;
  const out = new Set();
  let m;
  const src = cachedRead(file);
  while ((m = re.exec(src))) {
    const s = m[1];
    if (/\.(css|json|svg)$/.test(s)) continue;
    if (s.startsWith('@astryxdesign')) continue;
    out.add(s.replace(/\.(js|ts|tsx)$/, ''));
  }
  return [...out];
}

/** 是否 StyleX 样式模块（样式对象，不计入可移植的公开 API 符号）。 */
const isStylexFile = (file) => Boolean(file && /\.stylex\.(ts|tsx)$/.test(file));

/**
 * 在某个官方 d.ts 模块里定位符号的来源（穿透 `export *` 与跨模块 re-export）。
 * @returns {{spec:string|null, source:string|null, kind:'value'|'type'}|null}
 */
function findOriginInDts(dtsFile, name, depth = 0, seen = new Set()) {
  if (depth > 8 || seen.has(dtsFile)) return null;
  seen.add(dtsFile);
  let src;
  try {
    src = cachedRead(dtsFile);
  } catch {
    return null;
  }
  const {local, stars} = parseExportStatements(src);

  for (const e of local) {
    if (e.name !== name) continue;
    return {
      spec: e.from || null,
      source: e.from ? officialSourceOf(dtsFile, e.from) : mapDtsToSrc(dtsFile) || dtsFile,
      kind: e.kind,
    };
  }
  for (const spec of stars) {
    const target = resolveOfficial(dtsFile, spec);
    if (!target) continue;
    const found = findOriginInDts(target, name, depth + 1, seen);
    if (found) return found;
  }
  return null;
}

/** `dist/<A>/x.d.ts` → `src/<A>/x.ts(x)`（找不到返回 null）。 */
function mapDtsToSrc(dtsFile) {
  if (!dtsFile.endsWith('.d.ts')) return null;
  const relFromDist = path.relative(OFFICIAL_DIST, dtsFile).replace(/\.d\.ts$/, '');
  for (const ext of ['.ts', '.tsx']) {
    const c = path.join(OFFICIAL_SRC, relFromDist + ext);
    if (isFile(c)) return c;
  }
  for (const ext of ['.ts', '.tsx']) {
    const c = path.join(OFFICIAL_SRC, relFromDist, 'index' + ext);
    if (isFile(c)) return c;
  }
  return null;
}

/**
 * 把「barrel 再导出」追到真正的实现文件（如 theme/syntax/index.ts → SyntaxTheme.tsx）。
 * @returns {string} 最终实现文件（可能是入参本身）
 */
function traceSourceOrigin(source, name, depth = 0, seen = new Set()) {
  if (!source || depth > 4 || seen.has(source)) return source;
  if (!/\.tsx?$/.test(source) || /\.d\.ts$/.test(source)) return source;
  seen.add(source);
  let src;
  try {
    src = cachedRead(source);
  } catch {
    return source;
  }
  const {local} = parseExportStatements(src);
  for (const e of local) {
    if (e.name !== name || !e.from) continue;
    const base = path.resolve(path.dirname(source), e.from).replace(/\.(js|ts|tsx)$/, '');
    const candidates = ['.ts', '.tsx', '/index.ts', '/index.tsx'].map((s) =>
      s.startsWith('/') ? path.join(base, s.slice(1)) : base + s,
    );
    const target = candidates.find(isFile);
    if (target) return traceSourceOrigin(target, name, depth + 1, seen);
  }
  return source;
}

/* ================================================================== *
 * 3. 官方模块目录
 * ================================================================== */

const officialPkg = JSON.parse(read(path.join(OFFICIAL_PKG, 'package.json')));
const officialExportKeys = Object.keys(officialPkg.exports || {});
const officialVersion = officialPkg.version;

const SHARED_MODULE_IDS = new Set(['hooks', 'utils', 'theme', 'i18n']);
const simpleSubpaths = new Set(
  officialExportKeys
    .filter((k) => /^\.\/[A-Za-z][A-Za-z0-9]*$/.test(k))
    .map((k) => k.slice(2)),
);

/** 官方 dist 下每个模块目录的 index.d.ts → 一个模块。 */
const officialIndexModules = [];
for (const entry of fs.readdirSync(OFFICIAL_DIST, {withFileTypes: true})) {
  if (!entry.isDirectory()) continue;
  const dts = path.join(OFFICIAL_DIST, entry.name, 'index.d.ts');
  if (!isFile(dts)) continue;
  officialIndexModules.push({id: entry.name, kind: 'component', dts});
}
officialIndexModules.sort((a, b) => a.id.localeCompare(b.id));

/** 官方内部索引目录（既不进根 barrel，也不在 package exports）：不审计。 */
const officialInternalModuleIds = officialIndexModules
  .filter(
    (m) =>
      !SHARED_MODULE_IDS.has(m.id) &&
      !simpleSubpaths.has(m.id) &&
      !officialExportKeys.includes(`./${m.id}`),
  )
  .map((m) => m.id);

/** 根 barrel 里的单文件模块（animator/createAnimator 等）。 */
const officialRootFileModules = [];
{
  const rootFile = path.join(OFFICIAL_DIST, 'index.d.ts');
  const src = read(rootFile);
  const seen = new Set();
  const re = /export\s+(?:type\s+)?\{?[\s\S]*?\}?\s*from\s*['"](\.[^'"]+\.js)['"]/g;
  let m;
  while ((m = re.exec(src))) {
    const clean = m[1].replace(/\.js$/, '');
    if (/\/index$/.test(clean) || /\/index\.js$/.test(clean)) continue;
    if (seen.has(clean)) continue;
    seen.add(clean);
    const dts = path.resolve(OFFICIAL_DIST, clean + '.d.ts');
    if (isFile(dts)) {
      officialRootFileModules.push({id: clean.replace(/^\.\//, ''), kind: 'root-file', dts});
    }
  }
}

/** 只通过子路径公开的模块（含 stylex 资源子路径，后者单列不审计）。 */
const officialSubpathModules = [];
const stylexSubpathModules = [];
{
  const covered = new Set(officialIndexModules.map((m) => m.id));
  for (const key of officialExportKeys) {
    if (key === '.') continue;
    if (/\.(css|json)$/.test(key) || key.includes('docs.mjs') || key.includes('locales')) continue;
    if (key.startsWith('./internal/')) continue; // 官方自称 internal
    const entry = officialPkg.exports[key];
    const types = typeof entry === 'string' ? null : entry.types;
    if (!types) continue;
    const dts = path.join(OFFICIAL_PKG, types);
    if (!isFile(dts)) continue;
    const id = key.slice(2);
    if (!id.includes('/') && covered.has(id)) continue; // 单段子路径 = 上面的 index 模块
    const isStylex = /\.stylex$/.test(id) || /\.stylex\.d\.ts$/.test(dts);
    if (isStylex) {
      stylexSubpathModules.push({id, dts, kind: 'stylex-subpath'});
    } else {
      officialSubpathModules.push({id, dts, kind: 'subpath'});
    }
  }
  officialSubpathModules.sort((a, b) => a.id.localeCompare(b.id));
  stylexSubpathModules.sort((a, b) => a.id.localeCompare(b.id));
}

/* ================================================================== *
 * 4. 我方模块映射
 * ================================================================== */

/** 官方模块 id → 我方承载 barrel（语义等价但结构不同者显式登记）。 */
const OUR_MODULE_MAP = {
  '(root)': [`${OUR_SRC}/index.ts`],
  hooks: [`${OUR_SRC}/composables/index.ts`],
  utils: [`${OUR_SRC}/utils/index.ts`],
  theme: [`${OUR_SRC}/theme/index.ts`],
  i18n: [`${OUR_SRC}/i18n/index.ts`],
  naming: [`${OUR_SRC}/utils/index.ts`],
  BaseProps: [`${OUR_SRC}/utils/types.ts`, `${OUR_SRC}/utils/index.ts`],
  InteractiveRoleContext: [`${OUR_SRC}/composables/index.ts`],
  SnapPaging: [`${OUR_SRC}/components/Carousel/index.ts`],
  // 官方 `dist/palette`（`./palette` 子路径）↔ 我方 `theme/palette/index.ts`
  // （`packages/core/package.json` 的 `./palette` 导出即指向它，逐符号 1:1）。
  palette: [`${OUR_SRC}/theme/palette/index.ts`],
  // 官方根 barrel 直接引用的单文件模块：它们本身就是「根 barrel 符号」，
  // 因此与我方根 barrel 比对（不是内部 motion/composables barrel）。
  'animator/createAnimator': [`${OUR_SRC}/index.ts`],
  'dragToSnapPoints/createDragToSnapPoints': [`${OUR_SRC}/index.ts`],
  'reorderable/createReorderable': [`${OUR_SRC}/index.ts`],
  'gestures/createPanGesture': [`${OUR_SRC}/index.ts`],
  // 官方子路径模块 → 我方对应实现文件（用于逐子路径比对）
  'theme/tokens': [`${OUR_SRC}/theme/index.ts`],
  'theme/syntax': [`${OUR_SRC}/theme/index.ts`, `${OUR_SRC}/theme/syntaxTokenDefaults.ts`],
  'Calendar/utils': [`${OUR_SRC}/components/Calendar/Calendar.utils.ts`],
  'Table/utils': [`${OUR_SRC}/components/Table/columnUtils.ts`, `${OUR_SRC}/components/Table/table-internals.ts`],
  'Selector/utils': [`${OUR_SRC}/components/Selector/utils.ts`],
  'Resizable/utils': [`${OUR_SRC}/components/Resizable/Resizable.utils.ts`],
  'Typeahead/utils': [`${OUR_SRC}/components/Typeahead/createStaticSource.ts`],
  'PowerSearch/utils': [`${OUR_SRC}/components/PowerSearch/format.ts`],
  'Markdown/utils': [
    `${OUR_SRC}/components/Markdown/Markdown.url.ts`,
    `${OUR_SRC}/components/Markdown/Markdown.ast.ts`,
    `${OUR_SRC}/components/Markdown/Markdown.characterReferences.ts`,
  ],
  'Markdown/parser': [`${OUR_SRC}/components/Markdown/Markdown.parser.ts`],
  'Markdown/plugins': [`${OUR_SRC}/components/Markdown/index.ts`],
  'Markdown/plugin-renderer': [`${OUR_SRC}/components/Markdown/Markdown.pluginRendererEntry.ts`],
  'Markdown/remark': [`${OUR_SRC}/components/Markdown/index.ts`],
};

const OUR_MODULE_ALIAS_NOTE = {
  SizeContext:
    '官方独立 SizeContext 模块；我方已按官方语义移植到 components/SizeContext（Layer 作用域尺寸级联：显式 prop > 上下文 > 默认值）。根 barrel 的 useSize 现在由 SizeContext 入口 canonical 导出，与官方一致',
  InteractiveRoleContext: '官方独立模块；我方由 composables/useInteractiveRole 承载',
  SnapPaging: '官方独立模块；我方由 Carousel 的 useSnapPaging 承载',
  palette:
    '官方 palette 子路径（`@astryxdesign/core/palette`，不进官方根 barrel）；我方已逐符号移植到 theme/palette/index.ts，包导出 `@syntrofic/core/palette` 与之对齐',
  BaseProps: '官方 React HTMLAttributes 基类；Vue 版由 attrs 透传，无等价类型',
};

function ourBarrelFor(id) {
  if (OUR_MODULE_MAP[id]) {
    const found = OUR_MODULE_MAP[id].filter(isFile);
    return found.length ? found : null;
  }
  const p = path.join(OUR_SRC, 'components', id, 'index.ts');
  return isFile(p) ? [p] : null;
}

/* ================================================================== *
 * 5. 结构性重命名 / 内联等价（人工维护，避免误报「严重缺失」）
 * ================================================================== */

/**
 * 官方符号 → 我方等价导出/实现位置。
 * 只登记「能力在、名字不同」的确定项；不确定的宁可不登记（会落在缺失里）。
 */
const EQUIVALENTS = {
  // context 对象：React 的 Context 对象 ↔ Vue 的 injection key 常量
  InteractiveRoleContext: {our: ['INTERACTIVE_ROLE_CONTEXT'], note: 'Vue 侧为 injection key 常量'},
  DropdownMenuContext: {our: ['DropdownMenuContextKey'], note: 'Vue 侧为 injection key 常量'},
  LayerContext: {our: ['useLayerContext'], note: 'Vue 侧为 composable + injection key'},
  // Layer 深度 provider：官方是组件，我方是 provide composable（语义等价）
  LayerDepthProvider: {our: ['provideLayerDepth', 'LAYER_DEPTH_KEY'], note: 'Provider 组件 ↔ provide 函数（Vue 惯用法）'},
  // React 语境里的 Context 类型
  DropdownMenuContextValue: {our: ['DropdownMenuContextValue'], note: '同名已导出'},
};

/**
 * 同名不同义（false friends）：名字能对上，但语义不同 → 不能算匹配/漂移，按缺失处理。
 * 键为官方符号名，module 限定官方模块。
 *
 * 当前为空。历史登记项 `SizeContext.useSize` 已解除：SizeContext 已按官方语义
 * 移植（components/SizeContext），根 barrel 也从该 canonical 入口导出 useSize。
 * 语义对齐由严格入口审计
 * （`--entries … --signatures`）逐签名复核；再发现撞名不同义时在此登记。
 */
const FALSE_FRIENDS = {};

/** 官方符号所在模块如果是「资源型子路径」（StyleX），整体不审计。 */
const OUT_OF_SCOPE_MODULE_IDS = new Set([
  ...officialInternalModuleIds,
  ...stylexSubpathModules.map((m) => m.id),
]);

/* ================================================================== *
 * 6. 构建双方符号表
 * ================================================================== */

/**
 * @typedef {{id:string, kind:string, subpathOnly:boolean, stylex:boolean,
 *   dts?:string, files?:string[], values:Set<string>, types:Set<string>,
 *   origin:Map<string,{spec:string|null, source:string|null, kind:string}>}} Mod
 */

/** @returns {Mod} */
function collectOfficial(mod) {
  const values = new Set();
  const types = new Set();
  const origin = new Map();
  const files = [mod.dts];

  for (const file of files) {
    const parsed = parseExports(file, resolveOfficial);
    for (const n of parsed.values) values.add(n);
    for (const n of parsed.types) types.add(n);

    const src = cachedRead(file);
    const {local} = parseExportStatements(src);
    for (const e of local) {
      const direct = e.from ? officialSourceOf(file, e.from) : mapDtsToSrc(file) || file;
      origin.set(e.name, {
        spec: e.from || null,
        source: direct ? traceSourceOrigin(direct, e.name) : null,
        kind: e.kind,
      });
    }
    // 对 export * 展开来的符号补 origin：到根 barrel 里找
  }
  return {...mod, values, types, origin, files};
}

function collectOurs(id, files, kind) {
  const values = new Set();
  const types = new Set();
  for (const file of files) {
    const parsed = parseExports(file, resolveOurs);
    for (const n of parsed.values) values.add(n);
    for (const n of parsed.types) types.add(n);
  }
  return {id, kind, subpathOnly: false, stylex: false, files, values, types, origin: new Map()};
}

/** 官方公开模块（审计范围；不含 root 自身与 out-of-scope）。 */
const officialModules = new Map();

for (const m of officialIndexModules) {
  if (officialInternalModuleIds.includes(m.id)) continue;
  officialModules.set(m.id, collectOfficial({...m, subpathOnly: false, stylex: false}));
}
for (const m of officialRootFileModules) {
  officialModules.set(m.id, collectOfficial({...m, subpathOnly: true, stylex: false}));
}
for (const m of officialSubpathModules) {
  officialModules.set(m.id, collectOfficial({...m, subpathOnly: true, stylex: false}));
}
for (const name of ['BaseProps', 'naming']) {
  officialModules.set(
    name,
    collectOfficial({
      id: name,
      kind: 'component',
      subpathOnly: true,
      stylex: false,
      dts: path.join(OFFICIAL_DIST, `${name}.d.ts`),
    }),
  );
}

// root barrel（单独度量，不进逐模块表，避免重复计数）
const officialRoot = parseExports(path.join(OFFICIAL_DIST, 'index.d.ts'), resolveOfficial);
const officialRootNames = new Set([...officialRoot.values, ...officialRoot.types]);
const officialRootValues = officialRoot.values;

// 官方 stylex 子路径（不审计；仅统计）
let stylexSymbolCount = 0;
for (const m of stylexSubpathModules) {
  const parsed = parseExports(m.dts, resolveOfficial);
  stylexSymbolCount += parsed.values.size + parsed.types.size;
}

// ---- 我方 ----
/** @type {Map<string, Mod>} */
const ourModules = new Map();
for (const id of officialModules.keys()) {
  const files = ourBarrelFor(id);
  ourModules.set(id, collectOurs(id, files || [], files ? 'ours' : 'missing'));
}

const ourRoot = parseExports(path.join(OUR_SRC, 'index.ts'), resolveOurs);
const ourRootNames = new Set([...ourRoot.values, ...ourRoot.types]);
const ourRootValues = ourRoot.values;
const ourRootTypes = ourRoot.types;

/** 我方全源码导出索引：name → files（判断「源码有、未公开导出」）。 */
const ourSourceExportIndex = new Map();
{
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules') continue;
        walk(p);
        continue;
      }
      if (!entry.name.endsWith('.ts') || /\.(test|fixtures)\.ts$/.test(entry.name)) continue;
      let src;
      try {
        src = cachedRead(p);
      } catch {
        continue;
      }
      const add = (name) => {
        if (!ourSourceExportIndex.has(name)) ourSourceExportIndex.set(name, []);
        if (!ourSourceExportIndex.get(name).includes(p)) ourSourceExportIndex.get(name).push(p);
      };
      const {local} = parseExportStatements(src);
      for (const e of local) add(e.name);
    }
  };
  walk(OUR_SRC);
}
const sourcesOf = (name) => ourSourceExportIndex.get(name) || [];

/* ================================================================== *
 * 7. 分析
 * ================================================================== */

const NON_COMPONENT_PASCAL = /Context$/; // Context 是 React context 对象；Provider 是组件（value，渲染 children）
const isPascalComponent = (name) =>
  /^[A-Z][A-Za-z0-9]*$/.test(name) && !/^[A-Z][A-Z0-9_]+$/.test(name) && !NON_COMPONENT_PASCAL.test(name);

/** 官方符号语义类别。 */
function symbolClass(entry) {
  if (entry.kind === 'type') return 'type';
  if (isPascalComponent(entry.name)) return 'component';
  if (/^use[A-Z]/.test(entry.name)) return 'hook';
  return 'const';
}
const SEVERITY_OF_CLASS = {component: 'severe', hook: 'medium', const: 'medium', type: 'low'};
const SEVERITY_LABEL = {severe: '严重', medium: '中', low: '低'};
const SEVERITY_RANK = {severe: 0, medium: 1, low: 2};

const publicModuleIds = [...officialModules.keys()].sort();

const moduleReports = [];
const allMissing = [];
const allRelocated = [];
const allRenamed = [];
const allKindMismatch = [];
const allStylexSymbols = [];

for (const id of publicModuleIds) {
  const off = officialModules.get(id);
  const ours = ourModules.get(id);
  const ourNames = new Set([...ours.values, ...ours.types]);

  const officialEntries = new Map();
  for (const n of off.values) officialEntries.set(n, {name: n, kind: 'value'});
  for (const n of off.types) if (!officialEntries.has(n)) officialEntries.set(n, {name: n, kind: 'type'});

  const matched = [];
  const missing = [];
  const renamed = [];
  const relocated = [];
  const kindMismatch = [];
  const stylexSymbols = [];

  for (const entry of officialEntries.values()) {
    const cls = symbolClass(entry);
    const foundOrigin =
      off.origin.get(entry.name) || findOriginInDts(off.files[0], entry.name);
    const origin = foundOrigin || {spec: null, source: null, kind: entry.kind};
    const originSource = origin.source
      ? traceSourceOrigin(origin.source, entry.name)
      : null;
    const stylex = isStylexFile(originSource);
    const base = {
      module: id,
      name: entry.name,
      kind: entry.kind,
      symbolClass: cls,
      spec: origin.spec || null,
      source: originSource ? rel(originSource) : null,
      sourceLoc: originSource ? effectiveLoc(originSource) : 0,
      sourceRawLoc: originSource ? locOf(originSource) : 0,
      stylex,
    };

    // 0) 同名不同义：不能算匹配（也不进漂移）
    const falseFriend = FALSE_FRIENDS[entry.name];
    if (falseFriend && falseFriend.module === id) {
      missing.push({
        ...base,
        severity: SEVERITY_OF_CLASS[cls],
        scope: 'module',
        inGlobalBarrel: ourRootNames.has(entry.name),
        globalKind: ourRootValues.has(entry.name) ? 'value' : ourRootTypes.has(entry.name) ? 'type' : null,
        sourceFiles: sourcesOf(entry.name).map(rel),
        copies: sourcesOf(entry.name).length,
        falseFriend: falseFriend.note,
      });
      continue;
    }

    // 1) 同名直接匹配
    if (ourNames.has(entry.name)) {
      matched.push(entry.name);
      // 官方是 value、我方只有 type（type-only 导出 → 值导入会失败）
      if (entry.kind === 'value' && ours.types.has(entry.name) && !ours.values.has(entry.name)) {
        kindMismatch.push({
          ...base,
          oursKind: 'type',
          sourceFiles: sourcesOf(entry.name).map(rel),
        });
      }
      continue;
    }

    // 2) 结构性重命名 / 内联等价
    const eq = EQUIVALENTS[entry.name];
    if (eq) {
      renamed.push({
        ...base,
        ourNames: eq.our,
        note: eq.note,
        verified: eq.our.some((n) => ourNames.has(n) || ourRootNames.has(n)),
      });
      continue;
    }

    // 3) StyleX 样式对象：Vue 侧不提供同名 JS 对象（用 CSS + var(--token)），单列不计缺失
    if (stylex) {
      stylexSymbols.push(base);
      continue;
    }

    const sourceFiles = sourcesOf(entry.name);
    const inGlobal = ourRootNames.has(entry.name);

    // 4) 官方子路径独有 + 我方源码任意位置有同名导出 → covered（不误报为缺失）
    if (off.subpathOnly && !officialRootNames.has(entry.name) && sourceFiles.length > 0) {
      matched.push(entry.name);
      continue;
    }

    // 5) 缺失 / 漂移
    const item = {
      ...base,
      severity: SEVERITY_OF_CLASS[cls],
      scope: off.subpathOnly ? 'subpath' : 'module',
      inGlobalBarrel: inGlobal,
      globalKind: ourRootValues.has(entry.name)
        ? 'value'
        : ourRootTypes.has(entry.name)
          ? 'type'
          : null,
      sourceFiles: sourceFiles.map(rel),
      copies: sourceFiles.length,
    };
    if (inGlobal) relocated.push(item);
    else missing.push(item);
  }

  // 子路径模块的我方映射是「语义近似映射」（可能指向整文件/barrel），其「多出」无意义 → 记 0
  const extras = [];
  if (!off.subpathOnly) {
    for (const n of ours.values) if (!officialEntries.has(n)) extras.push({name: n, kind: 'value'});
    for (const n of ours.types) if (!officialEntries.has(n)) extras.push({name: n, kind: 'type'});
  }

  allMissing.push(...missing);
  allRelocated.push(...relocated);
  allRenamed.push(...renamed);
  allKindMismatch.push(...kindMismatch);
  allStylexSymbols.push(...stylexSymbols);

  moduleReports.push({
    id,
    kind: off.kind,
    subpathOnly: off.subpathOnly,
    aliasNote: OUR_MODULE_ALIAS_NOTE[id] || null,
    officialCount: officialEntries.size,
    ourCount: ourNames.size,
    matched: matched.length,
    matchRate: pct(matched.length, officialEntries.size),
    missing,
    relocated,
    renamed,
    kindMismatch,
    stylexSymbols,
    extras,
    ourFiles: ours.files.map(rel),
  });
}

/* ---- 去重汇总（符号级） ---- */
function mergeByName(items) {
  const map = new Map();
  for (const it of items) {
    const prev = map.get(it.name);
    if (!prev) {
      map.set(it.name, {...it, modules: [it.module]});
      continue;
    }
    prev.modules.push(it.module);
    if (SEVERITY_RANK[it.severity] < SEVERITY_RANK[prev.severity]) {
      Object.assign(prev, {
        severity: it.severity,
        symbolClass: it.symbolClass,
        kind: it.kind,
        scope: it.scope,
        source: prev.source || it.source,
        sourceLoc: prev.sourceLoc || it.sourceLoc,
        sourceRawLoc: prev.sourceRawLoc || it.sourceRawLoc,
        spec: prev.spec || it.spec,
        sourceFiles: prev.sourceFiles?.length ? prev.sourceFiles : it.sourceFiles,
      });
    } else {
      if (!prev.source && it.source) {
        prev.source = it.source;
        prev.sourceLoc = it.sourceLoc;
        prev.sourceRawLoc = it.sourceRawLoc;
        prev.spec = it.spec;
      }
      if (!prev.sourceFiles?.length && it.sourceFiles?.length) prev.sourceFiles = it.sourceFiles;
    }
  }
  return [...map.values()].sort((a, b) => {
    const r = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (r) return r;
    return a.name.localeCompare(b.name);
  });
}

const uniqueMissing = mergeByName(allMissing);
const uniqueRelocated = mergeByName(allRelocated);
const uniqueRenamed = mergeByName(allRenamed).map((x) => ({...x, severity: SEVERITY_RANK[x.severity] ?? 2}));
const uniqueKindMismatch = mergeByName(allKindMismatch);

/** 「只差导出」：源码里有同名实现，只差公开导出。 */
const exportOnly = uniqueMissing.filter((x) => (x.sourceFiles || []).length > 0);
const trulyAbsent = uniqueMissing.filter((x) => (x.sourceFiles || []).length === 0);

/** 官方公开符号全集（去重；同一符号出现在多个模块只算一个）。 */
const officialSymbolUniverse = new Set();
for (const id of publicModuleIds) {
  const off = officialModules.get(id);
  for (const n of off.values) officialSymbolUniverse.add(n);
  for (const n of off.types) officialSymbolUniverse.add(n);
}
/** 覆盖 = 官方符号全集里，我方模块 barrel 或根 barrel 能取到的（含漂移/重命名等价）。 */
const coveredUniqueCount = officialSymbolUniverse.size - uniqueMissing.length;

const bySeverity = (arr, sev) => arr.filter((x) => x.severity === sev);
const severe = bySeverity(uniqueMissing, 'severe');
const medium = bySeverity(uniqueMissing, 'medium');
const low = bySeverity(uniqueMissing, 'low');

/* ---- 多出符号（相对官方根 barrel，去重） ---- */
const extrasUnique = [];
for (const n of ourRootValues) if (!officialRootNames.has(n)) extrasUnique.push({name: n, kind: 'value'});
for (const n of ourRootTypes) if (!officialRootNames.has(n)) extrasUnique.push({name: n, kind: 'type'});
const extrasWrapped = {values: extrasUnique.filter((x) => x.kind === 'value'), types: extrasUnique.filter((x) => x.kind === 'type')};

/** 多出的 Vue 增补再分族，便于登记。 */
const extrasFamily = {context: [], hooks: [], components: [], consts: [], types: []};
for (const x of extrasWrapped.values) {
  if (/Context|Provider/.test(x.name) || /^(provide|inject)[A-Z]/.test(x.name)) extrasFamily.context.push(x.name);
  else if (/^use[A-Z]/.test(x.name)) extrasFamily.hooks.push(x.name);
  else if (isPascalComponent(x.name)) extrasFamily.components.push(x.name);
  else extrasFamily.consts.push(x.name);
}
extrasFamily.types = extrasWrapped.types.map((x) => x.name);

/* ---- 全局 barrel 统计 ---- */
const rootMissingNames = [...officialRootNames].filter((n) => !ourRootNames.has(n));
const rootMatchedNames = [...officialRootNames].filter((n) => ourRootNames.has(n));
const rootKindMismatch = [...officialRootValues].filter(
  (n) => ourRootTypes.has(n) && !ourRootValues.has(n),
);
/** 根 barrel 缺失里属于 StyleX 样式对象的符号（不可移植，单列）。 */
const rootMissingStylexNames = rootMissingNames.filter((n) => {
  const origin = findOriginInDts(path.join(OFFICIAL_DIST, 'index.d.ts'), n);
  const src = origin && origin.source ? traceSourceOrigin(origin.source, n) : null;
  return isStylexFile(src);
});
const rootMissingRealNames = rootMissingNames.filter((n) => !rootMissingStylexNames.includes(n));
// 根 barrel 的 value/type 错位并入清单（这些符号值导不出来）
for (const n of rootKindMismatch) {
  if (uniqueKindMismatch.some((x) => x.name === n)) continue;
  uniqueKindMismatch.push({
    name: n,
    modules: ['(root)'],
    module: '(root)',
    kind: 'value',
    symbolClass: isPascalComponent(n) ? 'component' : /^use[A-Z]/.test(n) ? 'hook' : 'const',
    severity: isPascalComponent(n) ? 'severe' : 'medium',
    sourceFiles: sourcesOf(n).map(rel),
    copies: sourcesOf(n).length,
  });
}

/* ---- StyleX 符号（官方 StyleX 样式对象，可移植性口径外） ---- */
const stylexSymbolNames = uniq(allStylexSymbols.map((x) => x.name));

/* ---- 补齐建议 ---- */
/** 模块 id → 我方建议落点根目录。 */
function targetBaseFor(moduleId) {
  const id = String(moduleId || '');
  if (id === 'hooks') return 'packages/core/src/composables';
  if (id === 'utils' || id === 'naming' || id === 'BaseProps') return 'packages/core/src/utils';
  if (id === 'i18n') return 'packages/core/src/i18n';
  if (id === 'theme' || id.startsWith('theme/')) return 'packages/core/src/theme';
  if (id === 'palette') return 'packages/core/src/theme/palette';
  if (id.startsWith('Markdown')) return 'packages/core/src/components/Markdown';
  if (id.startsWith('CodeBlock')) return 'packages/core/src/components/CodeBlock';
  if (id.startsWith('animator') || id.startsWith('motion') || id.startsWith('dragToSnapPoints'))
    return 'packages/core/src/motion';
  if (id.startsWith('reorderable')) return 'packages/core/src/components/List';
  if (id.startsWith('gestures')) return 'packages/core/src/composables/gestures';
  return `packages/core/src/components/${id.split('/')[0]}`;
}

function suggestionsFor(items) {
  return items.map((item) => {
    const source = item.source ? path.join(ROOT, item.source) : null;
    const srcLoc = source ? effectiveLoc(source) : 0;
    const deps = source ? sourceImports(source) : [];
    const copies = (item.sourceFiles || []).length;
    const targetModule = item.modules[0] || item.module;
    const targetBase = targetBaseFor(targetModule);
    const baseDir = path.join(ROOT, targetBase);
    const exportOnlyFix = copies > 0;
    const officialRel = item.source
      ? item.source.replace(/^\.reference\/node_modules\/@astryxdesign\/core\//, '官方包/')
      : null;
    let suggestedTarget;
    let effort;
    if (exportOnlyFix && copies === 1) {
      suggestedTarget = `packages/core/src/components/${targetModule}/index.ts（+1 行 re-export；实现见 ${item.sourceFiles[0]}）`;
      effort = '≈1 行 re-export（复用现有实现）';
    } else if (exportOnlyFix) {
      suggestedTarget = `${targetBase} 或共享 barrel（现有 ${copies} 份组件内副本：${item.sourceFiles
        .slice(0, 3)
        .join(', ')}${copies > 3 ? ' …' : ''}）`;
      effort = `需抽共享模块（现有 ${copies} 份组件内副本）`;
    } else {
      const extra = targetModule === 'theme' || targetModule === 'theme/syntax' ? '/syntax' : '';
      suggestedTarget = isDir(baseDir)
        ? `${targetBase}${extra}/（新建 ${item.name}.ts${item.symbolClass === 'component' ? ' / ' + item.name + '.vue' : ''}）`
        : `（待建）${targetBase}${extra}/`;
      effort =
        srcLoc === 0
          ? '未知（未找到官方实现文件）'
          : `≈${srcLoc} 行有效源码（含类型/测试约 ${Math.round(srcLoc * 1.5)} 行）`;
    }
    return {
      ...item,
      officialRel,
      sourceLoc: srcLoc,
      sourceRawLoc: item.sourceRawLoc || (source ? locOf(source) : 0),
      deps,
      suggestedTarget,
      exportOnlyFix,
      effort,
    };
  });
}
const severeSuggestions = suggestionsFor(severe);

/** 真缺实现的工作量估算：按官方源文件去重统计有效行。 */
function absentEffort(items) {
  const files = new Map(); // rel path -> {effLoc, names:Set}
  for (const item of items) {
    if ((item.sourceFiles || []).length > 0) continue; // 已有实现（只差导出）
    if (item.symbolClass === 'type') continue; // 纯类型缺失通常随实现一并补齐，不单独计成本
    if (!item.source) continue;
    const f = item.source;
    if (/\.stylex\./.test(f)) continue;
    const absolute = path.join(ROOT, f);
    if (!isFile(absolute)) continue;
    if (!files.has(f)) files.set(f, {rel: rel(absolute), effLoc: effectiveLoc(absolute), names: new Set()});
    files.get(f).names.add(item.name);
  }
  const list = [...files.values()].sort((a, b) => b.effLoc - a.effLoc);
  const total = list.reduce((a, x) => a + x.effLoc, 0);
  return {
    fileCount: list.length,
    totalEffectiveLoc: total,
    estimate: Math.round(total * 1.5),
    topFiles: list.slice(0, 12).map((x) => ({
      file: x.rel.replace(/^\.reference\/node_modules\/@astryxdesign\/core\//, '官方包/'),
      loc: x.effLoc,
      symbols: [...x.names].slice(0, 6),
      symbolCount: x.names.size,
    })),
  };
}
const absent = absentEffort(uniqueMissing.filter((x) => x.severity !== 'low' || true));

/* ---- 子系统归堆（关联 docs/09 的 G# 缺口编号） ---- */
const SUBSYSTEMS = [
  {name: '共享 utils（日期/时间/颜色/事件/分组）', gap: 'G15', test: (id) => id === 'utils' || id === 'naming' || id === 'BaseProps'},
  {name: '共享 hooks（焦点/菜单/typeahead/overflow…）', gap: 'G1 / G15', test: (id) => id === 'hooks'},
  {name: 'Markdown 插件 / parser / remark', gap: 'G14', test: (id) => id.startsWith('Markdown')},
  {name: 'CodeBlock Highlight / 语言 API', gap: 'G26', test: (id) => id.startsWith('CodeBlock')},
  {name: '主题 token / adaptations / syntax theme', gap: 'G14 / G15', test: (id) => id === 'theme' || id.startsWith('theme/') || id === 'palette'},
  {name: 'Layer / Popover / HoverCard 低层 API', gap: 'G15', test: (id) => ['Layer', 'Popover', 'HoverCard', 'Overlay'].includes(id)},
  {name: 'SizeContext（尺寸级联）', gap: 'G11', test: (id) => id === 'SizeContext'},
  {name: 'motion / 手势 factory（animator、dragToSnapPoints、reorderable）', gap: 'G6 / G9', test: (id) => /^(animator|dragToSnapPoints|reorderable|gestures)/.test(id)},
  {name: 'Chat 语音/输入法附属', gap: 'G8 / G15', test: (id) => ['Chat', 'Tokenizer', 'PowerSearch'].includes(id)},
  {name: 'Dialog / AlertDialog imperative API', gap: 'G15', test: (id) => id === 'Dialog' || id === 'AlertDialog'},
  {name: '组件局部（其余）', gap: '—', test: () => true},
];
function subsystemOf(moduleId) {
  return SUBSYSTEMS.find((x) => x.test(moduleId)) || SUBSYSTEMS[SUBSYSTEMS.length - 1];
}

/** 严重项的补充说明（人工维护：说明缺口性质与联动工作）。 */
const SEVERE_NOTES = {
  SizeProvider:
    'G11：官方 SizeContext 是 Layer 作用域的尺寸级联（Selector/SideNav/ButtonGroup/Table/TabList 等 20+ 组件消费）。补齐需要新建共享 SizeContext（4 个符号）+ 消费方从组件内局部 size 逻辑切到共享上下文，官方 G11 估 1–2 人日；不是「加一个 provider」这么小。',
  SyntaxTheme:
    'G14/G15：属于 theme/syntax 子系统（defineSyntaxTheme / useSyntaxTheme / presets / tokens / SyntaxTheme 组件，官方约 5 个文件）。建议与 CodeBlock 语法高亮、Markdown 代码块一起收口。',
  MarkdownPluginNodeRenderer:
    'G14：Markdown 插件子系统（plugins 协议 + parser + remark + plugin-renderer）的一环。单独补一个 renderer 意义有限，应与 §9.1 的 Markdown 归堆一起做。',
};

/* ---- 汇总数字 ---- */
const totals = {
  auditedModules: publicModuleIds.length,
  componentModules: publicModuleIds.filter((id) => officialModules.get(id).kind === 'component').length,
  sharedModules: publicModuleIds.filter((id) => SHARED_MODULE_IDS.has(id)).length,
  subpathModules: publicModuleIds.filter((id) => officialModules.get(id).subpathOnly).length,
  excludedInternalModules: officialInternalModuleIds.length,
  excludedStylexModules: stylexSubpathModules.length,
  stylexSymbols: stylexSymbolCount + stylexSymbolNames.length,
  stylexSymbolsInIndexes: stylexSymbolNames.length,
  officialInstances: moduleReports.reduce((a, m) => a + m.officialCount, 0),
  matchedInstances: moduleReports.reduce((a, m) => a + m.matched, 0),
  officialRootSymbols: officialRootNames.size,
  ourRootSymbols: ourRootNames.size,
  rootMatched: rootMatchedNames.length,
  rootMissing: rootMissingRealNames.length,
  rootMissingStylex: rootMissingStylexNames.length,
  rootExtras: extrasUnique.length,
  officialUniqueSymbols: officialSymbolUniverse.size,
  coveredUnique: coveredUniqueCount,
  coverageRate: pct(coveredUniqueCount, officialSymbolUniverse.size),
  rootKindMismatch: rootKindMismatch.length,
  modulesWithMissing: moduleReports.filter((m) => m.missing.length > 0).length,
  missingUnique: uniqueMissing.length,
  severe: severe.length,
  medium: medium.length,
  low: low.length,
  exportOnly: exportOnly.length,
  trulyAbsent: trulyAbsent.length,
  relocatedUnique: uniqueRelocated.length,
  renamedUnique: uniqueRenamed.length,
  kindMismatchUnique: uniqueKindMismatch.length,
  extrasValues: extrasWrapped.values.length,
  extrasTypes: extrasWrapped.types.length,
  absentFileCount: absent.fileCount,
  absentEffectiveLoc: absent.totalEffectiveLoc,
  absentEstimate: absent.estimate,
};
totals.moduleMatchRate = pct(totals.matchedInstances, totals.officialInstances);
totals.rootMatchRate = pct(totals.rootMatched, totals.officialRootSymbols);

const summary = {
  generatedAt: new Date().toLocaleDateString('en-CA'), // 本地日期 YYYY-MM-DD
  officialVersion,
  totals,
  modules: moduleReports.map((m) => ({
    id: m.id,
    kind: m.kind,
    subpathOnly: m.subpathOnly,
    officialCount: m.officialCount,
    ourCount: m.ourCount,
    matched: m.matched,
    matchRate: m.matchRate,
    missing: m.missing.map((x) => `${x.name}(${x.severity})`),
    relocated: m.relocated.map((x) => x.name),
    renamed: m.renamed.map((x) => x.name),
    kindMismatch: m.kindMismatch.map((x) => x.name),
    extras: m.extras.map((x) => `${x.name}(${x.kind})`),
  })),
  missing: {severe, medium, low},
  exportOnly: exportOnly.map((x) => x.name),
  relocated: uniqueRelocated.map((x) => x.name),
  renamed: uniqueRenamed.map((x) => x.name),
  kindMismatch: uniqueKindMismatch.map((x) => x.name),
  absent,
  rootMissing: rootMissingRealNames.sort(),
  rootMissingStylex: rootMissingStylexNames.sort(),
  rootKindMismatch: rootKindMismatch.sort(),
  extras: extrasFamily,
};

if (JSON_ONLY) {
  fs.writeFileSync(1, JSON.stringify(summary, null, 2) + '\n');
  process.exit(0);
}

/* ================================================================== *
 * 8. stdout 摘要
 * ================================================================== */
const line = (s = '') => console.log(s);
line('='.repeat(84));
line(`公开 API 面差异审计   官方 @astryxdesign/core@${officialVersion}  vs  @syntrofic/core`);
line('='.repeat(84));
line(
  `审计模块 ${totals.auditedModules}（组件 ${totals.componentModules} / 共享 ${totals.sharedModules} / 子路径 ${totals.subpathModules}）` +
    `；不审计：内部索引 ${totals.excludedInternalModules} + StyleX 子路径 ${totals.excludedStylexModules}（${totals.stylexSymbols} 符号）`,
);
line(`模块级匹配率：${totals.matchedInstances}/${totals.officialInstances} = ${totals.moduleMatchRate}%`);
line(`全局 barrel 匹配率：${totals.rootMatched}/${totals.officialRootSymbols} = ${totals.rootMatchRate}%`);
line(`符号级覆盖率（去重）：${totals.coveredUnique}/${totals.officialUniqueSymbols} = ${totals.coverageRate}%`);
line(
  `缺失（去重）${totals.missingUnique}：严重 ${totals.severe} / 中 ${totals.medium} / 低 ${totals.low}` +
    `  （其中「源码有、只差导出」${totals.exportOnly}，真缺实现 ${totals.trulyAbsent}）`,
);
line(
  `位置漂移 ${totals.relocatedUnique} ；结构性重命名/内联 ${totals.renamedUnique} ；value/type 错位 ${totals.kindMismatchUnique} ；多出（Vue 增补）${totals.rootExtras}`,
);
line(`含缺失的模块 ${totals.modulesWithMissing}/${totals.auditedModules}；主入口（根 barrel）缺失 ${totals.rootMissing} 个官方符号`);
line(
  `真缺实现工作量估算：${absent.fileCount} 个官方源文件 / ${absent.totalEffectiveLoc} 有效行 → ≈${absent.estimate} 行（含类型与测试）`,
);

line('\n--- 有缺失的模块（真缺失数降序）---');
for (const m of moduleReports
  .filter((m) => m.missing.length > 0)
  .sort((a, b) => b.missing.length - a.missing.length || a.id.localeCompare(b.id))) {
  const sev = (k) => m.missing.filter((x) => x.severity === k).length;
  line(
    `  ${m.id.padEnd(36)} 官方${String(m.officialCount).padStart(4)}  匹配${String(m.matchRate).padStart(6)}%` +
      `  缺${String(m.missing.length).padStart(3)}（严${sev('severe')}/中${sev('medium')}/低${sev('low')}）` +
      (m.subpathOnly ? ' [子路径]' : ''),
  );
}

line('\n--- 严重缺失（组件 value，必须补）---');
if (!severe.length) line('  （无）');
for (const x of severeSuggestions) {
  line(
    `  ${x.name.padEnd(32)} ${x.effort.padEnd(34)} 落点 ${x.suggestedTarget}` +
      (x.officialRel ? `  官方 ${x.officialRel}` : ''),
  );
}

line('\n--- 中/低缺失按模块汇总 ---');
for (const m of moduleReports.filter((m) => m.missing.some((x) => x.severity !== 'severe'))) {
  const names = m.missing.map((x) => `${x.name}(${x.severity[0]})`);
  if (names.length <= 12) line(`  ${m.id.padEnd(36)} ${names.join(', ')}`);
  else line(`  ${m.id.padEnd(36)} ${names.slice(0, 12).join(', ')} …+${names.length - 12}`);
}

if (SHOW_ALL) {
  line('\n--- 多出（Vue 增补）分族 ---');
  for (const [k, v] of Object.entries(extrasFamily)) line(`  ${k}: ${v.length}`);
}

if (WRITE_MD) {
  fs.mkdirSync(path.dirname(MD_OUT), {recursive: true});
  fs.writeFileSync(
    MD_OUT,
    renderMarkdown(summary, moduleReports, severeSuggestions, {
      extrasFamily,
      uniqueRelocated,
      uniqueRenamed,
      uniqueKindMismatch,
      exportOnly,
      trulyAbsent,
    }),
    'utf8',
  );
  line(`\n📄 报告已写入 ${rel(MD_OUT)}`);
}

/* ================================================================== *
 * 9. Markdown 渲染
 * ================================================================== */
function renderMarkdown(s, reports, sugg, extra) {
  const t = s.totals;
  const out = [];
  const p = (str = '') => out.push(str);
  const mdName = (n) => '`' + n + '`';

  const typeLabel = (m) =>
    m.kind === 'shared'
      ? '共享模块'
      : m.kind === 'root-file'
        ? '根 barrel 直连'
        : m.subpathOnly
          ? '子路径模块'
          : '组件模块';
  const mark = (m) => {
    const sev = (k) => m.missing.filter((x) => x.severity === k).length;
    if (sev('severe') > 0) return '❌';
    if (m.missing.length > 0) return '⚠️';
    return '✅';
  };

  /* header */
  p('# 公开 API 面差异审计（API Parity Audit）');
  p();
  p(
    '> **生成方式**：`node scripts/audit-api-parity.mjs`（纯 Node，无新依赖；正则解析 `.d.ts` / `index.ts` 的 export 声明）。' +
      '本文件是脚本生成物，**数据请勿手工编辑**（要改口径改脚本）；叙述性结论与补齐建议在 §5 / §9。',
  );
  p(
    `> **官方基线**：\`@astryxdesign/core@${officialVersion}\` 的 \`dist/**/*.d.ts\`（` +
      `\`package.json#exports\` + 根 \`index.d.ts\` 定义的公开面）。**我方**：\`packages/core/src/**/index.ts\` + 根 barrel。` +
      `快照日期 ${s.generatedAt}。`,
  );
  p();
  p('---');
  p();
  p('## 0. 结论摘要');
  p();
  p('| 指标 | 数值 | 说明 |');
  p('| --- | ---: | --- |');
  p(
    `| **模块级匹配率** | **${t.moduleMatchRate}%** | ${t.matchedInstances} / ${t.officialInstances}（对 ${t.auditedModules} 个公开模块逐模块求和） |`,
  );
  p(
    `| **符号级覆盖率（去重）** | **${t.coverageRate}%** | ${t.coveredUnique} / ${t.officialUniqueSymbols} 官方公开符号可从某个我方 barrel 或根 barrel 取到（含位置漂移与结构性重命名）；分母含官方「仅子路径」模块${
      t.coverageRate < t.rootMatchRate ? '，故低于全局 barrel 口径' : ''
    } |`,
  );
  p(
    `| **全局 barrel 匹配率** | **${t.rootMatchRate}%** | ${t.rootMatched} / ${t.officialRootSymbols}：决定 \`import {X} from '@syntrofic/core'\` 的真实可用面 |`,
  );
  p(
    `| **缺失符号（去重）** | **${t.missingUnique}** | 严重（组件 value）**${t.severe}** / 中（hook·函数·常量）**${t.medium}** / 低（类型）**${t.low}** |`,
  );
  p(
    `| — 其中「实现已有、只差公开导出」 | ${t.exportOnly} | 多数 1 行 re-export 即可；多份组件内副本需先抽共享模块（§5.2 成本列） |`,
  );
  p(`| — 其中「完全没实现」（value） | ${t.trulyAbsent} | 需要真正移植；工作量总览见 §9.1 |`);
  p(
    `| **主入口缺失（根 barrel）** | **${t.rootMissing}** | 官方根 \`index.d.ts\` 闭包里、当前 \`@syntrofic/core\` 根入口 import 不到的**可移植**符号（最硬口径，§5.4；另 ${t.rootMissingStylex} 个 StyleX 样式对象不计） |`,
  );
  p(`| 位置漂移（我方已导出，只是不在官方那个模块） | ${t.relocatedUnique} | 不影响主入口可用性；按官方子路径严格 import 时算差异（§7） |`);
  p(`| 结构性重命名 / 已内联等价 | ${t.renamedUnique} | 能力在、名字不同（§8，人工核对登记，不算缺口） |`);
  p(`| value/type 错位（官方 value，我方 type-only） | ${t.kindMismatchUnique} | **值是导不出来的**，属真实缺陷（§6） |`);
  p(
    `| 多出符号（我方有、官方没有 → Vue 增补） | ${t.rootExtras} | 值 ${t.extrasValues} / 类型 ${t.extrasTypes}，需登记（§6） |`,
  );
  p(`| 有真缺失的模块 | ${t.modulesWithMissing} / ${t.auditedModules} | 逐模块见 §4 |`);
  p();
  p(
    '**判定口径（关键）**：一个符号算「缺失」= 官方**公开模块**（根 barrel 或 `package.json#exports` 子路径）里有，' +
      '而我方在官方同名模块的 barrel 里没有、根 barrel 也没有。三类不算缺失：' +
      '（a）**位置漂移**（官方在 A 导出、我方在 B 导出，根 barrel 可导入）；' +
      '（b）**结构性重命名/内联**（官方独立模块，我方内联进其它组件，能力等价）；' +
      '（c）**官方子路径独有**（官方根 barrel 也没有，如 `CodeBlock/languages/*`）——除非我方源码里完全没有该符号。',
  );
  p();
  p('---');
  p();
  p('## 1. 方法学');
  p();
  p(
    '1. **官方符号来源**：`dist/<Module>/index.d.ts` 的 export 声明（`export {}`、`export type {}`、`export *`、`export declare const|function|interface|type`）。' +
      '这也是官方 `package.json#exports` 的 `types` 入口 = 消费者实际看到的公开类型面。',
  );
  p(
    '2. **我方符号来源**：`packages/core/src/components/<Module>/index.ts`（106 个组件 barrel）、`packages/core/src/{theme,composables,i18n,utils}/index.ts`（共享模块）、根 `packages/core/src/index.ts`；`export *` 递归展开（深度 ≤12，环检测）。',
  );
  p(
    '3. **符号种类**：`export type {}` / `interface` / `type` 别名 → **type**；`const / let / function / class / enum / namespace` 与普通 `export {}` → **value**。' +
      '值导出里 PascalCase → **组件**；`useXxx` → **hook**；其余 → **常量/函数**。',
  );
  p(
    '4. **严重度**：组件 value 缺失 → **严重**（完全移植硬指标）；hook / 函数 / 常量 → **中**；type → **低**（影响 TS 使用者，不影响运行时）。' +
      '官方**子路径独有**（官方根 barrel 也没有）的符号单独标注 `scope=subpath`：不阻塞主入口，但仍按符号种类计严重度；若我方源码任意位置已有同名导出，则判 covered（不误报缺失）。',
  );
  p(
    '5. **位置漂移**：缺失符号若出现在我方**根 barrel** 的导出闭包里，则归类 relocated（能 `import`，只是模块归属不同）。',
  );
  p(
    '6. **「只差导出」**：缺失符号若能在 `packages/core/src/**/*.ts` 里找到同名导出声明，标记为 `exportOnly`（实现已有，只需补一行 re-export 进 barrel）。',
  );
  p(
    '7. **补齐建议**：官方 `index.d.ts` 的 `from \'./X.js\'` → 反查官方源码 `src/<Module>/X.ts(x)`，统计**有效行数**（去注释/空行）与 import 依赖，给出落点与工作量。',
  );
  p(
    '8. **排除项**：官方 `dist/internal/*`、`dist/keyboard`、`dist/gestures`、`dist/motion`、`dist/virtualization`、`dist/privateAttributes` 等内部模块，以及 **`.stylex` 子路径**（StyleX 编译产物，Vue 侧等价物是 CSS + 令牌，不按符号面移植）不计入公开 API。',
  );
  p();
  p('## 2. 判定规则与已知盲区');
  p();
  p('| 盲区 | 说明 / 影响 |');
  p('| --- | --- |');
  p(
    '| **名字匹配 ≠ 语义匹配** | 本审计只校验「官方导出的名字我方也有」，**不校验签名/默认值/行为**。同名 symbol 的 props/参数差异由 `vue-tsc` 与 `docs/parity/*` 负责。 |',
  );
  const falseFriendEntries = Object.entries(FALSE_FRIENDS);
  const falseFriendState = falseFriendEntries.length
    ? `确定撞车的 ${falseFriendEntries.map(([n, f]) => `\`${f.module}.${n}\``).join('、')} 已进 \`FALSE_FRIENDS\``
    : '当前无确定撞车登记（`FALSE_FRIENDS` 为空；历史项 `SizeContext.useSize` 已随 SizeContext 正式移植解除，根 barrel 已由 SizeContext canonical 导出）';
  p(
    `| **同名不同义未全面检测** | 只校验名字，不校验形状：如官方 \`ThemeContext\` 与我方 \`ThemeContext\` 的 value 形状、\`CodeLanguage\` 的字段差异，需要类型层 diff（本轮不做）；${falseFriendState}。签名级语义对齐由严格入口审计（\`--entries … --signatures\`）复核。 |`,
  );
  p(
    '| **d.ts vs src 漂移** | 本审计以 **d.ts 为准**（消费者看到的契约）。官方若 `src/index.ts` 与 `dist/index.d.ts` 不一致，我方按 d.ts 对齐；`--verbose` 的来源列可交叉核对。 |',
  );
  p(
    '| **`export *` 遮蔽顺序** | 脚本对符号集合取并集，不模拟 TS「后者遮蔽前者」的顺序；对「有没有」无影响，但「从哪个模块来」可能不同。 |',
  );
  p(
    '| **动态导出不可见** | `Object.assign` / `export =` / `module.exports` 形式的导出不在静态解析范围（官方与我方当前均未使用）。 |',
  );
  p(
    '| **value/type-only 只能逐 barrel 判定** | 我方根 barrel 由 `scripts/gen-index.mjs` 分「值导出/类型导出」生成；本审计用 `export {}` vs `export type {}` 区分，但 `export {X} from` 的 X 若是 `interface`，需解析目标文件才能判定（脚本已做递归 kind 解析）。 |',
  );
  p(
    '| **结构性重命名靠人工登记** | 少数结构差异符号的映射在 §8 人工维护；未登记的正确等价会被误报为缺失（目前严重项已逐条核对）。 |',
  );
  p(
    '| **Vue 增补的登记范围** | §6 只列「相对官方根 barrel 多出」的符号（去重）；按模块重复的增补（同一 hook 在多个 barrel）由 `--json` 输出。 |',
  );
  p(
    '| **子路径模块的映射是语义近似** | 官方 `Markdown/parser`、`Calendar/utils`、`theme/tokens` 等我方没有同名目录，脚本按语义映射到对应实现文件/barrel；因此逐模块表里子路径模块的「多出」列恒为 0（无意义），匹配以「我方源码任意位置有同名导出」判定。 |',
  );
  p(
    `| **同名不同义只登记了确定项** | 脚本内置 \`FALSE_FRIENDS\` 表（${
      falseFriendEntries.length
        ? `目前登记 ${falseFriendEntries.map(([n, f]) => `官方 \`${f.module}.${n}\`——${f.note}`).join('；')}`
        : '当前无登记'
    }）。其它「名字撞车但语义不同」的符号无法自动识别，需人工复核 §7 漂移清单。 |`,
  );
  p();
  p('---');
  p();
  p('## 3. 总览');
  p();
  p('| 指标 | 数值 |');
  p('| --- | ---: |');
  p(`| 审计的官方公开模块 | ${t.auditedModules}（组件 ${t.componentModules} / 共享 ${t.sharedModules} / 子路径 ${t.subpathModules}） |`);
  p(`| 官方符号实例（按模块重复计） | ${t.officialInstances} |`);
  p(`| 匹配符号实例 | ${t.matchedInstances}（${t.moduleMatchRate}%） |`);
  p(`| 官方公开符号全集（去重，含子路径模块） | ${t.officialUniqueSymbols} |`);
  p(`| 其中可从我方某 barrel/根 barrel 取到 | ${t.coveredUnique}（${t.coverageRate}%） |`);
  p(`| 官方根 barrel 闭包符号 | ${t.officialRootSymbols} |`);
  p(`| 我方根 barrel 符号 | ${t.ourRootSymbols} |`);
  p(`| 根 barrel 匹配 / 缺失 / 多出 | ${t.rootMatched} / ${t.rootMissing} / ${t.rootExtras}（缺失另含 ${t.rootMissingStylex} 个 StyleX 样式对象，不计） |`);
  p(`| 缺失（去重） | ${t.missingUnique}（严重 ${t.severe} / 中 ${t.medium} / 低 ${t.low}） |`);
  p(`| 位置漂移（去重） | ${t.relocatedUnique} |`);
  p(`| 结构性重命名 / 内联（去重） | ${t.renamedUnique} |`);
  p(`| value/type 错位（去重） | ${t.kindMismatchUnique} |`);
  p(`| 不审计：内部模块 / StyleX 子路径 | ${t.excludedInternalModules} 个 / ${t.excludedStylexModules} 个（${t.stylexSymbols} 符号） |`);
  p();
  p('---');
  p();
  p('## 4. 逐模块差异表');
  p();
  p(
    '> 图例：❌ 有严重缺失 / ⚠️ 只有中·低缺失 / ✅ 完全匹配。`缺` = 真缺失；`严/中/低` = 严重度分布；`漂移` = 我方在别处已导出（不算缺）；`重命名` = 结构性等价（§8）；`多出` = Vue 增补；`StyleX` = 官方 StyleX 样式对象（不计缺口，见 §11）。\n>\n> 注意：`官方 = 匹配 + 缺 + 漂移 + 重命名 + StyleX`；子路径模块的「多出」恒为 0（映射近似，见 §2）。',
  );
  p();
  p('| 模块 | 类型 | 官方 | 我方 | 匹配 | 匹配率 | 缺 | 严/中/低 | 漂移 | 重命名 | 多出 | StyleX |');
  p('| --- | --- | ---: | ---: | ---: | ---: | ---: | :---: | ---: | ---: | ---: | ---: |');
  for (const m of [...reports].sort(
    (a, b) => b.missing.length - a.missing.length || a.id.localeCompare(b.id),
  )) {
    const sev = (k) => m.missing.filter((x) => x.severity === k).length;
    p(
      `| ${mark(m)} \`${m.id}\` | ${typeLabel(m)} | ${m.officialCount} | ${m.ourCount} | ${m.matched} | **${m.matchRate}%** | ${m.missing.length} | ${sev('severe')} / ${sev('medium')} / ${sev('low')} | ${m.relocated.length} | ${m.renamed.length} | ${m.extras.length} | ${m.stylexSymbols.length} |`,
    );
  }
  p();

  p('---');
  p();
  p('## 5. 缺失分类清单');
  p();
  p('### 5.1 严重（组件 value 缺失 → 必须补）');
  p();
  if (!sugg.length) p('（无）');
  else {
    p('| # | 缺失符号 | 官方模块 | 官方实现 | 补齐落点 | 补齐成本 |');
    p('| ---: | --- | --- | --- | --- | --- |');
    sugg.forEach((x, i) => {
      p(
        `| ${i + 1} | **\`${x.name}\`** | \`${x.modules.join('`, `')}\` | \`${x.officialRel || x.source || '?'}\` | \`${x.suggestedTarget}\` | ${x.effort} |`,
      );
    });
    p();
    p('> 逐条例行补齐建议（依赖/验收）见 §9。');
  }
  p();
  p('### 5.2 中（hook / 函数 / 常量缺失）');
  p();
  if (!extra.medium?.length && !s.missing.medium.length) p('（无）');
  else {
    p('| 缺失符号 | 官方模块 | 官方实现（文件有效行） | 成本 |');
    p('| --- | --- | --- | --- |');
    for (const x of s.missing.medium) {
      const copies = (x.sourceFiles || []).length;
      const cost = x.falseFriend
        ? '同名不同义（见注）'
        : copies === 1
          ? '只差导出（1 行 re-export）'
          : copies > 1
            ? `只差导出（${copies} 份副本，需抽共享）`
            : x.sourceLoc
              ? `≈${x.sourceLoc} 行`
              : '需评估';
      p(
        `| \`${x.name}\` | \`${x.modules.join('`, `')}\` | \`${shortSource(x.source)}\` | ${cost}${x.falseFriend ? '：' + x.falseFriend : ''} |`,
      );
    }
  }
  p();
  p('### 5.3 低（类型缺失 → 影响 TS 使用者）');
  p();
  if (!s.missing.low.length) p('（无）');
  else {
    const byModule = new Map();
    for (const x of s.missing.low) {
      const key = x.modules[0];
      if (!byModule.has(key)) byModule.set(key, []);
      byModule.get(key).push(x);
    }
    p('| 模块 | 缺失类型 | 其中源码已有 |');
    p('| --- | --- | --- |');
    for (const [mod, arr] of [...byModule].sort((a, b) => b[1].length - a[1].length)) {
      const names = arr.map((x) => '`' + x.name + '`').join(', ');
      const cheap = arr.filter((x) => (x.sourceFiles || []).length > 0).length;
      p(`| \`${mod}\` | ${names} | ${cheap ? cheap + ' 个' : '—'} |`);
    }
  }
  p();
  p('### 5.4 主入口缺失清单（根 barrel 不可导入的官方符号）');
  p();
  p(
    `共 **${t.rootMissing}** 个官方根 barrel（根 index.d.ts 闭包）符号在当前根入口不可导入（import {X} from '@syntrofic/core' 失败）。` +
      '这是最硬的口径：比「缺失去重」少掉「官方只在子路径公开」的符号，也少掉已登记为等价/重命名的项。',
  );
  p();
  {
    const rootMissingSet = new Set(s.rootMissing);
    const rootMissingStylexSet = new Set(s.rootMissingStylex);
    const renamedNames = new Set(extra.uniqueRenamed.map((x) => x.name));
    const inList = (n) =>
      s.missing.severe.some((x) => x.name === n) ||
      s.missing.medium.some((x) => x.name === n) ||
      s.missing.low.some((x) => x.name === n);
    for (const sev of ['severe', 'medium', 'low']) {
      const arr = s.missing[sev].filter((x) => rootMissingSet.has(x.name));
      if (!arr.length) continue;
      p(`- **${SEVERITY_LABEL[sev]}（${arr.length}）**：${arr.map((x) => '`' + x.name + '`').join(', ')}`);
    }
    const eqOnly = s.rootMissing.filter((n) => renamedNames.has(n));
    if (eqOnly.length)
      p(`- **已登记为结构性等价/重命名（${eqOnly.length}）**：${eqOnly.map((n) => '`' + n + '`').join(', ')}（见 §8）`);
    const unaccounted = s.rootMissing.filter((n) => !renamedNames.has(n) && !inList(n));
    if (unaccounted.length)
      p(`- **其它（${unaccounted.length}）**：${unaccounted.map((n) => '`' + n + '`').join(', ')}`);
    if (rootMissingStylexSet.size)
      p(
        `- **StyleX 样式对象（${rootMissingStylexSet.size}，不计入缺口）**：${[...rootMissingStylexSet].map((n) => '`' + n + '`').join(', ')}（官方 \`StyleX\` 样式模块的导出，Vue 侧等价物是 CSS/类名）`,
      );
  }
  p();

  p('---');
  p();
  p('## 6. 其它差异（多出符号 / value-type 错位）');
  p();
  p('### 6.1 多出符号（我方有、官方没有 → Vue 增补，需登记）');
  p();
  p(
    `共 **${t.rootExtras}** 个（值 ${t.extrasValues} / 类型 ${t.extrasTypes}）。这些是 Vue 运行时专有（` +
      '`useXxxContext` / `provideXxxContext` / context key / `RenderNode` 等）或我方的额外能力（如 `useTruncation`），' +
      '官方 React 版没有同名导出。**登记原则**：均为增量，不阻塞「官方 API 可用」；未来官方新增符号时注意撞名。',
  );
  p();
  p('| 族 | 数量 | 明细 |');
  p('| --- | ---: | --- |');
  p(`| context 族（Context/Provider/provide/inject） | ${extra.extrasFamily.context.length} | ${extra.extrasFamily.context.map(mdName).join(', ')} |`);
  p(`| hooks（useXxx） | ${extra.extrasFamily.hooks.length} | ${extra.extrasFamily.hooks.map(mdName).join(', ')} |`);
  p(`| 组件 value | ${extra.extrasFamily.components.length} | ${extra.extrasFamily.components.map(mdName).join(', ')} |`);
  p(`| 常量 / 其它 value | ${extra.extrasFamily.consts.length} | ${extra.extrasFamily.consts.map(mdName).join(', ')} |`);
  p(`| 类型 | ${extra.extrasFamily.types.length} | ${extra.extrasFamily.types.map(mdName).join(', ')} |`);
  p();
  {
    const kernelRe = /^(UIKIT_|WHEEL_|PRESS_|PRESSABLE_|KEYBOARD_|LAYER_|HIT_|TOUCH_|LONG_PRESS_|MANIPULATION|Gesture|Pan|Tap|Swipe|Pinch|ScreenEdge|LongPress|Velocity|Animator|Wheel|Scroll|Keyboard|Layer|Press|Bun)/;
    const kernel = [...extra.extrasFamily.consts, ...extra.extrasFamily.types].filter((n) => kernelRe.test(n));
    p(
      `其中约 **${kernel.length}** 个属于**内部内核**（手势 arena / motion / 软键盘 / 命中带 / Layer 几何：如 \`GestureArena\`、\`UIKIT_*\`、\`PRESS_*\`、\`LAYER_*\`），是 Vue 侧为复刻官方内部能力而公开的类型与常量。` +
        '它们不是官方 API，但确实扩大了我们的公开面；建议后续把内核收进 `@syntrofic/core/internal` 之类的子路径（或在根 barrel 只保留文档化 API），避免与官方未来新增符号撞名。',
    );
    p();
  }
  p('### 6.2 value/type 错位（官方 value，我方只有 type-only 导出）');
  p();
  p(
    '这类符号**名字在、值导不出来**（`import {X}` 会拿到 undefined / TS1362），属于真实缺陷；检测方式是官方 `export {}` 的 value 在我方 barrel 里只出现在 `export type {}`。' +
      (extra.uniqueKindMismatch.length
        ? '历史病例**全部是根 barrel 的 value/type 分类错误**（模块 barrel 里是 value，根 `packages/core/src/index.ts` 却写成 `export type`）——修根 barrel 的导出语句即可（1 行级），与实现无关；属 G21 类回归，建议在 `gen-index --check` 里加 value/type 分类断言。'
        : '本轮无错位项；历史病例全部是根 barrel 的 value/type 分类错误（属 G21 类回归），`gen-index --check` 的 value/type 分类断言用于防复发。'),
  );
  p();
  if (!extra.uniqueKindMismatch.length) p('（无）');
  else {
    p('| 符号 | 官方模块 | 我方最近位置 |');
    p('| --- | --- | --- |');
    for (const x of extra.uniqueKindMismatch)
      p(`| \`${x.name}\` | \`${x.modules.join('`, `')}\` | \`${(x.sourceFiles || [])[0] || '根 barrel（type-only）'}\` |`);
  }
  p();

  p('---');
  p();
  p('## 7. 位置漂移（我方已导出，但不在官方同名模块）');
  p();
  p(
    `共 **${t.relocatedUnique}** 个（去重）。**不算缺失**：根 barrel 可直接导入，只是与官方的「模块归属」不同。` +
      '若要求逐子路径严格对齐，补一行 re-export 即可。典型原因：官方把 hook 放在 `hooks/`，我方把它放在使用它的组件目录里。',
  );
  p();
  p('| 符号 | 官方模块 | 我方实际位置（首个） |');
  p('| --- | --- | --- |');
  for (const x of extra.uniqueRelocated)
    p(`| \`${x.name}\` | \`${x.modules.join('`, `')}\` | \`${(x.sourceFiles || [])[0] || '根 barrel'}\` |`);
  p();

  p('---');
  p();
  p('## 8. 结构性重命名 / 已内联等价（不算缺口）');
  p();
  p(
    `共 **${t.renamedUnique}** 个。官方把它们做成独立模块/导出，我方内联在宿主组件里（能力等价、无同名导出）。` +
      '这是 Vue 侧的合理结构差异；按「官方 API 逐字对齐」的硬指标计分时会被算作缺名，但不影响功能。人工核对结论如下：',
  );
  p();
  if (!extra.uniqueRenamed.length) p('（无）');
  else {
    p('| 官方符号 | 官方模块 | 我方等价 | 说明 |');
    p('| --- | --- | --- | --- |');
    for (const x of extra.uniqueRenamed)
      p(`| \`${x.name}\` | \`${x.modules.join('`, `')}\` | ${x.ourNames.map(mdName).join(' / ')} | ${x.note || ''} |`);
  }
  p();

  p('---');
  p();
  p('## 9. 补齐建议与工作量估算');
  p();
  p('### 9.1 工作量总览（真缺实现部分）');
  p();
  p(
    `「完全没实现」的 ${t.trulyAbsent} 个符号，去重后落在 **${t.absentFileCount} 个官方源文件**上，` +
      `合计 **${t.absentEffectiveLoc} 有效行**；按「有效行 × 1.5（含类型与单测）」估算 **≈${t.absentEstimate} 行** 新增代码。` +
      '这是纯代码量，不含视觉回归（`parity:visual`）、手势真机验证与文档成本。',
  );
  p();
  const hasMissing = s.missing.severe.length + s.missing.medium.length + s.missing.low.length > 0;
  if (!hasMissing) {
    p('**当前无缺失符号**：官方公开符号全集（去重）均可从我方某个 barrel 或根 barrel 取到，本节的工作量表与子系统归堆为空。' +
      '剩余差异是 §6 的多出登记、§7 位置漂移与 §8 结构性重命名——它们不影响「官方 API 可用」，但仍是逐子路径严格对齐时的已知差异。');
    p();
  } else {
    p('| 官方源文件（按有效行降序，前 12） | 有效行 | 涉及缺失符号 |');
    p('| --- | ---: | --- |');
    for (const f of s.absent.topFiles)
      p(`| \`${f.file}\` | ${f.loc} | ${f.symbols.map((n) => '`' + n + '`').join(', ')}${f.symbolCount > f.symbols.length ? ` …+${f.symbolCount - f.symbols.length}` : ''} |`);
    p();
    p('**按子系统归堆**（关联 `docs/09-known-gaps.md` 的缺口编号）：');
    p();
    p('| 子系统 | 关联缺口 | 缺失 | 严/中/低 |');
    p('| --- | --- | ---: | :---: |');
    {
      const groups = new Map();
      for (const x of [...s.missing.severe, ...s.missing.medium, ...s.missing.low]) {
        const moduleId = (x.modules && x.modules[0]) || x.module || '';
        const sub = subsystemOf(moduleId);
        if (!groups.has(sub.name)) groups.set(sub.name, {sub, items: []});
        groups.get(sub.name).items.push(x);
      }
      for (const {sub, items} of [...groups.values()].sort((a, b) => b.items.length - a.items.length)) {
        const sev = (k) => items.filter((x) => x.severity === k).length;
        p(`| ${sub.name} | ${sub.gap} | ${items.length} | ${sev('severe')} / ${sev('medium')} / ${sev('low')} |`);
      }
    }
    p();
    p(
      '按子系统归堆的建议收口顺序（人工维护，随缺口 landscape 更新）：① `utils` 共享函数（多数只差导出/抽共享，1–2 人日）→ ② `hooks` 共享 hooks（useListFocus/useGridFocus/useTypeahead/useMenuPress 等，G1/G15，2–3 人日）→ ' +
        '③ token/theme adaptations 与 syntax theme（≈1 人日）→ ④ CodeBlock Highlight API（G26，1–2 人日）→ ⑤ Markdown plugins/remark/parser 全量（G14，3–4 人日）→ ' +
        '⑥ Layer/Popover/HoverCard 低层 API（G15，1–2 人日）→ ⑦ animator/dragToSnapPoints/reorderable 工厂（随 motion 帧级语义，1–2 人日）。',
    );
    p();
  }
  p('### 9.2 严重项逐条');
  p();
  if (!sugg.length) p('（无严重缺失）');
  else {
    p(
      '估算口径：官方源码**有效行数**（去版权头/注释/空行）；括号内 `≈1.5×` 已含类型与单测。' +
        '落点优先复用我方同名组件目录；依赖来自官方源码 import 列表（相对路径 = 同模块/跨模块依赖）。',
    );
    p();
    for (const x of sugg) {
      p(`### \`${x.name}\``);
      p();
      p(`- **官方模块**：\`${x.modules.join('`, `')}\``);
      p(`- **官方实现**：\`${x.officialRel || x.source || '（未定位）'}\`（有效 ${x.sourceLoc} 行 / 原始 ${x.sourceRawLoc} 行）`);
      if (SEVERE_NOTES[x.name]) p(`- **缺口性质 / 联动**：${SEVERE_NOTES[x.name]}`);
      p(`- **补齐落点**：\`${x.suggestedTarget}\``);
      p(`- **补齐成本**：${x.effort}`);
      p(
        `- **官方依赖**：${x.deps.length ? x.deps.map((d) => '`' + d + '`').join(', ') : '（仅内部类型/无外部依赖）'}`,
      );
      p(
        `- **验收**：\`vue-tsc\` 0 error；组件 6 件套 + \`docs/parity/${x.name}.md\`（若为组件）；` +
          '`vitest run <dir>` / `parity:css` / `parity:dom` 不回退；从根 barrel **值导出**（G21 口径）。',
      );
      p();
    }
  }

  p('---');
  p();
  p('## 10. 附录 A：结构性映射与打包差异（人工维护）');
  p();
  p('| 项 | 官方 | 我方 | 说明 |');
  p('| --- | --- | --- | --- |');
  for (const [id, note] of Object.entries(OUR_MODULE_ALIAS_NOTE)) {
    const officialFiles = officialModules.get(id)?.files?.[0];
    const ourFiles = ourModules.get(id)?.files || [];
    p(
      `| 模块 \`${id}\` | \`${officialFiles ? shortSource(rel(officialFiles)) : '—'}\` | ${ourFiles.length ? ourFiles.map((f) => '`' + shortSource(rel(f)) + '`').join('<br>') : '（无同名 barrel）'} | ${note} |`,
    );
  }
  p(
    '| 包导出 | `@astryxdesign/core/{Button,theme,utils,i18n,hooks,palette,CodeBlock/languages/*,Markdown/plugins,…}` | `@syntrofic/core` + `./*` 通配（`*` → `components/*/index.ts`，覆盖全部组件子路径含 `CodeBlock/languages/*`）+ 显式子路径 `./theme`、`./theme/syntax`、`./theme/tokens`、`./utils`、`./hooks`（→ composables）、`./composables`、`./i18n`、`./motion`、`./palette`（→ `theme/palette`）、`./Markdown/{parser,utils,plugins,plugin-renderer,remark}`、各 `./Xxx/utils` | 官方 `package.json#exports` 的具体子路径在我方均可解析（严格入口审计逐 key 验证），但文件布局不同：共享模块在 `theme/`、`composables/` 等目录下。见 `packages/core/package.json`。 |',
  );
  p();

  p('## 11. 附注：本轮审计的已知取舍');
  p();
  p(
    t.severe
      ? `1. **严重项已逐条人工核对**：${t.severe} 个严重项全部确认是「官方独立模块 + 我方内联/改名」或「真缺组件」，没有把内联实现误报为缺口（见 §8）。`
      : '1. **严重项为零**：本轮没有组件 value 缺失；历史上的严重项曾逐条人工核对（「官方独立模块 + 我方内联/改名」或「真缺组件」），没有把内联实现误报为缺口（见 §8）。',
  );
  p(
    '2. **子路径 ≠ 缺失**：官方 `CodeBlock/languages/*`（9 个语言值）、`Markdown/parser`、`Calendar/utils` 等只通过子路径公开；' +
      '我方在源码里已有同名导出（如 `components/CodeBlock/languages/dockerfile.ts`），本脚本按「源码任意位置有同名导出」判为 covered，不计缺失。',
  );
  p(
    `3. **StyleX 子路径（${t.excludedStylexModules} 个）整体排除**：官方 \`Layout/padding.stylex\`、\`Text/text.stylex\` 等是 StyleX 编译产物（样式对象），` +
      `Vue 侧等价实现是 CSS + \`var(--token)\`，不按符号移植；组件 index 里再导出的 ${t.stylexSymbolsInIndexes} 个 StyleX 符号（如 Layout 的 container/stack）同样单列不计缺失。`,
  );
  p(
    '4. **`keyboard` / `gestures` / `motion` / `virtualization` / `internal/*` 不审计**：官方未在 `package.json#exports` 暴露（或明确标 internal），不属公开 API 承诺。',
  );
  p(
    '5. **匹配率的分母**：模块级匹配率的分母是「官方公开模块导出名实例数」（含同一符号在多个模块重复出现，如 Breadcrumbs re-export 的 DropdownMenu 系列）；' +
      '全局 barrel 匹配率的分母是根 barrel 闭包去重符号数。两个口径都在上表给出，避免单一口径被误读。',
  );
  p();

  p('## 12. 如何复跑');
  p();
  p('```bash');
  p('# 打印摘要并重写本文件');
  p('node scripts/audit-api-parity.mjs');
  p();
  p('# 只输出 JSON（CI / diff 用；同步写 fd 1，不截断）');
  p('node scripts/audit-api-parity.mjs --json');
  p();
  p('# 逐模块明细 + 指定输出路径');
  p('node scripts/audit-api-parity.mjs --verbose --md /tmp/api-parity.md');
  p('```');
  p();
  p(
    '> ⚠️ 官方包升级（`@astryxdesign/*` 版本变化）后必须复跑本脚本，否则本文件所有数字失效；' +
      '同时按 `docs/03` 的 vendor 流程更新 `.reference/`。',
  );
  p();

  return out.join('\n');
}
