// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Switch/Switch.tsx（类型部分）+ src/Switch/index.ts

/**
 * @file Switch.types.ts
 * @input 官方 SwitchProps / SwitchLabelPosition / SwitchLabelSpacing / InputStatus
 * @output SwitchProps、SwitchLabelPosition、SwitchLabelSpacing、SwitchInputStatus
 * @position 组件 props 类型面（ADR-5）。React 专有事件类型换成 Vue 等价物。
 */

import type {CSSProperties} from 'vue';
import type {SizeValue, XStyle} from '../../utils';
import type {FieldLabelProps} from '../Field';

/** 官方 `SwitchLabelPosition`：标签在开关哪一侧。 */
export type SwitchLabelPosition = 'start' | 'end';

/** 官方 `SwitchLabelSpacing`：标签与开关的间距行为。 */
export type SwitchLabelSpacing = 'hug' | 'spread';

/** 官方 `Switch` 的 size。 */
export type SwitchSize = 'sm' | 'md';

/** 官方 `Field/types.ts` 的 `InputStatusType`。 */
export type SwitchStatusType = 'warning' | 'error' | 'success';

/** 官方 `Field/types.ts` 的 `InputStatus`。 */
export interface SwitchStatus {
  type: SwitchStatusType;
  message?: string;
}

/** 原生 `change` 事件（只用到 target / defaultPrevented）。 */
export type SwitchChangeEvent = Event & {readonly target: HTMLInputElement};
/** 原生 `focus` / `blur` 事件。 */
export type SwitchFocusEvent = FocusEvent & {readonly target: HTMLInputElement};

/**
 * Switch 的公共 props（与官方逐条同名同类型）。
 *
 * Vue 机制层差异见 README：`value` 省略时按非受控（`defaultValue`）处理；
 * `onChange` 既是 prop 也以 `change` 事件发出（`emit('change', checked, e)`），
 * 同时发出 `update:value` 支持 `v-model:value`。
 */
export interface SwitchProps {
  /** 标签文本（始终渲染，供无障碍读取）。 */
  label: string;
  /** 是否视觉隐藏标签（仍在无障碍树中）。@default false */
  isLabelHidden?: boolean;
  /** 标签下方描述文本。 */
  description?: string;
  /** 状态变化回调；loading/pending 期间不触发。 */
  onChange?: (checked: boolean, event: SwitchChangeEvent) => void;
  /** 异步动作；`onChange` 之后触发（`defaultPrevented` 时跳过）。 */
  changeAction?: (
    checked: boolean,
    event: SwitchChangeEvent,
  ) => void | Promise<void>;
  /** 是否 loading。@default false */
  isLoading?: boolean;
  /** 开关是否打开（官方必填受控值；Vue 省略时为非受控）。 */
  value?: boolean;
  /** 非受控初始值（Vue 增补）。@default false */
  defaultValue?: boolean;
  /** 是否禁用（`aria-disabled`，不写原生 disabled）。@default false */
  isDisabled?: boolean;
  /** `<input name>`，用于表单提交。 */
  htmlName?: string;
  /** 禁用时通过工具提示显示原因，并将它关联到开关。 */
  disabledMessage?: string;
  /** 是否可选（与 isRequired 互斥）。@default false */
  isOptional?: boolean;
  /** 是否必填（与 isOptional 互斥）。@default false */
  isRequired?: boolean;
  /** 聚焦回调。 */
  onFocus?: (event: SwitchFocusEvent) => void;
  /** 失焦回调。 */
  onBlur?: (event: SwitchFocusEvent) => void;
  /** 标签前的图标。 */
  labelIcon?: FieldLabelProps['labelIcon'];
  /** 字段宽度：数字按 px，字符串原样。 */
  width?: SizeValue;
  /** 标签旁信息提示的文案。 */
  labelTooltip?: string;
  /** 标签位置。@default 'end' */
  labelPosition?: SwitchLabelPosition;
  /** 标签间距。@default 'hug' */
  labelSpacing?: SwitchLabelSpacing;
  /** 状态：设置 message 时在下方渲染 FieldStatus（detached）。 */
  status?: SwitchStatus;
  /** 尺寸（轨道 32×20 / 40×24）。@default 'md' */
  size?: SwitchSize;
  /** 调用方根元素样式（普通 CSS 对象/数组，ADR-5 的 xstyle 等价物）。 */
  xstyle?: XStyle;
  /** `className` 迁移别名。 */
  className?: string;
  /** 调用方根元素内联样式。 */
  style?: CSSProperties;
}
