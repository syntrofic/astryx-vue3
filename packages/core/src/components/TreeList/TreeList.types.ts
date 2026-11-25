// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TreeList/TreeListTypes.ts（75 行）+ TreeList.tsx
//   `TreeListProps`（L112-L158）+ index.ts 的 `TreeListVariantMap`。

/**
 * @file TreeList.types.ts
 * @input 无（纯类型）
 * @output TreeListProps / TreeListItemData / TreeListDensity / TreeListVariant /
 *   TreeListVariantMap / TreeListContent / AnimatedLayout
 * @position 与官方 .d.ts 对齐的公开类型；被 TreeList.vue / TreeListItem.ts / index.ts 使用。
 *
 * Vue ↔ React 类型映射（ADR-5）：
 * - `ReactNode` → `TreeListContent`（string / number / VNode / VNode[] / null），
 *   items 数据驱动的行内容仍通过 props 传入（不是插槽）；
 * - `CSSProperties` → Vue 的 `CSSProperties`；
 * - `StyleXStyles` → `XStyle`（普通 CSS 对象，ADR-5）；
 * - `React.Ref` → `defineExpose({el})`（见 TreeList.vue）；
 * - `animatedLayout`（官方 motion 句柄）→ `AnimatedLayout` 占位类型；布局动画子系统未移植
 *   （TEMP-PENDING，见 README / docs/parity/TreeList.md）。
 */

import type {CSSProperties, VNode} from 'vue';
import type {XStyle} from '../../utils';

/** Spacing density for tree list items. */
export type TreeListDensity = 'compact' | 'balanced' | 'spacious';

/**
 * 可扩展的 variant 映射（官方 `TreeListVariantMap`，主题包可通过 module augmentation
 * 增加自定义 variant）。
 */
export interface TreeListVariantMap {
  lineGuides: true;
  noGuides: true;
}

/**
 * Visual treatment of the hierarchy guide (connector) lines.
 * - `lineGuides`: connector lines between parent and child rows (default)
 * - `noGuides`: no connector lines; indentation alone conveys nesting
 */
export type TreeListVariant = keyof TreeListVariantMap;

/**
 * 官方 `ReactNode` 的 Vue 投影：树项的行内容可以是文本、数字或已构造的 VNode。
 * （fixtures 仅覆盖字符串，VNode 分支由单测覆盖。）
 */
export type TreeListContent = string | number | VNode | VNode[] | null | undefined;

import type {AnimatedLayout} from '../../motion/animatedLayout';
export type {AnimatedLayout} from '../../motion/animatedLayout';

/** Recursive item configuration for TreeList. */
export interface TreeListItemData {
  /** Unique identifier for the item. Used as rendering key and for expansion tracking. */
  id: string;

  /** Primary text label for the item. */
  label: TreeListContent;

  /** Secondary description text below the label. */
  description?: string;

  /** Content rendered before the label (icon, avatar, checkbox). */
  startContent?: TreeListContent;

  /** Content rendered after the label (badge, action button). */
  endContent?: TreeListContent;

  /** Nested child items. When present, the item renders an expand/collapse toggle. */
  children?: TreeListItemData[];

  /** Click handler for the item. */
  onClick?: (event: MouseEvent) => void;

  /** URL for link items. Renders an invisible anchor element. */
  href?: string;

  /** Link target (e.g., '_blank'). Only used with href. */
  target?: string;

  /** Whether the item is disabled. */
  isDisabled?: boolean;

  /** Whether the item is currently selected. */
  isSelected?: boolean;

  /** Whether the item is initially expanded. Only meaningful for items with children. */
  isExpanded?: boolean;

  /** 官方 StyleXStyles 的 Vue 投影：行元素的内联样式对象。 */
  xstyle?: XStyle;

  /** Class applied to the item's row element. */
  className?: string;

  /** Inline styles applied to the item's row element. */
  style?: CSSProperties;
}

export interface TreeListProps {
  /**
   * Tree items as a recursive data structure.
   * Each item can have nested `children` arrays.
   */
  items: TreeListItemData[];

  /**
   * Spacing density for tree list items.
   * @default 'balanced'
   */
  density?: TreeListDensity;

  /**
   * Visual treatment of the hierarchy guide (connector) lines.
   * @default 'lineGuides'
   */
  variant?: TreeListVariant;

  /**
   * Header content rendered above the tree list.
   * Semantically associated via aria-labelledby.
   * （也可用 `#header` 插槽；插槽优先。）
   */
  header?: TreeListContent;

  /**
   * The handle from `useAnimatedLayout({containerRef})`（官方布局动画句柄）。
   * 可选共享布局动画句柄。
   */
  animatedLayout?: AnimatedLayout;

  /** 官方 StyleXStyles 的 Vue 投影：根元素内联样式对象。 */
  xstyle?: XStyle;

  /** 迁移别名：Vue 侧主用 `class`（attrs 透传，保留此 prop 便于 React 用法迁移）。 */
  className?: string;

  /** 迁移别名：Vue 侧主用 `style`（attrs 透传）。 */
  style?: CSSProperties | string;

  /** Test ID for testing frameworks. */
  'data-testid'?: string;

  /** 树的 accessible name（有 header 时由 header 提供，此值被忽略）。 */
  'aria-label'?: string;

  /** 树的 accessible name 引用（有 header 时由 header id 提供）。 */
  'aria-labelledby'?: string;

  /** 原生 keydown 监听（官方 onKeyDown prop：先于树的键盘模型运行，可 preventDefault 拦截）。 */
  onKeyDown?: (event: KeyboardEvent) => void;
}
