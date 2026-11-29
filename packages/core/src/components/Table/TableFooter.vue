<template>
  <tfoot ref="rootEl" v-bind="rootAttrs" :class="[rootClass, props.className, attrs.class]">
    <slot />
  </tfoot>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/TableFooter.tsx（38 行）

/**
 * @file TableFooter.vue
 * @input children（默认插槽）、xstyle、原生属性
 * @output `<tfoot class="astryx-table-footer">`
 * @position Table 子组件；children 模式下由调用方组合。
 */

import {computed, normalizeStyle, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import type {TableFooterProps} from './TableFooter.types';

defineOptions({name: 'TableFooter', inheritAttrs: false});

const props = withDefaults(defineProps<TableFooterProps>(), {  // VNodeChild prop 缺省会被 Vue 布尔转型为 false；显式 undefined 保持 != null 判空语义。
  children: undefined,
});
const attrs = useAttrs();
const rootEl = useTemplateRef<HTMLTableSectionElement>('rootEl');

const theme = computed(() => themeProps('table-footer'));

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
