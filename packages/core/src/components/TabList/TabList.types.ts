// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TabList/TabList.tsx（TabListProps）

/** @file TabList.types.ts */
import type {XStyle} from '../../utils';
import type {TabListLayout, TabListSize} from './TabListContext';

/**
 * 标签宽度不足时的行为：auto（当前等同 scroll）/ scroll / visible。
 */
export type TabListOverflow = 'auto' | 'scroll' | 'visible';

/** Edge alignment of the first/last label relative to its container. */
export type TabListEdge = 'padded' | 'outset' | 'outsetStart' | 'outsetEnd' | 'bleed';

export interface TabListProps {
  /** Additional classes on the navigation surface. */
  className?: string;
  /** 当前选中的 tab 值（受控）。 */
  value: string;
  /** 选中变化回调；也支持 `v-model:value`。 */
  onChange?: (value: string) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  onFocus?: (event: FocusEvent) => void;
  onBlur?: (event: FocusEvent) => void;
  /** tab 悬停目标尺寸（sm/md/lg）。@default 'md' */
  size?: TabListSize;
  /** 布局：hug 内容宽 / fill 等分。@default 'hug' */
  layout?: TabListLayout;
  /** 是否显示底部一条分隔线。@default false */
  hasDivider?: boolean;
  /** @deprecated Use edge="bleed". An explicit edge takes precedence. */
  isFullBleed?: boolean;
  /** Logical sides where tabs can extend into the container padding. @default 'padded' */
  edge?: TabListEdge;
  /**
   * strip 的 ARIA role：`'tablist'` 切换为 WAI-ARIA tabs 模式
   * （role=tablist/tab + aria-selected + aria-controls）；未设置时渲染 `<nav>`
   * 并用 aria-current 标记当前项。
   */
  role?: string;
  /** tabs 比 strip 宽时的行为。@default 'auto' */
  overflow?: TabListOverflow;
  /** 自定义内联样式。 */
  xstyle?: XStyle;
}
