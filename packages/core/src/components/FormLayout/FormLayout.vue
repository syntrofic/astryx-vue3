<template>
  <div ref="rootEl" v-bind="rootThemeProps" :class="className" :style="rootStyle">
    <slot />
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/FormLayout/FormLayout.tsx（201 行）

/**
 * @file FormLayout.vue
 * @input props: direction / defaultOptionality / defaultEntryErrorBehavior / xstyle
 *   slots: default（表单字段）
 * @output `<div class="astryx-form-layout" data-direction="…">` + FormLayoutContext
 *   的 provide；方向通过 `data-direction` 选择器驱动样式（官方 themeProps）。
 * @position 表单布局容器；纵向/横向/横向标签三种方向，横向标签在 ≤480px
 *   折叠为纵向（官方 `HORIZONTAL_LABELS_COLLAPSE` 断点原样保留）。
 *
 * 官方来源：`src/FormLayout/FormLayout.tsx`、`src/FormLayout/FormLayoutContext.ts`。
 * DOM 契约（与官方 SSR 逐字符一致）：
 * - 根元素：`class="astryx-form-layout"` + `data-direction="vertical|horizontal|horizontal-labels"`
 *   （默认 `vertical` 也输出）；
 * - 渲染 `<div>` 而非 `<form>`（官方注释明确：表单提交是另一件事）。
 *
 * `inheritAttrs` 保持默认 `true`：`class` / `style` / `id` / `aria-*` / `data-*` /
 * 原生事件都透传到根元素（ADR-5）。
 */
import {computed, provide, useTemplateRef} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {
  FormLayoutContext,
  type FormLayoutContextValue,
} from './FormLayoutContext';
import type {FormLayoutProps} from './FormLayout.types';

defineOptions({name: 'AstryxFormLayout', inheritAttrs: true});

const props = withDefaults(defineProps<FormLayoutProps>(), {
  direction: 'vertical',
});

const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});

/** 官方 `themeProps('form-layout', {direction})`。 */
const rootThemeProps = computed(() =>
  themeProps('form-layout', {direction: props.direction}),
);

/** 官方 `xstyle` 合并进根元素内联样式；attrs 的 class/style 仍由 Vue 合并。 */
const rootStyle = computed(() => toStyle(props.xstyle));

/**
 * 官方 `useMemo` context value。内层 FormLayout 覆盖外层（Vue provide 嵌套语义一致）。
 * provide 一个 computed（消费方经 `useFormLayoutContext()` 读取）。
 */
provide(
  FormLayoutContext,
  computed<FormLayoutContextValue>(() => ({
    direction: props.direction,
    defaultOptionality: props.defaultOptionality,
    defaultEntryErrorBehavior: props.defaultEntryErrorBehavior,
  })),
);
</script>

<style>
@layer astryx-base {
  /* 官方 styles.base / styles.horizontal / styles.horizontalLabels 逐条翻译。 */
  .astryx-form-layout {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-4);
  }

  .astryx-form-layout[data-direction='horizontal'] {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
  }

  .astryx-form-layout[data-direction='horizontal-labels'] {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--spacing-3) var(--spacing-4);
    align-items: start;
  }

  /* 官方 HORIZONTAL_LABELS_COLLAPSE = '@media (max-width: 480px)'，断点数值不得改。 */
  @media (max-width: 480px) {
    .astryx-form-layout[data-direction='horizontal-labels'] {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-4);
      align-items: stretch;
    }
  }
}
</style>
