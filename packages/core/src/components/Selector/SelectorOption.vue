<template>
  <Item
    ref="row"
    :class="[themed.class, className]"
    :style="style"
    :layout="effectiveLayout"
    :start-content="startNode"
    :label="labelNode"
    :description="descriptionNode"
    :end-content="endNode"
    :xstyle="xstyle">
    <template v-if="$slots.icon" #startContent>
      <slot name="icon" />
    </template>
    <template v-if="$slots.default" #label>
      <slot />
    </template>
    <template v-if="$slots.description" #description>
      <slot name="description" />
    </template>
    <template v-if="$slots['end-content']" #endContent>
      <slot name="end-content" />
    </template>
  </Item>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Selector/SelectorOption.tsx（146 行）

/**
 * @file SelectorOption.vue
 * @input props: icon / label / description / layout / endContent / xstyle
 *   slots: default（label）/ icon / description / end-content
 * @output 与官方 SSR 同构的选项内容原语：直接组合 Item ——
 *   `<div class="astryx-item astryx-selector-option" data-density="balanced"
 *   data-align="center">` + startContent + label/description + endContent；
 *   高度被钉死的主机（InputGroup）经 RowLayout context 强制 `inline`。
 * @position Selector 家族的选项内容组件（Selector.renderOption / renderValue 用）。
 *
 * 本文件只保留官方 SelectorOption 自己的 `embeddedStyles.root`（4 条声明，
 * 见下方 style 块）；行布局/截断/padding-block 等全部来自 Item，
 * 不再内联复刻（原 TEMP-PENDING Item 已清偿）。
 */

import {
  computed,
  Fragment,
  h,
  isVNode,
  useSlots,
  useTemplateRef,
  type VNode,
  type VNodeChild,
} from 'vue';
import {themeProps} from '../../utils';
import {Item} from '../Item';
import {renderIconSlot} from '../Icon';
import {
  useSelectorRowLayout,
  type SelectorRowLayout,
} from './SelectorRowLayoutContext';
import type {SelectorOptionProps} from './SelectorOption.types';

defineOptions({name: 'AstryxSelectorOption', inheritAttrs: true});
const row = useTemplateRef<{el: HTMLElement | null}>('row');
defineExpose({el: computed(() => row.value?.el ?? null)});

const props = withDefaults(defineProps<SelectorOptionProps>(), {
  icon: undefined,
  description: undefined,
  layout: undefined,
  endContent: undefined,
  xstyle: undefined,
});

const slots = useSlots();
const enforcedLayout = useSelectorRowLayout();
const effectiveLayout = computed<SelectorRowLayout>(() =>
  enforcedLayout.value === 'inline' ? 'inline' : (props.layout ?? 'stacked'),
);

function toRenderable(value: unknown): VNode | string | number | null {
  if (value == null || typeof value === 'boolean') return null;
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (Array.isArray(value)) return h(Fragment, null, value as VNodeChild[]);
  if (isVNode(value)) return value as VNode;
  return renderIconSlot(value as never, {size: 'sm', color: 'secondary'}) as VNode;
}

/** startContent：官方 renderIconSlot(icon, {size:'sm', color:'secondary'})。 */
const startNode = computed(() => {
  const icon = props.icon;
  if (icon == null || typeof icon === 'boolean') return null;
  if (Array.isArray(icon)) return toRenderable(icon);
  return renderIconSlot(icon as never, {size: 'sm', color: 'secondary'}) as VNode;
});

const labelNode = computed(() => toRenderable(props.label));
const descriptionNode = computed(() => toRenderable(props.description));
const endNode = computed(() => toRenderable(props.endContent));

/** 官方 `themeProps('selector-option')`：稳定类 `astryx-selector-option`。 */
const themed = themeProps('selector-option');
</script>

<style>
@layer astryx-base {
  /* 官方 embeddedStyles.root —— 逐条照抄（L3 spec: root）。
     行布局（display/flex/gap/字体/截断）由 Item 提供，不再在此内联。 */
  /* 官方 embeddedStyles.root 走 Item 的 `xstyle`（最后应用、覆盖 Item 基座）；
     Vue 侧 Item.vue 的 `.astryx-item[data-density='balanced']`(0,2,0) 顺序在后，
     会反压单类规则 → 用复合选择器（0,3,0）显式表达覆盖方向。 */
  .astryx-item.astryx-selector-option[data-density] {
    padding-block: 0;
    padding-inline: 0;
    border-radius: 0;
    min-width: 0;
  }
}
</style>
