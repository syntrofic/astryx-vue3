// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/index.ts

/**
 * @file uikit/index.ts（motion/uikit）
 * @output UIKit 常量表的入口：springs、每个 spring 常量、各域表
 *   （scroll/timing/navigation/picker/popover/progressBar/segmented/datePicker/
 *   sheet/slider/switch/zoomMedia）、reorder、手势阈值与 haptic 表
 * @position motion/uikit 入口；内部模块，不从包入口导出。
 */

export * from './gestures';
export {datePicker} from './datePicker';
export {navigation, registerNavigationTable} from './navigation';
export {picker} from './picker';
export {popover} from './popover';
export {progressBar, registerProgressBarTable} from './progressBar';
export {reorder} from './reorder';
export {registerScrollTable, scroll, DELAYS_CONTENT_TOUCHES_MS} from './scroll';
export {paging, registerPagingTable} from './paging';
export {segmentedControl, registerSegmentedTable} from './segmented';
export {sheet} from './sheet';
export {slider} from './slider';
export {swipeActions} from './swipeActions';
export * from './springs';
export {switchControl, registerSwitchTable} from './switch';
export * from './timing';
export {zoomMedia, registerZoomMediaTable} from './zoomMedia';
export {alertController} from './alert';
export {
  LONG_PRESS_ALLOWABLE_MOVEMENT_PX,
  LONG_PRESS_DURATION_MS,
} from './longPress';
