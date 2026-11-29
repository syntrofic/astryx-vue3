// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/List/listLayoutUpdates.ts（611 行，逐函数等价）

/**
 * @file useListLayoutMotion.ts
 * @input List 的元素、它的 `animatedLayout` handle，以及 motion/animatedLayout
 *   尺寸变化模块
 * @output `useListLayoutMotion`：把两次渲染之间插入、移除或移动的行报告给
 *   handle；`keepPresentation`：给离开列表的行保留它离开时的画面；
 *   `isReportedRow`：行是否被本次提交测量过
 * @position 内部。List 以它的 `animatedLayout` prop 调用。
 *
 * 与官方一致的要点：
 * - 模块只让它测量过的行退出，所以 `measure` 报告每个在视野内的行。也报告最后
 *   一行，于是没有行在视野内时，列表之后的内容也会滑动。
 * - 模块的游走只读可见部分上下一个视口高内的行，长列表的远端行从不被读。
 *   只有一行在视野内、最后一行远离它时，在最后一行之上插入会立即移动它。
 * - 交叉的两行中，glide 较长者上浮；列表的表面在它之下，如同 UIKit 不透明
 *   cell 掠过邻行。
 * - 没有 `itemKey` 的行没有身份，它自己的变化立即落位；有键行的变化移动它时
 *   它仍随之滑动。
 * - 行被移除时（`keepPresentation`）把它在屏幕上显示的样子记成内联样式；它
 *   的退出把这些样式写回（`showAsItLeft`），于是退场画面就是离开时的画面。
 *
 * SYNC: 修改时同步 List/List.vue、List/ListItem.vue 与 List/List.test.ts。
 */

import {onBeforeUpdate, onUpdated, type Ref} from 'vue';
import {
  holdLayoutExit,
  landLayoutGlide,
  layoutGlideOf,
  playLayoutChange,
  reportLayoutChange,
  type AnimatedLayout,
  type LayoutChange,
} from '../../motion/animatedLayout';
import {sharedWeakMap} from '../../utils/sharedRealm';

/** 移动不足半像素是布局噪声，不是更新。 */
const MIN_MOVE_PX = 0.5;

const ITEM_KEY = 'data-astryx-item-key';
const LEAVING = 'data-astryx-leaving';
const TRAVELLING_ATTRIBUTE = 'data-astryx-travelling';

/** 行携带的 item key；没有则为 null（官方 privateAttributes/itemKey.stylex）。 */
function itemKeyOf(row: Element): string | null {
  return row.getAttribute(ITEM_KEY);
}

/** 行是否被放回文档退出：它不再是一行（官方 leaving.stylex）。 */
function isLeaving(row: Element): boolean {
  return row.hasAttribute(LEAVING);
}

function markLeaving(row: Element): void {
  row.setAttribute(LEAVING, '');
}

// ---------------------------------------------------------------------------
// 报告的行（本次提交中唯一能退出的行）
// ---------------------------------------------------------------------------

/**
 * 每个列表为进行中的提交报告的行：只有这些行能退出。行离开时只为被列表
 * 报告过的行保留它显示在屏幕上的样子（`keepPresentation`）。
 *
 * 官方用 sharedWeakMap 跨副本共享：包的 List 与换装（swizzle）的 ListItem
 * （或反过来）报告并读取同一批行。
 */
const reportedRows = sharedWeakMap<Element, ReadonlySet<Element>>(
  'list/list-layout-updates/reported-rows',
  1,
);

/** `row` 的列表是否为进行中的提交报告了它（官方 isReportedRow）。 */
export function isReportedRow(row: Element): boolean {
  const list = row.parentElement;
  return list != null && (reportedRows.get(list)?.has(row) ?? false);
}

// ---------------------------------------------------------------------------
// 离场画面（keepPresentation）
// ---------------------------------------------------------------------------

/**
 * 离开的行及其部件离开时的内联样式（如一次滑动的位移）。`keepPresentation`
 * 记录它们，行的退出把它们写回。
 */
// 跨副本共享：一个副本的 ListItem 保留离场行的画面，另一个副本的 List 在
// 退出时写回它（官方 keptStyles 的同一个注册键）。
const keptStyles = sharedWeakMap<
  HTMLElement,
  ReadonlyArray<readonly [HTMLElement | SVGElement, string]>
