// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/useLayer.tsx（类型面）+ LayerContext.ts

/**
 * @file Layer.types.ts
 * @input 无（纯类型）
 * @output Layer 公开类型面：方位 / 对齐 / 模式 / 关闭原因 / Props / Inset / 渲染 props
 * @position Layer 模块（全库浮层基础设施）的类型唯一来源；Tooltip / HoverCard /
 *   Popover / Overlay / InfoTip 与后续 Dialog / Drawer / BottomSheet / DropdownMenu 共用。
 *
 * 官方 `useLayer` 的 `ContextRenderProps` / `FixedRenderProps` 是 React 渲染函数入参；
 * Vue 版由 `Layer.vue` 承担渲染，这里保留同名类型供 `useLayer` 高级用法对齐。
 */

import type {CSSProperties} from 'vue';

/** 逻辑放置方位（官方 `LayerPlacement`）：映射到逻辑 anchor() inset，RTL 自动镜像。 */
export type LayerPlacement = 'above' | 'below' | 'start' | 'end';

/** 沿放置轴的对齐（官方 `LayerAlignment`）。 */
export type LayerAlignment = 'start' | 'center' | 'end';

/** 定位策略（官方 `useLayer` 的 `mode`）。 */
export type LayerMode = 'context' | 'fixed';

/** Escape 到达本层时的行为（官方 `LayerEscapeBehavior`）。 */
export type LayerEscapeBehavior = 'close' | 'block';

/** 层被关闭的原因（Vue 版新增，用于 emit('dismiss', reason)）。 */
export type LayerDismissReason =
  | 'escape'
  | 'outside-press'
  | 'popover'
  | 'api';

/** 普通 CSS 属性对象 / 数组（Vue 版对官方 `StyleXStyles` 的投影，ADR-5）。 */
export type LayerXStyle = CSSProperties | CSSProperties[] | undefined;

/** 稳定类名 + data-*（官方 `themeProps` 的返回形状）。 */
export type LayerThemeProps = {class: string} & Record<`data-${string}`, string>;

/**
 * 应用声明的视口边缘 inset（官方 `LayerInset`）。
 * 数字 = px；字符串 = CSS 长度。未声明的边读 0。
 */
export interface LayerInset {
  blockStart?: number | string;
  blockEnd?: number | string;
  inlineStart?: number | string;
  inlineEnd?: number | string;
}

/** Toast 视口配置（官方 `LayerToastConfig`）。 */
export interface LayerToastConfig {
  position?: 'topEnd' | 'topStart' | 'bottomEnd' | 'bottomStart';
  maxVisible?: number;
  inset?: {
    top?: number;
    bottom?: number;
    start?: number;
    end?: number;
  };
}

/** LayerProvider 提供的上下文值（官方 `LayerContextValue`）。 */
export interface LayerContextValue {
  toastConfig: LayerToastConfig;
  /** app 声明的视口 inset；undefined = 四边皆 0。 */
  inset: LayerInset | undefined;
  /** 是否为真实 provider（非回退值）。 */
  isProvider: true;
}

/** LayerProvider props（官方 `LayerProviderProps`）。 */
export interface LayerProviderProps {
  /** Toast 视口配置。根 provider 在 Toast 宿主已登记时应用配置。 */
  toast?: LayerToastConfig;
  /** 浮在视口边缘的常驻条（导航栏等）声明的 inset。 */
  inset?: LayerInset;
}

/** 官方 `ContextRenderProps.tabIndex` 等无关处略；此处对齐视觉/语义面。 */
export interface LayerContextRenderProps {
  placement?: LayerPlacement;
  alignment?: LayerAlignment;
  positioning?: 'anchor' | 'custom';
  offset?: number | string;
  role?: string;
  ariaLabel?: string;
  'aria-label'?: string;
  xstyle?: LayerXStyle;
  className?: string;
  style?: CSSProperties;
  as?: 'div' | 'span';
  onMouseEnter?: (event: MouseEvent) => void;
  onMouseLeave?: (event: MouseEvent) => void;
}

/** 官方 `FixedRenderProps`。 */
export interface LayerFixedRenderProps {
  x: number;
  y: number;
  xstyle?: LayerXStyle;
  className?: string;
  style?: CSSProperties;
}

