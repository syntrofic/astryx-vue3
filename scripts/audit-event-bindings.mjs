#!/usr/bin/env node
/**
 * @file audit-event-bindings.mjs
 * @input packages/**与 apps/playground/src/** 的 Vue SFC、Markdown 示例
 * @output kebab/小写 event-prop 绑定审计；发现即退出 1
 * @position 防止 `:on-change` 这类 Vue 不会派发给 emit('change') 的静默失效回归。
 *
 * 规则：内部模板与文档示例必须写 `@change` 或精确 camel `:onChange`；
 * 禁止 `:on-change` / `:on-open-change` / `:onchange`。
 */

import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join, dirname, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const includeDocs = process.argv.includes('--docs');
const roots = ['packages', 'apps/playground/src'];
if (includeDocs) roots.push('docs');

const bad = [];
const binding = /:on(?:-[a-z][a-z0-9-]*|[a-z][A-Za-z0-9]*)\s*=/g;

function walk(dir, out = []) {
  let entries;
  try {
    entries = readdirSync(dir, {withFileTypes: true});
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, out);
    else if (entry.isFile()) out.push(path);
  }
  return out;
}

for (const scope of roots) {
  for (const file of walk(join(root, scope))) {
    const isVue = file.endsWith('.vue');
    const isDoc = includeDocs && file.endsWith('.md');
    if (!isVue && !isDoc) continue;
    // packages 下的 Markdown 只扫描组件 README，避免把测试夹具/笔记误当公共示例。
    if (isDoc && scope === 'packages' && !file.endsWith('README.md')) continue;
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(binding)) {
      const line = text.slice(0, match.index).split('\n').length;
      bad.push({file: relative(root, file), line, binding: match[0].replace(/\s*=$/, '')});
    }
  }
}

if (bad.length > 0) {
  console.error(`发现 ${bad.length} 处不安全的 kebab/小写 event-prop 绑定：`);
  for (const hit of bad) console.error(`  ${hit.file}:${hit.line}  ${hit.binding}`);
  console.error('请改用 @event 或精确 camel :onEvent（例如 @change / :onChange）。');
  process.exit(1);
}
console.log(`event binding audit 通过：0 处 kebab/小写 event-prop 绑定${includeDocs ? '（含文档示例）' : ''}`);
