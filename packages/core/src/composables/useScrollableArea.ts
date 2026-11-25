// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useScrollableArea.ts（793 行）。
//
// 'use client' 语义：模块顶层不访问 window / document；测量与监听全部在
// `onMounted`（watcher flush: 'post'）之后进行，服务器端渲染只输出首帧状态。

/**
 * @file useScrollableArea.ts
 * @input 逻辑滚动意图（axis）、焦点键盘可达性归属、调用方自有的 viewport / content 元素
 * @output 安全的属性 getter、原生键盘进入、稳定的按轴有效滚动状态
 * @position ScrollableArea 与 Table 等结构所有者共享的行为核心。
 *
 * 几何与样式信号每帧最多触发一次全量测量；一次 scroll 只移动 offset，
 * 因此滚动路径只读盒模型几何（不读 computed style）。
 *
 * 与官方 hook 的差异（Vue 渲染模型，登记于 docs/parity/{ScrollableArea,Table}.md）：
 * - 返回 Vue 模板 ref（`viewportRef` / `contentRef`）+ `getViewportProps()` /
 *   `getContentProps()`，而不是 React 的 callback ref；`state` 语义一致。
 * - `axis` / `keyboardAccess` / `overscroll` / `stickyContainment` 接受
 *   `MaybeRefOrGetter`（Vue 惯用法），值变化时自动重新布线（官方 effect 依赖同样
 *   在 `axis` 变化时重跑）；SSR 首帧取初始值。
 * - 由官方 scrollKeyboardDelegation 处理 contentOrViewport 的原生 Tab 转发。
 * - overflow 行为样式按 ADR-4 以共享内联变量（`--astryx-scroll-overflow-x/y`）
 *   发布，各组件 CSS 声明 `overflow-x/y: var(...)`；官方是 StyleX「类 + 内联变量」，
 *   parity:dom 归一化后等价。
 * - scrollEdgeFade 变量发布（`hooks/scrollEdgeFade.ts`）未移植（本 hook 官方版本
 *   也不发布；它由消费方自行调用），与官方一致。
 */

