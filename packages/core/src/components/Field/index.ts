// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Field/index.ts 的导出集合（Vue 增补项已标注）。

/**
 * @file index.ts
 * @input Field/FieldLabel SFC、FieldStatus（../FieldStatus）、共享类型/样式/composable
 * @output 与官方 Field/index.ts 对齐的导出集合
 * @position 组件入口；由 packages/core/src/index.ts 重新导出（Lead 统一生成）。
 *
 * 官方导出：Field / FieldProps / FieldStatusInput / FieldStatusType / FieldLabel /
 * FieldLabelProps / FieldStatus / FieldStatusProps / FieldStatusVariant /
 * FieldStatusVariantMap / FieldStatusPlacement / InputStatus / InputStatusType /
 * InputSize / FieldInputBaseProps / FieldContainerStyleProps / FieldControlStyleProps /
 * FieldPartStyleProps / AutoCapitalize / EnterKeyHint / InputMode /
 * inputWrapperStyles / inputStatusBorderStyles / inputStatusHoverShadowStyles /
 * inputStatusFocusWithinStyles / inputStatusFocusStyles / InputClearButton。
 *
 * Vue 版增补（官方为内部模块或未导出）：
 * - `textEntryTraitAttributes`（官方仅导出类型；Vue 下游需要函数）
 * - `useFieldInputStyling`（官方 fieldParts.ts 内部 hook，Vue 下游经公开入口复用）
 * - `useInputContainer` / `useResolvedOptionality` / `useResolvedRequired`
 * - `inputStyles` 的类名映射与 `inputWrapperClasses`（官方是 StyleX 对象）
 *
 * `InputClearButton` 已移植（Button + Tooltip 真实接线）；触摸命中带
 * （`useTouchHitArea` + `ButtonHitAreaContext`）已接线（W11-hitArea，见
 * docs/parity/composables.md §5 / docs/parity/Field.md 偏差 1）。
 */

export {default as Field} from './Field.vue';
export type {
  FieldProps,
  FieldStatusInput,
  FieldStatusType,
} from './Field.types';

export {default as FieldLabel} from './FieldLabel.vue';
export type {FieldLabelProps} from './FieldLabel.types';

export {default as InputClearButton} from './InputClearButton.vue';
export type {InputClearButtonProps} from './InputClearButton.types';

export {FieldStatus} from '../FieldStatus';
export type {
  FieldStatusProps,
  FieldStatusVariant,
  FieldStatusVariantMap,
} from '../FieldStatus';
export {useFieldStatusAnnouncement} from '../FieldStatus';

export type {FieldStatusPlacement} from './fieldStatusPlacement';

// Shared input types
export type {InputStatus, InputStatusType, InputSize} from './types';
export type {
  FieldInputBaseProps,
  FieldContainerStyleProps,
  FieldControlStyleProps,
  FieldPartStyleProps,
  FieldInputForbiddenStyleProp,
  FieldContainerTarget,
  FieldInputStyling,
} from './fieldParts';
export {useFieldInputStyling} from './fieldParts';
export type {
  AutoCapitalize,
  EnterKeyHint,
  InputMode,
  TextEntryTraitProps,
  TextEntryTraitAttributes,
} from './textEntryTraits';
export {textEntryTraitAttributes} from './textEntryTraits';

// Shared input styles（官方 stylex.create 对象 → Vue 类名映射，见 inputStyles.ts）
export {
  inputWrapperStyles,
  inputRowSizeStyles,
  inputStatusBorderStyles,
  inputStatusHoverShadowStyles,
  inputStatusFocusWithinStyles,
  inputStatusFocusStyles,
  inputDisabledFocusStyles,
  inputPointerRestoredFocusClass,
  inputWrapperClasses,
} from './inputStyles';
export type {InputWrapperClassState} from './inputStyles';

// Vue 增补：共享 composables
export {useInputContainer} from './useInputContainer';
export type {
  UseInputContainerOptions,
  UseInputContainerReturn,
} from './useInputContainer';
export {useResolvedOptionality, useResolvedRequired} from './useResolvedOptionality';
export type {ResolvedOptionality} from './useResolvedOptionality';

export {default as PanelSearchInput} from './PanelSearchInput.vue';