>('list/list-layout-updates/kept-styles', 1);

/**
 * 把运行在 `row` 及其部件上的 Web Animations 呈现的样子（如合成器上的滑动
 * 位移）记成内联样式。被移除的行会脱离文档，那些动画随之丢弃；它的退出把它
 * 放回并写入这份记录，于是它显示离开时的画面。ListItem 在行脱离文档、但仍
 * 在文档中时调用它（官方：ListItem 在 React detach 行的 ref 时调用）。
 *  animations 在伪元素上、或无法写出其值的，放着不管（官方注释逐条保留：
 *  部件的属主可能在行之后自行清理、重置其 style —— swipe 会把位移还回行根，
 *  所以先把原件恢复、只靠记录保留）。
 */
export function keepPresentation(row: HTMLElement): void {
  if (typeof row.getAnimations !== 'function') {
    return;
  }
  const parts = [row, ...row.querySelectorAll<HTMLElement | SVGElement>('*')];
  const before = parts.map(part => part.getAttribute('style'));
  // commitStyles 是读取动画呈现值的唯一途径。它把值写进目标的 style，所以
  // 每个部件在值读出后要拿回自己的 style。
  for (const animation of row.getAnimations({subtree: true})) {
    try {
      animation.commitStyles();
    } catch {
      // 伪元素的或未渲染目标的动画：没有什么可留。
    }
  }
  // 部件的属主在行之后清理，可能重置它的 style。swipe 会把行自己的位移还回。
  // 记录保留它。
  const styled: (readonly [HTMLElement | SVGElement, string])[] = [];
  parts.forEach((part, index) => {
    if (part.style.length > 0) {
      styled.push([part, part.style.cssText]);
    }
    const style = before[index];
    if (part.getAttribute('style') !== style) {
      if (style == null) {
        part.removeAttribute('style');
      } else {
        // 走 CSSOM，严格的 Content Security Policy 也允许。
        part.style.cssText = style;
      }
    }
  });
  keptStyles.set(row, styled);
}

/**
 * 离开的行回到文档后，其部件的动画会重新施加在它们离开时的画面之上。这里
 * 停掉它们，于是行显示它在屏幕上的样子（官方 showAsItLeft）。
 */
function showAsItLeft(element: HTMLElement): void {
  if (typeof element.getAnimations === 'function') {
    for (const animation of element.getAnimations({subtree: true})) {
      animation.cancel();
    }
  }
  for (const [part, cssText] of keptStyles.get(element) ?? []) {
    part.style.cssText = cssText;
  }
  keptStyles.delete(element);
}

// ---------------------------------------------------------------------------
// 行读取（官方 listLayoutUpdates 同名函数）
// ---------------------------------------------------------------------------

/**
 * `rows` 中盒子落在垂直区间 [`start`, `end`]（视口 px）内的首尾下标；没有则
 * null。行在列表中按顺序排，二分只读少数行的位置，从不读完每一行。
 */
function rowsMeeting(
  rows: ReadonlyArray<HTMLElement>,
  start: number,
  end: number,
): readonly [number, number] | null {
  let low = 0;
  let high = rows.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (rows[middle]!.getBoundingClientRect().bottom > start) {
      high = middle;
    } else {
      low = middle + 1;
    }
  }
  const first = low;
  high = rows.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (rows[middle]!.getBoundingClientRect().top < end) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  const last = low - 1;
  return first <= last ? [first, last] : null;
}

/**
 * 列表里有 item key 的行，按 key 排列。没有 key 的行没有跨渲染的身份：它自己
 * 的插入、移除或移动从不被报告，立即变化。
 */
function keyedRows(list: HTMLElement): Map<string, HTMLElement> {
  const rows = new Map<string, HTMLElement>();
  for (const child of list.children) {
    if (!(child instanceof HTMLElement) || isLeaving(child)) {
      continue;
    }
    const key = itemKeyOf(child);
    if (key != null) {
      rows.set(key, child);
    }
  }
  return rows;
}

/**
 * 列表的行按序：有键行与仍在退场的行。每个退场的行的位置都算入它周围的有
 * 键行。
 */
