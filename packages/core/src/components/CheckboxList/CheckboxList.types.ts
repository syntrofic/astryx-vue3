// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CheckboxList/CheckboxList.tsx + CheckboxListItem.tsx（类型部分）
//           + src/CheckboxList/index.ts

/**
 * @file CheckboxList.types.ts
 * @input 官方 CheckboxListProps / CheckboxListItemProps / ListDensity / InputStatus
 * @output CheckboxListProps、CheckboxListItemProps、CheckboxListDensity 等
 * @position CheckboxList 目录公共类型（两个组件共用）。
 */

import type {VNodeChild} from 'vue';
import type {CSSProperties} from 'vue';
import type {SizeValue, XStyle} from '../../utils';
import type {InputStatusType} from '../Field/types';

/** 官方 `ListDensity`（List 目录）。 */
export type CheckboxListDensity = 'compact' | 'balanced' | 'spacious';

/** 官方 `ItemAlign`（CheckboxListItem 的 align）。 */
export type CheckboxListItemAlign = 'start' | 'center' | 'first-line';

/** 官方 `Field/types.ts` 的 `InputStatus`。 */
export interface CheckboxListStatus {
  type: InputStatusType;
  message?: string;
}

/**
 * CheckboxList 的公共 props（官方 CheckboxListProps 的 Vue 映射）。
 *
 * 与官方差异仅在 Vue 机制层：`children` → 默认插槽；`onChange` 是 prop 同时以
 * `change` / `update:value` 事件发出（支持 `v-model:value`）；省略 `value` 时为
 * standalone 模式（官方同义），提供 `defaultValue` 可做非受控集合。
 */
export interface CheckboxListProps {
  children?: VNodeChild;
  /** 组标签文本（始终渲染）。 */
  label: string;
  /** 是否视觉隐藏标签。@default false */
  isLabelHidden?: boolean;
  /** 组标签下方描述。 */
  description?: string;
  /** 是否可选（与 isRequired 互斥）。@default false */
  isOptional?: boolean;
  /** 是否必填（至少一个勾选；未勾选时首个可用 checkbox 带原生 required）。@default false */
  isRequired?: boolean;
  /** 组状态（错误时每个 checkbox aria-invalid，消息由组渲染）。 */
  status?: CheckboxListStatus;
  /** 当前选中值集合（提供即 collection 模式）。 */
  value?: string[];
  /** 非受控初始值（Vue 增补）。 */
  defaultValue?: string[];
  /** 选中值变化回调（官方 `onChange(values)`）。 */
  onChange?: (values: string[]) => void;
  /** 异步动作：pending 的项在 checkbox 内显示 Spinner 并阻止重试。 */
  changeAction?: (values: string[]) => void | Promise<void>;
  /** 列表项密度。@default 'balanced' */
  density?: CheckboxListDensity;
  /** 是否显示分隔线。@default false */
  hasDividers?: boolean;
  /** 是否整组禁用。@default false */
  isDisabled?: boolean;
  /** 整组禁用原因，交由各行 CheckboxInput 提供提示和可访问描述。 */
  disabledMessage?: string;
  /** 是否整组只读。@default false */
  isReadOnly?: boolean;
  /** 字段宽度：数字按 px，字符串原样。 */
  width?: SizeValue;
  /** 字段容器样式（官方 containerXstyle 的 Vue 等价物）。 */
  containerXstyle?: XStyle;
  /** 字段容器类名。 */
  containerClassName?: string;
  /** 字段容器内联样式。 */
  containerStyle?: CSSProperties;
  /** 组控件容器样式。 */
  controlXstyle?: XStyle;
  /** 组控件容器类名。 */
  controlClassName?: string;
  /** 组控件容器内联样式。 */
  controlStyle?: CSSProperties;
  /** 组元素上的调用方 ARIA 描述（追加在描述/状态之后之前）。 */
  ariaLabelledby?: string;
  /** @deprecated Use containerXstyle or controlXstyle instead. */
  xstyle?: XStyle;
  /** @deprecated Use containerClassName or controlClassName instead. */
  className?: string;
  /** @deprecated Use containerStyle or controlStyle instead. */
  style?: CSSProperties;
}

/**
 * CheckboxListItem 的公共 props（官方 CheckboxListItemProps 的 Vue 映射）。
 * `label` / `description` / `endContent` 内容型 prop 同时支持同名插槽，插槽优先。
 */
export interface CheckboxListItemProps {
  /** 行主标签（字符串单行截断；富内容用默认插槽 + aria-labelledby）。 */
  label?: VNodeChild;
  /** 控件可访问名（替代由可见标签派生的名字）。 */
  ariaLabel?: string;
  /** collection 模式的身份键（父级提供 value 数组时必填）。 */
  value?: string;
  /** 标签下方次内容。 */
  description?: VNodeChild;
  /** 标签区后的内容。 */
  endContent?: VNodeChild;
  /** 单项禁用。@default false */
  isDisabled?: boolean;
  /** 单项 loading（在 checkbox 内显示 Spinner）。@default false */
  isLoading?: boolean;
  /** standalone 模式的直接勾选态。 */
  isChecked?: boolean | 'indeterminate';
  /** standalone 模式的直接勾选回调。 */
  onCheck?: (checked: boolean) => void;
  /** Receives activation from the row's checkbox. */
  onClick?: (event: MouseEvent) => void;
  /** 与标签的垂直对齐。@default 'center' */
  align?: CheckboxListItemAlign;
  /** 调用方行样式。 */
  xstyle?: XStyle;
  /** `className` 迁移别名。 */
  className?: string;
  /** 调用方行内联样式。 */
  style?: CSSProperties;
}
