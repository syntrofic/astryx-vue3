#!/usr/bin/env node
/**
 * Verify the on-demand stylesheets in packages/core/dist/css against the full
 * dist/core.css: every style rule in a per-component file must exist in
 * core.css, and every core.css rule must be reachable from some per-component
 * file or base.css. Rules are compared as (enclosing at-rules, selector,
 * declarations) after lightningcss parsing, so formatting and rule merging do
 * not matter. Run after `pnpm --filter @syntrofic/core build`.
 */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const coreDir = path.join(root, 'packages/core');
const require = createRequire(createRequire(path.join(coreDir, 'package.json')).resolve('vite'));
const {transform} = require('lightningcss');

function rulesOf(file) {
  const rules = new Set();
  const stack = [];
  const code = fs.readFileSync(file);
  // Serialize each style rule individually with its at-rule context.
  const {code: out} = transform({filename: file, code, minify: false});
  const text = out.toString();
  // Walk the printed CSS with a tiny brace parser (lightningcss output is regular).
  let i = 0, buf = '';
  while (i < text.length) {
    const ch = text[i];
    if (ch === '{') {
      stack.push(buf.trim()); buf = '';
    } else if (ch === '}') {
      const head = stack.pop();
      const body = buf.trim();
      if (body && head && !head.startsWith('@')) {
        const decls = body.split(';').map(d => d.trim()).filter(Boolean).sort().join(';');
        rules.add(`${stack.join(' > ')} :: ${head} {${decls}}`);
      }
      buf = '';
    } else if (ch === ';' && stack.length === 0) {
      buf = '';
    } else buf += ch;
    i++;
  }
  return rules;
}

const core = rulesOf(path.join(coreDir, 'dist/core.css'));
const cssDir = path.join(coreDir, 'dist/css');
const union = new Set();
let extra = 0;
for (const name of fs.readdirSync(cssDir, {recursive: true}).filter(file => String(file).endsWith('.css')).sort()) {
  const rules = rulesOf(path.join(cssDir, name));
  for (const rule of rules) {
    union.add(rule);
    if (!core.has(rule)) {
      extra++;
      if (extra <= 10) console.error(`not in core.css (${name}): ${rule.slice(0, 200)}`);
    }
  }
}
const missing = [...core].filter(rule => !union.has(rule));
for (const rule of missing.slice(0, 10)) console.error(`core.css rule not in any per-component file: ${rule.slice(0, 200)}`);
console.log(`core.css rules: ${core.size}; per-component union: ${union.size}; extra: ${extra}; missing: ${missing.length}`);
process.exit(extra === 0 && missing.length === 0 ? 0 : 1);
