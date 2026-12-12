// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.23 src/Field/inputStyles.stylex.ts（373 行）
//           + src/Field/inputDisabledFocus.ts（104 行）

/**
 * @file inputStyles.ts
 * @input 控件状态（size / status / isDisabled / isTextField）
 * @output inputWrapperStyles / inputRowSizeStyles / inputStatusBorderStyles /
 *   inputStatusHoverShadowStyles / inputStatusFocusWithinStyles /
 *   inputStatusFocusStyles / inputDisabledFocusStyles（**类名映射**，不是 StyleX
 *   对象）+ inputWrapperClasses 便捷合并函数
 * @position 共享 input 盒子样式在 Vue 侧的「StyleX 对象 → 内部类名」替身。
 *   声明本身在 `inputStyles.css`；下游控件 SFC 用
 *   `<style>@import '../Field/inputStyles.css';</style>` 引入。
 *
 * 与官方的差异（登记在 docs/parity/Field.md）：
 * - 官方导出 `stylex.create` 对象（值可直接传给 `stylex.props`）；Vue 无法共享
 *   原子类，因此这里导出**类名字符串映射**，语义等价（同样是「状态 → 样式类集合」），
 *   但使用方式从 `stylex.props(inputWrapperStyles.base)` 变成
 *   `:class="inputWrapperStyles.base"`。
 */

import type {InputStatusType, InputSize} from './types';

/**
 * 官方 inputWrapperStyles 的类名映射。
 *
 * @example
 * ```vue
 * <div :class="[
 *   inputWrapperStyles.base,
 *   inputWrapperStyles.textField,
 *   isDisabled && inputWrapperStyles.disabled,
 * ]" />
 * ```
 */
export const inputWrapperStyles = {
  base: 'astryx-field-input__box',
  disabled: 'astryx-field-input__box--disabled',
  textField: 'astryx-field-input__box--text-field',
} as const;

/** 官方 inputRowSizeStyles（单行输入高度）。 */
export const inputRowSizeStyles: Record<InputSize, string> = {
  sm: 'astryx-field-input__box--size-sm',
  md: 'astryx-field-input__box--size-md',
  lg: 'astryx-field-input__box--size-lg',
};

/** Fine-pointer stepper rows grow to fit two icons and the divider. */
export const inputRowStepperClass = 'astryx-field-input__box--steppers';

/** Both selectors share one line box. An InputGroup supplies its own row. */
export function selectorTriggerClasses(
  size: InputSize,
  variant: 'input' | 'ghost' | 'secondary',
  grouped: boolean,
  multiple: boolean,
): string[] {
  const classes: string[] = [];
  if (!grouped) classes.push(`astryx-field-input__selector-line--${size}`);
  if (grouped || variant !== 'input') classes.push('astryx-field-input__selector-line--uncapped');
  if (multiple && (!grouped || variant === 'ghost')) {
    classes.push(`astryx-field-input__selector-row--${size}`);
  }
  return classes;
}

/** 官方 inputStatusBorderStyles（状态边框色）。 */
export const inputStatusBorderStyles: Record<InputStatusType, string> = {
  warning: 'astryx-field-input__box--status-warning',
  error: 'astryx-field-input__box--status-error',
  success: 'astryx-field-input__box--status-success',
};

/** 官方 inputStatusHoverShadowStyles（状态悬停阴影，保留焦点环）。 */
export const inputStatusHoverShadowStyles: Record<InputStatusType, string> = {
  warning: 'astryx-field-input__box--status-hover-warning',
  error: 'astryx-field-input__box--status-hover-error',
  success: 'astryx-field-input__box--status-hover-success',
};

/** 官方 inputStatusFocusWithinStyles（`:focus-within` 状态边框色）。 */
export const inputStatusFocusWithinStyles: Record<InputStatusType, string> = {
  warning: 'astryx-field-input__box--status-focus-within-warning',
  error: 'astryx-field-input__box--status-focus-within-error',
  success: 'astryx-field-input__box--status-focus-within-success',
};

