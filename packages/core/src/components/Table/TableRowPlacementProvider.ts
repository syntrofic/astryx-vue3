// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Table/TableRowPlacementContext.ts 的 provider 部分
// （React `<TableRowPlacementContext value={...}>` → Vue 无渲染 provider 组件）。

/**
 * @file TableRowPlacementProvider.ts
 * @input placement value
 * @output 无 DOM 的 provide 组件：向子树注入行位置（parity / isBodyRow）
 * @position Table.vue（data 模式逐行）与 TableBody.vue（BODY_ROW_UNCOUNTED）使用。
 *
 * 渲染函数组件本身不产生 DOM，因此与官方的 Context Provider 逐节点等价。
 */

import {defineComponent, provide, type PropType, type SlotsType} from 'vue';
import type {TableRowPlacement} from './Table.types';
import {TableRowPlacementContext} from './table-context';

export default defineComponent({
  name: 'TableRowPlacementProvider',
  props: {
    value: {
      type: Object as PropType<TableRowPlacement>,
      required: true,
    },
  },
  slots: Object as SlotsType<{default?: () => unknown}>,
  setup(props, {slots}) {
    provide(TableRowPlacementContext, {
      get isBodyRow() { return props.value.isBodyRow; },
      get parity() { return props.value.parity; },
    });
    return () => slots.default?.();
  },
});
