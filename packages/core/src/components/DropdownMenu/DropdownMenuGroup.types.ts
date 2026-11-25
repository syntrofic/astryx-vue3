// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuGroup.tsx（类型部分）

/**
 * @file DropdownMenuGroup.types.ts
 * @input 无
 * @output DropdownMenuGroupProps
 * @position DropdownMenu 家族；数据 API `{type:'section', title, items}` 的复合对应物。
 */

import type {VNodeChild} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';

export interface DropdownMenuGroupProps extends /* @vue-ignore */ Omit<BaseProps<HTMLDivElement>, 'role'> {
  /** Receives the native group element. */
  elementRef?: VueRef<HTMLDivElement>;
  /**
   * 组标题：显示在组内行上方，并作为组的可访问名（aria-labelledby）。
   * 省略则为无名组。内容应不可交互（控件放在 DropdownMenu 的 header/footer）。
   */
  title?: VNodeChild;
  /** 组内的行：菜单项、可选中项、子菜单。 */
  children?: VNodeChild;
  /** 普通 CSS 属性对象/数组。 */
  xstyle?: XStyle;
  /** 迁移别名（官方 className）。 */
  className?: string;
  /** 调用方自定义 aria-labelledby（仅无 title 时生效）。 */
  'aria-labelledby'?: string;
  /** `aria-labelledby` 的 camelCase 别名（Vue 会把 kebab prop 名 camel 化）。 */
  ariaLabelledby?: string;
}
