// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/FileInput/FileInput.tsx（类型部分）

/**
 * @file FileInput.types.ts
 * @output FileInputStatus / FileInputStatusType / FileInputMode / FileInputProps
 * @position FileInput 公共类型，与官方 .d.ts 逐条对齐。
 */

import type {
  FieldInputBaseProps,
  FieldStatusPlacement,
  InputStatus,
  InputStatusType,
} from '../Field';
import type {SizeValue} from '../../utils';

/** 官方 `export type {InputStatus as FileInputStatus} from '../Field'`。 */
export type FileInputStatus = InputStatus;
/** 官方 `export type {InputStatusType as FileInputStatusType} from '../Field'`。 */
export type FileInputStatusType = InputStatusType;

/** 官方 `mode?: 'dropzone' | 'input'`。 */
export type FileInputMode = 'dropzone' | 'input';

/**
 * 官方 `FileInputProps extends Omit<FieldInputBaseProps,
 * 'onChange' | 'defaultValue' | 'value'>` 的 Vue 映射。
 *
 * 受控（docs/02 §4）：`value` 提供即受控；选择/清除时触发 `update:value`
 * （`v-model:value` / `v-model`）与 `change` 事件；同时兼容官方回调 prop
 * `onChange` / `changeAction`（与 TextInput 一致）。
 *
 * `ref` 官方转发到原生 `<input type="file">`；Vue 版 `defineExpose({el, focus,
 * blur, click})` 暴露同一元素。
 */
export interface FileInputProps extends FieldInputBaseProps {
  /**
   * Accessible label for the file input.
   */
  label: string;

  /**
   * Whether to visually hide the label (still accessible to screen readers).
   * @default false
   */
  isLabelHidden?: boolean;

  /**
   * Currently selected file(s). Controlled component.
   */
  value: File | File[] | null;

  /**
   * Callback fired when files are selected or removed.
   */
  onChange?: (files: File | File[] | null) => void;

  /**
   * Async change action (React 19 transitions pattern).
   * Use for immediate upload on file selection.
   */
  changeAction?: (files: File | File[] | null) => Promise<void>;

  /**
   * Accepted file types. Uses the HTML accept attribute format.
   * Examples: "image/*", ".pdf,.doc,.docx", "image/png,image/jpeg"
   */
  accept?: string;

  /**
   * Whether multiple files can be selected.
   * When true, `value` and `onChange` use `File[]` instead of `File`.
   * @default false
   */
  isMultiple?: boolean;

  /**
   * Maximum file size in bytes. Files exceeding this are rejected
   * with an error status.
   */
  maxSize?: number;

  /**
   * Maximum number of files (only applies when `isMultiple` is true).
   */
  maxFiles?: number;

  /**
   * Whether the input is disabled.
   * @default false
   */
  isDisabled?: boolean;

  /**
   * Explains why the input is disabled. When set together with `isDisabled`,
   * the file input shows a tooltip with this text on hover and keyboard focus,
   * and its trigger stays focusable (via `aria-disabled`) so the reason is
   * discoverable by keyboard and assistive technology.
   */
  disabledMessage?: string;

  /**
   * Whether the input is required.
   * @default false
   */
  isRequired?: boolean;

  /**
   * Whether the input is in a loading state (e.g. uploading).
   * @default false
   */
  isLoading?: boolean;

  /**
   * Validation status for the input.
   */
  status?: FileInputStatus;

  /**
   * How the status message is placed relative to the input.
   * @default 'attached' in input mode; 'detached' in dropzone mode
   */
  statusVariant?: FieldStatusPlacement;

  /**
   * Description text displayed below the label.
   */
  description?: string;

  /**
   * Placeholder text shown when no file is selected.
   * @default "Choose file" or "Choose files"
   */
  placeholder?: string;

  /**
   * Visual mode for the file input.
   * @default 'input'
   */
  mode?: FileInputMode;

  /**
   * Whether the field is optional. Mutually exclusive with isRequired.
   * @default false
   */
  isOptional?: boolean;

  /**
   * Width of the field. Numbers are treated as pixels, strings are used as-is.
   */
  width?: SizeValue;

  /**
   * Tooltip text to display in an info icon at the end of the label.
   */
  labelTooltip?: string;

  /**
   * Native `id` of the `<input type="file">`. 官方从 BaseProps 透传；Vue 版作为
   * prop 消费（否则会落到 attrs 并被当作普通属性重复输出）。
   */
  id?: string;
}
