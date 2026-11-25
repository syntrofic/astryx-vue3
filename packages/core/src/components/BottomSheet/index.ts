// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/BottomSheet/index.ts

/**
 * @file BottomSheet 模块导出
 * @position 对应官方 `src/BottomSheet/index.ts`：BottomSheet / BottomSheetSwitcher
 *   以及 BottomSheetHeight / BottomSheetProps / BottomSheetSnapPoint 类型。
 */

export {default as BottomSheet} from './BottomSheet.vue';
export {default as BottomSheetSwitcher} from './BottomSheetSwitcher.vue';

export type {
  BottomSheetHeight,
  BottomSheetProps,
  BottomSheetSharedProps,
  BottomSheetSnapPoint,
  BottomSheetSwitcherProps,
  StandaloneBottomSheetProps,
  SwitcherBottomSheetProps,
} from './BottomSheet.types';
