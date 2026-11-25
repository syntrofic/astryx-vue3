// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/rootScrollStyles.ts

/**
 * @file rootScrollStyles.ts
 * @output claimRootScrollStyle / RootScrollStyle / isScrollLockActive /
 *   subscribeScrollLock / reportScrollLock
 * @position 页面级滚动样式的「认领栈」：每个改动页面滚动方式的调用方在这里
 *   认领 `overflow` / `overscroll-behavior-y` / `scrollbar-gutter`，任何顺序
 *   释放都不会覆盖另一个调用方仍需要的值；最后一次释放后恢复页面自己的内联值。
 *
 * 官方语义（逐条保留）：
 * - 每个属性一个认领栈：最新认领胜出；任意顺序释放都恢复下一层认领。
 * - 首次认领时保存页面自己的内联值（含 `overflow-x` / `overflow-y` 单轴值），
 *   最后一次释放时恢复；若期间外部写过该样式，则不覆盖外部写入。
 * - `overflow` 写到「视口实际取值的元素」：通常是 `<html>`，但如果 `<html>`
 *   是 visible 而 `<body>` 设了 overflow，浏览器从 `<body>` 取（此时写 `<html>`
 *   会让 `<body>` 变成自己的滚动容器并跳到顶部）。
 * - `overscroll-behavior-y` 同时写 `<html>` 与 `<body>`（Chrome Android 的
 *   pull-to-refresh 读 `<body>`）；`scrollbar-gutter` 写 `<html>`。
 *
 * 多份 Core 副本通过 sharedRealm 共享认领栈。
 */

import {sharedState} from '../utils/sharedRealm';

/** 调用方可以持有的根滚动样式。 */
export interface RootScrollStyle {
  /** `hidden` 或 `clip` 阻止滚轮、键盘与滚动条滚动页面。 */
  overflow?: 'hidden' | 'clip';
  /** `none` 关闭页面自身的垂直边缘回弹。 */
  overscrollBehaviorY?: 'none' | 'contain';
  /** `stable` 在页面不能滚动时仍保留经典滚动条的空间。 */
  scrollbarGutter?: 'stable';
}

type RootScrollProperty = keyof RootScrollStyle;

const PROPERTIES: ReadonlyArray<RootScrollProperty> = [
  'overflow',
  'overscrollBehaviorY',
  'scrollbarGutter',
];

interface Claim {
  readonly id: number;
  readonly value: string;
}

type SavedStyle =
  | 'overflow'
  | 'overflowX'
  | 'overflowY'
  | 'overscrollBehaviorY'
  | 'scrollbarGutter';

/** 每个属性保存的内联样式名，保证页面自己的值（含单轴 overflow）原样回来。 */
const SAVED: Record<RootScrollProperty, ReadonlyArray<SavedStyle>> = {
  overflow: ['overflow', 'overflowX', 'overflowY'],
  overscrollBehaviorY: ['overscrollBehaviorY'],
  scrollbarGutter: ['scrollbarGutter'],
};

interface HeldTarget {
  readonly element: HTMLElement;
  readonly pageValues: Partial<Record<SavedStyle, string>>;
  written: string;
}

interface RootScrollState {
  claims: Record<RootScrollProperty, Claim[]>;
  held: Map<RootScrollProperty, HeldTarget[]>;
  nextClaimId: number;
  lockCount: number;
  lockListeners: Set<(isActive: boolean) => void>;
}

const state = sharedState<RootScrollState>('hooks/root-scroll-styles/vue-state', 1, () => ({
  claims: {
    overflow: [],
    overscrollBehaviorY: [],
    scrollbarGutter: [],
  },
  held: new Map(),
  nextClaimId: 0,
  lockCount: 0,
  lockListeners: new Set(),
}));

/** 把 CSSStyleDeclaration 当字符串映射读写（属性名都是 CSS 驼峰名）。 */
type StyleMap = Record<string, string>;

function styleOf(element: HTMLElement): StyleMap {
  return element.style as unknown as StyleMap;
}

/**
 * 视口取值的 overflow 元素：通常是根元素，除非根是 visible 而 `<body>` 设了
 * overflow（此时写根元素会破坏传播，让页面跳到顶部）。
 */
