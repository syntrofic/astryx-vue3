// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SegmentedControl/index.ts

/**
 * @file SegmentedControl 组件导出
 * @output 对应官方 `src/SegmentedControl/index.ts` 的导出集合：
 *   SegmentedControl、SegmentedControlItem、
 *   SegmentedControlProps、SegmentedControlItemProps、
 *   SegmentedControlSize、SegmentedControlLayout。
 * @position `@syntrofic/core/SegmentedControl` 子路径入口。
 */

import SegmentedControl from './SegmentedControl.vue';
import SegmentedControlItem from './SegmentedControlItem.vue';
// 官方分段项从共享 utils（focusOutline / interactionOverlay）与 internal
// （touchHitArea）取样式；这些声明不在本组件 CSS spec 内，独立 CSS 引入。
import './segmented-extra.css';

export type {SegmentedControlProps} from './SegmentedControl.types';
export type {SegmentedControlItemProps} from './SegmentedControlItem.types';
export type {
  SegmentedControlSize,
  SegmentedControlLayout,
  SegmentedControlContextValue,
} from './SegmentedControlContext';
export {useSegmentedControlContext} from './SegmentedControlContext';

export {SegmentedControl, SegmentedControlItem};
