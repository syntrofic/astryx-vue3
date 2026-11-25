// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/useListFormatter.ts

/**
 * @file useListFormatter.ts
 * @input InternationalizationContext（inject）
 * @output 按当前 locale 把多个字符串连接成列表的 memoized 函数
 * @position 内部 Provider 感知的列表格式化 composable（架构
 *   internationalization INV8）。组件把多条 catalog 文案合成一条时在这里
 *   连接，而不是在调用点（INV1a）。不从 i18n barrel 之外的公开面导出。
 *
 * 无 Provider 时回退 'en'。
 *
 * Vue 语义差异：返回的函数在调用时读取当前 locale；每个 Intl.ListFormat
 * 按 locale 缓存（官方 useMemo 每个渲染期一个）。
 */

import {injectInternationalizationContext} from './InternationalizationContext';

/**
 * Returns a function that joins items as a narrow conjunction list (`a, b, c`
 * in English) for the active provider locale, memoized while the locale is
 * unchanged. The narrow conjunction separates items in every shipped locale,
 * including whole sentences, where a unit list runs them together in some
 * (no separator in zh-CN, only a space in ja-JP).
 */
export function useListFormatter(): (
  items: ReadonlyArray<string>,
) => string {
  const context = injectInternationalizationContext();
  const formats = new Map<string, Intl.ListFormat>();
  return (items: ReadonlyArray<string>) => {
    const locale = context.value.locale;
    let format = formats.get(locale);
    if (format === undefined) {
      format = new Intl.ListFormat(locale, {
        type: 'conjunction',
        style: 'narrow',
      });
      formats.set(locale, format);
    }
    return format.format(items);
  };
}
