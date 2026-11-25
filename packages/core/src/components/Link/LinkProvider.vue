<template>
  <slot />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Link/LinkProvider.tsx（69 行）

/**
 * @file LinkProvider.vue
 * @input component（所有链接元素使用的组件）/ children（默认插槽）
 * @output 向子树 provide 默认 link 组件（Next.js Link / React Router Link 等）
 * @position Provider；与官方 LinkProvider 同语义（逐层覆盖，Link 的 as 优先）。
 */

import {computed, provide} from 'vue';
import {LinkContext} from './LinkContext';
import type {LinkProviderProps} from './Link.types';

defineOptions({name: 'AstryxLinkProvider', inheritAttrs: false});

const props = defineProps<LinkProviderProps>();

// 官方 useMemo(() => ({component}), [component])
provide(
  LinkContext,
  computed(() => ({component: props.component})),
);
</script>
