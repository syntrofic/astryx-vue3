// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Overlay/index.ts

/**
 * @file Overlay 模块导出
 */

export {default as Overlay} from './Overlay.vue';
export type {OverlayProps} from './Overlay.types';

export {useOverlay} from './useOverlay';
export type {
  OverlayAlign,
  OverlayContainerProps,
  OverlayContent,
  OverlayPosition,
  OverlayScrimMode,
  OverlayShowOn,
  UseOverlayOptions,
  UseOverlayResult,
  UseOverlayReturn,
} from './Overlay.types';
