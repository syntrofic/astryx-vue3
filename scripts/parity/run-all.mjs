// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file run-all.mjs
 * @output 串行运行 parity:dom 与 parity:css，并汇总退出码。
 * @position `node scripts/parity/run-all.mjs [Component ...] [--verbose]`
 *
 * 串行（而非并行）是刻意的：两个脚本都会启动重型工具链（vite SSR / TypeScript AST），
 * 串行输出更可读，也避免 174 个组件并行扫描时抢内存。
 */

import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const args = process.argv.slice(2);

const steps = [
  {name: 'parity:dom (L2)', file: 'parity-dom.mjs'},
  {name: 'parity:css (L3)', file: 'parity-css.mjs'},
];

const results = [];
for (const step of steps) {
  console.log(`\n════════ ${step.name} ════════`);
  const child = spawnSync(process.execPath, [join(HERE, step.file), ...args], {
    stdio: 'inherit',
    cwd: process.cwd(),
  });
  const code = child.status ?? 2;
  results.push({...step, code});
}

console.log('\n════════ parity 汇总 ════════');
for (const result of results) {
  console.log(`  ${result.code === 0 ? '✅' : '❌'} ${result.name} — exit ${result.code}`);
}
const failed = results.filter(result => result.code !== 0);
if (failed.length > 0) {
  console.log(`\n有 ${failed.length} 项校验未通过；有 ❌ 时退出码为 1。`);
  process.exitCode = 1;
} else {
  console.log('\n全部通过：parity:dom ✅ · parity:css ✅');
}
