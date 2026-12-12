// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/hitArea.ts（1464 行）

/**
 * @file hitArea.ts
 * @input 目标的 rect 与邻居 rect（或对一个活控件来说：元素与它周围的页面）
 * @output 触摸命中带：目标能向 44px 各边扩张多远而不抢走更近邻居的轻点。
 *   `clampedHitInsets` / `resolveHitTarget` 用 rect 回答；`watchHitArea` 在
 *   主指针为 coarse 时保持一个控件的 insets 存活；`groupGrowth` 由组的边缘
 *   成员算出组的盒子（成员没到的边收缩成负 growth）；`INTERACTIVE_SELECTOR`
 *   列出轻点能落在什么上；`screenScale` 读变换把盒子缩了多少、
 *   `layoutSize` 读盒子未变换的尺寸。
 * @position Core 内部工具（官方不从 `@astryxdesign/core/utils` 导出）。在按下
 *   开始时自行测量动作的组传 `resolveHitTarget`；独立控件把 `watchHitArea` 的
 *   insets 写进不可见的 coarse-only 命中层（`internal/touchHitArea.stylex.ts`
 *   的 `layer` / `layerBelowChildren`，Vue 侧由各组件 `<style>` 的
 *   `@media (pointer: coarse)` 伪元素带实现）。
 *
 * 手指需要 44 × 44 px 的目标，但控件在手机上不一定能变大，命中区又绝不能抢
 * 邻居的轻点。每边向最小值扩张，并在「到该侧最近邻居的间隙的一半」停住，因此
 * 轻点永远归更近的目标。CSS 看不到邻居，所以活控件要测量：只在主指针 coarse 时、
 * 只在屏内、每帧一次读取且预算 4 ms。首次测量前 insets 为 0，首屏绝不重叠。
 * insets 是控件自身盒子里的长度，因此测量用它的 layout px；从更小 scale 打开的
 * 层随后保持它稳定下来时的尺寸的 insets。
 *
 * 官方依赖的 `utils/inputStream` 只用到「每 window 每种事件一个共享 capture
 * 监听」这一子集，内联在本文件末尾（`subscribeInput`）；`sharedRealm` 的多副本
 * 共享按仓库约定降级为模块单例（见 docs/parity/composables.md）。
 */

import {isElement} from './nodeType';
import {
  flushMutations,
  observeContent,
  observeMutations,
} from './sharedMutationObserver';

/** 客户端像素坐标的 rect。 */
export interface HitRect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** 命中区在各侧超出目标多少 px。 */
export interface HitInsets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/** 最小触摸目标，px（Apple 的 44 pt）。 */
export const MIN_TOUCH_TARGET = 44;

/** 不扩张：命中区就是目标本身。 */
export const NO_HIT_INSETS: HitInsets = {top: 0, right: 0, bottom: 0, left: 0};

/**
 * `writeHitInsets` 写入的自定义属性（px），供 coarse-only 命中层读取
 * （`inset: calc(var(--astryx-hit-inset-top, 0px) * -1) ...`）。
 */
export const HIT_INSET_PROPERTIES = {
  top: '--astryx-hit-inset-top',
  right: '--astryx-hit-inset-right',
  bottom: '--astryx-hit-inset-bottom',
  left: '--astryx-hit-inset-left',
} as const;

/**
 * 两个 rect 在各轴上的间隙：该轴分开为正，投影重叠为负。
 */
function gaps(a: HitRect, b: HitRect): {x: number; y: number} {
  return {
    x: Math.max(b.left - a.right, a.left - b.right),
    y: Math.max(b.top - a.bottom, a.top - b.bottom),
  };
}

function grown(rect: HitRect, insets: HitInsets): HitRect {
  return {
    left: rect.left - insets.left,
    top: rect.top - insets.top,
    right: rect.right + insets.right,
    bottom: rect.bottom + insets.bottom,
  };
}

function intersects(a: HitRect, b: HitRect): boolean {
  return (
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  );
}

/** `rect` 各轴向 `minSize` 居中扩张多少（未裁剪）。 */
export function centeredGrowth(rect: HitRect, minSize: number): HitInsets {
  const x = Math.max(0, (minSize - (rect.right - rect.left)) / 2);
  const y = Math.max(0, (minSize - (rect.bottom - rect.top)) / 2);
  return {top: y, right: x, bottom: y, left: x};
}

/**
 * 组的盒子在任何邻居阻止前各边能扩张多少：与该边成员向 `minSize` 的 growth
 * 一样远。因此端成员的命中区会像独立控件一样伸到组外。伸过边缘成员的边收缩到
 * 该成员扩张后的边缘，即负 growth。于是比成员更宽的盒子只覆盖成员的命中区。
 */
export function groupGrowth(
  group: HitRect,
  members: ReadonlyArray<HitRect>,
  minSize: number = MIN_TOUCH_TARGET,
): HitInsets {
  if (members.length === 0) {
    return NO_HIT_INSETS;
  }
  const insets = {
    top: -Infinity,
    right: -Infinity,
    bottom: -Infinity,
    left: -Infinity,
  };
  for (const member of members) {
    const own = centeredGrowth(member, minSize);
    insets.top = Math.max(insets.top, own.top - (member.top - group.top));
    insets.right = Math.max(
      insets.right,
      own.right - (group.right - member.right),
    );
    insets.bottom = Math.max(
      insets.bottom,
      own.bottom - (group.bottom - member.bottom),
    );
    insets.left = Math.max(insets.left, own.left - (member.left - group.left));
  }
  return insets;
}

/**
 * `target` 各边能扩张多少：每轴向 `minSize` 居中扩张，且每侧不超过到邻居
 * 间隙的一半。邻居在「任一方按 `minSize` 全扩张就会伸进对方的半边间隙」，或
 * 两者完整区域会相接时算数；它挡住面对它的那一侧，或对两轴都分开的邻居
 * （对角）挡住间隙更大的一侧。`full` 替换居中 growth（`groupGrowth` 给组的
 * 盒子）。这个判定只依赖两个 rect，因此邻居对目标会得到同样结论，两者命中区
 * 永不重叠。与目标重叠的邻居（祖先、覆盖层）不在旁边，不挡任何边。
 */
