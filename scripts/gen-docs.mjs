#!/usr/bin/env node
/**
 * @file gen-docs.mjs
 * @input docs/specs/components/<Name>.json、packages/core/src/components/<Name>/README.md、docs/parity/<Name>.md
 * @output docs/components/<Name>.md、docs/components/INDEX.md
 * @position Lead 维护的文档生成器；组件代理只写自己组件的 README / parity 文档。
 *
 * 用法：node scripts/gen-docs.mjs
 */

import {readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const specsDir = join(root, 'docs/specs/components');
const outDir = join(root, 'docs/components');
const componentsDir = join(root, 'packages/core/src/components');
const parityDir = join(root, 'docs/parity');

const TIER_LABEL = {
  0: 'Tier 0 · 地基',
  1: 'Tier 1 · 布局与文本',
  2: 'Tier 2 · 基础交互',
  3: 'Tier 3 · 表单',
  4: 'Tier 4 · 复杂容器',
  5: 'Tier 5 · 应用骨架与数据',
};

function statusOf(name) {
  const dir = join(componentsDir, name);
  if (!existsSync(dir)) return 'todo';
  const hasVue = existsSync(join(dir, `${name}.vue`));
  const hasTest = existsSync(join(dir, `${name}.test.ts`));
  const hasFixtures = existsSync(join(dir, `${name}.fixtures.ts`));
  if (hasVue && hasTest && hasFixtures) return 'ported';
  return hasVue ? 'wip' : 'todo';
}

function readIfExists(path) {
  return existsSync(path) ? readFileSync(path, 'utf8').trim() : '';
}

function propsTable(props) {
  if (!props?.length) return '_官方文档未提供 props 表_';
  const rows = props.map(p => {
    const esc = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\n+/g, ' ');
    return `| \`${p.name}\` | \`${esc(p.type)}\` | ${p.required ? '✅' : ''} | \`${esc(p.default ?? '')}\` | ${esc(p.description)} |`;
  });
  return ['| Prop | 类型 | 必填 | 默认值 | 说明 |', '| --- | --- | --- | --- | --- |', ...rows].join('\n');
}

function main() {
  if (!existsSync(specsDir)) {
    console.error('✖ 缺少 docs/specs/components/，请先运行 node scripts/extract-specs.mjs');
    process.exit(1);
  }
  mkdirSync(outDir, {recursive: true});

  const specs = readdirSync(specsDir)
    .filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(readFileSync(join(specsDir, f), 'utf8')))
    .sort((a, b) => (a.tier ?? 9) - (b.tier ?? 9) || a.name.localeCompare(b.name));

  let written = 0;
  for (const spec of specs) {
    const name = spec.name;
    const status = statusOf(name);
    const vueReadme = readIfExists(join(componentsDir, name, 'README.md'));
    const parity = readIfExists(join(parityDir, `${name}.md`));
    const lines = [];
    lines.push(`# ${spec.displayName ?? name}`);
    lines.push('');
    lines.push(`> 状态：**${status}** · ${TIER_LABEL[spec.tier] ?? `Tier ${spec.tier}`} · 官方分类：${spec.category ?? '—'} / ${spec.group ?? '—'} · 官方源码 \`${spec.source?.dir ?? '?'}\`（${spec.source?.loc ?? '?'} 行）`);
    lines.push('');
    if (spec.description) {
      lines.push(spec.description);
      lines.push('');
    }
    lines.push('## 官方 Props');
    lines.push('');
    lines.push(propsTable(spec.props));
    lines.push('');
    if (spec.keywords?.length) {
      lines.push(`**关键词**：${spec.keywords.map(k => `\`${k}\``).join('、')}`);
      lines.push('');
    }
    lines.push('## Vue 用法');
    lines.push('');
    lines.push(vueReadme || '_尚未移植（见 docs/04 一致性矩阵）_');
    lines.push('');
    lines.push('## 一致性');
    lines.push('');
    lines.push(parity || `_未登记（状态：${status}）_`);
    lines.push('');
    lines.push('---');
    lines.push('');
    lines.push('本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。');
    writeFileSync(join(outDir, `${name}.md`), lines.join('\n'), 'utf8');
    written++;
  }

  // INDEX
  const byTier = new Map();
  for (const spec of specs) {
    const tier = spec.tier ?? 9;
    if (!byTier.has(tier)) byTier.set(tier, []);
    byTier.get(tier).push(spec);
  }
  const idx = [];
  idx.push('# 组件文档索引');
  idx.push('');
  idx.push(`> 共 ${specs.length} 个组件文档，由 \`node scripts/gen-docs.mjs\` 生成。`);
  idx.push('');
  const counts = {todo: 0, wip: 0, ported: 0};
  for (const [, list] of byTier) for (const s of list) counts[statusOf(s.name)]++;
  idx.push(`状态统计：ported **${counts.ported}** · wip **${counts.wip}** · todo **${counts.todo}**`);
  idx.push('');
  for (const tier of [...byTier.keys()].sort((a, b) => a - b)) {
    idx.push(`## ${TIER_LABEL[tier] ?? `Tier ${tier}`}`);
    idx.push('');
    idx.push('| 组件 | 状态 | 官方 LOC |');
    idx.push('| --- | --- | --- |');
    for (const s of byTier.get(tier)) {
      idx.push(`| [${s.name}](./${s.name}.md) | ${statusOf(s.name)} | ${s.source?.loc ?? '?'} |`);
    }
    idx.push('');
  }
  writeFileSync(join(outDir, 'INDEX.md'), idx.join('\n'), 'utf8');

  console.log(`✔ 生成 ${written} 个组件文档 + INDEX.md`);
}

main();