function rowSequence(list: HTMLElement): HTMLElement[] {
  const rows: HTMLElement[] = [];
  for (const child of list.children) {
    if (
      child instanceof HTMLElement &&
      (isLeaving(child) || itemKeyOf(child) != null)
    ) {
      rows.push(child);
    }
  }
  return rows;
}

/** 把离开的行标记为 leaving。退出让它 inert；此前先对辅助技术隐藏。 */
function markLeavingRow(element: HTMLElement): void {
  markLeaving(element);
  element.setAttribute('aria-hidden', 'true');
}

/**
 * 把 `rows` 按序插到 `anchor` 紧前面；anchor 为 null 时放到列表末尾。已经在
 * 位置上的行不动。
 */
function placeBefore(
  list: HTMLElement,
  rows: ReadonlyArray<HTMLElement>,
  anchor: HTMLElement | null,
): void {
  let next = anchor;
  for (let index = rows.length - 1; index >= 0; index--) {
    const row = rows[index]!;
    const before =
      next == null ? list.lastElementChild : next.previousElementSibling;
    if (before !== row) {
      list.insertBefore(row, next);
    }
    next = row;
  }
}

// ---------------------------------------------------------------------------
// 行自己的位移（swipe 等）
// ---------------------------------------------------------------------------

/** `readTranslation` 在任何写入之前从行上读到的内容。 */
interface Translation {
  readonly view: Window & typeof globalThis;
  readonly row: HTMLElement;
  readonly x: number;
  readonly y: number;
  readonly children: ReadonlyArray<HTMLElement | SVGElement>;
  readonly transforms: ReadonlyArray<string>;
}

/**
 * 提交前读行自己的位移（如一次 swipe 的行进）与其子元素的 transform。行没有
 * 位移时返回 null。
 */
function readTranslation(row: HTMLElement): Translation | null {
  const view = row.ownerDocument.defaultView;
  if (view == null || typeof view.DOMMatrix !== 'function') {
    return null;
  }
  const transform = view.getComputedStyle(row).transform;
  if (transform === '' || transform === 'none') {
    return null;
  }
  const own = new view.DOMMatrix(transform);
  if (
    !own.is2D ||
    own.a !== 1 ||
    own.b !== 0 ||
    own.c !== 0 ||
    own.d !== 1 ||
    (own.e === 0 && own.f === 0)
  ) {
    return null;
  }
  const children = [...row.children].filter(
    (child): child is HTMLElement | SVGElement =>
      child instanceof view.HTMLElement || child instanceof view.SVGElement,
  );
  return {
    view,
    row,
    x: own.e,
    y: own.f,
    children,
    // 位移的组合方式与子元素的 transform origin 无关。
    transforms: children.map(child => view.getComputedStyle(child).transform),
  };
}

/**
 * 把行自己的位移挪到其子元素上：行的盒子于是落在它在列表中的位置，而它显示
 * 的东西不变。离开的行在那个盒子上、在视野内退出。退场的裁剪保留 swipe 揭开
 * 的操作、裁掉 swipe 带走的内容。位移若留在行上，被 swipe 带出列表盒子的行
 * 就会落在视野外。
 */
function settleTranslation({
  view,
  row,
  x,
  y,
  children,
  transforms,
}: Translation): void {
  row.style.setProperty('transform', 'none');
  children.forEach((child, index) => {
    const current = transforms[index]!;
    const shift = new view.DOMMatrix().translate(x, y);
    const moved =
      current === '' || current === 'none'
        ? shift
        : shift.multiply(new view.DOMMatrix(current));
    child.style.setProperty('transform', moved.toString());
  });
}

// ---------------------------------------------------------------------------
// travelling 标记（官方 privateAttributes/travelling.stylex，已移植）
// ---------------------------------------------------------------------------

const travellingMarks = new WeakMap<Element, Set<symbol>>();

/**
 * 把一行标记为 travelling 直到它的 glide 结束。并发标记可组合：后来的标记
 * 在先来的标记移除后仍然保留（官方 travelling.stylex 同一语义）。
 */
function markTravelling(row: HTMLElement): () => void {
  let marks = travellingMarks.get(row);
  if (!marks) {
    marks = new Set();
    travellingMarks.set(row, marks);
  }
  const mark = Symbol('astryx-row-travel');
  marks.add(mark);
  row.setAttribute(TRAVELLING_ATTRIBUTE, '');
  return () => {
    const current = travellingMarks.get(row);
    if (!current?.delete(mark)) return;
    if (current.size === 0) {
      travellingMarks.delete(row);
      row.removeAttribute(TRAVELLING_ATTRIBUTE);
    }
  };
}

