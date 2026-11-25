<template>
  <div ref="rootEl" v-bind="rootAttrs">
    <slot>{{ fallbackText }}</slot>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CommandPalette/CommandPaletteEmpty.tsx（96 行）

/**
 * @file CommandPaletteEmpty.vue
 * @input children（默认插槽 / prop）、xstyle、className、style + 透传 attrs
 * @output 空态表面：稳定类 `.astryx-command-palette-empty`
 * @position 子组件；命令面板列表区无内容时的提示。
 *
 * CommandPalette 在两种情况下自动渲染它：
 * - `emptyBootstrapText`：无搜索词且 bootstrap() 无结果；
 * - `emptySearchText`：搜索查询无结果。
 * 也可独立组合为无结果表面；可操作内容应渲染在 listbox/option 语义之外。
 *
 * DOM（与官方逐字符一致）：
 * `<div class="astryx-command-palette-empty" ...>内容</div>`（无 role：官方不写）。
 */

import {computed, ref, useAttrs, useSlots, type CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import type {CommandPaletteEmptyProps} from './CommandPalette.types';

defineOptions({name: 'CommandPaletteEmpty', inheritAttrs: false});

const props = defineProps<CommandPaletteEmptyProps>();
const attrs = useAttrs();
const slots = useSlots();

const rootEl = ref<HTMLDivElement | null>(null);

/** 暴露根元素（CommandPalette 用它读取空态渲染文本做播报，官方 ref 语义）。 */
defineExpose({el: rootEl});

const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

/** `children` prop 的字符串/数字回退（富内容走默认插槽）。 */
const fallbackText = computed(() => {
  if (slots.default != null) return '';
  const children = props.children;
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  return '';
});

const rootAttrs = computed<Record<string, unknown>>(() => {
  const theme = themeProps('command-palette-empty');
  return {
    ...theme,
    ...restAttrs.value,
    class: cx(theme.class, props.className, callerClass.value),
    style: toStyle(props.xstyle, props.style, callerStyle.value),
  };
});
</script>

<style>
@layer astryx-base {
  /* 官方 styles.empty（逐条翻译） */
  .astryx-command-palette-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    padding-block: var(--spacing-8);
    padding-inline: var(--spacing-4);
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    text-align: center;
    /* 让无断点的 token（回显的路径/URL）换行，而不是撑出居中行的最小宽度。 */
    overflow-wrap: anywhere;
    /* 文本内部保持 anywhere（官方 Text FR3）。 */
    --_astryx-text-overflow-wrap: anywhere;
  }
}
</style>
