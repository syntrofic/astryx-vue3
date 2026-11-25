<template>
  <slot />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavContext.ts（TopNavSlotContext）

/**
 * @file TopNavSlotProvider.vue
 * @input slotName：'start' | 'center' | 'end'
 * @output 给子树提供 `TopNavSlotContext`（TopNav 的区域槽位；Vue 版用
 *   内部 Provider 组件实现「同一父组件下不同区域」的作用域 provide）
 * @position TopNav 内部实现细节，无 DOM。
 */

import {computed, provide} from 'vue';
import {TopNavSlotContext, type TopNavSlot} from './topNavContexts';

defineOptions({name: 'AstryxTopNavSlotProvider', inheritAttrs: false});

const props = defineProps<{slotName: TopNavSlot}>();

provide(
  TopNavSlotContext,
  computed(() => props.slotName),
);
</script>
