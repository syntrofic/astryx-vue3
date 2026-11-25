// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Item/Item.tsx（类型部分）+ src/Swipe/swipeHost.ts

/**
 * @file Item.types.ts
 * @output ItemProps / ItemAlign / ItemDensity / ItemSwipeAction /
 *   ItemSwipeActions / ItemSwipeActionVariant / ItemSwipeBehavior / Swipe
 * @position Item 的公共类型，与官方 `.d.ts` 逐条对齐（官方 index.ts 的导出集合）。
 */

import type {Component, MaybeRefOrGetter, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/** 起始/结束内容插槽的垂直对齐方式。 */
export type ItemAlign = 'center' | 'start' | 'first-line';

/** 行密度。 */
export type ItemDensity = 'compact' | 'balanced' | 'spacious';

/** 滑动操作的外观（官方 `ItemSwipeActionVariant`）。 */
export type ItemSwipeActionVariant = 'neutral' | 'accent' | 'destructive';

/** 滑动释放行为（官方 `ItemSwipeBehavior`）。 */
export type ItemSwipeBehavior = 'reveal' | 'commit';

/**
 * 官方 `Swipe` 值（`src/Swipe/swipeHost.ts`）：由 `createSwipe` 生成、
 * 作为 `swipe` prop 传入的不透明值，携带滑动操作的运行时。
 */
export type {Swipe} from '../Swipe';
import type {Swipe} from '../Swipe';

/**
 * @deprecated 用 `SwipeAction`（`id` 必填、`onActivate` 收到 action id 与行
 * `itemKey`）。官方 `ItemSwipeAction` 的逐条映射；当前实现只接受、不消费。
 */
export interface ItemSwipeAction {
  id?: string;
  label: string;
  icon?: VNodeChild;
  onActivate: () => void | Promise<void>;
  isDisabled?: boolean;
  /** @default 'accent' */
  variant?: ItemSwipeActionVariant;
  /** @default false */
  hasRemoval?: boolean;
}

/** @deprecated 用 `CreateSwipeOptions`。官方 `ItemSwipeActions` 的逐条映射。 */
export interface ItemSwipeActions {
  leading?: ItemSwipeAction[];
  trailing?: ItemSwipeAction[];
}

/**
 * 内容槽类型：官方 `ReactNode` → Vue `VNodeChild`（字符串/数字/VNode/数组）。
 * 每个内容 prop 都同时支持同名插槽（内容优先，props 作为 parity/模板简写）。
 */
export type ItemContent = VNodeChild;

/**
 * 官方 `ItemProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLElement>` 的 `className` / `style` / `id` / `aria-*` /
 * `role` / `data-*` 及原生事件在 Vue 里走 attrs 透传（ADR-5）；`ref` 由模板 ref +
 * `defineExpose({el})` 承接。
 *
 * Vue 语义差异：
 * - `label` 在官方是必填 ReactNode；Vue 版允许改用 `#label` 插槽，故类型上可选
 *   （官方必填语义在文档与运行时保留：两者都缺时渲染空标签）。
 * - `interactiveRef` accepts a Vue ref or getter. `interactiveEl` remains supported.
 *   （Vue 惯例，与 ListItem 一致）。
 */
export interface ItemProps {
  'data-testid'?: string;
  className?: string;
  /**
   * 根元素渲染成什么：HTML 元素名，或需要别种根元素的调用方提供的组件。
   * 会导航的菜单行把应用的 link 组件传进来，行的根元素就是 anchor，
   * 带修饰键的点击/中键点击保持浏览器的语义。
   *
   * 只在行带 `role`（由父级持有键盘访问，行不再增加第二个 tab 停点）、且
   * `startContent` / `endContent` 里没有交互节点（anchor 内嵌套控件是非法的）
   * 时传组件。
   * @default 'div'
   */
  as?: string | Component;

  /**
   * 在 startContent 之前作为直接 flex 子元素渲染的标记。
   * 用于需要自定义基线对齐的列表项目符号/计数器。
   */
  marker?: ItemContent;

  /**
   * 在标签/描述区域之前渲染的内容。用于前导图标、头像或复选框。
   */
  startContent?: ItemContent;

  /**
   * 标识此项的主要文本（必填）。接受字符串（自动单行截断）或富内容。
   */
  label?: ItemContent;

  /**
   * 次要文本：副标题、描述或辅助信息。
   */
  description?: ItemContent;

  /**
   * 在标签/描述区域之后渲染的内容。用于徽章、元数据、时间戳或操作按钮。
   */
  endContent?: ItemContent;

  /**
   * 起始/结束内容槽的垂直对齐：`center` 让每个槽相对整个文本块居中；
   * `start` 让槽顶与文本顶对齐；`first-line` 让槽相对标签第一行居中，
   * 使小标记（状态点、单选圆、时间戳）在换行标签旁仍与第一行齐平。
   * 比该行更高的槽会把文本下移。
   * @default 'center'
   */
  align?: ItemAlign;

  /**
   * 密度：`compact`（4px 块内距）、`balanced`（8px）、`spacious`
   * （12px 块内距与内联内距）。
   * @default 'balanced'
   */
  density?: ItemDensity;

  /** 标签截断前的最大行数。设置后隐藏溢出并应用 ellipsis。 */
  labelLines?: number;

  /** 描述截断前的最大行数。设置后隐藏溢出并应用 ellipsis。 */
  descriptionLines?: number;

  /**
   * 标签与描述如何排列。`stacked` 让描述独占标签下方一行；`inline` 让两者同处
   * 一行、描述先省略，使行适配固定高度的宿主。
   * @default 'stacked'
   */
  layout?: 'stacked' | 'inline';

  /** 点击处理器：使项可点击，带按钮语义（渲染不可见 `<button>`）。 */
  onClick?: (event: MouseEvent) => void;

  /**
   * 指向项内嵌套控件（如 `startContent` 里的复选框）的 ref，该控件已提供项的
   * 键盘访问与动作。设置后项成为放大的点击/触摸目标，表面点击委托给该控件
   * （`useClickableContainer` 模式）：不渲染不可见 button/anchor，因此行不增加
   * 第二个 tab 停点（WCAG 4.1.2）。与 `onClick`/`href` 互斥——设置后二者被忽略。
   * 行被选中时，若控件没有自己的标记，行会把 `aria-current` 写到控件上。
   */
  interactiveEl?: HTMLElement | null;
  /** Nested interactive control. A stable ref or getter enables delegated mode before its element mounts. */
  interactiveRef?: MaybeRefOrGetter<HTMLElement | null>;

  /**
   * 链接 URL：通过不可见 anchor 使项成为链接。若根元素本身就是链接组件
   * （见 `as`），地址落在根元素上，不渲染不可见 anchor。
   */
  href?: string;

  /** 链接 target（如 `_blank`）。仅与 href 使用；`_blank` 自动补 noopener noreferrer。 */
  target?: '_blank' | '_self';

  /** 链接关系标记。target 为 `_blank` 时自动并入 noopener noreferrer。 */
  rel?: string;

  /**
   * 高亮状态（悬停/键盘焦点外观）。
   * @default false
   */
  isHighlighted?: boolean;

  /**
   * 选中状态。始终应用选中视觉；当 `role` 允许 `aria-selected`（option、tab、
   * row、gridcell、columnheader、rowheader、treeitem）时暴露为 `aria-selected`，
   * 否则回退到 `aria-current="true"`。调用方提供的 `aria-current` 始终优先。
   * @default false
   */
  isSelected?: boolean;

  /**
   * 禁用状态。交互行保持键盘可达但无法激活。
   * @default false
   */
  isDisabled?: boolean;

  /**
   * 行的滑动操作，由一次 `createSwipe` 调用配置。
   *
   * TEMP-PENDING Swipe：官方 `Swipe/swipeHost.ts` 的运行时（手势、面板、桥接）
   * 尚未移植；Vue 版接受该 prop 但不消费（无滑动层）。
   */
  swipe?: Swipe;

  /**
   * @deprecated 传 `swipe={createSwipe({leading, trailing})}`；设置 `swipe` 时忽略。
   *
   * TEMP-PENDING Swipe：未移植（同上），只接受、不渲染释放的面板。
   */
  swipeActions?: ItemSwipeActions;

  /**
   * @deprecated 在 `createSwipe` 的选项里传 `swipeBehavior`；设置 `swipe` 时忽略。
   * @default 'reveal'
   *
   * TEMP-PENDING Swipe：未移植（同上）。
   */
  swipeBehavior?: ItemSwipeBehavior;

  /** 布局自定义（官方 StyleXStyles → CSS 对象/数组，ADR-5）。 */
  xstyle?: XStyle;
}
