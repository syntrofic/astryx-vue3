// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Carousel/Carousel.tsx（类型部分）+ index.ts

/**
 * @file Carousel.types.ts
 * @input 官方 CarouselProps / CarouselHandle / SnapPaging 类型
 * @output CarouselProps、CarouselHandle、SnapPaging、SnapPagingOptions
 * @position Carousel 模块公共类型；按 ADR-5「props 同名同类型」对齐官方 .d.ts，
 *   ReactNode children → 默认插槽、`handleRef` → `defineExpose`（兼容 prop 形态）。
 */

import type {CSSProperties, Ref} from 'vue';
import type {VueRef} from '../../composables/useMergedRefs';
import type {SpacingStep, XStyle} from '../../utils';
import type {SnapPaging, SnapPagingOptions} from './snapPagingValue';

export type {SnapPaging, SnapPagingOptions} from './snapPagingValue';

/**
 * Imperative control surface for the Carousel（官方 `CarouselHandle`）。
 *
 * Vue 映射（ADR-5）：`ref` + `useImperativeHandle` → `defineExpose`；
 * 组件实例上直接暴露这 5 个方法。
 */
export interface CarouselHandle {
  /** Scroll forward by roughly one viewport. */
  scrollNext(): void;
  /** Scroll backward by roughly one viewport. */
  scrollPrev(): void;
  /** Scroll the item at the given 0-based index to the start edge. */
  scrollTo(index: number): void;
  /** Whether there is scrollable content past the trailing edge. */
  canScrollNext(): boolean;
  /** Whether there is scrollable content past the leading edge. */
  canScrollPrev(): boolean;
}

/** 官方 `handleRef` 接受的 React ref 形态的 Vue 投影。 */
export type CarouselHandleRef =
  | CarouselHandle
  | Ref<CarouselHandle | null>
  | {current: CarouselHandle | null}
  | ((handle: CarouselHandle | null) => void)
  | null;

/**
 * Carousel 的公共 props（官方 `CarouselProps`）。
 *
 * Vue 映射：
 * - `children`（ReactNode）→ 默认插槽（每个 child 包一层 slide group）；
 * - 官方 `aria-label` → Vue prop `ariaLabel`（Vue 会把 `aria-label` 属性
 *   camel 化到该 prop，模板里两种写法都可）；
 * - `xstyle` → 内联样式合并（ADR-5）；`className` / `style` / 原生事件 /
 *   `data-*` 走 attrs 透传；
 * - `ref` → 模板 ref；`handleRef` → 优先 `defineExpose`，同时兼容 prop 形态。
 */
export interface CarouselProps {
  /** Additional class on the carousel region. */
  className?: string;
  /**
   * 官方 `ref?: React.Ref<HTMLDivElement>` 的 Vue 投影（Vue 保留字 `ref`
   * 不能作 prop 名）：Ref 对象 / 可写 current / callback 均接收外层
   * carousel region 元素；`defineExpose({el})` 已让模板 ref 拿到同一元素，
   * 该 prop 保留给需要 callback-ref 语义的迁移代码。
   */
  containerRef?: VueRef<HTMLDivElement>;
  'data-testid'?: string;

  /**
   * Gap between items using spacing scale tokens.
   * @default 1
   */
  gap?: 0 | 0.5 | 1 | 1.5 | 2 | 3 | 4;
  /**
   * Show prev/next navigation buttons when content is scrollable.
   * @default true
   */
  hasButtons?: boolean;
  /**
   * Show gradient edge-fade mask when content overflows.
   * @default true
   */
  hasEdgeFade?: boolean;
  /**
   * Enable wrap-around scrolling when the content overflows.
   * @default false
   */
  hasLoop?: boolean;
  /**
   * Snap each item to the start edge. `true` uses native CSS scroll snap;
   * a `useSnapPaging()` value adds gesture-driven paging on the same stops.
   * @default false
   */
  hasSnap?: boolean | SnapPaging;
  /**
   * Inline padding on the scroll container（含匹配的 scroll-padding）。
   * @default undefined
   */
  padding?: SpacingStep;
  /** Name of the region and its scrollable group. Takes precedence over aria-label. */
  label?: string;
  /** Fallback accessible name supported by Astryx 0.7.17. */
  ariaLabel?: string;
  /**
   * Imperative handle（官方 `handleRef`）。Vue 优先用组件 ref + defineExpose；
   * 该 prop 保留给迁移代码。
   */
  handleRef?: CarouselHandleRef;
  /** 布局覆写样式（根元素内联样式）。 */
  xstyle?: XStyle;
}

/** Carousel 根元素可接收的调用方 style 形态（attrs 透传时可能是字符串）。 */
export type CarouselConsumerStyle = CSSProperties | string | undefined;