/** 官方 inputStatusFocusStyles（`:focus` 状态边框色）。 */
export const inputStatusFocusStyles: Record<InputStatusType, string> = {
  warning: 'astryx-field-input__box--status-focus-warning',
  error: 'astryx-field-input__box--status-focus-error',
  success: 'astryx-field-input__box--status-focus-success',
};

/**
 * 官方 inputDisabledFocusStyles（内部，不从 Field/index.ts 导出）：
 * 禁用态下控件获得键盘焦点时恢复焦点环。按字段结构选用对应变体。
 */
export const inputDisabledFocusStyles = {
  /** 控件是 wrapper 的直接子元素。 */
  ring: 'astryx-field-input__ring',
  /** 输入元素埋得更深（Typeahead、Tokenizer）。 */
  nestedRing: 'astryx-field-input__ring--nested',
  /** 禁用字段盒自身获得键盘焦点（折叠的 layer 模式 Tokenizer 占位符）。 */
  selfRing: 'astryx-field-input__ring--self',
  /** 焦点在字段内任意位置（TimeInput、DateRangeInput、DateTimeInput）。 */
  withinRing: 'astryx-field-input__ring--within',
  /** 文本输入获得焦点（DateInput 及其原生/触摸字段）。 */
  inputFocusRing: 'astryx-field-input__ring--input-focus',
} as const;

/**
 * 官方 `selectorPresentationStyles.pointerRestoredFocus`
 * （src/Selector/selectorPresentation.stylex.ts，Selector / MultiSelector 共用）
 * 的共享输入盒类：指针输入下关闭面板、焦点返回 trigger 时合成，
 * 整对象替换 base 的 borderColor / boxShadow / outline，抑制仅由指针
 * 恢复的焦点环。base 的 `:focus-within` / `:hover` 规则已在 inputStyles.css
 * 用 `:where(:not(…))` 排除本类，复刻 StyleX 的整对象替换语义。
 */
export const inputPointerRestoredFocusClass =
  'astryx-field-input__box--pointer-restored-focus';

/** `inputWrapperClasses` 的输入状态。 */
export interface InputWrapperClassState {
  size?: InputSize;
  status?: InputStatusType | null;
  isDisabled?: boolean;
  isTextField?: boolean;
  /** 是否使用状态悬停阴影变体（Selector 系）。 */
  hasStatusHoverShadow?: boolean;
  /** 是否使用 `:focus-within` 状态边框变体（含子 input/textarea 的控件）。 */
  hasStatusFocusWithin?: boolean;
  /** 是否使用 `:focus` 状态边框变体（wrapper 自身可聚焦，如 Selector 按钮）。 */
  hasStatusFocus?: boolean;
  /** 禁用态焦点环变体；未禁用时不输出。 */
  disabledFocusRing?:
    | 'ring'
    | 'nestedRing'
    | 'selfRing'
    | 'withinRing'
    | 'inputFocusRing'
    | null;
}

/**
 * 便捷合并函数：把控件状态映射成官方 `stylex.props(...)` 组合出的类名列表。
 * 返回字符串数组（可直接绑到 `:class`）。
 */
export function inputWrapperClasses(
  state: InputWrapperClassState = {},
): string[] {
  const classes: string[] = [inputWrapperStyles.base];
  if (state.isTextField) classes.push(inputWrapperStyles.textField);
  if (state.size) classes.push(inputRowSizeStyles[state.size]);
  if (state.isDisabled) classes.push(inputWrapperStyles.disabled);
  if (state.status) {
    classes.push(inputStatusBorderStyles[state.status]);
    if (state.hasStatusHoverShadow) {
      classes.push(inputStatusHoverShadowStyles[state.status]);
    }
    if (state.hasStatusFocusWithin) {
      classes.push(inputStatusFocusWithinStyles[state.status]);
    }
    if (state.hasStatusFocus) {
      classes.push(inputStatusFocusStyles[state.status]);
    }
  }
  if (state.isDisabled && state.disabledFocusRing) {
    classes.push(inputDisabledFocusStyles[state.disabledFocusRing]);
  }
  return classes;
}