export function clampedHitInsets(
  target: HitRect,
  neighbours: ReadonlyArray<HitRect>,
  minSize: number = MIN_TOUCH_TARGET,
  full: HitInsets = centeredGrowth(target, minSize),
): HitInsets {
  if (
    full.top === 0 &&
    full.right === 0 &&
    full.bottom === 0 &&
    full.left === 0
  ) {
    return NO_HIT_INSETS;
  }
  const insets = {...full};
  for (const rect of neighbours) {
    const gap = gaps(target, rect);
    if (gap.x < 0 && gap.y < 0) {
      continue;
    }
    // 间隙各一半：那一边的轻点归更近的那个。
    const half = {
      top: Math.max(0, gap.y) / 2,
      right: Math.max(0, gap.x) / 2,
      bottom: Math.max(0, gap.y) / 2,
      left: Math.max(0, gap.x) / 2,
    };
    // 任一方全扩张会伸进对方的半边，或两者完整区域相接（宽目标与高目标
    // 对角相邻）。
    const reach = grown(target, full);
    const neighbourReach = grown(rect, centeredGrowth(rect, minSize));
    const crosses =
      intersects(reach, grown(rect, half)) ||
      intersects(neighbourReach, grown(target, half)) ||
      intersects(reach, neighbourReach);
    if (!crosses) {
      continue;
    }
    if (gap.x >= gap.y) {
      if (rect.left >= target.right) {
        insets.right = Math.min(insets.right, half.right);
      } else {
        insets.left = Math.min(insets.left, half.left);
      }
    } else {
      if (rect.top >= target.bottom) {
        insets.bottom = Math.min(insets.bottom, half.bottom);
      } else {
        insets.top = Math.min(insets.top, half.top);
      }
    }
  }
  return insets;
}

