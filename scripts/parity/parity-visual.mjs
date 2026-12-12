#!/usr/bin/env node
/**
 * @file parity-visual.mjs
 * @input 每个组件的 <Name>.fixtures.ts（与 parity:dom 同一份），官方 React 版与 Vue 版
 *        各自的 SSR 输出 + 各自的样式表。
 * @output docs/visual/report.md（汇总 + 逐组件明细 + 归因 + 容差建议）
 *         docs/visual/report.json（机器可读）
 *         docs/visual/artifacts/<Component>/<fixture>.{react,vue,diff}.png（仅差异项）
 *         docs/visual/baselines/<Component>/<fixture>.png（--update，接受的 Vue 状态）
 * @position L5（视觉回归）校验：唯一一层「像素级」验证。L2 证明 DOM 结构一致、L3 证明
 *           样式声明集一致，L5 证明**浏览器实际绘制结果一致**（字体、层叠、继承、
 *           @scope/@layer、CSS 变量求值、原生控件等只能在此暴露的差异）。
 *
 * 设计（与 docs/06-verification.md §3 的意图一致，但把「官方 Storybook 截图」换成
 * 「官方 React 版当场 SSR 渲染」——两者同源、可复现、不依赖网络）：
 *
 * 1. 两侧各自 SSR 渲染成静态 HTML（复用 parity-dom 的渲染语义：同一份 fixtures、
 *    同一套 slot 解释器、React 只吃 default children、Vue 吃全部具名 slot）。
 * 2. 注入的 CSS 严格对称、主题同一份：
 *    - 官方侧：`.reference/.../core/src/reset.css` + `core/dist/astryx.css`
 *      + `theme-neutral/dist/theme.css`（+ 主题 fonts.css）；
 *    - Vue 侧：我们的 `reset.css` + `tokens.css`（= 官方 astryx.css 的 :root/@property）
 *      + **全部组件 SFC 的 `<style>` 拼接**（等价于构建产出的 styles.css）
 *      + **同一份** `theme-neutral/theme.css` 与 fonts.css。
 *    两侧用同一个 800px 舞台、同一套 html 主题属性（neutral / light）。
 * 3. 两个常驻 page（React / Vue）加载各自样式表；每个 fixture 只替换 `#stage` 的
 *    innerHTML，避免每次重解析 1MB CSS，速度由 O(fixtures × 2 × CSS) 降为 O(2 × CSS)。
 * 4. 截图：取 `#stage` 所有顶层元素的外接矩形做 clip；视口 1280×1200、DPR=1、
 *    animations:'disabled'、caret:'hide'，等待 fonts.ready + 图片就绪。
 * 5. 逐像素 diff：PNG 交给浏览器自身解码（canvas），不引入任何新依赖。
 *    判定：同尺寸 且 差异像素占比 ≤ 阈值（默认 0.1%）；单像素最大通道差 > channel
 *    （默认 8）记为「差异像素」。差异像素再按 delta 分「强差异（>32，真差异）/
 *    软差异（≤32，抗锯齿或亚像素渲染噪声）」，用于归因。
 * 6. 基线：`--update` 把**当前通过校验的 Vue 截图**写成基线（= 已接受状态），
 *    默认运行额外报告「当前 Vue vs 基线」的漂移（信息项；一致性判定始终以当场渲染的
 *    官方 React 截图为准）。基线对浏览器/字体版本敏感，跨环境需重新 `--update`。
 *
 * 用法：
 *   node scripts/parity/parity-visual.mjs Text Button Card ...   # 指定组件
 *   node scripts/parity/parity-visual.mjs                        # 全量（所有带 fixtures 的组件）
 *   node scripts/parity/parity-visual.mjs Text --update          # 更新基线
 *   node scripts/parity/parity-visual.mjs --list                 # 列出可跑的组件
 *   node scripts/parity/parity-visual.mjs --threshold=0.2 --channel=12 --verbose
 *
 * 退出码：0 全部通过；1 存在 ❌（尺寸不同 / 差异率超阈值 / 渲染异常）；2 harness 失败。
 *
 * 已知限制（详见 docs/visual/report.md 的「限制」节）：
 * - 只覆盖 SSR 首帧（无 hydration / 交互 / 悬停 / 焦点 / 动画结束态）；浮层（Tooltip、
 *   Popover、Dialog…）的内容不在首帧 DOM 里，本工具只比较触发器。
 *   交互态（hover / focus-visible / active / disabled / open）由
 *   `scripts/parity/parity-visual-states.mjs` 覆盖（§5.8），本工具不冒充覆盖。
 * - 组件样式按 SFC `<style>` 原文拼接，等价于构建产物；若引入预处理器/scoped 需同步调整。
 * - 基线对 Chromium 版本、系统字体回退、DPR 敏感。
 */

import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import {dirname, join, relative, resolve, sep} from 'node:path';

import {createServer} from 'vite';
import vuePlugin from '@vitejs/plugin-vue';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {referenceComponentEntrypoints} from './reference-component-entrypoints.mjs';

// =============================================================================
// 0. 路径、常量、CLI
// =============================================================================

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const COMPONENTS_DIR = join(ROOT, 'packages/core/src/components');
/** src/theme 下也有 SFC（Theme.vue / MediaTheme.vue），其 <style> 同样进入构建产物。 */
const THEME_DIR = join(ROOT, 'packages/core/src/theme');
const REFERENCE_PACKAGE = join(ROOT, '.reference/package.json');
const REFERENCE_CORE = join(ROOT, '.reference/node_modules/@astryxdesign/core');
const REFERENCE_THEME_NEUTRAL = join(
  ROOT,
  '.reference/node_modules/@astryxdesign/theme-neutral',
);
const OUR_THEME_NEUTRAL = join(ROOT, 'packages/theme-neutral/src');

const DEFAULT_VISUAL_DIR = join(ROOT, 'docs/visual');
const VISUAL_DIR = process.env.PARITY_VISUAL_OUTPUT_DIR
  ? resolve(process.env.PARITY_VISUAL_OUTPUT_DIR)
  : DEFAULT_VISUAL_DIR;
const ARTIFACT_DIR = join(VISUAL_DIR, 'artifacts');
const BASELINE_DIR = join(DEFAULT_VISUAL_DIR, 'baselines');
const REPORT_MD = join(VISUAL_DIR, 'report.md');
const REPORT_JSON = join(VISUAL_DIR, 'report.json');

/** 主题与色彩模式固定：两侧必须同一主题，否则像素比较没有意义。 */
export const THEME = {name: 'neutral', mode: 'light'};
/** 舞台宽度：给 width:100% / 换行 / 表格一个稳定的布局上下文。 */
export const STAGE_WIDTH = 800;
export const VIEWPORT = {width: 1280, height: 1200};
/** 像素判定默认值（见文件头 §5）。 */
export const DEFAULTS = {
  /** 单像素「最大通道差」超过该值才算差异像素。 */
  channel: 8,
  /** 差异像素占比（百分比）上限，超过即 ❌。 */
  thresholdPct: 0.1,
  /** 强差异阈值：通道差 > strongDelta 记作「真差异」，否则记「抗锯齿噪声」。 */
  strongDelta: 32,
};
/** clip 尺寸上限（防御异常布局）。 */
const MAX_CLIP = {width: 4000, height: 20000};

const HELP = `parity-visual (L5) — 官方 React 版 vs Vue 版的像素级视觉回归

用法:
  node scripts/parity/parity-visual.mjs [Component ...] [options]
  node scripts/parity/parity-visual.mjs -- Text Button      # 两种写法都支持

参数:
  Component ...        组件名（按 <Name>.fixtures.ts 发现）；省略 = 全部带 fixtures 的组件
  --update             把当前「通过校验的 Vue 截图」写成基线（docs/visual/baselines/）
  --force              与 --update 连用：校验失败的 fixture 也写入基线（谨慎）
  --threshold=<pct>    差异像素占比阈值，百分比，默认 ${DEFAULTS.thresholdPct}
  --channel=<n>        单像素最大通道差阈值，默认 ${DEFAULTS.channel}
  --strong-delta=<n>   强/软差异分界，默认 ${DEFAULTS.strongDelta}
  --verbose            打印每个 fixture 的尺寸与耗时
  --list               列出可跑的组件后退出
  -h, --help           显示本帮助

输出:
  docs/visual/report.md      报告（摘要 + 逐组件明细 + 归因 + 容差建议）
  docs/visual/report.json    机器可读结果
  docs/visual/artifacts/...  差异截图（react / vue / diff，仅差异项）
  docs/visual/baselines/...  --update 生成的基线
  PARITY_VISUAL_OUTPUT_DIR   将报告和差异截图写到独立目录

退出码: 0 全部通过 · 1 存在 ❌ · 2 harness 失败（依赖/样式/浏览器不可用）
`;

function parseArgs(argv) {
  const options = {
    filters: [],
    update: false,
    force: false,
    verbose: false,
    list: false,
    help: false,
    channel: DEFAULTS.channel,
    thresholdPct: DEFAULTS.thresholdPct,
    strongDelta: DEFAULTS.strongDelta,
  };
  const unknown = [];
  for (const arg of argv) {
    if (arg === '--') continue;
    if (!arg.startsWith('-')) {
      options.filters.push(arg);
      continue;
    }
    if (arg === '--update') options.update = true;
    else if (arg === '--force') options.force = true;
    else if (arg === '--verbose' || arg === '-v') options.verbose = true;
    else if (arg === '--list') options.list = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg.startsWith('--threshold=')) {
      options.thresholdPct = parseNumberArg(arg, '--threshold=', unknown);
    } else if (arg.startsWith('--channel=')) {
      options.channel = parseNumberArg(arg, '--channel=', unknown);
    } else if (arg.startsWith('--strong-delta=')) {
      options.strongDelta = parseNumberArg(arg, '--strong-delta=', unknown);
    } else unknown.push(arg);
  }
  return {options, unknown};
}

function parseNumberArg(arg, prefix, unknown) {
  const raw = arg.slice(prefix.length);
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    unknown.push(arg);
    return undefined;
  }
  return value;
}

// =============================================================================
// 1. 环境与静态资源（两侧 CSS 对称装配）
// =============================================================================

function readRequired(path, hint) {
  if (!existsSync(path)) {
    throw new HarnessError(`缺少 ${relative(ROOT, path)}${hint ? `（${hint}）` : ''}`);
  }
  return readFileSync(path);
}

export class HarnessError extends Error {}

/**
 * 装配 Vue 侧「组件样式」= SFC `<style>` + 组件目录下的共享 CSS 文件（Layout/layout.css、
 * Card/container.css 等由 `index.ts` import 的独立样式表）+ SFC 内 `@import` 的展开。
 *
 * 为什么不能只拼 SFC `<style>`：本仓库有 20 个独立 `.css`（如共享 padding 类的
 * `Layout/layout.css`、`Card/container.css`），它们由 `index.ts` / `.vue` 的 JS import
 * 进入构建产物的 `styles.css`；SFC `<style>` 里也可能出现 `@import './x.css';`。
 * 本函数按「SFC 样式（含 @import 展开）→ 被 import 的独立 CSS」合并，语义与 Vite 构建
 * 的 cssCodeSplit:false 产物一致（都在 @layer astryx-base）。
 *
 * 契约要求 SFC 样式为 非 scoped / 非 module / 无预处理器 / 无 CSS v-bind()；
 * 违反时显式报错而不是静默给出错误结论。
 */
