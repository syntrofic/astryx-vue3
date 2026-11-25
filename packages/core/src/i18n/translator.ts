// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/translator.ts（逐字对齐）

/**
 * @file translator.ts
 * @input 可插拔 Translator 接口（供消费者注入自有 i18n 运行时）
 * @output Translator 类型面
 * @position 与 react-intl / Lingui / i18next 等运行时对接的公开类型。
 *
 * 消费者若已运行 i18n 库，可实现本接口替换默认 Provider；接口刻意保持最小。
 */

/**
 * A Translator formats ICU MessageFormat strings for a given locale.
 * Consumers can supply their own to reuse their existing i18n runtime.
 */
export interface Translator {
  /**
   * Format an ICU MessageFormat message with values in the given locale.
   */
  format(
    message: string,
    values?: Record<string, unknown>,
    locale?: string,
  ): string;
}
