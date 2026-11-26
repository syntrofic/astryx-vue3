// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Lightbox/Lightbox.tsx + index.ts + useLightbox.tsx（类型部分）

/**
 * @file Lightbox.types.ts
 * @input 官方 LightboxProps / LightboxMedia / LightboxMediaType、
 *   UseLightboxOptions / UseLightboxReturn
 * @output Lightbox 家族公共类型，与官方 .d.ts 逐条对齐
 * @position 本目录的唯一类型来源；index.ts 原样 re-export。
 */

import type {CSSProperties, Component, ComputedRef, HTMLAttributes, Ref, VNode, VNodeChild} from 'vue';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';

/**
 * Media type for lightbox items.
 */
export type LightboxMediaType = 'image' | 'video';

/**
 * 媒体 caption 的 Vue 形态：官方是 ReactNode。
 * 字符串/数字可直接放进 `media`（fixtures 用，JSON 可序列化）；
 * VNode / 组件对象用于富内容。
 */
export type LightboxCaption = string | number | VNode | VNodeChild[] | Component;

/**
 * Describes a single media item in a lightbox.
 */
export interface LightboxMedia {
  /** Media source URL */
  src: string;
  /** Alt text for accessibility (used as aria-label for video) */
  alt: string;
  /** Optional caption displayed below the media */
  caption?: LightboxCaption;
  /**
   * Media type. Zoom/pan is disabled for video.
   * @default 'image'
   */
  type?: LightboxMediaType;
}

/**
 * Lightbox 的公共 props（官方 LightboxProps 的 Vue 映射）。
 *
 * - `isOpen` / `onOpenChange`：受控打开态。`onOpenChange` 映射为
 *   `@open-change` 事件（同时 emit `update:isOpen`，支持 `v-model:is-open`）；
 * - `index` / `defaultIndex` / `onIndexChange`：受控/非受控画廊索引，
 *   `onIndexChange` → `@index-change`（同时 emit `update:index`）；
 * - `ref`（官方转发到根 `<dialog>`）→ `elementRef` 或组件模板引用的 `.el`；
 * - 其余原生属性（`aria-*` / `data-*` / `id` / 事件）走 attrs 透传。
 */
export interface LightboxProps {
  /**
   * Whether the lightbox is open.
   */
  isOpen: boolean;
  /**
   * Media to display. Pass a single object for one item, or an array
   * for gallery mode with prev/next navigation.
   */
  media: LightboxMedia | LightboxMedia[];
  /**
   * Current index in gallery mode (when `media` is an array).
   * When provided, puts the component in controlled mode.
   */
  index?: number;
  /**
   * Initial index in gallery mode for uncontrolled usage.
   * @default 0
   */
  defaultIndex?: number;
  /**
   * Enable zoom (images only).
   * @default false
   */
  hasZoom?: boolean;
  /**
   * Whether video should autoplay when the lightbox opens.
   * @default false
   */
  hasAutoPlay?: boolean;
  /** Native dialog ref for direct rendering and the useLightbox composable. */
  elementRef?: VueRef<HTMLDialogElement>;
  /** 官方 xstyle（普通 CSS 对象/数组，合并进根元素内联样式）。 */
  xstyle?: XStyle;
  /** 官方 className（合并到根元素 class）。 */
  className?: string;
  /** 官方 style（合并到根元素内联样式）。 */
  style?: CSSProperties | string;
  /** 透传 `data-testid`（官方显式读取并放到根元素）。 */
  'data-testid'?: string;
}

type LightboxNativeAttrs = Omit<HTMLAttributes, keyof LightboxProps>;

/** 官方 `LightboxOptions`（保留根元素原生属性，去掉由 hook 管理的状态字段）。 */
export type LightboxOptions = Omit<
  LightboxProps,
  'isOpen' | 'media' | 'index' | 'defaultIndex'
> & LightboxNativeAttrs;

export interface UseLightboxOptions extends LightboxOptions {
  /** Media to display in the lightbox. */
  media: LightboxMedia | LightboxMedia[];
}

/**
 * `useLightbox().lightboxProps` 的类型：可以直接 `v-bind` / 传给 `h(Lightbox, …)`
 * 的完整 props 面。
 *
 * - 受控字段 `isOpen` / `index` 恒存在；
 * - 官方的 `onOpenChange` / `onIndexChange` 写成 Vue 的事件 prop 命名
 *   （`@open-change` / `@index-change` 的 props 形态），不进入 `LightboxProps`，
 *   因为它们是 useLightbox 的受控适配层，而不是官方组件 props。
 */
export type LightboxElementProps = LightboxProps & LightboxNativeAttrs & {
  onOpenChange?: (isOpen: boolean) => void;
  onIndexChange?: (index: number) => void;
};

/**
 * `useLightbox` 的 Vue 返回面。
 *
 * 与官方的差异：官方返回 `element: ReactNode`；Vue 版额外给出
 * `lightboxProps`（推荐 `<Lightbox v-bind="lightbox.lightboxProps" />`），
 * 同时保留 `element`（`computed(() => VNode)`）用于需要渲染函数的场景。
 * `triggerProps` / `getTriggerProps` 与官方逐字段一致。
 */
export interface UseLightboxReturn {
  /** Open the lightbox, optionally at a specific gallery index. */
  open: (index?: number) => void;
  /** Close the lightbox. */
  close: () => void;
  /** Whether the lightbox is currently open. */
  isOpen: Readonly<Ref<boolean>>;
  /** Current gallery index. */
  index: Readonly<Ref<number>>;
  /** Props to bind on `<Lightbox>`（官方 `element` 的 Vue 替代）。 */
  lightboxProps: ComputedRef<LightboxElementProps>;
  /** 渲染为 VNode 的形式（官方 `element: ReactNode` 的 Vue 等价物）。 */
  element: ComputedRef<VNode>;
  /** Props to spread on a trigger element for accessibility. */
  triggerProps: {
    role: 'button';
    tabIndex: 0;
    'aria-haspopup': 'dialog';
    onClick: () => void;
    onKeyDown: (event: KeyboardEvent) => void;
  };
  /** Returns trigger props that open at a specific gallery index. */
  getTriggerProps: (index: number) => {
    role: 'button';
    tabIndex: 0;
    'aria-haspopup': 'dialog';
    onClick: () => void;
    onKeyDown: (event: KeyboardEvent) => void;
  };
}
