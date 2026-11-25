// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Outline/useScrollSpy.ts（436 行）

/**
 * @file useScrollSpy.ts
 * @input 滚动位置、标题元素、OutlineItem 类型
 * @output useScrollSpy —— Outline 的内部行为 hook / composable
 * @position 内部行为实现；只被 Outline.vue 消费（官方 index.ts 同样不导出）。
 *
 * 官方语义（逐条保留）：
 * - 由滚动位置驱动 active 项：每次滚动（rAF 节流）实时读取标题位置，取「顶部已越过
 *   激活线」的最后一个标题，因此指示器单调移动、不会因缓存位置而跳动；滚到顶部时
 *   第一项激活，滚到底部时最后一项激活。
 * - 激活线与滚动落点是同一个数：滚动根 top + `offset`（覆盖在滚动根上的固定顶栏）
 *   + 标题自身的 `scroll-margin-top`（`getRestingTop`）。所以标题恰好在导航落点处
 *   被激活。
 * - 单一导航路径 `scrollTo`（点击与键盘共用）：先发 onNavigateStart、在程序化滚动
 *   期间抑制滚动监听（指示器不追赶中间章节）、滚动结束（`scrollend` 或超时兜底）
 *   后发一次 onNavigateEnd；用户中途手动滚动视为结束，同样保证回调配对。
 * - 滚动根：显式 `scrollContainerRef` > Outline 最近的可滚动祖先 > 视口。
 * - Reduce Motion（2026-11-25，P1-M5）：smooth/instant 判定改走共享 motion 层的
 *   `reducedMotionFade(target)`（= 官方同一函数），因此除系统 `prefers-reduced-motion`
 *   外也读主题标记 `data-astryx-reduced-motion`；指示器位置/过渡本身与官方同为
 *   CSS Anchor Positioning + CSS transition（无组件私有 JS 动画引擎）。
 *
 * 未采用 IntersectionObserver：官方实现是「滚动事件 + rAF 实时测量」。IO 无法等价
 * 表达激活线（offset + scroll-margin-top 叠加）、顶部/底部兜底以及程序化滚动抑制，
 * 故按官方源码移植（见 docs/parity/Outline.md）。
 *
 * 语义差异（Vue ↔ React）：
 * - `items` / `activeId` / `offset` / `hasScrollOnClick` / `scrollContainerRef` 接受
 *   `MaybeRefOrGetter`（官方每次 render 读 props）；滚动监听在 `onMounted` 建立，
 *   `watch` 在依赖变化时重建，SSR 不访问 DOM。
 * - 回调按值注入，调用方（Outline.vue）用稳定闭包读取最新 props。
 */

import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue';
import {reducedMotionFade} from '../../motion/reducedMotion';
import type {OutlineItem} from './Outline.types';

/**
 * 程序化平滑滚动未收到 `scrollend` 时的兜底等待时长（官方同值）。
 * 浏览器不支持 `scrollend`（如 Safari），或目标已在落点、根本没有滚动时，
 * 不会有任何滚动事件。
 */
const SCROLL_SETTLE_TIMEOUT_MS = 1200;

/** 会滚动视口的按键 —— 用于识别「用户手动滚动」的意图。 */
const SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
  'Spacebar',
]);

/** 官方 `SCROLLABLE_OVERFLOW`（utils/scrollView.ts）。 */
const SCROLLABLE_OVERFLOW: ReadonlySet<string> = new Set([
  'auto',
  'scroll',
  'overlay',
]);

/** 官方 `scrollingAncestor`（utils/scrollingAncestor.ts）的最小内联版。 */
function scrollingAncestor(element: Element): HTMLElement | null {
  const view = element.ownerDocument.defaultView;
  if (view == null) {
    return null;
  }
  for (let node = element.parentElement; node != null; node = node.parentElement) {
    if (
      SCROLLABLE_OVERFLOW.has(view.getComputedStyle(node).overflowY) &&
      node.scrollHeight > node.clientHeight
    ) {
      return node;
    }
  }
  return null;
}

/**
 * 官方 `reducedMotionFade(target) == null ? 'smooth' : 'instant'`：一次滚动变化
 * 在 Reduce Motion 下的淡化 —— 走**共享 motion 层**（`motion/reducedMotion`），
 * 因此同时读系统 `prefers-reduced-motion` 与主题标记
 * `data-astryx-reduced-motion`（`themeReducesMotion`），与 animator 同一判定。
 *
 * 官方对 `target` 取 fade 只关心它是否为 null；Outline 不播放淡化，只借这个
 * 判定决定 smooth / instant。
 */
