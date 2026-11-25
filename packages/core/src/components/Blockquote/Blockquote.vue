<template>
  <blockquote ref="rootEl" v-bind="rootProps">
    <slot><RenderNode :value="children" /></slot>
    <cite v-if="hasCite" class="astryx-blockquote__cite">
      <RenderNode v-if="isRenderable(cite)" :value="cite" />
      <slot name="cite" />
    </cite>
  </blockquote>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Blockquote/Blockquote.tsx（97 行）

/**
 * @file Blockquote.vue
 * @input children（默认插槽）/ cite（prop 或 #cite 插槽）
 * @output 语义 <blockquote>：行首（逻辑方向）边框、次要文本色，可选 <cite> 出处
 * @position Blockquote 组件；官方用 isRenderable(cite) 决定是否渲染 <cite>。
 *
 * 官方：<cite> 一定直接位于 <blockquote> 内，绝不包 <footer>（footer 会成为
 * contentinfo 地标）。Vue 版保持一致。
 */

import {computed, defineComponent, useAttrs, useSlots, useTemplateRef, type CSSProperties, type VNodeChild} from 'vue';
import {useElementRef} from '../../composables/useMergedRefs';
import {cx, isRenderable, themeProps, toStyle} from '../../utils';
import type {BlockquoteProps} from './Blockquote.types';

defineOptions({name: 'AstryxBlockquote', inheritAttrs: false});

const props = withDefaults(defineProps<BlockquoteProps>(), {cite: undefined});
const RenderNode = defineComponent({props: ['value'], setup: props => () => props.value as VNodeChild});

const slots = useSlots();
const attrs = useAttrs();
const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

// 官方 isRenderable(cite)：排除 null / undefined / boolean / ''；Vue 版额外支持 #cite 插槽。
const hasCite = computed(
  () =>
    isRenderable(props.cite) ||
    slots.cite != null,
);

// 官方 themeProps('blockquote') 只产出稳定类名（无 data-*）。
const rootClass = computed(() =>
  cx(themeProps('blockquote').class, props.className, callerClass.value),
);
const rootStyle = computed<CSSProperties | undefined>(() =>
  toStyle(props.xstyle, callerStyle.value, props.style),
);

// 官方顺序：mergeProps(themeProps, stylex, className, style) → {...props}
const rootProps = computed<Record<string, unknown>>(() => {
  const root: Record<string, unknown> = {...restAttrs.value};
  root.class = rootClass.value;
  if (rootStyle.value !== undefined) {
    root.style = rootStyle.value;
  }
  return root;
});
const rootEl = useTemplateRef<HTMLQuoteElement>('rootEl');
defineExpose({el: rootEl});
useElementRef(() => rootEl.value, () => props.elementRef);
</script>

<style>
@layer astryx-base {
  /* 官方 Blockquote.tsx styles.root */
  .astryx-blockquote {
    border-inline-start-width: var(--spacing-0-5);
    border-inline-start-style: solid;
    border-inline-start-color: var(--color-border-emphasized);
    padding-inline-start: var(--spacing-4);
    color: var(--color-text-secondary);
    overflow-wrap: break-word;
    margin-inline-start: 0;
    margin-inline-end: 0;
    margin-block-start: 0;
    margin-block-end: 0;
  }

  /* 官方 Blockquote.tsx styles.cite */
  .astryx-blockquote__cite {
    display: block;
    margin-block-start: var(--spacing-2);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-style: normal;
  }
}
</style>
