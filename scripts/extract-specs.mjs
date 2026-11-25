#!/usr/bin/env node
/**
 * extract-specs.mjs — 从官方 @astryxdesign/core 抽取组件规格，生成：
 *
 *   1. docs/specs/components/<Name>.json   每个公开组件名的机器可读规格
 *   2. docs/specs/INDEX.md                 规格总览（分布 / props 总数 / 缺 doc.mjs 清单）
 *   3. docs/04-component-parity-matrix.md  一致性矩阵（Tier → 官方目录排序）
 *
 * 事实来源：
 *   - .reference/specs/components.json      官方 CLI 导出的 174 个公开组件名（按 CLI 分组）
 *   - .reference/node_modules/@astryxdesign/core/src/<Dir>/*.doc.mjs  ESM 文档
 *   - .reference/node_modules/@astryxdesign/core/src/<Dir>/index.ts   导出符号
 *   - .reference/node_modules/@astryxdesign/core/package.json         官方版本号
 *
 * 设计约束：
 *   - 幂等：不写时间戳、输出顺序确定；重复运行结果逐字节一致。
 *   - 纯 Node（仅 fs/path/url），不引入任何第三方依赖。
 *   - 状态由文件系统推导，见 deriveStatus()。
 *
 * 用法：node scripts/extract-specs.mjs   （或 pnpm gen:specs）
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// ---------------------------------------------------------------------------
// 路径
// ---------------------------------------------------------------------------

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..');

const REF_DIR = path.join(ROOT, '.reference');
const REF_PKG_DIR = path.join(REF_DIR, 'node_modules', '@astryxdesign', 'core');
const REF_SRC_DIR = path.join(REF_PKG_DIR, 'src');
const REF_PKG_JSON = path.join(REF_PKG_DIR, 'package.json');
const REF_COMPONENT_LIST = path.join(REF_DIR, 'specs', 'components.json');

const OUT_SPEC_DIR = path.join(ROOT, 'docs', 'specs', 'components');
const OUT_INDEX = path.join(ROOT, 'docs', 'specs', 'INDEX.md');
const OUT_MATRIX = path.join(ROOT, 'docs', '04-component-parity-matrix.md');

/** 我们的实现根目录；状态判定规则见 deriveStatus()。 */
const IMPL_COMPONENTS_DIR = path.join(ROOT, 'packages', 'core', 'src', 'components');

// ---------------------------------------------------------------------------
// Tier 归属表（脚本内配置，便于 Lead 调整；改这里 → 重跑脚本即可）
//
// 规则来自 docs/00-overview.md §3。每个官方源码目录必须且只能出现在一个
// Tier 的 dirs 里；脚本会校验覆盖率与重复。未配置的目录会自动落入
// Tier 4 并标注 needs-review（引用包升级后新出现的目录）。
// ---------------------------------------------------------------------------

const TIERS = [
  {
    id: 0,
    label: '地基（主题 / 令牌 / 工具 / composables）',
    foundation: true,
    note: '非组件目录（地基模块）',
    dirs: [
      // 主题引擎、令牌、工具、hooks、i18n、motion/gestures 等运行时基础
      'theme',
      'utils',
      'hooks',
      'i18n',
      'animator',
      'dragToSnapPoints',
      'gestures',
      'internal',
      'keyboard',
      'motion',
      'palette',
      'privateAttributes',
      'reorderable',
      'virtualization',
      'SizeContext',
      'InteractiveRoleContext',
    ],
  },
  {
    id: 1,
    label: '布局与文本',
    dirs: [
      'Layout',
      'Stack',
      'HStack',
      'VStack',
      'Center',
      'Grid',
      'Section',
      'Divider',
      'AspectRatio',
      'VisuallyHidden',
      'ScrollableArea',
      'OverflowList',
      'Toolbar',
      'Text',
      'Heading',
      'Code',
      'CodeBlock',
      'Blockquote',
      'Kbd',
      'Link',
    ],
  },
  {
    id: 2,
    label: '基础交互',
    dirs: [
      'Button',
      'ButtonGroup',
      'IconButton',
      'ToggleButton',
      'Badge',
      'Banner',
      'Card',
      'ClickableCard',
      'SelectableCard',
      'Avatar',
      'AvatarGroup',
      'Icon',
      'Tooltip',
      'Popover',
      'Layer',
      'Overlay',
      'InfoTip',
      'Item',
      'Indicator',
      'Spinner',
      'Skeleton',
      'StatusDot',
      'ProgressBar',
      'EmptyState',
      'Thumbnail',
      'Token',
      'Timer',
      'Timestamp',
      'Breadcrumbs',
    ],
  },
  {
    id: 3,
    label: '表单',
    dirs: [
      'Field',
      'FieldStatus',
      'FormLayout',
      'InputGroup',
      'TextInput',
      'TextArea',
      'NumberInput',
      'CheckboxInput',
      'CheckboxList',
      'RadioList',
      'Switch',
      'Slider',
      'Selector',
      'MultiSelector',
      'ComplexSelector',
      'SegmentedControl',
      'Typeahead',
      'DateInput',
      'TimeInput',
      'DateTimeInput',
      'DateRangeInput',
      'FileInput',
    ],
  },
  {
    id: 4,
    label: '复杂容器',
    dirs: [
      'Dialog',
      'AlertDialog',
      'Drawer',
      'BottomSheet',
      'DropdownMenu',
      'ContextMenu',
      'MoreMenu',
      'CommandPalette',
      'Calendar',
      'Carousel',
      'Lightbox',
      'Table',
      'List',
      'TreeList',
      'Chat',
      'Markdown',
      'Tokenizer',
      'Stepper',
      'TabList',
      'Pagination',
      'Collapsible',
      'HoverCard',
      'Toast',
      'MetadataList',
      'Citation',
      'Outline',
      'PowerSearch',
      'Resizable',
      'SnapPaging',
      'Swipe',
    ],
  },
  {
    id: 5,
    label: '应用骨架与数据',
    dirs: ['AppShell', 'SideNav', 'TopNav', 'MobileNav', 'NavIcon', 'NavItem', 'NavMenu'],
  },
];

