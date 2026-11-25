// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CheckboxInput/CheckboxInput.tsx（类型部分）
//           + src/CheckboxInput/index.ts（CheckboxInputSize）

/**
 * @file CheckboxInput.types.ts
 * @input 官方 CheckboxInputProps / CheckboxInputSize / InputStatus
 * @output CheckboxInputProps、CheckboxInputSize、CheckboxInputValue 等公共类型
 * @position 组件 props 的类型面（ADR-5「props 同名同类型」）。React 专有类型
 *   （`ChangeEvent` / `FocusEvent` / `ReactNode` / `IconType`）换成 Vue 等价物；
 *   `children` 在本组件不存在（label 为字符串）。
 */

import type {FieldProps} from '../Field';
import type {CSSProperties} from 'vue';
import type {SizeValue, XStyle} from '../../utils';

/** 官方 `CheckboxInputSize`（`wrapperSizeStyles` 的键）。 */
export type CheckboxInputSize = 'sm' | 'md';

/** 官方 `value: boolean | 'indeterminate'`。 */
export type CheckboxInputValue = boolean | 'indeterminate';

/** 官方 `Field/types.ts` 的 `InputStatusType`。 */
export type CheckboxInputStatusType = 'warning' | 'error' | 'success';

/** 官方 `Field/types.ts` 的 `InputStatus`。 */
export interface CheckboxInputStatus {
  /** 状态类型：错误会同时把 input 标为 `aria-invalid`。 */
  type: CheckboxInputStatusType;
  /** 状态消息；提供时在控件下方渲染 `FieldStatus`（detached）。 */
  message?: string;
}

/** 原生 `change` 事件的 Vue 侧类型（只用到 target / defaultPrevented）。 */
export type CheckboxInputChangeEvent = Event & {
  readonly target: HTMLInputElement;
};

/** 原生 `focus` / `blur` 事件的 Vue 侧类型。 */
export type CheckboxInputFocusEvent = FocusEvent & {
  readonly target: HTMLInputElement;
};

/**
 * CheckboxInput 的公共 props。
 *
 * 与官方差异仅在 Vue 机制层（见 README「props 映射」）：
 * - `onChange(checked, e)` / `onFocus` / `onBlur` 保留为 prop（React 迁移兼容），
 *   同时发出同名事件 `change` / `update:value`（支持 `v-model:value`）；
 * - 原生 DOM 监听（`@click`、`@keydown` 等）经 attrs 透传到内部 `<input>`
 *   （与官方 `...rest` 落在 input 上一致）；
 * - `value` 官方为必填受控值；Vue 版省略时可退化为非受控（`defaultValue`），
 *   见 `useControllableState`。
 */
export interface CheckboxInputProps {
  /** 转发到 `<input>` 的 id（官方 `id` prop；不传则用 `useId()` 生成）。 */
  id?: string;
  /** 复选框标签文本（始终渲染，供无障碍读取）。 */
  label: string;
  /** 是否视觉隐藏标签（仍在无障碍树中）。@default false */
  isLabelHidden?: boolean;
  /** 标签下方的描述文本。 */
  description?: string;
  /** 状态变化回调（官方 `onChange(checked, e)`）。 */
  onChange?: (checked: boolean, event: CheckboxInputChangeEvent) => void;
  /** 异步动作；`onChange` 之后触发（`defaultPrevented` 时不触发）。 */
  changeAction?: (
    checked: boolean,
    event: CheckboxInputChangeEvent,
  ) => void | Promise<void>;
  /** 是否 loading。@default false */
  isLoading?: boolean;
  /**
   * 是否选中；`'indeterminate'` 为不确定态（原生 indeterminate DOM 属性）。
   *
   * 官方为必填受控值；Vue 版省略时按非受控处理（内部状态初始为 `defaultValue`）。
   */
  value?: CheckboxInputValue;
  /** 非受控初始值（Vue 增补；官方为受控组件）。@default false */
  defaultValue?: CheckboxInputValue;
  /** 是否禁用（用 `aria-disabled`，不写原生 `disabled`）。@default false */
  isDisabled?: boolean;
  /** `<input name>`，用于表单提交。 */
  htmlName?: string;
  /**
   * 禁用原因。与 `isDisabled` 同时提供时，原因通过 `aria-describedby` 描述
   * 控件；官方还会在 hover/focus 时显示 Tooltip（Tooltip 未移植，见 README）。
   */
  disabledMessage?: string;
  /** 是否只读（保留完整不透明度，阻止交互）。@default false */
  isReadOnly?: boolean;
  /** 是否可选（与 isRequired 互斥）。@default false */
  isOptional?: boolean;
  /** 是否必填（与 isOptional 互斥）。@default false */
  isRequired?: boolean;
  /** 字段宽度：数字按 px，字符串原样。 */
  width?: SizeValue;
  /** 复选框尺寸。@default 'md' */
  size?: CheckboxInputSize;
  /** 聚焦回调。 */
  onFocus?: (event: CheckboxInputFocusEvent) => void;
  /** 失焦回调。 */
  onBlur?: (event: CheckboxInputFocusEvent) => void;
  /** 标签前的图标（未移植 Icon 插槽解析，见 README）。 */
  labelIcon?: FieldProps['labelIcon'];
  /** 状态：设置 message 时在下方显示状态消息框。 */
  status?: CheckboxInputStatus;
  /** 调用方根元素样式（普通 CSS 对象/数组，ADR-5 的 xstyle 等价物）。 */
  xstyle?: XStyle;
  /** `className` 的迁移别名（官方 React 写法）。 */
  className?: string;
  /** 调用方根元素内联样式（官方 `style` prop）。 */
  style?: CSSProperties;
  /**
   * 内部（非官方 prop）：由 `CheckboxListItem` 设置——所在行自己拥有触控按压，
   * 复选框不再输出 `data-astryx-pressable` 行标记（官方 `CheckboxRowPressContext`）。
   * @internal
   */
  rowPressSurface?: boolean;
}
