#!/usr/bin/env node
/**
 * @file parity-visual-states.mjs
 * @input 每个组件的 <Name>.fixtures.ts（与 parity:dom / parity:visual 同一份），
 *        官方 React 版与 Vue 版各自的渲染结果 + 各自的样式表。
 * @output docs/visual/report-states.md（交互态状态矩阵 + 方法 + 归因 + 限制）
 *         docs/visual/report-states.json（机器可读）
 *         docs/visual/artifacts-states/<Component>/<fixture>__<state>.{react,vue,diff}.png（仅差异项）
 * @position L5 的「交互态」维度（parity:visual 只覆盖 SSR 首帧）。这是当前唯一
 *           还没有自动化的视觉维度：hover / focus-visible / active（按下）/ disabled /
 *           open（打开态浮层）。
 *
 * 为什么需要单独的互动 harness：浮层（Tooltip/Popover/DropdownMenu/Dialog）的可见
 * 内容只在客户端挂载后才存在；hover/focus-visible/active 这类状态在 SSR 静态 DOM
 * 上由 CSS 伪类驱动、但必须真的把指针/键盘施加到**两侧相同坐标**上，逐像素比较
 * 才有意义。首帧 L5 对这些全部不可见。
 *
 * 两侧可比性（本工具的核心协议，报告 §方法 里复述）：
 * 1. 同一份 fixtures + 同一套 slot/props 解释器（复用 parity-visual.mjs）。
 * 2. 所有交互态（hover/focus-visible/active/open）都跑在两侧**客户端挂载页面**上：
 *    交互发生在 mount 之后，部分组件把状态接线在 onMounted（如 CheckboxInput 的
 *    indicator hover 通道），静态 DOM 上比较会产生实现无关的假差异。SSR 首帧一致性
 *    由 parity:visual（首帧 L5）负责；两侧用同配置的 Vite 构建、同一组合方式，
 *    CSS/主题/视口/字体完全对称。
 * 3. **交互计划只在一侧（React）计算**：目标元素路径 + 屏幕坐标 + Tab 次数；
 *    然后原样施加到两侧（同坐标、同延迟、同 `animations:'disabled'` 截图策略）。
 * 4. 每一步都有**可比性断言**：`elementFromPoint` 必须命中目标子树；Tab 后的
 *    `activeElement` 身份（tag/稳定类/role/type）两侧必须一致，且 `:focus-visible`
 *    为真；打开态要求两侧同一超时内都出现浮层。断言失败 = 不可比 → 记 ❌ 并写明
 *    原因，不静默放过。
 * 5. **同一帧**：截图 clip 取两侧外接盒的并集（打开态再并上浮层；Dialog 用视口），
 *    因此位置差异也会被逐像素抓到，而不是各自截自己的元素把位移吃掉。
 * 6. 判定与 L5 首帧一致：默认同尺寸，所有像素的 RGBA 通道完全相同，
 *    强/软差异分界 32。**不放宽阈值**。
 *
 * 状态定义（矩阵维度）：
 *   hover        鼠标移到组件主交互区（`#stage` 首个有盒子的元素中心），等 CSS
 *                transition 结束（两侧等同一时长 + 截图 animations:'disabled'）
 *   focus-visible 一次 Tab（键盘模态）后的首个焦点停靠点；两侧断言落点一致
 *   active       同一坐标 mouse.down 后截图、再 mouse.up（按下态）
 *   disabled     组件的 fixtures 已覆盖禁用态时跳过并登记（首帧 L5 已覆盖）
 *   open         浮层组件的打开态：Tooltip=hover 触发、DropdownMenu=click 触发、
 *                Dialog=props.isOpen 挂载后自动打开；浮层区域参与 clip
 *
 * 用法：
 *   node scripts/parity/parity-visual-states.mjs                 # 10 个代表组件（见下）
 *   node scripts/parity/parity-visual-states.mjs Button Dialog   # 指定组件
 *   node scripts/parity/parity-visual-states.mjs --states=hover,focus-visible
 *   node scripts/parity/parity-visual-states.mjs --fixtures=default --verbose
 *   node scripts/parity/parity-visual-states.mjs --report-only   # 只由 report-states.json 重写 md
 *
 * 退出码：0 全部通过；1 存在 ❌（尺寸不同 / 差异率超阈值 / 状态不可比）；
 *         2 harness 失败（依赖/样式/浏览器/客户端 bundle 不可用）。
 *
 * 已知限制（详见 report-states.md 的限制节）：
 * - 首帧 L5 的覆盖不变（本工具不替代 parity-visual，只追加状态维度）。
 * - 打开态客户端构建覆盖「有打开语义的组件注册表」（Tooltip/HoverCard/
 *   DropdownMenu/Popover/Dialog）；未登记组件 open 状态记 ➖，不冒充覆盖。
 * - 交互态由 Chromium 真实事件驱动；不同浏览器版本的状态渲染可能不同，但判定
 *   基准是「当场两侧对比」，不依赖历史基线。
 * - 图片资源仍是 1×1 占位（与首帧 L5 一致），图片内容不参与比较。
 */

import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join, relative, resolve, sep} from 'node:path';

import {build, createServer} from 'vite';
import vuePlugin from '@vitejs/plugin-vue';

import {
  DEFAULTS,
  HarnessError,
  STAGE_WIDTH,
  THEME,
  VIEWPORT,
  buildStyleSheets,
  collectReactRuntimeCss,
  componentDisplayName,
  componentKey,
  diffPngBuffers,
  discoverComponents,
  exposeSidePage,
  fixtureSlug,
  HARNESS_ORIGIN,
  loadReactComponent,
  loadVueModule,
  PARITY_CHROMIUM_ARGS,
  screenshotRect,
  selectComponents,
  clipFromRect,
} from './parity-visual.mjs';
import {referenceComponentEntrypoints} from './reference-component-entrypoints.mjs';

// =============================================================================
// 0. 路径、常量、状态矩阵
// =============================================================================

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const COMPONENTS_DIR = join(ROOT, 'packages/core/src/components');
const REFERENCE_PACKAGE = join(ROOT, '.reference/package.json');

const VISUAL_DIR = process.env.PARITY_VISUAL_OUTPUT_DIR
  ? resolve(process.env.PARITY_VISUAL_OUTPUT_DIR)
  : join(ROOT, 'docs/visual');
const ARTIFACT_DIR = join(VISUAL_DIR, 'artifacts-states');
const REPORT_MD = join(VISUAL_DIR, 'report-states.md');
const REPORT_JSON = join(VISUAL_DIR, 'report-states.json');
const FORMAT = 'syntrofic/parity-visual-states@1';

/**
 * 建基线用的 10 个代表组件（不带参数时的默认集合；与任务书一致）。
 * `Checkbox` 的 Vue/官方实现目录名是 `CheckboxInput`，这里按官方目录名选择。
 */
const BASELINE_COMPONENTS = [
  'Button',
  'TextInput',
  'CheckboxInput',
  'Switch',
  'Card',
  'Table',
  'Tooltip',
  'DropdownMenu',
  'Dialog',
  'Badge',
];

/** 组件名别名（用户写 Checkbox 也能命中）。 */
const COMPONENT_ALIASES = new Map([['checkbox', 'CheckboxInput']]);

const ALL_STATES = ['hover', 'focus-visible', 'active', 'disabled', 'open'];
/** 需要真实交互（非打开态）的状态。 */
const INTERACTION_STATES = new Set(['hover', 'focus-visible', 'active']);

/**
 * 打开态注册表：只有登记过的组件才会跑 open 状态（其余组件的 open 记 ➖，
 * 不冒充覆盖）。每个条目：
 *   trigger  'hover' | 'click' | 'auto'
 *   target   打开触发器的选择器（auto 不需要）
 *   overlay  浮层选择器（任一出现且可见即视为打开）
 *   waitMs   等浮层出现的超时（两侧相同）
 *   clip     'viewport' 时截整视口（Dialog 的 ::backdrop 需要），否则取
 *            「舞台盒子 + 浮层」的并集
 */
const OPEN_REGISTRY = {
  Tooltip: {
    trigger: 'hover',
    target: '#stage [aria-describedby], #stage [tabindex="0"]',
    overlay: ['[role="tooltip"]'],
    waitMs: 3200,
  },
  HoverCard: {
    trigger: 'hover',
    target: '#stage [aria-describedby], #stage > *',
    overlay: ['[role="dialog"]', '[role="tooltip"]'],
    waitMs: 2400,
  },
  DropdownMenu: {
    trigger: 'click',
    target: '#stage [aria-haspopup]',
    overlay: ['[role="menu"]', '[role="dialog"]'],
    waitMs: 2400,
    // 键盘打开路径是同一浮层状态的第二条入口（可访问性路径）：click 打开若在一侧
    // 不成立，仍能比较浮层本身的视觉，并单独记录「打开路径」差异。
    variants: [
      {variant: 'pointer', trigger: 'click'},
      {variant: 'keyboard', trigger: 'keyboard'},
    ],
  },
  Popover: {
    trigger: 'click',
    target: '#stage [aria-haspopup], #stage button',
    overlay: ['[role="dialog"]'],
    waitMs: 2400,
  },
  Dialog: {
    trigger: 'auto',
    overlay: ['dialog[open]'],
    waitMs: 2600,
    clip: 'viewport',
  },
};

/** 展开 open 注册表条目的触发变体（无 variants 时就是单条默认变体）。 */
function openTriggerSpecs(entry) {
  if (!entry) return [];
  const variants = entry.variants ?? [{variant: 'default', trigger: entry.trigger}];
  return variants.map(spec => ({
    variant: spec.variant,
    trigger: spec.trigger,
    target: spec.target ?? entry.target,
    waitMs: entry.waitMs,
    overlay: entry.overlay,
    clip: entry.clip,
  }));
}

/** 鼠标需要移开组件时的安全点（视口右下角，stage 只有 800px 宽）。 */
const SAFE_POINT = {x: VIEWPORT.width - 3, y: VIEWPORT.height - 3};

/**
 * 交互态会真的按下/松开鼠标，fixtures 里带 `href` 的链接组件（如 Button 的 link
 * fixture）在 mouse.up 时会触发导航，把常驻页面直接带走（后续所有比较全部失效）。
 * harness 页面只用于视觉快照，因此：
 *  1. 捕获阶段对 `<a href>` click / 表单 submit 做 preventDefault；
 *  2. context 层拦截非 harness 源的所有请求，杜绝外部导航。
 * 这两步只影响「页面跳转」这一非视觉副作用，不改变组件状态样式。
 */
async function installNavigationGuard(page) {
  await page.evaluate(() => {
    if (window.__PARITY_NAV_GUARD__) return;
    window.__PARITY_NAV_GUARD__ = true;
    document.addEventListener(
      'click',
      event => {
        const target = event.target;
        if (target instanceof Element && target.closest('a[href]')) event.preventDefault();
      },
      true,
    );
    document.addEventListener('submit', event => event.preventDefault(), true);
  });
}

/** 客户端 bundle 的虚拟入口 / 资源路径。 */
const CLIENT_VIRTUAL_ID = 'virtual:parity-states-client';
const CLIENT_SCRIPT_PATH = '/__parity/states-client.js';
/** 客户端 bundle 里 react-family 等裸导入从 .reference 解析（根 node_modules 没有）。 */
const REFERENCE_BARE_IMPORTS = new Set([
  'react',
  'react-dom',
  'react-dom/client',
  'react/jsx-runtime',
  '@stylexjs/stylex',
  'intl-messageformat',
]);

const HELP = `parity-visual-states (L5 交互态) — 两侧 hover / focus-visible / active / disabled / open 状态逐像素比较

用法:
  node scripts/parity/parity-visual-states.mjs [Component ...] [options]
  node scripts/parity/parity-visual-states.mjs -- Button Dialog

参数:
  Component ...        组件名（省略 = 10 个代表组件：${BASELINE_COMPONENTS.join(', ')}）
  --states=<list>      只跑指定状态（逗号分隔：${ALL_STATES.join(', ')}），默认全部
  --fixtures=<substr>  只跑 fixture 名包含该子串的条目（调试用，大小写不敏感）
  --threshold=<pct>    差异像素占比阈值，百分比，默认 ${DEFAULTS.thresholdPct}
  --channel=<n>        单像素最大通道差阈值，默认 ${DEFAULTS.channel}
  --strong-delta=<n>   强/软差异分界，默认 ${DEFAULTS.strongDelta}
  --report-only        不跑浏览器，只从 docs/visual/report-states.json 重写 report-states.md
  --verbose            打印每个 fixture/状态的尺寸、差异率与交互计划
  --list               列出默认组件集合后退出
  -h, --help           显示本帮助

输出:
  docs/visual/report-states.md    状态矩阵报告（方法 + 摘要 + 明细 + 真差异 + 限制）
  docs/visual/report-states.json  机器可读结果（${FORMAT}）
  docs/visual/artifacts-states/   差异截图（react / vue / diff，仅差异项）

退出码: 0 全部通过 · 1 存在 ❌ · 2 harness 失败（依赖/样式/浏览器/客户端 bundle 不可用）
`;

// =============================================================================
// 1. CLI
// =============================================================================

function parseArgs(argv) {
  const options = {
    filters: [],
    states: [...ALL_STATES],
    fixturesFilter: null,
    thresholdPct: DEFAULTS.thresholdPct,
    channel: DEFAULTS.channel,
    strongDelta: DEFAULTS.strongDelta,
    verbose: false,
    reportOnly: false,
    list: false,
    help: false,
  };
  const unknown = [];
  for (const arg of argv) {
    if (arg === '--') continue;
    if (!arg.startsWith('-')) {
      options.filters.push(arg);
      continue;
    }
    if (arg === '--verbose' || arg === '-v') options.verbose = true;
    else if (arg === '--report-only') options.reportOnly = true;
    else if (arg === '--list') options.list = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg.startsWith('--states=')) {
      const wanted = arg
        .slice('--states='.length)
        .split(',')
        .map(token => token.trim().toLowerCase())
        .filter(Boolean);
      const invalid = wanted.filter(token => !ALL_STATES.includes(token));
      if (invalid.length > 0) {
        unknown.push(...invalid.map(token => `--states=${token}`));
        continue;
      }
      // 保序合并到 ALL_STATES 的顺序，报告矩阵列顺序固定。
      options.states = ALL_STATES.filter(state => wanted.includes(state));
    } else if (arg.startsWith('--fixtures=')) options.fixturesFilter = arg.slice('--fixtures='.length);
    else if (arg.startsWith('--threshold=')) options.thresholdPct = numberArg(arg, '--threshold=', unknown);
    else if (arg.startsWith('--channel=')) options.channel = numberArg(arg, '--channel=', unknown);
    else if (arg.startsWith('--strong-delta=')) options.strongDelta = numberArg(arg, '--strong-delta=', unknown);
    else unknown.push(arg);
  }
  if (options.states.length === 0) options.states = [...ALL_STATES];
  return {options, unknown};
}

