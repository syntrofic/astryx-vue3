// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/types.ts（逐字对齐，仅补中文说明）

/**
 * @file types.ts
 * @input 无
 * @output i18n 子包的共享类型（Locale / Catalog / RuntimeCatalog / Overrides …）
 * @position 纯类型模块；client 与 server 两侧的 t() 实现共用。
 *
 * 与官方一致：
 * - `Catalog` 是「创作态」丰富目录（key → {defaultMessage, description}）；
 * - `RuntimeCatalog` 是 `scripts/generate-i18n-runtime.mjs` 生成的紧凑运行时节；
 * - `ProviderMessagesByLocale` 两种形状都接受，Provider 在运行时归一化；
 * - `Overrides` 是 per-locale 的稀疏覆写。
 */

/**
 * A BCP 47 language tag. Examples: `'en'`, `'pt'`, `'pt-BR'`, `'zh-Hans'`.
 *
 * Regional tags are meaningful — `pt-BR` and `pt` are different catalogs.
 * When resolving a message, the runtime walks the tag from most-specific
 * to least-specific and falls back to `en` if nothing matches
 * (see `resolveLocaleChain` in `resolve.ts`).
 */
export type Locale = string;

/**
 * A single entry in a translation catalog. The `defaultMessage` is an ICU
 * MessageFormat string; `description` is optional context for translators
 * (surfaced by Crowdin's `react_intl` file type parser).
 */
export interface MessageEntry {
  defaultMessage: string;
  description?: string;
}

/**
 * A translation catalog — a map of stable message keys to entries.
 * Astryx's own keys are namespaced under `@astryx.<component>.<name>`.
 */
export type Catalog = Record<string, MessageEntry>;

/**
 * A generated runtime catalog. Unlike the authoring `Catalog`, it contains
 * only the ICU messages used by applications and no translator metadata.
 */
export type RuntimeCatalog = Readonly<Record<string, string>>;

/**
 * The original rich-catalog map retained for context consumers.
 */
export type MessagesByLocale = Record<Locale, Catalog>;

/**
 * Catalog input accepted by `<InternationalizationProvider>`. Each locale can
 * use either the rich authoring shape or a generated runtime string map.
 */
export type ProviderMessagesByLocale = Record<Locale, Catalog | RuntimeCatalog>;

/**
 * Sparse per-locale overrides applied on top of the shipped defaults.
 * Only the keys the consumer cares to override need to be listed.
 * Overrides are locale-keyed so a runtime locale swap picks up the right ones.
 */
export type Overrides = Partial<Record<Locale, Record<string, string>>>;
