// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Tooltip/Tooltip.tsx + useTooltip.tsx（类型面）

/**
 * @file Tooltip.types.ts
 * @input 无（纯类型）
 * @output Tooltip / useTooltip 的公开类型
 * @position Tooltip 模块类型唯一来源。
 */

import type {Ref, VNode, VNodeChild} from 'vue';
import type {MergedRefValue} from '../../composables/useMergedRefs';
import type {LayerAlignment, LayerContextRenderProps, LayerPlacement} from '../Layer/Layer.types';

export type {LayerAlignment, LayerPlacement};

/** 焦点触发行为（官方 `TooltipFocusTrigger`）。 */
export type TooltipFocusTrigger = 'auto' | 'always' | 'never';

/** 触摸触发行为（官方 `TooltipTouchTrigger` = Layer 的 `LayerTouchTrigger`）。 */
export type TooltipTouchTrigger = 'auto' | 'tap' | 'none';

/** Tooltip 可渲染内容。 */
export type TooltipContent = VNodeChild;

/** Tooltip props（官方 `TooltipProps`；children → 默认插槽）。 */
export interface TooltipProps {
  /**
   * 外部锚点（官方 `anchorRef` 的元素形态：Vue 消费方常持有元素而非
   * RefObject，故与 `anchorRef` 并存；两者读取同一「外部锚点」入口，
   * `anchor` 优先）。提供且没有默认插槽时进入 sibling 模式：只渲染层，
   * 触发器由调用方渲染。
   */
  anchor?: HTMLElement | null;
  /** Position and interaction anchor supplied as a live ref（官方 `anchorRef`）。 */
  anchorRef?: Ref<HTMLElement | null> | {current: HTMLElement | null};
  /** 提示内容（官方 `content`；也可用同名插槽）。 */
  content?: TooltipContent;
  /** 放置方位。 @default 'above' */
  placement?: LayerPlacement;
  /** 沿放置轴对齐。 @default 'center' */
  alignment?: LayerAlignment;
  /** hover 显示延迟（ms）。 @default 200 */
  delay?: number;
  /** 离开后隐藏延迟（ms）。 @default 0（实际用 100ms hover 桥接，WCAG 1.4.13） */
  hideDelay?: number;
  /** 焦点触发行为。 @default 'auto' */
  focusTrigger?: TooltipFocusTrigger;
  /** 触摸触发行为。 @default 'auto' */
  touchTrigger?: TooltipTouchTrigger;
  /**
   * 层容器 id 覆盖（Vue 适配，无官方同义 prop）：官方把层 id 留在内部，
   * Vue 版由父组件（InfoTip / 各输入的 disabled/status Tooltip /
   * UndescribedTooltip）管理 aria-describedby 引用时传入。
   */
  id?: string;
  /** 是否启用。 @default true */
  isEnabled?: boolean;
  /** 受控打开状态；undefined = 非受控。 */
  isOpen?: boolean;
  /** Reports opening, closing, or an attempted controlled dismissal. */
  onOpenChange?: (isOpen: boolean) => void;
  /** 挂载时是否显示。 */
  isDefaultOpen?: boolean;
  /** 是否在触发器上显示虚线 hover 指示。 @default 'auto' */
  hasHoverIndication?: 'auto' | boolean;
}

/** useTooltip 选项（官方 `TooltipOptions`）。 */
export interface TooltipOptions {
  placement?: LayerPlacement;
  alignment?: LayerAlignment;
  delay?: number;
  hideDelay?: number;
  focusTrigger?: TooltipFocusTrigger;
  touchTrigger?: TooltipTouchTrigger;
  isEnabled?: boolean;
  isOpen?: boolean;
  isDefaultOpen?: boolean;
  onShow?: () => void;
  onHide?: () => void;
}

/** useTooltip 返回值（官方 API 的 Vue 投影）。 */
export interface TooltipReturn {
  ref: (element: MergedRefValue<HTMLElement>) => void | (() => void);
  positionRef: (element: MergedRefValue<HTMLElement>) => void | (() => void);
  interactionRef: (element: MergedRefValue<HTMLElement>) => void | (() => void);
  anchorId: string;
  describedBy: string;
  renderTooltip: (content: VNodeChild, props?: Omit<LayerContextRenderProps, 'positioning'>) => VNode;
  show: () => void;
  hide: () => void;
}