function numberArg(arg, prefix, unknown) {
  const value = Number(arg.slice(prefix.length));
  if (!Number.isFinite(value) || value < 0) {
    unknown.push(arg);
    return undefined;
  }
  return value;
}

// =============================================================================
// 2. 页面交互原语（两侧执行的脚本完全相同）
// =============================================================================

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitFrames(page, count = 2) {
  await page.evaluate(
    frames =>
      new Promise(done => {
        let left = frames;
        const tick = () => {
          left -= 1;
          if (left <= 0) done();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    count,
  );
}

/** 在页面内描述一个元素（跨侧可比较的身份：结构路径 + tag + 稳定类 + role/type）。 */
const DESCRIBE_ELEMENT_FN = `(el) => {
  if (!el || !el.tagName) return null;
  const stable = (typeof el.className === 'string' ? el.className : '')
    .split(/\\s+/)
    .filter(c => /^astryx-[a-z0-9]+$/.test(c))
    .sort();
  const path = [];
  let node = el;
  while (node && node.id !== 'stage') {
    const parent = node.parentElement;
    if (!parent) break;
    path.unshift([...parent.children].indexOf(node));
    node = parent;
  }
  return {
    tag: el.tagName.toLowerCase(),
    stable,
    role: el.getAttribute('role'),
    type: el.getAttribute('type'),
    name: el.getAttribute('name'),
    text: (el.textContent ?? '').replace(/\\s+/g, ' ').trim().slice(0, 40),
    path,
  };
}`;

const VISIBLE_FN = `(el) => {
  if (!el || el.getClientRects().length === 0) return false;
  const cs = getComputedStyle(el);
  return cs.display !== 'none' && cs.visibility !== 'hidden';
}`;

/** 结构路径 → 元素（`#stage` 之下的子索引链）。 */
const RESOLVE_PATH_FN = `(path) => {
  let node = document.getElementById('stage');
  if (!node) return null;
  for (const index of path) {
    node = node.children[index];
    if (!node) return null;
  }
  return node;
}`;

/**
 * 计算静态态（hover/active）的交互计划：React 侧算一次，双侧执行。
 * 目标 = `#stage` 下第一个有盒子的顶层元素；display:contents 的包装（Tooltip
 * element 模式）退化为它第一个有盒子的后代。坐标夹到视口内并留 1px 余量。
 */
async function planStaticInteraction(page) {
  return page.evaluate(
    ({describeSource, visibleSource}) => {
      const describe = eval(describeSource);
      const isVisible = eval(visibleSource);
      const stage = document.getElementById('stage');
      if (!stage) return {hover: null, focus: null};
      const hasBox = el => el.getClientRects().length > 0;
      let target = null;
      for (const child of stage.children) {
        if (hasBox(child)) {
          target = child;
          break;
        }
      }
      if (!target) {
        for (const el of stage.querySelectorAll('*')) {
          if (hasBox(el) && isVisible(el)) {
            target = el;
            break;
          }
        }
      }
      let hover = null;
      let hoverSkipReason = null;
      if (target) {
        const rect = target.getBoundingClientRect();
        // 0×0 目标（例如 fixtures 里空内容的元素触发器）无法可靠命中：不伪造坐标。
        if (rect.width < 2 || rect.height < 2) {
          hover = null;
          hoverSkipReason = `主交互目标尺寸为 ${Math.round(rect.width)}×${Math.round(
            rect.height,
          )}（fixtures 元素无可见内容），无法施加 hover/active`;
        } else {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        let x = rect.x + rect.width / 2;
        let y = rect.y + rect.height / 2;
        x = Math.min(Math.max(x, rect.x + 1), rect.x + Math.max(1, rect.width) - 1);
        y = Math.min(Math.max(y, rect.y + 1), rect.y + Math.max(1, rect.height) - 1);
        x = Math.min(Math.max(x, 1), vw - 1);
        y = Math.min(Math.max(y, 1), vh - 1);
        hover = {point: [x, y], target: describe(target)};
        }
      }
      const tabbables = [
        ...stage.querySelectorAll('input, textarea, select, button, a[href], [tabindex]'),
      ].filter(el => el.tabIndex >= 0 && !el.disabled && isVisible(el));
      const focus = tabbables.length > 0 ? {target: describe(tabbables[0])} : null;
      return {hover, hoverSkipReason, focus};
    },
    {describeSource: DESCRIBE_ELEMENT_FN, visibleSource: VISIBLE_FN},
  );
}

/** 同坐标命中校验：该点命中目标本身/后代（:hover 会作用于所有祖先）。 */
async function hitTest(page, plan) {
  return page.evaluate(
    ({describeSource, resolvePathSource, target, point}) => {
      const describe = eval(describeSource);
      const resolvePath = eval(resolvePathSource);
      const hit = document.elementFromPoint(point[0], point[1]);
      if (!hit) return {ok: false, reason: '坐标处没有元素'};
      const same = (a, b) =>
        a != null &&
        b != null &&
        a.tag === b.tag &&
        a.stable.join(' ') === b.stable.join(' ') &&
        (a.role ?? '') === (b.role ?? '') &&
        (a.type ?? '') === (b.type ?? '');
      const byPath = resolvePath(target.path);
      if (byPath && same(describe(byPath), target) && (byPath === hit || byPath.contains(hit))) {
        return {ok: true, hit: describe(hit), resolved: 'path'};
      }
      // 坐标/结构略有差异时：从命中点上溯，看是否有身份一致的元素（:hover 祖先链）。
      let node = hit;
      const chain = [];
      while (node && node.id !== 'stage') {
        const desc = describe(node);
        chain.push(desc.tag + (desc.stable.length ? '.' + desc.stable.join('.') : '') + (desc.role ? `[role=${desc.role}]` : '') + (desc.type ? `[type=${desc.type}]` : ''));
        if (same(desc, target)) {
          return {ok: true, hit: describe(node), resolved: 'ancestor-identity'};
        }
        node = node.parentElement;
      }
      return {
        ok: false,
        chain,
        reason: `命中元素与目标身份不一致（hit=${describe(hit)?.tag}${
          describe(hit)?.stable?.length ? '.' + describe(hit).stable.join('.') : ''
        }${describe(hit)?.type ? `[type=${describe(hit).type}]` : ''}，target=${target.tag}${
          target.stable.length ? '.' + target.stable.join('.') : ''
        }${target.type ? `[type=${target.type}]` : ''} @${Math.round(point[0])},${Math.round(
          point[1],
        )}；祖先链=${chain.join(' > ')}）`,
        hit: describe(hit),
      };
    },
    {
      describeSource: DESCRIBE_ELEMENT_FN,
      resolvePathSource: RESOLVE_PATH_FN,
      target: plan.target,
      point: plan.point,
    },
  );
}

/** 读当前 activeElement 的描述（两侧比较落点身份）。 */
async function describeActive(page) {
  return page.evaluate(
    ({describeSource}) => {
      const describe = eval(describeSource);
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement) {
        return {none: true, inStage: false, focusVisible: false};
      }
      return {
        none: false,
        inStage: document.getElementById('stage')?.contains(el) ?? false,
        focusVisible: el.matches(':focus-visible'),
        ...describe(el),
      };
    },
    {describeSource: DESCRIBE_ELEMENT_FN},
  );
}

function sameFocusIdentity(a, b) {
  if (!a || !b || a.none || b.none) return false;
  if (!a.inStage || !b.inStage) return false;
  if (a.tag !== b.tag) return false;
  if (a.stable.join(' ') !== b.stable.join(' ')) return false;
  if ((a.role ?? '') !== (b.role ?? '')) return false;
  if ((a.type ?? '') !== (b.type ?? '')) return false;
  if ((a.name ?? '') !== (b.name ?? '')) return false;
  return true;
}

/**
 * 键盘模态 + Tab 到首个焦点停靠点。从「无焦点」开始按一次 Tab 是真实用户路径；
 * 若 1 次没落在 stage 内则继续（最多 6 次），两侧各记实际次数用于报告。
 */
async function focusVisibleSide(page) {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    window.scrollTo(0, 0);
  });
  let last = {none: true, inStage: false, focusVisible: false};
  let tabs = 0;
  for (let attempt = 1; attempt <= 6; attempt++) {
    await page.keyboard.press('Tab');
    tabs = attempt;
    last = await describeActive(page);
    if (!last.none && last.inStage) break;
  }
  return {...last, tabs};
}

/** `#stage` 内可见顶层元素的并集外接盒（页面坐标，含滚动偏移）。 */
async function measureStageBox(page) {
  return page.evaluate(() => {
    const stage = document.getElementById('stage');
    const elements = [...stage.children];
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    let measured = 0;
    for (const element of elements) {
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
      return {x: rect.x, y: rect.y, width: Math.max(1, rect.width), height: Math.max(1, rect.height)};
    }
    return {x: x0, y: y0, width: x1 - x0, height: y1 - y0};
  });
}

/** 可见浮层的外接盒（页面坐标）。 */
async function measureOverlays(page, selectors) {
  return page.evaluate(
    ({selectors, visibleSource}) => {
      const isVisible = eval(visibleSource);
      const rects = [];
      for (const selector of selectors) {
        for (const element of document.querySelectorAll(selector)) {
          if (!isVisible(element) && !element.matches(':popover-open')) continue;
          const rect = element.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) continue;
          rects.push({
            x: rect.x + window.scrollX,
            y: rect.y + window.scrollY,
            width: rect.width,
            height: rect.height,
            selector,
          });
        }
      }
      return rects;
    },
    {selectors, visibleSource: VISIBLE_FN},
  );
}

async function hasVisibleOverlay(page, selectors) {
  return page.evaluate(
    ({selectors, visibleSource}) => {
      const isVisible = eval(visibleSource);
      return selectors.some(selector =>
        [...document.querySelectorAll(selector)].some(
          element => isVisible(element) || element.matches(':popover-open'),
        ),
      );
    },
    {selectors, visibleSource: VISIBLE_FN},
  );
}

/**
 * 动画/过渡时长（毫秒）：扫 `#stage` 子树与浮层元素，取「每个元素各属性
 * duration+delay 的最大值」再取全体最大值。两侧都算，然后**用同一个等待值**
 * （两侧最大），避免出现「一侧等完了、另一侧还在动」。
 */
async function maxMotionMs(page, overlaySelectors = []) {
  return page.evaluate(overlaySelectors => {
    const scope = [
      ...document.querySelectorAll('#stage, #stage *'),
      ...overlaySelectors.flatMap(selector => [...document.querySelectorAll(selector)]),
    ];
    const toMs = value => {
      const text = String(value ?? '').trim();
      if (!text) return 0;
      if (text.endsWith('ms')) return Number.parseFloat(text) || 0;
      if (text.endsWith('s')) return (Number.parseFloat(text) || 0) * 1000;
      return 0;
    };
    let max = 0;
    for (const element of scope) {
      if (element.getClientRects().length === 0) continue;
      const cs = getComputedStyle(element);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const durations = String(cs.transitionDuration ?? '')
        .split(',')
        .map(toMs);
      const delays = String(cs.transitionDelay ?? '')
        .split(',')
        .map(toMs);
      const maxDuration = durations.length > 0 ? Math.max(...durations) : 0;
      const maxDelay = delays.length > 0 ? Math.max(...delays) : 0;
      const animationDurations = String(cs.animationDuration ?? '')
        .split(',')
        .map(toMs);
      const maxAnimation =
        animationDurations.length > 0 ? Math.max(...animationDurations) : 0;
      max = Math.max(max, maxDuration + maxDelay, maxAnimation);
    }
    return max;
  }, overlaySelectors);
}

/** 两侧统一的「等过渡结束」预算：取两侧最大值、封顶 700ms。 */
async function settlePair(reactPage, vuePage, {overlays = []} = {}) {
  const [reactMs, vueMs] = await Promise.all([
    maxMotionMs(reactPage, overlays),
    maxMotionMs(vuePage, overlays),
  ]);
  const budget = Math.min(700, Math.max(reactMs, vueMs));
  await Promise.all([waitFrames(reactPage), waitFrames(vuePage)]);
  if (budget > 0) await sleep(Math.ceil(budget) + 60);
  return budget;
}

function unionRect(rects) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  let count = 0;
  for (const rect of rects) {
    if (!rect) continue;
    x0 = Math.min(x0, rect.x);
    y0 = Math.min(y0, rect.y);
    x1 = Math.max(x1, rect.x + rect.width);
    y1 = Math.max(y1, rect.y + rect.height);
    count += 1;
  }
  if (count === 0) return null;
  return {x: x0, y: y0, width: Math.max(1, x1 - x0), height: Math.max(1, y1 - y0)};
}

// =============================================================================
// 3. Vue 运行时注入样式的静态等价（焦点环等共享模块）
// =============================================================================

/**
 * Vue 侧有一部分样式不在 SFC 里，而是组件 mount 时向 document.head 注入
 * （`tooltipFocusStyles.ts` / `layerPositioning.ts` 的
 * `@position-try` 规则 / `DateInput.popoverStyles.ts`）。静态态页面不执行组件 JS，
 * 若不补这些规则，focus-visible 等状态会把「Vue 实现真实的运行时样式」误判成差异。
 *
 * 与首帧 L5 的 `REACT_RUNTIME_STYLE_MODULES` 同一思路、方向相反：React 侧补官方
 * 运行时注入、Vue 侧补我们自己的运行时注入（各自真实渲染的样式都到场，再比较）。
 * 打开态页面由组件自己注入，重复规则幂等。
 */
