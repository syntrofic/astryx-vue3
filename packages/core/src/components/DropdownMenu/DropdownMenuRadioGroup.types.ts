// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuRadioGroup.tsx（类型部分）

/**
 * @file DropdownMenuRadioGroup.types.ts
 * @input 无
 * @output DropdownMenuRadioGroupProps
 * @position DropdownMenu 家族；单选组（role="group" 的 menuitemradio）。
 */

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

export interface DropdownMenuRadioGroupProps {
  /**
   * 组内当前选中的值。尚未选中时传 `undefined`。
   */
  value: string | undefined;
  /**
   * 选中值变化时回调。官方标记为必填；Vue 版放宽为可选（parity fixtures
   * 无法序列化函数），运行时行为一致。
   */
  onChange?: (value: string) => void;
  /**
   * 组的可访问名（aria-label），让 screen reader 把单选读成一个命名集合
   * （例如 "Sort by"）。即使 `aria-labelledby` 指向可见文本也要求提供：
   * 可见引用成为计算名，`label` 仍是回退。
   */
  label: string;
  /**
   * 选中某个值后是否关闭菜单。radio 默认关闭（单次选择提交），
   * 与默认保持打开的 checkbox 不同。 @default true
   */
  hasCloseOnSelect?: boolean;
  /** 组内的 DropdownMenuRadioItem。 */
  children?: VNodeChild;
  /** 普通 CSS 属性对象/数组。 */
  xstyle?: XStyle;
  /** 迁移别名（官方 className）。 */
  className?: string;
}
