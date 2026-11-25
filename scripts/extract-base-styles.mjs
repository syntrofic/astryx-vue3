#!/usr/bin/env node
/**
 * @file extract-base-styles.mjs
 * @input .reference/node_modules/@astryxdesign/core/dist/astryx.css
 * @output packages/core/src/styles/tokens.css
 * @position 补齐「基础令牌 + @property 注册」：官方把令牌默认值编译在 core 的 astryx.css 的 :root 里，
 *           而 vendor 的主题 theme.css 只覆盖颜色/字阶等，不包含 spacing/size/border/shadow 等默认值。
 *
 * 用法：
 *   node scripts/extract-base-styles.mjs            # 生成
 *   node scripts/extract-base-styles.mjs --check    # 只校验（CI）
 *   node scripts/extract-base-styles.mjs --audit    # 额外审计：组件里引用的 var(--token) 是否有定义
 */

import {readFileSync, writeFileSync, existsSync, readdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'packages/core/src/styles/tokens.css');
const check = process.argv.includes('--check');
const audit = process.argv.includes('--audit');

const coreDir = join(root, '.reference/node_modules/@astryxdesign/core');
const cssPath = join(coreDir, 'dist/astryx.css');
const css = readFileSync(cssPath, 'utf8');

/** 读取 `{` 之后配对的花括号内容（返回内部文本与结束位置） */
function readBlock(text, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) return {body: text.slice(openIndex + 1, i), end: i};
    }
  }
  throw new Error('unbalanced braces');
}

/** 按顶层 `;` 拆分声明（忽略字符串/括号内的分号） */
function splitDecls(body) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of body) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ';' && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

// ---------- 抽取 :root 令牌块（形如 `:root, .x1abc{--token:value;...}`） ----------
const tokens = new Map(); // name -> value（后出现者覆盖）
const conflicts = [];
const rootBlocks = [];
const rootRe = /(^|\n)\s*:root\s*(?:,\s*\.[\w-]+)?\s*\{/g;
let m;
while ((m = rootRe.exec(css))) {
  const openIndex = css.indexOf('{', m.index);
  const {body} = readBlock(css, openIndex);
  rootBlocks.push(body);
  for (const decl of splitDecls(body)) {
    const idx = decl.indexOf(':');
    if (idx < 0) continue;
    const name = decl.slice(0, idx).trim();
    const value = decl.slice(idx + 1).trim();
    if (!name.startsWith('--')) continue;
    if (tokens.has(name) && tokens.get(name) !== value) conflicts.push({name, prev: tokens.get(name), next: value});
    tokens.set(name, value);
  }
}

// ---------- 抽取 @property 注册 ----------
const properties = [];
const propRe = /@property\s+(--[\w-]+)\s*\{/g;
while ((m = propRe.exec(css))) {
  const {body} = readBlock(css, m.index + m[0].length - 1);
  properties.push({name: m[1], body: body.trim()});
}

// ---------- 生成 CSS ----------
const lines = [];
lines.push('/*');
lines.push(' * Astryx 基础令牌与 @property 注册（自动生成，勿手改）。');
lines.push(' * Source: @astryxdesign/core@' + JSON.parse(readFileSync(join(coreDir, 'package.json'), 'utf8')).version + ' dist/astryx.css');
lines.push(' * Generator: scripts/extract-base-styles.mjs');
lines.push(' *');
lines.push(' * 作用：官方把令牌默认值编译在 core 的 astryx.css 的 :root 中；主题 theme.css 只覆盖');
lines.push(' * 颜色/字阶等子集。本文件补齐其余默认值（spacing/size/border/shadow/motion/typography…），');
lines.push(' * 与主题覆盖同层（astryx-base），主题在 astryx-theme 层覆盖，层序保证主题优先。');
lines.push(' *');
lines.push(' * 引入顺序：reset.css → tokens.css → 组件样式 → theme-<slug>/theme.css');
lines.push(' */');
lines.push('');
lines.push('@layer astryx-base {');
lines.push('  /* @property 注册（StyleX 生成，动画/类型安全所需） */');
for (const p of properties) {
  lines.push(`  @property ${p.name} { ${p.body.replace(/\s+/g, ' ').replace(/\s*([:;{}])\s*/g, '$1').replace(/:([^;]*);/g, ': $1;').trim()} }`);
}
lines.push('');
lines.push('  /* 令牌默认值（文档根与隔离基础令牌的区域） */');
lines.push('  :root, :where([data-astryx-base-tokens]) {');
for (const [name, value] of tokens) lines.push(`    ${name}: ${value};`);
lines.push('  }');
lines.push('}');
lines.push('');
const out = lines.join('\n');

if (check) {
  const current = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
  if (current !== out) {
    console.error('✖ packages/core/src/styles/tokens.css 已过期，请运行 node scripts/extract-base-styles.mjs');
    process.exit(1);
  }
  console.log(`✔ tokens.css 与官方一致（${tokens.size} 个令牌，${properties.length} 个 @property）`);
} else {
  writeFileSync(OUT, out, 'utf8');
  console.log(`✔ 生成 packages/core/src/styles/tokens.css：${tokens.size} 个令牌，${properties.length} 个 @property`);
  if (conflicts.length) {
    console.warn(`⚠️ ${conflicts.length} 个令牌在多处定义且值不同（已取后者）：`);
    for (const c of conflicts.slice(0, 5)) console.warn(`   ${c.name}: ${c.prev} → ${c.next}`);
  }
}

// ---------- 审计：组件引用的 var(--token) 是否有定义 ----------
if (audit || check === false) {
  const defined = new Set(tokens.keys());
  // 主题里也可能定义（theme CSS 覆盖），一并纳入
  for (const pkg of readdirSync(join(root, 'packages')).filter(d => d.startsWith('theme-'))) {
    const f = join(root, 'packages', pkg, 'src/theme.css');
    if (!existsSync(f)) continue;
    for (const mm of readFileSync(f, 'utf8').matchAll(/(--[\w-]+)\s*:/g)) defined.add(mm[1]);
  }
  const used = new Set();
  const scan = dir => {
    for (const e of readdirSync(dir, {withFileTypes: true})) {
      const p = join(dir, e.name);
      if (e.isDirectory()) scan(p);
      else if (/\.(vue|ts|css)$/.test(e.name)) {
        for (const mm of readFileSync(p, 'utf8').matchAll(/var\(\s*(--[\w-]+)/g)) used.add(mm[1]);
      }
    }
  };
  scan(join(root, 'packages/core/src'));
  const missing = [...used].filter(u => !defined.has(u)).sort();
  console.log(`\n审计：组件引用 ${used.size} 个 CSS 变量，未定义 ${missing.length} 个`);
  if (missing.length) for (const x of missing.slice(0, 40)) console.log(`  ✖ ${x}`);
}