const VUE_RUNTIME_STYLE_MODULES = [
  ['/packages/core/src/components/Tooltip/tooltipFocusStyles.ts', 'ensureTooltipFocusStyles'],
  ['/packages/core/src/components/Layer/layerPositioning.ts', 'ensureSlideRules'],
  [
    '/packages/core/src/components/DateInput/DateInput.popoverStyles.ts',
    'ensureDateInputPopoverStyles',
  ],
];

async function collectVueRuntimeCss(vite) {
  const {JSDOM} = await import('jsdom');
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>');
  const doc = dom.window.document;
  const previousDocument = globalThis.document;
  globalThis.document = doc;
  const chunks = [];
  const problems = [];
  try {
    for (const [modulePath, exportName] of VUE_RUNTIME_STYLE_MODULES) {
      try {
        const module = await vite.ssrLoadModule(modulePath);
        const inject = module[exportName];
        if (typeof inject !== 'function') {
          problems.push(`${modulePath} 没有导出 ${exportName}`);
          continue;
        }
        inject(doc);
        for (const style of doc.querySelectorAll('style')) chunks.push(style.textContent ?? '');
        for (const style of [...doc.querySelectorAll('style')]) style.remove();
      } catch (error) {
        problems.push(`${modulePath}: ${String(error?.message ?? error).slice(0, 160)}`);
      }
    }
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
  return {css: chunks.filter(Boolean).join('\n'), problems};
}

// =============================================================================
// 4. 客户端 bundle（打开态）：两侧同配置的 Vite build，IIFE 注入页面
// =============================================================================

function resolveReactSubpath(require, descriptor) {
  const subpaths = referenceComponentEntrypoints(descriptor);
  for (const subpath of subpaths) {
    try {
      return require.resolve(subpath);
    } catch {
      /* try next */
    }
  }
  throw new HarnessError(`官方包中找不到 ${descriptor.name} 的模块入口（客户端 bundle）`);
}

function clientEntryPlugin(entryCode, require) {
  return {
    name: 'parity-states-client-entry',
    resolveId(id, importer) {
      if (id === CLIENT_VIRTUAL_ID) return '\0' + CLIENT_VIRTUAL_ID;
      const fromVirtualEntry = !importer || importer.startsWith('\0');
      if (
        fromVirtualEntry &&
        (id.startsWith('@astryxdesign/core') || REFERENCE_BARE_IMPORTS.has(id))
      ) {
        try {
          return require.resolve(id);
        } catch {
          return null;
        }
      }
      return null;
    },
    load(id) {
      if (id === '\0' + CLIENT_VIRTUAL_ID) return entryCode;
      return null;
    },
  };
}

/** 浏览器端 slot/props 解释器（与 SSR harness 的语义一致，内联进 bundle）。 */
const CLIENT_SLOT_HELPERS = `
const toNodeList = slot => (slot == null ? [] : Array.isArray(slot) ? slot : [slot]);
const REACT_ATTR_ALIASES = {
  class: 'className', for: 'htmlFor', colspan: 'colSpan', rowspan: 'rowSpan',
  maxlength: 'maxLength', minlength: 'minLength', readonly: 'readOnly',
  tabindex: 'tabIndex', autocomplete: 'autoComplete', autofocus: 'autoFocus',
  crossorigin: 'crossOrigin', enctype: 'encType', novalidate: 'noValidate',
};
`;

function buildReactClientEntry({components, require}) {
  const imports = [];
  const fixtureImports = [];
  const compAssignments = [];
  const fixtureAssignments = [];
  components.forEach((descriptor, index) => {
    const modulePath = resolveReactSubpath(require, descriptor);
    const fixturePath = join(COMPONENTS_DIR, descriptor.dir, descriptor.fixtureFile);
    const key = componentKey(descriptor);
    imports.push(`import * as M${index} from ${JSON.stringify(modulePath)};`);
    fixtureImports.push(`import {fixtures as F${index}} from ${JSON.stringify(fixturePath)};`);
    compAssignments.push(
      `comps[${JSON.stringify(key)}] = M${index}[${JSON.stringify(
        descriptor.name,
      )}] ?? (M${index}.default && M${index}.default[${JSON.stringify(descriptor.name)}]);`,
    );
    fixtureAssignments.push(`fixtures[${JSON.stringify(key)}] = F${index};`);
  });
  return `
import React from 'react';
import {createRoot} from 'react-dom/client';
${imports.join('\n')}
${fixtureImports.join('\n')}
${CLIENT_SLOT_HELPERS}
const comps = {};
const fixtures = {};
${compAssignments.join('\n')}
${fixtureAssignments.join('\n')}

function attrsForReact(attrs) {
  const out = {};
  for (const [key, value] of Object.entries(attrs ?? {})) out[REACT_ATTR_ALIASES[key] ?? key] = value;
  return out;
}
function renderNode(node) {
  if (typeof node === 'string') return node;
  if (!node || typeof node !== 'object' || typeof node.tag !== 'string') {
    throw new Error('fixtures slot 节点非法: ' + JSON.stringify(node));
  }
  const children = toNodeList(node.slots?.default).map(renderNode);
  const props = attrsForReact(node.attrs);
  return children.length === 0
    ? React.createElement(node.tag, props)
    : React.createElement(node.tag, props, ...children);
}
function buildElement(key, fixture) {
  const component = comps[key];
  if (!component) throw new Error('未打包的组件: ' + key);
  const props = {...(fixture && fixture.props ? fixture.props : {})};
  const children = toNodeList(fixture && fixture.slots ? fixture.slots.default : undefined).map(renderNode);
  return children.length === 0
    ? React.createElement(component, props)
    : React.createElement(component, props, ...children);
}

let root = null;
function cleanup() {
  if (root) {
    try { root.unmount(); } catch (error) { /* 已卸载 */ }
    root = null;
  }
  for (const dialog of document.querySelectorAll('dialog[open]')) {
    try { dialog.close(); } catch (error) { /* ignore */ }
  }
  for (const layer of document.querySelectorAll('[popover]')) {
    try { if (layer.matches(':popover-open')) layer.hidePopover(); } catch (error) { /* ignore */ }
  }
}
window.__PARITY_CLIENT_READY__ = true;
window.__PARITY_UNMOUNT__ = () => {
  cleanup();
  const stage = document.getElementById('stage');
  if (stage) stage.innerHTML = '';
};
window.__PARITY_MOUNT__ = (key, fixtureName) => {
  cleanup();
  const stage = document.getElementById('stage');
  stage.innerHTML = '';
  const list = fixtures[key] || [];
  const fixture = list.find(item => item && item.name === fixtureName);
  if (!fixture) throw new Error('找不到 fixture: ' + key + ' / ' + fixtureName);
  root = createRoot(stage);
  root.render(buildElement(key, fixture));
  return true;
};
`;
}

function buildVueClientEntry({components}) {
  const imports = [];
  const fixtureImports = [];
  const compAssignments = [];
  const fixtureAssignments = [];
  components.forEach((descriptor, index) => {
    const vuePath = join(COMPONENTS_DIR, descriptor.dir, descriptor.vueFile);
    const fixturePath = join(COMPONENTS_DIR, descriptor.dir, descriptor.fixtureFile);
    const key = componentKey(descriptor);
    imports.push(`import C${index} from ${JSON.stringify(vuePath)};`);
    fixtureImports.push(`import {fixtures as F${index}} from ${JSON.stringify(fixturePath)};`);
    compAssignments.push(`comps[${JSON.stringify(key)}] = C${index};`);
    fixtureAssignments.push(`fixtures[${JSON.stringify(key)}] = F${index};`);
  });
  return `
import {createApp, h, nextTick} from 'vue';
${imports.join('\n')}
${fixtureImports.join('\n')}
${CLIENT_SLOT_HELPERS}
const comps = {};
const fixtures = {};
${compAssignments.join('\n')}
${fixtureAssignments.join('\n')}

function propsForVue(props) {
  const out = {};
  for (const [key, value] of Object.entries(props ?? {})) {
    if (key === 'className') out.class = value;
    else out[key] = value;
  }
  return out;
}
function renderNode(node) {
  if (typeof node === 'string') return node;
  if (!node || typeof node !== 'object' || typeof node.tag !== 'string') {
    throw new Error('fixtures slot 节点非法: ' + JSON.stringify(node));
  }
  const children = toNodeList(node.slots?.default).map(renderNode);
  const attrs = {...(node.attrs ?? {})};
  return children.length === 0 ? h(node.tag, attrs) : h(node.tag, attrs, children);
}
function buildApp(key, fixture) {
  const component = comps[key];
  if (!component) throw new Error('未打包的组件: ' + key);
  const props = propsForVue(fixture && fixture.props ? fixture.props : {});
  const slots = {};
  for (const [name, value] of Object.entries((fixture && fixture.slots) || {})) {
    slots[name] = () => toNodeList(value).map(renderNode);
  }
  const hasSlots = Object.keys(slots).length > 0;
  return createApp({render: () => (hasSlots ? h(component, props, slots) : h(component, props))});
}

let app = null;
async function cleanup() {
  if (app) {
    try { app.unmount(); } catch (error) { /* 已卸载 */ }
    app = null;
  }
  for (const dialog of document.querySelectorAll('dialog[open]')) {
    try { dialog.close(); } catch (error) { /* ignore */ }
  }
  for (const layer of document.querySelectorAll('[popover]')) {
    try { if (layer.matches(':popover-open')) layer.hidePopover(); } catch (error) { /* ignore */ }
  }
}
window.__PARITY_CLIENT_READY__ = true;
window.__PARITY_UNMOUNT__ = () => {
  cleanup();
  const stage = document.getElementById('stage');
  if (stage) stage.innerHTML = '';
};
window.__PARITY_MOUNT__ = async (key, fixtureName) => {
  await cleanup();
  const stage = document.getElementById('stage');
  stage.innerHTML = '';
  const list = fixtures[key] || [];
  const fixture = list.find(item => item && item.name === fixtureName);
  if (!fixture) throw new Error('找不到 fixture: ' + key + ' / ' + fixtureName);
  app = buildApp(key, fixture);
  app.config.errorHandler = error => {
    window.__PARITY_CLIENT_ERROR__ = String((error && error.stack) || error);
  };
  app.mount(stage);
  await nextTick();
  return true;
};
`;
}

async function buildClientBundle({kind, components, require}) {
  const entryCode =
    kind === 'react'
      ? buildReactClientEntry({components, require})
      : buildVueClientEntry({components});
  const plugins = [clientEntryPlugin(entryCode, require)];
  if (kind === 'vue') plugins.unshift(vuePlugin());
  const result = await build({
    configFile: false,
    root: ROOT,
    logLevel: 'error',
    plugins,
    define: {'process.env.NODE_ENV': '"production"'},
    resolve:
      kind === 'vue'
        ? {
            alias: {
              '@syntrofic/core': join(ROOT, 'packages/core/src/index.ts'),
              '@syntrofic/core/': join(ROOT, 'packages/core/src/'),
              '@syntrofic/theme-neutral': join(ROOT, 'packages/theme-neutral/src/index.ts'),
            },
          }
        : undefined,
    build: {
      write: false,
      minify: false,
      target: 'es2022',
      emptyOutDir: false,
      rollupOptions: {
        input: CLIENT_VIRTUAL_ID,
        output: {format: 'iife', entryFileNames: 'entry.js'},
        /**
         * 关闭 tree-shaking：本仓库 `packages/core/package.json` 的
         * `sideEffects: ['**\/*.css','**\/*.vue']` 会把「只靠副作用生效」的 .ts 模块
         * （i18n 的 translatingContext 等）判成可摇掉，客户端 bundle 里英文兜底
         * translator 不再初始化 → 组件内英文渲染成原始 key（如
         * `@astryx.field.required`）。这是**打包元数据问题**，不是组件视觉差异，
         * 已登记 docs/09-known-gaps.md；交互态比较不应把它混进逐像素判定，
         * 因此这里保留完整模块语义（等价 SSR / 未摇树构建）。
         */
        treeshake: false,
      },
    },
  });
  const output = Array.isArray(result) ? result[0].output : result.output;
  const chunk = output.find(item => item.type === 'chunk');
  if (!chunk) throw new HarnessError(`${kind} 客户端 bundle 没有输出 chunk`);
  return chunk.code;
}

// =============================================================================
// 4. 打开态（客户端模式）
// =============================================================================

async function mountPair(clientPages, key, fixtureName, {keyboardModality = false} = {}) {
  const errors = [];
  for (const [page, label] of [
    [clientPages.react.page, 'React'],
    [clientPages.vue.page, 'Vue'],
  ]) {
    await page.mouse.move(SAFE_POINT.x, SAFE_POINT.y);
    // 清掉上一个状态遗留的焦点/临时 tabindex（官方 focus-return 的临时焦点目标
    // 在组件卸载时可能把 tabindex 留在 #stage/#theme 上，跨 fixture 泄漏会让
    // 下一个状态的 :focus-visible 判定失真）。
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      document.getElementById('stage')?.removeAttribute('tabindex');
      document.getElementById('theme')?.removeAttribute('tabindex');
    });
    await page.evaluate(() => window.__PARITY_UNMOUNT__?.());
    if (keyboardModality) {
      // `auto` 打开（无触发器）没有真实输入模态：按键盘模态建立一次，
      // 让两侧的 :focus-visible 判定有明确、相同的起点（详见报告 §方法）。
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      });
      await page.keyboard.press('Tab');
    }
    try {
      await page.evaluate(
        ([componentKeyValue, name]) => window.__PARITY_MOUNT__(componentKeyValue, name),
        [key, fixtureName],
      );
    } catch (error) {
      errors.push(`${label} 客户端挂载失败: ${String(error?.message ?? error).slice(0, 300)}`);
      continue;
    }
    // 等首帧渲染出 DOM（React 19 并发渲染是异步的）。
    await page
      .waitForFunction(() => document.getElementById('stage')?.children.length > 0, null, {
        timeout: 5000,
      })
      .catch(() => undefined);
    const clientError = await page.evaluate(() => window.__PARITY_CLIENT_ERROR__ ?? null);
    if (clientError) errors.push(`${label} 运行时错误: ${String(clientError).slice(0, 300)}`);
  }
  await Promise.all([waitFrames(clientPages.react.page), waitFrames(clientPages.vue.page)]);
  // 挂载清理：去掉渲染过程中可能落下的临时焦点目标，避免污染下一个状态。
  for (const page of [clientPages.react.page, clientPages.vue.page]) {
    await page.evaluate(() => {
      const stage = document.getElementById('stage');
      const theme = document.getElementById('theme');
      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        (active === stage || active === theme || active === document.body)
      ) {
        active.blur?.();
      }
      stage?.removeAttribute('tabindex');
      theme?.removeAttribute('tabindex');
      // Spinner synchronizes startTime in its first frame. Pin infinite motion
      // after that frame but before input creates a new compositing layer.
      // Otherwise two captures of the very same client can rasterize differently.
      for (const animation of document.getAnimations()) {
        if (animation.effect?.getComputedTiming().endTime === Infinity) {
          animation.pause();
          animation.currentTime = 0;
        }
      }
    });
  }
  return errors;
}

