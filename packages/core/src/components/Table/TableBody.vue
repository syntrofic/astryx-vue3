<template>
  <tbody ref="rootEl" v-bind="rootAttrs" :class="[rootClass, props.className, attrs.class]">
    <slot />
  </tbody>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/TableBody.tsx（47 行）

/**
 * @file TableBody.vue
 * @input children（默认插槽）、xstyle、原生属性
 * @output `<tbody class="astryx-table-body">` + `BODY_ROW_UNCOUNTED` 行位置上下文
 * @position Table 子组件；children 模式下由调用方组合。
 *
 * 官方：`<tbody {...mergeProps(themeProps('table-body'), stylex.props(xstyle), className, style)} {...rest}>`，
 * 并向子树提供 `TableRowPlacementContext = BODY_ROW_UNCOUNTED`。
 */

import {computed, normalizeStyle, provide, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {BODY_ROW_UNCOUNTED, TableRowPlacementContext} from './table-context';
import type {TableBodyProps} from './TableBody.types';

defineOptions({name: 'TableBody', inheritAttrs: false});

const props = withDefaults(defineProps<TableBodyProps>(), {  // VNodeChild prop 缺省会被 Vue 布尔转型为 false；显式 undefined 保持 != null 判空语义。
  children: undefined,
});
const attrs = useAttrs();
const rootEl = useTemplateRef<HTMLTableSectionElement>('rootEl');

provide(TableRowPlacementContext, BODY_ROW_UNCOUNTED);

const theme = computed(() => themeProps('table-body'));

const rootClass = computed(() => cx(theme.value.class));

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
