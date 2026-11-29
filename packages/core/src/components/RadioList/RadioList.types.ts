// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/RadioList/RadioList.tsx + RadioListItem.tsx（类型部分）
//           + src/RadioList/index.ts

/**
 * @file RadioList.types.ts
 * @input 官方 RadioListProps / RadioListSize / RadioListItemProps / InputStatus
 * @output RadioListProps、RadioListSize、RadioListItemProps、RadioListItemStatus 等
 * @position RadioList 目录公共类型（两个组件共用）。React 专有事件/节点类型换成
 *   Vue 等价物（`label` / `description` / `startContent` / `endContent` 既可 prop 也可插槽）。
 */

import type {CSSProperties, VNodeChild} from 'vue';
import type {SizeValue, XStyle} from '../../utils';
import type {InputStatusType} from '../Field/types';

/** 官方 `RadioListSize`。 */
export type RadioListSize = 'sm' | 'md';

/** 官方 `Field/types.ts` 的 `InputStatus`。 */
export interface RadioListStatus {
  type: InputStatusType;
  message?: string;
}

/** 官方 `ItemAlign`（RadioListItem 的 align）。 */
export type RadioListItemAlign = 'start' | 'center' | 'first-line';

/** 简单内容（string / number / 组件 / VNode）的可渲染类型。 */
export type RadioListItemContent = VNodeChild;

/**
 * RadioList 的公共 props（官方 RadioListProps 的 Vue 映射）。
 *
 * 与官方差异仅在 Vue 机制层：`children` → 默认插槽；`onChange` 是 prop 同时以
 * `change` / `update:value` 事件发出（支持 `v-model:value`）；`value` 省略时按
 * 非受控（`defaultValue`）处理。
 */
export interface RadioListProps {
  'data-testid'?: string;
  children?: VNodeChild;
  /** 组标签文本（始终渲染）。 */
  label: string;
  /** 是否视觉隐藏标签。@default false */
  isLabelHidden?: boolean;
  /** 组标签下方描述。 */
  description?: string;
  /** 当前选中值。 */
  value?: string;
  /** 非受控初始值（Vue 增补）。@default '' */
  defaultValue?: string;
  /** 选中值变化回调。 */
  onChange?: (value: string) => void;
  /** 排列方向。@default 'vertical' */
  orientation?: 'vertical' | 'horizontal';
  /** 是否整组禁用。@default false */
  isDisabled?: boolean;
  /** 组内 radio 共享的 `name`；省略时生成内部唯一 name。 */
  htmlName?: string;
  /** 整组禁用原因，连接到组的 Tooltip 和各单选项的无障碍描述。 */
  disabledMessage?: string;
  /** 是否整组必填。@default false */
  isRequired?: boolean;
  /** 是否可选（与 isRequired 互斥）。@default false */
  isOptional?: boolean;
  /** 组状态（错误时 radiogroup + 每个 radio aria-invalid）。 */
  status?: RadioListStatus;
  /** 尺寸。@default 'md' */
  size?: RadioListSize;
  /** 字段宽度：数字按 px，字符串原样。 */
  width?: SizeValue;
  /** 标签末尾 info 图标的 Tooltip 文案。 */
  labelTooltip?: string;
  /** 字段容器样式（官方 containerXstyle 的 Vue 等价物）。 */
  containerXstyle?: XStyle;
  /** 字段容器类名。 */
  containerClassName?: string;
  /** 字段容器内联样式。 */
  containerStyle?: CSSProperties;
  /** radiogroup 控件容器样式。 */
  controlXstyle?: XStyle;
  /** radiogroup 控件容器类名。 */
  controlClassName?: string;
  /** radiogroup 控件容器内联样式。 */
  controlStyle?: CSSProperties;
  /** 聚焦回调（radiogroup）。 */
  onFocus?: (event: FocusEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  onBlur?: (event: FocusEvent) => void;
  /** @deprecated Use containerXstyle or controlXstyle instead. */
  xstyle?: XStyle;
  /** @deprecated Use containerClassName or controlClassName instead. */
  className?: string;
  /** @deprecated Use containerStyle or controlStyle instead. */
  style?: CSSProperties;
}

/**
 * RadioListItem 的公共 props（官方 RadioListItemProps 的 Vue 映射）。
 *
 * `label` / `description` / `startContent` / `endContent` 内容型 prop 同时支持
 * 同名插槽（`label` / `description` / `start-content` / `end-content`），插槽优先。
 */
export interface RadioListItemProps {
  /** 单选主标签（官方 ReactNode → prop 或默认/`label` 插槽）。 */
  label?: VNodeChild;
  /** 控件可访问名（替代由可见标签派生的名字）。 */
  ariaLabel?: string;
  /** 本项的值（必填；官方 RadioList 是单选值模型，没有 CheckboxList 的 collection 模式）。 */
  value: string;
  /** Receives activation from the row's radio input. */
  onClick?: (event: MouseEvent) => void;
  /** 次内容（标签下方）。 */
  description?: VNodeChild;
  /** 单项禁用。@default false */
  isDisabled?: boolean;
  /** 圆圈前的内容（在圆圈之后渲染，官方媒体区顺序）。 */
  startContent?: RadioListItemContent;
  /** 标签后的内容。 */
  endContent?: RadioListItemContent;
  /** 与标签的垂直对齐。@default 'center' */
  align?: RadioListItemAlign;
  /** 调用方行样式。 */
  xstyle?: XStyle;
  /** `className` 迁移别名。 */
  className?: string;
  /** 调用方行内联样式。 */
  style?: CSSProperties;
}
