// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file localeLoaders.ts
 * @input generated-locales/ 下的 31 份 shipped catalog
 * @output SHIPPED_LOCALES 与 shippedLocaleLoaders（按需动态导入）
 * @position i18n 的「locale catalog 加载路径」便捷入口。
 *
 * 官方以包根 `@astryxdesign/core/locales/<tag>.generated.js` 的形式提供每份 catalog，
 * 由使用方自行静态 import。Vue 版把 31 份 catalog 逐字 vendor 到
 * `i18n/generated-locales/`，同时提供本文件的**懒加载表**：
 * 静态 import 任意一份仍然可用，需要「按语言包切换」时用本表避免首屏加载全部语言。
 * 映射关系与本表均可在 docs/parity/InternationalizationProvider.md 查阅。
 *
 * 用法：
 * ```ts
 * import {InternationalizationProvider} from '../components/InternationalizationProvider';
 * import {shippedLocaleLoaders} from '@syntrofic/core/i18n';
 *
 * const [frFR] = await Promise.all([shippedLocaleLoaders['fr-FR']()]);
 * ```
 */

import type {RuntimeCatalog} from './types';
import {sharedMap} from './realm';

/** 官方 shipped catalog 的 BCP 47 tag 全表（含伪语言 `pseudo`）。 */
export const SHIPPED_LOCALES = [
  'af-ZA',
  'ar-SA',
  'ca-ES',
  'cs-CZ',
  'da-DK',
  'de-DE',
  'el-GR',
  'en',
  'es-ES',
  'fi-FI',
  'fr-FR',
  'he-IL',
  'hu-HU',
  'it-IT',
  'ja-JP',
  'ko-KR',
  'nl-NL',
  'no-NO',
  'pl-PL',
  'pseudo',
  'pt-BR',
  'pt-PT',
  'ro-RO',
  'ru-RU',
  'sr-SP',
  'sv-SE',
  'tr-TR',
  'uk-UA',
  'vi-VN',
  'zh-CN',
  'zh-TW',
] as const;

export type ShippedLocale = (typeof SHIPPED_LOCALES)[number];

/** 每个 shipped locale 的按需加载器（`import()` 返回模块的 default catalog）。 */
export const shippedLocaleLoaders: Readonly<
  Record<ShippedLocale, () => Promise<RuntimeCatalog>>
> = {
  'af-ZA': () => import('./generated-locales/af-ZA.generated').then(module => module.default),
  'ar-SA': () => import('./generated-locales/ar-SA.generated').then(module => module.default),
  'ca-ES': () => import('./generated-locales/ca-ES.generated').then(module => module.default),
  'cs-CZ': () => import('./generated-locales/cs-CZ.generated').then(module => module.default),
  'da-DK': () => import('./generated-locales/da-DK.generated').then(module => module.default),
  'de-DE': () => import('./generated-locales/de-DE.generated').then(module => module.default),
  'el-GR': () => import('./generated-locales/el-GR.generated').then(module => module.default),
  'en': () => import('./generated-locales/en.generated').then(module => module.default),
  'es-ES': () => import('./generated-locales/es-ES.generated').then(module => module.default),
  'fi-FI': () => import('./generated-locales/fi-FI.generated').then(module => module.default),
  'fr-FR': () => import('./generated-locales/fr-FR.generated').then(module => module.default),
  'he-IL': () => import('./generated-locales/he-IL.generated').then(module => module.default),
  'hu-HU': () => import('./generated-locales/hu-HU.generated').then(module => module.default),
  'it-IT': () => import('./generated-locales/it-IT.generated').then(module => module.default),
  'ja-JP': () => import('./generated-locales/ja-JP.generated').then(module => module.default),
  'ko-KR': () => import('./generated-locales/ko-KR.generated').then(module => module.default),
  'nl-NL': () => import('./generated-locales/nl-NL.generated').then(module => module.default),
  'no-NO': () => import('./generated-locales/no-NO.generated').then(module => module.default),
  'pl-PL': () => import('./generated-locales/pl-PL.generated').then(module => module.default),
  'pseudo': () => import('./generated-locales/pseudo.generated').then(module => module.default),
  'pt-BR': () => import('./generated-locales/pt-BR.generated').then(module => module.default),
  'pt-PT': () => import('./generated-locales/pt-PT.generated').then(module => module.default),
  'ro-RO': () => import('./generated-locales/ro-RO.generated').then(module => module.default),
  'ru-RU': () => import('./generated-locales/ru-RU.generated').then(module => module.default),
  'sr-SP': () => import('./generated-locales/sr-SP.generated').then(module => module.default),
  'sv-SE': () => import('./generated-locales/sv-SE.generated').then(module => module.default),
  'tr-TR': () => import('./generated-locales/tr-TR.generated').then(module => module.default),
  'uk-UA': () => import('./generated-locales/uk-UA.generated').then(module => module.default),
  'vi-VN': () => import('./generated-locales/vi-VN.generated').then(module => module.default),
  'zh-CN': () => import('./generated-locales/zh-CN.generated').then(module => module.default),
  'zh-TW': () => import('./generated-locales/zh-TW.generated').then(module => module.default),
};