function contains(rect: HitRect, x: number, y: number): boolean {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function distanceTo(rect: HitRect, x: number, y: number): number {
  const dx = Math.max(rect.left - x, 0, x - rect.right);
  const dy = Math.max(rect.top - y, 0, y - rect.bottom);
  return Math.hypot(dx, dy);
}

/**
 * 点 (x, y) 的轻点归 `rects` 里的哪个：最近的目标（两个目标重叠时中心更近的
 * 那个），且轻点要落在该目标向 `minSize` 的 growth 内；否则 -1。既然按最近算，
 * 它就在该目标一侧（含角）。供按下开始时自行测量动作的组使用。
 */
export function resolveHitTarget(
  x: number,
  y: number,
  rects: ReadonlyArray<HitRect>,
  minSize: number = MIN_TOUCH_TARGET,
): number {
  let nearest = -1;
  let nearestDistance = Infinity;
  rects.forEach((rect, index) => {
    const distance =
      distanceTo(rect, x, y) * 1e6 +
      Math.hypot(
        x - (rect.left + rect.right) / 2,
        y - (rect.top + rect.bottom) / 2,
      );
    if (distance < nearestDistance) {
      nearest = index;
      nearestDistance = distance;
    }
  });
  if (nearest === -1) {
    return -1;
  }
  const rect = rects[nearest];
  if (rect == null) {
    return -1;
  }
  return contains(grown(rect, centeredGrowth(rect, minSize)), x, y) ? nearest : -1;
}

/** 把 `HIT_INSET_PROPERTIES` 写到 `element` 上。 */
export function writeHitInsets(element: HTMLElement, insets: HitInsets): void {
  for (const side of ['top', 'right', 'bottom', 'left'] as const) {
    element.style.setProperty(HIT_INSET_PROPERTIES[side], `${insets[side]}px`);
  }
}

// --- 活控件 -----------------------------------------------------------------

/** 轻点能落在什么上：命中区不能抢走的邻居。 */
export const INTERACTIVE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'summary',
  'label[for]',
  '[contenteditable=""]',
  '[contenteditable="true"]',
  '[role="button"]',
  '[role="link"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="treeitem"]',
  '[role="combobox"]',
  '[role="textbox"]',
  '[role="searchbox"]',
  '[role="spinbutton"]',
  '[role="option"]',
  '[role="slider"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const TOUCH_QUERY = '(pointer: coarse)';

/**
 * 一帧的 pass 花在控件上的时间上限，ms，在它一次性读取页面之后：页面带着上百
 * 个控件出现时，分摊到几帧而不是一次长任务。
 */
const FRAME_BUDGET_MS = 4;

/**
 * 控件父级的文本或子节点变化后，要静止多久控件才重新测量，ms：控件旁边的
 * 标签或链接可以在不改变控件或父级尺寸的情况下移动。
 */
const CONTENT_SETTLE_MS = 100;

/**
 * 浏览器不发 `scrollend` 时，页面要多久没有 scroll 事件才跑一次 pass，ms。
 */
const SCROLL_STILL_MS = 150;

const PASSIVE_CAPTURE = {capture: true, passive: true} as const;

/**
 * 能改变 `INTERACTIVE_SELECTOR` 匹配集合的 mutation：元素增删移动，以及它读取
 * 的属性。
 */
const CANDIDATE_MUTATIONS: MutationObserverInit = {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: [
    'href',
    'type',
    'for',
    'contenteditable',
    'role',
    'tabindex',
  ],
};

function now(): number {
  return typeof performance === 'undefined' ? Date.now() : performance.now();
}

interface Watch {
  readonly element: Element;
  readonly minSize: number;
  readonly ownsDescendantTouches: boolean;
  readonly growth?: (
    target: HitRect,
    toLayout: (rect: HitRect) => HitRect,
  ) => HitInsets;
  readonly checkAtPress: boolean;
  readonly onInsets: (insets: HitInsets) => void;
  isVisible: boolean;
  last: HitInsets;
  /** 一个 pass 读取它之前要等的祖先动画。 */
  readonly heldBy: Set<Animation>;
}

/** 每个被观察的元素：它的 watches，以及 coarse 时观察它的东西。 */
interface Watched {
  readonly watches: Set<Watch>;
  /** 撤销元素的观察；指针为 fine 时为 null。 */
  release: (() => void) | null;
  /** 已武装的一次性点击吞噬器，若某次触摸更近邻居。 */
  disarm: (() => void) | null;
}

const watched = new Map<Element, Watched>();
const pending = new Set<Watch>();
const observedSizes = new WeakMap<Element, string>();
const scopeTimers = new Map<Element, ReturnType<typeof setTimeout>>();
let frame: number | null = null;
let view: Window | null = null;
/** 共享按下监听器所在 document，在它正在某个 document 上时。 */
let pressDocument: Document | null = null;
let pointer: MediaQueryList | null = null;
let visibility: IntersectionObserver | null = null;
let resize: ResizeObserver | null = null;
let isCoarse = false;
/**
 * 页面的交互元素。新增子树、属性变化或 watch 变化时更新；一次读取会把离开
 * 页面的元素丢掉。于是页面只匹配一次。
 */
let interactive: Set<Element> | null = null;
let interactiveDocument: Document | null = null;
let stopInteractiveWatch: (() => void) | null = null;
/**
 * 页面的滚动闸门，一份给每份 Core。它从 scroll 到末尾或一个静止拍知道页面是否
 * 在滚动。观察它的每份副本把「滚动结束时跑什么」加进来。
 *
 * 官方用 `sharedState('utils/hit-area/scroll-gate', ...)` 在同页多份 Core 副本
 * 间共享；Vue 仓库按既有约定使用模块单例（单副本行为一致）。
 */
const scrollGate = {
  isScrolling: false,
  timer: undefined as ReturnType<typeof setTimeout> | undefined,
  stop: null as (() => void) | null,
  onEnd: new Set<() => void>(),
};

function stopWatchingInteractive(): void {
  stopInteractiveWatch?.();
  stopInteractiveWatch = null;
  interactiveDocument = null;
  interactive = null;
}

function sameInsets(a: HitInsets, b: HitInsets): boolean {
  return (
    a.top === b.top &&
    a.right === b.right &&
    a.bottom === b.bottom &&
    a.left === b.left
  );
}

function deliver(watch: Watch, insets: HitInsets): void {
  if (sameInsets(watch.last, insets)) {
    return;
  }
  watch.last = insets;
  watch.onInsets(insets);
}

/** `candidate` 是否是控件本身，或它的一部分。 */
function isOwn(watch: Watch, candidate: Element): boolean {
  const {element} = watch;
  if (
    candidate === element ||
    candidate.contains(element) ||
    element.contains(candidate)
  ) {
    return true;
  }
  // 控件自己的 <label for> 切换它：不是邻居。
  const control = (candidate as HTMLLabelElement).control;
  return control != null && element.contains(control);
}

/**
 * 元素的 client rect 的普通对象：pass 要把每个控件与每个候选比较，DOMRect 的
 * getter 比字段贵得多。
 */
function plainRect(element: Element): HitRect {
  const {left, top, right, bottom} = element.getBoundingClientRect();
  return {left, top, right, bottom};
}

/** 被周围变换留下、仍是 layout 尺寸的盒子。 */
const UNSCALED = {x: 1, y: 1} as const;

/**
 * `screenScale` 视为未缩放的容差。`pixels`：盒子与整像素 offset size 相差不
 * 超过这么多像素时，不做样式查询直接读（0 关闭该捷径）。`ratio`：小于它离 1
 * 的缩放。
 */
export interface ScreenScaleTolerance {
  readonly pixels: number;
  readonly ratio: number;
}

/** 盒子在屏上一个轴的 scale：client 尺寸 / layout 尺寸。 */
function axisScale(onScreen: number, layout: number, ratio: number): number {
  if (!(layout > 0) || !(onScreen > 0)) {
    return 1;
  }
  const scale = onScreen / layout;
  // 容差内离 1 足够近，盒子就是 layout 尺寸。
  return Math.abs(scale - 1) < ratio ? 1 : scale;
}

/**
 * 命中区：与 layout 尺寸相差一像素内的盒子读作未缩放，把 inset 误差限制在
 * 约一像素并跳过样式查询。
 */
const HIT_AREA_TOLERANCE: ScreenScaleTolerance = {pixels: 1, ratio: 1e-3};

/**
 * 盒子 border-box 的 layout px 尺寸，来自 computed style。变换不改变它，它
 * 保留缩放后的 rect 因浏览器取整丢掉的亚像素尺寸。样式没有像素 width 时为
 * null。
 */
export function layoutSize(
  element: Element,
): {width: number; height: number} | null {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  if (style == null || !style.width.endsWith('px')) {
    return null;
  }
  const px = (value: string) => Number.parseFloat(value) || 0;
  const isContentBox = style.boxSizing !== 'border-box';
  return {
    width:
      px(style.width) +
      (isContentBox
        ? px(style.paddingLeft) +
          px(style.paddingRight) +
          px(style.borderLeftWidth) +
          px(style.borderRightWidth)
        : 0),
    height:
      px(style.height) +
      (isContentBox
        ? px(style.paddingTop) +
          px(style.paddingBottom) +
          px(style.borderTopWidth) +
          px(style.borderBottomWidth)
        : 0),
  };
}

/**
 * `element` 周围的变换在屏上把它的盒子缩了多少，按轴。从更小 scale 打开的层会
 * 缩放里面的每个 rect，而 layout 盒子保持层稳定下来的尺寸。只预期 scale：
 * 旋转/斜切的盒子会读成更大的 scale。
 */
export function screenScale(
  element: Element,
  onScreen: HitRect,
  tolerance: ScreenScaleTolerance,
): {x: number; y: number} {
  // offset size 是 layout 尺寸的整像素，不受变换影响，且不需要样式解析。
  // 没有它的盒子（如 SVG 元素或 jsdom 盒子）读作未缩放。
  const box = element as Partial<HTMLElement>;
  const offsetWidth = box.offsetWidth ?? 0;
  const offsetHeight = box.offsetHeight ?? 0;
  if (offsetWidth === 0 || offsetHeight === 0) {
    return UNSCALED;
  }
  // 与 layout 尺寸相差 `tolerance.pixels` 内时读作未缩放。其它盒子从
  // computed style 读精确尺寸。
  if (
    tolerance.pixels > 0 &&
    Math.abs(onScreen.right - onScreen.left - offsetWidth) <=
      tolerance.pixels &&
    Math.abs(onScreen.bottom - onScreen.top - offsetHeight) <= tolerance.pixels
  ) {
    return UNSCALED;
  }
  const size = layoutSize(element);
  if (size == null) {
    return UNSCALED;
  }
  const {width, height} = size;
  return {
    x: axisScale(onScreen.right - onScreen.left, width, tolerance.ratio),
    y: axisScale(onScreen.bottom - onScreen.top, height, tolerance.ratio),
  };
}

/**
 * `rect` 在 `origin` 盒子的 layout px 里的表示：它相对 `origin` 的偏移除以
 * 该盒子在屏上的 scale。
 */
function inLayout(
  rect: HitRect,
  origin: HitRect,
  scale: {x: number; y: number},
): HitRect {
  if (scale.x === 1 && scale.y === 1) {
    return rect;
  }
  return {
    left: origin.left + (rect.left - origin.left) / scale.x,
    top: origin.top + (rect.top - origin.top) / scale.y,
    right: origin.left + (rect.right - origin.left) / scale.x,
    bottom: origin.top + (rect.bottom - origin.top) / scale.y,
  };
}

interface Candidate {
  readonly element: Element;
  readonly rect: HitRect;
}

/** 元素 `element` 所属的被观察元素（含自身），没有则 null。 */
function watchedOwner(element: Element): Element | null {
  for (
    let node: Element | null = element;
    node != null;
    node = node.parentElement
  ) {
    if (watched.has(node)) {
      return node;
    }
  }
  return null;
}

/**
 * 页面的交互元素。被观察的控件按自己的盒子计数，绝不按里面的一部分（它不可见
 * 的 input 被命中区扩大，不能因此缩小邻居的）。
 */
function interactiveElements(doc: Document): Element[] {
  if (typeof MutationObserver === 'undefined') {
    // 没有东西报告变化，于是不保留。
    interactive = null;
  } else if (interactiveDocument !== doc) {
    stopWatchingInteractive();
    interactiveDocument = doc;
    stopInteractiveWatch = observeMutations(
      doc,
      CANDIDATE_MUTATIONS,
      updateInteractive,
    );
  } else {
    // 本 task 更早的 mutation 还没投递。
    flushMutations(CANDIDATE_MUTATIONS);
  }
  if (interactive != null) {
    // 被移除的元素在下一次读取时离开列表。
    for (const element of interactive) {
      if (!element.isConnected) {
        interactive.delete(element);
      }
    }
    return [...interactive];
  }
  const elements = new Set<Element>();
  addMatches(elements, doc);
  interactive = elements;
  return [...elements];
}

/** 把 `root` 里的交互元素各自按其被观察 owner 加进 `kept`。 */
function addMatches(kept: Set<Element>, root: Document | Element): void {
  if (isElement(root) && root.matches(INTERACTIVE_SELECTOR)) {
    kept.add(watchedOwner(root) ?? root);
  }
  for (const found of root.querySelectorAll(INTERACTIVE_SELECTOR)) {
    kept.add(watchedOwner(found) ?? found);
  }
}

/**
 * 从一批 mutation 保持列表最新：新增子树单独匹配，不再匹配选择器的元素离开。
 */
function updateInteractive(records: ReadonlyArray<MutationRecord>): void {
  const kept = interactive;
  if (kept == null) {
    return;
  }
  for (const record of records) {
    if (record.type !== 'attributes') {
      record.addedNodes.forEach(node => {
        if (isElement(node)) {
          addMatches(kept, node);
        }
      });
      continue;
    }
    const {target} = record;
    if (!isElement(target)) {
      continue;
    }
    if (target.matches(INTERACTIVE_SELECTOR)) {
      kept.add(watchedOwner(target) ?? target);
    } else if (!watched.has(target)) {
      kept.delete(target);
    }
  }
}

/** 被观察元素是否为其内部的任何东西按自己的盒子计数。 */
function ownsAMatch(owner: Element): boolean {
  if (owner.matches(INTERACTIVE_SELECTOR)) {
    return true;
  }
  for (const found of owner.querySelectorAll(INTERACTIVE_SELECTOR)) {
    if (watchedOwner(found) === owner) {
      return true;
    }
  }
  return false;
}

/** 新被观察的元素：它现在持有的东西按它的盒子计数。 */
function regroup(element: Element): void {
  const kept = interactive;
  if (kept == null) {
    return;
  }
  for (const found of element.querySelectorAll(INTERACTIVE_SELECTOR)) {
    kept.delete(found);
  }
  addMatches(kept, element);
  // 只因为 `element` 持有的东西而计数的外层 watch 不再计数。
  const outer =
    element.parentElement == null ? null : watchedOwner(element.parentElement);
  if (outer != null && kept.has(outer) && !ownsAMatch(outer)) {
    kept.delete(outer);
  }
}

/** 不再被观察的元素：它持有的东西重新按自己的盒子计数。 */
function ungroup(element: Element): void {
  const kept = interactive;
  if (kept == null) {
    return;
  }
  kept.delete(element);
  addMatches(kept, element);
}

/** 页面的交互元素及其 rect：一次读取。 */
function readCandidates(doc: Document): Candidate[] {
  return interactiveElements(doc).map(element => ({
    element,
    rect: plainRect(element),
  }));
}

/** 一个控件的 rect 与裁剪后的 insets，来自已读的候选。 */
function measureOne(
  watch: Watch,
  candidates: ReadonlyArray<Candidate>,
): {target: HitRect; insets: HitInsets; neighbours: HitRect[]} {
  const target = plainRect(watch.element);
  const scale = screenScale(watch.element, target, HIT_AREA_TOLERANCE);
  // 两个目标各向最小尺寸扩一半，从最小间距起就能互相碰到。
  const reach = Math.max(0, watch.minSize);
  const band = grown(target, {
    top: reach * scale.y,
    right: reach * scale.x,
    bottom: reach * scale.y,
    left: reach * scale.x,
  });
  const neighbours = candidates
    .filter(
      ({element, rect}) =>
        rect.right > rect.left &&
        rect.bottom > rect.top &&
        intersects(band, rect) &&
        !isOwn(watch, element),
    )
    .map(({rect}) => rect);
  return {
    target,
    // insets 在控件的 layout px 里。返回的 rect 仍是屏上 px，供触摸的距离
    // 判定。邻居按控件的 scale 映射，就像在同一层里。层外的邻居因此读起来更
    // 远。但触摸比较的是屏上距离，所以它仍算那个邻居。
    insets: clampedHitInsets(
      inLayout(target, target, scale),
      neighbours.map(rect => inLayout(rect, target, scale)),
      watch.minSize,
      watch.growth?.(
        inLayout(target, target, scale),
        rect => inLayout(rect, target, scale),
      ),
    ),
    neighbours,
  };
}

/**
 * `root` 及其子树里正在运行或被保持的有限动画。无休止的（如 spinner）不会停，
 * 不算。Core 只在手势内暂停动画，手势会结束它；因此被暂停动画保持的 watch
 * 会被释放。
 */
export function settlingAnimations(root: Element | Document): Animation[] {
  if (typeof root.getAnimations !== 'function') {
    return [];
  }
  const animations = isElement(root)
    ? root.getAnimations({subtree: true})
    : root.getAnimations();
  return animations.filter(animation => {
    if (animation.playState !== 'running' && animation.playState !== 'paused') {
      return false;
    }
    const end = animation.effect?.getComputedTiming().endTime;
    return typeof end === 'number' && Number.isFinite(end);
  });
}

/** 会移动或改变盒子在屏上尺寸的属性。 */
const BOX_MOTION =
  /^(transform|translate|scale|rotate|offset[A-Z]\w*|inset\w*|top|right|bottom|left|(min|max)?(Width|Height|width|height|BlockSize|InlineSize)|blockSize|inlineSize|margin\w*|padding\w*)$/;

/**
 * 动画是否可能移动或改变盒子在屏上的尺寸。看它 keyframes 的属性：fade 或
 * 颜色变化不移动任何东西。
 */
function movesBoxes(animation: Animation): boolean {
  const effect = animation.effect as KeyframeEffect | null;
  if (typeof effect?.getKeyframes !== 'function') {
    return true;
  }
  return effect
    .getKeyframes()
    .some(frame => Object.keys(frame).some(key => BOX_MOTION.test(key)));
}

/**
 * `doc` 里此刻会移动盒子的动画：运行中、有限、属性会移动或改变盒子。暂停的
 * 不动，应用可以让它一直暂停；fade 或 tint 不移动任何东西。pass 与点击的检查
 * 读同一份运动。
 */
function movingAnimations(doc: Document): Animation[] {
  return settlingAnimations(doc).filter(
    animation => animation.playState === 'running' && movesBoxes(animation),
  );
}

/** 每个动画结束或被取消后调用一次 `then`。 */
export function whenSettled(
  animations: ReadonlyArray<Animation>,
  then: () => void,
): void {
  void Promise.allSettled(
    animations.map(async animation => animation.finished),
  ).then(then);
}

/**
 * 祖先上正在运行的动画是否拖住 watch。它会移动控件，现在读取拿到的是运动中
 * 的盒子。每个这样的动画结束后 watch 测量一次。控件自身的运动（如按压的
 * scale）由它的 owner 负责等。
 */
function isHeldBack(watch: Watch, moving: ReadonlyArray<Animation>): boolean {
  let isHeld = false;
  for (const animation of moving) {
    const target = (animation.effect as KeyframeEffect | null)?.target;
    if (
      target == null ||
      target === watch.element ||
      !target.contains(watch.element)
    ) {
      continue;
    }
    isHeld = true;
    if (!watch.heldBy.has(animation)) {
      watch.heldBy.add(animation);
      whenSettled([animation], () => {
        watch.heldBy.delete(animation);
        if (watch.isVisible && watched.get(watch.element)?.watches.has(watch)) {
          schedule(watch);
        }
      });
    }
  }
  return isHeld;
}

/** 一个 pass：先读每个待测控件，再写。 */
function measure(): void {
  frame = null;
  if (scrollGate.isScrolling) {
    // 待测的 watch 等着：滚动结束会请求这一帧。
    return;
  }
  const visible = [...pending].filter(watch => watch.isVisible);
  pending.clear();
  if (!isCoarse || visible.length === 0) {
    return;
  }
  const first = visible[0];
  if (first == null) {
    return;
  }
  const doc = first.element.ownerDocument;
  const moving = movingAnimations(doc);
  const due = visible.filter(watch => !isHeldBack(watch, moving));
  if (due.length === 0) {
    return;
  }
  // 读取：整个 pass 只读一次页面的交互元素。
  const candidates = readCandidates(doc);
  // 预算是给控件的：上面的页面读取每帧一次。
  const started = now();
  const results: {watch: Watch; insets: HitInsets}[] = [];
  for (const watch of due) {
    // 一帧至少一个控件；超出预算的等下一帧，它们的 insets 仍是 0（安全）。
    if (results.length > 0 && now() - started > FRAME_BUDGET_MS) {
      pending.add(watch);
      continue;
    }
    results.push({watch, insets: measureOne(watch, candidates).insets});
  }
  // 写。
  for (const {watch, insets} of results) {
    deliver(watch, insets);
  }
  if (pending.size > 0) {
    requestFrame();
  }
}

function requestFrame(): void {
  if (
    frame == null &&
    !scrollGate.isScrolling &&
    typeof requestAnimationFrame === 'function'
  ) {
    frame = requestAnimationFrame(measure);
  }
}

function onScroll(): void {
  scrollGate.isScrolling = true;
  if (scrollGate.timer !== undefined) {
    clearTimeout(scrollGate.timer);
  }
  scrollGate.timer = setTimeout(endScroll, SCROLL_STILL_MS);
}

function endScroll(): void {
  if (scrollGate.timer !== undefined) {
    clearTimeout(scrollGate.timer);
    scrollGate.timer = undefined;
  }
  if (!scrollGate.isScrolling) {
    return;
  }
  scrollGate.isScrolling = false;
  for (const resume of [...scrollGate.onEnd]) {
    resume();
  }
}

/** 本副本的 pass，在页面滚动结束时。 */
function resumeAfterScroll(): void {
  if (pending.size > 0) {
    requestFrame();
  }
}

function schedule(watch: Watch): void {
  if (!isCoarse) {
    return;
  }
  pending.add(watch);
  requestFrame();
}

function scheduleAll(): void {
  for (const entry of watched.values()) {
    entry.watches.forEach(schedule);
  }
}

/**
 * 触摸开始时，在它落到的控件上武装一次检查。这次触摸的 click 会重新测量该
 * 控件，或在动画移动它时由按下本身测量。如果邻居自上次测量后移得更近，click
 * 被吞掉：轻点什么都不做，而不是切换错的控件。不会重新发给邻居，下一次轻点用
 * 新的 insets。按下开始时自行读取目标的 watch 跳过它（`checkAtPress`）。
 */
function onPress(event: Event): void {
  // document 上一个监听器服务所有被观察控件，因此控件、行或 handle 都没有自己的
  // （AST-103 FR5）。按下落点里最内层的被观察元素是它的。
  for (
    let node: Element | null =
      event.target instanceof Element ? event.target : null;
    node != null;
    node = node.parentElement
  ) {
    if (watched.has(node)) {
      checkPress(node, event as PointerEvent);
      return;
    }
  }
}

function checkPress(element: Element, event: PointerEvent): void {
  const entry = watched.get(element);
  if (entry == null) {
    return;
  }
  // 一次没有发出 click 的触摸留下的检查交给下一次。
  entry.disarm?.();
  if (!isCoarse || event.pointerType !== 'touch') {
    return;
  }
  const checked = [...entry.watches].filter(watch => watch.checkAtPress);
  if (checked.length === 0) {
    return;
  }
  const press = {x: event.clientX, y: event.clientY, target: event.target};
  // 被祖先动画移动的控件现在测量。到它的 click 时，盒子已不在手指落点。
  const isMoving = checked.some(watch => watch.heldBy.size > 0);
  const isNearerAtPress =
    isMoving &&
    isNearerNeighbour(
      element,
      entry,
      checked,
      press,
      readCandidates(element.ownerDocument),
    );
  if (isMoving && !isNearerAtPress) {
    return;
  }
  // 静止的控件在按下时不读 layout，因此它启动的滚动从不等待读取。它的 click
  // 只在触摸是轻点后到达，那时再测。
  const check = (click: Event) => {
    disarm();
    // 键盘或辅助技术激活（detail 0）绝不是这次触摸的 click：放行。
    if ((click as MouseEvent).detail === 0) {
      return;
    }
    if (isNearerAtPress || isNearerAtClick(element, entry, checked, press)) {
      click.preventDefault();
      click.stopPropagation();
    }
  };
  const doc = element.ownerDocument;
  let stopNextPress: (() => void) | null = null;
  const disarm = () => {
    element.removeEventListener('click', check, true);
    element.removeEventListener('pointercancel', disarm, true);
    stopNextPress?.();
    stopNextPress = null;
    if (entry.disarm === disarm) {
      entry.disarm = null;
    }
  };
  element.addEventListener('click', check, true);
  // 浏览器接管（scroll）的触摸不发 click。
  element.addEventListener('pointercancel', disarm, true);
  // 任何后续按下（这里或别处，控件的 <label>）结束它。这次按下已经过了窗口，
  // 只有后面的按下才会。
  const pageView = doc.defaultView;
  if (pageView != null) {
    stopNextPress = subscribeInput(pageView, 'pointerdown', disarm);
  }
  entry.disarm = disarm;
}

/**
 * 控件在屏上的盒子，去掉它自身的 scale 变换（如按压的）。scale 围绕盒子中心，
 * 因此中心不变。
 */
function withoutOwnScale(element: Element, onScreen: HitRect): HitRect {
  const transform =
    element.ownerDocument.defaultView?.getComputedStyle(element).transform;
  const scale = /^matrix\(([^,]+),[^,]+,[^,]+,([^,]+),/.exec(transform ?? '');
  if (scale == null) {
    return onScreen;
  }
  const scaleX = Number.parseFloat(scale[1] ?? '');
  const scaleY = Number.parseFloat(scale[2] ?? '');
  if (!(scaleX > 0) || !(scaleY > 0)) {
    return onScreen;
  }
  const centerX = (onScreen.left + onScreen.right) / 2;
  const centerY = (onScreen.top + onScreen.bottom) / 2;
  const halfWidth = (onScreen.right - onScreen.left) / scaleX / 2;
  const halfHeight = (onScreen.bottom - onScreen.top) / scaleY / 2;
  return {
    left: centerX - halfWidth,
    top: centerY - halfHeight,
    right: centerX + halfWidth,
    bottom: centerY + halfHeight,
  };
}

/** 控件自身运动结束后在 pass 里测量该 watch。 */
function scheduleAtRest(watch: Watch): void {
  const {element} = watch;
  const moving = settlingAnimations(element);
  if (moving.length === 0) {
    schedule(watch);
    return;
  }
  whenSettled(moving, () => {
    if (watched.get(element)?.watches.has(watch)) {
      schedule(watch);
    }
  });
}

/**
 * 新测量是否让这次按下比控件更靠近某个邻居。落在控件画到自己盒子外的内容上的
 * 按下是这个控件的。
 */
function isNearerNeighbour(
  element: Element,
  entry: Watched,
  checked: ReadonlyArray<Watch>,
  press: {x: number; y: number; target: EventTarget | null},
  candidates: ReadonlyArray<Candidate>,
): boolean {
  // 除非某个邻居更近，触摸归控件：在新鲜命中区里也是（偏移或对角邻居旁边的
  // 角），以及它之外几个 px 的浏览器触摸调整范围内。
  let isNearer = false;
  for (const watch of checked) {
    const {target, insets, neighbours} = measureOne(watch, candidates);
    const own = distanceTo(
      withoutOwnScale(watch.element, target),
      press.x,
      press.y,
    );
    isNearer ||= neighbours.some(
      rect => distanceTo(rect, press.x, press.y) < own,
    );
    // 按下仍在缩放控件，因此这些 insets 读的是缩放后的盒子。按下运动结束后
    // 的 pass 才取 insets。
    if (!sameInsets(watch.last, insets)) {
      scheduleAtRest(watch);
    }
  }
  // 一个 watch 可以拥有其后代的触摸。那么浏览器 hit-test 到后代上的按下落在
  // 元素画出的内容上，哪怕在自己盒子之外。滑出面板在移动行旁边的入口就是这种
  // 内容。那次触摸是元素的。
  const isOnOwnContent =
    [...entry.watches].some(watch => watch.ownsDescendantTouches) &&
    press.target instanceof Node &&
    press.target !== element &&
    element.contains(press.target);
  return isNearer && !isOnOwnContent;
}

/**
 * 触摸 click 时的新鲜测量是否让这次按下比控件更靠近某个邻居。
 */
function isNearerAtClick(
  element: Element,
  entry: Watched,
  checked: ReadonlyArray<Watch>,
  press: {x: number; y: number; target: EventTarget | null},
): boolean {
  const doc = element.ownerDocument;
  // 触摸先落下，click 后到。按下没看到的动画可能已经移动了控件或邻居。它的
  // 新盒子不是手指落下的那个。于是控件自己的 click 放行（浏览器 hit-test 拿走
  // 的），移动中的邻居排除。
  const moving = movingAnimations(doc);
  const isMoved = (node: Element, isOwnMotionCounted: boolean) =>
    moving.some(animation => {
      const target = (animation.effect as KeyframeEffect | null)?.target;
      return (
        target != null &&
        target.contains(node) &&
        (isOwnMotionCounted || target !== node)
      );
    });
  if (isMoved(element, false)) {
    return false;
  }
  const candidates = readCandidates(doc).filter(
    candidate => !isMoved(candidate.element, true),
  );
  return isNearerNeighbour(element, entry, checked, press, candidates);
}

function onScopeChange(scope: Element): void {
  const timer = scopeTimers.get(scope);
  if (timer != null) {
    clearTimeout(timer);
  }
  scopeTimers.set(
    scope,
    setTimeout(() => {
      scopeTimers.delete(scope);
      for (const [element, entry] of watched) {
        if (element.parentElement === scope) {
          entry.watches.forEach(schedule);
        }
      }
    }, CONTENT_SETTLE_MS),
  );
}

/** 开始观察一个元素；仅在指针为 coarse 时。 */
function observe(element: Element, entry: Watched): void {
  const parent = element.parentElement;
  visibility?.observe(element);
  resize?.observe(element);
  if (parent != null) {
    resize?.observe(parent);
  }
  const stopScope =
    parent == null ? null : observeContent(parent, () => onScopeChange(parent));
  entry.release = () => {
    visibility?.unobserve(element);
    resize?.unobserve(element);
    const parentShared = [...watched.keys()].some(
      other => other !== element && other.parentElement === parent,
    );
    if (parent != null && !parentShared) {
      resize?.unobserve(parent);
      const timer = scopeTimers.get(parent);
      if (timer != null) {
        clearTimeout(timer);
        scopeTimers.delete(parent);
      }
    }
    stopScope?.();
    entry.disarm?.();
  };
}

/**
 * 观察页面上与命中区有关的一切只在主指针为 coarse 时打开，因此 mouse 页面不
 * 为它们跑任何 observer、计时器或监听器。
 */
function startObserving(): void {
  const page = view;
  if (page == null) {
    return;
  }
  page.addEventListener('resize', scheduleAll);
  // 第一个开始观察的副本为页面监听；其它副本共享。
  if (scrollGate.stop == null) {
    const stopScroll = subscribeInput(page, 'scroll', onScroll);
    const stopScrollEnd = subscribeInput(page, 'scrollend', endScroll);
    scrollGate.stop = () => {
      stopScroll();
      stopScrollEnd();
    };
  }
  scrollGate.onEnd.add(resumeAfterScroll);
  pressDocument = page.document;
  pressDocument.addEventListener('pointerdown', onPress, PASSIVE_CAPTURE);
  if (typeof IntersectionObserver === 'function') {
    visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        watched.get(entry.target)?.watches.forEach(watch => {
          watch.isVisible = entry.isIntersecting;
          if (watch.isVisible) {
            schedule(watch);
          } else {
            pending.delete(watch);
          }
        });
      }
    });
  }
  if (typeof ResizeObserver === 'function') {
    resize = new ResizeObserver(entries => {
      for (const entry of entries) {
        // 元素的第一次通知是它的观察开始，不是 resize：控件的首次测量已经
        // 在待测里。
        const {width, height} = entry.contentRect;
        const size = `${width}x${height}`;
        const last = observedSizes.get(entry.target);
        observedSizes.set(entry.target, size);
        if (last === undefined || last === size) {
          continue;
        }
        for (const [element, item] of watched) {
          if (
            element === entry.target ||
            element.parentElement === entry.target
          ) {
            item.watches.forEach(schedule);
          }
        }
      }
    });
  }
  for (const [element, entry] of watched) {
    // 没有 IntersectionObserver 时每个控件都算在屏上。
    entry.watches.forEach(watch => {
      watch.isVisible = visibility == null;
    });
    observe(element, entry);
    if (visibility == null) {
      entry.watches.forEach(schedule);
    }
  }
}

