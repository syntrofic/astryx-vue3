// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input ScrollableArea 组件 + hook 独占声明（scrollable-area.css）
 * @output 对应官方 `src/ScrollableArea/index.ts` 的导出集合
 * @position `@syntrofic/core/ScrollableArea` 子路径入口。
 *
 * `scrollable-area.css` 承载官方组件**自身 stylex 之外**的声明（hook 的 overflow
 * 动态样式、共享 focus ring、Layout 的 block 出血发布）；放 .vue 会被 parity:css
 * 判为多余属性，故按独立 CSS 文件提供（见 README §5）。
 */

import ScrollableArea from './ScrollableArea.vue';
import './scrollable-area.css';

export {ScrollableArea};
export {useScrollableArea} from '../../composables/useScrollableArea';
export type {ScrollableAreaProps, ScrollableAreaStickyContainment} from './ScrollableArea.types';
export type {
  ScrollAxis,
  ScrollAxisState,
  ScrollableElementProps,
  ScrollOverscroll,
  ScrollStickyContainment,
  ScrollKeyboardAccess,
  ScrollableAreaState,
  UseScrollableAreaOptions,
  UseScrollableAreaResult,
} from '../../composables/useScrollableArea';
