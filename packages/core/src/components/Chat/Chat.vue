<template>
  <!--
    官方没有 `Chat` 组件（`Chat.doc.mjs` 只是 14 个组件的家族文档）。
    本文件是 Vue 版目录级的家族聚合占位：渲染默认插槽、不产生额外 DOM，
    只为满足「组件目录 = 一组组件 + 同名入口」的契约（audit-contract 6 件套）。
    不对外导出（`index.ts` 与官方导出一致，不含 Chat）。
  -->
  <slot />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Chat/Chat.doc.mjs（家族文档，无实现）

/**
 * @file Chat.vue
 * @input 默认插槽
 * @output 无 DOM 的家族聚合占位（官方无 Chat 组件）
 * @position 目录级 6 件套占位；docs/parity/Chat.md 已登记。
 */

defineOptions({name: 'AstryxChat'});
</script>
