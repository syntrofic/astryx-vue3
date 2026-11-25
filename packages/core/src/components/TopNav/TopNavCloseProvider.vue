<template>
  <slot />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavContext.ts
// （TopNavMegaMenuCloseContext）

/**
 * @file TopNavCloseProvider.vue
 * @input close：面板关闭回调（null = 不提供）
 * @output 给 mega menu 子树提供 `TopNavMegaMenuCloseContext`
 * @position TopNav 内部实现细节，无 DOM。
 */

import {computed, provide} from 'vue';
import {TopNavMegaMenuCloseContext} from './topNavContexts';

defineOptions({name: 'AstryxTopNavCloseProvider', inheritAttrs: false});

const props = defineProps<{close?: (() => void) | null}>();

provide(
  TopNavMegaMenuCloseContext,
  computed(() => props.close ?? null),
);
</script>
