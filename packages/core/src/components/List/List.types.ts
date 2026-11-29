// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/List/List.tsx（ListProps）、ListContext.tsx

/**
 * @file List.types.ts
 * @input —
 * @output ListProps / ListDensity / ListEdge / ListStyle（= 官方 ListMarkerStyle）
 * @position 与官方 `List.tsx` 的 props 逐条对齐；`AnimatedLayout` / `Reorderable`
 *   为官方内部子系统（未移植）的不透明类型别名，见 README 的 TEMP-PENDING。
 */

import type {VNode, VNodeChild} from 'vue';
import type {AnimatedLayout} from '../../motion/animatedLayout';
import type {Reorderable} from '../../reorderable/createReorderable';
import type {XStyle} from '../../utils';
import type {ItemSwipeActionVariant} from '../Swipe';

/** 滑动操作外观 / 释放行为（官方 `ItemSwipeActionVariant` / `ItemSwipeBehavior`）。 */
export type {ItemSwipeActionVariant, ItemSwipeBehavior} from '../Swipe';

/** 行间距密度。 */
export type ListDensity = 'compact' | 'balanced' | 'spacious';

/** 行的文字/分隔线/背景相对容器内边距的位置。 */
export type ListEdge = 'padded' | 'flush' | 'outset' | 'bleed';

/** 公开的 marker 样式（官方 `ListStyle`，内部 `ListMarkerStyle` 的公开子集）。 */
export type ListStyle = 'none' | 'disc' | 'decimal' | 'circle';

export type {AnimatedLayout, Reorderable};

/** 内容型 prop（官方 `ReactNode` 的 Vue 映射，与 `TreeListContent` 同形）。 */
export type ListContent = string | number | VNode | VNode[] | null | undefined;

export interface ItemSwipeAction {
  id?: string;
  label: string;
  icon?: VNodeChild;
  onActivate: () => void | Promise<void>;
  isDisabled?: boolean;
  variant?: ItemSwipeActionVariant;
  hasRemoval?: boolean;
}

export interface ItemSwipeActions {
  leading?: ItemSwipeAction[];
  trailing?: ItemSwipeAction[];
}

export interface ListProps {
  'data-testid'?: string;
  /** Additional class on the list element. */
  className?: string;

  /** 列表项（应为 ListItem 组件，或任意 li 内容）。 */
  // 说明：官方 children: ReactNode → Vue 默认插槽。
  /** 行间距密度。@default 'balanced' */
  density?: ListDensity;
  /** 是否在行之间显示分隔线。@default false */
  hasDividers?: boolean;
  /** 官方 `useAnimatedLayout` 句柄。 */
  animatedLayout?: AnimatedLayout;
  /** 官方 `createReorderable` 对象。 */
  reorderable?: Reorderable;
  /**
   * 行的文字、分隔线与 hover/选中背景相对列表边缘与容器内边距的位置。
   * @default 'padded'
   */
  edge?: ListEdge;
  /** @deprecated 用 `edge="outset"`；`edge` 同时给出时以 `edge` 为准。 */
  edgeCompensation?: 'inline';
  /** 列表上方的标题内容（与列表通过 aria-labelledby 关联）。 */
  // 说明：官方 `header: ReactNode` → Vue 同时支持 header prop（内容）与 #header 插槽。
  header?: ListContent;
  /** marker 样式；`decimal` 渲染 `<ol>`。@default 'none' */
  listStyle?: ListStyle;
  /** 有序列表起始编号（`listStyle="decimal"`）。@default 1 */
  start?: number;
  /** 自定义内联样式（官方 StyleXStyles 的等价物）。 */
  xstyle?: XStyle;
}
