// Copyright (c) Meta Platforms, Inc. and affiliates.
// 内部辅助组件：渲染插件 transform 产出的「内容槽」（ReactNode → Vue render 函数）。

/**
 * @file TableSlotContent.ts
 * @input nodes: 任意可渲染内容（string / number / VNode / VNode[] / null）
 * @output 无包裹元素的渲染（组件本身不产生 DOM）
 * @position 插件管线（before/content/after/overlay/below/afterRow/emptyState）使用。
 */

import {defineComponent} from 'vue';

export default defineComponent({
  name: 'TableSlotContent',
  props: {
    nodes: {type: null, default: undefined},
  },
  setup(props) {
    return () => props.nodes as never;
  },
});