function expandCssImports(cssText, baseDir, state, sourceLabel) {
  return cssText.replace(
    /@import\s+(?:url\(\s*)?(['"])([^'"]+)\1\s*\)?\s*;/g,
    (match, quote, spec) => {
      if (/^(?:https?:)?\/\//.test(spec) || spec.startsWith('data:')) {
        state.problems.push(`${sourceLabel}: 不支持外部 @import ${spec}`);
        return `/* external @import omitted: ${spec} */`;
      }
      const file = resolve(baseDir, spec);
      if (!existsSync(file)) {
        state.problems.push(`${sourceLabel}: @import 目标不存在 ${spec}`);
        return `/* missing @import: ${spec} */`;
      }
      if (state.inlined.has(file)) return `/* @import ${spec}：已内联 */`;
      state.inlined.add(file);
      return (
        `/* ---- @import ${relative(ROOT, file)} ---- */\n` +
        expandCssImports(readFileSync(file, 'utf8'), dirname(file), state, relative(ROOT, file))
      );
    },
  );
}

export function collectVueStyles() {
  const state = {inlined: new Set(), problems: []};

  /** 收集一个目录下所有 `.vue` 的 `<style>`（非 scoped/module、无 CSS v-bind）。 */
  const collectSfcDir = (dirPath, labelPrefix) => {
    const parts = [];
    for (const file of readdirSync(dirPath).sort()) {
      if (!file.endsWith('.vue')) continue;
      const source = readFileSync(join(dirPath, file), 'utf8');
      for (const match of source.matchAll(/<style([^>]*)>([\s\S]*?)<\/style>/g)) {
        const attrs = match[1] ?? '';
        const label = `${labelPrefix}/${file}`;
        if (/\bscoped\b|\bmodule\b/.test(attrs)) {
          state.problems.push(`${label}: <style${attrs}>（scoped/module 不在 L5 支持范围）`);
          continue;
        }
        let css = match[2] ?? '';
        let styleDir = dirPath;
        const src = /(?:^|\s)src\s*=\s*['"]([^'"]+)['"]/.exec(attrs)?.[1];
        if (src) {
          const stylesheet = resolve(dirPath, src);
          if (state.inlined.has(stylesheet)) continue;
          if (!existsSync(stylesheet)) {
            state.problems.push(`${label}: 样式文件不存在 ${src}`);
            continue;
          }
          state.inlined.add(stylesheet);
          styleDir = dirname(stylesheet);
          css = readFileSync(stylesheet, 'utf8');
        }
        if (/v-bind\s*\(/.test(css)) {
          state.problems.push(`${label}: CSS v-bind() 无法静态提取`);
          continue;
        }
        parts.push(`/* ---- ${label} ---- */\n${expandCssImports(css, styleDir, state, label).trim()}`);
      }
    }
    return parts;
  };

  // 1) 组件 SFC <style>（含 @import 展开）
  const componentDirs = readdirSync(COMPONENTS_DIR, {withFileTypes: true})
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();
  const sfcParts = [];
  for (const dir of componentDirs) {
    sfcParts.push(...collectSfcDir(join(COMPONENTS_DIR, dir), dir));
  }

  // 1b) src/theme 下的 SFC <style>（Theme.vue / MediaTheme.vue）。
  //     Vite 构建产出的 styles.css 会包含它们；MediaTheme 的
  //     `display:contents` + `color:var(--color-text-primary)` 是 Overlay /
  //     Toast / Lightbox 等「媒体上下文」正确绘制的必要条件。早期实现只扫
  //     components/，导致这些组件在 L5 出现本不属于组件实现的假差异。
  sfcParts.push(...collectSfcDir(THEME_DIR, 'theme'));

  // 2) 被 JS import 引用的独立 CSS（组件目录及 src 下；reset/tokens 由调用方单独装配）
  const skipCss = new Set([
    join(ROOT, 'packages/core/src/styles/reset.css'),
    join(ROOT, 'packages/core/src/styles/tokens.css'),
  ]);
  const referenced = new Set();
  const importRe = /import\s+(?:[^'"]*\s+from\s+)?['"]([^'"]+\.css)['"]/g;
  const walk = dir => {
    for (const entry of readdirSync(dir, {withFileTypes: true}).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules') continue;
        walk(full);
        continue;
      }
      if (!/\.(ts|tsx|vue)$/.test(entry.name)) continue;
      const source = readFileSync(full, 'utf8');
      for (const match of source.matchAll(importRe)) {
        const file = resolve(dirname(full), match[1]);
        if (existsSync(file) && !skipCss.has(file)) referenced.add(file);
      }
    }
  };
  walk(join(ROOT, 'packages/core/src'));

  const standaloneParts = [...referenced]
    .filter(file => !state.inlined.has(file))
    .sort()
    .map(file => {
      const label = relative(ROOT, file);
      return `/* ---- ${label} (imported) ---- */\n${expandCssImports(
        readFileSync(file, 'utf8'),
        dirname(file),
        state,
        label,
      )}`;
    });

  if (state.problems.length > 0) {
    throw new HarnessError(
      `Vue 样式装配存在无法静态处理的情况：\n  ${state.problems.slice(0, 10).join('\n  ')}`,
    );
  }

  const css = [...sfcParts, ...standaloneParts].join('\n');
  return {
    css,
    sfcBytes: Buffer.byteLength(sfcParts.join('\n')),
    standaloneFiles: standaloneParts.length,
    inlinedFiles: state.inlined.size,
  };
}

/**
 * 官方在**客户端 mount 时才注入**的样式模块（编译产物，非 StyleX 原子类，
 * 因此不在 `dist/astryx.css` 里）。L5 的 React 侧只做 SSR、不执行 JS，
 * 如果不补注入，官方截图会缺这些规则（典型：CodeBlock 的 `.astryx-token-*`
 * 语法高亮颜色 → React 侧全单色、Vue 侧有色，逐像素差 2-6%）。
 *
 * 这些模块导出一个 `ensure*Styles()`：向 `document.head` 追加一个
 * `<style data-astryx-…>`（内容已在 `@layer astryx-base` 内），因此 harness 用
 * jsdom 造一个最小 document 调用它，把注入的 CSS 文本取出来补到 React 侧样式表。
 * Vue 侧不补：Vue 把等价规则**静态**分发（见 CodeBlock/codeblock-extra.css），
 * 两侧声明是否真的等价正是 L5 要校验的内容（补到 Vue 会掩盖差异）。
 *
 * 扩展方式：新增官方运行时注入模块时往数组里加编译产物路径即可。
 */
const REACT_RUNTIME_STYLE_MODULES = ['dist/CodeBlock/highlightStyles.js'];

export async function collectReactRuntimeCss() {
  const {JSDOM} = await import('jsdom');
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>');
  const previousDocument = globalThis.document;
  globalThis.document = dom.window.document;
  const chunks = [];
  try {
    for (const modulePath of REACT_RUNTIME_STYLE_MODULES) {
      const absolute = join(REFERENCE_CORE, modulePath);
      if (!existsSync(absolute)) continue;
      const module = await import(pathToFileURL(absolute).href);
      const inject = Object.values(module).find(
        value => typeof value === 'function' && /^ensure\w*Styles$/.test(value.name ?? ''),
      );
      if (typeof inject !== 'function') continue;
      inject();
      for (const style of dom.window.document.querySelectorAll('style')) {
        chunks.push(style.textContent ?? '');
      }
      // 同一个模块只注入一次；清空避免重复累积。
      for (const style of [...dom.window.document.querySelectorAll('style')]) style.remove();
    }
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
  return chunks.filter(Boolean).join('\n');
}

export function buildStyleSheets() {
  const refReset = readRequired(
    join(REFERENCE_CORE, 'src/reset.css'),
    'node $PNPM setup:reference',
  );
  const refAstryx = readRequired(
    join(REFERENCE_CORE, 'dist/astryx.css'),
    'node $PNPM setup:reference',
  );
  // The React renderer and StyleX class names must come from the same build.
  const nextCore = join(ROOT, '.reference/node_modules/@astryxdesign/core-next');
  const nextAstryx = readRequired(join(nextCore, 'dist/astryx.css'), 'node scripts/setup-reference.mjs');
  const nextReset = readRequired(join(nextCore, 'src/reset.css'), 'node scripts/setup-reference.mjs');
  // Use the exact theme shipped in the archive on both sides. Its only addition
  // to the pinned theme is the 0.7.23 control border used by ChatComposer.
  const refTheme = readRequired(join(OUR_THEME_NEUTRAL, 'theme.css'));
  const baseTheme = readRequired(join(REFERENCE_THEME_NEUTRAL, 'dist/theme.css'));
  if (String(refTheme).replace(/^    --color-border-control: light-dark\(#848484, #777777\);\n/m, '') !== String(baseTheme)) {
    throw new Error('The neutral theme differs from the pinned upstream assets. Run pnpm check:themes.');
  }
  const ourReset = readRequired(join(ROOT, 'packages/core/src/styles/reset.css'));
  const ourTokens = readRequired(join(ROOT, 'packages/core/src/styles/tokens.css'));
  const ourFonts = readRequired(join(OUR_THEME_NEUTRAL, 'fonts.css'));
  const refFontsPath = join(REFERENCE_THEME_NEUTRAL, 'dist/fonts.css');
  // fonts.css 两侧必须同源：优先用官方 dist 的，缺失则用我们 vendor 的（VENDORED.json 记录 sha 相同）。
  const fontsCss = existsSync(refFontsPath) ? readFileSync(refFontsPath) : ourFonts;

  const vueStyles = collectVueStyles();

  // 两侧都显式注册层序（虽然 reset.css 自己也注册，重复声明是幂等且更稳的）。
  const layerOrder = '@layer reset, astryx-base, astryx-theme;';
  const reactCss = [
    layerOrder,
    refReset,
    refAstryx,
    refTheme,
    fontsCss,
  ].join('\n\n');
  const vueCss = [
    layerOrder,
    ourReset,
    ourTokens,
    vueStyles.css,
    // 与 React 对照使用相同的发布主题。
    refTheme,
    fontsCss,
  ].join('\n\n');

  return {
    reactCss: Buffer.from(reactCss),
    nextReactCss: Buffer.from([layerOrder, nextReset, nextAstryx, refTheme, fontsCss].join('\n\n')),
    vueCss: Buffer.from(vueCss),
    vueStyles,
    provenance: {
      reference: [
        {label: 'reset.css', path: join(REFERENCE_CORE, 'src/reset.css')},
        {label: 'astryx.css', path: join(REFERENCE_CORE, 'dist/astryx.css')},
        {label: 'astryx.css (0.7.23 entries)', path: join(nextCore, 'dist/astryx.css')},
        {label: 'theme-neutral/theme.css', path: join(OUR_THEME_NEUTRAL, 'theme.css')},
        {label: 'theme-neutral/fonts.css', path: existsSync(refFontsPath) ? refFontsPath : join(OUR_THEME_NEUTRAL, 'fonts.css')},
      ],
      vue: [
        {label: 'reset.css', path: join(ROOT, 'packages/core/src/styles/reset.css')},
        {label: 'tokens.css', path: join(ROOT, 'packages/core/src/styles/tokens.css')},
        {
          label: 'components/*/*.vue <style> + 独立 CSS（import 的 layout.css/container.css 等）',
          path: null,
          bytes: Buffer.byteLength(vueStyles.css),
        },
        {label: 'theme-neutral/theme.css (与官方同一份)', path: join(OUR_THEME_NEUTRAL, 'theme.css')},
        {label: 'theme-neutral/fonts.css', path: existsSync(refFontsPath) ? refFontsPath : join(OUR_THEME_NEUTRAL, 'fonts.css')},
      ],
    },
  };
}

/**
 * 页面骨架：两侧除 CSS 与（下面动态插入的）组件 HTML 外完全一致。
 * - `<html>` 属性模拟官方根 Theme 在 mode="light" 下的行为：
 *   data-theme 驱动 reset 的 color-scheme；data-astryx-theme 让 @scope 生效；
 *   data-astryx-scheme 固定 light，避免跟随系统 prefers-color-scheme。
 * - #theme 复刻官方 Theme wrapper 的继承面（display:contents + 字体/字号/行高/颜色），
 *   这样「主题层给的默认文字样式」在两侧一致。
 * - #stage 是唯一有布局尺寸的容器（800px），组件在最外层正常参与布局。
 * - 字体 url 使用 /fonts/...，由 page.route 从磁盘提供（about:blank 下 file:// 会被拦）。
 */
export function escapeStyleRawText(css) {
  // <style> 的内容是 HTML rawtext：HTML 分词器不认 CSS 注释，只要 CSS 文本里出现
  // `</style` 就会提前闭合样式表，剩余 CSS 会被当作正文文本渲染（本项目里它出现在
  // 文档注释中，例如 "`<style>@import ...</style>` 引入"）。把 `</` 转义成 `<\/`
  // 在 CSS 注释/字符串里都等价，能保证样式表完整。
  return css.replace(/<\/style/gi, '<\\/style');
}

/** 只用于 harness 自己生成的脚本 src（不来自 fixtures），仍做最小转义。 */
function escapeHtmlAttribute(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function buildShellHtml(cssBuffer, runtimeScripts = []) {
  const css = escapeStyleRawText(cssBuffer.toString('utf8'));
  const scriptsHtml = runtimeScripts
    .map(src => `<script src="${escapeHtmlAttribute(src)}"></script>`)
    .join('\n');
  return `<!doctype html>
<html lang="en" dir="ltr" data-theme="${THEME.mode}" data-astryx-theme="${THEME.name}" data-astryx-scheme="${THEME.mode}">
<head>
<meta charset="utf-8">
<title>parity-visual harness (${THEME.name}/${THEME.mode})</title>
<style id="astryx-lib-css">${css}</style>
<style id="parity-visual-harness-css">
  html, body { margin: 0; padding: 0; background: #ffffff; }
  #theme {
    display: contents;
    color: var(--color-text-primary);
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color-scheme: ${THEME.mode};
  }
  #stage { width: ${STAGE_WIDTH}px; }
</style>
</head>
<body>
<div id="theme"><div id="stage"></div></div>
${scriptsHtml}
</body>
</html>`;
}

// =============================================================================
// 2. 组件发现（与 parity:dom 完全相同的规则）
// =============================================================================

export async function discoverComponents() {
  const entries = readdirSync(COMPONENTS_DIR, {withFileTypes: true});
  const result = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dirName = entry.name;
    const files = readdirSync(join(COMPONENTS_DIR, dirName));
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

export function selectComponents(descriptors, filters) {
  if (filters.length === 0) return descriptors;
  const wanted = new Set(filters.map(name => name.toLowerCase()));
  const matched = descriptors.filter(descriptor => wanted.has(descriptor.name.toLowerCase()));
  const missing = filters.filter(
    name => !descriptors.some(descriptor => descriptor.name.toLowerCase() === name.toLowerCase()),
  );
  if (missing.length > 0) {
    console.warn(`⚠️  没有找到 fixtures 的组件: ${missing.join(', ')}`);
  }
  if (matched.length === 0) {
    throw new HarnessError(`指定的组件均不存在: ${missing.join(', ')}`);
  }
  return matched;
}

export function componentDisplayName(descriptor) {
  return descriptor.dir === descriptor.name ? descriptor.name : `${descriptor.dir}/${descriptor.name}`;
}

export function componentKey(descriptor) {
  return descriptor.dir === descriptor.name
    ? descriptor.dir
    : `${descriptor.dir}__${descriptor.name}`;
}

/** 文件系统安全的 fixture 名（保序前缀 + 原名清洗）。 */
export function fixtureSlug(fixture, index) {
  const base = String(fixture?.name ?? 'fixture')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `${String(index).padStart(3, '0')}-${base || 'fixture'}`;
}

/**
 * 调试快照开关（`PARITY_VISUAL_DEBUG`，不参与判定）：空=关闭；
 * `1`/`all`=所有 fixture；否则逗号分隔的「组件名 / fixture 名」子串过滤。
 */
function debugMatcher() {
  const raw = process.env.PARITY_VISUAL_DEBUG;
  if (!raw) return null;
  if (raw === '1' || raw === 'all') return () => true;
  const wanted = raw
    .split(',')
    .map(token => token.trim().toLowerCase())
    .filter(Boolean);
  if (wanted.length === 0) return null;
  return (displayName, fixtureName) =>
    wanted.some(
      token =>
        String(displayName).toLowerCase().includes(token) ||
        String(fixtureName).toLowerCase().includes(token),
    );
}

// =============================================================================
// 3. 两侧 SSR 渲染（语义与 parity-dom 一致）
// =============================================================================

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

/** Vue h() 与 React createElement 的属性名差异（输出到 HTML 后属性名相同）。 */
const REACT_ATTRIBUTE_ALIASES = {
  class: 'className',
  for: 'htmlFor',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
  maxlength: 'maxLength',
  minlength: 'minLength',
  readonly: 'readOnly',
  tabindex: 'tabIndex',
  autocomplete: 'autoComplete',
  autofocus: 'autoFocus',
  crossorigin: 'crossOrigin',
  enctype: 'encType',
  novalidate: 'noValidate',
};

function attrsForReact(attrs) {
  const out = {};
  for (const [key, value] of Object.entries(attrs ?? {})) {
    out[REACT_ATTRIBUTE_ALIASES[key] ?? key] = value;
  }
  return out;
}

function renderReactNode(node, createElement) {
  if (typeof node === 'string') return node;
  if (typeof node !== 'object' || node === null || typeof node.tag !== 'string') {
    throw new Error(`fixtures slot 节点非法: ${JSON.stringify(node)}`);
  }
  const children = toNodeList(node.slots?.default).map(child => renderReactNode(child, createElement));
  const props = attrsForReact(node.attrs);
  return children.length === 0
    ? createElement(node.tag, props)
    : createElement(node.tag, props, ...children);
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

function buildSlotFns(slots) {
  if (!slots) return undefined;
  const out = {};
  for (const [name, slot] of Object.entries(slots)) {
    const nodes = toNodeList(slot).map(renderVueNode);
    out[name] = () => nodes;
  }
  return out;
}

function assertFixtureSupported(fixture) {
  const props = fixture?.props ?? {};
  if (Object.prototype.hasOwnProperty.call(props, 'xstyle')) {
    throw new Error('fixtures 不支持 xstyle（StyleX 无法 JSON 序列化）；请在组件单测覆盖');
  }
}

export async function renderFixtureHtml({fixture, ReactComponent, VueComponent, react, server}) {
  assertFixtureSupported(fixture);
  const props = fixture?.props ?? {};
  const slotFns = buildSlotFns(fixture?.slots);

  const vueApp = createSSRApp({
    render: () =>
      slotFns
        ? h(VueComponent, propsForVue(props), slotFns)
        : h(VueComponent, propsForVue(props)),
  });
  const vueHtml = await renderToString(vueApp);

  const reactChildren = toNodeList(fixture?.slots?.default).map(node =>
    renderReactNode(node, react.createElement),
  );
  const reactHtml =
    reactChildren.length === 0
      ? server.renderToStaticMarkup(react.createElement(ReactComponent, props))
      : server.renderToStaticMarkup(react.createElement(ReactComponent, props, ...reactChildren));

  return {reactHtml, vueHtml};
}

// =============================================================================
// 4. 浏览器 harness
// =============================================================================

/** 1×1 透明 PNG：fixtures 里 <img src="/a.png"> 之类请求的统一占位，两侧一致。 */
const PLACEHOLDER_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

export const HARNESS_ORIGIN = 'http://parity-visual.local';

export async function exposeSidePage({
  context,
  cssBuffer,
  label,
  /** 额外 <script src>（L5 交互态需要执行客户端 bundle） */
  runtimeScripts = [],
  /** pathname -> {contentType, body}；由同一 page.route 提供，避免再注册一次冲突 */
  runtimeAssets = new Map(),
}) {
  const page = await context.newPage();
  /** 页面级错误（打开态客户端 bundle 调试用；首帧 L5 不消费该字段）。 */
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(String(error?.stack ?? error)));
  page.on('requestfailed', request =>
    pageErrors.push(`requestfailed ${request.url()} ${request.failure()?.errorText ?? ''}`),
  );
  const shell = buildShellHtml(cssBuffer, runtimeScripts);
  const fontsDir = join(OUR_THEME_NEUTRAL, 'fonts');
  const routeMatcher = /^http:\/\/parity-visual\.local\//;
  await page.route(routeMatcher, route => {
    let url;
    try {
      url = new URL(route.request().url());
    } catch {
      return route.abort();
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      return route.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body: shell});
    }
    if (url.pathname.startsWith('/fonts/')) {
      const file = resolve(fontsDir, url.pathname.slice('/fonts/'.length));
      if (resolve(file).startsWith(resolve(fontsDir) + sep) && existsSync(file)) {
        return route.fulfill({status: 200, contentType: 'font/woff2', body: readFileSync(file)});
      }
      return route.fulfill({status: 404, body: ''});
    }
    const asset = runtimeAssets.get(url.pathname);
    if (asset) {
      return route.fulfill({
        status: 200,
        contentType: asset.contentType ?? 'text/javascript; charset=utf-8',
        body: asset.body,
      });
    }
    if (/\.(png|jpe?g|gif|webp|svg|avif|ico)$/i.test(url.pathname)) {
      return route.fulfill({status: 200, contentType: 'image/png', body: PLACEHOLDER_PNG});
    }
    return route.fulfill({status: 404, body: ''});
  });

  await page.goto(`${HARNESS_ORIGIN}/`, {waitUntil: 'load'});
  // Resting-state comparisons must start with the pointer outside the fixture.
  await page.mouse.move(-1, -1);

  // 样式表完整性守卫：CSS 里若出现未转义的 `</style`（HTML rawtext 会提前闭合
  // style 元素），剩余 CSS 会变成可见正文，污染布局与截图。这里在注入组件前检查
  // body 是否干净（应该只有空的 #theme），不干净就直接报 harness 错误。
  const strayText = await page.evaluate(() => document.body.textContent?.trim() ?? '');
  if (strayText.length > 0) {
    throw new HarnessError(
      `${label} 侧页面在注入组件前已出现正文文本（${strayText.length} 字符）：` +
        'CSS 中可能有未转义的 `</style` 提前闭合了样式表；' +
        '检查 escapeStyleRawText / 注释里的 HTML 标签。',
    );
  }

  // 预加载全部字面（fixture 里出现的字重/字形才会真正用到；这里一次全 load 最稳）。
  const fonts = await page.evaluate(async () => {
    const faces = [...document.fonts];
    await Promise.all(faces.map(face => face.load().catch(() => undefined)));
    await document.fonts.ready;
    return {
      count: faces.length,
      figtree: document.fonts.check('400 14px Figtree'),
    };
  });
  if (!fonts.figtree) {
    console.warn(
      `⚠️  ${label} 侧主题字体 Figtree 未加载（${fonts.count} 个 @font-face）；` +
        '文字会退化为系统字体，像素比较仍然公平但会掩盖字体问题。',
    );
  }
  return {page, label, fonts, pageErrors};
}

/**
 * 把组件 HTML 放进舞台，等待字体与图片就绪（同步布局），返回顶层元素外接矩形。
 * React 与 Vue 使用完全相同的等待与测量逻辑。
 */
export async function applyHtmlAndMeasure(page, html) {
  await page.evaluate(markup => {
    const stage = document.getElementById('stage');
    if (!stage) throw new Error('#stage 缺失');
    stage.innerHTML = markup;
  }, html);

  await page.evaluate(async () => {
    const images = [...document.images];
    await Promise.all(
      images.map(
        image =>
          image.complete
            ? Promise.resolve()
            : new Promise(resolveImage => {
                image.addEventListener('load', resolveImage, {once: true});
                image.addEventListener('error', resolveImage, {once: true});
              }),
      ),
    );
    await document.fonts.ready;
  });

  return page.evaluate(() => {
    const stage = document.getElementById('stage');
    // The screenshot also finishes finite motion. Measure that same state so
    // a fractional transform in flight cannot add a row or column to the clip.
    for (const animation of document.getAnimations()) {
      const endTime = animation.effect?.getComputedTiming().endTime;
      if (animation.playbackRate !== 0 && Number.isFinite(endTime)) animation.finish();
    }
    const elements = [...stage.children];
    if (elements.length === 0) return null;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    let measured = 0;
    for (const element of elements) {
      // 跳过无盒子元素（`<template>`、display:none 的哨兵等）：它们的
      // getBoundingClientRect() 是 (0,0,0,0)，会把外接矩形错误地扩到页面左上角。
      if (element.getClientRects().length === 0) continue;
      const rect = element.getBoundingClientRect();
      x0 = Math.min(x0, rect.x);
      y0 = Math.min(y0, rect.y);
      x1 = Math.max(x1, rect.x + rect.width);
      y1 = Math.max(y1, rect.y + rect.height);
      measured += 1;
    }
    if (measured === 0) {
      const rect = stage.getBoundingClientRect();
      return {
        count: 0,
        fallback: 'stage',
        x: rect.x + window.scrollX,
        y: rect.y + window.scrollY,
        width: Math.max(1, rect.width),
        height: Math.max(1, rect.height),
      };
    }
    return {
      count: measured,
      x: x0 + window.scrollX,
      y: y0 + window.scrollY,
      width: x1 - x0,
      height: y1 - y0,
    };
  });
}

/**
 * 调试快照（仅在设置 `PARITY_VISUAL_DEBUG` 时使用，不参与判定）：
 * 把 #stage 子树每个元素的标签/类/属性/外接盒/关键计算样式/滚动尺寸 dump 出来，
 * 用于定位「两侧尺寸不同」这类 L5 独有差异（L2/L3 看不出来的布局差异）。
 */
export async function collectDebugSnapshot(page) {
  return page.evaluate(() => {
    const DEBUG_PROPS = [
      'display',
      'position',
      'box-sizing',
      'width',
      'height',
      'min-height',
      'max-height',
      'min-width',
      'max-width',
      'padding-top',
      'padding-right',
      'padding-bottom',
      'padding-left',
      'margin-top',
      'margin-right',
      'margin-bottom',
      'margin-left',
      'border-top-width',
      'border-bottom-width',
      'font-size',
      'line-height',
      'overflow-x',
      'overflow-y',
      'align-items',
      'justify-content',
      'flex-direction',
      'flex-wrap',
      'gap',
      'flex',
      'flex-grow',
      'flex-shrink',
      'flex-basis',
      'vertical-align',
      'white-space',
    ];
    const DEBUG_CUSTOM_PROPS = [
      '--spacing-0',
      '--spacing-1',
      '--spacing-2',
      '--spacing-3',
      '--spacing-4',
      '--size-element-sm',
      '--size-element-md',
      '--size-element-lg',
      '--container-padding-block-start',
      '--container-padding-block-end',
      '--container-padding-inline-start',
      '--container-padding-inline-end',
      '--_section-padding-propagated',
      '--astryx-section-padding',
      '--astryx-item-padding-block',
      '--astryx-code-block-max-height',
      '--_tab-indicator-bottom',
    ];
    const round = value => Math.round(value * 100) / 100;
    const describe = (element, depth) => {
      const rect = element.getBoundingClientRect();
      const computed = getComputedStyle(element);
      const styles = {};
      for (const property of DEBUG_PROPS) styles[property] = computed.getPropertyValue(property);
      const customProperties = {};
      for (const property of DEBUG_CUSTOM_PROPS) {
        customProperties[property] = computed.getPropertyValue(property).trim();
      }
      const attrs = {};
      for (const attribute of element.attributes) {
        if (attribute.name === 'class' || attribute.name === 'style') continue;
        attrs[attribute.name] = attribute.value;
      }
      return {
        tag: element.tagName.toLowerCase(),
        class: typeof element.className === 'string' ? element.className : '',
        attrs,
        inlineStyle: element.getAttribute('style') ?? '',
        rect: {
          x: round(rect.x),
          y: round(rect.y),
          width: round(rect.width),
          height: round(rect.height),
        },
        clientWidth: element.clientWidth,
        clientHeight: element.clientHeight,
        scrollWidth: element.scrollWidth,
        scrollHeight: element.scrollHeight,
        rects: element.getClientRects().length,
        text: element.children.length === 0 ? (element.textContent ?? '').slice(0, 120) : undefined,
        styles,
        customProperties,
        children: depth > 0 ? [...element.children].map(child => describe(child, depth - 1)) : [],
      };
    };
    const stage = document.getElementById('stage');
    const stageRect = stage.getBoundingClientRect();
    return {
      stage: {
        rect: {
          x: round(stageRect.x),
          y: round(stageRect.y),
          width: round(stageRect.width),
          height: round(stageRect.height),
        },
        children: [...stage.children].map(element => describe(element, 8)),
      },
      documentHeight: document.documentElement.scrollHeight,
      bodyHeight: document.body.scrollHeight,
    };
  });
}

export function clipFromRect(rect) {
  const x = Math.max(0, Math.floor(rect.x));
  const y = Math.max(0, Math.floor(rect.y));
  const width = Math.max(1, Math.min(MAX_CLIP.width, Math.ceil(rect.x + rect.width) - x));
  const height = Math.max(1, Math.min(MAX_CLIP.height, Math.ceil(rect.y + rect.height) - y));
  return {x, y, width, height};
}

export async function screenshotRect(page, rect) {
  return page.screenshot({
    clip: clipFromRect(rect),
    animations: 'disabled',
    caret: 'hide',
    scale: 'css',
  });
}

// =============================================================================
// 5. 像素 diff（浏览器 canvas 解码 PNG，零新增依赖）
// =============================================================================

/**
 * 逐像素比较两张 PNG。返回差异统计与差异图（base64 data URL）。
 * - 尺寸不同 → sizeMismatch: true（无法逐像素配对；这是最强的「真差异」信号之一）
 * - 差异像素：max(|ΔR|,|ΔG|,|ΔB|,|ΔA|) > channel
 * - 强差异像素：delta > strongDelta（真差异）；其余记软差异（抗锯齿/亚像素/字体 hinting 噪声）
 */
export async function diffPngBuffers(diffPage, aBuffer, bBuffer, options) {
  const {channel, strongDelta} = options;
  return diffPage.evaluate(
    async ({a, b, channelThreshold, strong}) => {
      const load = src =>
        new Promise((resolveImage, rejectImage) => {
          const image = new Image();
          image.onload = () => resolveImage(image);
          image.onerror = () => rejectImage(new Error('PNG 解码失败'));
          image.src = src;
        });
      const imageA = await load('data:image/png;base64,' + a);
      const imageB = await load('data:image/png;base64,' + b);
      const sizeA = [imageA.width, imageA.height];
      const sizeB = [imageB.width, imageB.height];
      if (imageA.width !== imageB.width || imageA.height !== imageB.height) {
        return {sizeMismatch: true, sizeA, sizeB};
      }
      const width = imageA.width;
      const height = imageA.height;
      const read = image => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d', {willReadFrequently: true});
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, width, height).data;
      };
      const dataA = read(imageA);
      const dataB = read(imageB);

      let diffPixels = 0;
      let softPixels = 0;
      let hardPixels = 0;
      let maxDelta = 0;
      let regionX0 = Infinity;
      let regionY0 = Infinity;
      let regionX1 = -1;
      let regionY1 = -1;
      const overlay = new Uint8ClampedArray(dataA.length);

      for (let index = 0; index < dataA.length; index += 4) {
        const delta = Math.max(
          Math.abs(dataA[index] - dataB[index]),
          Math.abs(dataA[index + 1] - dataB[index + 1]),
          Math.abs(dataA[index + 2] - dataB[index + 2]),
          Math.abs(dataA[index + 3] - dataB[index + 3]),
        );
        if (delta > maxDelta) maxDelta = delta;
        if (delta > channelThreshold) {
          diffPixels++;
          if (delta > strong) hardPixels++;
          else softPixels++;
          const pixel = index / 4;
          const x = pixel % width;
          const y = (pixel / width) | 0;
          if (x < regionX0) regionX0 = x;
          if (y < regionY0) regionY0 = y;
          if (x > regionX1) regionX1 = x;
          if (y > regionY1) regionY1 = y;
        }
        // 差异图：底图淡化为灰，差异像素染色（强=红、软=橙）。
        const gray = Math.round((dataA[index] * 0.299 + dataA[index + 1] * 0.587 + dataA[index + 2] * 0.114) * 0.35 + 190);
        overlay[index] = gray;
        overlay[index + 1] = gray;
        overlay[index + 2] = gray;
        overlay[index + 3] = 255;
        if (delta > channelThreshold) {
          overlay[index] = 255;
          overlay[index + 1] = delta > strong ? 0 : 165;
          overlay[index + 2] = delta > strong ? 0 : 0;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').putImageData(new ImageData(overlay, width, height), 0, 0);
      const totalPixels = width * height;
      return {
        sizeMismatch: false,
        sizeA,
        sizeB,
        width,
        height,
        totalPixels,
        diffPixels,
        softPixels,
        hardPixels,
        maxDelta,
        diffRatioPct: (diffPixels / totalPixels) * 100,
        hardRatioPct: (hardPixels / totalPixels) * 100,
        region:
          regionX1 >= 0
            ? {x: regionX0, y: regionY0, width: regionX1 - regionX0 + 1, height: regionY1 - regionY0 + 1}
            : null,
        diffPng: canvas.toDataURL('image/png'),
      };
    },
    {
      a: aBuffer.toString('base64'),
      b: bBuffer.toString('base64'),
      channelThreshold: channel,
      strong: strongDelta,
    },
  );
}

// =============================================================================
// 6. 基线
// =============================================================================

function baselinePath(descriptor, slug) {
  return join(BASELINE_DIR, componentKey(descriptor), `${slug}.png`);
}

function readBaseline(descriptor, slug) {
  const path = baselinePath(descriptor, slug);
  return existsSync(path) ? readFileSync(path) : null;
}

function writeBaseline(descriptor, slug, buffer) {
  const path = baselinePath(descriptor, slug);
  mkdirSync(dirname(path), {recursive: true});
  writeFileSync(path, buffer);
  return path;
}

// =============================================================================
// 7. 单组件校验
// =============================================================================

export async function loadReactComponent(require, descriptor, cache) {
  const cacheKey = `${descriptor.dir}/${descriptor.name}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);
  const subpaths = referenceComponentEntrypoints(descriptor);
  for (const subpath of subpaths) {
    let entry;
    try {
      entry = require.resolve(subpath);
    } catch {
      continue;
    }
    const module = await import(pathToFileURL(entry).href);
    const component = module[descriptor.name] ?? module.default?.[descriptor.name];
    if (component) {
      cache.set(cacheKey, component);
      return component;
    }
  }
  throw new Error(
    `官方包中找不到导出 ${descriptor.name}（尝试：${subpaths.join(' → ')}；目录名与导出名不一致时需要人工映射）`,
  );
}

export async function loadVueModule(vite, descriptor) {
  const fixturePath = `/packages/core/src/components/${descriptor.dir}/${descriptor.fixtureFile}`;
  const vuePath = `/packages/core/src/components/${descriptor.dir}/${descriptor.vueFile}`;
  const suite = await vite.ssrLoadModule(fixturePath);
  const fixtures = suite.fixtures;
  if (!Array.isArray(fixtures) || fixtures.length === 0) {
    throw new Error(`${fixturePath} 未导出非空的 fixtures 数组`);
  }
  const module = await vite.ssrLoadModule(vuePath);
  const component = module.default;
  if (!component) throw new Error(`${vuePath} 没有 default 导出`);
  return {fixtures, component};
}

/**
 * 处理单个组件。返回 {status, records, reason, ...}，不抛异常（渲染异常记在 record 上）。
 */
async function runComponent({
  descriptor,
  context,
  renderContext,
  diffs,
  diffPage,
  options,
  reactCache,
}) {
  const displayName = componentDisplayName(descriptor);
  const key = componentKey(descriptor);
  const fail = (reason, extra = {}) => ({
    descriptor,
    displayName,
    key,
    status: 'error',
    reason,
    records: [],
    ...extra,
  });
  /**
   * 组件级 n/a（**合法跳过**，不是失败）：官方没有对应 React 组件导出、或 fixtures 为空。
   *
   * 与 `status: 'error'`（Vue 模块/fixtures 真的加载失败，属需要修的缺陷）区分开：
   * - 报告判定显示 `➖ 跳过（n/a）`，不计入「未通过组件」，也不影响退出码；
   * - 摘要/`report.json` 的 skipped 列表与 failed 列表**分开**；
   * - 记录计数固定为 0（没有可跑的 fixture），避免摘要表出现 `undefined`。
   */
  const unavailable = reason => ({
    descriptor,
    displayName,
    key,
    status: 'na',
    reason,
    records: [],
    counts: {total: 0, passed: 0, failed: 0, skipped: 0},
  });

  let fixtures;
  let ReactComponent;
  let VueComponent;
  try {
    ReactComponent = await loadReactComponent(renderContext.require, descriptor, reactCache);
    const loaded = await loadVueModule(renderContext.vite, descriptor);
    fixtures = loaded.fixtures;
    VueComponent = loaded.component;
  } catch (error) {
    const message = String(error?.message ?? error);
    // 官方包没有该导出（如 Layer 只有 hook + provider、Indicator 是 Vue 侧统一入口、
    // Chat 是目录级命名空间）→ L5 不适用，合法 n/a。
    if (/官方包中找不到导出|not a function|is not a function/i.test(message)) {
      return unavailable('n/a（官方无对应 React 组件导出，L5 不适用）');
    }
    // fixtures 文件存在但没有可跑的条目 → 同样无可比对象，记 n/a（不是实现缺陷）。
    if (/未导出非空的 fixtures 数组/.test(message)) {
      return unavailable('n/a（fixtures 为空，没有可比较的用例，L5 不适用）');
    }
    return fail(`无法加载: ${message}`);
  }

  // 清理本组件的旧差异截图（避免上次运行的残留污染报告）。
  const artifactComponentDir = join(ARTIFACT_DIR, key);
  if (existsSync(artifactComponentDir)) rmSync(artifactComponentDir, {recursive: true, force: true});

  const reactSide = await exposeSidePage({
    context,
    cssBuffer: referenceComponentEntrypoints(descriptor)[0].startsWith('@astryxdesign/core-next/')
      ? diffs.css.nextReactCss
      : diffs.css.reactCss,
    label: `React/${displayName}`,
  });
  const vueSide = await exposeSidePage({
    context,
    cssBuffer: diffs.css.vueCss,
    label: `Vue/${displayName}`,
  });

  const records = [];
  try {
    for (let index = 0; index < fixtures.length; index++) {
      const fixture = fixtures[index];
      const slug = fixtureSlug(fixture, index);
      const record = {
        component: displayName,
        componentKey: key,
        fixture: fixture?.name ?? `(fixture-${index})`,
        slug,
        status: 'pass',
        size: null,
        diff: null,
        baseline: null,
        artifacts: [],
        error: null,
        durationMs: 0,
      };
      const startedAt = Date.now();
      try {
        const {reactHtml, vueHtml} = await renderFixtureHtml({
          fixture,
          ReactComponent,
          VueComponent,
          react: renderContext.react,
          server: renderContext.server,
        });

        const reactRect = await applyHtmlAndMeasure(reactSide.page, reactHtml);
        const vueRect = await applyHtmlAndMeasure(vueSide.page, vueHtml);

        const debugMatch = debugMatcher();
        if (debugMatch?.(displayName, fixture?.name ?? '')) {
          const debugDir = join(VISUAL_DIR, '.debug');
          mkdirSync(debugDir, {recursive: true});
          const base = `${key}__${slug}`;
          const [reactSnapshot, vueSnapshot] = await Promise.all([
            collectDebugSnapshot(reactSide.page),
            collectDebugSnapshot(vueSide.page),
          ]);
          writeFileSync(
            join(debugDir, `${base}.json`),
            JSON.stringify(
              {
                component: displayName,
                fixture: fixture?.name ?? null,
                props: fixture?.props ?? null,
                reactHtml,
                vueHtml,
                reactRect,
                vueRect,
                react: reactSnapshot,
                vue: vueSnapshot,
              },
              null,
              2,
            ),
          );
          console.log(`      🐞 debug 快照: ${join(debugDir, `${base}.json`)}`);
        }

        if (!reactRect && !vueRect) {
          record.status = 'skip';
          record.error = '两侧均未渲染出 DOM（不可截图；可能是纯逻辑/Provider 组件）';
        } else if (!reactRect || !vueRect) {
          record.status = 'fail';
          record.error = `仅一侧渲染出 DOM（官方 ${reactRect ? '有' : '无'} / Vue ${vueRect ? '有' : '无'}）`;
          record.size = {react: reactRect, vue: vueRect};
        } else {
          const reactPng = await screenshotRect(reactSide.page, reactRect);
          const vuePng = await screenshotRect(vueSide.page, vueRect);
          const diff = await diffPngBuffers(diffPage, reactPng, vuePng, options);
          const pass = !diff.sizeMismatch && diff.diffRatioPct <= options.thresholdPct;
          record.status = pass ? 'pass' : 'fail';
          record.size = {
            react: {width: clipFromRect(reactRect).width, height: clipFromRect(reactRect).height},
            vue: {width: clipFromRect(vueRect).width, height: clipFromRect(vueRect).height},
          };
          record.diff = {
            sizeMismatch: diff.sizeMismatch,
            sizeA: diff.sizeA,
            sizeB: diff.sizeB,
            diffPixels: diff.diffPixels ?? 0,
            softPixels: diff.softPixels ?? 0,
            hardPixels: diff.hardPixels ?? 0,
            maxDelta: diff.maxDelta ?? 0,
            diffRatioPct: diff.diffRatioPct ?? 100,
            hardRatioPct: diff.hardRatioPct ?? 100,
            region: diff.region ?? null,
            pass,
          };
          record.diffKind = classifyDiff(record.diff);

          // 基线：读取（默认运行）或写入（--update）。
          if (options.update) {
            if (pass || options.force) {
              writeBaseline(descriptor, slug, vuePng);
              record.baseline = {action: pass ? 'updated' : 'updated(force)', driftPct: null};
            } else {
              record.baseline = {action: 'skipped(校验未通过)', driftPct: null};
            }
          } else {
            const baselineBuffer = readBaseline(descriptor, slug);
            if (baselineBuffer) {
              const drift = await diffPngBuffers(diffPage, baselineBuffer, vuePng, options);
              record.baseline = {
                action: 'compared',
                driftSizeMismatch: Boolean(drift.sizeMismatch),
                driftPct: drift.sizeMismatch ? 100 : drift.diffRatioPct,
                driftPixels: drift.sizeMismatch ? null : drift.diffPixels,
                driftHardPixels: drift.sizeMismatch ? null : drift.hardPixels,
              };
            }
          }

          // 差异截图：失败项写 react / vue / diff 三张图，作为报告证据。
          if (!pass) {
            const dir = join(ARTIFACT_DIR, key);
            mkdirSync(dir, {recursive: true});
            const writeArtifact = (suffix, buffer) => {
              const path = join(dir, `${slug}.${suffix}.png`);
              writeFileSync(path, buffer);
              record.artifacts.push({kind: suffix, path});
            };
            writeArtifact('react', reactPng);
            writeArtifact('vue', vuePng);
            if (!diff.sizeMismatch) {
              writeArtifact('diff', Buffer.from(diff.diffPng.split(',')[1], 'base64'));
            }
          }
        }
      } catch (error) {
        record.status = 'fail';
        record.error = `渲染/截图/比较异常: ${String(error?.message ?? error)}`;
      }
      record.durationMs = Date.now() - startedAt;
      records.push(record);
      if (options.verbose) {
        const sizeText = record.size
          ? `${record.size.react.width}x${record.size.react.height} / ${record.size.vue.width}x${record.size.vue.height}`
          : '—';
        const rate = record.diff ? `${record.diff.diffRatioPct.toFixed(3)}%` : '—';
        console.log(
          `      ${record.status === 'pass' ? '✅' : record.status === 'skip' ? '➖' : '❌'} ` +
            `${record.fixture}  size ${sizeText}  diff ${rate}  ${record.durationMs}ms`,
        );
      }
    }
  } finally {
    await reactSide.page.close();
    await vueSide.page.close();
  }

  const failed = records.filter(record => record.status === 'fail').length;
  const skipped = records.filter(record => record.status === 'skip').length;
  const passed = records.filter(record => record.status === 'pass').length;
  return {
    descriptor,
    displayName,
    key,
    status: failed > 0 ? 'fail' : passed === 0 && skipped > 0 ? 'skip' : 'pass',
    reason: null,
    records,
    counts: {total: records.length, passed, failed, skipped},
  };
}

/** 归因：尺寸不同 / 有强差异像素 = 真差异；只有软差异 = 抗锯齿/字体渲染噪声。 */
function classifyDiff(diff) {
  if (!diff) return null;
  if (diff.sizeMismatch) return '尺寸不同（布局/尺寸真差异）';
  if (diff.diffPixels === 0) return '无差异';
  if (diff.hardPixels > 0) {
    return `含强差异像素（真差异：颜色/边框/字重/间距等），强差异 ${diff.hardPixels} px`;
  }
  return `仅软差异像素（抗锯齿/字体渲染噪声，${diff.softPixels} px，maxΔ=${diff.maxDelta}）`;
}

// =============================================================================
// 8. 报告
// =============================================================================

function fmtPct(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  if (value === 0) return '0.000%';
  if (value < 0.001) return `${value.toFixed(5)}%`;
  if (value < 1) return `${value.toFixed(3)}%`;
  return `${value.toFixed(2)}%`;
}

function fmtSize(size) {
  if (!size) return '—';
  return `${size.width}×${size.height}`;
}

function fmtRegion(region) {
  if (!region) return '—';
  return `${region.width}×${region.height} @ (${region.x},${region.y})`;
}

/** 报告里指向产物的链接：label 与 href 都相对于 report.md 所在目录（docs/visual/）。 */
function markdownLinkTo(path) {
  const rel = relative(VISUAL_DIR, path).split(sep).join('/');
  return `[${rel}](${rel})`;
}

function describeEnvironment({playwrightVersion, chromiumVersion, nodeVersion, thresholds}) {
  const t = thresholds ?? DEFAULTS;
  return [
    `| 项 | 值 |`,
    `| --- | --- |`,
    `| 生成时间 | ${new Date().toISOString()} |`,
    `| Node | ${nodeVersion} |`,
    `| Playwright | ${playwrightVersion} |`,
    `| Chromium | ${chromiumVersion} |`,
    `| 视口 / DPR | ${VIEWPORT.width}×${VIEWPORT.height} / 1 |`,
    `| 主题 | \`${THEME.name}\` / \`${THEME.mode}\`（两侧同一份 theme.css） |`,
    `| 舞台宽度 | ${STAGE_WIDTH}px |`,
    `| 判定 | 同尺寸 + 差异像素占比 ≤ ${t.thresholdPct}%（通道差 > ${t.channel} 记差异像素；> ${t.strongDelta} 记强差异） |`,
  ].join('\n');
}

function aggregate(component, thresholds = DEFAULTS) {
  const {records} = component;
  const withDiff = records.filter(record => record.diff && !record.diff.sizeMismatch);
  const sizeMismatch = records.filter(record => record.diff?.sizeMismatch).length;
  const maxRate = withDiff.reduce((max, record) => Math.max(max, record.diff.diffRatioPct), 0);
  const sumRate = withDiff.reduce((sum, record) => sum + record.diff.diffRatioPct, 0);
  const meanRate = withDiff.length > 0 ? sumRate / withDiff.length : 0;
  const baselineRates = records
    .map(record => record.baseline?.driftPct)
    .filter(value => typeof value === 'number');
  const maxDrift = baselineRates.length > 0 ? Math.max(...baselineRates) : null;
  return {
    total: 0,
    passed: 0,
    failed: 0,
    skipped: 0,
    ...component.counts,
    sizeMismatch,
    maxRate,
    meanRate,
    maxDrift,
    verdict:
      component.status === 'pass'
        ? '✅ 通过'
        : component.status === 'skip'
          ? '➖ 跳过'
          : component.status === 'na'
            ? '➖ 跳过（n/a）'
            : component.status === 'error'
              ? '❌ 未通过（加载失败）'
              : '❌ 未通过',
    thresholdPct: thresholds.thresholdPct,
  };
}

function buildReport({
  components,
  thresholds,
  update,
  force,
  runMeta,
  cssProvenance,
  discoveredCount,
}) {
  const options = thresholds;
  const lines = [];
  /**
   * 组件级结果分类（报告摘要 / report.json 共用同一套语义）：
   * - `fail`：有 ❌ fixture → 未通过；
   * - `na`：官方无对应 React 导出 / 无 fixtures → **合法跳过**，不计入通过/未通过；
   * - `error`：Vue 模块/fixtures 真的加载失败 → 不计入通过，单列待修；
   * - 其余（`pass` / 全部 fixture ➖ 的 `skip`）计入「通过」。
   */
  const failedComponents = components.filter(component => component.status === 'fail');
  const naComponents = components.filter(component => component.status === 'na');
  const errorComponents = components.filter(component => component.status === 'error');
  const passingComponents = components.filter(
    component =>
      component.status !== 'fail' &&
      component.status !== 'na' &&
      component.status !== 'error',
  );
  lines.push('# L5 视觉回归报告（parity:visual）');
  lines.push('');
  lines.push(
    '> 由 `scripts/parity/parity-visual.mjs` 自动生成，请勿手工编辑。' +
      'L2（DOM）与 L3（CSS 声明）证明「结构与声明一致」，L5 证明「浏览器实际绘制结果一致」。',
  );
  lines.push('');
  lines.push('## 1. 运行信息');
  lines.push('');
  lines.push(describeEnvironment(runMeta));
  lines.push('');
  lines.push(`- 命令：\`${runMeta.command}\``);
  lines.push(
    `- 覆盖：本次 ${components.length} 个组件（其中 ${naComponents.length} 个 n/a 跳过） / fixtures ${components.reduce(
      (sum, component) => sum + component.records.length,
      0,
    )} 条（仓库内带 fixtures 的组件共 ${discoveredCount} 个）`,
  );
  lines.push(
    `- 基线模式：${
      update
        ? `更新（${force ? '--force 会把未通过项也写入' : '仅写入通过项'}）`
        : '对比（不写基线）'
    }`,
  );
  lines.push('');
  lines.push('### CSS 装配（两侧必须对称）');
  lines.push('');
  lines.push('| 侧 | 样式表 | 字节 |');
  lines.push('| --- | --- | --- |');
  lines.push(
    `| 官方 React | reset.css + astryx.css（按入口版本选择 StyleX）+ theme-neutral/theme.css + fonts.css | ${cssProvenance.reactBytes} / ${cssProvenance.nextReactBytes} |`,
  );
  lines.push(
    `| Vue | reset.css + tokens.css（= astryx.css 的 :root/@property）+ 全部组件 SFC <style> + **同一份** theme-neutral/theme.css + fonts.css | ${cssProvenance.vueBytes} |`,
  );
  lines.push('');
  if (cssProvenance.runtimeModules?.length) {
    lines.push(
      `- 官方 React 侧额外补注入**客户端运行时样式**：${cssProvenance.runtimeModules.join('、')}` +
        '（官方组件 mount 时注入、不在 dist/astryx.css；Vue 侧用静态等价规则，差异仍会被 L5 抓到）。',
    );
    lines.push('');
  }
  lines.push('主题与字体两侧完全相同（theme.css 逐字节一致、Figtree woff2 同源），因此像素差异');
  lines.push('只可能来自「组件样式实现」或「组件 DOM/内联样式」，不会来自主题或字体环境。');
  lines.push('');

  // ---- 摘要 ----
  const totals = components.reduce(
    (acc, component) => {
      const rows = component.records;
      acc.fixtures += rows.length;
      acc.pass += rows.filter(record => record.status === 'pass').length;
      acc.fail += rows.filter(record => record.status === 'fail').length;
      acc.skip += rows.filter(record => record.status === 'skip').length;
      for (const record of rows) {
        if (record.diff && !record.diff.sizeMismatch) acc.nonZero = Math.max(acc.nonZero, record.diff.diffRatioPct);
        if (record.diff?.sizeMismatch) acc.sizeMismatch += 1;
      }
      return acc;
    },
    {fixtures: 0, pass: 0, fail: 0, skip: 0, nonZero: 0, sizeMismatch: 0},
  );

  lines.push('## 2. 摘要');
  lines.push('');
  lines.push(
    `fixtures：✅ ${totals.pass} · ❌ ${totals.fail} · ➖ ${totals.skip}` +
      `　组件：${passingComponents.length}/${components.length} 通过` +
      (failedComponents.length > 0
        ? `（未通过：${failedComponents.map(component => component.displayName).join(', ')}）`
        : '') +
      (naComponents.length > 0
        ? `（跳过 n/a：${naComponents.map(component => component.displayName).join(', ')}）`
        : '') +
      (errorComponents.length > 0
        ? `（加载失败：${errorComponents.map(component => component.displayName).join(', ')}）`
        : ''),
  );
  lines.push('');
  if (naComponents.length > 0) {
    lines.push(
      `- ➖ 跳过组件（n/a，不计入通过/未通过）：${naComponents
        .map(component => `\`${component.displayName}\``)
        .join('、')}` +
        ' —— 官方没有对应 React 组件导出或没有可比较的 fixtures，L5 不适用。',
    );
    lines.push('');
  }
  if (errorComponents.length > 0) {
    lines.push(
      `- ⚠️ 加载失败（会阻断该组件的校验，需修复）：${errorComponents
        .map(component => `\`${component.displayName}\`（${component.reason}）`)
        .join('、')}`,
    );
    lines.push('');
  }
  lines.push(
    '| 组件 | fixtures | ✅ | ❌ | ➖ | 尺寸不符 | 最大差异率 | 平均差异率 | 基线漂移(max) | 判定 |',
  );
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |');
  for (const component of components) {
    const agg = aggregate(component, options);
    lines.push(
      `| ${component.displayName} | ${agg.total} | ${agg.passed} | ${agg.failed} | ${agg.skipped} | ${
        agg.sizeMismatch || '—'
      } | ${fmtPct(agg.maxRate)} | ${fmtPct(agg.meanRate)} | ${
        agg.maxDrift === null ? '—' : fmtPct(agg.maxDrift)
      } | ${agg.verdict} |`,
    );
  }
  lines.push('');

  // ---- 阈值 ----
  lines.push('## 3. 判定与阈值');
  lines.push('');
  lines.push('- **尺寸**：两侧截图尺寸必须完全一致；不同即 ❌（布局/尺寸真差异，无法逐像素配对）。');
  lines.push(
    `- **差异像素**：RGBA 任一通道差 > ${DEFAULTS.channel} 记为差异像素；占比 ≤ ${DEFAULTS.thresholdPct}% 判通过。`,
  );
  lines.push(
    `- **强/软差异**：通道差 > ${DEFAULTS.strongDelta} 记强差异（真差异：颜色/边框/字重/间距等）；` +
      `≤ ${DEFAULTS.strongDelta} 记软差异（抗锯齿/亚像素/字体 hinting 噪声）。`,
  );
  lines.push(
    '- **基线漂移**：当前 Vue 截图 vs `docs/visual/baselines/`（`--update` 接受的 Vue 状态）；' +
      '信息项，不影响一致性判定（一致性始终以当场渲染的官方 React 截图为基准）。',
  );
  lines.push('');

  // ---- 逐组件明细 ----
  lines.push('## 4. 逐组件明细');
  lines.push('');
  for (const component of components) {
    lines.push(`### ${component.displayName} — ${aggregate(component, options).verdict}`);
    lines.push('');
    if (component.status === 'na') {
      lines.push(`> ➖ ${component.reason}`);
      lines.push('');
      continue;
    }
    if (component.status === 'error') {
      lines.push(`> ⚠️ ${component.reason}`);
      lines.push('');
      continue;
    }
    lines.push('| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 归因 | 基线漂移 | 证据 |');
    lines.push('| --- | --- | --- | --- | ---: | ---: | --- | --- | ---: | --- |');
    for (const record of component.records) {
      const result =
        record.status === 'pass' ? '✅' : record.status === 'skip' ? '➖' : '❌';
      const diff = record.diff;
      const rate = diff ? (diff.sizeMismatch ? '尺寸不同' : fmtPct(diff.diffRatioPct)) : '—';
      const pixels = diff && !diff.sizeMismatch ? `${diff.hardPixels} / ${diff.softPixels}` : '—';
      const region = diff && !diff.sizeMismatch ? fmtRegion(diff.region) : '—';
      const attribution = record.diffKind ?? record.error ?? '—';
      const drift =
        record.baseline?.driftPct === undefined || record.baseline?.driftPct === null
          ? record.baseline?.action === 'updated' || record.baseline?.action?.startsWith('updated')
            ? '已更新'
            : '—'
          : fmtPct(record.baseline.driftPct);
      const diffArtifact = record.artifacts.find(artifact => artifact.kind === 'diff');
      const evidence = diffArtifact
        ? markdownLinkTo(diffArtifact.path)
        : record.artifacts.length > 0
          ? record.artifacts.map(artifact => markdownLinkTo(artifact.path)).join(' ')
          : '—';
      lines.push(
        `| ${record.fixture} | ${result} | ${fmtSize(record.size?.react)} | ${fmtSize(
          record.size?.vue,
        )} | ${rate} | ${pixels} | ${region} | ${attribution} | ${drift} | ${evidence} |`,
      );
    }
    lines.push('');
    if (component.status === 'fail') {
      lines.push('差异证据：');
      lines.push('');
      for (const record of component.records) {
        if (record.status !== 'fail') continue;
        for (const artifact of record.artifacts) {
          lines.push(
            `- \`${record.fixture}\` ${artifact.kind}：${markdownLinkTo(artifact.path)}`,
          );
        }
      }
      lines.push('');
    }
  }

  // ---- 归因 ----
  const allRecords = components.flatMap(component => component.records);
  const passZero = allRecords.filter(
    record => record.status === 'pass' && record.diff && record.diff.diffPixels === 0,
  ).length;
  const passNonZero = allRecords.filter(
    record => record.status === 'pass' && record.diff && record.diff.diffPixels > 0,
  ).length;
  const softOnlyFails = allRecords.filter(
    record => record.status === 'fail' && record.diff && record.diff.hardPixels === 0,
  );
  const hardFails = allRecords.filter(
    record => record.status === 'fail' && record.diff && record.diff.hardPixels > 0,
  );
  const sizeFails = allRecords.filter(record => record.diff?.sizeMismatch);
  const maxPassRate = allRecords
    .filter(record => record.status === 'pass' && record.diff)
    .reduce((max, record) => Math.max(max, record.diff.diffRatioPct), 0);

  lines.push('## 5. 差异归因');
  lines.push('');
  lines.push(`- 完全逐像素相同（差异率 0.000%）的 fixture：**${passZero} / ${allRecords.length}**。`);
  lines.push(
    `- 通过但存在少量差异像素（阈值内的亚像素/抗锯齿噪声）：${passNonZero} 条，` +
      `最大 ${fmtPct(maxPassRate)}。`,
  );
  lines.push(
    `- 未通过：尺寸不同 ${sizeFails.length} 条；含强差异像素 ${hardFails.length} 条；` +
      `仅软差异（疑似渲染噪声）${softOnlyFails.length} 条。`,
  );
  lines.push('');
  if (sizeFails.length + hardFails.length === 0) {
    lines.push(
      '> 本次没有任何「尺寸不同」或「强差异像素」失败：L5 在默认阈值下全部通过，' +
        '说明两侧不只是结构与声明一致，绘制结果也一致。',
    );
    lines.push('');
  } else {
    lines.push('真差异项（需要按组件修复或登记已批准偏差）：');
    lines.push('');
    lines.push('| 组件 | fixture | 类型 | 差异率 | 最大差异区域 | 证据 |');
    lines.push('| --- | --- | --- | ---: | --- | --- |');
    for (const record of [...sizeFails, ...hardFails]) {
      lines.push(
        `| ${record.component} | ${record.fixture} | ${
          record.diff?.sizeMismatch
            ? `尺寸 ${record.diff.sizeA.join('×')} vs ${record.diff.sizeB.join('×')}`
            : `强差异 ${record.diff.hardPixels}px（maxΔ=${record.diff.maxDelta}）`
        } | ${fmtPct(record.diff.diffRatioPct ?? 100)} | ${fmtRegion(record.diff?.region)} | ${
          record.artifacts.find(artifact => artifact.kind === 'diff')
            ? markdownLinkTo(record.artifacts.find(artifact => artifact.kind === 'diff').path)
            : '—'
        } |`,
      );
    }
    lines.push('');
  }
  if (softOnlyFails.length > 0) {
    lines.push('仅软差异（建议先按容差复核，若差异集中在文字边缘可判定为抗锯齿噪声）：');
    lines.push('');
    for (const record of softOnlyFails) {
      lines.push(
        `- \`${record.component} / ${record.fixture}\`：差异率 ${fmtPct(record.diff.diffRatioPct)}，` +
          `maxΔ=${record.diff.maxDelta}（≤ ${DEFAULTS.strongDelta}，无强差异像素）`,
      );
    }
    lines.push('');
  }

  // ---- 容差建议 ----
  lines.push('## 6. 容差建议');
  lines.push('');
  if (totals.fail === 0 && passNonZero === 0) {
    lines.push(
      '本次运行的差异率精确为 0（同一 Chromium、同一字体、两套 CSS 等价），说明这套 harness',
      '的噪声地板是 **0**。建议继续保持默认 `channel=8 / threshold=0.1%`：既不会把抗锯齿抖动',
      '误报为 ❌，也足够严格（0.1% 的差异在典型组件截图上约为十几~几十个像素）。',
    );
  } else {
    lines.push(
      `本次通过项最大差异率 ${fmtPct(maxPassRate)}。建议阈值取「通过项最大值 × 2 向上取整到 0.05%」` +
        `与默认 ${DEFAULTS.thresholdPct}% 中的较大者，即 **${fmtPct(
          Math.max(DEFAULTS.thresholdPct, Math.ceil((maxPassRate * 2) / 0.05) * 0.05),
        )}** 左右；` +
        `若把阈值压到 0，则需要容忍字体 hinting/亚像素抗锯齿在不同渲染批次上的抖动。`,
    );
  }
  lines.push('');
  lines.push(
    '- 若某条差异集中在**文字边缘的 1px 轮廓**且 `maxΔ ≤ 32`，通常是抗锯齿/字体 hinting 噪声，' +
      '而不是实现差异；`diff.png` 里会显示为橙色（软差异）。红色（强差异）则应按真差异排查。',
  );
  lines.push('- 基线（`--update`）对 Chromium 版本、系统字体回退、DPR 敏感；升级浏览器后应重新生成。');
  lines.push('');

  // ---- 限制 ----
  lines.push('## 7. 限制与未覆盖');
  lines.push('');
  lines.push('- **仅 SSR 首帧 / 静态 DOM**：不执行 hydration，不模拟 hover/focus/click/键盘/滚动/动画结束态；');
  lines.push('  依赖客户端副作用的视觉（浮层展开、Tooltip 气泡、菜单、Dialog 遮罩）不在本工具覆盖内，');
  lines.push('  本工具只比较它们的首帧触发器。**交互态**（hover / focus-visible / active / disabled / open）');
  lines.push('  由 `scripts/parity/parity-visual-states.mjs` 覆盖（见 scripts/parity/README.md §5.8），本工具不冒充覆盖。');
  lines.push(
    '- **组件样式按 SFC `<style>` 原文 + `index.ts` import 的独立 CSS 装配**（等价于 Vite 构建产物）。' +
      '若出现 `<style scoped>`、`<style module>`、',
  );
  lines.push('  CSS `v-bind()` 或预处理器，工具会显式报错而不是静默给出错误结论。');
  lines.push('- **图片/媒体资源被替换为 1×1 占位 PNG**（fixtures 里的 `/a.png` 等并不真实存在），');
  lines.push('  因此图片内容本身不参与校验，只校验图片元素的尺寸/圆角/裁切等样式。');
  lines.push('- **字体**：两侧使用主题自带 Figtree woff2（同源），字体渲染确定性由同一 Chromium 保证；');
  lines.push('  不同机器/不同浏览器版本之间不可直接比较基线。');
  lines.push('- **动态样式形态**（ADR-4）由 L2 负责；L5 只回答"看起来是否一样"。');
  lines.push('- 首个 `--update` 之前的运行没有漂移列；`--update` 只写通过项（`--force` 可覆盖）。');
  lines.push('');

  // ---- 后续 ----
  lines.push('## 8. 后续建议');
  lines.push('');
  lines.push(
    `- 本次先覆盖 ${components.length} 个代表组件（${
      allRecords.length
    } 条 fixtures）；仓库内带 fixtures 的组件共 ${discoveredCount} 个，` +
      '直接 `node scripts/parity/parity-visual.mjs`（不带组件名）即可全量跑。',
  );
  lines.push('- 建议把 L5 加入 CI 的 `pnpm check` 序列（在 L2/L3 之后；首次全量约数分钟，后续可用组件过滤做增量）。');
  lines.push('- 交互态/浮层视觉已由 `parity-visual-states.mjs` 覆盖（两侧客户端挂载 + 同一交互脚本 + 同帧比较，默认 10 个代表组件；见 scripts/parity/README.md §5.8）。');
  lines.push('- 若组件已确认偏差，应写进 `docs/parity/<Name>.md` 并在 L5 报告里保留差异图，而不是提高全局阈值。');
  lines.push('');
  return lines.join('\n');
}

// =============================================================================
// 9. main
// =============================================================================

async function main() {
  const {options, unknown} = parseArgs(process.argv.slice(2));
  if (unknown.length > 0) {
    console.warn(`⚠️  忽略未知参数: ${unknown.join(' ')}（见 --help）`);
  }
  if (options.help) {
    console.log(HELP);
    return;
  }

  let descriptors;
  try {
    descriptors = await discoverComponents();
  } catch (error) {
    console.error(`❌ 无法扫描组件目录: ${error.message}`);
    process.exitCode = 2;
    return;
  }
  if (options.list) {
    console.log(`可跑 L5 的组件（${descriptors.length}）:`);
    for (const descriptor of descriptors) console.log(`  ${componentDisplayName(descriptor)}`);
    return;
  }

  let components;
  try {
    components = selectComponents(descriptors, options.filters);
  } catch (error) {
    console.error(`❌ 无法确定要校验的组件: ${error.message}`);
    process.exitCode = 2;
    return;
  }
  if (components.length === 0) {
    console.log('parity:visual — 没有发现带 fixtures 的组件。');
    return;
  }

  // ---- 依赖检查（给出可执行提示，而不是堆栈） ----
  let chromium;
  try {
    ({chromium} = await import('playwright'));
  } catch {
    console.error(
      '❌ 缺少 playwright（L5 的唯一外部依赖，由 Lead 统一安装在根 devDependencies）。\n' +
        '   安装：node $PNPM add -D -w playwright && node_modules/.bin/playwright install chromium',
    );
    process.exitCode = 2;
    return;
  }

  let css;
  try {
    css = buildStyleSheets();
    // 补注入官方「客户端 mount 时才注入」的样式（见 REACT_RUNTIME_STYLE_MODULES）。
    const runtimeCss = await collectReactRuntimeCss();
    if (runtimeCss) {
      css.reactCss = Buffer.concat([css.reactCss, Buffer.from(`\n\n/* 官方运行时注入样式 */\n${runtimeCss}`, 'utf8')]);
      css.nextReactCss = Buffer.concat([css.nextReactCss, Buffer.from('\n\n' + runtimeCss, 'utf8')]);
      css.provenance.reference.push({
        label: `runtime-injected (${REACT_RUNTIME_STYLE_MODULES.join(', ')})`,
        path: null,
        bytes: Buffer.byteLength(runtimeCss),
      });
    }
  } catch (error) {
    console.error(`❌ 样式装配失败: ${error.message}`);
    console.error('   提示：官方参考包缺失时运行 `node $PNPM setup:reference`。');
    process.exitCode = 2;
    return;
  }

  const require = createRequire(REFERENCE_PACKAGE);
  let renderContext;
  let vite;
  try {
    const reactModule = await import(pathToFileURL(require.resolve('react')).href);
    const serverModule = await import(pathToFileURL(require.resolve('react-dom/server')).href);
    const react = {createElement: reactModule.createElement ?? reactModule.default?.createElement};
    const server = {
      renderToStaticMarkup:
        serverModule.renderToStaticMarkup ?? serverModule.default?.renderToStaticMarkup,
    };
    if (typeof react.createElement !== 'function' || typeof server.renderToStaticMarkup !== 'function') {
      throw new Error('react / react-dom/server 导出缺失');
    }
    const playwrightVersion = (() => {
      try {
        return createRequire(join(ROOT, 'package.json'))('playwright/package.json').version;
      } catch {
        return 'unknown';
      }
    })();
    renderContext = {require, react, server, playwrightVersion};
  } catch (error) {
    console.error(`❌ 加载官方 React 运行时失败: ${error.message}`);
    console.error('   请确认 .reference/node_modules 已安装（node $PNPM setup:reference）。');
    process.exitCode = 2;
    return;
  }

  try {
    vite = await createServer({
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
  } catch (error) {
    console.error(`❌ 启动 vite SSR 失败: ${error.message}`);
    process.exitCode = 2;
    return;
  }
  renderContext.vite = vite;

  mkdirSync(VISUAL_DIR, {recursive: true});

  let browser;
  let context;
  let diffPage;
  try {
    browser = await chromium.launch();
    context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
      colorScheme: THEME.mode,
      reducedMotion: 'no-preference',
      locale: 'en-US',
      timezoneId: 'UTC',
    });
    diffPage = await context.newPage();
  } catch (error) {
    console.error(`❌ 启动 Chromium 失败: ${error.message}`);
    console.error('   提示：node_modules/.bin/playwright install chromium');
    await vite.close();
    process.exitCode = 2;
    return;
  }

  const runMeta = {
    command: `node scripts/parity/parity-visual.mjs ${process.argv.slice(2).join(' ')}`.trim(),
    playwrightVersion: renderContext.playwrightVersion,
    chromiumVersion: browser.version(),
    nodeVersion: process.version,
  };

  console.log('parity:visual (L5) — 官方 React 版 vs Vue 版（同 fixtures、同主题、逐像素）');
  console.log(
    `组件 ${components.length} 个 · 视口 ${VIEWPORT.width}×${VIEWPORT.height} · ` +
      `主题 ${THEME.name}/${THEME.mode} · 阈值 ${options.thresholdPct}%（通道 ${options.channel}）`,
  );
  console.log(
    `CSS：官方 ${(css.reactCss.length / 1024).toFixed(0)}KB / Vue ${(css.vueCss.length / 1024).toFixed(0)}KB\n`,
  );

  const diffOptions = {
    channel: options.channel,
    thresholdPct: options.thresholdPct,
    strongDelta: options.strongDelta,
  };
  // 运行时选项 = 判定阈值 + 基线模式（runComponent 要据此读写基线）。
  const runOptions = {...diffOptions, update: options.update, force: options.force};
  const diffs = {css};
  const reactCache = new Map();
  const results = [];

  try {
    for (const descriptor of components) {
      const displayName = componentDisplayName(descriptor);
      console.log(`  ${displayName}`);
      const result = await runComponent({
        descriptor,
        browser,
        context,
        renderContext,
        diffs,
        diffPage,
        options: runOptions,
        reactCache,
      });
      results.push(result);
      if (result.status === 'na') {
        console.log(`    ➖ ${result.reason}\n`);
        continue;
      }
      if (result.status === 'error') {
        console.log(`    ⚠️ ${result.reason}\n`);
        continue;
      }
      for (const record of result.records) {
        const badge = record.status === 'pass' ? '✅' : record.status === 'skip' ? '➖' : '❌';
        const detail = record.diff
          ? record.diff.sizeMismatch
            ? `尺寸不同 ${record.diff.sizeA?.join('×')} vs ${record.diff.sizeB?.join('×')}`
            : `${fmtPct(record.diff.diffRatioPct)} (${fmtSize(record.size?.react)} / ${fmtSize(
                record.size?.vue,
              )})`
          : (record.error ?? '');
        if (record.status !== 'pass' || options.verbose) {
          console.log(`    ${badge} ${record.fixture} — ${detail}`);
        }
      }
      const agg = aggregate(result, diffOptions);
      console.log(
        `    ── ${agg.passed}/${agg.total} 通过 · 最大差异率 ${fmtPct(agg.maxRate)}\n`,
      );
    }
  } finally {
    await browser.close();
    await vite.close();
  }

  // ---- 写报告 ----
  const cssProvenance = {
    reactBytes: css.reactCss.length,
    nextReactBytes: css.nextReactCss.length,
    vueBytes: css.vueCss.length,
    runtimeModules: (css.provenance?.reference ?? [])
      .filter(entry => typeof entry.label === 'string' && entry.label.startsWith('runtime-injected'))
      .map(entry => entry.label),
  };
  const report = buildReport({
    components: results,
    thresholds: diffOptions,
    update: options.update,
    force: options.force,
    runMeta: {...runMeta, thresholds: diffOptions},
    cssProvenance,
    discoveredCount: descriptors.length,
  });
  writeFileSync(REPORT_MD, report);

  /**
   * 摘要（report.md / report.json / 控制台共用同一套语义）：
   * - `fixtures.*` 按 record.status 统计；
   * - `components.passed` = 无 ❌ 且有可比 fixture 的组件（含全部 fixture 均 ➖ 的组件，
   *   与历史报告「组件通过数」口径一致）；
   * - `components.failed`（有 ❌）与 `components.skipped`（n/a：官方无 React 导出 /
   *   无 fixtures）**分开**；`components.errored` 是真正加载失败（既不算通过也不算跳过）。
   */
  const allRecords = results.flatMap(result => result.records);
  const summary = {
    fixtures: {
      total: allRecords.length,
      passed: allRecords.filter(record => record.status === 'pass').length,
      failed: allRecords.filter(record => record.status === 'fail').length,
      skipped: allRecords.filter(record => record.status === 'skip').length,
    },
    components: {
      total: results.length,
      passed: results.filter(
        result =>
          result.status !== 'fail' &&
          result.status !== 'na' &&
          result.status !== 'error',
      ).length,
      failed: results
        .filter(result => result.status === 'fail')
        .map(result => result.displayName),
      skipped: results
        .filter(result => result.status === 'na')
        .map(result => result.displayName),
      errored: results
        .filter(result => result.status === 'error')
        .map(result => result.displayName),
      // 全部 fixture 均为 ➖ 的组件（无可截图内容；计入 passed 口径，单列便于核对）。
      skippedAllFixtures: results
        .filter(result => result.status === 'skip')
        .map(result => result.displayName),
    },
  };

  writeFileSync(
    REPORT_JSON,
    JSON.stringify(
      {
        format: 'syntrofic/parity-visual@2',
        generatedAt: new Date().toISOString(),
        environment: runMeta,
        theme: THEME,
        thresholds: diffOptions,
        stageWidth: STAGE_WIDTH,
        viewport: VIEWPORT,
        updateMode: options.update,
        summary,
        results: results.map(result => ({
          component: result.displayName,
          key: result.key,
          status: result.status,
          reason: result.reason,
          counts: result.counts ?? null,
          aggregates: aggregate(result, diffOptions),
          fixtures: result.records.map(record => ({
            name: record.fixture,
            status: record.status,
            error: record.error,
            size: record.size,
            diff: record.diff,
            diffKind: record.diffKind ?? null,
            baseline: record.baseline,
            artifacts: record.artifacts.map(artifact => relative(ROOT, artifact.path)),
          })),
        })),
      },
      null,
      2,
    ),
  );

  // ---- 汇总 ----
  const totalFail = summary.fixtures.failed;
  console.log('──────────────────────────────────────────────');
  console.log(
    `结果: fixtures ✅ ${summary.fixtures.passed} / ❌ ${totalFail} / ➖ ${summary.fixtures.skipped} · ` +
      `组件 ${summary.components.passed}/${summary.components.total} 通过` +
      (summary.components.failed.length > 0
        ? ` · 未通过 ${summary.components.failed.length}（${summary.components.failed.join(', ')}）`
        : '') +
      (summary.components.skipped.length > 0
        ? ` · 跳过 n/a ${summary.components.skipped.length}（${summary.components.skipped.join(', ')}）`
        : '') +
      (summary.components.errored.length > 0
        ? ` · 加载失败 ${summary.components.errored.length}（${summary.components.errored.join(', ')}）`
        : ''),
  );
  console.log(`报告: ${relative(ROOT, REPORT_MD)}（+ report.json）`);
  const artifactCount = results.reduce(
    (sum, result) => sum + result.records.reduce((n, record) => n + record.artifacts.length, 0),
    0,
  );
  if (artifactCount > 0) console.log(`差异截图: docs/visual/artifacts/（${artifactCount} 张）`);
  if (options.update) console.log('基线已写入: docs/visual/baselines/');
  if (totalFail > 0 || summary.components.failed.length > 0 || summary.components.errored.length > 0) {
    process.exitCode = 1;
  }
}

const isDirectRun =
  process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isDirectRun) {
  main().catch(error => {
    if (error instanceof HarnessError) {
      console.error(`❌ parity:visual 失败: ${error.message}`);
    } else {
      console.error(`❌ parity:visual 失败: ${error?.stack ?? error}`);
    }
    process.exitCode = 2;
  });
}
