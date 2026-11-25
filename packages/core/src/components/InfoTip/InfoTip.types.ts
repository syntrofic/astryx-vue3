// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/InfoTip/InfoTip.tsx（类型面）

/**
 * @file InfoTip.types.ts
 * @input 无（纯类型）
 * @output InfoTip / InfoTipSize 类型
 * @position InfoTip 模块类型唯一来源。
 */

import type {CSSProperties, VNode} from 'vue';
import type {IconSize} from '../Icon/Icon.types';
import type {XStyle} from '../../utils';

/** 信息图标尺寸（官方 `InfoTipSize` = IconSize）。 */
export type InfoTipSize = IconSize;

/** InfoTip 内容（官方 ReactNode 的 Vue 投影）。 */
export type InfoTipContent = string | number | VNode | VNode[] | null | undefined;

/** InfoTip props（官方 `InfoTipProps`）。 */
export interface InfoTipProps {
  /** 按钮揭示的帮助文本：短、非交互（需要链接/按钮请用 HoverCard）。 */
  content?: InfoTipContent;
  /** 按钮的可访问名称。 @default t('@astryx.infoTip.label') = 'More information'（无 Provider 时英文回退） */
  label?: string;
  /** 信息图标尺寸。 @default 'sm' */
  size?: InfoTipSize;
  /** 普通 CSS 属性对象 / 数组，合并进按钮内联样式。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class（也可直接用 class attr）。 */
  className?: string;
  /** 按钮内联样式。 */
  style?: CSSProperties;
}
