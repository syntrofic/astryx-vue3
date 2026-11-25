<template>
  <div ref="rootEl" v-bind="rootAttrs">
    <slot>{{ fallbackText }}</slot>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CommandPalette/CommandPaletteList.tsx（117 行）

/**
 * @file CommandPaletteList.vue
 * @input children（默认插槽 / prop）、label、xstyle、className、style + attrs
 * @output 可滚动结果容器：独立组合时是 listbox；在 CommandPalette 内**仅当
 *   存在可选中结果**时暴露 listbox 语义（空态/等待态保留同一个样式容器，
 *   不暴露空的可交互 popup）。
 * @position 子组件；CommandPalette 在输入框之后渲染它。
 *
 * DOM（与官方逐字符一致）：
 * - `id` 恒输出（CommandPalette 内 = 面板 listId；独立组合 = 调用方 id）；
 * - `role="listbox"` + `aria-label` 仅在 hasListbox 时输出，否则两者都不输出。
 *
 * 说明：官方该容器是普通 `<div>`（`overflow-y:auto` + `max-height:100%`），
 * 不是 `ScrollableArea`；为保持 DOM 契约（parity:dom 逐节点比较）Vue 版同样
 * 用普通 div，不额外套 ScrollableArea。
 */

import {computed, ref, useAttrs, useSlots, watch, type CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {useScrollableArea} from '../../composables';
import {useCommandPaletteContext} from './CommandPalette.context';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/CommandPalette/CommandPaletteList.generated';
import type {CommandPaletteListProps} from './CommandPalette.types';

registerEnglishFallback(english);

defineOptions({name: 'CommandPaletteList', inheritAttrs: false});

const t = useComponentTranslator();
const props = defineProps<CommandPaletteListProps>();
const attrs = useAttrs();
const slots = useSlots();

const ctx = useCommandPaletteContext();
const rootEl = ref<HTMLDivElement | null>(null);
const {viewportRef, contentRef} = useScrollableArea({
  axis: 'block',
  keyboardAccess: {owner: 'content'},
});
watch(rootEl, root => {
  viewportRef.value = root;
  contentRef.value = root;
}, {flush: 'post'});
defineExpose({el: rootEl});

const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

const label = computed(() => props.label ?? t('@astryx.commandPalette.list.label'));

/** 面板内只有存在可选中结果时才是 listbox；独立组合恒为 listbox。 */
const hasListbox = computed(() =>
  ctx ? ctx.selectableItems.length > 0 : true,
);

const fallbackText = computed(() => {
  if (slots.default != null) return '';
  const children = props.children;
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  return '';
});

const rootAttrs = computed<Record<string, unknown>>(() => {
  const theme = themeProps('command-palette-list');
  return {
    ...restAttrs.value,
    id: ctx?.listId ?? (restAttrs.value.id as string | undefined),
    role: hasListbox.value ? 'listbox' : undefined,
    'aria-label': hasListbox.value ? label.value : undefined,
    ...theme,
    class: cx(theme.class, props.className, callerClass.value),
    style: toStyle(props.xstyle, props.style, callerStyle.value),
  };
});
</script>

<style>
@layer astryx-base {
  /* 官方 styles.list（逐条翻译） */
  .astryx-command-palette-list {
    overflow-y: auto;
    max-height: 100%;
    padding: var(--spacing-1);
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
  }
}
</style>
