// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file defaultLocale.ts
 * @input 运行环境的 `navigator`（浏览器/客户端）
 * @output SSR 安全的默认 locale 推断
 * @position i18n 的「未显式给 locale 时用什么」的唯一来源。
 *   `InternationalizationProvider` 的 `locale` 可省略，省略时调用
 *   {@link resolveDefaultLocale}。
 *
 * 推断规则（从最可信到兜底）：
 *   1. `navigator.languages` 中第一个非空、可被 `Intl.Locale` 解析的 tag
 *      （用户的完整偏好列表，顺序即优先级）；
 *   2. `navigator.language`（单值偏好）；
 *   3. `'en'`（SSR / 无 navigator / 非法 tag 的静默回退，与无 Provider 的
 *      默认上下文一致）。
 *
 * 与官方的差异（见 docs/parity/InternationalizationProvider.md）：
 * 官方 0.7.17 的 `locale` 是**必填** prop，开发期缺失抛 `devPropError`；
 * 官方文档要求使用方自行决定 locale（通常来自 URL/用户设置），从不读取
 * `navigator.language`。Vue 版把缺失 locale 视为「跟随运行环境」的便捷行为
 * （显式传 `null` 仍在开发期抛错，保留官方对「误传 null」的诊断）。
 * SSR 时没有 `navigator`，推断结果恒为 `'en'`——因此服务端首屏与官方
 * 无 Provider 的英文回退一致，客户端 hydration 后按用户偏好切换。
 */

import type {Locale} from './types';

/** 最小化的 navigator 形状（SSR 安全，不依赖 DOM lib）。 */
interface NavigatorLanguageSource {
  readonly language?: string;
  readonly languages?: ReadonlyArray<string>;
}

function readNavigator(): NavigatorLanguageSource | undefined {
  try {
    const candidate = (globalThis as {navigator?: NavigatorLanguageSource})
      .navigator;
    return candidate != null && typeof candidate === 'object'
      ? candidate
      : undefined;
  } catch {
    // 某些加固环境会在访问 navigator 时抛错；按无 navigator 处理。
    return undefined;
  }
}

/** BCP 47 tag 是否可被本运行时的 `Intl.Locale` 解析（非法则回退）。 */
function isUsableLocaleTag(tag: unknown): tag is string {
  if (typeof tag !== 'string' || tag.trim() === '') {
    return false;
  }
  try {
    // `Intl.Locale` 会拒绝 `''`、`'x'` 之类的畸形 tag。
    new Intl.Locale(tag);
    return true;
  } catch {
    return false;
  }
}

/** 浏览器偏好列表中的第一个可用 tag（无则 undefined）。 */
export function getNavigatorLocale(): Locale | undefined {
  const nav = readNavigator();
  if (nav == null) return undefined;

  const preferred = nav.languages;
  if (Array.isArray(preferred)) {
    for (const tag of preferred) {
      if (isUsableLocaleTag(tag)) return tag;
    }
  }
  return isUsableLocaleTag(nav.language) ? nav.language : undefined;
}

/**
 * 默认 locale：`navigator.languages[0]` → `navigator.language` → `'en'`。
 * SSR 安全（无 `navigator` 时返回 `'en'`），永不抛错。
 *
 * @example
 * ```ts
 * // 未给 Provider 传 locale 时
 * <InternationalizationProvider>…</InternationalizationProvider>
 * ```
 */
export function resolveDefaultLocale(): Locale {
  return getNavigatorLocale() ?? 'en';
}