/** React 侧算一次打开触发计划（选择器 → 元素 → 坐标 + 身份）。 */
async function planOpenAction(page, entry) {
  return page.evaluate(
    ({selectors, describeSource, visibleSource}) => {
      const describe = eval(describeSource);
      const isVisible = eval(visibleSource);
      const stage = document.getElementById('stage');
      if (!stage) return null;
      let target = null;
      for (const selector of selectors) {
        target = [...stage.querySelectorAll(selector)].find(isVisible) ?? null;
        if (target) break;
      }
      if (!target) {
        for (const el of stage.querySelectorAll('*')) {
          if (isVisible(el)) {
            target = el;
            break;
          }
        }
      }
      if (!target) return null;
      const rect = target.getBoundingClientRect();
      // 0×0 触发器（fixtures 里空内容的元素触发器）无法可靠 hover/命中：不伪造坐标。
      if (rect.width < 2 || rect.height < 2) {
        return {
          skipReason: `打开触发器尺寸为 ${Math.round(rect.width)}×${Math.round(
            rect.height,
          )}（fixtures 元素无可见内容），无法施加打开动作`,
        };
      }
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let x = rect.x + rect.width / 2;
      let y = rect.y + rect.height / 2;
      x = Math.min(Math.max(x, rect.x + 1), rect.x + Math.max(1, rect.width) - 1);
      y = Math.min(Math.max(y, rect.y + 1), rect.y + Math.max(1, rect.height) - 1);
      x = Math.min(Math.max(x, 1), vw - 1);
      y = Math.min(Math.max(y, 1), vh - 1);
      return {point: [x, y], target: describe(target)};
    },
    {selectors: entry.target ? entry.target.split(',').map(item => item.trim()) : [], describeSource: DESCRIBE_ELEMENT_FN, visibleSource: VISIBLE_FN},
  );
}

async function applyOpenAction(page, entry, plan) {
  if (entry.trigger === 'auto' || entry.trigger === 'keyboard') return;
  await page.mouse.move(plan.point[0], plan.point[1]);
  if (entry.trigger === 'click') {
    await page.mouse.click(plan.point[0], plan.point[1]);
  } else {
    await page.mouse.move(plan.point[0], plan.point[1]);
  }
}

/** 浮层等待（两侧同一超时）。返回 {opened, elapsedMs}。 */
async function waitOverlay(page, entry) {
  const startedAt = Date.now();
  try {
    await page.waitForFunction(
      ({selectors, visibleSource}) => {
        const isVisible = eval(visibleSource);
        return selectors.some(selector =>
          [...document.querySelectorAll(selector)].some(
            element => isVisible(element) || element.matches(':popover-open'),
          ),
        );
      },
      {selectors: entry.overlay, visibleSource: VISIBLE_FN},
      {timeout: entry.waitMs ?? 2400},
    );
    return {opened: true, elapsedMs: Date.now() - startedAt};
  } catch {
    return {opened: false, elapsedMs: Date.now() - startedAt};
  }
}

// =============================================================================
// 5. 单组件 / 单 fixture / 单状态执行
// =============================================================================

function baseRecord({component, key, fixture, fixtureIndex, slug, state}) {
  return {
    component,
    componentKey: key,
    fixture,
    fixtureIndex,
    slug,
    state,
    status: 'pass',
    variant: null,
    reason: null,
    diff: null,
    size: null,
    clip: null,
    method: null,
    comparability: null,
    artifacts: [],
    durationMs: 0,
  };
}

function skipRecord(record, reason) {
  record.status = 'skip';
  record.reason = reason;
  return record;
}

function failRecord(record, reason) {
  record.status = 'fail';
  record.reason = reason;
  return record;
}

/**
 * 截取两侧同一帧并比较。`mode`:
 *  - {kind:'static'}                    舞台盒子并集
 *  - {kind:'open', entry}               舞台+浮层并集（entry.clip==='viewport' 时取视口）
 */
async function capturePair({
  reactPage,
  vuePage,
  diffPage,
  options,
  mode,
  overlaySelectors = [],
}) {
  let reactRects;
  let vueRects;
  if (mode.kind === 'open' && mode.entry.clip === 'viewport') {
    reactRects = [{x: 0, y: 0, width: VIEWPORT.width, height: VIEWPORT.height}];
    vueRects = [{x: 0, y: 0, width: VIEWPORT.width, height: VIEWPORT.height}];
  } else {
    const [reactStage, vueStage, reactOverlays, vueOverlays] = await Promise.all([
      measureStageBox(reactPage),
      measureStageBox(vuePage),
      mode.kind === 'open' ? measureOverlays(reactPage, mode.entry.overlay) : [],
      mode.kind === 'open' ? measureOverlays(vuePage, mode.entry.overlay) : [],
    ]);
    reactRects = [reactStage, ...reactOverlays];
    vueRects = [vueStage, ...vueOverlays];
  }
  const reactUnion = unionRect(reactRects);
  const vueUnion = unionRect(vueRects);
  const clip = clipFromRect(unionRect([reactUnion, vueUnion].filter(Boolean)) ?? {x: 0, y: 0, width: 1, height: 1});
  await settlePair(reactPage, vuePage, {overlays: overlaySelectors});
  const reactPng = await screenshotRect(reactPage, clip);
  const vuePng = await screenshotRect(vuePage, clip);
  const diff = await diffPngBuffers(diffPage, reactPng, vuePng, options);
  const pass = !diff.sizeMismatch && diff.diffRatioPct <= options.thresholdPct;
  return {
    pass,
    clip,
    size: {
      react: {
        width: clipFromRect(reactUnion ?? reactRects[0]).width,
        height: clipFromRect(reactUnion ?? reactRects[0]).height,
      },
      vue: {
        width: clipFromRect(vueUnion ?? vueRects[0]).width,
        height: clipFromRect(vueUnion ?? vueRects[0]).height,
      },
    },
    diff: {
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
    },
    reactPng,
    vuePng,
    diffPng: diff.diffPng ?? null,
  };
}

function classifyDiff(diff) {
  if (!diff) return null;
  if (diff.sizeMismatch) {
    return `尺寸不同（官方 ${diff.sizeA?.join('×')} vs Vue ${diff.sizeB?.join('×')}）`;
  }
  if (diff.diffPixels === 0) return '无差异';
  if (diff.hardPixels > 0) {
    return `含强差异像素（真差异：颜色/边框/字重/间距等），强差异 ${diff.hardPixels}px`;
  }
  return `仅软差异像素（通道差 ≤ ${DEFAULTS.strongDelta}：可能是配色/抗锯齿差异，需人工复核），${diff.softPixels}px，maxΔ=${diff.maxDelta}`;
}

function writeFailureArtifacts(record, capture, key) {
  const dir = join(ARTIFACT_DIR, key);
  mkdirSync(dir, {recursive: true});
  const statePart =
    record.variant && record.variant !== 'default'
      ? `${record.state}-${record.variant}`
      : record.state;
  const write = (kind, buffer) => {
    const path = join(dir, `${record.slug}__${statePart}.${kind}.png`);
    writeFileSync(path, buffer);
    record.artifacts.push({kind, path});
  };
  write('react', capture.reactPng);
  write('vue', capture.vuePng);
  if (!capture.diff.sizeMismatch && capture.diffPng) {
    write('diff', Buffer.from(capture.diffPng.split(',')[1] ?? '', 'base64'));
  }
}

/**
 * 交互态（hover / focus-visible / active）：在**两侧客户端挂载页面**上执行。
 *
 * 为什么不用 SSR 静态 DOM：部分组件把交互状态机接线在 mount 之后（例如
 * CheckboxInput 的 `data-astryx-indicator-scope` hover 通道只在 onMounted 后写入，
 * 见其源码注释——SSR 里补会让 L2 多吃一个属性），静态 DOM 上 hover 染色永远不会
 * 生效，会产生「实现无关」的假差异。真实用户交互也发生在挂载之后，因此交互态
 * 统一在两侧 CSR 页面上比较；SSR 首帧一致性由 parity:visual（首帧 L5）负责。
 */
async function runStaticState({
  state,
  fixture,
  fixtureIndex,
  slug,
  descriptor,
  diffPage,
  clientPages,
  options,
}) {
  const displayName = componentDisplayName(descriptor);
  const key = componentKey(descriptor);
  const record = baseRecord({
    component: displayName,
    key,
    fixture,
    fixtureIndex,
    slug,
    state,
  });
  const startedAt = Date.now();
  try {
    const mountErrors = await mountPair(clientPages, key, fixture);
    if (mountErrors.length > 0) {
      return failRecord(record, `客户端挂载失败: ${mountErrors.join('；').slice(0, 500)}`);
    }
    const plan = await planStaticInteraction(clientPages.react.page);
    if (state === 'hover' || state === 'active') {
      if (!plan.hover) {
        return skipRecord(record, plan.hoverSkipReason ?? '无可交互（可见且有盒子）的元素');
      }
      // 两侧始终使用 React 侧算出的同一坐标。
      const hitReact = await hitTest(clientPages.react.page, plan.hover);
      if (!hitReact.ok) {
        return failRecord(record, `交互计划不可比（React 侧命中失败：${hitReact.reason}）`);
      }
      const hitVue = await hitTest(clientPages.vue.page, plan.hover);
      if (!hitVue.ok) {
        return failRecord(
          record,
          `交互计划不可比（Vue 侧命中失败：${hitVue.reason}；同坐标 ${plan.hover.point
            .map(value => Math.round(value))
            .join(',')}）`,
        );
      }
      record.method = {
        kind: state === 'hover' ? 'mouse.move' : 'mouse.down',
        point: plan.hover.point.map(value => Math.round(value * 100) / 100),
        target: describeCompact(plan.hover.target),
      };
      for (const page of [clientPages.react.page, clientPages.vue.page]) {
        await page.mouse.move(plan.hover.point[0], plan.hover.point[1]);
        if (state === 'active') await page.mouse.down();
      }
      record.comparability = {hit: 'ok', coordinate: 'react-side-plan'};
    } else if (state === 'focus-visible') {
      if (!plan.focus) return skipRecord(record, '无可聚焦元素（Tab 无停靠点）');
      const reactFocus = await focusVisibleSide(clientPages.react.page);
      const vueFocus = await focusVisibleSide(clientPages.vue.page);
      const reactOk = reactFocus.focusVisible === true;
      const vueOk = vueFocus.focusVisible === true;
      const same = sameFocusIdentity(reactFocus, vueFocus);
      record.method = {
        kind: 'keyboard.tab',
        tabs: {react: reactFocus.tabs, vue: vueFocus.tabs},
        target: describeCompact(reactFocus),
      };
      record.comparability = {
        focusVisible: {react: reactOk, vue: vueOk},
        sameTarget: same,
      };
      if (!reactOk || !vueOk) {
        return failRecord(
          record,
          `焦点态不可比（:focus-visible 官方=${reactOk} / Vue=${vueOk}）`,
        );
      }
      if (!same) {
        return failRecord(
          record,
          `焦点落点不一致（官方 ${describeCompact(reactFocus)} / Vue ${describeCompact(
            vueFocus,
          )}）`,
        );
      }
    } else {
      return skipRecord(record, `${state} 不是交互态`);
    }

    const capture = await capturePair({
      reactPage: clientPages.react.page,
      vuePage: clientPages.vue.page,
      diffPage,
      options,
      mode: {kind: 'static'},
    });
    record.clip = capture.clip;
    record.size = capture.size;
    record.diff = capture.diff;
    record.diffKind = classifyDiff(capture.diff);
    record.status = capture.pass ? 'pass' : 'fail';
    if (!capture.pass) writeFailureArtifacts(record, capture, key);
  } catch (error) {
    failRecord(record, `渲染/交互/比较异常: ${String(error?.message ?? error).slice(0, 400)}`);
  } finally {
    // 无论成功失败，都释放鼠标按键，避免污染后续状态。
    for (const page of [clientPages.react.page, clientPages.vue.page]) {
      try {
        await page.mouse.up();
      } catch {
        /* ignore */
      }
    }
    record.durationMs = Date.now() - startedAt;
  }
  return record;
}

/**
 * 键盘打开路径：用同一选择器在两侧聚焦触发器，再按 Enter。聚焦落点必须两侧
 * 身份一致（tag/稳定类/role/type），否则状态不可比。
 */
