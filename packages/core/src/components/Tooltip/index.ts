// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Tooltip/index.ts

/**
 * @file Tooltip 模块导出
 * @position 提示类组件入口；InfoTip 复用本模块（sibling 模式 + 命令式 show/hide）。
 */

export {default as Tooltip} from './Tooltip.vue';
export type {
  LayerAlignment,
  LayerPlacement,
  TooltipContent,
  TooltipFocusTrigger,
  TooltipProps,
  TooltipTouchTrigger,
} from './Tooltip.types';

export {useTooltip, HOVER_BRIDGE_DELAY} from './useTooltip';
export type {
  UseTooltipInternalOptions,
  UseTooltipInternalReturn,
} from './useTooltip';
export type {TooltipOptions, TooltipReturn} from './Tooltip.types';
