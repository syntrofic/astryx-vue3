// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/List/ListItem.tsx（ListItemProps）

/**
 * @file ListItem.types.ts
 * @input —
 * @output ListItemProps / ItemAlign / ListItemContent
 * @position 与官方 ListItemProps 逐条对齐。官方 `label`/`description`/
 *   `startContent`/`endContent` 是 ReactNode；Vue 版同时接受 prop（parity 简写）
 *   与同名插槽（label / description / start / end）。
 */

import type {MaybeRefOrGetter, VNode} from 'vue';
import type {XStyle} from '../../utils';
import type {ItemSwipeActions, ItemSwipeBehavior} from './List.types';
import type {Swipe} from '../Item';

/** 内容 prop：字符串（自动单行截断）/ VNode / 数字。 */
export type ListItemContent = string | number | VNode | null | undefined;

/** 官方 ItemAlign：start / end 槽相对 label 的垂直对齐。 */
export type ItemAlign = 'center' | 'start' | 'first-line';

export interface ListItemProps {
  className?: string;
  /** 主文本（string 自动单行截断；也可用 #label 插槽）。 */
  label?: ListItemContent;
  /** 次文本（string 自动单行截断；也可用 #description 插槽）。 */
  description?: ListItemContent;
  /** label 之前的内容（图标 / 头像 / 复选框）。 */
  startContent?: ListItemContent;
  /** label/description 之后的内容（徽标 / 动作按钮 / 箭头）。 */
  endContent?: ListItemContent;
  /** start/end 槽相对 label 的垂直对齐。@default 'center' */
  align?: ItemAlign;
  /** 点击回调（提供即启用交互行 + 隐形 button）。 */
  onClick?: (event: MouseEvent) => void;
  /**
   * 官方 `interactiveRef`：行内已提供键盘访问与动作的嵌套控件（如 checkbox）。
   * 提供时行不渲染隐形 button/anchor，只把表面点击转发给它。
   */
  interactiveRef?: MaybeRefOrGetter<HTMLElement | null>;
  /** Vue compatibility for an element supplied directly. */
  interactiveEl?: HTMLElement | null;
  /** 链接地址（渲染隐形 anchor）。 */
  href?: string;
  /** 链接 target（仅 href 时有意义）。 */
  target?: string;
  /** 链接 rel（target="_blank" 时自动补 noopener noreferrer）。 */
  rel?: string;
  /** 是否禁用。@default false */
  isDisabled?: boolean;
  /** 是否选中。@default false */
  isSelected?: boolean;
  /** 行的 itemKey（列表动画/重排的身份；独立于 v-for 的 key）。 */
  itemKey?: string | number;
  /** 官方 `swipe`：`createSwipe` 生成的值（经 `swipeWithItemKey` 带上 itemKey）。 */
  swipe?: Swipe;
  /** @deprecated 用 `swipe`；`swipe` 路径优先。 */
  swipeActions?: ItemSwipeActions;
  /** @deprecated 在 `swipe` 中设置。@default 'reveal' */
  swipeBehavior?: ItemSwipeBehavior;
  /** 自定义内联样式。 */
  xstyle?: XStyle;
}
