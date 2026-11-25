// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/englishFallback.ts

/**
 * @file englishFallback.ts
 * @input 各组件模块在加载时注册的「该模块声明的 key → 英文」
 * @output registerEnglishFallback 与只读的 englishFallback 表
 * @position resolve.ts 在 locale 链之后读取的 shipped English 回退。
 *
 * 与官方一致：组件模块只注册自己命名的英文（`generated-english/` 由
 * scripts/generate-i18n-runtime.mjs 生成），公开路径（useTranslator / 公开
 * InternationalizationContext）注册整份 en catalog（fullEnglishFallback.ts）。
 *
 * 跨副本共享（与官方 `utils/sharedRealm` 同一语义）：注册表放在 realm 级的
 * versioned slot 上（`realm.ts`），因此同一页面上两份 `@syntrofic/core` 副本
 * 注册进同一张表——一份副本创建的 Provider 上下文能解析另一份副本组件的英文。
 */

import type {RuntimeCatalog} from './types';
import {realmValue, sharedKey} from './realm';

/** 共享 slot 的注册名/协议版本（形状：扁平 `Record<key, english>`）。 */
const ENGLISH_FALLBACK_SLOT = 'i18n/english-fallback';

function readRegistered(): Record<string, string> {
  return realmValue(
    sharedKey(ENGLISH_FALLBACK_SLOT, 1),
    () => ({} as Record<string, string>),
    value => typeof value === 'object' && value !== null,
  );
}

// 每份 Core 副本注册进同一张表（realm 级）。
const registered: Record<string, string> = readRegistered();

/** The English registered so far, keyed by catalog key. */
export const englishFallback: RuntimeCatalog = registered;

/** Add a module's English to the shipped fallback. */
export function registerEnglishFallback(messages: RuntimeCatalog): void {
  Object.assign(registered, messages);
}

/**
 * 清空已注册的英文（测试专用）。清空的是 realm 级共享表本身，
 * 因此重置后同一进程内的其它副本也看到空表——测试隔离依赖这一点。
 * @internal
 */
export function __resetEnglishFallbackForTests(): void {
  for (const key of Object.keys(registered)) {
    delete registered[key];
  }
}
