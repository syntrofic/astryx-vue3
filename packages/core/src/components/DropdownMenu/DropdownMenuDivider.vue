<template>
  <Divider
    ref="dividerRef"
    v-bind="$attrs"
    class="astryx-dropdown-menu-divider"
    :class="className"
    :xstyle="xstyle" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuDivider.tsx（85 行）

/**
 * @file DropdownMenuDivider.vue
 * @input 调用方 attrs（id / data-* / aria-* / 事件）、xstyle
 * @output 分隔菜单行组的分隔线（role="separator"）
 * @position DropdownMenu 子组件；数据 API 的 `{type:'divider'}` 与复合模式
 *   渲染的是同一个组件，两种模式不会漂移。
 *
 * DOM 契约（逐字符对齐官方 SSR）：官方渲染 `<Divider>` 并追加
 * `astryx-dropdown-menu-divider` 稳定类与外边距 `var(--spacing-1)`：
 * `<div role="separator" aria-orientation="horizontal"
 *   class="astryx-divider astryx-dropdown-menu-divider"
 *   data-variant="subtle" data-orientation="horizontal"><div class="…"/></div>`
 */

import {computed, useTemplateRef} from 'vue';
import {useElementRef} from '../../composables/useMergedRefs';
import {Divider} from '../Divider';
import type {DropdownMenuDividerProps} from './DropdownMenuDivider.types';

defineOptions({name: 'AstryxDropdownMenuDivider', inheritAttrs: false});

const props = defineProps<DropdownMenuDividerProps>();
const dividerRef = useTemplateRef<InstanceType<typeof Divider>>('dividerRef');
const el = computed(() => dividerRef.value?.el ?? null);
defineExpose({el});
useElementRef(() => el.value, () => props.elementRef);
</script>

<style>
@layer astryx-base {
  /* 官方 DropdownMenuDivider.styles.divider：与相邻行之间留出菜单节奏。 */
  .astryx-dropdown-menu-divider {
    margin-block: var(--spacing-1);
  }
}
</style>