async function focusForOpen(clientPages, triggerSpec) {
  const selectors = (triggerSpec.target ?? '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
  const results = [];
  for (const [page, label] of [
    [clientPages.react.page, 'React'],
    [clientPages.vue.page, 'Vue'],
  ]) {
    const focused = await page.evaluate(
      ({selectors, describeSource, visibleSource}) => {
        const describe = eval(describeSource);
        const isVisible = eval(visibleSource);
        const stage = document.getElementById('stage');
        let target = null;
        for (const selector of selectors) {
          target = [...(stage?.querySelectorAll(selector) ?? [])].find(isVisible) ?? null;
          if (target) break;
        }
        if (!target) return {none: true};
        target.focus?.({preventScroll: true});
        return {none: false, ...describe(target)};
      },
      {selectors, describeSource: DESCRIBE_ELEMENT_FN, visibleSource: VISIBLE_FN},
    );
    if (!focused || focused.none) {
      return {ok: false, reason: `${label} 侧找不到可聚焦的打开触发器`};
    }
    results.push({label, focused});
  }
  const [reactFocus, vueFocus] = results;
  const same =
    reactFocus.focused.tag === vueFocus.focused.tag &&
    reactFocus.focused.stable.join(' ') === vueFocus.focused.stable.join(' ') &&
    (reactFocus.focused.role ?? '') === (vueFocus.focused.role ?? '') &&
    (reactFocus.focused.type ?? '') === (vueFocus.focused.type ?? '');
  if (!same) {
    return {
      ok: false,
      reason: `键盘打开焦点落点不一致（官方 ${describeCompact(
        reactFocus.focused,
      )} / Vue ${describeCompact(vueFocus.focused)}）`,
    };
  }
  return {ok: true, react: reactFocus.focused, vue: vueFocus.focused};
}

/** 打开态（客户端 CSR + 真实触发 + 浮层区域参与 clip）。 */
async function runOpenState({
  entry,
  triggerSpec,
  fixture,
  fixtureIndex,
  slug,
  descriptor,
  clientPages,
  diffPage,
  options,
}) {
  const displayName = componentDisplayName(descriptor);
  const key = componentKey(descriptor);
  const record = baseRecord({
    component: displayName,
    key,
    fixture: fixture?.name ?? '(fixture)',
    fixtureIndex,
    slug,
    state: 'open',
  });
  record.variant = triggerSpec.variant;
  const startedAt = Date.now();
  try {
    const mountErrors = await mountPair(clientPages, key, fixture.name, {
      keyboardModality: triggerSpec.trigger === 'auto',
    });
    if (mountErrors.length > 0) {
      return failRecord(record, `客户端挂载失败: ${mountErrors.join('；').slice(0, 500)}`);
    }
    let plan = null;
    if (triggerSpec.trigger !== 'auto') {
      plan = await planOpenAction(clientPages.react.page, triggerSpec);
      if (!plan) return skipRecord(record, '找不到打开态触发器');
      if (plan.skipReason) return skipRecord(record, plan.skipReason);
      if (triggerSpec.trigger === 'keyboard') {
        const focusResult = await focusForOpen(clientPages, triggerSpec);
        if (!focusResult.ok) {
          return failRecord(record, `打开触发器不可比：${focusResult.reason}`);
        }
        record.method = {
          kind: 'keyboard.focus+Enter',
          target: describeCompact(focusResult.react),
          ...(focusResult.tabs ? {tabs: focusResult.tabs} : {}),
        };
      } else {
        const hitReact = await hitTest(clientPages.react.page, plan);
        const hitVue = await hitTest(clientPages.vue.page, plan);
        if (!hitReact.ok || !hitVue.ok) {
          return failRecord(
            record,
            `打开触发器不可比（官方命中=${hitReact.ok} / Vue 命中=${hitVue.ok}）`,
          );
        }
        record.method = {
          kind: triggerSpec.trigger,
          point: plan.point.map(value => Math.round(value * 100) / 100),
          target: describeCompact(plan.target),
        };
      }
    } else {
      record.method = {kind: 'auto', target: 'props.isOpen'};
    }

    if (triggerSpec.trigger === 'keyboard') {
      for (const page of [clientPages.react.page, clientPages.vue.page]) {
        await page.keyboard.press('Enter');
      }
    } else {
      await applyOpenAction(clientPages.react.page, triggerSpec, plan);
      await applyOpenAction(clientPages.vue.page, triggerSpec, plan);
    }

    const [reactOpen, vueOpen] = await Promise.all([
      waitOverlay(clientPages.react.page, entry),
      waitOverlay(clientPages.vue.page, entry),
    ]);
    record.comparability = {
      overlay: {react: reactOpen.opened, vue: vueOpen.opened},
      waitMs: {react: reactOpen.elapsedMs, vue: vueOpen.elapsedMs},
    };
    if (!reactOpen.opened && !vueOpen.opened) {
      return skipRecord(record, '两侧均未出现浮层（该 fixture 无打开态，例如 isOpen=false）');
    }
    if (!reactOpen.opened || !vueOpen.opened) {
      // 打开行为本身不一致 → 先截证据再记 ❌（不只报"打不开"，还保留两侧画面）。
      const capture = await capturePair({
        reactPage: clientPages.react.page,
        vuePage: clientPages.vue.page,
        diffPage,
        options,
        mode: {kind: 'open', entry},
        overlaySelectors: entry.overlay,
      });
      record.clip = capture.clip;
      record.size = capture.size;
      record.diff = capture.diff;
      record.diffKind = classifyDiff(capture.diff);
      writeFailureArtifacts(record, capture, key);
      return failRecord(
        record,
        `打开态不可比（${triggerSpec.variant}）：浮层仅在${
          reactOpen.opened ? '官方 React' : 'Vue'
        }侧出现（等待 ${reactOpen.elapsedMs}/${vueOpen.elapsedMs}ms）`,
      );
    }

    // `auto` 打开没有触发器：焦点指示取决于「最后一次输入模态」。真实用户从键盘
    // 打开（Enter/Space）时是键盘模态；这里两侧执行同一个中性按键，把模态固定为
    // 键盘，避免把「一侧由 UA 聚焦、另一侧由脚本聚焦」的启发式差异当成视觉差异。
    if (entry.trigger === 'auto') {
      for (const page of [clientPages.react.page, clientPages.vue.page]) {
        await page.keyboard.press('Shift');
      }
      await Promise.all([waitFrames(clientPages.react.page), waitFrames(clientPages.vue.page)]);
    }
    const capture = await capturePair({
      reactPage: clientPages.react.page,
      vuePage: clientPages.vue.page,
      diffPage,
      options,
      mode: {kind: 'open', entry},
      overlaySelectors: entry.overlay,
    });
    record.clip = capture.clip;
    record.size = capture.size;
    record.diff = capture.diff;
    record.diffKind = classifyDiff(capture.diff);
    record.status = capture.pass ? 'pass' : 'fail';
    if (!capture.pass) {
      writeFailureArtifacts(record, capture, key);
      record.reason = record.diffKind;
    }
  } catch (error) {
    failRecord(record, `打开态异常: ${String(error?.message ?? error).slice(0, 400)}`);
  } finally {
    for (const page of [clientPages.react.page, clientPages.vue.page]) {
      try {
        await page.mouse.up();
      } catch {
        /* ignore */
      }
    }
    record.durationMs = Date.now() - startedAt;
  }
  return record;
}

function describeCompact(descriptor) {
  if (!descriptor) return null;
  if (descriptor.none) return 'body';
  const stable = descriptor.stable?.length ? '.' + descriptor.stable.join('.') : '';
  const type = descriptor.type ? `[type=${descriptor.type}]` : '';
  const role = descriptor.role ? `[role=${descriptor.role}]` : '';
  return `${descriptor.tag}${stable}${type}${role}`;
}

/** 组件级 disabled 覆盖评估：fixtures 已覆盖禁用态时跳过（首帧 L5 已比较）。 */
function assessDisabled(fixtures) {
  const names = fixtures
    .filter(fixture => fixture?.props?.isDisabled === true || fixture?.props?.disabled === true)
    .map(fixture => fixture.name);
  return {covered: names.length > 0, fixtures: names};
}

// =============================================================================
// 6. 单组件
// =============================================================================

async function runComponent({
  descriptor,
  fixtures,
  clientPages,
  diffPage,
  options,
}) {
  const displayName = componentDisplayName(descriptor);
  const key = componentKey(descriptor);
  const states = options.states;
  const openEntry = OPEN_REGISTRY[descriptor.dir] ?? OPEN_REGISTRY[descriptor.name] ?? null;
  const disabledInfo = assessDisabled(fixtures);
  const records = [];
  /**
   * `auto` 打开组件（Dialog：`isOpen` 由 props 驱动，客户端 CSR 一挂载就打开）
   * 没有独立的「默认 hover 态」：它与 open 是同一个可见状态，静态交互态在此
   * 组件上不适用（不伪造 DOM 去跑），统一由 open 状态覆盖。
   */
  const autoOpenComponent = openEntry?.trigger === 'auto';
  const staticStates = states.filter(state => INTERACTION_STATES.has(state));

  if (existsSync(join(ARTIFACT_DIR, key))) {
    rmSync(join(ARTIFACT_DIR, key), {recursive: true, force: true});
  }

  const fixtureTokens = String(options.fixturesFilter ?? '')
    .split(',')
    .map(token => token.trim().toLowerCase())
    .filter(Boolean);
  const selectedFixtures = fixtures
    .map((fixture, index) => ({fixture, index}))
    .filter(({fixture}) => {
      if (fixtureTokens.length === 0) return true;
      const name = String(fixture?.name ?? '').toLowerCase();
      return fixtureTokens.some(token => name.includes(token));
    });

  for (const {fixture, index} of selectedFixtures) {
    const fixtureName = fixture?.name ?? `(fixture-${index})`;
    const slug = fixtureSlug(fixture, index);

    for (const state of staticStates) {
      if (autoOpenComponent) {
        const record = skipRecord(
          baseRecord({
            component: displayName,
            key,
            fixture: fixtureName,
            fixtureIndex: index,
            slug,
            state,
          }),
          'auto 打开组件（isOpen 由 props 驱动）：默认可见状态就是 open，' +
            'hover/focus-visible/active 不适用（由 open 状态覆盖）',
        );
        records.push(record);
        logRecord(record, options);
        continue;
      }
      const record = await runStaticState({
        state,
        fixture: fixtureName,
        fixtureIndex: index,
        slug,
        descriptor,
        diffPage,
        clientPages,
        options,
      });
      records.push(record);
      logRecord(record, options);
    }

    if (states.includes('open')) {
      if (!openEntry) {
        const record = skipRecord(
          baseRecord({
            component: displayName,
            key,
            fixture: fixtureName,
            fixtureIndex: index,
            slug,
            state: 'open',
          }),
          '组件未登记打开态（无浮层触发动作；见 OPEN_REGISTRY）',
        );
        records.push(record);
        logRecord(record, options);
      } else {
        for (const triggerSpec of openTriggerSpecs(openEntry)) {
          const record = await runOpenState({
            entry: openEntry,
            triggerSpec,
            fixture,
            fixtureIndex: index,
            slug,
            descriptor,
            clientPages,
            diffPage,
            options,
          });
          records.push(record);
          logRecord(record, options);
        }
      }
    }
  }

  if (states.includes('disabled')) {
    const record = skipRecord(
      baseRecord({
        component: displayName,
        key,
        fixture: '(组件级)',
        fixtureIndex: -1,
        slug: 'disabled',
        state: 'disabled',
      }),
      disabledInfo.covered
        ? `fixtures 已覆盖禁用态（${disabledInfo.fixtures.join(', ')}），由首帧 L5 比较，不重复截图`
        : '无禁用交互目标（fixtures 未提供 isDisabled / disabled）',
    );
    record.coveredFixtures = disabledInfo.fixtures;
    records.push(record);
    logRecord(record, options);
  }

  const counts = summarizeRecords(records);
  const status =
    counts.failed > 0 ? 'fail' : counts.passed === 0 && counts.skipped > 0 ? 'skip' : 'pass';
  return {descriptor, displayName, key, openEntry, disabledInfo, records, counts, status};
}

function logRecord(record, options) {
  if (!options.verbose && record.status === 'pass') return;
  const badge = record.status === 'pass' ? '✅' : record.status === 'skip' ? '➖' : '❌';
  const detail = record.diff
    ? record.diff.sizeMismatch
      ? `尺寸不同 ${record.diff.sizeA?.join('×')} vs ${record.diff.sizeB?.join('×')}`
      : `${record.diff.diffRatioPct.toFixed(3)}%`
    : (record.reason ?? '');
  const stateLabel = record.variant && record.variant !== 'default'
    ? `${record.state}/${record.variant}`
    : record.state;
  console.log(`      ${badge} [${stateLabel}] ${record.fixture} — ${detail}`);
}

function summarizeRecords(records) {
  const out = {
    total: records.length,
    passed: 0,
    failed: 0,
    skipped: 0,
    byState: {},
  };
  for (const state of ALL_STATES) {
    out.byState[state] = {
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      maxDiffPct: 0,
      sizeMismatch: 0,
    };
  }
  for (const record of records) {
    const bucket = out.byState[record.state];
    if (!bucket) continue;
    bucket.total += 1;
    if (record.status === 'pass') {
      out.passed += 1;
      bucket.passed += 1;
    } else if (record.status === 'fail') {
      out.failed += 1;
      bucket.failed += 1;
    } else {
      out.skipped += 1;
      bucket.skipped += 1;
    }
    if (record.diff && !record.diff.sizeMismatch) {
      bucket.maxDiffPct = Math.max(bucket.maxDiffPct, record.diff.diffRatioPct);
    }
    if (record.diff?.sizeMismatch) bucket.sizeMismatch += 1;
  }
  return out;
}

// =============================================================================
// 7. 报告
// =============================================================================

const STATE_LABELS = {
  hover: 'hover（悬停）',
  'focus-visible': 'focus-visible（键盘焦点）',
  active: 'active（按下）',
  disabled: 'disabled（禁用）',
  open: 'open（打开态浮层）',
};

const STATE_DEFINITIONS = [
  ['`hover`', '鼠标移到组件主交互区中心（`#stage` 首个有盒子的顶层元素），等 CSS transition 结束后截图'],
  ['`focus-visible`', '从无焦点状态按一次 Tab（键盘模态）后的首个焦点停靠点；两侧断言 `:focus-visible` 与落点身份一致'],
  ['`active`', '同一坐标 `mouse.down` 后截图，再 `mouse.up`（按下态）'],
  ['`disabled`', 'fixtures 已覆盖禁用态时由首帧 L5 比较并在此登记（不重复截图）'],
  ['`open`', '浮层打开态：Tooltip=hover 触发、DropdownMenu=click 触发、Dialog=props.isOpen 挂载后自动打开；浮层区域参与 clip'],
];

/**
 * 人工归因（由本工具发现、写进报告与 docs/09 的结论）。
 * 生成报告时原样渲染；`report.json` 也会带上，便于追溯。
 */
const STATE_FINDINGS = [
  {
    component: 'Dialog',
    state: 'open',
    kind: 'fixed',
    title: '打开态 `display:none` + 缺共享焦点环 — 已修复（2 处 CSS + 1 处状态前提）',
    detail:
      '① 基础规则 `.astryx-dialog:not(.astryx-dialog__inline)`（特异性 0,2,0）的 `display:none` / `opacity:0` ' +
      '压过单类 `.astryx-dialog--open`（0,1,0），`showModal()` 后弹窗实际不可见（L2/L3/首帧 L5 都看不出来）→ ' +
      '打开态选择器改为 `.astryx-dialog.astryx-dialog--open`（与基础规则同级且在后）。' +
      '② 官方 dialog 根元素的 `focusOutlineProps.focusVisible` 共享焦点环在 Vue 版完全缺失（`docs/specs/css/Dialog.json` ' +
      '未登记该共享模块，写进 SFC 会被 L3 判「多余属性」）→ 按 Tooltip `tooltipFocusStyles.ts` 同模式新增 ' +
      '`Dialog/dialog-extra.css`（`index.ts` import，L3 扫描范围外、随构建产物分发）。' +
      '③ `auto` 打开无触发器，焦点环取决于最后输入模态；harness 在两侧执行同一中性按键，把模态固定为键盘。',
  },
  {
    component: 'DropdownMenu',
    state: 'open',
    kind: 'gap',
    title: '点击打开后立即关闭（G27：指针按压模型未移植）',
    detail:
      '真实鼠标按下会打开菜单，但随后的 click 被原生 `popover=auto` light-dismiss / 焦点转移关闭，' +
      '用户视角是「闪一下就没了」。官方 `useMenuPress` 的按压保持（抑制那次 click）未移植（既有 TEMP-PENDING 偏差的具体表现，' +
      'docs/09 G27），因此 `open/pointer` 在 Vue 侧始终「浮层仅在一侧出现」。',
  },
  {
    component: 'DropdownMenu',
    state: 'open',
    kind: 'gap',
    title: '菜单未锚定到触发器（G28：triggerEl 未接线）',
    detail:
      '`<Button :ref="setTriggerEl">` 拿到的是组件实例而非 HTMLElement，`setTriggerEl` 的 `instanceof HTMLElement` ' +
      '判定把它丢弃 → `triggerEl=null` → Layer 拿不到 anchor、trigger 上没有 `anchor-name`，菜单落在 popover ' +
      '默认位置（视口右下）。键盘打开路径（`open/keyboard`）的差异即此（0.13–0.75%），需用 Button 的 `expose.el` / `$el` 取真实元素。',
  },
  {
    component: 'CheckboxInput',
    state: 'active',
    kind: 'gap',
    title: 'fine-pointer 按压漆（G29，✅ 已修 2026-11-25）',
    kind: 'fixed',
    detail:
      '官方 press box 表面在鼠标按住时由 `pressFeedback` 控制器补画 `linear-gradient(on-surface 10%)`；' +
      'Vue 版此前 `paintsFinePointerPress` 恒 false。已在 CheckboxInput 内做最小 press-paint 接线' +
      '（pointerdown 写 `data-astryx-press="on"`、释放 `fading` 后按 `--duration-exit` 淡出 + 三层漆变量），' +
      '交互态 `active` 19/19 全部 0.000%。完整 `boxHold`（pressClaim/selectionLock/clickGuard）随 G1。',
  },
  {
    component: 'TextInput',
    state: 'hover / focus-visible / active',
    kind: 'gap',
    title: '客户端丢失 `.astryx-field` 根稳定类（G31：className: undefined 经 Vue DOM alias 清空 class）',
    detail:
      '`useFieldInputStyling` 返回的 container 对象总是带 `className: undefined`，经 `v-bind="fieldProps"` 落到 ' +
      'Field 根；Vue 的 DOM prop alias 把 `className` 当 `class` DOM property 写回（`el.className = undefined`），' +
      '在客户端把已经合并好的根类（`astryx-field` / `astryx-field--with-gap`）整体清空 → 客户端字段布局/焦点态与 SSR ' +
      '不一致（本矩阵 hover/active 因根类不同直接「交互计划不可比」，focus-visible 差 14–29%）。SSR 不受影响（server-renderer ' +
      '把 className 映射成 class 并跳过 undefined），所以首帧 L5 全绿。修法：container 只输出有值的键，或 Field 显式接管 `class`。' +
      '**受影响的是一整类 Field 组合输入**（Selector / TimeInput / DateInput / ComplexSelector 等），见 docs/09 G31。',
  },
  {
    component: '（打包元数据）',
    state: 'open',
    kind: 'gap',
    title: '客户端构建摇掉 i18n 副作用（G30：package.json sideEffects 缺 .ts）',
    detail:
      '`packages/core/package.json` 的 `sideEffects: ["**/*.css","**/*.vue"]` 让仅靠副作用生效的 `.ts` 模块可被摇掉：' +
      '客户端构建里 `i18n/translatingContext.ts` 的 `defaultTranslator.translate ??=` 被删除 → 组件内英文渲染成原始 key' +
      '（CheckboxInput 的 `required` 标记曾显示 `@astryx.field.required`）。SSR 不摇树、首帧 L5 不可见。' +
      'harness 的客户端 bundle 因此显式 `treeshake:false`（避免把打包问题混进逐像素判定），问题本身登记 docs/09 G30，' +
      '修法：`sideEffects` 增加 `**/*.ts` 或删除该字段。',
  },
];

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
  return `${region.width}×${region.height}@(${region.x},${region.y})`;
}

