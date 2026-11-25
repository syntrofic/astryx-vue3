// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/index.ts

/**
 * @file Layer 模块导出
 * @position 浮层基础设施入口。Layer.vue 默认应用入场样式，
 *   直接渲染表面的消费者也可使用 layerAnimations。
 *
 * 供后续 Dialog / Drawer / BottomSheet / DropdownMenu 复用的公开接口：
 * - `Layer`：Teleport + 定位 + 关闭栈 + 焦点/滚动锁 + 入场动画的基础容器；
 * - `LayerProvider`：app 级 inset / toast 配置；
 * - `useLayer`：不渲染 DOM 的定位/状态 composable（自定义表面时用）；
 * - `useLayerDismissal`：加入共享关闭栈（自定义覆盖层时用）；
 * - `provideLayerDepth` / `LAYER_DEPTH_KEY`：嵌套层深度（关闭栈排序）；
 * - `layerInsetProperties`：把 LayerInset 转成层容器内联变量。
 */

export {default as Layer} from './Layer.vue';
export {default as LayerProvider} from './LayerProvider.vue';

export {useLayer} from './useLayer';
export {layerAnimations} from './layerAnimations.stylex';
export {LayerDepthProvider} from './layerScopedContext';
export {useLayerId} from './layerId';
export {resolveAnchor} from './resolveAnchor';
export type {
  ContextLayerOptions, ContextLayerReturn, FixedLayerOptions, FixedLayerReturn,
  UseLayerOptions, UseLayerReturn,
} from './useLayer';

export {
  useLayerDismissal,
  type UseLayerDismissalOptions,
  type UseLayerDismissalReturn,
} from './useLayerDismissal';

export {
  LAYER_DEPTH_KEY,
  LAYER_CONTEXT_KEY,
  layerInsetProperties,
  mergeLayerInset,
  provideLayerDepth,
  useLayerContext,
  useLayerDepth,
} from './layerContext';

export type {
  LayerAlignment,
  LayerContextRenderProps,
  LayerContextValue,
  LayerDismissReason,
  LayerEscapeBehavior,
  LayerFixedRenderProps,
  LayerInset,
  LayerMode,
  LayerPlacement,
  LayerProps,
  LayerProviderProps,
  LayerToastConfig,
  LayerXStyle,
} from './Layer.types';

// 定位工具（Dialog / Drawer 等需要自行渲染表面时复用；与官方 Layer 内部模块同名）。
export {
  ensureSlideRules,
  getAnchorClearFallbacks,
  getPositionTryFallbacks,
  getSelfAlignment,
  LAYER_CLEARANCE_PROPERTY,
  LAYER_LIFT_PROPERTY,
  LAYER_VIEWPORT_INSET,
} from './layerPositioning';
export {
  LAYER_ENTER_GAP_PROPERTY,
  LAYER_ENTER_ORIGIN_PROPERTY,
  LAYER_ENTER_X_PROPERTY,
  LAYER_ENTER_Y_PROPERTY,
  readLayerEntranceSide,
  writeLayerEntranceSide,
  type LayerEntranceSide,
} from './layerEntranceSide';
export {resolveLayerPortalTarget} from './layerHost';

export {
  useTouchTrigger,
  isActionTrigger,
  type LayerTouchTrigger,
  type UseTouchTriggerOptions,
  type UseTouchTriggerReturn,
} from './useTouchTrigger';

export {LAYER_CONTEXT_KEY as LayerContext} from './layerContext';
export type {
  LayerContextRenderProps as ContextRenderProps,
  LayerFixedRenderProps as FixedRenderProps,
} from './Layer.types';
export {Popover, usePopover} from '../Popover';
export type {PopoverProps, UsePopoverOptions, UsePopoverReturn} from '../Popover';
export {HoverCard, useHoverCard} from '../HoverCard';
export type {
  HoverCardFocusTrigger, HoverCardOptions, HoverCardProps, HoverCardReturn, HoverCardTouchTrigger,
} from '../HoverCard';
export {Tooltip, useTooltip} from '../Tooltip';
export type {TooltipFocusTrigger, TooltipOptions, TooltipProps, TooltipReturn, TooltipTouchTrigger} from '../Tooltip';