/** 同步取已随包加载的 en catalog（英文回退的事实来源）。 */
export {default as enCatalog} from './generated-locales/en.generated';

// =============================================================================
// 懒加载的「实际触发时机」
// =============================================================================

/**
 * 把一个任意 BCP 47 tag 解析到已 ship 的 catalog tag：
 *
 * 1. 精确命中（大小写/脚本规范化后）→ 该 tag；
 * 2. 否则沿区域链找父 tag（`pt-BR` → `pt`），命中 shipped tag 则用父 tag
 *    （`pt` 未 ship 时继续 `zh-Hans-CN` → `zh-Hans` → `zh`）；
 * 3. 都没有 → `undefined`（调用方决定回退 en 还是保持 key）。
 *
 * 该函数**只读静态表**（`SHIPPED_LOCALES`），不会触发任何 `import()`——
 * 这正是「懒加载实际触发时机」的边界：解析是纯同步的，加载只发生在
 * {@link loadLocaleCatalog} 被调用的那一刻。
 */
export function resolveShippedLocale(locale: string): ShippedLocale | undefined {
  const direct = matchShippedTag(locale);
  if (direct !== undefined) return direct;
  // 沿区域链找父 tag（不含自身，自身上面已查过）。
  const parts = canonicalLocaleParts(locale);
  for (let i = parts.length - 1; i > 0; i--) {
    const parent = matchShippedTag(parts.slice(0, i).join('-'));
    if (parent !== undefined) return parent;
  }
  return undefined;
}

/** 该 tag（或其区域链）是否有随包 catalog。 */
export function isShippedLocale(locale: string): boolean {
  return resolveShippedLocale(locale) !== undefined;
}

/** 规范化 tag 的大小写/脚本（`pt-br` → `pt-BR`；畸形输入保留原串）。 */
function canonicalLocaleTag(locale: string): string {
  try {
    return new Intl.Locale(locale).baseName;
  } catch {
    return locale;
  }
}

function canonicalLocaleParts(locale: string): string[] {
  return canonicalLocaleTag(locale).split('-');
}

function matchShippedTag(candidate: string): ShippedLocale | undefined {
  if (typeof candidate !== 'string' || candidate === '') return undefined;
  const canonical = canonicalLocaleTag(candidate);
  for (const shipped of SHIPPED_LOCALES) {
    if (canonical === shipped) return shipped;
  }
  // `pseudo` 是官方伪语言 tag，`Intl.Locale` 会把 `pseudo` 规范成 `pseudo`；
  // 大小写不敏感兜底（例如 `PSEUDO`）。
  const lower = canonical.toLowerCase();
  for (const shipped of SHIPPED_LOCALES) {
    if (shipped.toLowerCase() === lower) return shipped;
  }
  return undefined;
}

/**
 * 已加载 catalog 的 realm 级缓存（与官方多副本共享同一语义）：同一 tag 只
 * `import()` 一次，后续调用复用同一个 Promise（并发调用也只加载一次）。
 */
const loadedCatalogs = sharedMap<ShippedLocale, Promise<RuntimeCatalog>>(
  'i18n/locale-loaders/cache',
  1,
);

/**
 * 按需加载一个 shipped catalog。
 *
 * 触发时机：**首次**调用（或首次对本 tag 的并发调用）时才执行动态 `import()`；
 * 模块加载、`resolveShippedLocale`、`isShippedLocale` 都不会加载任何非 en 的
 * catalog。已加载过的 tag 直接返回缓存的 Promise（realm 级共享，多副本共享
 * 同一份模块实例）。
 *
 * `locale` 可以是任意 BCP 47 tag（按区域链解析）；解析不到 shipped catalog 时
 * resolve `undefined`，由调用方回退 shipped en。
 *
 * @example
 * ```ts
 * const frFR = await loadLocaleCatalog('fr-FR');   // 首次：import()
 * const again = await loadLocaleCatalog('fr');     // 解析到 fr-FR，复用缓存
 * ```
 */
export async function loadLocaleCatalog(
  locale: string,
): Promise<RuntimeCatalog | undefined> {
  const shipped = resolveShippedLocale(locale);
  if (shipped === undefined) return undefined;
  let pending = loadedCatalogs.get(shipped);
  if (pending === undefined) {
    pending = shippedLocaleLoaders[shipped]();
    loadedCatalogs.set(shipped, pending);
  }
  return pending;
}

/** 该 shipped catalog 是否已经被加载过（缓存命中，不再触发 `import()`）。 */
export function isLocaleCatalogLoaded(locale: string): boolean {
  const shipped = resolveShippedLocale(locale);
  return shipped !== undefined && loadedCatalogs.has(shipped);
}

/**
 * 清空懒加载缓存（测试专用）。
 * @internal
 */
export function __resetLocaleLoaderCacheForTests(): void {
  loadedCatalogs.clear();
}

