// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Lightbox/Lightbox.tsx 中 `{mediaArray[i].caption}`

/**
 * @file LightboxCaptionNode.ts
 * @input caption 节点（字符串 / 数字 / VNode / VNode 数组 / 组件对象）
 * @output 渲染该节点，且不额外包裹元素（官方 JSX 直接内联 caption）
 * @position Lightbox 私有渲染器：普通模板无法直接渲染「运行时节点」，故用
 *   render 函数组件；保证 DOM 与官方一致（caption 直接是 Text 内 captionFlow 的子节点）。
 */

import {defineComponent, h, isVNode} from 'vue';

export default defineComponent({
  name: 'LightboxCaptionNode',
  props: {
    node: {type: null, required: true},
  },
  setup(props) {
    return () => {
      const node = props.node;
      if (node == null || typeof node === 'boolean' || node === '') {
        return null;
      }
      if (isVNode(node) || Array.isArray(node)) {
        return node;
      }
      if (typeof node === 'string' || typeof node === 'number') {
        return String(node);
      }
      // 组件对象 / 函数式组件
      return h(node as never);
    };
  },
});
