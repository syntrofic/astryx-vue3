#!/usr/bin/env node
/**
 * @file audit-contract.mjs
 * @input packages/core/src/components/<Name>/、docs/parity/<Name>.md
 * @output 契约一致性审计报告（控制台 + docs/AUDIT.md）
 * @position Lead 的核验工具；不修改组件代码。
 *
 * 用法：node scripts/audit-contract.mjs [--strict]
 *   --strict  存在 error 时退出码 1（CI 用）；默认仅报告
 */

import {readdirSync, readFileSync, writeFileSync, existsSync, statSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const compDir = join(root, 'packages/core/src/components');
const parityDir = join(root, 'docs/parity');
const strict = process.argv.includes('--strict');

const REQUIRED = ['.vue', '.types.ts', '.fixtures.ts', '.test.ts'];
const COMPONENT_FAMILIES = {NavMenu: ['NavHeadingMenu', 'NavHeadingMenuItem']};

/** 组件目录名 → 期望的稳定类名（kebab-case） */
function kebab(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

const rows = [];
const errors = [];
const warnings = [];

function countMatches(text, re) {
  return [...text.matchAll(re)].length;
}

const dirs = readdirSync(compDir, {withFileTypes: true})
  .filter(d => d.isDirectory())
  .map(d => d.name)
  .sort();

for (const dir of dirs) {
  const base = join(compDir, dir);
  const files = readdirSync(base);
  const issues = [];
  const warns = [];

  // 0. 共享模块目录（无 .vue，如 components/Layout/）不按组件验收
  const hasVue = files.some(f => f.endsWith('.vue'));
  if (!hasVue) {
    rows.push({dir, files: files.length, fixtureCount: 0, tempPending: 0, shared: true, issues: 0, warns: 0});
    continue;
  }

  // 1. 必需文件
  const members = COMPONENT_FAMILIES[dir] ?? [dir];
  for (const file of [...members.flatMap(name => REQUIRED.map(suffix => name + suffix)), 'index.ts', 'README.md']) {
    if (!files.includes(file)) issues.push(`缺少 ${file}`);
  }

  const vueFiles = files.filter(f => f.endsWith('.vue'));
  const vue = vueFiles.map(f => readFileSync(join(base, f), 'utf8')).join('\n');

  // 2. 稳定类名（任一 .vue 内出现 themeProps 调用或字面量 stable class 即可；
  //    HStack/VStack 这类官方委托给 Stack 的组件允许复用 astryx-stack）
  const stable = `astryx-${kebab(dir)}`;
  const hasStable =
    vue.includes(`'${stable}'`) ||
    vue.includes(`"${stable}"`) ||
    vue.includes('themeProps(') ||
    vue.includes(`astryx-${kebab(dir.replace(/^(H|V)/, ''))}`);
  if (!hasStable) warns.push(`未直接发现稳定类名 themeProps('${kebab(dir)}')，需人工确认（可能委托子组件）`);

  // 3. data-* 反射
  if (vue && !/:?data-[a-z-]+=/.test(vue)) warns.push('未发现 data-* 反射（若官方无视觉 props 可忽略）');

  // 4. 样式层与令牌
  if (vue) {
    if (!vue.includes('@layer astryx-base')) warns.push('未直接发现 @layer astryx-base（可能复用共享样式文件）');
    const hardcoded = countMatches(vue, /(?:^|\s)(?:color|background(?:-color)?|border-color|fill|stroke)\s*:\s*#[0-9a-fA-F]{3,8}/g);
    if (hardcoded > 0) warns.push(`疑似硬编码颜色 ${hardcoded} 处（应为 var(--token)）`);
    const important = countMatches(vue, /!important/g);
    if (important > 0) warns.push(`含 !important ${important} 处`);
    if (!vue.includes('var(--')) warns.push('样式中未出现 CSS 变量令牌');
  }

  // 5. fixtures 数量
  let fixtureCount = 0;
  for (const name of members) {
    const file = join(base, `${name}.fixtures.ts`);
    if (!existsSync(file)) continue;
    const count = countMatches(readFileSync(file, 'utf8'), /\bname:\s*['"`]/g);
    fixtureCount += count;
    if (count < 2) issues.push(`${name} fixtures 少于 2 条（当前 ${count}）`);
  }

  // 6. parity 文档
  if (!existsSync(join(parityDir, `${dir}.md`))) issues.push(`缺少 docs/parity/${dir}.md`);

  // 7. TEMP-PENDING 追踪
  const tempPending = vue ? countMatches(vue, /TEMP-PENDING/g) : 0;

  if (issues.length) errors.push({dir, issues});
  if (warns.length) warnings.push({dir, warns});
  rows.push({dir, files: files.length, fixtureCount, tempPending, issues: issues.length, warns: warns.length});
}

// 报告
const lines = [];
lines.push('# 契约审计报告（自动生成）');
lines.push('');
lines.push(`> 由 \`node scripts/audit-contract.mjs\` 生成 · 组件目录 ${rows.length} 个 · ❌ ${errors.length} · ⚠️ ${warnings.length}`);
lines.push('');
lines.push('| 组件 | 文件数 | fixtures | TEMP-PENDING | 结论 |');
lines.push('| --- | --- | --- | --- | --- |');
for (const r of rows) {
  const verdict = r.shared ? '— 共享模块' : r.issues > 0 ? `❌ ${r.issues}` : r.warns > 0 ? `⚠️ ${r.warns}` : '✅';
  lines.push(`| ${r.dir} | ${r.files} | ${r.fixtureCount} | ${r.tempPending || ''} | ${verdict} |`);
}
if (errors.length) {
  lines.push('');
  lines.push('## 阻塞项');
  for (const e of errors) for (const i of e.issues) lines.push(`- **${e.dir}**：${i}`);
}
if (warnings.length) {
  lines.push('');
  lines.push('## 提醒');
  for (const w of warnings) for (const i of w.warns) lines.push(`- **${w.dir}**：${i}`);
}
const report = lines.join('\n') + '\n';
writeFileSync(join(root, 'docs/AUDIT.md'), report, 'utf8');

console.log(`审计 ${rows.length} 个组件目录：❌ ${errors.length} 个有阻塞项 · ⚠️ ${warnings.length} 个有提醒 → docs/AUDIT.md`);
for (const e of errors) console.log(`  ❌ ${e.dir}: ${e.issues.join('；')}`);
if (strict && errors.length) process.exit(1);
