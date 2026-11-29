// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Token/TokenNamingContext.ts

/**
 * @file TokenNamingContext.ts
 * @input 调用方提供的命名部分——token 的值渲染在 label 之外时，action/remove
 *   按钮需要以全部可见文本命名
 * @output 内部 context：token 主动作与移除按钮的名字
 * @position Core 内部；不从 Token 的入口导出（与官方一致）
 *
 * 官方 `createSharedContext('TokenNamingContext', 1, null)` 的 Vue 等价：
 * typed InjectionKey + 默认 null。Provider 是渲染 token 的调用方
 * （PowerSearch 的 token 槽），因此每个 token 可以有自己的一份命名。
 */

import type {InjectionKey} from 'vue';

/**
 * Names for a Token whose visible text runs past its label. PowerSearch
 * provides them: its tokens show the value as `endContent`.
 *
 * - `actionName` names a clickable token's inner button in place of `label`.
 * - `removeName` names the remove button in place of `label`. The remove word
 *   still comes from the catalog, so each locale keeps its word order.
 */
export interface TokenNaming {
  actionName?: string;
  removeName?: string;
}

export const TokenNamingContext: InjectionKey<TokenNaming | null> =
  Symbol('TokenNamingContext');
