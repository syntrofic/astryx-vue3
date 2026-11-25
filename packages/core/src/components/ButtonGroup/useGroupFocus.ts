// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useListFocus.ts（ButtonGroup 使用的最小子集）
//           + src/hooks/isRtlElement.ts + src/hooks/useListFocus.ts 的 oneTabStopAmong

/**
 * @file useGroupFocus.ts
 * @input Vue ref + DOM
 * @output useGroupFocus —— ButtonGroup 的单 Tab 停靠点 + 方向键导航
 * @position ButtonGroup 的键盘/焦点行为。官方用 `useInternalListFocus`
 *   （890 行，还覆盖 menu/toolbar/nested list/paging/caret guard 等），这里只
 *   移植 ButtonGroup 实际开启的那部分，逐条保留：
 *   - `hasRovingTabIndex`：组内恰好一个成员 tabindex="0"，其余 -1；挂载后、
 *     方向键移动后、focusin 后修复停靠点；
 *   - `tabStopOrder = oneTabStopAmong('[button, a[href], [tabindex]]',
 *     '[role="group"], [popover]')`：组全禁用时仍保留一个 Tab 停靠点
 *     （优先「已经持有停靠点的成员」，否则第一个可用成员，否则第一个成员）；
 *   - ArrowLeft/Right（horizontal，RTL 反向）、ArrowUp/Down（vertical）、
 *     Home/End 跳首尾、边界回绕（wrap=true）、跳过 aria-disabled 成员；
 *   - boundarySelector：忽略从嵌套 `[role=group]` / `[popover]` 冒泡上来的按键
 *     （成员自带 layer 时不会被父组重复处理）。
 *
 * 未移植（与 ButtonGroup 无关或需要未移植子系统；登记在
 * docs/parity/ButtonGroup.md）：
 * - PageUp/PageDown 翻页、hidden 元素可见性过滤（isHiddenWithin 依赖布局测量）、
 *   caret guard、focusFollowsLastInput、Escape 处理、菜单/树/网格变体。
 *
 * 语义差异（Vue ↔ React）：
 * - React 用 useIsomorphicLayoutEffect 在每次 commit 后同步 tab stop；Vue 用
 *   onMounted + onUpdated（`nextTick` 语义）重建。
 * - SSR 不触碰 DOM（全部在 onMounted 之后）。
 */

import {nextTick, onBeforeUnmount, onMounted, onUpdated, type Ref} from 'vue';
import {isElement} from '../../composables';

export const MEMBER_SELECTOR = 'button, a[href], [tabindex]';
const BOUNDARY_SELECTOR = '[role="group"], [popover]';

function isDisabledItem(el: HTMLElement): boolean {
  return (
    el.getAttribute('aria-disabled') === 'true' ||
    (el as HTMLButtonElement).disabled === true ||
    el.hasAttribute('disabled')
  );
}

function isRtlElement(el: Element | null): boolean {
  return el?.ownerDocument.defaultView?.getComputedStyle(el).direction === 'rtl';
}

/** oneTabStopAmong：组全禁用时仍保留一个 Tab 停靠点。 */
function oneTabStopAmong(items: HTMLElement[]): HTMLElement[] {
  const enabled = items.filter(el => !isDisabledItem(el));
  const candidates = enabled.length > 0 ? enabled : items;
  const stop =
    candidates.find(el => el.getAttribute('tabindex') === '0') ?? candidates[0];
  return stop == null ? items : [stop, ...items.filter(el => el !== stop)];
}

export interface UseGroupFocusReturn {
  /** 绑定到根元素 `:ref`。 */
  setGroupEl: (el: HTMLDivElement | null) => void;
  /** 绑定到根元素 `@keydown`。 */
  handleKeyDown: (event: KeyboardEvent) => void;
  /** 绑定到根元素 `@focusin`。 */
  handleFocus: () => void;
}

/**
 * @param groupEl 组根元素 ref
 * @param orientation 'horizontal' | 'vertical'
 */
