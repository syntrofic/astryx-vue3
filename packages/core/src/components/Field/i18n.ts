// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 i18n/generated-english/Field/：
//   FieldLabel.generated.ts / InputClearButton.generated.ts（英文兜底）

/**
 * @file i18n.ts
 * @input none
 * @output `useFieldTranslator` —— Field 家族组件共用的 component translator
 * @position i18n 子系统已移植（`components/../i18n`）：组件模块只注册自己命名的
 *   catalog key（官方 `registerEnglishFallback` 语义），再由
 *   `useComponentTranslator()` 读取当前 Provider 的 locale。
 *
 * 官方 catalog keys（与 en.json 逐字一致）：
 * - `@astryx.field.labelTooltip` = "About {label}"
 * - `@astryx.field.optional` = "Optional"
 * - `@astryx.field.required` = "Required"
 * - `@astryx.inputClearButton.tooltip` = "Clear"
 */

import {
  registerEnglishFallback,
  useComponentTranslator,
  type TranslatorFn,
} from '../../i18n';

const fieldEnglish: Readonly<Record<string, string>> = {
  '@astryx.field.labelTooltip': 'About {label}',
  '@astryx.field.optional': 'Optional',
  '@astryx.field.required': 'Required',
  '@astryx.inputClearButton.tooltip': 'Clear',
};

registerEnglishFallback(fieldEnglish);

/** Field / FieldLabel / InputClearButton 使用的 translator（官方同款 hook）。 */
export function useFieldTranslator(): TranslatorFn {
  return useComponentTranslator();
}
