<template>
  <slot v-if="!content" />
  <Tooltip
    v-else
    :content="content"
    placement="above">
    <slot />
  </Tooltip>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 官方 `Link.tsx` 的 tooltip 分支 + `src/Tooltip/Tooltip.tsx`（元素触发器）

/**
 * @file LinkTooltipWrapper.vue
 * @input content（tooltip 文本；空则不包裹）
 * @output 无 tooltip 时原样渲染链接元素（无包裹节点）；有 tooltip 时渲染官方
 *   `<Tooltip content placement="above">{linkElement}</Tooltip>` 同构的
 *   display:contents 包裹 + tooltip 层
 * @position Link 内部的**条件包裹件**，不实现任何 tooltip 行为：hover/focus
 *   延迟、触摸 tap、Escape/外部按下关闭、aria-describedby 全部由已落地的
 *   `components/Tooltip` 承担（官方同款组件）。
 *
 * 之所以需要本文件：Vue 模板无法「条件包裹整段根元素」，而官方只在有 tooltip
 * 时才多出 Tooltip 的 `display:contents` 包裹层；无 tooltip 时不能有额外节点。
 */

import {Tooltip} from '../Tooltip';

defineProps<{
  content?: string;
}>();
</script>
