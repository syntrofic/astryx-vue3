// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatComposerDrawer.tsx（类型部分）

/**
 * @file ChatComposerDrawer.types.ts
 * @output ChatComposerDrawerProps
 * @position ChatComposerDrawer 公共类型；与官方 .d.ts 对齐。
 */

import type {ChatContent, XStyle} from './chatTypes';

export interface ChatComposerDrawerProps {
  'data-testid'?: string;
  /** children — 抽屉内容（附件、上下文 chip、预览等），默认插槽。 */
  // children → 默认插槽
  /**
   * Total item count — shown in the collapsed badge.
   * When omitted, the component doesn't support collapse.
   */
  count?: number;
  /**
   * Label shown next to the count in the default collapsed summary and used to
   * name the expand/collapse action.
   * @default 'Items'
   */
  label?: string;
  /**
   * Visual content for the canonical Collapsed summary anatomy part. Replaces
   * the complete default Badge and label when count enables collapse.
   */
  collapsedSummary?: ChatContent;
  /** Whether the drawer is collapsed. Uncontrolled by default. */
  isCollapsed?: boolean;
  /**
   * Default collapsed state for uncontrolled usage.
   * @default false
   */
  defaultIsCollapsed?: boolean;
  /** Callback when collapsed state changes. */
  onCollapsedChange?: (isCollapsed: boolean) => void;
  /** 普通 CSS 属性对象 / 数组。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: Record<string, string | number>;
}
