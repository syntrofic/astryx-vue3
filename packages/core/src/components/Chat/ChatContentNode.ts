// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatContentNode.ts
 * @output ChatContentNode —— 渲染「官方 ReactNode prop」的 Vue 函数式组件
 * @position Chat 家族内部工具；让 string / number / Component / VNode 形态的
 *   props 与官方 ReactNode 渲染结果一致（空值不渲染）。
 */

import {h, isVNode, type Component, type FunctionalComponent} from 'vue';
import type {ChatContent} from './chatTypes';

const ChatContentNodeImpl: FunctionalComponent<{content: ChatContent}> = props => {
  const content = props.content;
  if (content == null || typeof content === 'boolean' || content === '') {
    return null;
  }
  if (typeof content === 'string' || typeof content === 'number') {
    return String(content);
  }
  if (isVNode(content) || Array.isArray(content)) {
    return content;
  }
  return h(content as Component);
};

ChatContentNodeImpl.props = ['content'];
ChatContentNodeImpl.displayName = 'ChatContentNode';

export const ChatContentNode = ChatContentNodeImpl;
