// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TextArea/TextArea.tsx（类型部分）
//           + src/Field/textEntryTraits.ts + src/Field/types.ts

/**
 * @file TextArea.types.ts
 * @input 无（纯类型）
 * @output TextAreaProps / TextAreaSize / TextAreaStatus / TextAreaStatusType
 * @position TextArea 公共类型面；与官方 index.ts 导出集合一致。
 */

import type {CSSProperties, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {IconType} from '../Icon';
import type {
  AutoCapitalize,
  EnterKeyHint,
  FieldInputBaseProps,
  FieldStatusPlacement,
  InputMode,
  SizeValue,
  TextEntryTraitProps,
} from '../TextInput/TextInput.types';

/** Native textarea event delivered to change callbacks. */
export type TextAreaChangeEvent = Event & {readonly target: HTMLTextAreaElement};

// 共享类型从 TextInput 的类型面复用（官方对应 Field/textEntryTraits.ts + Field/types.ts；
// 本波次由 TextInput 持有同一份形状，两者结构完全一致）。
export type {
  AutoCapitalize,
  EnterKeyHint,
  FieldInputBaseProps,
  FieldStatusPlacement,
  InputMode,
  SizeValue,
  TextEntryTraitProps,
  XStyle,
  CSSProperties,
};

/** 官方 `TextAreaStatusType`。 */
export type TextAreaStatusType = 'warning' | 'error' | 'success';

/** 官方 `TextAreaSize`。 */
export type TextAreaSize = 'sm' | 'md' | 'lg';

/** 官方 `TextAreaStatus`。 */
export interface TextAreaStatus {
  /** The type of status to display. */
  type: TextAreaStatusType;
  /** Optional message to display below the textarea. */
  message?: string;
}

/** TextArea props（官方 `TextAreaProps`）。 */
export interface TextAreaProps
  extends FieldInputBaseProps,
    TextEntryTraitProps {
  /**
   * The current value of the textarea.
   *
   * 受控/非受控：提供 `value` 即受控；`defaultValue` 供非受控初始值；
   * 任何输入触发 `update:value`（`v-model:value`）。
   */
  value?: string;
  /** 非受控初始值。@default '' */
  defaultValue?: string;
  /** Label text for the textarea (always rendered for accessibility). */
  label: string;
  /** 是否视觉隐藏 label。@default false */
  isLabelHidden?: boolean;
  /** Description text displayed between the label and textarea. */
  description?: string;
  /** 是否可选。@default false */
  isOptional?: boolean;
  /** 是否必填。@default false */
  isRequired?: boolean;
  /** 值变化回调（官方签名 `(value, e)`）。 */
  onChange?: (value: string, e: TextAreaChangeEvent) => void;
  /** 值变化后的异步动作（官方 changeAction）。 */
  changeAction?: (value: string, e: TextAreaChangeEvent) => void | Promise<void>;
  /** Loading 状态。@default false */
  isLoading?: boolean;
  /** Placeholder 文本。 */
  placeholder?: string;
  /** 可见行数。@default 3 */
  rows?: number;
  /** 是否禁用（aria-disabled）。@default false */
  isDisabled?: boolean;
  /** 是否只读。@default false */
  isReadOnly?: boolean;
  /** 禁用原因 tooltip 文本。 */
  disabledMessage?: string;
  /** 输入状态。 */
  status?: TextAreaStatus;
  /** 状态消息呈现位置。@default 'attached' */
  statusVariant?: FieldStatusPlacement;
  /** 字段宽度：数字按 px，字符串原样。 */
  width?: SizeValue;
  /** label 末尾 info 图标的 tooltip 文本。 */
  labelTooltip?: string;
  /**
   * 起始位置的图标（官方 `ReactNode | IconType`）：
   * 语义名字符串、图标组件或已渲染的 VNode；也可用 `start-icon` 插槽。
   */
  startIcon?: VNodeChild | IconType;
  /** 是否启用浏览器拼写检查。@default true */
  hasSpellCheck?: boolean;
  /** 粘贴回调。 */
  onPaste?: (e: ClipboardEvent) => void;
  /** 最大字符数（按用户感知字符计数，显示计数器；不强制截断）。 */
  maxLength?: number;
  /** 原生 maxlength（UTF-16 code unit 上限）。 */
  htmlMaxLength?: number;
  /** 挂载后自动聚焦。@default false */
  hasAutoFocus?: boolean;
  /** 尺寸（影响内部 padding；高度由 rows 控制）。@default 'md' */
  size?: TextAreaSize;
  /** 原生 name 属性（禁用时不提交）。 */
  htmlName?: string;
  /** 原生 focus 回调。 */
  onFocus?: (e: FocusEvent) => void;
  /** 原生 blur 回调。 */
  onBlur?: (e: FocusEvent) => void;
  /** 原生 autocomplete。 */
  autoComplete?: string;
}
