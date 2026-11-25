// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/defaultTranslator.ts

/**
 * @file defaultTranslator.ts
 * @input realm 级共享槽（realm.ts）
 * @output defaultTranslator —— 「无 Provider」上下文读取的英文翻译器槽
 * @position 内部模块。InternationalizationContext.ts 读这个槽，
 *   translatingContext.ts 填这个槽。不导入 resolver（避免仅读 locale 的模块
 *   把消息解析器拖进包）。
 *
 * 跨副本共享（与官方 `utils/sharedRealm` 的 sharedState 同一语义）：槽放在
 * realm 级 versioned slot 上，多份 Core 副本共享同一个 translator；
 * 任一副本的 translatingContext 加载后，其它副本的无 Provider 上下文也能翻译。
 */

import type {getResolve} from './resolve';
import {sharedState} from './realm';

/** 共享 slot 的注册名/协议版本（形状：`{translate?}`）。 */
const DEFAULT_TRANSLATOR_SLOT = 'i18n/default-translator/default-translator';

export const defaultTranslator: {translate?: ReturnType<typeof getResolve>} =
  sharedState(DEFAULT_TRANSLATOR_SLOT, 1, () => ({}));

/** 清空槽（测试专用，清空 realm 级共享槽）。 @internal */
export function __resetDefaultTranslatorForTests(): void {
  defaultTranslator.translate = undefined;
}