function prefersReducedMotion(target: Element): boolean {
  return reducedMotionFade(target) != null;
}

function scheduleFrame(callback: () => void): number {
  if (typeof requestAnimationFrame === 'function') {
    return requestAnimationFrame(() => callback());
  }
  return setTimeout(callback, 0) as unknown as number;
}

function cancelFrame(handle: number): void {
  if (typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(handle);
  } else {
    clearTimeout(handle as unknown as ReturnType<typeof setTimeout>);
  }
}

/** 元素自身的 `scroll-margin-top`（px，未设置时为 0）。 */
function getScrollMarginTop(element: HTMLElement): number {
  return Number.parseFloat(window.getComputedStyle(element).scrollMarginTop) || 0;
}

/** 滚动根顶部在视口坐标中的位置（视口为 0）。 */
function getRootTop(scrollRoot: HTMLElement | null): number {
  return scrollRoot != null ? scrollRoot.getBoundingClientRect().top : 0;
}

/**
 * 标题静止时的位置（视口坐标）：固定顶栏（`offset`）之下、再让出标题自身的
 * `scroll-margin-top` 留白。激活线与滚动落点共用这一个来源。
 */
function getRestingTop(
  target: HTMLElement,
  scrollRoot: HTMLElement | null,
  offset: number,
): number {
  return getRootTop(scrollRoot) + offset + getScrollMarginTop(target);
}

/**
 * 把 `target` 滚到滚动根顶部、固定顶栏之下。
 *
 * `offset` 为 0 时走 CSS 原生路径：`scrollIntoView` 已尊重标题的
 * `scroll-margin-top`，且会遍历所有可滚动祖先。
 */
function scrollToTarget(
  target: HTMLElement,
  scrollRoot: HTMLElement | null,
  scrollTarget: HTMLElement | Window,
  offset: number,
): void {
  const behavior: ScrollBehavior = prefersReducedMotion(target)
    ? 'instant'
    : 'smooth';
  if (offset === 0) {
    target.scrollIntoView({behavior, block: 'start'});
    return;
  }
  const delta =
    target.getBoundingClientRect().top -
    getRestingTop(target, scrollRoot, offset);
  scrollTarget.scrollBy({top: delta, behavior});
}

/**
 * 由当前滚动位置解析 active 标题 id。
 *
 * 标题顶部越过激活线（= 导航落点）即「已过」；active 为最后一个已过的标题
 * （标题按文档顺序）。没有已过项（滚到第一个之上）时激活第一个；滚到底部时
 * 激活最后一个。
 */
function resolveActiveId(
  ids: readonly string[],
  scrollRoot: HTMLElement | null,
  offset: number,
): string | undefined {
  if (ids.length === 0) {
    return undefined;
  }

  const atBottom =
    scrollRoot != null
      ? scrollRoot.scrollTop + scrollRoot.clientHeight >=
        scrollRoot.scrollHeight - 2
      : window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
  if (atBottom) {
    return ids[ids.length - 1];
  }

  let activeId = ids[0];
  for (const id of ids) {
    const element = document.getElementById(id);
    if (element == null) {
      continue;
    }
    // 1px 容差吸收滚动落点后的亚像素取整。
    const top = element.getBoundingClientRect().top;
    if (top <= getRestingTop(element, scrollRoot, offset) + 1) {
      activeId = id;
    } else {
      break;
    }
  }
  return activeId;
}

/** Hook 选项（官方 `UseScrollSpyOptions` 的 Vue 映射）。 */
export interface UseScrollSpyOptions {
  activeId?: MaybeRefOrGetter<string | undefined>;
  items: MaybeRefOrGetter<OutlineItem[]>;
  onActiveIdChange?: (id: string) => void;
  rootRef: Readonly<ShallowRef<HTMLElement | null>>;
  /** 覆盖滚动根顶部的固定顶栏高度（px），与标题 scroll-margin-top 叠加。 */
  offset?: MaybeRefOrGetter<number | undefined>;
  /** 要跟踪的滚动容器；省略则自动探测最近的可滚动祖先，再退到视口。 */
  scrollContainerRef?: MaybeRefOrGetter<HTMLElement | null | undefined>;
  /** `scrollTo` 是否执行滚动。 */
  hasScrollOnClick?: MaybeRefOrGetter<boolean | undefined>;
  onNavigateStart?: (id: string) => void;
  onNavigateEnd?: (id: string) => void;
}

