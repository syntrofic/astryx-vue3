// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/getKey.ts

/**
 * @file getKey.ts
 * @output getKey / Key / KeyFallback
 * @position 渲染 keyed 列表（Vue `v-for :key`）的组件共用的稳定 key 生成规则。
 *
 * 官方语义：有 id key 时返回 `id:<id>`；否则返回 `fallback:<fallback>`，
 * fallback 可以是值或惰性函数。前缀让 id 与 fallback 两个命名空间不会撞车。
 *
 * 语义差异：无（纯函数）。
 */

/** 列表 key 可用的原始值。 */
export type Key = string | number;

/** 无 id 时的回退 key（值或惰性函数）。 */
export type KeyFallback = Key | (() => Key);

/**
 * 生成稳定的列表 key：`id:<id>` 或 `fallback:<fallback>`。
 */
export function getKey(
  idKey: Key | null | undefined,
  fallback: KeyFallback,
): string {
  if (idKey != null) {
    return `id:${idKey}`;
  }

  const fallbackKey = typeof fallback === 'function' ? fallback() : fallback;
  return `fallback:${fallbackKey}`;
}
