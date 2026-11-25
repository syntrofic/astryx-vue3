#!/usr/bin/env node
/**
 * @file gen-index.mjs
 * @input packages/core/src/components/<Name>/index.ts、theme/、composables/、utils/
 * @output packages/core/src/index.ts（公共入口，自动生成）
 * @position Lead 维护；组件代理不得手改 index.ts。
 *
 * 用法：node scripts/gen-index.mjs [--check]
 *   --check  仅校验生成结果是否与磁盘一致（不写文件），不一致时退出码 1
 */

import {readdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'packages/core/src');
const componentsDir = join(srcDir, 'components');
const entry = join(srcDir, 'index.ts');
const checkOnly = process.argv.includes('--check');
const require = createRequire(join(root, 'package.json'));
const ts = require('typescript');

/** 用 TypeScript 解析某个入口文件对外的导出名（含 export * 的传递展开）。 */
function exportedNames(entryPath, cache) {
  if (cache.has(entryPath)) return cache.get(entryPath);
  const program = ts.createProgram([entryPath], {
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
    skipLibCheck: true,
    noEmit: true,
  });
  const checker = program.getTypeChecker();
  const sf = program.getSourceFile(entryPath);
  const names = new Map();
  if (sf) {
    const sym = checker.getSymbolAtLocation(sf);
    if (sym) {
      for (const e of checker.getExportsOfModule(sym)) {
        // `export *` / `export {x} from` 再导出的符号在 TS 里是 Alias，
        // value 标志在 target 上；不解析别名会把整个模块误判成 type-only。
        let target = e;
        try {
          if (e.flags & ts.SymbolFlags.Alias) target = checker.getAliasedSymbol(e);
        } catch {}
        names.set(e.getName(), Boolean(target.flags & ts.SymbolFlags.Value));
      }
    }
  }
  cache.set(entryPath, names);
  return names;
}

/** 目录级别导出（顺序即导出顺序） */
const MODULE_DIRS = [
  {dir: 'utils', note: '共享工具'},
  {dir: 'composables', note: '共享 composables'},
  {dir: 'theme', note: '主题引擎'},
  {dir: 'i18n', note: '国际化'},
  {dir: 'reorderable', note: '重排'},
];

function listComponentDirs() {
  if (!existsSync(componentsDir)) return [];
  return readdirSync(componentsDir, {withFileTypes: true})
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .filter(name => existsSync(join(componentsDir, name, 'index.ts')))
    .sort();
}


/**
 * 解析组件目录 index.ts 的导出名，并按「值 / 类型」分类。
 *
 * 不能对组件目录用 TypeScript 的 Symbol flags：.vue 文件不在 ts program 里，
 * 默认导出无法被解析，会把所有组件误判成 type-only（曾导致 root barrel 里
 * 104 个组件全部 `export type`，`import {Button}` 报 TS1362）。
 * 源码解析规则：
 *  - `export {A, type B} from './x'`：`type` 前缀算类型；从 `*.types(.ts)` 再导出的算类型；其余算值；
 *  - 本地 `export {A, B}`（无 from，来自 ./X.vue 的 import）：算值；
 *  - `export type {...}`：全部算类型；
 *  - 直接 `export const/function/class/enum` 算值，`export interface/type` 算类型。
 */
function componentExportNames(indexPath) {
  const text = readFileSync(indexPath, 'utf8');
  const values = new Set();
  const types = new Set();

  /**
   * 判断某个名字在目标模块文件里是 value 还是 type。
   * `export {resolveSize} from './Avatar.types'` 这类：路径带 `.types` 不代表导出的是类型
   * （该文件里可能是 `export function resolveSize`）。因此对非 .vue 来源直接扫目标文件源码。
   */
  function classifyFromFile(spec, name) {
    if (!spec || /\.vue$/.test(spec)) return null;
    const base = spec.replace(/^\.\//, '');
    const dir = indexPath.slice(0, indexPath.lastIndexOf('/'));
    const candidates = [`${dir}/${base}.ts`, `${dir}/${base}.tsx`, `${dir}/${base}/index.ts`, `${dir}/${base}`];
    let body = null;
    for (const c of candidates) {
      try {
        body = readFileSync(c, 'utf8');
        break;
      } catch {}
    }
    if (body === null) return null;
    const valRe = new RegExp(`export\\s+(?:declare\\s+)?(?:const|let|var|function|class|enum)\\s+${name}\\b`);
    const typeRe = new RegExp(`export\\s+(?:declare\\s+)?(?:interface|type)\\s+${name}\\b`);
    if (valRe.test(body)) return true;
    if (typeRe.test(body)) return false;
    return null;
  }

  for (const m of text.matchAll(/export\s+(type\s+)?\{([^}]*)\}(?:\s+from\s+['"]([^'"]+)['"])?/g)) {
    const blockTypeOnly = Boolean(m[1]);
    const spec = m[3] ?? '';
    const isTypesFile = spec !== '' && /(^|\/)(types|[A-Za-z]+\.[Tt]ypes)(\.(ts|tsx))?$/.test(spec);
    // 去掉块内注释（组件 index.ts 里常有 `// 类型` 之类的行内注释，
    // 不清理会被当成导出名的一部分，生成非法/重复的导出项）
    const cleaned = m[2].replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    for (const raw of cleaned.split(',')) {
      let item = raw.trim();
      if (!item) continue;
      const inlineType = /^type\s+/.test(item);
      item = item.replace(/^type\s+/, '').trim();
      const name = (item.includes(' as ') ? item.split(/\s+as\s+/)[1] : item).trim();
      if (!name || name === 'default' || !/^[A-Za-z_$][\w$]*$/.test(name)) continue;
      const fromFile = classifyFromFile(spec, name);
      const isValue = blockTypeOnly || inlineType
        ? false
        : fromFile !== null
          ? fromFile
          : !isTypesFile;
      (isValue ? values : types).add(name);
    }
  }
  for (const m of text.matchAll(/^export\s+(?:declare\s+)?(?:const|let|function|class|enum)\s+([A-Za-z_$][\w$]*)/gm)) values.add(m[1]);
  for (const m of text.matchAll(/^export\s+(?:declare\s+)?(?:interface|type)\s+([A-Za-z_$][\w$]*)/gm)) types.add(m[1]);
  // 同名同时出现在两侧时，按值导出（值导出会同时带出类型信息）
  for (const n of values) types.delete(n);

  return {values: [...values].sort(), types: [...types].sort()};
}