function stopObserving(): void {
  for (const entry of watched.values()) {
    entry.release?.();
    entry.release = null;
  }
  view?.removeEventListener('resize', scheduleAll);
  scrollGate.onEnd.delete(resumeAfterScroll);
  // 最后一个停止观察的副本结束页面的监听。
  if (scrollGate.onEnd.size === 0) {
    scrollGate.stop?.();
    scrollGate.stop = null;
    if (scrollGate.timer !== undefined) {
      clearTimeout(scrollGate.timer);
      scrollGate.timer = undefined;
    }
    scrollGate.isScrolling = false;
  }
  // 监听器离开它所在的 document。window 可能先关闭（被移除的 iframe），那就
  // 没有 document 可读。
  pressDocument?.removeEventListener('pointerdown', onPress, PASSIVE_CAPTURE);
  pressDocument = null;
  visibility?.disconnect();
  resize?.disconnect();
  visibility = null;
  resize = null;
  scopeTimers.forEach(timer => clearTimeout(timer));
  scopeTimers.clear();
  stopWatchingInteractive();
  if (frame != null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(frame);
  }
  frame = null;
  pending.clear();
}

function onPointerChange(): void {
  const next = pointer?.matches ?? false;
  if (next === isCoarse) {
    return;
  }
  isCoarse = next;
  if (isCoarse) {
    startObserving();
    return;
  }
  stopObserving();
  for (const entry of watched.values()) {
    entry.watches.forEach(watch => deliver(watch, NO_HIT_INSETS));
  }
}

