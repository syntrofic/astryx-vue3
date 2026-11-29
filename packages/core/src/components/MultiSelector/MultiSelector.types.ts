// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MultiSelector/MultiSelector.tsx（2897 行，类型面）
//           + src/MultiSelector/types.ts + src/MultiSelector/index.ts

/**
 * @file MultiSelector.types.ts
 * @input 官方 MultiSelector Props / SelectedItem / Change / RenderTriggerProps
 * @output 与官方 .d.ts 对齐的公共类型（选项类型复用 Selector 家族定义）
 * @position MultiSelector 类型唯一来源
 */

import type {Component, CSSProperties, VNode, VNodeChild} from 'vue';
import type {IconType} from '../Icon';
import type {
  FieldContainerStyleProps,
  FieldControlStyleProps,
} from '../Field';
import type {SizeValue} from '../../utils';
import type {VueRef} from '../../composables/useMergedRefs';
import type {
  SelectorDivider as MultiSelectorDivider,
  SelectorOptionData as MultiSelectorOptionData,
  SelectorOptionType as MultiSelectorOptionType,
  SelectorSection as MultiSelectorSection,
} from '../Selector';

export type {
  MultiSelectorDivider,
  MultiSelectorOptionData,
  MultiSelectorOptionType,
  MultiSelectorSection,
};

export type MultiSelectorSize = 'sm' | 'md' | 'lg';
export type MultiSelectorVariant = 'input' | 'secondary' | 'ghost';
export type MultiSelectorPresentation = 'popover' | 'bottom-sheet' | 'adaptive';
export type MultiSelectorStatusType = 'warning' | 'error' | 'success';

export interface MultiSelectorStatus {
  type: MultiSelectorStatusType;
  message?: string;
}

/** 官方 MultiSelectorChange：搜索里「Create "query"」行的选中。 */
export interface MultiSelectorChange {
  type: 'create';
  query: string;
}

/** 官方 MultiSelectorSelectedItem（value + 解析后的 label，按选择顺序）。 */
export interface MultiSelectorSelectedItem {
  value: string;
  label: string;
}

/** 官方 MultiSelectorHandle。 */
export interface MultiSelectorHandle {
  open: () => void;
  close: () => void;
  toggle: () => void;
  isOpen: () => boolean;
}

/**
 * 官方 MultiSelectorRenderTriggerProps（自绘控件模式）。
 * 官方接口额外继承 `Omit<FieldInputBaseProps, …>`（BaseProps 的 HTML/aria 属性
 * 载体）；Vue 版把运行时会透传的常用字段列为可选字段，事件用原生事件类型。
 */
export interface MultiSelectorRenderTriggerProps {
  ref: (element: HTMLElement | null) => void;
  id: string;
  onClick?: (event: MouseEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  onFocus: (event: FocusEvent) => void;
  role?: string;
  'aria-describedby'?: string;
  'aria-labelledby'?: string;
  'aria-haspopup'?: 'listbox' | 'grid' | 'dialog';
  'aria-expanded': boolean;
  'aria-controls'?: string;
  'aria-busy': boolean | undefined;
  'aria-disabled'?: boolean | string | undefined;
  'aria-readonly'?: boolean;
}

/** 官方 MultiSelectorRenderTrigger 的 Vue 形态。 */
export type MultiSelectorTriggerRenderer = (
  props: MultiSelectorRenderTriggerProps,
) => VNodeChild;

/** 官方 MultiSelectorProps 的 Vue 投影。 */
export interface MultiSelectorProps<
  T extends MultiSelectorOptionType = MultiSelectorOptionType,
>
  extends FieldContainerStyleProps,
    FieldControlStyleProps {
  label: string;
  options: T[];
  /** 受控值：选中的 value 数组。 */
  value?: string[];
  /** Reports a selection change and includes the create action when applicable. */
  onChange?: (value: string[], change?: MultiSelectorChange) => void;
  onClick?: (event: MouseEvent) => void;
  onFocus?: (event: FocusEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  /** 官方 MULTI 没有 defaultValue（value 必填）；Vue 版保持受控。 */
  isLabelHidden?: boolean;
  description?: string;
  isOptional?: boolean;
  isRequired?: boolean;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  disabledMessage?: string;
  isLoading?: boolean;
  placeholder?: string;
  size?: MultiSelectorSize;
  variant?: MultiSelectorVariant;
  status?: MultiSelectorStatus;
  statusVariant?: 'attached' | 'detached' | 'tooltip';
  width?: SizeValue;
  labelTooltip?: string;
  /**
   * 起始图标（官方 `ReactNode | IconType`）：
   * 语义名字符串、图标组件或已渲染的 VNode；也可用 `start-icon` 插槽。
   */
  startIcon?: VNodeChild | IconType;
  hasClear?: boolean;
  /** 关闭态展示方式：count（"N selected"）/ labels（"A, B, +N"）/ badges。 */
  triggerDisplay?: 'count' | 'labels' | 'badges';
  /** count/labels 的自定义文案（badges 不调用）。 */
  formatValue?: (items: MultiSelectorSelectedItem[]) => string;
  /** badges 模式最多展示几个，其余折成 "+N"。@default 3 */
  maxBadges?: number;
  /** 是否提供「全选」行。@default false */
  hasSelectAll?: boolean;
  selectAllLabel?: string;
  hasSearch?: boolean;
  searchPlaceholder?: string;
  /** 无选项时的内容（官方 `ReactNode`）；字符串、VNode 或组件。 */
  emptyText?: VNodeChild | Component;
  /** 搜索无结果时的内容（官方 `ReactNode`）；字符串、VNode 或组件。 */
  emptySearchText?: VNodeChild | Component;
  /** 官方 hasCreate：搜索无精确匹配时提供 Create 行（onChange 带 change 描述）。 */
  hasCreate?: boolean;
  /** 自定义选项内容渲染（官方返回 `ReactNode`）；也可用 `option` 作用域插槽。 */
  renderOption?: (option: MultiSelectorOptionData) => VNodeChild | Component;
  indicatorPosition?: 'start' | 'end';
  presentation?: MultiSelectorPresentation;
  isDefaultOpen?: boolean;
  htmlName?: string;
  renderTrigger?: MultiSelectorTriggerRenderer;
  /** Imperatively open, close, or read the current panel state. */
  handleRef?: VueRef<MultiSelectorHandle>;
  onOpenChange?: (isOpen: boolean) => void;
  changeAction?: (value: string[]) => void | Promise<void>;
  'data-testid'?: string;
}

/** 内容渲染兼容类型别名。 */
export type MultiSelectorContent = unknown;
export type MultiSelectorStyle = CSSProperties | VNode | null | undefined;