export function useGroupFocus(
  groupEl: Ref<HTMLDivElement | null>,
  orientation: () => 'horizontal' | 'vertical',
): UseGroupFocusReturn {
  const getItems = (): HTMLElement[] => {
    const root = groupEl.value;
    if (!root) return [];
    return Array.from(root.querySelectorAll<HTMLElement>(MEMBER_SELECTOR)).filter(
      el => el.closest(BOUNDARY_SELECTOR) === root,
    );
  };

  const setTabIndex = (el: HTMLElement, value: 0 | -1): void => {
    if (el.getAttribute('tabindex') !== String(value)) {
      el.setAttribute('tabindex', String(value));
    }
  };

  /** 与官方 syncTabStops 一致（含 tabStopOrder）。 */
  const syncTabStops = (): void => {
    const items = getItems();
    if (items.length === 0) return;
    const [stop, ...others] = oneTabStopAmong(items);
    if (stop != null) setTabIndex(stop, 0);
    for (const el of others) setTabIndex(el, -1);
  };

  const focusIndex = (items: HTMLElement[], index: number): void => {
    const target = items[index];
    if (target == null) return;
    for (const el of items) setTabIndex(el, el === target ? 0 : -1);
    target.focus();
  };

  const findItemIndex = (
    items: HTMLElement[],
    start: number,
    step: 1 | -1,
    wrap: boolean,
  ): number => {
    const count = items.length;
    if (count === 0) return -1;
    let index = start;
    for (let i = 0; i < count; i++) {
      if (index < 0 || index >= count) {
        if (!wrap) return -1;
        index = (index + count) % count;
      }
      const item = items[index];
      if (item != null && !isDisabledItem(item)) return index;
      index += step;
    }
    return -1;
  };

  const getCurrentIndex = (items: HTMLElement[]): number => {
    const active = groupEl.value?.ownerDocument.activeElement ?? null;
    return items.findIndex(item => item === active || item.contains(active));
  };

  /** 事件是否属于本组层级（不是从嵌套 group/popover 冒泡上来的）。 */
  const ownsEvent = (event: KeyboardEvent): boolean => {
    const root = groupEl.value;
    if (!root) return true;
    const target = event.target;
    if (!isElement(target)) return true;
    return target.closest(BOUNDARY_SELECTOR) === root;
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (!ownsEvent(event)) return;

    const horizontal = orientation() === 'horizontal';
    const vertical = !horizontal;
    const nextKeys: string[] = [];
    const prevKeys: string[] = [];
    if (horizontal) {
      const rtl =
        event.key === 'ArrowLeft' || event.key === 'ArrowRight'
          ? isRtlElement(groupEl.value)
          : false;
      nextKeys.push(rtl ? 'ArrowLeft' : 'ArrowRight');
      prevKeys.push(rtl ? 'ArrowRight' : 'ArrowLeft');
    }
    if (vertical) {
      nextKeys.push('ArrowDown');
      prevKeys.push('ArrowUp');
    }

    const isNext = nextKeys.includes(event.key);
    const isPrev = prevKeys.includes(event.key);
    const isHome = event.key === 'Home';
    const isEnd = event.key === 'End';
    if (!isNext && !isPrev && !isHome && !isEnd) return;

    const items = getItems();
    if (items.length === 0) return;
    const currentIndex = getCurrentIndex(items);
    const nextFrom = currentIndex === -1 ? 0 : currentIndex + 1;
    const prevFrom = currentIndex === -1 ? items.length - 1 : currentIndex - 1;

    let target: number;
    if (isNext) target = findItemIndex(items, nextFrom, 1, true);
    else if (isPrev) target = findItemIndex(items, prevFrom, -1, true);
    else if (isHome) target = findItemIndex(items, 0, 1, false);
    else target = findItemIndex(items, items.length - 1, -1, false);

    if (target !== -1) focusIndex(items, target);
    event.preventDefault();
  };

  const handleFocus = (): void => {
    syncTabStops();
  };

  const setGroupEl = (el: HTMLDivElement | null): void => {
    groupEl.value = el;
  };

  onMounted(() => {
    syncTabStops();
    // 官方在每次 commit 后修复（成员增删 / disabled 切换）；Vue 用 onUpdated。
    onUpdated(() => {
      nextTick(syncTabStops);
    });
  });

  onBeforeUnmount(() => {
    groupEl.value = null;
  });

  return {setGroupEl, handleKeyDown, handleFocus};
}
