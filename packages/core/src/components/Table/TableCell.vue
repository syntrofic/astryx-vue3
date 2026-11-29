<template>
  <td
    ref="rootEl"
    v-bind="rootAttrs"
    :scope="scope"
    :headers="headers"
    :colspan="colSpan"
    :rowspan="rowSpan"
    :class="[rootClass, props.className, attrs.class]">
    <TableContextMenu
      v-if="contextMenuActions && hasContextMenu"
      :actions="contextMenuActions">
      <slot />
    </TableContextMenu>
    <slot v-else />
  </td>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/TableCell.tsx（286 行）

/**
 * @file TableCell.vue
 * @input children（默认插槽）、scope / headers / colSpan / rowSpan、xstyle、contextMenuActions
 * @output `<td class="astryx-table-cell">`；在 Table 内反射 `data-density`
 * @position Table 子组件；children / streaming 模式的<td> 包装。
 *
 * 官方行为逐条对齐：
 * - 无 TableContext（独立使用）：渲染裸 `<td class="astryx-table-cell">`（无 data-density、
 *   无 density/divider 样式类）；
 * - 有 TableContext：`themeProps('table-cell', {density})` + 密度/截断/分隔线/垂直对齐类。
 * */

import {computed, normalizeStyle, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {useTableContextRef} from './table-context';
import {hasTableContextActions, TableContextMenu} from './tableContextMenu';
import type {TableCellProps} from './TableCell.types';

defineOptions({name: 'TableCell', inheritAttrs: false});

const props = withDefaults(defineProps<TableCellProps>(), {  // VNodeChild prop 缺省会被 Vue 布尔转型为 false；显式 undefined 保持 != null 判空语义。
  children: undefined,
});
const attrs = useAttrs();
const rootEl = useTemplateRef<HTMLTableCellElement>('rootEl');
const ctx = useTableContextRef();
const hasContextMenu = computed(() => hasTableContextActions(props.contextMenuActions));

const theme = computed(() =>
  themeProps('table-cell', {density: ctx.value?.density}),
);

const rootClass = computed(() =>
  cx(
    theme.value.class,
    hasContextMenu.value && 'astryx-table-cell--context-menu',
  ),
);

const rootAttrs = computed(() => {
  const {class: _class, style: consumerStyle, ...rest} = attrs;
  const {class: _themeClass, ...themeData} = theme.value;
  const mergedStyle = toStyle(
    props.xstyle,
    normalizeStyle(consumerStyle) as CSSProperties | undefined,
  );
  return {
    ...themeData,
    ...rest,
    ...(mergedStyle ? {style: mergedStyle} : {}),
  };
});
defineExpose({el: rootEl});
</script>


<style>
@layer astryx-base {
  .astryx-table-cell--context-menu > .astryx-context-menu__trigger {
    display: block;
    box-sizing: border-box;
    height: 100%;
    width: 100%;
  }
  .astryx-table-cell--context-menu[data-density] {
    height: 100%;
  }
  .astryx-table-cell--context-menu[data-density='compact'] > .astryx-context-menu__trigger {
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-2);
  }
  .astryx-table-cell--context-menu[data-density='balanced'] > .astryx-context-menu__trigger {
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-3);
  }
  .astryx-table-cell--context-menu[data-density='spacious'] > .astryx-context-menu__trigger {
    padding-block: var(--spacing-3);
    padding-inline: var(--spacing-4);
  }
}
</style>