/** Hook 返回值（官方 `UseScrollSpyResult` 的 Vue 映射）。 */
export interface UseScrollSpyResult {
  activeId: ComputedRef<string | undefined>;
  /** 设置 active id（会通知 onActiveIdChange）；受控消费方使用。 */
  setActiveId: (id: string) => void;
  /**
   * 导航到 id 对应条目 —— 点击与键盘共用的唯一路径。
   * 无对应元素时返回 false 且什么都不做。
   */
  scrollTo: (id: string) => boolean;
}

interface Navigation {
  /** 结束它（不发 onNavigateEnd？会发；不恢复跟踪），因为新的导航开始了。 */
  supersede: () => void;
  /** 卸载时丢弃它的监听（不发 onNavigateEnd）。 */
  teardown: () => void;
}

/**
 * 驱动 Outline active 项；并拥有唯一的导航路径 `scrollTo`。
 */
export function useScrollSpy(options: UseScrollSpyOptions): UseScrollSpyResult {
  const activeIdOption = options.activeId;
  const offsetOption = options.offset;
  const scrollContainerOption = options.scrollContainerRef;
  const hasScrollOnClickOption = options.hasScrollOnClick;
  const isControlled = computed(
    () => activeIdOption !== undefined && toValue(activeIdOption) !== undefined,
  );
  const uncontrolledActiveId = ref<string | undefined>(
    toValue(options.items)[0]?.id,
  );
  // 不受控 active 项；滚动监听比较用。初值同 state，每个设置它的地方都同步写。
  let activeIdRef: string | undefined = uncontrolledActiveId.value;
  // 为 true 时滚动监听忽略滚动更新，因为导航正在驱动程序化滚动。
  let suppress = false;
  let navigationRef: Navigation | null = null;
  // 最新的滚动位置解析器，导航期间用户手动滚动时可恢复跟踪。
  let syncRef: (() => void) | null = null;
  let stopSync: (() => void) | null = null;
  let mounted = false;

  /** 驱动大纲的滚动元素：显式容器 > 最近可滚动祖先 > null（视口）。 */
  function getScrollRoot(): HTMLElement | null {
    const explicit =
      scrollContainerOption === undefined
        ? null
        : (toValue(scrollContainerOption) ?? null);
    if (explicit != null) {
      return explicit;
    }
    const root = options.rootRef.value;
    return root == null ? null : scrollingAncestor(root);
  }

  function itemsKey(): string {
    return JSON.stringify(toValue(options.items).map(item => item.id));
  }

  const itemsKeyRef = computed(itemsKey);
  const offsetRef = computed(() =>
    offsetOption === undefined ? 0 : (toValue(offsetOption) ?? 0),
  );

  /** 按 items / offset / 滚动根同步「滚动监听 + window resize 监听」。 */
  function startSync(): void {
    stopSync?.();
    stopSync = null;
    if (isControlled.value || typeof window === 'undefined') {
      return;
    }

    const scrollRoot = getScrollRoot();
    const scrollTarget: HTMLElement | Window = scrollRoot ?? window;
    const ids = JSON.parse(itemsKeyRef.value) as string[];
    const offset = offsetRef.value;

    let frame = 0;
    const update = () => {
      frame = 0;
      if (suppress) {
        return;
      }
      const nextActiveId = resolveActiveId(ids, scrollRoot, offset);
      if (nextActiveId != null && nextActiveId !== activeIdRef) {
        activeIdRef = nextActiveId;
        uncontrolledActiveId.value = nextActiveId;
        options.onActiveIdChange?.(nextActiveId);
      }
    };
    const onScroll = () => {
      if (frame === 0) {
        frame = scheduleFrame(update);
      }
    };

    syncRef = update;
    update();
    scrollTarget.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', onScroll, {passive: true});

    stopSync = () => {
      syncRef = null;
      scrollTarget.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame !== 0) {
        cancelFrame(frame);
      }
    };
  }

  onMounted(() => {
    mounted = true;
    startSync();
  });

  // 官方 useEffect 依赖：[isControlled, itemIds, offset, getScrollRoot]。
  watch(
    [
      isControlled,
      itemsKeyRef,
      offsetRef,
      () =>
        scrollContainerOption === undefined
          ? null
          : (toValue(scrollContainerOption) ?? null),
      () => options.rootRef.value,
    ],
    () => {
      if (mounted) {
        startSync();
      }
    },
    {flush: 'post'},
  );

  // 卸载时拆掉在途导航的监听（官方 useEffect cleanup）。
  onBeforeUnmount(() => {
    mounted = false;
    stopSync?.();
    stopSync = null;
    navigationRef?.teardown();
    navigationRef = null;
  });

  function setActiveId(nextActiveId: string): void {
    if (!isControlled.value) {
      activeIdRef = nextActiveId;
      uncontrolledActiveId.value = nextActiveId;
    }
    options.onActiveIdChange?.(nextActiveId);
  }

  // 在函数定义处（而非 memo）读 props：它只会在事件处理器里执行。
  function scrollTo(id: string): boolean {
    const target =
      typeof document !== 'undefined' ? document.getElementById(id) : null;
    if (target == null) {
      return false;
    }

    // 第二次导航取代第一次：结束旧的（配对它的 onNavigateStart），不恢复跟踪，
    // 因为马上又要抑制。
    navigationRef?.supersede();

    options.onNavigateStart?.(id);

    if (isControlled.value) {
      // 消费方拥有 active 状态 —— 只通知。
      setActiveId(id);
    } else {
      // 程序化滚动期间冻结指示器：滚动结束后再落到目标，不追赶中间章节。
      suppress = true;
    }

    const scrollRoot = getScrollRoot();
    const scrollTarget: HTMLElement | Window = scrollRoot ?? window;
    const offset = offsetRef.value;
    const hasScrollOnClick =
      hasScrollOnClickOption === undefined
        ? true
        : (toValue(hasScrollOnClickOption) ?? true);

    let settleTimer = 0;
    let isSettled = false;

    const cleanup = () => {
      scrollTarget.removeEventListener('scrollend', onSettle);
      scrollTarget.removeEventListener('wheel', onManual);
      scrollTarget.removeEventListener('touchmove', onManual);
      window.removeEventListener('keydown', onKeyDown);
      if (settleTimer !== 0) {
        clearTimeout(settleTimer as unknown as ReturnType<typeof setTimeout>);
        settleTimer = 0;
      }
      navigationRef = null;
    };

    /**
     * 只结束一次。`didArrive` 为 false 表示用户中途手动滚动接管。
     * 两种情况都发 onNavigateEnd，保证每次 onNavigateStart 都被配对。
     */
    const finish = (didArrive: boolean, shouldResume = true) => {
      if (isSettled) {
        return;
      }
      isSettled = true;
      cleanup();

      if (!isControlled.value) {
        suppress = false;
        if (didArrive) {
          uncontrolledActiveId.value = id;
          activeIdRef = id;
          options.onActiveIdChange?.(id);
        } else if (shouldResume) {
          // 把手动滚动的控制权交还位置跟踪。
          syncRef?.();
        }
      }

      options.onNavigateEnd?.(id);
    };

    const onSettle = () => finish(true);
    const onManual = () => finish(false);
    const onKeyDown = (event: KeyboardEvent) => {
      // Outline 拦截了激活链接的 Space，浏览器因此不会滚动；该按键不是手动滚动。
      if (!event.defaultPrevented && SCROLL_KEYS.has(event.key)) {
        finish(false);
      }
    };

    if (hasScrollOnClick) {
      // 先架好「滚动结束」检测再滚动：瞬时跳转（目标已就位、或减弱动效把平滑
      // 滚动折叠成瞬跳）不能落在无人监听之前。
      scrollTarget.addEventListener('scrollend', onSettle, {once: true});
      scrollTarget.addEventListener('wheel', onManual, {passive: true});
      scrollTarget.addEventListener('touchmove', onManual, {passive: true});
      window.addEventListener('keydown', onKeyDown);
      settleTimer = window.setTimeout(onSettle, SCROLL_SETTLE_TIMEOUT_MS);
      navigationRef = {
        supersede: () => finish(false, false),
        teardown: cleanup,
      };
      scrollToTarget(target, scrollRoot, scrollTarget, offset);
    } else {
      // 消费方拥有滚动 —— 没有可等的滚动，导航已静止。立即结束（而不是等超时），
      // 让 hasScrollOnClick=false 时 onNavigateEnd 仍可用于到达效果。
      finish(true);
    }

    return true;
  }

  return {
    activeId: computed(() =>
      isControlled.value && activeIdOption !== undefined
        ? toValue(activeIdOption)
        : uncontrolledActiveId.value,
    ),
    setActiveId,
    scrollTo,
  };
}
