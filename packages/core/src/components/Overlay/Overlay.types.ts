// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Overlay/Overlay.tsx + OverlayScrim.tsx + useOverlay.tsx（类型面）

/**
 * @file Overlay.types.ts
 * @input 无（纯类型）
 * @output Overlay / useOverlay 的类型面
 * @position Overlay 模块类型唯一来源。
 */

import type {ComputedRef, CSSProperties, MaybeRefOrGetter, Ref, VNode, VNodeChild} from 'vue';
import type {MergedRefValue} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';

/** 遮罩背景模式（官方 `OverlayScrimMode`）。 */
export type OverlayScrimMode = 'dark' | 'light' | false;

/** 遮罩位置（官方 `OverlayPosition`）。 */
export type OverlayPosition = 'fill' | 'bottom' | 'top';

/** 内容对齐（官方 `OverlayAlign`）。 */
export type OverlayAlign = 'start' | 'center' | 'end';

/** 显示时机（官方 `OverlayShowOn`）。 */
export type OverlayShowOn = 'hover' | 'always' | 'focus' | 'hover-or-focus';

/** `content` prop 可接受的渲染内容（官方 ReactNode 的 Vue 投影）。 */
export type OverlayContent = VNodeChild;

/** Overlay 组件 props（官方 `OverlayProps`；children → 默认插槽）。 */
export interface OverlayProps {
  /** 遮罩内渲染的内容（官方 `content` prop；也可用同名插槽）。 */
  content?: OverlayContent;
  /** CSS 驱动的显示时机。 @default 'always' */
  showOn?: OverlayShowOn;
  /** JS 控制的可见性覆盖（优先于 showOn 与触摸切换）。 */
  isOpen?: boolean;
  /** 遮罩背景模式。 @default 'dark' */
  scrim?: OverlayScrimMode;
  /** 遮罩位置。 @default 'fill' */
  position?: OverlayPosition;
  /** 内容对齐。 @default 'end' */
  align?: OverlayAlign;
  /** 普通 CSS 属性对象 / 数组，合并进根元素内联样式。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class（也可直接用 class attr）。 */
  className?: string;
  /** 根元素内联样式。 */
  style?: CSSProperties;
}

/** useOverlay 选项（官方 `UseOverlayOptions`；Vue 版接受响应式 getter）。 */
export interface UseOverlayOptions {
  content?: MaybeRefOrGetter<OverlayContent>;
  showOn?: MaybeRefOrGetter<OverlayShowOn>;
  isOpen?: MaybeRefOrGetter<boolean | undefined>;
  scrim?: MaybeRefOrGetter<OverlayScrimMode>;
  position?: MaybeRefOrGetter<OverlayPosition>;
  align?: MaybeRefOrGetter<OverlayAlign>;
}

/** useOverlay 返回的容器属性（官方 `OverlayContainerProps`）。 */
export interface OverlayContainerProps {
  /** Vue class binding for native containers. */
  class?: string;
  className: string | undefined;
  style: CSSProperties | undefined;
  onClick: ((event: MouseEvent) => void) | undefined;
  onMouseUp: ((event: MouseEvent) => void) | undefined;
  /** Vue DOM event spelling for v-bind or h(). */
  onMouseup?: ((event: MouseEvent) => void) | undefined;
}

/** useOverlay 返回值，使用 Vue 模板 ref 和 VNode。 */
export interface UseOverlayResult {
  /** 容器 ref（模板 `:ref` / `v-bind:ref`）。 */
  containerRef: (el: MergedRefValue<HTMLElement>) => void;
  /** 展开到容器元素上的属性。 */
  containerProps: OverlayContainerProps;
  /** 预渲染的遮罩 VNode（有 content 时）。 */
  element: ComputedRef<VNode | null>;
  /** 渲染函数：在自定义位置挂载遮罩。 */
  renderOverlay: (content: OverlayContent) => VNode;
  /** 解析后的可见性（受控 > 触摸 > undefined）。 */
  effectiveIsOpen: Readonly<Ref<boolean | undefined>>;
  /** 容器 click 处理器（触摸切换；未启用时 no-op）。 */
  handleClick: (event?: MouseEvent) => void;
  /** 容器 mouseup 处理器，沿用共享点击容器的鼠标行为。 */
  handleMouseUp: (event?: MouseEvent) => void;
}

export type UseOverlayReturn = UseOverlayResult;
