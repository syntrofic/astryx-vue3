// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/renderDropdownItems.tsx 的 renderTrigger

/**
 * @file RenderTrigger.ts
 * @input render（官方 renderTrigger 函数）、triggerProps
 * @output RenderTrigger —— 调用 renderTrigger(triggerProps) 的渲染包装（内部组件）
 * @position DropdownMenu 内部；Vue 的首选表达是 `#trigger` 作用域插槽，
 *   但官方 API 是函数 prop，保留此包装让迁移代码可直译。
 */

import {defineComponent, type PropType} from 'vue';
import type {DropdownMenuTriggerProps} from './DropdownMenu.types';

export const RenderTrigger = defineComponent({
  name: 'AstryxDropdownMenuRenderTrigger',
  props: {
    render: {type: Function as PropType<(props: DropdownMenuTriggerProps) => unknown>, required: true},
    triggerProps: {
      type: Object as PropType<DropdownMenuTriggerProps>,
      required: true,
    },
  },
  setup(props) {
    return () => props.render(props.triggerProps) as never;
  },
});

export default RenderTrigger;
