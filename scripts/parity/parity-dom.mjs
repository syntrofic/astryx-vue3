// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file parity-dom.mjs
 * @output L2（DOM 结构级）一致性校验：同一份 <Name>.fixtures.ts，
 *         React 官方 SSR 与 Vue 版 SSR 归一化后逐节点比较。
 * @position `node scripts/parity/parity-dom.mjs [Component ...] [--verbose]`
 *
 * 设计：
 * - React 侧：createRequire 指向 `.reference/package.json`，动态 import
 *   `@astryxdesign/core/<Name>` 的预构建 ESM，用 `react-dom/server.renderToStaticMarkup` 渲染。
 * - Vue 侧：用 vite 的 `ssrLoadModule` 加载 SFC 与 fixtures（SFC 需要 @vitejs/plugin-vue），
 *   用 `@vue/server-renderer.renderToString` 渲染。
 * - 两侧用**同一个 fixtures 模块**（vite 只加载一次），保证 props 完全一致。
 * - fixtures 的 slots 用可 JSON 序列化的元素 schema 描述，两侧由同一套解释器渲染：
 *   `'文本'` 或 `{tag: 'img', attrs: {src, alt}}`。
 * - 归一化规则见 normalize.mjs 文件头。
 *
 * 退出码：0 全部通过；1 存在 ❌；2 harness 启动失败。
 */

import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {fileURLToPath} from 'node:url';
import {readdir} from 'node:fs/promises';
import {join} from 'node:path';

import {createServer} from 'vite';
import vuePlugin from '@vitejs/plugin-vue';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';

import {diffTrees, formatDiff, formatTree, normalizeHtml} from './normalize.mjs';
import {prepareChildren} from './component-children.mjs';
import {referenceComponentEntrypoints} from './reference-component-entrypoints.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const COMPONENTS_DIR = join(ROOT, 'packages/core/src/components');
const REFERENCE_PACKAGE = join(ROOT, '.reference/package.json');

const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const filters = args.filter(arg => !arg.startsWith('-'));
const unknownFlags = args.filter(arg => arg.startsWith('-') && arg !== '--verbose');
if (unknownFlags.length > 0) {
  console.warn(`⚠️  忽略未知参数: ${unknownFlags.join(' ')}（支持 --verbose）`);
}

// React 运行时在 main() 里初始化（模块级变量，供 renderReactNode 使用）
let reactCreateElement;
let renderToStaticMarkup;

/** 把 fixture 的 slot 内容统一成节点数组。 */
function toNodeList(slot) {
  if (slot === undefined || slot === null) return [];
  if (Array.isArray(slot)) return slot;
  return [slot];
}

/** fixtures 的 props 是 React 命名（className）；Vue 需要映射成 class。 */
function propsForVue(props) {
  const out = {};
  for (const [key, value] of Object.entries(props ?? {})) {
    if (key === 'className') out.class = value;
    else out[key] = value;
  }
  return out;
}

function attrsForReact(attrs) {
  const out = {};
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (key === 'class') out.className = value;
    else if (key === 'for') out.htmlFor = value;
    else out[key] = value;
  }
  return out;
}

function renderReactNode(node) {
  if (typeof node === 'string') return node;
  if (typeof node !== 'object' || node === null || typeof node.tag !== 'string') {
    throw new Error(`fixtures slot 节点非法: ${JSON.stringify(node)}`);
  }
  const children = toNodeList(node.slots?.default).map(renderReactNode);
  const props = attrsForReact(node.attrs);
  return children.length === 0
    ? reactCreateElement(node.tag, props)
    : reactCreateElement(node.tag, props, ...children);
}

function renderVueNode(node) {
  if (typeof node === 'string') return node;
  if (typeof node !== 'object' || node === null || typeof node.tag !== 'string') {
    throw new Error(`fixtures slot 节点非法: ${JSON.stringify(node)}`);
  }
  const children = toNodeList(node.slots?.default).map(renderVueNode);
  const attrs = {...(node.attrs ?? {})};
  return children.length === 0 ? h(node.tag, attrs) : h(node.tag, attrs, children);
}

function buildSlotFns(slots, renderNode) {
  if (!slots) return undefined;
  const out = {};
  for (const [name, slot] of Object.entries(slots)) {
    const nodes = toNodeList(slot).map(renderNode);
    out[name] = () => nodes;
  }
  return out;
}

/**
 * 组件发现：同一目录内可以有多个组件（官方「组件=目录」的模型）。
 * 例如 `Stack/Stack.fixtures.ts` + `Stack/StackItem.fixtures.ts` 会作为
 * Stack 与 StackItem 两个 parity 单元（React 侧从官方 `@astryxdesign/core/Stack`
 * 子模块取 `StackItem` 导出）。
 */
async function discoverComponents() {
  const entries = await readdir(COMPONENTS_DIR, {withFileTypes: true});
  const result = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dirName = entry.name;
    const files = await readdir(join(COMPONENTS_DIR, dirName));
    if (!files.some(file => file.endsWith('.vue'))) continue;
    for (const file of files) {
      const match = file.match(/^(.+)\.fixtures\.ts$/);
      if (!match) continue;
      const name = match[1];
      if (!files.includes(`${name}.vue`)) continue;
      result.push({name, dir: dirName, fixtureFile: file, vueFile: `${name}.vue`});
    }
  }
  return result.sort((a, b) => a.name.localeCompare(b.name));
}

