<template>
  <code ref="rootEl" v-bind="rootProps">
    <slot />
  </code>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Code/Code.tsx（135 行）

/**
 * @file Code.vue
 * @input props：color / size + children（默认插槽）
 * @output 内联代码：语义 <code dir="ltr">，稳定类名 .astryx-code + data-color / data-size 反射，
 *   等宽字体、muted 背景、内边距与 radius 令牌
 * @position 核心实现；CodeBlock 会 re-export（CodeBlock 尚未移植）。
 */

import {computed, useAttrs, useTemplateRef, type CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import type {CodeProps} from './Code.types';

defineOptions({name: 'AstryxCode', inheritAttrs: false});

const props = withDefaults(defineProps<CodeProps>(), {color: 'primary'});

const attrs = useAttrs();
const rootEl = useTemplateRef<HTMLElement>('rootEl');
defineExpose({el: rootEl});
const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

// 官方 themeProps('code', {color, size})：反射属性在 {...props} 之后展开，调用方不可覆盖。
const theme = computed(() =>
  themeProps('code', {color: props.color, size: props.size}),
);
const themeAttrs = computed(() => {
  const {class: _class, ...data} = theme.value;
  return data;
});

const rootClass = computed(() =>
  cx(theme.value.class, props.className, callerClass.value),
);

const rootStyle = computed<CSSProperties | undefined>(() =>
  toStyle(props.xstyle, callerStyle.value, props.style),
);

// 官方顺序：dir="ltr" → {...props} → mergeProps(themeProps, stylex, className, style)
// （反射属性优先级高于调用方同名属性，见官方 Code.tsx）。
const rootProps = computed<Record<string, unknown>>(() => {
  const root: Record<string, unknown> = {dir: 'ltr'};
  Object.assign(root, restAttrs.value);
  Object.assign(root, themeAttrs.value);
  root.class = rootClass.value;
  if (rootStyle.value !== undefined) {
    root.style = rootStyle.value;
  }
  return root;
});
</script>

<style>
@layer astryx-base {
  /* 官方 Code.tsx styles.base */
  .astryx-code {
    font-family: var(--font-family-code);
    font-size: var(--text-code-size);
    line-height: inherit;
    background-color: var(--color-background-muted);
    padding-inline: var(--spacing-1);
    padding-block: var(--spacing-0);
    border-radius: var(--radius-inner);
    /* Prevent code from breaking parent layout */
    overflow-wrap: break-word;
    word-break: break-word;
  }

  /* 官方 colorStyles（data-color 反射） */
  .astryx-code[data-color='primary'] {
    color: var(--color-text-primary);
  }
  .astryx-code[data-color='secondary'] {
    color: var(--color-text-secondary);
  }
  .astryx-code[data-color='inherit'] {
    color: inherit;
  }

  /* 官方 sizeStyles（size='inherit' 采用周围字号/行高） */
  .astryx-code[data-size='inherit'] {
    font-size: inherit;
    line-height: inherit;
  }
}
</style>