// ---------------------------------------------------------------------------
// measure 的记录（官方 Measured）
// ---------------------------------------------------------------------------

/** `measure` 看到的，供同一次提交的更新后效果使用。 */
interface Measured {
  /** 每个有键行，按 key 排列。 */
  readonly rows: ReadonlyMap<string, HTMLElement>;
  readonly order: ReadonlyArray<string>;
  /**
   * 可见部分附近每行的位置（它的 top），下标从 `near[0]` 到 `near[1]`：
   * 只有这些行能在视野内滑动。
   */
  readonly tops: ReadonlyMap<string, number>;
  readonly near: readonly [number, number] | null;
  /** 报告给模块的行：只有它们的退出会被模块保留。 */
  readonly reported: ReadonlySet<HTMLElement>;
  readonly changes: ReadonlyArray<LayoutChange>;
  /** 附近带有自己位移的行，提交前读取。 */
  readonly translations: ReadonlyArray<Translation>;
  /** 提交前列表的有键行与退场行，按序。 */
  readonly sequence: ReadonlyArray<HTMLElement>;
}

/**
 * 交叉行中浮在上面的行（官方 markCrossings 的纯计算部分，抽出来供单测）：
 * 一行与另一行交叉——更早的行结束在它之下，或更晚的行结束在它之上。交叉
 * 的两行中 glide 较长者上浮；持平向上滑的行上浮。入参按旧顺序排列。
 */
function crossingRiders(
  rows: ReadonlyArray<{element: HTMLElement; from: number; to: number}>,
): HTMLElement[] {
  const crosses = rows.map(() => false);
  let lowest = -Infinity;
  for (let index = 0; index < rows.length; index++) {
    crosses[index] = lowest > rows[index]!.to;
    lowest = Math.max(lowest, rows[index]!.to);
  }
  let highest = Infinity;
  for (let index = rows.length - 1; index >= 0; index--) {
    crosses[index] ||= highest < rows[index]!.to;
    highest = Math.min(highest, rows[index]!.to);
  }
  const crossing = rows.filter((_, index) => crosses[index]);
  const raised = new Set<HTMLElement>();
  for (let a = 0; a < crossing.length; a++) {
    for (let b = a + 1; b < crossing.length; b++) {
      const upper = crossing[a]!;
      const lower = crossing[b]!;
      if (upper.to > lower.to) {
        // 持平向上滑的行浮在上面。
        const rider =
          Math.abs(upper.to - upper.from) > Math.abs(lower.to - lower.from)
            ? upper
            : lower;
        if (Math.abs(rider.to - rider.from) >= MIN_MOVE_PX) {
          raised.add(rider.element);
        }
      }
    }
  }
  return [...raised];
}

/**
 * 把交叉行标记在两者中较长的 glide 上，持续其 glide 的时长，于是它浮在上
 * 面。它在模块已启动 glide 之后、在模块读过本次提交的布局之后读一次。按旧
 * 顺序对可见部分附近的行各向一遍，找出与任何行交叉的行；只比较这些行，于
 * 是移除或插入（与任何行都不交叉）只花这两遍（官方 markCrossings）。
 */
function markCrossings(
  measured: Measured,
  now: ReadonlyMap<string, HTMLElement>,
): void {
  const {near, order, tops} = measured;
  if (near == null) {
    return;
  }
  const rows: {element: HTMLElement; from: number; to: number}[] = [];
  for (let index = near[0]; index <= near[1]; index++) {
    const key = order[index]!;
    const from = tops.get(key);
    const element = now.get(key);
    if (from != null && element != null) {
      rows.push({element, from, to: element.getBoundingClientRect().top});
    }
  }
  const travelling = crossingRiders(rows);
  if (travelling.length === 0) {
    return;
  }
  // 在模块自己的 microtask 已读过布局、启动 glide 之后。在那次读取之前打下
  // 标记会让它把页面重排一次。
  queueMicrotask(() => {
    for (const element of travelling) {
      // 官方读行上最后一个 WAAPI 动画；本移植的 glide 由共享 animator 承载
      // （WAAPI 烘焙是它的内部实现），所以读 animatedLayout 登记的句柄。
      const glide = layoutGlideOf(element);
      if (glide == null) {
        continue;
      }
      const end = markTravelling(element);
      void glide.finished.then(end, end);
    }
  });
}