function markdownLinkTo(path) {
  const rel = relative(VISUAL_DIR, path).split(sep).join('/');
  return `[${rel}](${rel})`;
}

function buildReport({results, runMeta, thresholds, options}) {
  const lines = [];
  const allRecords = results.flatMap(result => result.records);
  const totals = summarizeRecords(allRecords);
  const failedComponents = results.filter(result => result.status === 'fail');
  const skippedComponents = results.filter(result => result.status === 'skip');
  const passingComponents = results.filter(
    result => result.status !== 'fail' && result.status !== 'skip',
  );

  lines.push('# L5 交互态视觉回归报告（parity:visual:states）');
  lines.push('');
  lines.push(
    '> 由 `scripts/parity/parity-visual-states.mjs` 自动生成，请勿手工编辑。' +
      '首帧 L5（`parity:visual`）只比较 SSR 首帧，本报告补齐**交互态**：' +
      'hover / focus-visible / active / disabled / open（打开态浮层）。',
  );
  lines.push('');
  lines.push('## 1. 运行信息');
  lines.push('');
  lines.push('| 项 | 值 |');
  lines.push('| --- | --- |');
  lines.push(`| 生成时间 | ${runMeta.generatedAt} |`);
  lines.push(`| Node | ${runMeta.nodeVersion} |`);
  lines.push(`| Playwright | ${runMeta.playwrightVersion} |`);
  lines.push(`| Chromium | ${runMeta.chromiumVersion} |`);
  lines.push(`| 视口 / DPR | ${VIEWPORT.width}×${VIEWPORT.height} / 1 |`);
  lines.push(`| 主题 | \`${THEME.name}\` / \`${THEME.mode}\`（两侧同一份 theme.css） |`);
  lines.push(`| 舞台宽度 | ${STAGE_WIDTH}px |`);
  lines.push(
    `| 判定 | 同尺寸 + 差异像素占比 ≤ ${thresholds.thresholdPct}%（通道差 > ${thresholds.channel} 记差异像素；> ${thresholds.strongDelta} 记强差异） |`,
  );
  lines.push(`| 状态矩阵 | ${options.states.map(state => `\`${state}\``).join(' / ')} |`);
  lines.push(`| 命令 | \`${runMeta.command}\` |`);
  lines.push(
    `| 覆盖 | ${results.length} 个组件 / ${allRecords.length} 条「fixture × 状态」记录` +
      `（fixtures 共 ${new Set(allRecords.map(record => record.component + '/' + record.fixture)).size} 条） |`,
  );
  lines.push(
    `| 客户端 bundle（交互态） | ${
      runMeta.client
        ? `React ${(runMeta.client.reactBytes / 1024).toFixed(0)}KB / Vue ${(
            runMeta.client.vueBytes / 1024
          ).toFixed(0)}KB（组件：${runMeta.client.components.join(', ')}）`
        : '未启用（本次没有 open 状态）'
    } |`,
  );
  lines.push('');
  lines.push('### CSS 装配（与首帧 L5 完全对称，两侧同一主题）');
  lines.push('');
  lines.push('| 侧 | 样式表 | 字节 |');
  lines.push('| --- | --- | --- |');
  lines.push(
    `| 官方 React | reset.css + astryx.css（全部编译后 StyleX）+ theme-neutral/theme.css + fonts.css | ${runMeta.css.reactBytes} |`,
  );
  lines.push(
    `| Vue | reset.css + tokens.css + 全部组件 SFC <style> + **同一份** theme-neutral/theme.css + fonts.css | ${runMeta.css.vueBytes} |`,
  );
  lines.push('');

  // ---- 方法 ----
  lines.push('## 2. 状态矩阵方法（两侧如何保证可比）');
  lines.push('');
  lines.push('交互态的最大风险是「两侧执行了不同的交互」——坐标差 1px、焦点落到不同元素、');
  lines.push('一侧还在过渡动画中截图，都会产生与实现无关的假差异。本工具的协议：');
  lines.push('');
  lines.push(
    '1. **同一份 fixtures / 同一套 slot 与 props 解释器**：与 `parity:dom` / `parity:visual` 共用 `*.fixtures.ts`，' +
      'React 侧 `createElement`、Vue 侧 `h()` 由同一份 schema 解释（文本 / 元素 schema / 数组）。',
  );
  lines.push(
    '2. **所有交互态都在两侧客户端挂载页面执行**：hover/focus-visible/active/open 统一在真实挂载后的' +
      '两侧 CSR 页面上施加（交互发生在 mount 之后——CheckboxInput 的 indicator hover 通道等状态接线' +
      '只在 onMounted 后存在；SSR 静态 DOM 上比较会产生实现无关的假差异）。SSR 首帧一致性由首帧 L5' +
      '（`parity:visual`）负责。两侧用同一配置的 Vite build 打包、同一组合方式注入页面；CSS / 主题 /' +
      `视口 / DPR / 字体 / locale / timezone 完全一致（视口 ${VIEWPORT.width}×${VIEWPORT.height}、DPR=1、neutral/light）。`,
  );
  lines.push(
    '3. **交互计划单侧计算、双侧执行**：目标元素的结构路径 + 屏幕坐标 + Tab 次数只在 **React 侧**计算一次，' +
      '然后**同一组坐标/操作**施加到两侧——相同 `mouse.move` 坐标、相同 `mouse.down`/`up` 时机、' +
      '相同 Tab 行为、相同等待时长。',
  );
  lines.push(
    '4. **每一步都有可比性断言**（失败即 ❌，不静默放过）：`document.elementFromPoint` 必须命中目标子树；' +
      'Tab 后的 `activeElement` 身份（tag / 稳定类 / role / type / name）两侧一致且 `:focus-visible` 为真；' +
      '打开态要求两侧在**同一超时**内都出现浮层。',
  );
  lines.push(
    '5. **同一帧**：截图 clip = 两侧外接盒的**并集**（打开态再并上浮层；Dialog 取整个视口以包含 `::backdrop`），' +
      '因此「元素位置/尺寸不同」也会被逐像素抓到，而不是各自截自己的元素把位移吃掉。',
  );
  lines.push(
    '6. **动画策略一致**：客户端挂载两帧后、输入前，将无限动画暂停在零时刻。截图一律 `animations:\'disabled\'`（有限动画/过渡快进到终态）+ `caret:\'hide\'`；' +
      '截图前额外等待两侧 transition-duration 的**较大值**（封顶 700ms），保证状态已稳定。',
  );
  lines.push(
    `7. **判定与首帧 L5 完全一致**：同尺寸，差异像素占比 ≤ ${thresholds.thresholdPct}%（通道差 > ${thresholds.channel} 记差异像素）。` +
      '通道差 > 32 记「强差异（真差异）」，其余记「软差异（抗锯齿噪声）」。**未放宽任何阈值**。',
  );
  lines.push('');
  lines.push('状态定义：');
  lines.push('');
  lines.push('| 状态 | 施加的交互 |');
  lines.push('| --- | --- |');
  for (const [label, detail] of STATE_DEFINITIONS) lines.push(`| ${label} | ${detail} |`);
  lines.push('');

  // ---- 摘要 ----
  lines.push('## 3. 摘要');
  lines.push('');
  lines.push(
    `「fixture × 状态」共 ${totals.total} 条：✅ ${totals.passed} · ❌ ${totals.failed} · ➖ ${totals.skipped}；` +
      `组件 ${passingComponents.length}/${results.length} 通过` +
      (failedComponents.length > 0
        ? `（未通过：${failedComponents.map(result => result.displayName).join(', ')}）`
        : '') +
      '。',
  );
  lines.push('');
  lines.push('| 状态 | 记录数 | ✅ | ❌ | ➖ | 最大差异率 | 尺寸不符 |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const state of ALL_STATES) {
    if (!options.states.includes(state)) continue;
    const bucket = totals.byState[state];
    lines.push(
      `| ${state} | ${bucket.total} | ${bucket.passed} | ${bucket.failed} | ${bucket.skipped} | ${fmtPct(
        bucket.maxDiffPct,
      )} | ${bucket.sizeMismatch || '—'} |`,
    );
  }
  lines.push('');
  lines.push('### 组件 × 状态矩阵');
  lines.push('');
  lines.push('单元格：`✅ 通过数 / 记录数`、`❌ 失败数 / 记录数`、`➖ 跳过数`；`—` = 该状态对组件不适用。');
  lines.push('');
  lines.push(
    `| 组件 | ${options.states.map(state => `\`${state}\``).join(' | ')} | 判定 |`,
  );
  lines.push(`| --- | ${options.states.map(() => '---').join(' | ')} | --- |`);
  for (const result of results) {
    const cells = options.states.map(state => {
      const bucket = result.counts.byState[state] ?? {total: 0, passed: 0, failed: 0, skipped: 0};
      if (bucket.total === 0) return '—';
      if (bucket.passed === 0 && bucket.failed === 0) return `➖ ${bucket.skipped}`;
      const parts = [
        bucket.failed > 0
          ? `❌ ${bucket.failed}/${bucket.total}`
          : `✅ ${bucket.passed}/${bucket.total}`,
      ];
      if (bucket.skipped > 0) parts.push(`➖ ${bucket.skipped}`);
      return parts.join(' · ');
    });
    const verdict =
      result.status === 'pass' ? '✅ 通过' : result.status === 'skip' ? '➖ 全部跳过' : '❌ 未通过';
    lines.push(`| ${result.displayName} | ${cells.join(' | ')} | ${verdict} |`);
  }
  lines.push('');

  // ---- 逐组件明细 ----
  lines.push('## 4. 逐组件逐状态明细');
  lines.push('');
  for (const result of results) {
    const verdict =
      result.status === 'pass' ? '✅ 通过' : result.status === 'skip' ? '➖ 全部跳过' : '❌ 未通过';
    lines.push(`### ${result.displayName} — ${verdict}`);
    lines.push('');
    if (result.openEntry) {
      lines.push(
        `> 打开态注册：trigger=\`${result.openEntry.trigger}\`、overlay=\`${result.openEntry.overlay.join(
          ', ',
        )}\`${result.openEntry.clip === 'viewport' ? '、clip=视口（含 ::backdrop）' : ''}。`,
      );
      lines.push('');
    } else {
      lines.push('> 该组件未登记打开态动作：`open` 状态记 ➖（不冒充覆盖）。');
      lines.push('');
    }
    if (options.states.includes('disabled')) {
      lines.push(
        result.disabledInfo.covered
          ? `> \`disabled\`：fixtures 已覆盖（${result.disabledInfo.fixtures
              .map(name => `\`${name}\``)
              .join('、')}），由首帧 L5 比较，本报告只登记。`
          : '> `disabled`：fixtures 未提供禁用态，无禁用交互目标。',
      );
      lines.push('');
    }
    for (const state of options.states) {
      const rows = result.records.filter(record => record.state === state);
      if (rows.length === 0) continue;
      const bucket = result.counts.byState[state];
      lines.push(
        `#### \`${state}\` — ✅ ${bucket.passed}/${bucket.total} · ❌ ${bucket.failed} · ➖ ${
          bucket.skipped
        } · 最大差异率 ${fmtPct(bucket.maxDiffPct)}`,
      );
      lines.push('');
      const allSkipped = rows.every(row => row.status === 'skip');
      if (allSkipped) {
        const reasons = [...new Set(rows.map(row => row.reason).filter(Boolean))];
        for (const reason of reasons) lines.push(`- ➖ ${reason}`);
        lines.push('');
        continue;
      }
      lines.push(
        '| fixture | 结果 | 官方尺寸 | Vue 尺寸 | 差异率 | 差异像素（强/软） | 最大差异区域 | 交互计划 / 可比性 | 证据 |',
      );
      lines.push('| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |');
      for (const row of rows) {
        const badge = row.status === 'pass' ? '✅' : row.status === 'skip' ? '➖' : '❌';
        const rate = row.diff
          ? row.diff.sizeMismatch
            ? '尺寸不同'
            : fmtPct(row.diff.diffRatioPct)
          : '—';
        const pixels =
          row.diff && !row.diff.sizeMismatch
            ? `${row.diff.hardPixels} / ${row.diff.softPixels}`
            : '—';
        const method = row.method
          ? (row.variant && row.variant !== 'default' ? `[${row.variant}] ` : '') +
            row.method.kind +
            (row.method.point ? ` @(${row.method.point.map(value => Math.round(value)).join(',')})` : '') +
            (row.method.tabs
              ? ` · Tab ${row.method.tabs.react}/${row.method.tabs.vue}`
              : '') +
            (row.method.target ? ` · ${row.method.target}` : '')
          : row.reason ?? '—';
        const evidence = row.artifacts.find(artifact => artifact.kind === 'diff')
          ? markdownLinkTo(row.artifacts.find(artifact => artifact.kind === 'diff').path)
          : row.artifacts.length > 0
            ? row.artifacts.map(artifact => markdownLinkTo(artifact.path)).join(' ')
            : '—';
        lines.push(
          `| ${row.fixture} | ${badge} | ${fmtSize(row.size?.react)} | ${fmtSize(row.size?.vue)} | ${rate} | ${pixels} | ${fmtRegion(
            row.diff?.region,
          )} | ${method} | ${evidence} |`,
        );
      }
      lines.push('');
    }
  }

  // ---- 真差异 ----
  const failures = allRecords.filter(record => record.status === 'fail');
  lines.push('## 5. 真差异、修复与登记');
  lines.push('');
  if (failures.length === 0) {
    lines.push('本次运行没有 ❌：所有状态的差异率均为 0 或阈值内（软差异噪声）。');
    lines.push('');
  } else {
    lines.push(`本次运行有 **${failures.length}** 条 ❌，按「能当场修的修 / 大的登记」处理：`);
    lines.push('');
    lines.push('| 组件 | 状态 | fixture | 差异率 | 归因 | 证据 |');
    lines.push('| --- | --- | --- | ---: | --- | --- |');
    for (const row of failures) {
      const evidence = row.artifacts.find(artifact => artifact.kind === 'diff');
      lines.push(
        `| ${row.component} | \`${row.state}${
          row.variant && row.variant !== 'default' ? '/' + row.variant : ''
        }\` | ${row.fixture} | ${
          row.diff?.sizeMismatch ? '尺寸不同' : fmtPct(row.diff?.diffRatioPct ?? 100)
        } | ${(row.reason ?? (row.diff ? classifyDiff(row.diff) : row.diffKind) ?? '—').replace(
          /\|/g,
          '\\|',
        )} | ${
          evidence ? markdownLinkTo(evidence.path) : '—'
        } |`,
      );
    }
    lines.push('');
  }
  lines.push('### 本工具发现的问题与处置');
  lines.push('');
  if (STATE_FINDINGS.length === 0) {
    lines.push('- 无（本次未登记人工归因）。');
  } else {
    for (const finding of STATE_FINDINGS) {
      const badge = finding.kind === 'fixed' ? '✅ 已修复' : '📌 登记缺口';
      lines.push(
        `- ${badge} **${finding.component} / \`${finding.state}\`** — ${finding.title}：${finding.detail}`,
      );
    }
  }
  lines.push('');
  lines.push('已登记到 [docs/09-known-gaps.md](../../docs/09-known-gaps.md) 的项见该文件 L5 段落；');
  lines.push('首帧 L5（`parity:visual`）覆盖不变，本工具只追加状态维度。');
  lines.push('');

  // ---- 覆盖与跳过 ----
  lines.push('## 6. 状态覆盖与跳过口径');
  lines.push('');
  lines.push(
    '- `➖` 是**合法跳过**，不是失败：无可见元素（无 hover 目标）、无 Tab 停靠点、' +
      'fixtures 已覆盖禁用态、组件未登记打开态、fixture 两侧都打不开（如 Dialog `isOpen=false`）。',
  );
  lines.push(
    '- `open` 只对本报告 §4 里标了「打开态注册」的组件执行；未登记组件记 ➖，**不冒充覆盖**。' +
      '新增浮层组件时在 `scripts/parity/parity-visual-states.mjs` 的 `OPEN_REGISTRY` 登记 trigger/target/overlay 即可。',
  );
  lines.push(
    '- `disabled` 不做强制伪造：禁用态只能由 props 产生，因此由 fixtures 覆盖并由首帧 L5 比较，' +
      '本报告登记覆盖情况（fixture 名单见 §4）。',
  );
  lines.push(
    '- 状态不可比（同坐标命中失败 / 焦点落点不同 / 一侧打不开浮层）一律记 ❌ 并写明原因——' +
      '这些正是交互实现差异，不能靠换坐标或换触发方式绕过。',
  );
  lines.push('');

  // ---- 限制 ----
  lines.push('## 7. 限制与未覆盖');
  lines.push('');
  lines.push(
    '- **交互态全部在客户端挂载后施加**：hover/focus-visible/active 由真实指针/键盘事件驱动，' +
      '因此也会覆盖「mount 后才接线」的状态（如 CheckboxInput 的 indicator hover 通道）；' +
      '由 JS 在 hover/focus 时**增删 DOM** 的浮层行为归入 `open` 状态。',
  );
  lines.push(
    '- **打开态用 CSR 而非 hydration**：两侧客户端从空容器渲染同一 fixture（首帧 SSR 一致性由首帧 L5 负责）。' +
      '浮层定位/入场动画的时序可能与真实带 hydration 的应用略有差异，但两侧条件完全一致。',
  );
  lines.push(
    '- **打开态组件注册表有限**（Tooltip / HoverCard / DropdownMenu / Popover / Dialog）；' +
      '其它浮层组件（如 InfoTip、ContextMenu、CommandPalette、Banner）需要时按同一协议登记。',
  );
  lines.push(
    '- **滚动/悬停位置**：按下/悬停坐标固定为组件主交互区中心（夹在视口内）；不覆盖长列表中段的行、' +
      '右键菜单、拖拽、键盘导航（方向键）等更复杂交互。',
  );
  lines.push(
    '- **图片资源仍为 1×1 占位**（与首帧 L5 一致）；图片内容不参与比较。',
  );
  lines.push(
    '- 与首帧 L5 相同：基线/截图对 Chromium 版本、系统字体回退、DPR 敏感；判定基准是「当场两侧对比」，不依赖历史基线。',
  );
  lines.push('');

  // ---- 建议命令 ----
  lines.push('## 8. 命令与接入建议');
  lines.push('');
  lines.push('```bash');
  lines.push('export PATH=$REPO_ROOT/.tools/node/bin:$PATH');
  lines.push('');
  lines.push('node scripts/parity/parity-visual-states.mjs                  # 10 个代表组件（默认）');
  lines.push('node scripts/parity/parity-visual-states.mjs Button Dialog    # 指定组件');
  lines.push('node scripts/parity/parity-visual-states.mjs --states=hover,focus-visible');
  lines.push('node scripts/parity/parity-visual-states.mjs --fixtures=default --verbose');
  lines.push('node scripts/parity/parity-visual.mjs                        # 首帧 L5（本工具不替代它）');
  lines.push('```');
  lines.push('');
  lines.push('建议由 Lead 在根 `package.json` 增加（本工具不修改共享文件）：');
  lines.push('');
  lines.push('```json');
  lines.push('"parity:visual:states": "node scripts/parity/parity-visual-states.mjs"');
  lines.push('```');
  lines.push('');
  lines.push(
    'CI 顺序建议：`typecheck → test → parity:css → parity:dom → parity:visual → parity:visual:states`' +
      '（状态矩阵默认 10 个代表组件，约数分钟；全量组件可按需 `--states=hover` 增量跑）。',
  );
  lines.push('');
  return lines.join('\n');
}

