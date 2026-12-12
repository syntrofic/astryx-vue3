#!/usr/bin/env node
/**
 * scripts/setup-reference.mjs — 幂等重建官方 Astryx 参考包（.reference/）
 *
 * 事实来源（docs/00-overview.md §2）：本仓库不重新实现官方设计，
 * 所有组件与主题都从官方 npm 包 vendor / 翻译，因此 .reference/ 必须可按固定版本重建。
 *
 * 该脚本只负责「在 .reference/ 内安装官方包」，不会触碰仓库根 node_modules / lockfile，
 * 也不会修改 .reference/ 之外的任何官方包内容。
 *
 * 用法（系统没有全局 node/pnpm；先 export PATH=<repo>/.tools/node/bin:$PATH，见 AGENTS.md）：
 *   node scripts/setup-reference.mjs            # 幂等安装 / 快速跳过
 *   node scripts/setup-reference.mjs --force    # 强制重新解析安装
 *   node scripts/setup-reference.mjs --check    # 只检查参考包是否就绪，不安装
 *
 * 幂等性：
 *   - .reference/package.json 内容不变时不会重写（仅在内容变化时写入）；
 *   - 所有依赖已按期望版本就位时跳过 pnpm install（`--force` 可强制重装）。
 */

import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REFERENCE_DIR = path.join(ROOT, '.reference');
const MANIFEST_PATH = path.join(REFERENCE_DIR, 'package.json');

/** 官方版本锁定：vendor 结果按 sha256 校验，版本变化必须显式升级此常量。 */
const REFERENCE_VERSION = '0.7.23';

/** 官方 CLI `astryx theme list` 报告的 7 套主题（vendor-theme.mjs 会再次用 CLI 校验）。 */
const THEME_SLUGS = ['neutral', 'butter', 'chocolate', 'gothic', 'matcha', 'stone', 'y2k'];

/** @syntrofic 期望的 .reference 依赖（精确锁定官方包，样式字节一致性依赖于此）。 */
const DEPENDENCIES = {
  '@astryxdesign/cli': REFERENCE_VERSION,
  '@astryxdesign/core': REFERENCE_VERSION,
  // Keep the old Core declarations for the independent 0.7.17 regression audit.
  '@astryxdesign/core-legacy': 'npm:@astryxdesign/core@0.7.17',
  '@astryxdesign/core-next': 'npm:@astryxdesign/core@0.7.23',
  ...Object.fromEntries(THEME_SLUGS.map(slug => [`@astryxdesign/theme-${slug}`, REFERENCE_VERSION])),
  'lucide-react': '1.81.0',
  '@stylexjs/stylex': '^0.19.2',
  react: '^19.3.1',
  'react-dom': '^19.3.1',
};

const FORCE = process.argv.includes('--force');
const CHECK_ONLY = process.argv.includes('--check');

const rel = abs => path.relative(ROOT, abs);

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/** 只在内容变化时写入，保证幂等（不改 mtime、不产生无意义 diff）。 */
function writeIfChanged(file, content) {
  const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
  if (fs.existsSync(file)) {
    const current = fs.readFileSync(file);
    if (current.equals(buffer)) return 'unchanged';
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, buffer);
    return 'updated';
  }
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, buffer);
  return 'created';
}

/** 定位 pnpm：优先环境变量，其次 DSH 自带运行时，最后 PATH。 */
function resolvePnpm() {
  const candidates = [];
  if (process.env.PNPM) candidates.push(process.env.PNPM);
  if (process.env.npm_execpath && /pnpm/i.test(process.env.npm_execpath)) {
    candidates.push(process.env.npm_execpath);
  }
  const dshHome = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
  candidates.push(path.join(dshHome, 'dsh-runtimes/dsh-primary-runtime/dependencies/pnpm/bin/pnpm.mjs'));
  candidates.push('/opt/homebrew/bin/pnpm', '/usr/local/bin/pnpm');

  for (const candidate of candidates) {
    try {
      if (candidate && fs.statSync(candidate).isFile()) return candidate;
    } catch {
      // 继续尝试下一个候选
    }
  }

  const which = spawnSync('which', ['pnpm'], {encoding: 'utf8'});
  if (which.status === 0 && which.stdout.trim()) return which.stdout.trim();

  throw new Error(
    [
      '找不到 pnpm。请将 pnpm 加入 PATH，或让 PNPM 指向 pnpm 可执行文件。',
    ].join('\n'),
  );
}