import {
  computed,
  onBeforeUnmount,
  shallowRef,
  toValue,
  watch,
  type CSSProperties,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';
import {cssVar} from '../utils';
import {
  getLogicalAxisMapping,
  measureLogicalOverflowGeometry,
  measureLogicalScrollAxis,
  measureLogicalScrollPosition,
  type LogicalAxisMapping,
  type LogicalOverflowGeometry,
} from './scrollGeometry';
import {attachScrollKeyboardDelegation} from './scrollKeyboardDelegation';
import {publishScrollGeometry} from './scrollGeometrySubscriptions';
import {
  registerScrollOwner,
  unregisterScrollOwner,
} from './scrollOwnerRegistry';
import {observeResize} from '../utils/sharedResizeObserver';

/** 允许原生滚动的逻辑轴或轴组。 */
export type ScrollAxis = 'inline' | 'block' | 'both';
/** 到达边缘后是否把滚动手势交给祖先。 */
export type ScrollOverscroll = 'allow' | 'contain';
/** 内容恰好放下时是否仍作为 Sticky 的 containing boundary。 */
export type ScrollStickyContainment = 'whenScrollable' | 'always';

/**
 * 键盘滚动到达的位置：调用方自有内容、具名 viewport，或具名 viewport 且
 * 把向前 Tab 委托进内容。
 */
export type ScrollKeyboardAccess =
  | {owner: 'content'}
  | {owner: 'viewport'; label: string; role?: 'group' | 'region'}
  | {
      owner: 'contentOrViewport';
      label: string;
      role?: 'group' | 'region';
    };

/** 单条请求轴的有效所有权与逻辑边缘状态。 */
export interface ScrollAxisState {
  isScrollable: boolean;
  atStart: boolean;
  atEnd: boolean;
}

/** hook 发布的逐轴有效滚动状态。 */
export interface ScrollableAreaState {
  inline: ScrollAxisState;
  block: ScrollAxisState;
}

export interface UseScrollableAreaOptions {
  /** 允许滚动的逻辑轴或轴组。 */
  axis: MaybeRefOrGetter<ScrollAxis>;
  /** 键盘可达性归属；具名 viewport 在有效时进入 tab 序。 */
  keyboardAccess: MaybeRefOrGetter<ScrollKeyboardAccess>;
  /** 有效轴到达边缘时的传播方式。 @default 'allow' */
  overscroll?: MaybeRefOrGetter<ScrollOverscroll>;
  /** 恰好放下时的 Sticky containment。 @default 'whenScrollable' */
  stickyContainment?: MaybeRefOrGetter<ScrollStickyContainment>;
}

/** 可展开到 viewport / content 元素上的调用方属性（Vue attrs 形状）。 */
export type ScrollableElementProps = {
  style?: CSSProperties;
  [key: string]: unknown;
};

/** `getViewportProps()` 的返回值：行为属性覆盖调用方同名属性。 */
export type ScrollableViewportProps = ScrollableElementProps & {
  role?: 'group' | 'region';
  'aria-label'?: string;
  tabindex?: number;
  'data-scroll-axis': ScrollAxis;
  'data-scrollable-inline'?: 'true';
  'data-scrollable-block'?: 'true';
  'data-scroll-inline-start'?: 'true';
  'data-scroll-inline-end'?: 'true';
  'data-scroll-block-start'?: 'true';
  'data-scroll-block-end'?: 'true';
};

/** `getContentProps()` 的返回值。 */
export type ScrollableContentProps = ScrollableElementProps & {
  'data-scroll-content': '';
};

export interface UseScrollableAreaResult {
  /** 绑定到 viewport 元素的模板 ref。 */
  viewportRef: Ref<HTMLElement | null>;
  /** 绑定到 content 元素的模板 ref。 */
  contentRef: Ref<HTMLElement | null>;
  /** 逐轴有效滚动状态（只暴露请求过的轴）。 */
  state: ComputedRef<ScrollableAreaState>;
  getViewportProps: (callerProps?: ScrollableElementProps) => ScrollableViewportProps;
  getContentProps: (callerProps?: ScrollableElementProps) => ScrollableContentProps;
}

const INACTIVE_AXIS_STATE: ScrollAxisState = {
  isScrollable: false,
  atStart: true,
  atEnd: true,
};
const INITIAL_STATE: ScrollableAreaState = {
  inline: INACTIVE_AXIS_STATE,
  block: INACTIVE_AXIS_STATE,
};
const INITIAL_OVERFLOW: LogicalOverflowGeometry = {
  inline: false,
  block: false,
};
const INITIAL_MAPPING: LogicalAxisMapping = {
  inline: 'x',
  block: 'y',
  inlineReversed: false,
  blockReversed: false,
};
const LOGICAL_AXES = ['inline', 'block'] as const;

/**
 * 祖先行内样式中会改变测量结果（轴映射、盒是否存在）而不会改变盒的声明。
 * 尺寸变化无论如何都会经 ResizeObserver 到达。
 */
const ANCESTOR_STYLE_PROPERTIES = [
  'direction',
  'writing-mode',
  'display',
  'visibility',
  'content-visibility',
] as const;

function inlineDeclaration(cssText: string | null, property: string): string | null {
  if (cssText == null || !cssText.includes(property)) {
    return null;
  }
  const match = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]*)`, 'i').exec(
    cssText,
  );
  return match == null ? null : (match[1] ?? '').trim();
}

/**
 * 祖先的 `style` 属性是否改变了测量依赖的声明（ANCESTOR_STYLE_PROPERTIES）。
 */
function inlineStyleChangesMapping(
  before: string | null,
  after: string | null,
): boolean {
  if (before === after) {
    return false;
  }
  return ANCESTOR_STYLE_PROPERTIES.some(
    property =>
      inlineDeclaration(before, property) !== inlineDeclaration(after, property),
  );
}

function axisIsRequested(requested: ScrollAxis, axis: 'inline' | 'block'): boolean {
  return requested === axis || requested === 'both';
}

function statesEqual(a: ScrollableAreaState, b: ScrollableAreaState): boolean {
  return (
    a.inline.isScrollable === b.inline.isScrollable &&
    a.inline.atStart === b.inline.atStart &&
    a.inline.atEnd === b.inline.atEnd &&
    a.block.isScrollable === b.block.isScrollable &&
    a.block.atStart === b.block.atStart &&
    a.block.atEnd === b.block.atEnd
  );
}

function overflowEqual(
  a: LogicalOverflowGeometry,
  b: LogicalOverflowGeometry,
): boolean {
  return a.inline === b.inline && a.block === b.block;
}

function mappingsEqual(a: LogicalAxisMapping, b: LogicalAxisMapping): boolean {
  return (
    a.inline === b.inline &&
    a.block === b.block &&
    a.inlineReversed === b.inlineReversed &&
    a.blockReversed === b.blockReversed
  );
}

/** viewport 自己拥有 overflow：调用方 style 里的同名声明被丢弃。 */
function withoutOwnedOverflow(
  style: CSSProperties | undefined,
): CSSProperties | undefined {
  if (style == null) {
    return undefined;
  }
  const result: Record<string, unknown> = {...style};
  delete result.overflow;
  delete result.overflowX;
  delete result.overflowY;
  delete result.overflowInline;
  delete result.overflowBlock;
  return result as CSSProperties;
}

/**
 * 请求「下一帧」：浏览器用 rAF；无 rAF 的测试 DOM（jsdom 默认配置）退化为微任务，
 * 语义等价于「下一次布局机会之前」。
 */
function requestFrame(callback: () => void): () => void {
  if (
    typeof window !== 'undefined' &&
    typeof window.requestAnimationFrame === 'function'
  ) {
    const frame = window.requestAnimationFrame(() => callback());
    return () => window.cancelAnimationFrame(frame);
  }
  let cancelled = false;
  void Promise.resolve().then(() => {
    if (!cancelled) {
      callback();
    }
  });
  return () => {
    cancelled = true;
  };
}

/**
 * 给调用方自有的 viewport + content 盒加上逻辑轴滚动行为。
 * 返回的属性 getter 保留调用方属性（覆盖顺序安全，不会断开测量或覆盖
 * 行为自有 a11y 属性）。
 *
 * @example
 * ```ts
 * const {viewportRef, contentRef, getViewportProps, getContentProps} =
 *   useScrollableArea({
 *     axis: 'block',
 *     keyboardAccess: {owner: 'viewport', label: 'Activity history'},
 *   });
 * ```
 * ```vue
 * <div ref="viewportRef" v-bind="getViewportProps({class: 'area'})">
 *   <div ref="contentRef" v-bind="getContentProps()">…</div>
 * </div>
 * ```
 */
export function useScrollableArea(
  options: UseScrollableAreaOptions,
): UseScrollableAreaResult {
  const viewportRef = shallowRef<HTMLElement | null>(null);
  const contentRef = shallowRef<HTMLElement | null>(null);
  const measured = shallowRef<ScrollableAreaState>(INITIAL_STATE);
  const overflow = shallowRef<LogicalOverflowGeometry>(INITIAL_OVERFLOW);
  const mapping = shallowRef<LogicalAxisMapping>(INITIAL_MAPPING);
  const isViewportFocused = shallowRef(false);

  const axisValue = computed(() => toValue(options.axis));
  const keyboardAccessValue = computed(() => toValue(options.keyboardAccess));
  const overscrollValue = computed(() => toValue(options.overscroll) ?? 'allow');
  const stickyContainmentValue = computed(
    () => toValue(options.stickyContainment) ?? 'whenScrollable',
  );

  let teardown: (() => void) | null = null;
  // 当前接线周期的同步测量入口：官方 `measureRef`，供「同一提交内重测」使用。
  let measureNowRef: (() => void) | null = null;

  /** 一次全量测量（computed style + 盒几何）：`useScrollableArea` 的状态来源。 */
  function setup(): void {
    teardown?.();
    teardown = null;
    measureNowRef = null;

    if (typeof window === 'undefined') {
      return;
    }
    const viewport = viewportRef.value;
    const content = contentRef.value;
    if (viewport == null || content == null) {
      return;
    }
    const axis = axisValue.value;

    let isActive = true;
    let cancelFrame: (() => void) | null = null;
    // 上一次全量测量读到的 computed style / 溢出状态。scroll 不会改变它们，
    // 滚动路径复用。
    let measuredMapping: LogicalAxisMapping = INITIAL_MAPPING;
    let measuredOverflow: LogicalOverflowGeometry = INITIAL_OVERFLOW;
    let hasContentInvalidation = true;
    let hasLayoutInvalidation = true;

    const publish = (nextState: ScrollableAreaState) => {
      registerScrollOwner(viewport, nextState);
      if (!statesEqual(measured.value, nextState)) {
        measured.value = nextState;
      }
    };

    const measure = () => {
      cancelFrame = null;
      measureNow();
    };

    const measureNow = () => {
      const computedStyle = getComputedStyle(viewport);
      const nextMapping = getLogicalAxisMapping(
        computedStyle.writingMode,
        computedStyle.direction,
      );
      const inlineOverflow = axisIsRequested(axis, 'inline')
        ? measureLogicalOverflowGeometry(viewport, 'inline', nextMapping)
        : false;
      const blockOverflow = axisIsRequested(axis, 'block')
        ? measureLogicalOverflowGeometry(viewport, 'block', nextMapping)
        : false;
      const inline = axisIsRequested(axis, 'inline')
        ? measureLogicalScrollAxis(viewport, 'inline', nextMapping)
        : INACTIVE_AXIS_STATE;
      const block = axisIsRequested(axis, 'block')
        ? measureLogicalScrollAxis(viewport, 'block', nextMapping)
        : INACTIVE_AXIS_STATE;

      // 隐藏、未连接、零尺寸的 viewport 是「未知」而不是「恰好放下」：
      // 保留上次有效状态，等待有界信号重测。
      if (
        inlineOverflow == null ||
        blockOverflow == null ||
        inline == null ||
        block == null
      ) {
        return;
      }

      // 焦点事件不总会到达 viewport（Chromium 在页面无系统焦点时不发），
      // 且这次提交可能丢掉让焦点留在原地的 tab stop。可滚动 viewport 不读该状态。
      if (!inline.isScrollable && !block.isScrollable) {
        const focused = viewport.ownerDocument.activeElement === viewport;
        if (isViewportFocused.value !== focused) {
          isViewportFocused.value = focused;
        }
      }

      const nextOverflow = {inline: inlineOverflow, block: blockOverflow};
      const nextState = {inline, block};
      measuredMapping = nextMapping;
      measuredOverflow = nextOverflow;
      // 测得的 DOM 几何决定 viewport 是否成为 CSS 滚动容器。
      if (!overflowEqual(overflow.value, nextOverflow)) {
        overflow.value = nextOverflow;
      }
      // 测得的 DOM 状态是 hook 的输出。
      publish(nextState);
      publishScrollGeometry(
        viewport,
        hasContentInvalidation,
        hasLayoutInvalidation,
      );
      hasContentInvalidation = false;
      hasLayoutInvalidation = false;
      // writing-mode 变化会重映射行为自有的物理 CSS。
      if (!mappingsEqual(mapping.value, nextMapping)) {
        mapping.value = nextMapping;
      }
    };

    const scheduleMeasure = () => {
      if (!isActive || cancelFrame != null) {
        return;
      }
      cancelFrame = requestFrame(measure);
    };

    // 一次滚动只移动 offset：事件触发时用上次全量测量的 mapping/overflow 读盒几何，
    // 不读 computed style、不请求帧。滚动无法解释的变化（请求轴溢出增减、
    // 偏移方向与 writing-mode 矛盾）才调度全量测量。
    const onScroll = () => {
      if (!isActive || cancelFrame != null) {
        return;
      }
      const current = measured.value;
      let next = current;
      for (const logicalAxis of LOGICAL_AXES) {
        if (!axisIsRequested(axis, logicalAxis)) {
          continue;
        }
        const position = measureLogicalScrollPosition(
          viewport,
          logicalAxis,
          measuredMapping,
        );
        if (position == null) {
          return;
        }
        if (
          position.overflows !== measuredOverflow[logicalAxis] ||
          position.contradictsMapping
        ) {
          scheduleMeasure();
          return;
        }
        const axisState = current[logicalAxis];
        if (
          !axisState.isScrollable ||
          (axisState.atStart === position.atStart &&
            axisState.atEnd === position.atEnd)
        ) {
          continue;
        }
        next = {
          ...next,
          [logicalAxis]: {
            isScrollable: true,
            atStart: position.atStart,
            atEnd: position.atEnd,
          },
        };
      }
      if (next !== current) {
        publish(next);
      }
      publishScrollGeometry(viewport);
    };

    const syncFocus = () => {
      // 只有没有可滚动轴的 viewport 读这个状态；结束其滚动的测量会重新读焦点，
      // 因此可滚动 viewport 不会因此重渲染。
      const current = measured.value;
      if (current.inline.isScrollable || current.block.isScrollable) {
        return;
      }
      const focused = viewport.ownerDocument.activeElement === viewport;
      if (isViewportFocused.value !== focused) {
        isViewportFocused.value = focused;
      }
    };

    const scheduleContentMeasure = () => {
      hasContentInvalidation = true;
      scheduleMeasure();
    };
    const scheduleLayoutMeasure = () => {
      hasLayoutInvalidation = true;
      hasContentInvalidation = true;
      scheduleMeasure();
    };

    // 祖先行内样式经两条路径到达测量：viewport/content 的盒（ResizeObserver 报告），
    // 或轴映射与盒的存在性。所以只有测量依赖的声明变化才算数。
    const isUnmappedAncestorStyle = (record: MutationRecord) => {
      const target = record.target;
      return (
        record.type === 'attributes' &&
        record.attributeName === 'style' &&
        target instanceof Element &&
        !viewport.contains(target) &&
        !content.contains(target) &&
        !inlineStyleChangesMapping(
          record.oldValue,
          target.getAttribute('style'),
        )
      );
    };
    // 内容根之下的变化（如新挂载的一行）只算 content invalidation；
    // 内容根 / viewport / 祖先的变化可能改变已挂载内容的适配方式。
    const onMutations = (records: MutationRecord[]) => {
      const counted = records.filter(record => !isUnmappedAncestorStyle(record));
      if (counted.length === 0) {
        return;
      }
      if (
        counted.some(
          record =>
            record.target === content || !content.contains(record.target),
        )
      ) {
        scheduleLayoutMeasure();
      } else {
        scheduleContentMeasure();
      }
    };

    registerScrollOwner(viewport, measured.value);
    measureNowRef = measureNow;
    // 首测早于监听器与 ResizeObserver 注册（官方 observeResize 注册即同步回调一次：
    // 首帧再以 layout invalidation 重测一次，与官方逐帧等价）。
    measureNow();

    const stopObservingViewport = observeResize(viewport, scheduleLayoutMeasure);
    const stopObservingContent = observeResize(content, scheduleLayoutMeasure);

    viewport.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', scheduleMeasure);
    window.visualViewport?.addEventListener('resize', scheduleMeasure);
    content.addEventListener('load', scheduleMeasure, true);
    viewport.addEventListener('transitionend', scheduleMeasure);
    viewport.addEventListener('animationend', scheduleMeasure);
    content.addEventListener('transitionend', scheduleMeasure);
    content.addEventListener('animationend', scheduleMeasure);
    viewport.addEventListener('focusin', syncFocus);
    viewport.addEventListener('focusout', syncFocus);

    const mutationObserver =
      typeof MutationObserver === 'undefined'
        ? null
        : new MutationObserver(onMutations);
    mutationObserver?.observe(viewport, {
      attributes: true,
      attributeFilter: ['class', 'dir', 'hidden', 'style'],
    });
    mutationObserver?.observe(content, {
      attributes: true,
      attributeFilter: ['class', 'dir', 'hidden', 'style'],
      characterData: true,
      childList: true,
      subtree: true,
    });
    let ancestor = viewport.parentElement;
    while (ancestor != null) {
      mutationObserver?.observe(ancestor, {
        attributes: true,
        attributeFilter: ['class', 'dir', 'hidden', 'style'],
        attributeOldValue: true,
      });
      ancestor = ancestor.parentElement;
    }

    const fonts = typeof document === 'undefined' ? undefined : document.fonts;
    fonts?.addEventListener?.('loadingdone', scheduleLayoutMeasure);
    void fonts?.ready
      .then(() => {
        if (isActive) {
          scheduleLayoutMeasure();
        }
      })
      .catch(() => {});

    teardown = () => {
      isActive = false;
      cancelFrame?.();
      cancelFrame = null;
      measureNowRef = null;
      unregisterScrollOwner(viewport);
      stopObservingViewport();
      stopObservingContent();
      mutationObserver?.disconnect();
      viewport.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', scheduleMeasure);
      window.visualViewport?.removeEventListener('resize', scheduleMeasure);
      content.removeEventListener('load', scheduleMeasure, true);
      viewport.removeEventListener('transitionend', scheduleMeasure);
      viewport.removeEventListener('animationend', scheduleMeasure);
      content.removeEventListener('transitionend', scheduleMeasure);
      content.removeEventListener('animationend', scheduleMeasure);
      viewport.removeEventListener('focusin', syncFocus);
      viewport.removeEventListener('focusout', syncFocus);
      fonts?.removeEventListener?.('loadingdone', scheduleLayoutMeasure);
    };
  }

  // viewport/content 由模板 ref 赋值；axis 变化时重新布线（官方 effect 依赖 axis）。
  watch([viewportRef, contentRef, axisValue], setup, {flush: 'post'});
  onBeforeUnmount(() => {
    teardown?.();
    teardown = null;
    measureNowRef = null;
  });

  // 官方同一提交内的重测：首测早于溢出轴可滚（此前是 `clip`）。当某轴新获溢出
  // 或轴映射变化时，在同一提交再测一次，使 viewport 从可滚动的第一帧起就是
  // tab stop（AST-025）。只在「获得」时做：只靠滚动条占位才放得下的内容会在
  // 一次提交内来回翻转；「失去」等下一帧。
  watch(
    [overflow, mapping],
    ([nextOverflow, nextMapping], [previousOverflow, previousMapping]) => {
      const hasGainedOverflow =
        (nextOverflow.inline && !previousOverflow.inline) ||
        (nextOverflow.block && !previousOverflow.block);
      const hasRemapped = !mappingsEqual(nextMapping, previousMapping);
      if (hasGainedOverflow || hasRemapped) {
        measureNowRef?.();
      }
    },
    {flush: 'post'},
  );

  /** 官方 `state`：只暴露请求过的轴，未请求的轴恒为上/下端（不可滚动）。 */
  const state = computed<ScrollableAreaState>(() => {
    const axis = axisValue.value;
    return {
      inline: axisIsRequested(axis, 'inline')
        ? measured.value.inline
        : INACTIVE_AXIS_STATE,
      block: axisIsRequested(axis, 'block')
        ? measured.value.block
        : INACTIVE_AXIS_STATE,
    };
  });

  const hasEffectiveAxis = computed(() => state.value.inline.isScrollable || state.value.block.isScrollable);
  const keyboardOwner = computed(() => keyboardAccessValue.value.owner);
  watch([viewportRef, contentRef, keyboardOwner, hasEffectiveAxis], ([viewport, content, owner, hasScroll], _previous, onCleanup) => {
    if (owner === 'contentOrViewport' && hasScroll && viewport && content) {
      onCleanup(attachScrollKeyboardDelegation(viewport, content));
    }
  }, {flush: 'post'});

  /** 官方 `getViewportProps`：行为自有属性 + 调用方属性（保留顺序安全）。 */
  function getViewportProps(
    callerProps: ScrollableElementProps = {},
  ): ScrollableViewportProps {
    const axis = axisValue.value;
    const keyboardAccess = keyboardAccessValue.value;
    const currentState = state.value;
    const currentMapping = mapping.value;
    const currentOverflow = overflow.value;
    const hasEffectiveAxis =
      currentState.inline.isScrollable || currentState.block.isScrollable;

    const requestedX =
      (axisIsRequested(axis, 'inline') && currentMapping.inline === 'x') ||
      (axisIsRequested(axis, 'block') && currentMapping.block === 'x');
    const requestedY =
      (axisIsRequested(axis, 'inline') && currentMapping.inline === 'y') ||
      (axisIsRequested(axis, 'block') && currentMapping.block === 'y');
    const overflowingX =
      (currentOverflow.inline && currentMapping.inline === 'x') ||
      (currentOverflow.block && currentMapping.block === 'x');
    const overflowingY =
      (currentOverflow.inline && currentMapping.inline === 'y') ||
      (currentOverflow.block && currentMapping.block === 'y');
    const containsSticky =
      overflowingX ||
      overflowingY ||
      stickyContainmentValue.value === 'always';
    const scrollsOnX =
      stickyContainmentValue.value === 'always' ? requestedX : overflowingX;
    const scrollsOnY =
      stickyContainmentValue.value === 'always' ? requestedY : overflowingY;

    const behaviorStyle: Record<string, string> = {
      [cssVar('scroll-overflow-x')]: containsSticky
        ? scrollsOnX
          ? 'auto'
          : 'hidden'
        : 'clip',
      [cssVar('scroll-overflow-y')]: containsSticky
        ? scrollsOnY
          ? 'auto'
          : 'hidden'
        : 'clip',
    };
    const containInline =
      overscrollValue.value === 'contain' && currentState.inline.isScrollable;
    const containBlock =
      overscrollValue.value === 'contain' && currentState.block.isScrollable;
    if (axisIsRequested(axis, 'inline')) {
      behaviorStyle[
        currentMapping.inline === 'x' ? 'overscrollBehaviorX' : 'overscrollBehaviorY'
      ] = containInline ? 'contain' : 'auto';
    }
    if (axisIsRequested(axis, 'block')) {
      behaviorStyle[
        currentMapping.block === 'x' ? 'overscrollBehaviorX' : 'overscrollBehaviorY'
      ] = containBlock ? 'contain' : 'auto';
    }

    // 有轴在滚动时焦点状态是陈旧的：直到测到轴变化，上次测得的滚动状态
    // 让获得焦点的 viewport 保留 tabindex（Chromium 里丢掉会 blur）。
    const mayHoldFocus =
      isViewportFocused.value ||
      measured.value.inline.isScrollable ||
      measured.value.block.isScrollable;
    const keyboardProps =
      keyboardAccess.owner !== 'content'
        ? {
            role: keyboardAccess.role ?? ('group' as const),
            'aria-label': keyboardAccess.label,
            ...(hasEffectiveAxis
              ? {tabindex: 0}
              : mayHoldFocus
                ? {tabindex: -1}
                : {}),
          }
        : {};

    return {
      ...callerProps,
      ...keyboardProps,
      style: {
        ...withoutOwnedOverflow(callerProps.style),
        ...(behaviorStyle as CSSProperties),
      },
      'data-scroll-axis': axis,
      ...(currentState.inline.isScrollable
        ? {'data-scrollable-inline': 'true' as const}
        : {}),
      ...(currentState.block.isScrollable
        ? {'data-scrollable-block': 'true' as const}
        : {}),
      ...(currentState.inline.atStart
        ? {'data-scroll-inline-start': 'true' as const}
        : {}),
      ...(currentState.inline.atEnd
        ? {'data-scroll-inline-end': 'true' as const}
        : {}),
      ...(currentState.block.atStart
        ? {'data-scroll-block-start': 'true' as const}
        : {}),
      ...(currentState.block.atEnd
        ? {'data-scroll-block-end': 'true' as const}
        : {}),
    };
  }

  /** 官方 `getContentProps`：内容盒只获得 `data-scroll-content=""` 与调用方属性。 */
  function getContentProps(
    callerProps: ScrollableElementProps = {},
  ): ScrollableContentProps {
    return {
      ...callerProps,
      'data-scroll-content': '',
    };
  }

  return {viewportRef, contentRef, state, getViewportProps, getContentProps};
}