// =============================================================================
// 8. 报告 JSON
// =============================================================================

function buildReportJson({results, runMeta, thresholds, options}) {
  const allRecords = results.flatMap(result => result.records);
  const totals = summarizeRecords(allRecords);
  return {
    format: FORMAT,
    generatedAt: runMeta.generatedAt,
    environment: runMeta,
    theme: THEME,
    viewport: VIEWPORT,
    stageWidth: STAGE_WIDTH,
    thresholds,
    states: options.states,
    method: {
      protocol: [
        'same fixtures + same slot/props interpreter as parity:dom / parity:visual',
        'all states run on client-mounted pages (state wiring happens after mount); symmetric Vite builds on both sides',
        'interaction plan computed once on React side, applied to both sides with identical coordinates/waits',
        'comparability assertions: elementFromPoint hit test, activeElement identity, overlay presence within same timeout',
        'screenshot clip = union of both sides boxes (plus overlays / viewport for Dialog)',
        'animations:"disabled" + caret:"hide"; wait max transition duration of both sides (cap 700ms)',
      ],
      thresholds,
    },
    summary: {
      records: {
        total: totals.total,
        passed: totals.passed,
        failed: totals.failed,
        skipped: totals.skipped,
      },
      byState: totals.byState,
      components: {
        total: results.length,
        passed: results
          .filter(result => result.status !== 'fail' && result.status !== 'skip')
          .map(result => result.displayName),
        failed: results
          .filter(result => result.status === 'fail')
          .map(result => result.displayName),
        allSkipped: results
          .filter(result => result.status === 'skip')
          .map(result => result.displayName),
      },
    },
    findings: STATE_FINDINGS,
    results: results.map(result => ({
      component: result.displayName,
      key: result.key,
      status: result.status,
      openEntry: result.openEntry,
      disabled: result.disabledInfo,
      counts: result.counts,
      records: result.records.map(record => ({
        fixture: record.fixture,
        fixtureIndex: record.fixtureIndex,
        state: record.state,
        variant: record.variant ?? null,
        status: record.status,
        reason: record.reason,
        size: record.size,
        clip: record.clip,
        diff: record.diff,
        diffKind: record.diffKind ?? null,
        method: record.method,
        comparability: record.comparability,
        durationMs: record.durationMs,
        artifacts: record.artifacts.map(artifact => ({
          kind: artifact.kind,
          path: relative(ROOT, artifact.path),
        })),
      })),
    })),
  };
}

// =============================================================================
// 9. main
// =============================================================================

