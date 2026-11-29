// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TextInput/TextInput.tsx（类型部分）
//           + src/Field/fieldParts.ts + src/Field/textEntryTraits.ts + src/Field/types.ts

/**
 * @file TextInput.types.ts
 * @input 无（纯类型 + 常量）
 * @output TextInputProps / TextInputType / TextInputSize / TextInputStatus /
 *   TextInputStatusType，以及 Field 家族共享的输入基础 props 投影
 * @position TextInput 公共类型面；与官方 index.ts 导出集合一致。
 *
 * 官方 `TextInputProps extends Omit<FieldInputBaseProps,'onChange'|'defaultValue'>,
 * TextEntryTraitProps`。Field 家族共享类型（FieldInputBaseProps / TextEntryTraitProps）
 * 由 `../Field` 持有并在其 index.ts 导出；本文件按官方形状独立声明一份，
 * 避免与并行代理的类型名耦合（两者结构相同，可互换）。
 */

import type {CSSProperties, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {IconType} from '../Icon';

/** Native input event delivered to change callbacks. */
export type TextInputChangeEvent = Event & {readonly target: HTMLInputElement};

/** 官方 `InputStatusType`。 */
export type TextInputStatusType = 'warning' | 'error' | 'success';

/** 官方 `InputStatus`。 */
export interface TextInputStatus {
  /** The type of status to display. */
  type: TextInputStatusType;
  /** Optional message to display below the input. */
  message?: string;
}

/** 官方 `InputSize` / `TextInputSize`（inputRowSizeStyles 的键）。 */
export type TextInputSize = 'sm' | 'md' | 'lg';

/** 官方 `FieldStatusPlacement`。 */
export type FieldStatusPlacement = 'attached' | 'detached' | 'tooltip';

/** 官方 `SizeValue`：数字按 px 处理，字符串原样。 */
export type SizeValue = number | string;

/** 官方 `EnterKeyHint`。 */
export type EnterKeyHint =
  | 'enter'
  | 'done'
  | 'go'
  | 'next'
  | 'previous'
  | 'search'
  | 'send';

/** 官方 `InputMode`。 */
export type InputMode =
  | 'none'
  | 'text'
  | 'tel'
  | 'url'
  | 'email'
  | 'numeric'
  | 'decimal'
  | 'search';

/** 官方 `AutoCapitalize`。 */
export type AutoCapitalize =
  | 'off'
  | 'none'
  | 'on'
  | 'sentences'
  | 'words'
  | 'characters';

/** 官方 `TextEntryTraitProps`（触屏键盘 trait）。 */
export interface TextEntryTraitProps {
  enterKeyHint?: EnterKeyHint;
  inputMode?: InputMode;
  autoCapitalize?: AutoCapitalize;
  hasAutoCorrect?: boolean;
}

/** 官方 `textEntryTraitAttributes`：把 trait props 映射为原生属性（缺省不输出）。 */
export function textEntryTraitAttributes({
  enterKeyHint,
  inputMode,
  autoCapitalize,
  hasAutoCorrect,
}: TextEntryTraitProps): Record<string, string> {
  const attributes: Record<string, string> = {};
  if (enterKeyHint != null) attributes.enterkeyhint = enterKeyHint;
  if (inputMode != null) attributes.inputmode = inputMode;
  if (autoCapitalize != null) attributes.autocapitalize = autoCapitalize;
  if (hasAutoCorrect != null) attributes.autocorrect = hasAutoCorrect ? 'on' : 'off';
  return attributes;
}

/** 官方 `FieldInputForbiddenStyleProp`：Field 组合输入不接受根 xstyle/className/style。 */
export type FieldInputForbiddenStyleProp = 'xstyle' | 'className' | 'style';

/** 官方 `FieldContainerStyleProps`（Field 盒子的样式）。 */
export interface FieldContainerStyleProps {
  containerXstyle?: XStyle;
  containerClassName?: string;
  containerStyle?: CSSProperties;
}

/** 官方 `FieldControlStyleProps`（可视控制盒的样式）。 */
export interface FieldControlStyleProps {
  controlXstyle?: XStyle;
  controlClassName?: string;
  controlStyle?: CSSProperties;
}

/** 官方 `FieldInputBaseProps`（Vue 投影：根 xstyle/className/style 被排除）。 */
export type FieldInputBaseProps = Omit<
  {
    xstyle?: XStyle;
    className?: string;
    style?: CSSProperties;
  },
  FieldInputForbiddenStyleProp
> &
  FieldContainerStyleProps &
  FieldControlStyleProps;

/** 官方 `TextInputType`：HTML input type 的子集。 */
export type TextInputType =
  | 'text'
  | 'password'
  | 'email'
  | 'search'
  | 'tel'
  | 'url';

/** TextInput props（官方 `TextInputProps`）。 */
export interface TextInputProps
  extends FieldInputBaseProps,
    TextEntryTraitProps {
  /**
   * The current value of the input.
   *
   * 受控/非受控（docs/02 §4）：提供即受控（以 prop 为准）；未提供时用
   * `defaultValue` 或内部状态。任何输入都触发 `update:value`，支持 `v-model:value`。
   */
  value?: string;
  /** 非受控初始值。@default '' */
  defaultValue?: string;
  /** HTML input type。@default 'text' */
  type?: TextInputType;
  /** Label text for the input (always rendered for accessibility). */
  label: string;
  /** 是否视觉隐藏 label。@default false */
  isLabelHidden?: boolean;
  /** Description text displayed between the label and input. */
  description?: string;
  /** 是否可选（与 isRequired 互斥）。@default false */
  isOptional?: boolean;
  /** 是否必填（与 isOptional 互斥）。@default false */
  isRequired?: boolean;
  /** 是否禁用（aria-disabled，不夺 tab 停止位）。@default false */
  isDisabled?: boolean;
  /** 是否只读。@default false */
  isReadOnly?: boolean;
  /** 禁用原因 tooltip 文本。 */
  disabledMessage?: string;
  /**
   * 输入起始位置的图标（官方 `ReactNode | IconType`）：
   * 语义名字符串、图标组件或已渲染的 VNode；也可用 `start-icon` 插槽。
   */
  startIcon?: VNodeChild | IconType;
  /** 输入状态。 */
  status?: TextInputStatus;
  /** 状态消息的呈现位置。@default 'attached' */
  statusVariant?: FieldStatusPlacement;
  /** 输入尺寸。@default 'md' */
  size?: TextInputSize;
  /** 值变化回调（官方签名 `(value, e)`）。 */
  onChange?: (value: string, e: TextInputChangeEvent) => void;
  /** 值变化后的异步动作（官方 changeAction）。 */
  changeAction?: (value: string, e: TextInputChangeEvent) => void | Promise<void>;
  /** Loading 状态。@default false */
  isLoading?: boolean;
  /** Placeholder 文本。 */
  placeholder?: string;
  /** 字段宽度：数字按 px，字符串原样。 */
  width?: SizeValue;
  /** label 末尾 info 图标的 tooltip 文本。 */
  labelTooltip?: string;
  /** 有值时显示清除按钮。@default false */
  hasClear?: boolean;
  /** 挂载后自动聚焦。@default false */
  hasAutoFocus?: boolean;
  /** 原生 name 属性（禁用时不提交）。 */
  htmlName?: string;
  /** Enter 键回调（IME 合成中的 Enter 不触发）。 */
  onEnter?: () => void;
  /** 原生 keydown 回调。 */
  onKeyDown?: (e: KeyboardEvent) => void;
  /** 原生 autocomplete。 */
  autoComplete?: string;
  /** 原生 spellcheck；未设置时由浏览器决定。 */
  hasSpellCheck?: boolean;
}
