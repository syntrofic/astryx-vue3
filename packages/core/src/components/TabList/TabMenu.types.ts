// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TabList/TabMenu.tsx（TabMenuProps）

/** @file TabMenu.types.ts */
import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {IconType} from '../Icon';

export interface TabMenuOption {
  value: string;
  label: string;
  icon?: VNodeChild | IconType;
}

export interface TabMenuProps {
  /** 触发器文本（无选中 option 时显示）与下拉标题。 */
  label: string;
  /** 下拉选项。 */
  options: TabMenuOption[];
  /** 自定义内联样式。 */
  xstyle?: XStyle;
  className?: string;
}
