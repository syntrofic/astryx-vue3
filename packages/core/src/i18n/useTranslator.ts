// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/useTranslator.ts

/**
 * @file useTranslator.ts
 * @input 经 translatingContext 读取的 InternationalizationContext
 * @output useTranslator —— 返回稳定 translator 函数
 * @position 公开的「渲染外翻译」composable：事件处理、effect、非组件代码里
 *   翻译，同时仍解析当前 Provider 的 locale。
 *
 * 优先在调用点用 t() 翻译；需要在事件处理/effect 里翻译时，渲染期用
 * useTranslator() 捕获 translator，稍后调用。
 *
 * 这是公开路径：应用代码可能翻译任意 Astryx key，因此加载它注册整份英文
 * catalog。Core 组件用 useComponentTranslator.ts，只注册自己命名的英文。
 */

import {injectInternationalizationContext} from './InternationalizationContext';
import {registerFullEnglishFallback} from './fullEnglishFallback';
// 副作用：填上「无 Provider」上下文的英文 translator。
import './translatingContext';

registerFullEnglishFallback();

export type TranslatorFn = (
  key: string,
  values?: Record<string, unknown>,
) => string;

/**
 * Returns a translator function bound to the current provider's locale.
 * Safe to call from event handlers and effects.
 *
 * Vue 语义差异（见 docs/parity/InternationalizationProvider.md）：返回的
 * 函数在调用时读取当前上下文，因此 Provider 切换 locale 后继续可用；
 * React 版每次渲染重新拿到绑定值。
 *
 * @example
 * ```ts
 * const translate = useTranslator();
 * const onClick = () => announce(translate('@astryx.pagination.pageAnnounce', {current: 1}));
 * ```
 */
export function useTranslator(): TranslatorFn {
  const context = injectInternationalizationContext();
  return (key, values) => context.value.translate(key, values);
}
