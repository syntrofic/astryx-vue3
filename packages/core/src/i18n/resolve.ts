// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/resolve.ts

/**
 * @file resolve.ts
 * @input key + values + locale + catalog + overrides
 * @output 格式化后的消息字符串工厂 getResolve
 * @position 共享的「查找 + ICU 格式化」核心，useTranslator() 使用。
 *
 * 查找顺序（与官方一致）：
 *   1. 精确 locale 的 per-locale override
 *   2. 父 locale 的 override（pt-BR → pt）
 *   3. 精确 locale 的 shipped catalog
 *   4. 父 locale 的 shipped catalog（pt-BR → pt）
 *   5. shipped English：已加载模块注册的英文（englishFallback.ts）；
 *      公开路径注册整份 catalog
 *   6. key 本身（开发期可见的回退，warnOnce 一次）
 *
 * 语义差异（见 docs/parity/InternationalizationProvider.md）：
 * 官方用 `intl-messageformat@^11` 解析/格式化；本仓库禁止新增依赖，改用
 * `messageFormat.ts` 的等价子集实现（覆盖 shipped catalog 实际使用的语法）。
 * 官方按 `${locale}::${message}` 缓存 IntlMessageFormat 实例；本实现的 AST 与
 * locale 无关，缓存在 messageFormat.ts 内。
 */

import type {Locale, Overrides, ProviderMessagesByLocale, RuntimeCatalog} from './types';
import {englishFallback} from './englishFallback';
import {__resetMessageFormatCacheForTests, formatMessage} from './messageFormat';
import {warnOnce, __resetDevWarnings} from '../composables/devWarning';

/**
 * Walk a BCP 47 tag from most-specific to least-specific.
 * Input is canonicalized via `Intl.Locale.baseName` so `pt-br` and `PT-BR`
 * both produce `['pt-BR', 'pt']`.
 *
 * Examples:
 *   'pt-BR'      → ['pt-BR', 'pt']
 *   'zh-Hans-CN' → ['zh-Hans-CN', 'zh-Hans', 'zh']
 *   'en'         → ['en']
 *
 * `en` is intentionally NOT appended here — the caller falls back to the
 * shipped en catalog separately as the final source-of-truth.
 */
export function resolveLocaleChain(locale: Locale): Locale[] {
  let canonical: string;
  try {
    canonical = new Intl.Locale(locale).baseName;
  } catch {
    // Malformed input — fall back to the raw string so callers still get a chain.
    canonical = locale;
  }
  const parts = canonical.split('-');
  const chain: Locale[] = [];
  for (let i = parts.length; i > 0; i--) {
    chain.push(parts.slice(0, i).join('-'));
  }
  return chain;
}

function getLookup(
  locale: Locale,
  messages: ProviderMessagesByLocale,
  overrides?: Overrides,
): Record<string, string> {
  const lookup: Record<string, string> = {};
  const chain = resolveLocaleChain(locale);
  // 1 + 2. Overrides（从最具体到最宽松）
  if (overrides !== undefined) {
    for (const tag of chain) {
      const localeOverrides = overrides[tag];
      if (localeOverrides !== undefined) {
        for (const [key, value] of Object.entries(localeOverrides)) {
          if (lookup[key] === undefined && value !== null) {
            lookup[key] = value;
          }
        }
      }
    }
  }
  for (const tag of chain) {
    const catalog = messages[tag];
    if (catalog !== undefined) {
      for (const [key, value] of Object.entries(catalog)) {
        const message =
          typeof value === 'string' ? value : value?.defaultMessage;
        if (lookup[key] === undefined && message != null) {
          lookup[key] = message;
        }
      }
    }
  }

  return lookup;
}

/**
 * `english` defaults to the shipped English registry; tests pass a fixed map
 * to compare one module's English with the whole catalog.
 */
export function getResolve(
  locale: Locale,
  messages: ProviderMessagesByLocale,
  overrides?: Overrides,
  english: RuntimeCatalog = englishFallback,
) {
  const lookup = getLookup(locale, messages, overrides);

  return (key: string, values: Record<string, unknown> | undefined) => {
    const result = lookup[key] ?? english[key];
    if (result === undefined) {
      // 仅在 key 不在任何来源（含 shipped en）时触发：真实的 bug（拼写错误 /
      // catalog 过期 / key 被删除）。非 en locale 回退到 en 是预期行为，不告警。
      warnOnce(
        `astryx-i18n:${locale}::${key}`,
        'astryx-i18n',
        `missing key: ${key} (locale: ${locale})`,
      );
      return key;
    }

    if (values === undefined) {
      // 静态字符串：跳过解析器（常见路径）。
      return result;
    }

    return formatMessage(result, values, locale);
  };
}

/**
 * Reset internal caches. Test-only.
 * @internal
 */
export function __resetForTests(): void {
  __resetMessageFormatCacheForTests();
  __resetDevWarnings();
}