function selectComponents(descriptors) {
  if (filters.length === 0) return descriptors;
  const wanted = filters.map(name => name.toLowerCase());
  const matched = descriptors.filter(descriptor =>
    wanted.includes(descriptor.name.toLowerCase()),
  );
  const missing = filters.filter(
    name => !descriptors.some(descriptor => descriptor.name.toLowerCase() === name.toLowerCase()),
  );
  if (missing.length > 0) {
    console.warn(`⚠️  没有找到 fixtures 的组件: ${missing.join(', ')}`);
  }
  if (matched.length === 0) {
    throw new Error(`指定的组件均不存在: ${missing.join(', ')}`);
  }
  return matched;
}

function componentDisplayName(descriptor) {
  return descriptor.dir === descriptor.name ? descriptor.name : `${descriptor.dir}/${descriptor.name}`;
}

async function loadFixtures(vite, descriptor) {
  const fixturePath = `/packages/core/src/components/${descriptor.dir}/${descriptor.fixtureFile}`;
  const suite = await vite.ssrLoadModule(fixturePath);
  const fixtures = suite.fixtures;
  if (!Array.isArray(fixtures) || fixtures.length === 0) {
    throw new Error(`${fixturePath} 未导出非空的 fixtures 数组`);
  }
  return fixtures;
}

async function loadVueComponent(vite, descriptor) {
  const modulePath = `/packages/core/src/components/${descriptor.dir}/${descriptor.vueFile}`;
  const module = await vite.ssrLoadModule(modulePath);
  const Comp = module.default;
  if (!Comp) throw new Error(`${modulePath} 没有 default 导出`);
  return Comp;
}

async function loadReactComponent(require, descriptor) {
  // 官方「组件=目录」：先在目录同名子模块里找导出，再尝试组件同名子模块，
  // 最后退回包主入口（主入口会加载全部组件，较慢，仅作兜底）。
  const subpaths = referenceComponentEntrypoints(descriptor);
  for (const subpath of subpaths) {
    let entry;
    try {
      entry = require.resolve(subpath);
    } catch {
      continue;
    }
    const module = await import(pathToFileURL(entry).href);
    const Comp = module[descriptor.name] ?? module.default?.[descriptor.name];
    if (Comp) return Comp;
  }
  throw new Error(
    `官方包中找不到导出 ${descriptor.name}（尝试：${subpaths.join(' → ')}；` +
      '目录名与导出名不一致时需要人工映射）',
  );
}

async function initReactRuntime(require) {
  const reactModule = await import(pathToFileURL(require.resolve('react')).href);
  reactCreateElement = reactModule.createElement ?? reactModule.default?.createElement;
  const serverModule = await import(pathToFileURL(require.resolve('react-dom/server')).href);
  renderToStaticMarkup =
    serverModule.renderToStaticMarkup ?? serverModule.default?.renderToStaticMarkup;
  if (typeof reactCreateElement !== 'function' || typeof renderToStaticMarkup !== 'function') {
    throw new Error('react / react-dom/server 导出缺失（createElement / renderToStaticMarkup）');
  }
}

async function createViteServer() {
  return createServer({
    configFile: false,
    root: ROOT,
    plugins: [vuePlugin()],
    appType: 'custom',
    logLevel: 'error',
    resolve: {
      alias: {
        '@syntrofic/core': join(ROOT, 'packages/core/src/index.ts'),
        '@syntrofic/core/': join(ROOT, 'packages/core/src/'),
        '@syntrofic/theme-neutral': join(ROOT, 'packages/theme-neutral/src/index.ts'),
      },
    },
    server: {middlewareMode: true, ws: false},
  });
}

async function runFixture({fixture, ReactComponent, VueComponent}) {
  const fixtureName = fixture?.name ?? '(unnamed)';
  const props = fixture?.props ?? {};
  if (Object.prototype.hasOwnProperty.call(props, 'xstyle')) {
    throw new Error(
      'fixtures 不支持 xstyle（StyleX 无法 JSON 序列化）；xstyle 行为请在组件单测覆盖',
    );
  }

  const slotFns = fixture.renderMembers ? {default: () => fixture.renderMembers('vue', h)} : buildSlotFns(fixture?.slots, renderVueNode);
  const vueApp = createSSRApp({
    render: () => (slotFns ? h(VueComponent, propsForVue(props), slotFns) : h(VueComponent, propsForVue(props))),
  });
  const vueHtml = await renderToString(vueApp);

  const reactChildren = fixture.renderMembers ? fixture.renderMembers('react', reactCreateElement) : toNodeList(fixture?.slots?.default).map(renderReactNode);
  const reactHtml =
    reactChildren.length === 0
      ? renderToStaticMarkup(reactCreateElement(ReactComponent, props))
      : renderToStaticMarkup(reactCreateElement(ReactComponent, props, ...reactChildren));

  const reactTree = normalizeHtml(reactHtml);
  const vueTree = normalizeHtml(vueHtml);
  const diff = diffTrees(reactTree, vueTree);
  return {fixtureName, diff, reactTree, vueTree};
}