/** `watchHitArea` 的 options。 */
export interface WatchHitAreaOptions {
  /** 要扩到的尺寸，px。@default 44 */
  readonly minSize?: number;
  /**
   * 浏览器 hit-test 到后代上的触摸归元素，无论邻居多近。对内容能画到盒子
   * 之外、如带滑出面板的列表行，打开它。被扩大的 input 是其后代的控件关掉。
   * @default false
   */
  readonly ownsDescendantTouches?: boolean;
  /**
   * 控件各边在任何邻居阻止前扩张多少，在测量 pass 里读取。组传成员的
   * `groupGrowth`。它拿到控件的 layout px 盒子，`toLayout` 把 owner 读到的
   * rect 映射到同样的 px。
   * @default 每轴向 `minSize` 居中扩张
   */
  readonly growth?: (
    target: HitRect,
    toLayout: (rect: HitRect) => HitRect,
  ) => HitInsets;
  /**
   * 手指落在控件上的按下是否在该 click 时拿全页交互元素重新测量它。按下开始
   * 时自行读取目标的 owner（如组的 tracker）关掉它。
   * @default true
   */
  readonly checkAtPress?: boolean;
}

/**
 * 停掉所有 watch 并忘掉它们，供测试：测试留下的 watch 不会让任何 observer、
 * 监听器或答案活过测试。
 */
