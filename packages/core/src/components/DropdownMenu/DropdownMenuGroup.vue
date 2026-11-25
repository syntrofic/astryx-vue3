<template>
  <div
    ref="rootEl"
    v-bind="mergedAttrs()">
    <div
      v-if="hasTitle()"
      :id="headingId"
      class="astryx-dropdown-menu-section-heading"
      v-bind="sectionHeadingTheme">
      <slot name="title"><TitleContent /></slot>
    </div>
    <slot><GroupChildren /></slot>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuGroup.tsx（126 行）

/**
 * @file DropdownMenuGroup.vue
 * @input title / 调用方 attrs（id / data-* / aria-* / 事件）
 * @output 带标题的菜单行分组（role="group"，标题为组的可访问名）
 * @position DropdownMenu 子组件；数据 API `{type:'section', title, items}` 的
 *   复合模式对应物（同一 heading 排版与 `dropdown-menu-section-heading` 主题目标）。
 *
 * DOM 契约（逐字符对齐官方 SSR）：
 * `<div role="group" aria-labelledby=…> <div id=… class="astryx-dropdown-menu-section-heading">…</div> children </div>`
 * 官方标题元素用 `themeProps('dropdown-menu-section-heading')` → 稳定类
 * `astryx-dropdown-menu-section-heading`（无 data-*）；本实现逐字符一致。
 */

import {computed, normalizeStyle, useTemplateRef, useAttrs, useId, useSlots, type CSSProperties, type StyleValue} from 'vue';
import {useElementRef} from '../../composables/useMergedRefs';
import {cx, isRenderable, themeProps, toStyle, type ClassInput} from '../../utils';
import type {DropdownMenuGroupProps} from './DropdownMenuGroup.types';

defineOptions({name: 'AstryxDropdownMenuGroup', inheritAttrs: false});

const props = defineProps<DropdownMenuGroupProps>();
const attrs = useAttrs();
const slots = useSlots();
const TitleContent = () => props.title;
const GroupChildren = () => props.children;

const headingId = useId();
const hasTitle = () => slots.title != null || isRenderable(props.title);
/**
 * `aria-labelledby`：Vue 无法从导入的 props 接口推断带引号的 kebab 键，显式传入
 * 时可能落在 attrs 上，因此两处都读（调用方显式 prop 优先）。
 */
const ariaLabelledBy = computed<string | undefined>(() => {
  // Vue 会把 props 接口里的 `aria-labelledby` 编译成 camelCase prop 名
  // `ariaLabelledby`，模板里写 `aria-labelledby` 两者都会命中；显式读取要兼容
  // 两种来源（prop / attrs）。
  const fromAttrs = attrs as Record<string, unknown>;
  return (
    props.ariaLabelledby ??
    props['aria-labelledby'] ??
    (fromAttrs.ariaLabelledby as string | undefined) ??
    (fromAttrs['aria-labelledby'] as string | undefined)
  );
});

/**
 * 官方顺序：调用方 rest 先展开，然后组件拥有的 role / aria-labelledby
 * （有标题时按标题命名，否则保留调用方的 aria-labelledby）。
 */
function mergedAttrs() {
  const {'aria-labelledby': _labelledBy, ariaLabelledby: _camelLabelledBy,
    class: callerClass, style: callerStyle, ...rest} = attrs;
  return {
    ...rest,
    role: 'group',
    'aria-labelledby': hasTitle() ? headingId : ariaLabelledBy.value,
    class: cx(props.className, callerClass as ClassInput),
    style: toStyle(props.xstyle, normalizeStyle([callerStyle as StyleValue]) as CSSProperties | undefined),
  };
}
const sectionHeadingTheme = computed(() => themeProps('dropdown-menu-section-heading'));
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});
useElementRef(() => rootEl.value, () => props.elementRef);
</script>

<style>
@layer astryx-base {
  /* 官方 DropdownMenuGroup.styles.heading（组标题排版）。 */
  .astryx-dropdown-menu-section-heading {
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-2);
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    user-select: none;
  }
}
</style>
