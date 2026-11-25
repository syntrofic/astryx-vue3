<template>
  <div ref="rootEl" v-bind="rootAttrs">
    <div v-bind="headingTheme" aria-hidden="true">{{ heading }}</div>
    <slot>{{ fallbackText }}</slot>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CommandPalette/CommandPaletteGroup.tsx（112 行）

/**
 * @file CommandPaletteGroup.vue
 * @input heading（必填）、children（默认插槽 / prop）、xstyle、className、style + attrs
 * @output 带标题的视觉分组：`role="group"` + `aria-label=heading`；
 *   标题元素带稳定主题目标类 `.astryx-command-palette-group-heading`
 * @position 子组件；放在 CommandPaletteList 内，包含 CommandPaletteItem。
 *
 * DOM（与官方逐字符一致）：
 * ```html
 * <div role="group" aria-label="…" class="astryx-command-palette-group" ...>
 *   <div aria-hidden="true" class="astryx-command-palette-group-heading">…</div>
 *   …条目…
 * </div>
 * ```
 * 官方用独立稳定类暴露标题元素，让 `defineTheme` 能只改标题排版；Vue 版保留。
 */

import {computed, ref, useAttrs, useSlots, type CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import type {CommandPaletteGroupProps} from './CommandPalette.types';

defineOptions({name: 'CommandPaletteGroup', inheritAttrs: false});

const props = defineProps<CommandPaletteGroupProps>();
const attrs = useAttrs();
const slots = useSlots();

const rootEl = ref<HTMLDivElement | null>(null);
defineExpose({el: rootEl});

const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

const fallbackText = computed(() => {
  if (slots.default != null) return '';
  const children = props.children;
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  return '';
});

/** 官方 themeProps('command-palette-group')：class 由根元素承载。 */
const rootAttrs = computed<Record<string, unknown>>(() => {
  const theme = themeProps('command-palette-group');
  return {
    ...theme,
    // 官方先写 role/aria-label，再 spread rest props，调用方可以覆盖。
    role: 'group',
    'aria-label': props.heading,
    ...restAttrs.value,
    class: cx(theme.class, props.className, callerClass.value),
    style: toStyle(props.xstyle, props.style, callerStyle.value),
  };
});

/** 官方 themeProps('command-palette-group-heading')：标题的稳定主题目标。 */
const headingTheme = computed(() => themeProps('command-palette-group-heading'));
</script>

<style>
@layer astryx-base {
  /* 官方 styles.group（逐条翻译） */
  .astryx-command-palette-group {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    padding-block: var(--spacing-1);
  }

  /* 官方 styles.heading（逐条翻译） */
  .astryx-command-palette-group-heading {
    padding-inline: var(--spacing-3);
    padding-block: var(--spacing-1);
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    user-select: none;
  }
}
</style>
