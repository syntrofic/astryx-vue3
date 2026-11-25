// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuItem.tsx（类型部分）

/**
 * @file DropdownMenuItem.types.ts
 * @input 无
 * @output DropdownMenuItemProps
 * @position DropdownMenu 家族；与官方 .d.ts 对齐（内容型 ReactNode → prop 或插槽）。
 */

import type {VNode, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {IconType, IconName} from '../Icon';

/**
 * 菜单项图标槽：语义名 / 图标组件 / 已渲染节点。
 * 注意：**不包含 boolean**（VNodeChild 含 boolean）。Vue 会据此推断运行时
 * prop 类型，Boolean 会让缺省的 icon 被转成 `false` 而不是 `undefined`。
 */
export type MenuItemIcon = IconType | IconName | string | VNode;

export interface DropdownMenuItemProps {
  /** 标签前的图标。 */
  icon?: MenuItemIcon;
  /** 主标签文本（也可用 `#label` 插槽）。 */
  label: VNodeChild;
  /** 标签下方的次要描述（也可用 `#description` 插槽）。 */
  description?: VNodeChild;
  /**
   * 选中回调。收到触发它的 click；键盘激活（Enter / Space）是携带按键修饰键的
   * 合成 click。有 `href` 时在浏览器导航前运行，修饰键点击会跳过它（交给浏览器）。
   */
  onClick?: (event: MouseEvent) => void;
  /** 行要导航到的地址；有地址时根元素是真正的 `<a>`。 */
  href?: string;
  /** 链接 target（仅 href 时）。 */
  target?: '_blank' | '_self';
  /** 链接 rel（仅 href 时）；`target="_blank"` 会自动补 noopener。 */
  rel?: string;
  /** 是否禁用。 @default false */
  isDisabled?: boolean;
  /** 标签/描述后的附加内容（也可用 `#end-content` 插槽）。 */
  endContent?: VNodeChild;
  /** 激活后是否关闭菜单。 @default true */
  hasCloseOnSelect?: boolean;
  /**
   * 视觉变体。`'destructive'` 用 error 色渲染标签、描述与图标。 @default 'default'
   */
  variant?: 'default' | 'destructive';
  /** 普通 CSS 属性对象/数组，合并进行根元素内联样式。 */
  xstyle?: XStyle;
  /** 迁移别名（官方 className）。 */
  className?: string;
  /** 测试 id。 */
  'data-testid'?: string;
  dataTestid?: string;
}
