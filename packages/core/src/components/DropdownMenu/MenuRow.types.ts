// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Item/Item.tsx（菜单行 props 子集）

/**
 * @file MenuRow.types.ts
 * @input 无
 * @output MenuRowProps / MenuRowSelectOptions —— 内部行组件（内部，不对外导出）
 * @position DropdownMenu 家族内部。
 *
 * MenuRow 是 Item 的菜单行适配层：行结构/密度/对齐/按压/链接根全部由 Item
 * 承载；这里只保留菜单族共用的主题契约（`data-size` / `data-variant`）与
 * 行激活语义（`onSelect` 的浏览器导航标记）。
 */

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/** 行被激活时传给父组件的载荷（官方 Item onClick + 链接行的浏览器导航标记）。 */
export interface MenuRowSelectOptions {
  /** true = 修饰键/中键点击，浏览器自己导航（行仍会关闭菜单）。 */
  isBrowserNavigation: boolean;
}

export interface MenuRowProps {
  /** 行的 role：menuitem / menuitemcheckbox / menuitemradio。 @default 'menuitem' */
  role?: string;
  /** 主标签（文本）。也可用 `#label` 插槽。 */
  label?: VNodeChild;
  /** 次要描述（文本）。也可用 `#description` 插槽；有值时输出带 id 的 span。 */
  description?: VNodeChild;
  /** 行尾内容（文本）。也可用 `#end-content` 插槽。 */
  endContent?: VNodeChild;
  /** 有地址时根元素是真正的 `<a>`（官方 isLinkRoot：as = link 组件）。 */
  href?: string;
  /** 链接 target（仅 href 时）。 */
  target?: '_blank' | '_self';
  /** 链接 rel（仅 href 时）；`_blank` 自动补 noopener noreferrer（官方 computeTargetAndRel）。 */
  rel?: string;
  /** 是否禁用。 @default false */
  isDisabled?: boolean;
  /** 菜单行尺寸（来自 trigger 按钮 size），反射为 `data-size`。 @default 'md' */
  size?: 'sm' | 'md' | 'lg';
  /** 视觉变体：destructive 用 error 前景色，反射为 `data-variant`。 @default 'default' */
  variant?: 'default' | 'destructive';
  /** 可选中行的 aria-checked（checkbox/radio 行）；普通 menuitem 为 null。 */
  ariaChecked?: boolean | null;
  /** 布局自定义（透传给 Item，官方 StyleXStyles → CSS 对象/数组，ADR-5）。 */
  xstyle?: XStyle;
  /** 行被激活（click/auxclick）时的回调；禁用时不会收到。 */
  onSelect?: (event: MouseEvent, options: MenuRowSelectOptions) => void;
}

/** 插槽内容类型（内部使用，便于子组件声明）。 */
export type MenuRowSlotContent = VNodeChild;
