<template>
  <tr ref="rootEl" v-bind="rootAttrs" :class="[rootClass, props.className, attrs.class]">
    <slot><TableSlotContent v-if="props.children != null" :nodes="props.children" /></slot>
  </tr>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/TableRow.tsx（253 行）

/**
 * @file TableRow.vue
 * @input children（默认插槽）、isHeaderRow、xstyle、原生属性
 * @output `<tr class="astryx-table-row">`；在 Table 内反射 `data-parity` / `data-striped`
 * @position Table 子组件；children / streaming 模式的<tr> 包装。
 *
 * 官方行为逐条对齐：
 * - 无 TableContext（独立使用）：渲染裸 `<tr class="astryx-table-row">`，无 data-*；
 * - 有 TableContext：`themeProps('table-row', {parity, striped})`；
 *   `parity` 只在「body 行且位置已知」时输出（`odd` / `even`）；
 *   `striped` 在 `isStriped && !isHeaderRow` 时输出字面量 `striped`。
 */

import {computed, normalizeStyle, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {useElementRef} from '../../composables/useMergedRefs';
import {cx, themeProps, toStyle} from '../../utils';
import {useTableContextRef, useTableRowPlacement} from './table-context';
import TableSlotContent from './TableSlotContent';
import type {TableRowProps} from './TableRow.types';

defineOptions({name: 'TableRow', inheritAttrs: false});

const props = withDefaults(defineProps<TableRowProps>(), {
  isHeaderRow: false,
});
const attrs = useAttrs();
const rootEl = useTemplateRef<HTMLTableRowElement>('rootEl');
useElementRef(() => rootEl.value, () => props.elementRef);

const ctx = useTableContextRef();
const placement = useTableRowPlacement();

const theme = computed(() => {
  const context = ctx.value;
  if (context == null) {
    return themeProps('table-row');
  }
  return themeProps('table-row', {
    parity:
      placement.isBodyRow && !props.isHeaderRow ? placement.parity : null,
    striped: context.isStriped && !props.isHeaderRow ? 'striped' : null,
  });
});

const rootClass = computed(() =>
  cx(theme.value.class),
);

const rootAttrs = computed(() => {
  const {class: _class, style: consumerStyle, ...rest} = attrs;
  const {class: _themeClass, ...themeData} = theme.value;
  const mergedStyle = toStyle(
    props.xstyle,
    normalizeStyle(consumerStyle) as CSSProperties | undefined,
  );
  return {
    ...rest,
    ...themeData,
    ...(mergedStyle ? {style: mergedStyle} : {}),
  };
});
defineExpose({el: rootEl});
</script>
