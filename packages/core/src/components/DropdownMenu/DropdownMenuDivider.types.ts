// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuDivider.tsx（类型部分）

/**
 * @file DropdownMenuDivider.types.ts
 * @input 无
 * @output DropdownMenuDividerProps
 * @position DropdownMenu 家族；数据 API `{type:'divider'}` 的复合对应物。
 */

import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';

export interface DropdownMenuDividerProps extends /* @vue-ignore */ Omit<BaseProps<HTMLDivElement>, 'role' | 'aria-orientation'> {
  /** Receives the native separator element. */
  elementRef?: VueRef<HTMLDivElement>;
  /** 普通 CSS 属性对象/数组。 */
  xstyle?: XStyle;
  /** 迁移别名（官方 className）。 */
  className?: string;
}
