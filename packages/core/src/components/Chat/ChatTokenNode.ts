// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatTokenNode.ts
 * @output ChatTokenNode —— 渲染 ChatComposerToken 的 Vue 函数式组件
 * @position ChatTokenizedText / ChatComposerInput 内部使用（不导出）。
 */

import {h, type FunctionalComponent} from 'vue';
import {Badge} from '../Badge';
import type {ChatComposerToken} from './chatComposerToken';

/** 官方 `isCustomToken()`：有 `render` 函数即自定义渲染。 */
export function isCustomToken(
  token: ChatComposerToken,
): token is Extract<ChatComposerToken, {render: () => unknown}> {
  return 'render' in token && typeof token.render === 'function';
}

const ChatTokenNodeImpl: FunctionalComponent<{token: ChatComposerToken}> = props => {
  const token = props.token;
  if (isCustomToken(token)) {
    return token.render();
  }
  return h(Badge, {
    label: token.label,
    variant: token.variant,
  }, token.icon == null ? undefined : {icon: () => token.icon});
};

ChatTokenNodeImpl.props = ['token'];
ChatTokenNodeImpl.displayName = 'ChatTokenNode';

export const ChatTokenNode = ChatTokenNodeImpl;