function overflowTarget(doc: Document): HTMLElement {
  const root = doc.documentElement;
  const body = doc.body;
  const view = doc.defaultView;
  if (body == null || view == null) {
    return root;
  }
  const isVisible = (element: Element): boolean => {
    const style = view.getComputedStyle(element);
    return (
      (style.overflowX || 'visible') === 'visible' &&
      (style.overflowY || 'visible') === 'visible'
    );
  };
  return isVisible(root) && !isVisible(body) ? body : root;
}

/** 某属性的认领落到哪些元素上。 */
function claimTargets(
  property: RootScrollProperty,
  doc: Document,
): HTMLElement[] {
  if (property === 'overflow') {
    return [overflowTarget(doc)];
  }
  if (property === 'scrollbarGutter') {
    return [doc.documentElement];
  }
  return doc.body == null ? [doc.documentElement] : [doc.documentElement, doc.body];
}

function applyTopClaim(property: RootScrollProperty): void {
  const targets = state.held.get(property);
  if (targets == null) {
    return;
  }
  const stack = state.claims[property];
  const top = stack[stack.length - 1];
  for (const target of targets) {
    const style = styleOf(target.element);
    if (top != null) {
      style[property] = top.value;
      target.written = top.value;
      continue;
    }
    // 最后一个认领消失：页面拿回自己的值；期间被外部写过的值保留。
    if (style[property] === target.written) {
      style[property] = '';
      for (const name of SAVED[property]) {
        const value = target.pageValues[name];
        if (value) {
          style[name] = value;
        }
      }
    }
  }
  if (top == null) {
    state.held.delete(property);
  }
}

/**
 * 设置页面的 `overflow`、`overscroll-behavior-y` 或 `scrollbar-gutter`，
 * 直到返回的 release 执行。认领按属性栈叠：最新认领胜出，任意顺序释放都恢复
 * 下一层；最后一次释放后恢复页面自己的内联值（除非外部改过该样式）。
 * 二次 release 无副作用。
 *
 * @example
 * ```ts
 * const release = claimRootScrollStyle({overflow: 'hidden'});
 * // later
 * release();
 * ```
 */
export function claimRootScrollStyle(claim: RootScrollStyle): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }
  state.nextClaimId += 1;
  const id = state.nextClaimId;
  const claimed: RootScrollProperty[] = [];
  for (const property of PROPERTIES) {
    const value = claim[property];
    if (value == null) {
      continue;
    }
    if (state.claims[property].length === 0) {
      state.held.set(
        property,
        claimTargets(property, document).map(element => {
          const pageValues: Partial<Record<SavedStyle, string>> = {};
          const style = styleOf(element);
          for (const name of SAVED[property]) {
            pageValues[name] = style[name] ?? '';
          }
          return {element, pageValues, written: ''};
        }),
      );
    }
    state.claims[property].push({id, value});
    claimed.push(property);
    applyTopClaim(property);
  }

  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    for (const property of claimed) {
      const stack = state.claims[property];
      const index = stack.findIndex(entry => entry.id === id);
      if (index !== -1) {
        stack.splice(index, 1);
      }
      applyTopClaim(property);
    }
  };
}

/** 当前是否有滚动锁（useScrollLock）持有页面。 */
export function isScrollLockActive(): boolean {
  return state.lockCount > 0;
}

/** 页面在「锁定 / 解除」之间切换时回调，返回取消订阅函数。 */
export function subscribeScrollLock(
  listener: (isActive: boolean) => void,
): () => void {
  state.lockListeners.add(listener);
  return () => {
    state.lockListeners.delete(listener);
  };
}

/** 滚动锁专用：一次锁获取（1）或释放（-1）。 */
export function reportScrollLock(delta: 1 | -1): void {
  const wasActive = state.lockCount > 0;
  state.lockCount = Math.max(0, state.lockCount + delta);
  const isActive = state.lockCount > 0;
  if (isActive === wasActive) {
    return;
  }
  for (const listener of [...state.lockListeners]) {
    listener(isActive);
  }
}

/** 测试专用：把认领栈/锁计数清空。 @internal */
export function __resetRootScrollStylesForTest(): void {
  for (const property of PROPERTIES) {
    state.claims[property] = [];
    for (const target of state.held.get(property) ?? []) {
      const style = styleOf(target.element);
      for (const name of SAVED[property]) {
        const value = target.pageValues[name];
        style[name] = value ?? '';
      }
    }
    state.held.delete(property);
  }
  state.nextClaimId = 0;
  state.lockCount = 0;
  state.lockListeners.clear();
}
