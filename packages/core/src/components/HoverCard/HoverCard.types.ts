// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/HoverCard/HoverCard.tsx + useHoverCard.tsx（类型面）

/**
 * @file HoverCard.types.ts
 * @input 无（纯类型）
 * @output HoverCard 公开类型
 * @position HoverCard 模块类型唯一来源。
 */

import type {CSSProperties, ComputedRef, MaybeRefOrGetter, VNode, VNodeChild} from 'vue';
import type {MergedRefValue} from '../../composables/useMergedRefs';
import type {LayerAlignment, LayerContextRenderProps, LayerPlacement} from '../Layer/Layer.types';
import type {XStyle} from '../../utils';

export type {LayerAlignment, LayerPlacement};

/** 焦点触发行为（官方 `HoverCardFocusTrigger`）。 */
export type HoverCardFocusTrigger = 'auto' | 'always' | 'never';

/** 触摸触发行为（官方 `HoverCardTouchTrigger`）。 */
export type HoverCardTouchTrigger = 'auto' | 'tap' | 'none';

/** HoverCard 内容（官方 ReactNode 的 Vue 投影）。 */
export type HoverCardContent = VNodeChild;

/** HoverCard props（官方 `HoverCardProps`；children → 默认插槽）。 */
export interface HoverCardProps {
  /** 卡片内容（官方 `content`；也可用同名插槽）。 */
  content?: HoverCardContent;
  /** 放置方位。 @default 'above' */
  placement?: LayerPlacement;
  /** 沿放置轴对齐。 @default 'center' */
  alignment?: LayerAlignment;
  /** hover 显示延迟（ms）。 @default 300 */
  delay?: number;
  /** 离开后隐藏延迟（ms）。 @default 200 */
  hideDelay?: number;
  /** 焦点触发行为。 @default 'auto' */
  focusTrigger?: HoverCardFocusTrigger;
  /** 触摸触发行为。 @default 'auto' */
  touchTrigger?: HoverCardTouchTrigger;
  /** 是否启用。 @default true */
  isEnabled?: boolean;
  /** 卡片的可访问名称：提供时弹层为 role="dialog" 且具名；省略时为 role="group"。 */
  label?: string;
  /** 受控打开状态；undefined = 非受控。 */
  isOpen?: boolean;
  /** Reports opening, closing, or an attempted controlled dismissal. */
  onOpenChange?: (isOpen: boolean) => void;
  /** 挂载时是否显示。 */
  isDefaultOpen?: boolean;
  /** 是否在文本触发器上显示虚线 hover 指示。 @default 'auto' */
  hasHoverIndication?: 'auto' | boolean;
  /** 普通 CSS 属性对象 / 数组，合并进弹层容器内联样式（主题表面同一元素）。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class（合并到弹层容器）。 */
  className?: string;
  /** 弹层容器内联样式。 */
  style?: CSSProperties;
}

// =============================================================================
// useHoverCard（官方 src/HoverCard/useHoverCard.tsx 的 Vue 投影）
// =============================================================================

/**
 * `useHoverCard` 选项（官方 `HoverCardOptions`）。
 *
 * Vue 语义差异：所有选项都接受 `MaybeRefOrGetter`，在读取时求值，因此
 * `rendering` 期间变化的 placement / label / 受控状态都能跟随；Vue 的 props
 * 本就是响应式对象，直接传 `() => props.placement` 即可。
 */
export interface HoverCardOptions {
  /** 放置方位。 @default 'above' */
  placement?: MaybeRefOrGetter<LayerPlacement>;
  /** 沿放置轴对齐。 @default 'center' */
  alignment?: MaybeRefOrGetter<LayerAlignment>;
  /** hover 显示延迟（ms）。 @default 300 */
  delay?: MaybeRefOrGetter<number>;
  /** 离开后隐藏延迟（ms）。 @default 200 */
  hideDelay?: MaybeRefOrGetter<number>;
  /** 焦点触发行为。 @default 'auto' */
  focusTrigger?: MaybeRefOrGetter<HoverCardFocusTrigger>;
  /** 触摸触发行为。 @default 'auto' */
  touchTrigger?: MaybeRefOrGetter<HoverCardTouchTrigger>;
  /** 是否启用。 @default true */
  isEnabled?: MaybeRefOrGetter<boolean>;
  /** 卡片的可访问名称：提供时弹层为 role="dialog" 且具名；省略时为 role="group"。 */
  label?: MaybeRefOrGetter<string | undefined>;
  /** 受控打开状态。返回 undefined 时恢复为非受控。 */
  isOpen?: MaybeRefOrGetter<boolean | undefined>;
  /** 挂载时是否显示。 @default false */
  isDefaultOpen?: MaybeRefOrGetter<boolean>;
  /** 卡片表面呈现时调用。 */
  onShow?: () => void;
  /** 卡片关闭时调用，或在受控模式下报告外部关闭请求。 */
  onHide?: () => void;
}

/** `renderHoverCard` 的渲染选项（官方 `ContextRenderProps` 去掉 `positioning`）。 */
export type HoverCardRenderProps = Omit<LayerContextRenderProps, 'positioning'> & {
  /**
   * Vue attrs 透传（内部）：调用方未声明的 attrs（class/style/id/data-*
   * 和 aria-* / 事件）落到层容器——与官方 className/style/xstyle 的落点一致。
   */
  attrs?: Record<string, unknown>;
};

/**
 * `useHoverCard` 的返回面（官方 `HoverCardReturn` 的 Vue 投影）。
 *
 * `renderHoverCard` 在官方返回 ReactNode；Vue 无「返回元素并挂载」的原语，
 * 因此返回 VNode，由消费者在模板里以
 * `<component :is="hoverCard.renderHoverCard(content)" />` 渲染（或在渲染函数
 * 里直接返回）。VNode 在消费者渲染期间创建，`isOpen` / 锚点 / placement 变化
 * 会随消费者的重渲染同步。
 */
export interface HoverCardReturn {
  /** 同时登记定位锚点与交互监听（等于 positionRef + interactionRef）。 */
  ref: (el: MergedRefValue<HTMLElement>) => void;
  /**
   * 定位锚点元素。层显示期间由 Layer 在锚点上写 `anchor-name`（关闭后移除）。
   * 用于把卡片挂到既有元素上而不改变其 DOM。
   */
  positionRef: (el: MergedRefValue<HTMLElement>) => void;
  /** 交互元素：为其挂 hover / focus / touch 监听。可与 positionRef 是同一元素。 */
  interactionRef: (el: MergedRefValue<HTMLElement>) => void;
  /** CSS anchor name（由本 hook 的 id 派生，与 Layer 内部生成值一致）。 */
  anchorId: string;
  /** 弹层容器的唯一 id（`aria-controls` / `aria-describedby` 用）。 */
  id: string;
  /** `id` 的旧别名（官方保留的兼容拼写）。 */
  describedBy: string;
  /** 当前是否打开。 */
  isOpen: ComputedRef<boolean>;
  /** 命令式显示，绕过延迟和触发器限制。 */
  show: () => void;
  /** 命令式隐藏。受控值变化时会重新同步。 */
  hide: () => void;
  /**
   * 渲染卡片内容。返回的 VNode 是 Layer 表面（主题表面 + 内容内边距 wrapper），
   * 消费者只提供内容。
   */
  renderHoverCard: (
    content: HoverCardContent | (() => HoverCardContent),
    props?: HoverCardRenderProps,
  ) => VNode;
}
