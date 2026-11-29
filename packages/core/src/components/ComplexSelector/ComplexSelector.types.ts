// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ComplexSelector/ComplexSelector.tsx（1092 行，类型面）

/**
 * @file ComplexSelector.types.ts
 * @input 官方 ComplexSelector 的 Props / Handle / RenderTriggerProps / RenderState
 * @output 与官方 .d.ts 对齐的公共类型
 * @position ComplexSelector 类型唯一来源
 *
 * Vue 映射（ADR-5）：
 * - `children(value, onChange, close, state)` → 默认作用域插槽
 *   `#default="{value, onChange, close, state}"`（同名 `children` prop 也接受函数，
 *   便于迁移代码直接搬运）；
 * - `renderTrigger(props)` → `#trigger="triggerProps"` 作用域插槽；
 * - `handleRef` accepts Vue refs, callbacks and mutable ref objects. A template ref exposes the same handle.
 * - `onOpenChange` → `emit('openChange', isOpen)`。
 */

import type {Component, CSSProperties, VNode, VNodeChild} from 'vue';
import type {VueRef} from '../../composables/useMergedRefs';
import type {
  FieldContainerStyleProps,
  FieldControlStyleProps,
  FieldStatusType,
} from '../Field';
import type {LayerAlignment, LayerPlacement} from '../Layer';
import type {SizeValue, XStyle} from '../../utils';
import type {IconName, IconType} from '../Icon';

export type ComplexSelectorVariant = 'input' | 'secondary' | 'ghost';
export type ComplexSelectorSize = 'sm' | 'md' | 'lg';

/** 官方 ComplexSelectorStatus（复用 FieldStatusType）。 */
export type ComplexSelectorStatusType = FieldStatusType;

export interface ComplexSelectorStatus {
  type: ComplexSelectorStatusType;
  message?: string;
}

/** 官方 ComplexSelectorRenderState（内容渲染函数第四个参数）。 */
export interface ComplexSelectorRenderState {
  isOpen: boolean;
  isBusy: boolean;
  /** 内置 trigger 的 id（内容可用它做 `for`/描述关联）。 */
  triggerId: string;
  /** 弹层内容容器 id。 */
  contentId: string;
}

/** 官方 ComplexSelectorHandle（命令式 open/close/toggle/isOpen）。 */
export interface ComplexSelectorHandle {
  open: () => void;
  close: () => void;
  toggle: () => void;
  isOpen: () => boolean;
}

/**
 * 官方 ComplexSelectorRenderTriggerProps：调用方自绘 trigger 时展开到控件上。
 * （事件回调已投影为 Vue 原生事件名。）
 */
export interface ComplexSelectorRenderTriggerProps {
  ref: (element: HTMLElement | null) => void;
  id: string;
  onClick: (event: MouseEvent) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  /** Native Vue DOM listener spelling for v-bind. */
  onKeydown: (event: KeyboardEvent) => void;
  role: 'combobox';
  'aria-haspopup': 'dialog';
  'aria-expanded': boolean;
  'aria-controls': string;
  'aria-busy': boolean | undefined;
  'aria-required': 'true' | undefined;
  'aria-disabled': 'true' | undefined;
  'aria-label': string | undefined;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
}

/** 内容渲染函数的 Vue 形态。 */
export type ComplexSelectorContent<Value = unknown> = (
  value: Value,
  onChange: (value: Value) => void,
  close: () => void,
  state: ComplexSelectorRenderState,
) => VNodeChild;

export type ComplexSelectorTriggerRenderer = (
  props: ComplexSelectorRenderTriggerProps,
) => VNodeChild;

/** 官方 ComplexSelectorProps 的 Vue 投影。 */
export interface ComplexSelectorProps<Value = unknown>
  extends FieldContainerStyleProps,
    FieldControlStyleProps {
  label: string;
  value: Value;
  onChange?: (value: Value) => void;
  onClick?: (event: MouseEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  /** 官方 children 渲染函数（也可用默认作用域插槽）。 */
  children?: ComplexSelectorContent<Value>;
  /** 变更后的异步动作。运行期间内容读取乐观值并显示 busy 反馈。 */
  changeAction?: (value: Value) => void | Promise<void>;
  /** 关闭态 trigger 内容（官方 `ReactNode`）；字符串、VNode 或组件。 */
  triggerLabel?: VNodeChild | Component;
  /** 无 triggerLabel 时的占位文案（官方 `ReactNode`）；字符串、VNode 或组件。 */
  placeholder?: VNodeChild | Component;
  isLabelHidden?: boolean;
  description?: string;
  isOptional?: boolean;
  isRequired?: boolean;
  isDisabled?: boolean;
  disabledMessage?: string;
  isLoading?: boolean;
  status?: ComplexSelectorStatus;
  statusVariant?: 'attached' | 'detached' | 'tooltip';
  labelTooltip?: string;
  size?: ComplexSelectorSize;
  variant?: ComplexSelectorVariant;
  /**
   * 起始图标（官方 `ReactNode | IconType`）：
   * 语义名字符串、图标组件或已渲染的 VNode。
   */
  startIcon?: VNodeChild | IconType;
  width?: SizeValue;
  placement?: LayerPlacement;
  alignment?: LayerAlignment;
  handleRef?: VueRef<ComplexSelectorHandle>;
  renderTrigger?: ComplexSelectorTriggerRenderer;
  onOpenChange?: (isOpen: boolean) => void;
  contentXstyle?: XStyle;
  'data-testid'?: string;
}

/** 内容容器样式入参。 */
export interface ComplexSelectorContentStyleProps {
  contentXstyle?: XStyle;
}

/** 根元素 attrs 透传用的样式类型别名。 */
export type ComplexSelectorStyle = CSSProperties | VNode | null | undefined;

/** 图标槽值类型别名（便于 README 引用）。 */
export type ComplexSelectorIcon = IconName | IconType | VNode;
