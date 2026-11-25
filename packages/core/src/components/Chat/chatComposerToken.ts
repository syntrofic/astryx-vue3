// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatComposerInput.tsx（token 类型部分）

/**
 * @file chatComposerToken.ts
 * @output ChatComposerToken / ChatComposerTokenBadge / ChatComposerTokenCustom
 * @position ChatComposerInput / ChatTokenizedText / ChatComposerTokenElement 共享
 *   的 token 定义（同官方 `ChatComposerToken`）。
 */

import type {VNodeChild} from 'vue';
import type {BadgeProps} from '../Badge';

/** Badge config for the common case — structured, simple, autocomplete-friendly. */
export type ChatComposerTokenBadge = {
  /** Serialized value — what this token becomes in the onSubmit string */
  value: string;
  /** Optional badge icon, rendered in Badge's icon slot. */
  icon?: VNodeChild;
} & Omit<BadgeProps, 'ref' | 'xstyle' | 'className' | 'style' | 'icon'>;

/** Custom render for the escape hatch — tooltips, hovercards, rich content. */
export type ChatComposerTokenCustom = {
  /** Serialized value — what this token becomes in the onSubmit string */
  value: string;
  /** Full control over the token's rendered content (官方 ReactNode). */
  render: () => VNodeChild;
};

/** Token inserted into the contentEditable by a trigger menu. */
export type ChatComposerToken = ChatComposerTokenBadge | ChatComposerTokenCustom;