function installedVersion(packageName) {
  const packageJson = path.join(REFERENCE_DIR, 'node_modules', ...packageName.split('/'), 'package.json');
  const pkg = readJson(packageJson);
  return pkg ? pkg.version : null;
}

function runPnpmInstall() {
  const pnpm = resolvePnpm();
  const isNodeScript = /\.(?:mjs|cjs|js)$/.test(pnpm);
  const command = isNodeScript ? process.execPath : pnpm;
  // pnpm 11 默认把「依赖含未批准的 build script」当作错误（ERR_PNPM_IGNORED_BUILDS，exit 1）；
  // 官方包已在此版本验证可用（CLI 正常），不需要执行其 postinstall，故关闭 strict-dep-builds。
  const installArgs = [
    'install',
    '--ignore-workspace',
    '--no-frozen-lockfile',
    '--prefer-offline',
    '--config.strict-dep-builds=false',
    '--reporter=append-only',
  ];
  const args = isNodeScript ? [pnpm, ...installArgs] : installArgs;

  console.log(`\n$ ${isNodeScript ? 'node ' : ''}${rel(pnpm)} ${installArgs.join(' ')}`);
  const result = spawnSync(command, args, {cwd: REFERENCE_DIR, stdio: 'inherit', env: process.env});
  if (result.error) {
    throw new Error(`启动 pnpm 失败：${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`pnpm install 失败（exit ${result.status}）。请检查网络/registry 配置后重试。`);
  }
}

function describeState() {
  return Object.entries(DEPENDENCIES).map(([name, range]) => {
    const version = installedVersion(name);
    const ok = version !== null && (range.startsWith('^') || version === range.split('@').at(-1));
    return {name, range, version, ok};
  });
}

function assertReady(states) {
  const broken = states.filter(s => !s.ok);
  if (broken.length === 0) return;
  throw new Error(
    [
      '.reference/ 参考包不完整：',
      ...broken.map(s => `  - ${s.name} 期望 ${s.range}，实际 ${s.version ?? '未安装'}`),
      '请运行：node scripts/setup-reference.mjs',
    ].join('\n'),
  );
}

function printSummary(states) {
  console.log('\nsyntrofic-ui · .reference（官方 Astryx 参考包）');
  console.log(`  目录：${rel(REFERENCE_DIR)}/（已 gitignore，可随时重建）`);
  for (const state of states) {
    const mark = state.ok ? '✓' : '✗';
    console.log(`  ${mark} ${state.name.padEnd(36)} ${String(state.version ?? '未安装').padEnd(10)} (期望 ${state.range})`);
  }
  console.log('  主题清单可用官方 CLI 复核：');
  console.log('    node .reference/node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs theme list');
}

function main() {
  if (!fs.existsSync(REFERENCE_DIR)) {
    fs.mkdirSync(REFERENCE_DIR, {recursive: true});
  }

  // 1) 固定 .reference/package.json（幂等）。该文件由本脚本拥有，请勿手工添加依赖。
  const manifest = {
    name: 'astryx-reference',
    private: true,
    version: '0.0.0',
    description: '官方 Astryx 参考包（@astryxdesign/*），供 Syntrofic UI 抽取规格与 vendor CSS，不入库。',
    dependencies: DEPENDENCIES,
  };
  if (!CHECK_ONLY) {
    const manifestState = writeIfChanged(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`[manifest] ${rel(MANIFEST_PATH)} ${manifestState === 'unchanged' ? '未变化' : manifestState}`);
  }

  // 2) 已就位则跳过安装（幂等快路径）。
  const before = describeState();
  const ready = before.every(state => state.ok);

  if (CHECK_ONLY) {
    assertReady(before);
    printSummary(before);
    console.log('\n参考包检查通过 ✅');
    return;
  }

  if (ready && !FORCE) {
    printSummary(before);
    console.log('\n参考包已就位，跳过安装 ✅（如需强制重装：node scripts/setup-reference.mjs --force）');
    return;
  }

  runPnpmInstall();

  const after = describeState();
  assertReady(after);
  printSummary(after);
  console.log('\n参考包安装完成 ✅');
}

try {
  main();
} catch (error) {
  console.error(`\n❌ ${error.message}`);
  process.exitCode = 1;
}