export function resetHitAreaForTests(): void {
  stopObserving();
  for (const entry of watched.values()) {
    entry.disarm?.();
  }
  watched.clear();
  pending.clear();
  pointer?.removeEventListener('change', onPointerChange);
  pointer = null;
  view = null;
  isCoarse = false;
}

/**
 * 保持 `element` 的 hit insets 存活直到返回的函数运行：`onInsets` 收到每次
 * 变化（典型是 `writeHitInsets` 到控件上）。主指针不是 coarse 时 insets 为 0，
 * 只监听指针 query。是 coarse 时，共享的每帧 pass 在元素于屏上时测量它。元素、
 * 它的父级或 window resize 时重新测量，父级文本与子节点变化稳定后一次。落在
 * 元素上的触摸的 click 会重新测量它。
 */
export function watchHitArea(
  element: Element,
  onInsets: (insets: HitInsets) => void,
  {
    minSize = MIN_TOUCH_TARGET,
    ownsDescendantTouches = false,
    growth: growthOf,
    checkAtPress = true,
  }: WatchHitAreaOptions = {},
): () => void {
  const owner = element.ownerDocument.defaultView;
  if (owner == null) {
    return () => {};
  }
  view = owner;
  // 每次 watch 都读指针 query，不只第一次：替换 matchMedia 的环境（测试）不能
  // 从一个从未停止的 watch 留下过期答案。
  const query = owner.matchMedia?.(TOUCH_QUERY) ?? null;
  if (query !== pointer) {
    pointer?.removeEventListener('change', onPointerChange);
    pointer = query;
    pointer?.addEventListener('change', onPointerChange);
  }
  onPointerChange();
  const watch: Watch = {
    element,
    minSize,
    ownsDescendantTouches,
    growth: growthOf,
    checkAtPress,
    onInsets,
    isVisible: isCoarse && visibility == null,
    last: NO_HIT_INSETS,
    heldBy: new Set(),
  };
  let entry = watched.get(element);
  if (entry == null) {
    entry = {watches: new Set(), release: null, disarm: null};
    watched.set(element, entry);
    regroup(element);
    entry.watches.add(watch);
    if (isCoarse) {
      observe(element, entry);
    }
  } else {
    // 已观察元素的另一个 watch：与第一个一样可见。
    watch.isVisible = [...entry.watches][0]?.isVisible ?? watch.isVisible;
    entry.watches.add(watch);
  }
  if (watch.isVisible) {
    schedule(watch);
  }
  return () => {
    const own = watched.get(element);
    if (own == null || !own.watches.delete(watch)) {
      return;
    }
    pending.delete(watch);
    if (own.watches.size === 0) {
      own.release?.();
      watched.delete(element);
      ungroup(element);
    }
    if (watched.size === 0) {
      stopObserving();
      pointer?.removeEventListener('change', onPointerChange);
      pointer = null;
      view = null;
      isCoarse = false;
    }
  };
}