// ---------------------------------------------------------------------------
// composable（官方 useListLayoutUpdates）
// ---------------------------------------------------------------------------

/** @internal 测试钩子：交叉/标记状态机与测量辅助。 */
export const __testListLayoutMotion = {
  crossingRiders,
  markCrossings,
  markTravelling,
  rowsMeeting,
  readTranslation,
  settleTranslation,
  keyedRows,
  rowSequence,
  placeBefore,
  keptStyles,
  travellingAttribute: TRAVELLING_ATTRIBUTE,
};

/**
 * 把列表的行变化报告给 `animatedLayout`（官方 useListLayoutUpdates）。
 * `skipMeasure` 为 true 的提交（重排会话自己的提交）不测量。
 */
export function useListLayoutMotion(
  list: Readonly<Ref<HTMLElement | null>>,
  getLayout: () => AnimatedLayout | undefined,
  skipMeasure: () => boolean,
): void {
  let measured: Measured | null = null;

  // 每次提交前测量（官方：LayoutChangeSnapshot 在 DOM 变更前调用）。Vue 的
  // onBeforeUpdate 在补丁前运行，读到的是旧布局，与 getSnapshotBeforeUpdate
  // 等价。
  onBeforeUpdate(() => {
    measured = null;
    const element = list.value;
    const animatedLayout = getLayout();
    if (element == null || animatedLayout == null || skipMeasure()) {
      return;
    }
    const rows = keyedRows(element);
    if (rows.size === 0) {
      // 还没有有键行：列表的最后一个子元素、或空列表本身顶替。第一个有键行
      // 于是进入，列表之后的内容滑动。
      const last = element.lastElementChild;
      const target = last instanceof HTMLElement ? last : element;
      const change = reportLayoutChange(animatedLayout, () => target);
      change.measureBefore();
      measured = {
        rows,
        order: [],
        tops: new Map(),
        near: null,
        reported: new Set([target]),
        changes: [change],
        translations: [],
        sequence: rowSequence(element),
      };
      reportedRows.set(element, measured.reported);
      return;
    }
    const order = [...rows.keys()];
    const elements = [...rows.values()];
    const height = element.ownerDocument.defaultView?.innerHeight ?? 0;
    // 可见部分附近的行（上下各一个视口高）：只有它们能在视野内滑动，所以只
    // 读它们的位置。
    const near = rowsMeeting(elements, -height, 2 * height);
    const translations: Translation[] = [];
    const tops = new Map<string, number>();
    if (near != null) {
      // 一遍读出每个附近行的位移与位置。行的位置是它不带自己位移的盒子。
      // 测量不写任何东西，所以这里的读取不会让页面重排。
      for (let index = near[0]; index <= near[1]; index++) {
        const translation = readTranslation(elements[index]!);
        const {top} = elements[index]!.getBoundingClientRect();
        tops.set(order[index]!, top - (translation?.y ?? 0));
        if (translation != null) {
          translations.push(translation);
        }
      }
    }
    // 模块只让它测量的行退出，所以视野内每行都被报告。最后一行也被报告，
    // 于是没有行在视野内时列表之后的内容滑动。
    const shown = rowsMeeting(elements, 0, height);
    const targets: HTMLElement[] = [];
    if (shown != null) {
      for (let index = shown[0]; index <= shown[1]; index++) {
        targets.push(elements[index]!);
      }
    }
    if (shown == null || shown[1] !== elements.length - 1) {
      targets.push(elements[elements.length - 1]!);
    }
    const changes = targets.map(target => {
      const change = reportLayoutChange(animatedLayout, () => target);
      change.measureBefore();
      return change;
    });
    measured = {
      rows,
      order,
      tops,
      near,
      reported: new Set(targets),
      changes,
      translations,
      sequence: rowSequence(element),
    };
    reportedRows.set(element, measured.reported);
  });

  // 与外部系统同步（官方 useIsomorphicLayoutEffect 的提交后效果；Vue 的
  // onUpdated 在同一补丁之后、绘制之前运行）。一是共享尺寸变化模块为该
  // handle 区域在此次提交前测量的批次，这里播放它；另一是为本次提交报告的
  // 行，卸载中的行在更早的 onBeforeUnmount 里读过它。
  onUpdated(() => {
    const m = measured;
    measured = null;
    const element = list.value;
    if (element != null) {
      reportedRows.delete(element);
    }
    const animatedLayout = getLayout();
    if (m == null || element == null || animatedLayout == null) {
      return;
    }
    const now = keyedRows(element);
    const order = [...now.keys()];
    if (
      order.length === m.order.length &&
      order.every((key, index) => key === m.order[index])
    ) {
      // 同样的行同样的顺序：没有什么可播。官方在此丢弃测量（官方的批次在
      // 下一帧自清）；本移植的 motion 内核还没有那条自清路径，所以仍让批次
      // 照常 flush —— 没有位移就不播任何动画，但批次被消费掉，陈旧的测量
      // 不会污染后续提交。
      for (const change of m.changes) {
        change.animate();
      }
      return;
    }
    // 每个离开的行、以及仍在退场的行，保留它的位置：在它前面有多少留下的
    // 行，它就在多少之后。Vue 只移动它自己的行，所以周围的行移动时退场的
    // 行也保持位置。
    const current = [...now.values()];
    const staying = new Set(current);
    const places = new Map<HTMLElement | null, HTMLElement[]>();
    const leaving: HTMLElement[] = [];
    let before = 0;
    for (const row of m.sequence) {
      if (staying.has(row)) {
        before += 1;
        continue;
      }
      if (!isLeaving(row)) {
        // 只有模块测量过的行能退出；任何其它行随提交而去（它在视野外）。
        if (!m.reported.has(row)) {
          continue;
        }
        markLeavingRow(row);
        leaving.push(row);
      }
      const anchor = current[before] ?? null;
      places.set(anchor, [...(places.get(anchor) ?? []), row]);
    }
    for (const [anchor, rows] of places) {
      placeBefore(element, rows, anchor);
    }
    for (const row of leaving) {
      showAsItLeft(row);
    }
    for (const change of m.changes) {
      change.animate();
    }
    // 离开的行在它自己的盒子上、在视野内退出：它的位移在退出开始前挪到子
    // 元素上。提交已经改过布局，所以这不额外花一次布局。
    const settled: HTMLElement[] = [];
    for (const translation of m.translations) {
      if (leaving.includes(translation.row)) {
        settleTranslation(translation);
        settled.push(translation.row);
      }
    }
    if (settled.length > 0) {
      // 模块读行的旧位置时位移还在行上，所以它的 glide 把那份位移加进了行
      // 在列表中的移动。行已经显示在它显示的地方，于是在帧绘制之前，glide
      // 只保留它在列表中的移动。
      //
      // 有界偏差：官方 `landLayoutGlideSideways` 把 glide 的横向分量单独落
      // 下、保留纵向移动；本移植的 motion 内核没有把单个轴向从运行中的
      // glide 拆出的接口，这里用 `landLayoutGlide` 把整个 glide 立即落位。
      // 唯一可观察差异：同一次提交移除多行、且下方被移除的行带着 swipe 位
      // 移时，该行纵向直接落位而不是滑上去（单行移除时纵向移动为零，与官
      // 方完全一致）。
      queueMicrotask(() => {
        for (const row of settled) {
          landLayoutGlide(row);
        }
      });
    }
    for (const row of leaving) {
      if (!holdLayoutExit(animatedLayout, row, () => row.remove())) {
        // 模块不保留的退出（在视野外、细指针下的 Reduce Motion）：行现在
        // 就去掉，在帧绘制之前。
        row.remove();
      }
    }
    // 在视野内出现的行进入（模块只在视野内播进入）：视野内的行再二分一次。
    const height = element.ownerDocument.defaultView?.innerHeight ?? 0;
    const shown = rowsMeeting(current, 0, height);
    if (shown != null) {
      for (let index = shown[0]; index <= shown[1]; index++) {
        const row = current[index]!;
        const key = itemKeyOf(row);
        if (key != null && !m.rows.has(key)) {
          playLayoutChange(animatedLayout, row);
        }
      }
    }
    markCrossings(m, now);
  });
}
