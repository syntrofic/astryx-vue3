// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Popover/index.ts

/**
 * @file Popover 模块导出
 *
 */

export {usePopover, usePopoverInternal} from './usePopover';
export type {UsePopoverOptions, UsePopoverReturn} from './usePopover';
export {default as Popover} from './Popover.vue';
export type {
  LayerAlignment,
  LayerPlacement,
  PopoverContent,
  PopoverPresentation,
  PopoverProps,
  PopoverTriggerRenderProps,
  SpacingStep,
} from './Popover.types';
