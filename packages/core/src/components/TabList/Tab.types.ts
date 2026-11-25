// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TabList/Tab.tsx（TabProps）

/** @file Tab.types.ts */
import type {Component, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {LinkComponentType} from '../Link';

export interface TabProps {
  /** 该 tab 的唯一值（与 TabList value 匹配）。 */
  value: string;
  /** 可见标签；isLabelHidden 时作为 aria-label。 */
  label: string;
  /** 是否视觉隐藏标签（仅显示 icon/endContent）。@default false */
  isLabelHidden?: boolean;
  /** 导航 URL：非 tabs 模式渲染为 `<a>`；tabs 模式下被忽略。 */
  href?: string;
  /** 覆盖 LinkProvider 提供的导航组件。 */
  as?: LinkComponentType;
  /** 该 tab 控制的 panel id（tabs 模式 → aria-controls）。 */
  panelId?: string;
  /** 未选中时的图标。 */
  icon?: VNodeChild | Component;
  /** 选中时的图标（缺省回退 icon）。 */
  selectedIcon?: VNodeChild | Component;
  /** 标签后的内容（徽标 / 状态点）。 */
  endContent?: VNodeChild | Component;
  /** 自定义内联样式。 */
  xstyle?: XStyle;
  className?: string;
}