// --- 共享输入监听（官方 utils/inputStream.ts 的最小子集） -------------------
//
// 官方 `hitArea.ts` 从 `utils/inputStream` 取 `subscribeInput`：每种事件在
// window 的 capture 阶段只挂一个原生监听，所有订阅者按订阅顺序共享。本文件只
// 用到 scroll / scrollend / pointerdown 三种（以及 pointerdown 的取消语义），
// 因此内联这一子集；inputStream 的 pointer/touch 记录（getLastPointerType、
// getDownPresses、getTouches…）未移植。完整移植后应替换为共享模块。

type InputListener = (event: Event) => unknown;

interface InputSubscriber {
  readonly listener: InputListener;
  readonly cancels: boolean;
}

interface InputChannel {
  readonly subscribers: InputSubscriber[];
  /** 已注册的原生监听器，以及它是否能取消。 */
  native: {readonly listener: InputListener; readonly cancels: boolean} | null;
}

const inputStreams = new WeakMap<Window, Map<string, InputChannel>>();

/**
 * 通过 `view` 的共享原生监听在 capture 阶段监听 `type`。返回取消订阅；再次
 * 调用无副作用。
 */
export function subscribeInput(
  view: Window,
  type: string,
  listener: (event: Event) => unknown,
  {cancels = false}: {cancels?: boolean} = {},
): () => void {
  let channels = inputStreams.get(view);
  if (channels == null) {
    channels = new Map();
    inputStreams.set(view, channels);
  }
  let channel = channels.get(type);
  if (channel == null) {
    channel = {subscribers: [], native: null};
    channels.set(type, channel);
  }
  const subscriber: InputSubscriber = {listener, cancels};
  channel.subscribers.push(subscriber);
  registerInput(view, type, channel);
  let isSubscribed = true;
  return () => {
    if (!isSubscribed) {
      return;
    }
    isSubscribed = false;
    const current = inputStreams.get(view)?.get(type);
    if (current == null) {
      return;
    }
    const index = current.subscribers.indexOf(subscriber);
    if (index !== -1) {
      current.subscribers.splice(index, 1);
    }
    registerInput(view, type, current);
    if (current.subscribers.length === 0) {
      inputStreams.get(view)?.delete(type);
    }
  };
}

