// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatIconNode.ts
 * @output ChatIconNode —— 渲染注册表图标节点 / 组件 / 文本的函数式组件
 * @position Chat 家族内部使用；替代官方 `useIcon()` 返回的 ReactNode
 *   （Vue 里 ReactNode → VNode 的等价渲染，无额外包裹元素）。
 */

import {h, isVNode, type Component, type FunctionalComponent} from 'vue';
import {isIconGlyph, renderIconGlyph} from '../../icons';
import type {IconNodeValue} from '../Icon';

type Renderable = IconNodeValue | Component;

const ChatIconNodeImpl: FunctionalComponent<{node: Renderable; size?: string}> = props => {
  const node = props.node;
  if (node == null || typeof node === 'boolean' || node === '') {
    return null;
  }
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (isVNode(node) || Array.isArray(node)) {
    return node;
  }
  if (isIconGlyph(node)) {
    return renderIconGlyph(node);
  }
  if (typeof node === 'function' || (typeof node === 'object' && node !== null)) {
    return h(node as Component);
  }
  return null;
};

ChatIconNodeImpl.props = ['node', 'size'];
ChatIconNodeImpl.displayName = 'ChatIconNode';

export const ChatIconNode = ChatIconNodeImpl;
