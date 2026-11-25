// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toolbar/Toolbar.tsx（ToolbarProps）

/** @file Toolbar.types.ts */
import type {VNodeChild} from 'vue';
import type {SpacingStep, XStyle} from '../../utils';
import type {SectionVariant} from '../Section';

export type ToolbarSize = 'sm' | 'md' | 'lg';

export interface ToolbarProps {
  /** 起点内容。 */
  startContent?: VNodeChild;
  /** 居中内容：提供后切换为三 lane 布局。 */
  centerContent?: VNodeChild;
  /** 末尾内容。 */
  endContent?: VNodeChild;
  /** 工具栏的无障碍名称（aria-label，作用在内层 role="toolbar"）。 */
  label: string;
  /** 尺寸（同时向子组件级联）。@default 'md' */
  size?: ToolbarSize;
  /** 各 slot 内 item 间距（spacing 刻度）。@default 1 */
  gap?: SpacingStep;
  /** 键盘导航方向。@default 'horizontal' */
  orientation?: 'horizontal' | 'vertical';
  /** 透传给 Section 的 variant。@default 'transparent' */
  variant?: SectionVariant;
  /** 透传给 Section 的分隔线边。 */
  dividers?: ('top' | 'bottom' | 'start' | 'end')[];
  /** 自定义内联样式（透传 Section）。 */
  xstyle?: XStyle;
  /** Additional CSS class on the outer Section. */
  className?: string;
}