/** Layer.vue 的 props（官方 useLayer 选项 + 基础组件公共 props）。 */
export interface LayerProps {
  /** 受控打开状态；提供即受控（配合 `update:open`）。 */
  open?: boolean;
  /** 非受控初始打开状态。 @default false */
  defaultOpen?: boolean;
  /** 定位策略。 @default 'context' */
  mode?: LayerMode;
  positioning?: 'anchor' | 'custom';
  keepsMounted?: boolean;
  keepsMountAfterShow?: boolean;
  waitsForAnchor?: boolean;
  writesEntranceSide?: boolean;
  /**
   * 是否由 Layer 容器自己播放入场动画（Vue 版折叠实现的遗留便捷行为）。
   * 官方 useLayer 从不给层容器加动画：`layerAnimations` 由消费方按所有权
   * 施加——usePopover 系浮层落在**内层表面**（Selector/Public Popover），
   * MultiSelector/Typeahead/DateTimeInput 等官方根本没有入场动画。
   * 这些消费方迁回官方双层结构时传 `false`，动画所有权归内层表面。
   * @default true
   */
  hasEntranceAnimation?: boolean;
  watchesOutsidePans?: (layer: HTMLElement) => () => void;
  keepsAnchorClear?: boolean;
  escapeBehavior?: LayerEscapeBehavior;
  /** @internal Leave Escape to the next eligible surface beneath this layer. */
  passesEscapeThrough?: boolean;
  /** @internal Let a passive surface stay out of the dismissal stack. */
  isDismissalEnabled?: boolean;
  /** 放置方位（context 模式）。 @default 'above' */
  placement?: LayerPlacement;
  /** 沿放置轴对齐（context 模式）。 @default 'center' */
  alignment?: LayerAlignment;
  /** 与锚点的间距（context 模式）：数字 = px。 */
  offset?: number | string;
  /** 固定定位 x（fixed 模式，数字 = px）。 */
  x?: number;
  /** 固定定位 y（fixed 模式，数字 = px）。 */
  y?: number;
  /** context 模式的锚点元素。 */
  anchor?: HTMLElement | SVGSVGElement | null;
  /** Focus return can use an actual trigger distinct from the visual anchor. */
  getFocusTrigger?: () => HTMLElement | null;
  /** @internal Native page-order source, independent of focus return. */
  getNativeInvoker?: () => HTMLElement | null;
  getRestoreTarget?: () => HTMLElement | null;
  getRestoreFallback?: () => HTMLElement | null;
  isEscapeInScope?: (surface: Element | null) => boolean;
  /** 层容器的 id（不传则内部 useId；Tooltip 等需要提前引用 id 时传入）。 */
  id?: string;
  /** 使用原生 Popover light-dismiss（popover="auto"）。 @default false */
  lightDismiss?: boolean;
  /** Escape 是否关闭本层。 @default true */
  dismissOnEscape?: boolean;
  /** 外部按下是否关闭本层。 @default true */
  dismissOnOutsidePress?: boolean;
  shouldDismissOutsidePress?: (event: PointerEvent) => boolean;
  /** 焦点陷阱。 @default false */
  trapFocus?: boolean;
  /** 打开时聚焦容器内第一个可聚焦元素。 @default false */
  autofocus?: boolean;
  /** 关闭时把焦点还给打开时的元素。 @default true */
  returnFocus?: boolean;
  /** Optional focus behavior for a destination selected by the layer. */
  restoreFocusTo?: (element: HTMLElement) => void;
  /** 打开期间锁定页面滚动。 @default false */
  scrollLock?: boolean;
  /** 层容器 role（如 tooltip / dialog）。 */
  role?: string;
  /** 层容器 aria-label。 */
  ariaLabel?: string;
  /** 层容器标签。 @default 'div' */
  as?: 'div' | 'span';
  /**
   * Teleport 目标。context 模式默认使用 corrective portal；fixed 模式默认就地渲染。
   * `null` 留在原位置，string/HTMLElement 为两种模式指定挂载目标。
   */
  teleportTo?: string | HTMLElement | null;
  /** 内容在放下轴溢出时滚动（官方 `keepsAnchorClear` 的可见行为）。 @default false */
  scrollsOnOverflow?: boolean;
  /** 普通 CSS 属性对象 / 数组，合并进层容器内联样式。 */
  xstyle?: LayerXStyle;
  /** 迁移别名：React className → Vue class（也可直接用 class attr）。 */
  className?: string;
  /** 层容器内联样式。 */
  style?: CSSProperties;
}
