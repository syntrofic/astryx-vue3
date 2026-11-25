// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Selector/types.ts + SelectorOption.tsx（类型面）

/**
 * @file SelectorOption.types.ts
 * @input 官方 Selector/types.ts（选项数据形状）+ SelectorOption.tsx 的 Props
 * @output 选项数据/分组/分隔线/nullable 选项联合 + SelectorOptionProps
 * @position 选项形状的公共类型；Selector / MultiSelector / ComplexSelector 共用
 *
 * Vue 映射（ADR-5）：
 * - `ReactNode` → Content（组件/VNode/文本/数字）；
 * - 内容型 props（label / description / endContent / icon）也可用同名插槽提供
 *   （插槽优先），详见 README「props → 插槽映射表」。
 */

import type {Component, StyleValue, VNode, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {IconName, IconType, NamespacedIconName} from '../Icon';

/** 官方 `renderIconSlot` 接受的值（语义名 / 组件 / 已渲染节点）。 */
export type SelectorIcon = IconType | IconName | NamespacedIconName | VNode;

/** 官方 ReactNode 的 Vue 投影。 */
export type SelectorContent = Component | VNodeChild;

/**
 * A selectable option in the selector.
 */
export interface SelectorOptionData {
  value: string;
  /**
   * Kept a string, not a node: search filtering and type-ahead both lowercase
   * this to match keystrokes.
   */
  label?: string;
  description?: SelectorContent;
  disabled?: boolean;
  icon?: SelectorContent | SelectorIcon;
  /**
   * The option's secondary control — an Edit button beside a saved label —
   * as one node the caller renders and names; the host only places it. In
   * `MultiSelector`, any option carrying one turns the popup into a grid whose
   * rows pair the option with its action, reachable by pointer, touch, the
   * inline-end arrow, and a screen reader (`spec:AST-058`). `Selector` does
   * not render it yet and warns in development when an option carries one.
   * Absent and `null` mean the same: none.
   */
  action?: SelectorContent;
}

/**
 * A divider between options.
 */
export interface SelectorDivider {
  type: 'divider';
}

/**
 * A section/group of options with optional title.
 */
export interface SelectorSection {
  type: 'section';
  title?: string;
  options: SelectorOptionData[];
}

/**
 * Union of all option types passed to the `options` prop.
 * Can be a plain string, option data object, divider, or section.
 */
export type SelectorOptionType =
  | string
  | SelectorOptionData
  | SelectorDivider
  | SelectorSection;

/**
 * SelectorOptionProps（官方 SelectorOption.tsx 的 Props）。
 *
 * `layout` 默认 'stacked'；InputGroup 等高度被钉死的主机会强制 'inline'
 * （官方 `SelectorRowLayoutContext`，Vue 版为 `useSelectorRowLayout` inject）。
 */
export interface SelectorOptionProps {
  /** Icon to display before the label. */
  icon?: SelectorContent | SelectorIcon;
  /** Primary label text.（官方必填；Vue 模板也可用默认插槽） */
  label: SelectorContent;
  /** Secondary description text displayed below the label. */
  description?: SelectorContent;
  /**
   * How the label and description sit together. `stacked` puts the description
   * on its own line below the label; `inline` keeps both on one line.
   * @default 'stacked'
   */
  layout?: 'stacked' | 'inline';
  /** Additional content to render after the label/description. */
  endContent?: SelectorContent;
  className?: string;
  /** Inline styles applied after xstyle on the option root. */
  style?: StyleValue;
  /** 普通 CSS 属性对象 / 数组（官方 StyleXStyles 的 Vue 等价物，ADR-5）。 */
  xstyle?: XStyle;
}