/**
 * 让 channel 的原生监听器与订阅者一致：没有订阅者就没有监听器；有会取消的
 * 订阅者时非 passive。
 */
function registerInput(view: Window, type: string, channel: InputChannel): void {
  const wanted =
    channel.subscribers.length === 0
      ? null
      : channel.subscribers.some(subscriber => subscriber.cancels);
  const native = channel.native;
  if (native != null && native.cancels === wanted) {
    return;
  }
  if (native != null) {
    view.removeEventListener(type, native.listener, {capture: true});
    channel.native = null;
  }
  if (wanted == null) {
    return;
  }
  const listener: InputListener = event => dispatchInput(channel, event);
  view.addEventListener(type, listener, {capture: true, passive: !wanted});
  channel.native = {listener, cancels: wanted};
}

function dispatchInput(channel: InputChannel, event: Event): void {
  // 订阅者可能在事件运行中订阅/退订；事件只发给到达时已订阅的。
  for (const subscriber of [...channel.subscribers]) {
    if (!channel.subscribers.includes(subscriber)) {
      continue;
    }
    try {
      subscriber.listener(event);
    } catch (error) {
      reportError(error);
    }
  }
}

function reportError(error: unknown): void {
  if (typeof globalThis.reportError === 'function') {
    globalThis.reportError(error);
    return;
  }
  queueMicrotask(() => {
    throw error;
  });
}