/** `--report-only`：从 report-states.json 读回记录并重写 md（改归因/文档时不用重跑浏览器）。 */
function rewriteReportFromJson() {
  if (!existsSync(REPORT_JSON)) {
    throw new HarnessError(`--report-only 需要已存在的 ${relative(ROOT, REPORT_JSON)}`);
  }
  const saved = JSON.parse(readFileSync(REPORT_JSON, 'utf8'));
  const results = saved.results.map(result => ({
    descriptor: {name: result.key, dir: result.key},
    displayName: result.component,
    key: result.key,
    openEntry: result.openEntry,
    disabledInfo: result.disabled,
    counts: result.counts,
    status: result.status,
    records: result.records.map(record => ({
      ...record,
      component: result.component,
      componentKey: result.key,
      artifacts: (record.artifacts ?? []).map(entry => {
        const raw = typeof entry === 'string' ? entry : entry.path;
        const kind =
          (typeof entry === 'object' && entry.kind) ||
          (/\.diff\.png$/.test(raw)
            ? 'diff'
            : /\.react\.png$/.test(raw)
              ? 'react'
              : /\.vue\.png$/.test(raw)
                ? 'vue'
                : 'diff');
        return {kind, path: resolve(ROOT, raw)};
      }),
    })),
  }));
  const options = {states: saved.states ?? ALL_STATES};
  const markdown = buildReport({
    results,
    runMeta: saved.environment,
    thresholds: saved.thresholds,
    options,
  });
  writeFileSync(REPORT_MD, markdown);
  console.log(`已由 report-states.json 重写 ${relative(ROOT, REPORT_MD)}（未跑浏览器）`);
}

async function main() {
  const {options, unknown} = parseArgs(process.argv.slice(2));
  if (unknown.length > 0) console.warn(`⚠️  忽略未知参数: ${unknown.join(' ')}（见 --help）`);
  if (options.help) {
    console.log(HELP);
    return;
  }
  if (options.reportOnly) {
    rewriteReportFromJson();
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
    console.log(`默认状态矩阵组件（${BASELINE_COMPONENTS.length}）:`);
    for (const name of BASELINE_COMPONENTS) {
      const found = descriptors.find(descriptor => descriptor.name.toLowerCase() === name.toLowerCase());
      console.log(`  ${found ? found.name : `${name}（缺 fixtures，将被跳过）`}`);
    }
    return;
  }

  let filters = options.filters.map(name => COMPONENT_ALIASES.get(name.toLowerCase()) ?? name);
  if (filters.length === 0) filters = [...BASELINE_COMPONENTS];
  let components;
  try {
    components = selectComponents(descriptors, filters);
  } catch (error) {
    console.error(`❌ 无法确定要校验的组件: ${error.message}`);
    process.exitCode = 2;
    return;
  }

  // ---- 依赖检查 ----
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
    const runtimeCss = await collectReactRuntimeCss();
    if (runtimeCss) {
      css.reactCss = Buffer.concat([
        css.reactCss,
        Buffer.from(`\n\n/* 官方运行时注入样式 */\n${runtimeCss}`, 'utf8'),
      ]);
    }
  } catch (error) {
    console.error(`❌ 样式装配失败: ${error.message}`);
    console.error('   提示：官方参考包缺失时运行 `node $PNPM setup:reference`。');
    process.exitCode = 2;
    return;
  }

  const require = createRequire(REFERENCE_PACKAGE);
  let vite;
  const playwrightVersion = (() => {
    try {
      return createRequire(join(ROOT, 'package.json'))('playwright/package.json').version;
    } catch {
      return 'unknown';
    }
  })();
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
  // 预加载全部组件（fixtures + Vue 组件 + 官方 React 导出校验），供客户端 bundle 与
  // 后续逐组件校验复用；加载失败的组件在逐组件阶段按原有 n/a / error 口径记录。
  const preparedComponents = [];
  {
    const reactCache = new Map();
    for (const descriptor of components) {
      try {
        const ReactComponent = await loadReactComponent(require, descriptor, reactCache);
        const loaded = await loadVueModule(vite, descriptor);
        preparedComponents.push({
          descriptor,
          fixtures: loaded.fixtures,
          VueComponent: loaded.component,
          ReactComponent,
        });
      } catch (error) {
        preparedComponents.push({
          descriptor,
          error: String(error?.message ?? error),
        });
      }
    }
  }

  // Vue 运行时注入样式的静态等价（见 §3）。静态页不执行组件 JS，必须补上，
  // 否则 focus-visible 等状态会把「Vue 真实运行时样式」误判成差异。
  let vueRuntimeStyleInfo = null;
  try {
    const vueRuntime = await collectVueRuntimeCss(vite);
    if (vueRuntime.css) {
      css.vueCss = Buffer.concat([
        css.vueCss,
        Buffer.from(`\n\n/* Vue 运行时注入样式（静态等价） */\n${vueRuntime.css}`, 'utf8'),
      ]);
    }
    vueRuntimeStyleInfo = {
      modules: VUE_RUNTIME_STYLE_MODULES.map(([modulePath]) => modulePath),
      bytes: Buffer.byteLength(vueRuntime.css),
      problems: vueRuntime.problems,
    };
  } catch (error) {
    console.warn(`⚠️  Vue 运行时样式收集失败（focus-visible 可能出现假差异）: ${error.message}`);
  }

  mkdirSync(VISUAL_DIR, {recursive: true});
  mkdirSync(ARTIFACT_DIR, {recursive: true});

  // ---- 客户端 bundle（所有状态都在客户端挂载页面上执行） ----
  const bundleCandidates = preparedComponents.filter(entry => !entry.error);
  const bundleDescriptors = bundleCandidates.map(entry => entry.descriptor);
  const interactionStatesRequested = options.states.some(
    state => INTERACTION_STATES.has(state) || state === 'open',
  );
  const needClient = interactionStatesRequested && bundleDescriptors.length > 0;
  let clientBundles = null;
  if (needClient) {
    try {
      const startedAt = Date.now();
      console.log(
        `  构建客户端 bundle（${bundleDescriptors.length} 个组件：${bundleDescriptors
          .map(descriptor => descriptor.name)
          .join(', ')}）…`,
      );
      const [reactBundle, vueBundle] = await Promise.all([
        buildClientBundle({kind: 'react', components: bundleDescriptors, require}),
        buildClientBundle({kind: 'vue', components: bundleDescriptors, require}),
      ]);
      clientBundles = {react: reactBundle, vue: vueBundle};
      console.log(
        `  ✅ 客户端 bundle：React ${(reactBundle.length / 1024).toFixed(0)}KB / Vue ${(
          vueBundle.length / 1024
        ).toFixed(0)}KB（${Date.now() - startedAt}ms）\n`,
      );
    } catch (error) {
      console.error(`❌ 客户端 bundle 构建失败（交互态不可跑）: ${error.message}`);
      await vite.close();
      process.exitCode = 2;
      return;
    }
  }

  // ---- 浏览器 ----
  let browser;
  let context;
  let diffPage;
  let clientPages = null;
  try {
    browser = await chromium.launch({args: PARITY_CHROMIUM_ARGS});
    context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
      colorScheme: THEME.mode,
      reducedMotion: 'no-preference',
      locale: 'en-US',
      timezoneId: 'UTC',
    });
    // 交互态会真的按下/松开鼠标：拦截离开 harness 源的请求，避免 fixtures 里的
    // `href` 链接把常驻页面导航走（见 installNavigationGuard）。
    await context.route('**/*', route => {
      const url = route.request().url();
      if (url.startsWith(HARNESS_ORIGIN)) return route.fallback();
      return route.abort();
    });
    diffPage = await context.newPage();
    if (needClient) {
      const assets = new Map([
        [
          CLIENT_SCRIPT_PATH,
          {contentType: 'text/javascript; charset=utf-8', body: clientBundles.react},
        ],
      ]);
      const vueAssets = new Map([
        [
          CLIENT_SCRIPT_PATH,
          {contentType: 'text/javascript; charset=utf-8', body: clientBundles.vue},
        ],
      ]);
      clientPages = {
        react: await exposeSidePage({
          context,
          cssBuffer: css.reactCss,
          label: 'React/交互态',
          runtimeScripts: [CLIENT_SCRIPT_PATH],
          runtimeAssets: assets,
        }),
        vue: await exposeSidePage({
          context,
          cssBuffer: css.vueCss,
          label: 'Vue/交互态',
          runtimeScripts: [CLIENT_SCRIPT_PATH],
          runtimeAssets: vueAssets,
        }),
      };
      await installNavigationGuard(clientPages.react.page);
      await installNavigationGuard(clientPages.vue.page);
      for (const side of [clientPages.react, clientPages.vue]) {
        const ready = await side.page.evaluate(() => window.__PARITY_CLIENT_READY__ === true);
        if (!ready) {
          throw new HarnessError(
            `${side.label} 客户端 bundle 未执行（脚本加载失败？）\n  ${(side.pageErrors ?? [])
              .slice(0, 5)
              .join('\n  ')}`,
          );
        }
      }
    }
  } catch (error) {
    console.error(`❌ 启动 Chromium / harness 页面失败: ${error.message}`);
    console.error('   提示：node_modules/.bin/playwright install chromium');
    await vite.close();
    process.exitCode = 2;
    return;
  }

  const runMeta = {
    generatedAt: new Date().toISOString(),
    command: `node scripts/parity/parity-visual-states.mjs ${process.argv.slice(2).join(' ')}`.trim(),
    nodeVersion: process.version,
    playwrightVersion,
    chromiumVersion: browser.version(),
    viewport: VIEWPORT,
    theme: THEME,
    stageWidth: STAGE_WIDTH,
    states: options.states,
    css: {
      reactBytes: css.reactCss.length,
      vueBytes: css.vueCss.length,
    },
    vueRuntimeStyles: vueRuntimeStyleInfo,
    client: clientBundles
      ? {
          reactBytes: clientBundles.react.length,
          vueBytes: clientBundles.vue.length,
          components: bundleDescriptors.map(descriptor => descriptor.name),
          mode: '所有交互态都在客户端挂载页面执行（SSR 首帧由 parity:visual 覆盖）',
        }
      : null,
  };
  const thresholds = {
    thresholdPct: options.thresholdPct,
    channel: options.channel,
    strongDelta: options.strongDelta,
  };

  console.log('parity:visual:states (L5 交互态) — 两侧同 fixtures / 同交互脚本 / 同帧比较');
  console.log(
    `组件 ${components.length} 个 · 状态 ${options.states.join(', ')} · 视口 ${VIEWPORT.width}×${VIEWPORT.height} · ` +
      `主题 ${THEME.name}/${THEME.mode} · 阈值 ${thresholds.thresholdPct}%（通道 ${thresholds.channel}）`,
  );
  console.log(
    `CSS：官方 ${(css.reactCss.length / 1024).toFixed(0)}KB / Vue ${(css.vueCss.length / 1024).toFixed(
      0,
    )}KB\n`,
  );

  const results = [];
  try {
    for (const prepared of preparedComponents) {
      const descriptor = prepared.descriptor;
      const displayName = componentDisplayName(descriptor);
      console.log(`  ${displayName}`);
      const startedAt = Date.now();
      if (prepared.error) {
        const message = prepared.error;
        // 与首帧 L5 相同口径：官方无对应 React 导出 / fixtures 为空 → n/a；
        // 其它（Vue 模块/fixtures 真的加载失败）→ error。
        const isNa = /官方包中找不到导出|not a function|is not a function|未导出非空的 fixtures 数组/i.test(
          message,
        );
        const record = isNa
          ? skipRecord(
              baseRecord({
                component: displayName,
                key: componentKey(descriptor),
                fixture: '(组件级)',
                fixtureIndex: -1,
                slug: 'load-na',
                state: options.states[0] ?? 'hover',
              }),
              `n/a（官方无对应 React 导出或 fixtures 为空）：${message.slice(0, 200)}`,
            )
          : failRecord(
              baseRecord({
                component: displayName,
                key: componentKey(descriptor),
                fixture: '(组件级)',
                fixtureIndex: -1,
                slug: 'load-error',
                state: options.states[0] ?? 'hover',
              }),
              `无法加载组件/fixtures: ${message.slice(0, 400)}`,
            );
        results.push({
          descriptor,
          displayName,
          key: componentKey(descriptor),
          openEntry: null,
          disabledInfo: {covered: false, fixtures: []},
          records: [record],
          counts: summarizeRecords([record]),
          status: isNa ? 'na' : 'fail',
          loadError: isNa ? null : message,
        });
        console.log(`    ${isNa ? '➖' : '❌'} ${message.slice(0, 200)}\n`);
        continue;
      }
      const result = await runComponent({
        descriptor,
        fixtures: prepared.fixtures,
        clientPages,
        diffPage,
        options,
      });
      results.push(result);
      const verdict = result.status === 'pass' ? '✅' : result.status === 'skip' ? '➖' : '❌';
      console.log(
        `    ── ${verdict} 记录 ${result.counts.total}：✅ ${result.counts.passed} / ❌ ${
          result.counts.failed
        } / ➖ ${result.counts.skipped}（${Date.now() - startedAt}ms）\n`,
      );
    }
  } finally {
    await browser.close();
    await vite.close();
  }

  // ---- 写报告 ----
  const report = buildReport({results, runMeta, thresholds, options});
  writeFileSync(REPORT_MD, report);
  const reportJson = buildReportJson({results, runMeta, thresholds, options});
  writeFileSync(REPORT_JSON, JSON.stringify(reportJson, null, 2));

  const totals = summarizeRecords(results.flatMap(result => result.records));
  const failedComponents = results.filter(result => result.status === 'fail');
  console.log('──────────────────────────────────────────────');
  console.log(
    `结果: 记录 ✅ ${totals.passed} / ❌ ${totals.failed} / ➖ ${totals.skipped} · ` +
      `组件 ${results.length - failedComponents.length}/${results.length} 通过` +
      (failedComponents.length > 0
        ? ` · 未通过 ${failedComponents.length}（${failedComponents
            .map(result => result.displayName)
            .join(', ')}）`
        : ''),
  );
  const artifactCount = results.reduce(
    (sum, result) =>
      sum + result.records.reduce((count, record) => count + record.artifacts.length, 0),
    0,
  );
  if (artifactCount > 0) console.log(`差异截图: docs/visual/artifacts-states/（${artifactCount} 张）`);
  console.log('报告: docs/visual/report-states.md（+ report-states.json）');
  if (totals.failed > 0) process.exitCode = 1;
}

const isDirectRun =
  process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isDirectRun) {
  main().catch(error => {
    if (error instanceof HarnessError) {
      console.error(`❌ parity:visual:states 失败: ${error.message}`);
    } else {
      console.error(`❌ parity:visual:states 失败: ${error?.stack ?? error}`);
    }
    process.exitCode = 2;
  });
}