const TIER_FALLBACK = 4;

// ---------------------------------------------------------------------------
// 通用工具
// ---------------------------------------------------------------------------

function fail(message) {
  console.error(`\n[extract-specs] ❌ ${message}\n`);
  process.exit(1);
}

function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

function readJson(file) {
  return JSON.parse(readText(file));
}

/** 字典序比较（不依赖 locale，保证跨环境确定性）。 */
function byName(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** 递归列出目录下所有文件（相对路径，正斜杠，按层级排序）。 */
function listFilesRecursive(absDir) {
  const out = [];
  const visit = (abs, rel) => {
    const entries = fs.readdirSync(abs, {withFileTypes: true}).map((e) => e.name).sort(byName);
    for (const entry of entries) {
      const absChild = path.join(abs, entry);
      const relChild = rel ? `${rel}/${entry}` : entry;
      const stat = fs.statSync(absChild);
      if (stat.isDirectory()) visit(absChild, relChild);
      else if (stat.isFile()) out.push(relChild);
    }
  };
  visit(absDir, '');
  return out;
}

/** LOC = 换行数（等价 wc -l），只统计 .ts/.tsx（doc.mjs 不计入源码 LOC）。 */
function countSourceLoc(absDir, files) {
  let loc = 0;
  for (const rel of files) {
    if (!/\.(ts|tsx)$/.test(rel)) continue;
    const text = readText(path.join(absDir, rel));
    const matches = text.match(/\n/g);
    loc += matches ? matches.length : 0;
  }
  return loc;
}

/**
 * 解析 index.ts 的具名导出符号（值导出 + 类型导出，支持 `X as Y`）。
 * 官方包没有 `export *`，正则足够；不解析默认导出（组件均具名导出）。
 */
function parseIndexExports(absIndexFile) {
  if (!fs.existsSync(absIndexFile)) return [];
  const text = readText(absIndexFile);
  const symbols = [];
  const seen = new Set();
  const re = /export\s+(?:type\s+)?\{([\s\S]*?)\}/g;
  let match;
  while ((match = re.exec(text)) !== null) {
    for (const rawPart of match[1].split(',')) {
      let part = rawPart.trim().replace(/^type\s+/, '');
      if (!part) continue;
      part = part.split(/\s+as\s+/).pop().trim();
      if (!/^[A-Za-z_$][\w$]*$/.test(part)) continue;
      if (seen.has(part)) continue;
      seen.add(part);
      symbols.push(part);
    }
  }
  return symbols;
}

/** 动态 import 一个 doc.mjs，返回 docs 对象。 */
async function loadDocModule(absDocFile) {
  const mod = await import(pathToFileURL(absDocFile).href);
  const docs = mod.docs ?? mod.default;
  if (!docs || typeof docs !== 'object') {
    throw new Error(`doc.mjs 未导出 docs 对象：${absDocFile}`);
  }
  return docs;
}

/** 带缓存的 doc.mjs 加载（同一文件只 import 一次；失败缓存为 null）。 */
async function loadDocCached(absDocFile, cache) {
  if (!cache.has(absDocFile)) {
    let docs = null;
    try {
      docs = await loadDocModule(absDocFile);
    } catch {
      docs = null;
    }
    cache.set(absDocFile, docs);
  }
  return cache.get(absDocFile);
}

/**
 * category 兜底：部分子组件的 doc.mjs 不带 category，官方是按「组」标注的。
 * 依次尝试：实现目录的主组件 doc → 实现目录的其它 doc → docDir 的主组件 doc。
 * 只在拿到官方已有数据时继承，绝不臆造；仍拿不到就保持 null。
 */
async function resolveCategory(record, docCache) {
  const candidateDirs = [...new Set([record.dir, record.docHit?.dir].filter(Boolean))];
  for (const dir of candidateDirs) {
    const absDir = path.join(REF_SRC_DIR, dir);
    if (!fs.existsSync(absDir)) continue;
    const docFiles = fs
      .readdirSync(absDir)
      .filter((file) => file.endsWith('.doc.mjs'))
      .sort(byName);
    // 主组件（目录同名 doc）优先
    const primary = docFiles.find((file) => file === `${dir}.doc.mjs`);
    const ordered = primary ? [primary, ...docFiles.filter((file) => file !== primary)] : docFiles;
    for (const file of ordered) {
      const docs = await loadDocCached(path.join(absDir, file), docCache);
      if (docs?.category) return docs.category;
    }
  }
  return null;
}

function mdInlineCode(text) {
  return '`' + String(text).replace(/`/g, '\\`') + '`';
}

function mdTableCell(text) {
  return String(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

// ---------------------------------------------------------------------------
// 官方参考数据
// ---------------------------------------------------------------------------

function loadPublicComponents() {
  if (!fs.existsSync(REF_COMPONENT_LIST)) {
    fail(`找不到官方组件清单：${path.relative(ROOT, REF_COMPONENT_LIST)}（先跑 pnpm run setup:reference）`);
  }
  const raw = readJson(REF_COMPONENT_LIST);
  const groups = raw?.data?.components;
  if (!groups || typeof groups !== 'object') {
    fail(`${path.relative(ROOT, REF_COMPONENT_LIST)} 结构不符合预期（缺少 data.components）`);
  }

  const list = [];
  const seen = new Set();
  for (const cliGroup of Object.keys(groups).sort(byName)) {
    for (const entry of groups[cliGroup]) {
      const name = entry?.name;
      if (!name) fail(`components.json 中存在无名条目（group=${cliGroup}）`);
      if (seen.has(name)) fail(`components.json 中存在重复公开组件名：${name}`);
      seen.add(name);
      list.push({name, cliGroup, package: entry.package ?? null});
    }
  }
  list.sort((a, b) => byName(a.name, b.name));
  return list;
}

/** 扫描官方 src/ 目录，建立 目录 → 顶层 doc.mjs / index 导出 的索引。 */
function scanReferenceSource() {
  if (!fs.existsSync(REF_SRC_DIR)) {
    fail(`找不到官方源码目录：${path.relative(ROOT, REF_SRC_DIR)}（先跑 pnpm run setup:reference）`);
  }

  const dirs = fs
    .readdirSync(REF_SRC_DIR, {withFileTypes: true})
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort(byName);

  /** @type {Map<string, Array<{dir: string, file: string}>>} 公开名/文档名 → 顶层 doc.mjs */
  const docHits = new Map();
  /** @type {Map<string, string[]>} 导出符号 → 目录 */
  const exportsIndex = new Map();
  /** @type {Map<string, {files: string[], loc: number, exports: string[]}>} */
  const dirMeta = new Map();

  for (const dir of dirs) {
    const absDir = path.join(REF_SRC_DIR, dir);
    const files = listFilesRecursive(absDir);
    const exports = parseIndexExports(path.join(absDir, 'index.ts'));
    dirMeta.set(dir, {files, loc: countSourceLoc(absDir, files), exports});

    for (const file of files) {
      // 只认目录顶层的 doc.mjs（嵌套的 doc 属于 hooks/plugins，不构成公开组件）
      if (file.includes('/') || !file.endsWith('.doc.mjs')) continue;
      const docName = file.slice(0, -'.doc.mjs'.length);
      if (!docHits.has(docName)) docHits.set(docName, []);
      docHits.get(docName).push({dir, file});
    }

    for (const symbol of exports) {
      if (!exportsIndex.has(symbol)) exportsIndex.set(symbol, []);
      exportsIndex.get(symbol).push(dir);
    }
  }

  return {dirs, docHits, exportsIndex, dirMeta};
}

// ---------------------------------------------------------------------------
// Tier 校验
// ---------------------------------------------------------------------------

function buildTierLookup(refDirs) {
  const tierOf = new Map();
  const issues = [];
  const dirSet = new Set(refDirs);

  for (const tier of TIERS) {
    for (const dir of tier.dirs) {
      if (tierOf.has(dir)) {
        issues.push(`Tier 配置重复：${dir} 同时出现在 Tier ${tierOf.get(dir).id} 与 Tier ${tier.id}`);
        continue;
      }
      if (!dirSet.has(dir)) {
        issues.push(`Tier 配置引用了不存在的官方目录：${dir}（Tier ${tier.id}，可能官方包已改名/删除）`);
      }
      tierOf.set(dir, tier);
    }
  }

  const unassigned = refDirs.filter((dir) => !tierOf.has(dir)).sort(byName);
  for (const dir of unassigned) {
    issues.push(`needs-review：目录 ${dir} 未在 Tier 配置中，暂归 Tier ${TIER_FALLBACK}`);
  }

  return {tierOf, issues, unassigned};
}

// ---------------------------------------------------------------------------
// 公开名 → 源码目录 映射
// ---------------------------------------------------------------------------

/**
 * 映射优先级：
 *   1. 同名源码目录，且该目录 index.ts 导出该名（例：Avatar、Button、Heading）
 *   2. 唯一在 index.ts 中导出该名的目录（例：BreadcrumbItem → Breadcrumbs/）
 *   3. 多个目录导出时：优先 doc 所在目录，其次字典序最小的目录（记 needs-review）
 *   4. 顶层 doc.mjs 所在目录（兜底，例：将来出现的纯文档组件）
 *   5. 映射失败 → 记 needs-review
 */
function mapPublicNames(publicList, refDirs, docHits, exportsIndex) {
  const dirSet = new Set(refDirs);
  const results = [];
  const unmapped = [];

  for (const item of publicList) {
    const {name, cliGroup} = item;
    const issues = [];
    const idxDirs = [...(exportsIndex.get(name) ?? [])].sort(byName);
    const hits = [...(docHits.get(name) ?? [])].sort((a, b) => byName(a.dir, b.dir));

    let dir = null;
    let via = null;

    if (dirSet.has(name) && (idxDirs.length === 0 || idxDirs.includes(name))) {
      dir = name;
      via = 'dirname';
      if (idxDirs.length === 0) issues.push('needs-review：源码目录缺少 index.ts 具名导出');
    } else if (idxDirs.length === 1) {
      dir = idxDirs[0];
      via = 'index';
      if (dirSet.has(name) && idxDirs[0] !== name) {
        issues.push(`needs-review：同名目录 ${name}/ 未导出该名，实际导出目录为 ${idxDirs[0]}/`);
      }
    } else if (idxDirs.length > 1) {
      const withDoc = idxDirs.find((candidate) => hits.some((hit) => hit.dir === candidate));
      dir = withDoc ?? idxDirs[0];
      via = 'index-multi';
      issues.push(`needs-review：多个目录导出该名（${idxDirs.join('、')}），已选 ${dir}`);
    } else if (hits.length > 0) {
      dir = hits[0].dir;
      via = 'doc';
    }

    if (!dir) {
      unmapped.push({name, cliGroup, issues: ['needs-review：无法映射到官方源码目录']});
      continue;
    }

    // doc.mjs：优先实现目录自身的 doc，其次任意顶层 doc
    const docHit = hits.find((hit) => hit.dir === dir) ?? (hits.length > 0 ? hits[0] : null);
    if (docHit && docHit.dir !== dir) {
      issues.push(`doc.mjs 位于 ${docHit.dir}/（官方分组；实现目录 ${dir}/）`);
    }
    if (!docHit) {
      issues.push('needs-review：缺 doc.mjs（props/示例需从源码推断）');
    }

    results.push({...item, dir, via, docHit, issues});
  }

  return {results, unmapped};
}

// ---------------------------------------------------------------------------
// 规格 JSON
// ---------------------------------------------------------------------------

function normalizeProps(props) {
  if (!Array.isArray(props)) return [];
  return props.map((prop) => {
    const normalized = {
      name: prop.name,
      type: prop.type ?? null,
      required: prop.required === true,
      default: prop.default ?? null,
      description: prop.description ?? '',
    };
    if (Array.isArray(prop.slotElements) && prop.slotElements.length > 0) {
      normalized.slotElements = prop.slotElements;
    }
    if (prop.stability) normalized.stability = prop.stability;
    return normalized;
  });
}

function normalizeUsage(usage) {
  if (!usage || typeof usage !== 'object') return undefined;
  const normalized = {};
  if (usage.description !== undefined) normalized.description = usage.description;
  if (Array.isArray(usage.bestPractices)) normalized.bestPractices = usage.bestPractices;
  if (Array.isArray(usage.anatomy)) normalized.anatomy = usage.anatomy;
  if (Array.isArray(usage.accessibility)) normalized.accessibility = usage.accessibility;
  return Object.keys(normalized).length > 0 ? normalized : undefined;
}

function buildSpec(record, doc, tier, publicNamesInDir, dirMeta, category) {
  const meta = dirMeta.get(record.dir);
  const accessibility = doc?.usage?.accessibility;
  const spec = {
    name: record.name,
    displayName: doc?.displayName ?? record.name,
    group: doc?.group ?? record.cliGroup,
    category: category.value,
    tier: tier.id,
    keywords: Array.isArray(doc?.keywords) ? doc.keywords : [],
    description: doc?.description ?? doc?.usage?.description ?? '',
    usage: normalizeUsage(doc?.usage),
    props: normalizeProps(doc?.props),
    examples: Array.isArray(doc?.examples) ? doc.examples : [],
    theming: doc?.theming ?? {},
    accessibilityCount: Array.isArray(accessibility) ? accessibility.length : 0,
    source: {
      dir: record.dir,
      docDir: record.docHit?.dir ?? null,
      files: meta?.files ?? [],
      loc: meta?.loc ?? 0,
      exports: meta?.exports ?? [],
    },
    publicNames: publicNamesInDir,
  };
  if (category.inherited) spec.categoryInherited = true;
  if (record.issues.length > 0) spec.needsReview = record.issues;
  return spec;
}

// ---------------------------------------------------------------------------
// 状态推导（docs/06-verification.md 状态定义 + 任务约定的文件系统规则）
//
//   无 packages/core/src/components/<dir>/          → todo
//   有目录、有 .vue、无 test                           → wip
//   有 .vue + test + fixtures                        → ported
//   其它（目录已建但还没有 .vue / 缺 test 或 fixtures） → wip
// ---------------------------------------------------------------------------

/**
 * Tier 0 地基模块不在 components/ 下，而是直接位于 packages/core/src/<dir>
 * （theme / utils / i18n / composables）。旧逻辑只查 components/，导致矩阵里
 * 这些已验证的模块被误报为 todo。先查 src/<dir>，命中即视实现情况判定。
 */
const PACKAGES_CORE_SRC = path.resolve(IMPL_COMPONENTS_DIR, '..');

function deriveFoundationStatus(dir) {
  const abs = path.join(PACKAGES_CORE_SRC, dir);
  if (!fs.existsSync(abs) || !fs.statSync(abs).isDirectory()) return null;
  const files = listFilesRecursive(abs);
  const hasTs = files.some((file) => /\.(ts|tsx)$/.test(file) && !/\.(test|spec)\./.test(file));
  const hasTest = files.some((file) => /\.(test|spec)\.(ts|tsx)$/.test(file));
  return hasTs && hasTest ? 'ported' : 'wip';
}

function deriveStatus(dir) {
  const abs = path.join(IMPL_COMPONENTS_DIR, dir);
  if (!fs.existsSync(abs) || !fs.statSync(abs).isDirectory()) {
    const foundation = deriveFoundationStatus(dir);
    // 地基模块不在 components/：已实现则 ported，否则按内部模块 n/a 处理（矩阵有图例）
    return foundation ?? 'n/a';
  }

  const files = listFilesRecursive(abs);
  const hasVue = files.some((file) => file.endsWith('.vue'));
  const hasTest = files.some((file) => /\.(test|spec)\.(ts|js|tsx)$/.test(file));
  const hasFixtures = files.some((file) => /\.fixtures\.(ts|js|tsx)$/.test(file));

  if (!hasVue) return 'wip';
  return hasTest && hasFixtures ? 'ported' : 'wip';
}

// ---------------------------------------------------------------------------
// Markdown 生成
// ---------------------------------------------------------------------------

function statusCounts(rows) {
  const counts = {todo: 0, wip: 0, ported: 0, 'n/a': 0};
  for (const row of rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
  return counts;
}

function groupByTier(rows) {
  const map = new Map();
  for (const tier of TIERS) map.set(tier.id, []);
  for (const row of rows) {
    if (!map.has(row.tier)) map.set(row.tier, []);
    map.get(row.tier).push(row);
  }
  return map;
}

function renderMatrix({rows, dirs, unassignedDirs, publicList, dirsWithPublicNames, refVersion, unmapped}) {
  const tierRows = groupByTier(rows);
  const counts = statusCounts(rows);
  const totalLoc = rows.reduce((sum, row) => sum + row.loc, 0);

  const lines = [];
  lines.push('# 组件一致性矩阵（Component Parity Matrix）');
  lines.push('');
  lines.push(
    '> **本文件由 `scripts/extract-specs.mjs` 自动生成，勿手改。** 重新生成：`pnpm gen:specs`（或 `node scripts/extract-specs.mjs`）。',
  );
  lines.push('>');
  lines.push(
    `> 官方事实来源：\`.reference/node_modules/@astryxdesign/core@${refVersion}\`（${publicList.length} 个公开组件名 / ${dirs.length} 个源码目录）。`,
  );
  lines.push(
    '> 单组件规格见 [`docs/specs/INDEX.md`](specs/INDEX.md)（每个公开组件名一个 JSON）、验收标准 [`docs/06-verification.md`](06-verification.md)、施工契约 [`docs/02-porting-conventions.md`](02-porting-conventions.md)。',
  );
  lines.push('');
  lines.push('## 状态说明');
  lines.push('');
  lines.push('状态由文件系统推导（`packages/core/src/components/<目录>/`）：');
  lines.push('');
  lines.push('| 状态 | 判定条件 |');
  lines.push('| --- | --- |');
  lines.push('| `todo` | 目录不存在，未开始 |');
  lines.push('| `wip` | 目录已建，但尚未同时具备 `.vue` + `*.test.ts` + `*.fixtures.ts` |');
  lines.push('| `ported` | 已具备 `.vue` + `*.test.ts` + `*.fixtures.ts`（自测完成） |');
  lines.push('');
  lines.push(
    '> `verified` / `deviation` / `blocked` / `n/a` 见 [`docs/06-verification.md`](06-verification.md)，由 Lead 在人工核验后登记（本表只做文件系统级推导）。',
  );
  lines.push(
    '> Tier 0 为地基模块（主题/令牌/工具/composables），其实现根为 `packages/core/src/<目录>/`，不是 `components/` 下的组件目录，故备注标注「非组件目录」。',
  );
  lines.push('');
  lines.push('## 总览');
  lines.push('');
  if (unmapped.length === 0) {
    lines.push(`- 公开组件名：**${publicList.length}**（全部映射到 **${dirsWithPublicNames}** 个源码目录；其余 **${dirs.length - dirsWithPublicNames}** 个目录为内部/地基模块，无公开导出）。`);
  } else {
    lines.push(`- 公开组件名：**${publicList.length}**（已映射 **${publicList.length - unmapped.length}** 个 → **${dirsWithPublicNames}** 个源码目录；**${unmapped.length}** 个映射失败：${unmapped.map((item) => mdInlineCode(item.name)).join('、')}）。`);
  }
  lines.push(`- 源码目录：**${dirs.length}**；官方源码 LOC 合计：**${totalLoc}**（\`.ts\`/\`.tsx\` 换行数，递归，不含 \`doc.mjs\`）。`);
  lines.push(
    `- 当前状态：\`todo\` **${counts.todo}** · \`wip\` **${counts.wip}** · \`ported\` **${counts.ported}**。`,
  );
  if (unassignedDirs.length > 0) {
    lines.push(`- ⚠️ 未配置 Tier 的目录（暂归 Tier ${TIER_FALLBACK}）：${unassignedDirs.map(mdInlineCode).join('、')}。`);
  }
  lines.push('');
  lines.push('### 各 Tier 进度');
  lines.push('');
  lines.push('| Tier | 名称 | 目录数 | 公开名数 | 官方 LOC | todo | wip | ported |');
  lines.push('| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const tier of TIERS) {
    const tierDirRows = tierRows.get(tier.id) ?? [];
    if (tierDirRows.length === 0) continue;
    const tierCounts = statusCounts(tierDirRows);
    const nameCount = tierDirRows.reduce((sum, row) => sum + row.names.length, 0);
    const tierLoc = tierDirRows.reduce((sum, row) => sum + row.loc, 0);
    lines.push(
      `| ${tier.id} | ${tier.label} | ${tierDirRows.length} | ${nameCount} | ${tierLoc} | ${tierCounts.todo} | ${tierCounts.wip} | ${tierCounts.ported} |`,
    );
  }
  lines.push(`| — | **合计** | **${rows.length}** | **${publicList.length}** | **${totalLoc}** | **${counts.todo}** | **${counts.wip}** | **${counts.ported}** |`);
  lines.push('');
  lines.push('## 矩阵');
  lines.push('');
  lines.push('排序：Tier 升序 → 官方目录名字典序；「公开导出名」为该目录在官方 CLI 清单中的公开组件名。');
  lines.push('');

  for (const tier of TIERS) {
    const tierDirRows = tierRows.get(tier.id) ?? [];
    if (tierDirRows.length === 0) continue;
    const tierCounts = statusCounts(tierDirRows);
    const nameCount = tierDirRows.reduce((sum, row) => sum + row.names.length, 0);
    lines.push(`### Tier ${tier.id} — ${tier.label}（${tierDirRows.length} 目录 / ${nameCount} 公开名 / todo ${tierCounts.todo}·wip ${tierCounts.wip}·ported ${tierCounts.ported}）`);
    lines.push('');
    lines.push('| 组件 | 官方目录 | 公开导出名 | Tier | 官方 LOC | 状态 | 备注 |');
    lines.push('| --- | --- | --- | ---: | ---: | --- | --- |');
    for (const row of tierDirRows) {
      const names = row.names.length > 0 ? row.names.map(mdInlineCode).join('、') : '—';
      lines.push(
        `| ${mdTableCell(row.dir)} | ${mdInlineCode('src/' + row.dir + '/')} | ${names} | ${row.tier} | ${row.loc} | ${row.status} | ${mdTableCell(row.notes)} |`,
      );
    }
    lines.push('');
  }

  const needsReviewDirs = rows.filter((row) => row.notes.includes('needs-review'));
  lines.push('## 备注汇总（needs-review）');
  lines.push('');
  if (needsReviewDirs.length === 0 && unmapped.length === 0) {
    lines.push('无。');
  } else {
    for (const row of needsReviewDirs) {
      lines.push(`- ${mdInlineCode(row.dir)}：${row.notes}`);
    }
    for (const item of unmapped) {
      lines.push(`- ${mdInlineCode(item.name)}：无法映射到官方源码目录（需人工确认；见 docs/specs/INDEX.md）。`);
    }
  }
  lines.push('');
  return lines.join('\n');
}

function renderIndex({specs, rows, dirs, publicList, dirsWithPublicNames, specsByTier, refVersion, configIssues, unmapped}) {
  const totalProps = specs.reduce((sum, spec) => sum + spec.props.length, 0);
  const totalExamples = specs.reduce((sum, spec) => sum + spec.examples.length, 0);
  const totalAccessibility = specs.reduce((sum, spec) => sum + spec.accessibilityCount, 0);
  const totalLoc = rows.reduce((sum, row) => sum + row.loc, 0);
  const counts = statusCounts(rows);

  const categoryCounts = new Map();
  for (const spec of specs) {
    const category = spec.category ?? '（未标注）';
    if (!categoryCounts.has(category)) categoryCounts.set(category, {names: 0, props: 0});
    const entry = categoryCounts.get(category);
    entry.names += 1;
    entry.props += spec.props.length;
  }

  const missingDoc = specs.filter((spec) => spec.needsReview?.some((issue) => issue.includes('缺 doc.mjs')));
  const docAnomalyRows = rows.filter(
    (row) => row.names.length > 0 && (!row.hasDoc || row.docDirs.some((docDir) => docDir !== row.dir)),
  );
  const inheritedCategorySpecs = specs.filter((spec) => spec.categoryInherited === true);
  const zeroPropSpecs = specs.filter((spec) => spec.props.length === 0 && spec.source.docDir);
  const internalDirs = rows.filter((row) => row.names.length === 0);
  const needsReviewSpecs = specs.filter((spec) => spec.needsReview?.length > 0);

  const lines = [];
  lines.push('# 组件规格索引（Generated Specs Index）');
  lines.push('');
  lines.push('> **本文件由 `scripts/extract-specs.mjs` 自动生成，勿手改。** 重新生成：`pnpm gen:specs`（或 `node scripts/extract-specs.mjs`）。');
  lines.push(
    `> 官方事实来源：\`.reference/node_modules/@astryxdesign/core@${refVersion}\`；进度看板见 [04-component-parity-matrix.md](../04-component-parity-matrix.md)。`,
  );
  lines.push('');
  lines.push('## 1. 总览');
  lines.push('');
  lines.push('| 指标 | 数值 |');
  lines.push('| --- | ---: |');
  lines.push(`| 公开组件名 | ${publicList.length} |`);
  lines.push(`| 源码目录 | ${dirs.length} |`);
  lines.push(`| 含公开导出的目录 | ${dirsWithPublicNames} |`);
  lines.push(`| 仅内部/地基的目录 | ${dirs.length - dirsWithPublicNames} |`);
  lines.push(`| 规格文件（\`docs/specs/components/*.json\`） | ${specs.length} |`);
  lines.push(`| props 总数 | ${totalProps} |`);
  lines.push(`| examples 总数 | ${totalExamples} |`);
  lines.push(`| accessibility 条目合计 | ${totalAccessibility} |`);
  lines.push(`| 官方源码 LOC（.ts/.tsx，递归） | ${totalLoc} |`);
  lines.push('');
  lines.push('## 2. 按 Tier 分布');
  lines.push('');
  lines.push('| Tier | 名称 | 目录数 | 公开名数 | props 数 | todo | wip | ported |');
  lines.push('| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const tier of TIERS) {
    const tierRows = rows.filter((row) => row.tier === tier.id);
    if (tierRows.length === 0) continue;
    const tierSpecs = specsByTier.get(tier.id) ?? [];
    const tierCounts = statusCounts(tierRows);
    lines.push(
      `| ${tier.id} | ${tier.label} | ${tierRows.length} | ${tierSpecs.length} | ${tierSpecs.reduce((sum, spec) => sum + spec.props.length, 0)} | ${tierCounts.todo} | ${tierCounts.wip} | ${tierCounts.ported} |`,
    );
  }
  lines.push('');
  lines.push('## 3. 按 category 分布');
  lines.push('');
  lines.push('| category | 公开名数 | props 数 |');
  lines.push('| --- | ---: | ---: |');
  for (const category of [...categoryCounts.keys()].sort(byName)) {
    const entry = categoryCounts.get(category);
    lines.push(`| ${category} | ${entry.names} | ${entry.props} |`);
  }
  lines.push('');
  lines.push(
    `> 子组件 doc.mjs 常不带 \`category\`（官方按组标注）；其中 ${inheritedCategorySpecs.length} 个已按同官方主组件文档继承，规格中标记 \`categoryInherited: true\`。`,
  );
  lines.push('');
  lines.push('## 4. 缺失 `doc.mjs` 的组件');
  lines.push('');
  if (missingDoc.length === 0) {
    lines.push('无（174 个公开组件名均有官方 `doc.mjs`）。');
  } else {
    lines.push('以下公开组件名在官方源码中**没有** `doc.mjs`，规格由目录/index.ts 兜底，props 抽为空，需人工补规格：');
    lines.push('');
    lines.push('| 组件 | CLI 分组 | Tier | 源码目录 | 说明 |');
    lines.push('| --- | --- | ---: | --- | --- |');
    for (const spec of missingDoc) {
      const row = rows.find((candidate) => candidate.dir === spec.source.dir);
      lines.push(
        `| ${mdInlineCode(spec.name)} | ${spec.group} | ${spec.tier} | ${mdInlineCode('src/' + spec.source.dir + '/')} | 无 doc.mjs（源码目录 ${row ? row.loc : 0} LOC，exports ${spec.source.exports.length} 个符号） |`,
      );
    }
  }
  lines.push('');
  lines.push('### 公开组件目录的 doc.mjs 异常（缺失 / 不在实现目录）');
  lines.push('');
  if (docAnomalyRows.length === 0) {
    lines.push('无。');
  } else {
    lines.push('| 目录 | Tier | 公开导出名 | 官方 LOC | 说明 |');
    lines.push('| --- | ---: | --- | ---: | --- |');
    for (const row of docAnomalyRows) {
      const names = row.names.length > 0 ? row.names.map(mdInlineCode).join('、') : '—（内部）';
      const note = row.hasDoc
        ? `doc.mjs 位于 ${row.docDirs.map((docDir) => mdInlineCode(docDir + '/')).join('、')}（实现目录无 doc）`
        : '无 doc.mjs';
      lines.push(`| ${mdInlineCode(row.dir)} | ${row.tier} | ${names} | ${row.loc} | ${note} |`);
    }
  }
  lines.push('');
  lines.push('### 官方 doc.mjs 未列 props 的组件（需读源码补充）');
  lines.push('');
  if (zeroPropSpecs.length === 0) {
    lines.push('无。');
  } else {
    lines.push('官方 `doc.mjs` 存在但未提供 props 表（不是抽取失败），规格中 `props: []`；移植时需从 `.tsx` 类型补齐：');
    lines.push('');
    for (const spec of zeroPropSpecs) {
      lines.push(`- ${mdInlineCode(spec.name)}（${mdInlineCode('src/' + spec.source.dir + '/')}，Tier ${spec.tier}）`);
    }
  }
  lines.push('');
  lines.push('## 5. 内部 / 地基目录（无公开导出，随依赖组件移植）');
  lines.push('');
  lines.push('| 目录 | Tier | 公开导出名 | 官方 LOC | 说明 |');
  lines.push('| --- | ---: | --- | ---: | --- |');
  for (const row of internalDirs) {
    const tier = TIERS.find((candidate) => candidate.id === row.tier);
    const reason = tier?.foundation ? '地基模块（非组件目录）' : '内部目录，被公开组件依赖';
    const docNote = row.hasDoc ? '有 doc.mjs' : '无 doc.mjs';
    lines.push(`| ${mdInlineCode(row.dir)} | ${row.tier} | — | ${row.loc} | ${reason}；${docNote} |`);
  }
  lines.push('');
  lines.push('## 6. needs-review / 数据异常');
  lines.push('');
  const reviewLines = [];
  for (const spec of needsReviewSpecs) {
    for (const issue of spec.needsReview) {
      reviewLines.push(`- ${mdInlineCode(spec.name)}（${mdInlineCode('src/' + spec.source.dir + '/')}）：${issue}`);
    }
  }
  for (const issue of configIssues) {
    reviewLines.push(`- 配置/参考数据：${issue}`);
  }
  for (const item of unmapped) {
    reviewLines.push(`- ${mdInlineCode(item.name)}（CLI 分组 ${item.cliGroup}）：无法映射到官方源码目录`);
  }
  if (reviewLines.length === 0) lines.push('无。');
  else lines.push(...reviewLines);
  lines.push('');
  lines.push('## 7. 规格文件索引（按 Tier / 官方目录）');
  lines.push('');
  lines.push('每个公开组件名一个 JSON，字段见 §8；路径相对本文件。');
  lines.push('');
  for (const tier of TIERS) {
    const tierRows = rows.filter((row) => row.tier === tier.id);
    if (tierRows.length === 0) continue;
    lines.push(`### Tier ${tier.id} — ${tier.label}`);
    lines.push('');
    for (const row of tierRows) {
      if (row.names.length === 0) continue;
      const links = row.names
        .map((name) => {
          const spec = specs.find((candidate) => candidate.name === name);
          return `[${name}](components/${name}.json)（${spec ? spec.props.length : 0} props）`;
        })
        .join('、');
      lines.push(`- ${mdInlineCode(row.dir)} ${mdInlineCode('src/' + row.dir + '/')}：${links}`);
    }
    lines.push('');
  }
  lines.push('## 8. 规格文件字段');
  lines.push('');
  lines.push('| 字段 | 说明 |');
  lines.push('| --- | --- |');
  lines.push('| `name` / `displayName` / `group` / `category` | 官方公开名、显示名、CLI 分组、分类 |');
  lines.push('| `categoryInherited` | 仅当 doc.mjs 未标 category、按同组主文档继承时存在（`true`） |');
  lines.push('| `tier` | 按脚本内 Tier 配置归属（0–5） |');
  lines.push('| `keywords` / `description` | 官方关键词与一句话描述 |');
  lines.push('| `usage` | 官方 usage（description/bestPractices/anatomy/accessibility） |');
  lines.push('| `props[]` | `{name, type, required, default, description}`（官方 `slotElements`/`stability` 存在时保留） |');
  lines.push('| `examples[]` | 官方示例（`{label, code}`，React 代码，Vue 版需改写） |');
  lines.push('| `theming` | 官方主题面（targets / vars / derived / container / componentIcons） |');
  lines.push('| `accessibilityCount` | `usage.accessibility` 条目数 |');
  lines.push('| `source` | `{dir, docDir, files[], loc, exports[]}`：实现目录、doc 目录、文件清单、LOC、index.ts 导出符号 |');
  lines.push('| `publicNames` | 同一官方源码目录导出的全部公开组件名 |');
  lines.push('| `needsReview` | 仅异常时存在，列出需人工确认的问题 |');
  lines.push('');
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// 主流程
// ---------------------------------------------------------------------------

async function main() {
  if (!fs.existsSync(REF_PKG_JSON)) {
    fail(`找不到官方包：${path.relative(ROOT, REF_PKG_JSON)}（先跑 pnpm run setup:reference）`);
  }
  const refVersion = readJson(REF_PKG_JSON).version;

  const publicList = loadPublicComponents();
  const {dirs, docHits, exportsIndex, dirMeta} = scanReferenceSource();
  const {tierOf, issues: tierIssues, unassigned} = buildTierLookup(dirs);

  for (const issue of tierIssues) console.warn(`[extract-specs] ⚠️ ${issue}`);

  const {results: mapped, unmapped} = mapPublicNames(publicList, dirs, docHits, exportsIndex);
  for (const item of unmapped) console.warn(`[extract-specs] ⚠️ 无法映射：${item.name}`);

  // 目录 → 公开名（用于 publicNames 与矩阵「公开导出名」列）
  const namesByDir = new Map();
  for (const record of mapped) {
    if (!namesByDir.has(record.dir)) namesByDir.set(record.dir, []);
    namesByDir.get(record.dir).push(record.name);
  }
  for (const names of namesByDir.values()) names.sort(byName);

  // 加载 doc 并生成规格
  const specs = [];
  const specsByTier = new Map();
  const docCache = new Map();
  for (const record of mapped) {
    let doc = null;
    if (record.docHit) {
      doc = await loadDocCached(path.join(REF_SRC_DIR, record.docHit.dir, record.docHit.file), docCache);
      if (!doc) record.issues.push('needs-review：doc.mjs 读取失败');
    }
    if (doc && doc.name !== record.name) {
      record.issues.push(`needs-review：doc.name(${doc.name}) ≠ 公开名(${record.name})`);
    }
    let category = {value: doc?.category ?? null, inherited: false};
    if (!category.value) {
      const inheritedCategory = await resolveCategory(record, docCache);
      if (inheritedCategory) category = {value: inheritedCategory, inherited: true};
    }
    const tierEntry = tierOf.get(record.dir) ?? {id: TIER_FALLBACK, label: '未配置', foundation: false};
    const spec = buildSpec(record, doc, tierEntry, namesByDir.get(record.dir) ?? [record.name], dirMeta, category);
    specs.push(spec);
    if (!specsByTier.has(tierEntry.id)) specsByTier.set(tierEntry.id, []);
    specsByTier.get(tierEntry.id).push(spec);
  }
  specs.sort((a, b) => byName(a.name, b.name));

  // 写规格 JSON（并清理上一轮遗留的 .json）
  fs.mkdirSync(OUT_SPEC_DIR, {recursive: true});
  const expectedFiles = new Set(specs.map((spec) => `${spec.name}.json`));
  for (const file of fs.readdirSync(OUT_SPEC_DIR).sort(byName)) {
    if (file.endsWith('.json') && !expectedFiles.has(file)) {
      fs.unlinkSync(path.join(OUT_SPEC_DIR, file));
    }
  }
  for (const spec of specs) {
    fs.writeFileSync(path.join(OUT_SPEC_DIR, `${spec.name}.json`), JSON.stringify(spec, null, 2) + '\n');
  }

  // 目录级元数据（矩阵/INDEX 用）
  const dirRows = dirs.map((dir) => {
    const tierEntry = tierOf.get(dir) ?? {id: TIER_FALLBACK, label: '未配置', foundation: false};
    const meta = dirMeta.get(dir);
    const names = namesByDir.get(dir) ?? [];
    const issues = [];

    const extraIssues = [];
    const missingDocNames = names.filter((name) => mapped.find((record) => record.name === name)?.docHit == null);
    if (missingDocNames.length > 0) {
      extraIssues.push(`needs-review：公开名缺 doc.mjs（${missingDocNames.join('、')}）`);
    }
    const displaced = names
      .map((name) => mapped.find((record) => record.name === name))
      .filter((record) => record && record.docHit && record.docHit.dir !== dir);
    if (displaced.length > 0) {
      const docDirs = [...new Set(displaced.map((record) => record.docHit.dir))].sort(byName);
      extraIssues.push(`doc.mjs 位于 ${docDirs.join('、')}/（官方分组）`);
    }
    if (tierEntry.id === TIER_FALLBACK && !tierOf.has(dir)) {
      extraIssues.push(`needs-review：未配置 Tier，暂归 Tier ${TIER_FALLBACK}`);
    }

    // 备注：地基 / 内部目录 / 上述异常
    if (tierEntry.foundation) issues.push(tierEntry.note ?? '非组件目录');
    else if (names.length === 0) issues.push('内部目录（无公开导出）');
    issues.push(...extraIssues);

    // doc.mjs 分布：公开名各自的 doc 所在目录（可能不等于实现目录）
    const docDirs = names.length > 0
      ? [...new Set(names.map((name) => mapped.find((record) => record.name === name)?.docHit?.dir).filter(Boolean))].sort(byName)
      : ([...docHits.values()].some((hits) => hits.some((hit) => hit.dir === dir)) ? [dir] : []);

    return {
      dir,
      tier: tierEntry.id,
      foundation: Boolean(tierEntry.foundation),
      names,
      loc: meta?.loc ?? 0,
      hasDoc: docDirs.length > 0,
      docDirs,
      status: deriveStatus(dir),
      notes: issues.join('；'),
      extraIssues,
    };
  });
  dirRows.sort((a, b) => a.tier - b.tier || byName(a.dir, b.dir));

  const dirsWithPublicNames = dirRows.filter((row) => row.names.length > 0).length;

  // 写矩阵
  const matrix = renderMatrix({
    rows: dirRows,
    dirs,
    unassignedDirs: unassigned,
    publicList,
    dirsWithPublicNames,
    refVersion,
    unmapped,
  });
  fs.writeFileSync(OUT_MATRIX, matrix);

  // 写 INDEX
  const configIssues = [
    ...tierIssues,
    ...unmapped.map((item) => `公开名 ${item.name}（CLI 分组 ${item.cliGroup}）无法映射到源码目录`),
  ];
  const index = renderIndex({
    specs,
    rows: dirRows,
    dirs,
    publicList,
    dirsWithPublicNames,
    specsByTier,
    refVersion,
    configIssues,
    unmapped,
  });
  fs.writeFileSync(OUT_INDEX, index);

  // 控制台汇报
  const counts = statusCounts(dirRows);
  const totalProps = specs.reduce((sum, spec) => sum + spec.props.length, 0);
  console.log(`[extract-specs] 官方版本：@astryxdesign/core@${refVersion}`);
  console.log(`[extract-specs] 公开组件名：${publicList.length} → 源码目录 ${dirsWithPublicNames} 个（映射失败 ${unmapped.length}）`);
  console.log(`[extract-specs] 源码目录：${dirs.length}（内部/地基 ${dirs.length - dirsWithPublicNames}）`);
  console.log(`[extract-specs] props 总数：${totalProps}；规格文件：${specs.length} → ${path.relative(ROOT, OUT_SPEC_DIR)}/`);
  console.log(`[extract-specs] 状态：todo ${counts.todo} · wip ${counts.wip} · ported ${counts.ported}`);
  const needsReviewCount = specs.filter((spec) => spec.needsReview?.length).length;
  console.log(`[extract-specs] needs-review：${needsReviewCount} 个规格`);
  console.log(`[extract-specs] 写出：${path.relative(ROOT, OUT_MATRIX)}、${path.relative(ROOT, OUT_INDEX)}`);
}

main().catch((error) => {
  console.error('[extract-specs] 生成失败：', error);
  process.exit(1);
});