async function main() {
  let components;
  try {
    components = selectComponents(await discoverComponents());
  } catch (error) {
    console.error(`❌ 无法确定要校验的组件: ${error.message}`);
    process.exitCode = 2;
    return;
  }

  if (components.length === 0) {
    console.log('parity:dom — 没有发现带 fixtures 的组件（扫描 packages/core/src/components/*）。');
    return;
  }

  const require = createRequire(REFERENCE_PACKAGE);
  try {
    await initReactRuntime(require);
  } catch (error) {
    console.error(`❌ 加载官方 React 运行时失败: ${error.message}`);
    console.error('   请确认 .reference/node_modules 已安装（pnpm run setup:reference）。');
    process.exitCode = 2;
    return;
  }

  let vite;
  try {
    vite = await createViteServer();
  } catch (error) {
    console.error(`❌ 启动 vite SSR 失败: ${error.message}`);
    process.exitCode = 2;
    return;
  }

  let passed = 0;
  let failed = 0;
  let skipped = 0;
  let componentsPassed = 0;

  console.log('parity:dom (L2) — React 官方 SSR vs Vue SSR（归一化后逐节点比较）');
  console.log(`扫描到 ${components.length} 个组件（按 *.fixtures.ts 发现）\n`);

  try {
    for (const descriptor of components) {
      const displayName = componentDisplayName(descriptor);
      let fixtures;
      let ReactComponent;
      let VueComponent;
      try {
        ReactComponent = await loadReactComponent(require, descriptor);
        VueComponent = await loadVueComponent(vite, descriptor);
        fixtures = await prepareChildren(await loadFixtures(vite, descriptor), vite, require);
      } catch (error) {
        // 官方没有对应 React 组件导出（如 Layer 只有 hook + provider）时，
        // L2 不适用：记为 n/a 并跳过，不计入失败。
        const message = String(error?.message ?? '');
        if (/官方包中找不到导出|not a function|is not a function/i.test(message)) {
          skipped = (skipped ?? 0) + 1;
          console.log(`  ➖ ${displayName} — n/a（官方无对应 React 组件导出，L2 不适用）`);
          continue;
        }
        failed++;
        console.log(`  ❌ ${displayName} — 无法加载: ${message}\n`);
        continue;
      }

      console.log(`  ${displayName}（${fixtures.length} fixtures）`);
      let componentFailed = 0;
      for (const fixture of fixtures) {
        try {
          const {fixtureName, diff, reactTree, vueTree} = await runFixture({
            fixture,
            ReactComponent,
            VueComponent,
          });
          if (!diff) {
            passed++;
            console.log(`    ✅ ${fixtureName}`);
            if (verbose) console.log(indent(formatTree(reactTree), '        '));
          } else {
            failed++;
            componentFailed++;
            console.log(`    ❌ ${fixtureName}`);
            console.log(indent(formatDiff(diff), '       '));
            const hint = describeDiffHint(diff);
            if (hint) console.log(`       ${hint}`);
            if (verbose) {
              console.log('      react 归一化树:');
              console.log(indent(formatTree(reactTree), '        '));
              console.log('      vue 归一化树:');
              console.log(indent(formatTree(vueTree), '        '));
            }
          }
        } catch (error) {
          failed++;
          componentFailed++;
          console.log(`    ❌ ${fixture?.name ?? '(unnamed)'} — 渲染/比较异常: ${error.message}`);
        }
      }
      if (componentFailed === 0) componentsPassed++;
      console.log('');
    }
  } finally {
    await vite.close();
  }

  console.log('──────────────────────────────────────────────');
  console.log(
    `结果: fixtures ✅ ${passed} / ❌ ${failed} · 组件 ${componentsPassed}/${components.length} 通过`,
  );
  if (failed > 0) {
    process.exitCode = 1;
  }
}

/** 给「官方内联属性 vs 我们 CSS 变量」这类 ADR-4 间接差异给出可操作提示。 */
function describeDiffHint(diff) {
  if (!diff || diff.kind !== 'attribute' || !diff.path.endsWith('@style')) return null;
  const expected = String(diff.expected ?? '');
  const actual = String(diff.actual ?? '');
  if (expected.includes('--custom-') !== actual.includes('--custom-')) {
    return (
      'hint: 一侧是内联 CSS 属性、另一侧是自定义属性（ADR-4 的 CSS 变量间接）。' +
      '请确认组件是否应镜像官方内联声明，或在 docs/parity/<Name>.md 登记该偏差。'
    );
  }
  return null;
}

function indent(text, prefix) {
  return String(text)
    .split('\n')
    .map(line => `${prefix}${line}`)
    .join('\n');
}

main().catch(error => {
  console.error(`❌ parity:dom 失败: ${error?.stack ?? error}`);
  process.exitCode = 2;
});
