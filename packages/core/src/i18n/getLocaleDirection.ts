// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/getLocaleDirection.ts（逐字对齐）

/**
 * @file getLocaleDirection.ts
 * @input BCP 47 locale tag
 * @output 'ltr' | 'rtl'
 * @position 服务端安全：从 locale 计算文字方向的辅助函数。
 *   可在 SSR / 路由布局里调用以设置 `<html dir>`。
 *
 * 使用 `Intl.Locale.getTextInfo()`（CLDR 驱动），try/catch 回退到 'ltr'。
 * 同时兼容旧引擎的 accessor 形式（`.textInfo`）。TypeScript 5.9 的 Intl lib
 * 尚未声明 `getTextInfo`，因此这里用局部结构类型读取（与官方 `@ts-expect-error`
 * 等价，但不依赖 lib 版本）。
 */

interface TextInfoShape {
  readonly direction?: string;
}

interface LocaleWithTextInfo {
  getTextInfo?: () => TextInfoShape;
  textInfo?: TextInfoShape;
}

export function getLocaleDirection(locale: string): 'ltr' | 'rtl' {
  try {
    const loc = new Intl.Locale(locale) as unknown as LocaleWithTextInfo;
    const info =
      typeof loc.getTextInfo === 'function'
        ? loc.getTextInfo()
        : loc.textInfo;
    return info?.direction === 'rtl' ? 'rtl' : 'ltr';
  } catch {
    return 'ltr';
  }
}