function build() {
  const cache = new Map();
  const owner = new Map(); // exportName -> module specifier
  const duplicates = [];
  const modules = [{
    spec: './BaseProps',
    indexPath: join(srcDir, 'BaseProps.ts'),
    note: '基础属性',
    isComponent: false,
  }];

  for (const {dir, note} of MODULE_DIRS) {
    const indexPath = join(srcDir, dir, 'index.ts');
    if (existsSync(indexPath)) modules.push({spec: `./${dir}`, indexPath, note, isComponent: false});
  }
  for (const name of listComponentDirs()) {
    modules.push({spec: `./components/${name}`, indexPath: join(componentsDir, name, 'index.ts'), isComponent: true});
  }

  for (const m of modules) {
    // 源码解析（能看见 .vue 再导出）与 TS 解析（能展开 export *）取并集：
    // - 源码解析判定为值的，优先按值导出（.vue 默认导出在 TS program 里不可见）；
    // - 仅 TS 解析能看到的（export * 展开），沿用其 value/type 判定。
    const src = componentExportNames(m.indexPath);
    const tsNames = exportedNames(m.indexPath, cache);
    const values = new Set(src.values);
    const types = new Set(src.types);
    for (const [n, isValue] of tsNames.entries()) {
      if (values.has(n) || types.has(n)) continue;
      (isValue ? values : types).add(n);
    }
    for (const n of values) types.delete(n);
    const entries = [...[...values].map((n) => [n, true]), ...[...types].map((n) => [n, false])];
    const kept = [];
    for (const [n, isValue] of entries.sort((a, b) => String(a[0]).localeCompare(String(b[0])))) {
      if (!owner.has(n)) {
        owner.set(n, m.spec);
        kept.push({name: n, isValue});
      } else {
        duplicates.push({name: n, kept: owner.get(n), skipped: m.spec});
      }
    }
    m.names = kept;
  }

  const parts = [];
  parts.push('/**');
  parts.push(' * @syntrofic/core — Astryx 的 Vue 3 迁移版公共入口。');
  parts.push(' *');
  parts.push(' * 本文件由 `node scripts/gen-index.mjs` 自动生成，请勿手工编辑。');
  parts.push(' * 组件按 Tier 分批加入；未移植的组件不会出现在这里。');
  parts.push(' */');
  parts.push('');

  const emit = (m) => {
    const values = m.names.filter((n) => n.isValue).map((n) => n.name);
    const types = m.names.filter((n) => !n.isValue).map((n) => n.name);
    if (values.length) parts.push(`export {${values.join(', ')}} from '${m.spec}';`);
    if (types.length) parts.push(`export type {${types.join(', ')}} from '${m.spec}';`);
  };

  for (const m of modules.filter((x) => !x.isComponent)) {
    parts.push(`// ${m.note}`);
    emit(m);
    parts.push('');
  }

  const componentModules = modules.filter((x) => x.isComponent);
  parts.push(`// 组件（${componentModules.length}）`);
  for (const m of componentModules) {
    if (m.names.length === 0) continue;
    emit(m);
  }
  parts.push('');
  if (duplicates.length) {
    parts.push(`// 同名导出消歧（保留首个来源）：${duplicates.length} 项`);
    for (const d of duplicates) parts.push(`//   ${d.name}: ${d.kept}（跳过 ${d.skipped}）`);
    parts.push('');
  }
  return {content: parts.join('\n'), count: componentModules.length, duplicates};
}

const {content, count} = build();
if (checkOnly) {
  const current = existsSync(entry) ? readFileSync(entry, 'utf8') : '';
  if (current.trim() !== content.trim()) {
    console.error(`✖ packages/core/src/index.ts 已过期，请运行 node scripts/gen-index.mjs`);
    process.exit(1);
  }
  console.log(`✔ index.ts 与磁盘一致（${count} 个组件）`);
} else {
  writeFileSync(entry, content, 'utf8');
  console.log(`✔ 生成 packages/core/src/index.ts（${count} 个组件目录）`);
}
