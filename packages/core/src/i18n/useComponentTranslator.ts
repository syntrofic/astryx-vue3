// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/useComponentTranslator.ts

/**
 * @file useComponentTranslator.ts
 * @input 经 translatingContext 读取的 InternationalizationContext
 * @output useComponentTranslator，以及原样 re-export 的 registerEnglishFallback
 * @position Core 组件的内部 translator（官方不从包导出；应用代码用公开的
 *   useTranslator）。
 *
 * 返回与公开 hook 相同的 Provider 绑定 translator。公开 hook 会注册整份英文
 * catalog（应用可能翻译任意 key）；组件则只注册自己命名的英文，来自
 * `generated-english/` 的生成 map：
 *
 * ```ts
 * import {
 *   registerEnglishFallback,
 *   useComponentTranslator,
 * } from '../../i18n';
 * import english from '../../i18n/generated-english/Button/Button.generated';
 *
 * registerEnglishFallback(english);
 * ```
 *
 * Vue 语义差异：返回的函数在调用时读取当前上下文（见 useTranslator.ts）。
 */

import {injectInternationalizationContext} from './InternationalizationContext';
// 副作用：填上「无 Provider」上下文的英文 translator。
import './translatingContext';
import type {TranslatorFn} from './useTranslator';

export {registerEnglishFallback} from './englishFallback';

/**
 * Returns the translator bound to the current provider's locale. Keys resolve
 * to English only when the module naming them registered its English.
 */
export function useComponentTranslator(): TranslatorFn {
  const context = injectInternationalizationContext();
  return (key, values) => context.value.translate(key, values);
}
