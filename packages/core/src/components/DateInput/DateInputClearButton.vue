<template>
  <InputClearButton
    :label="label"
    :on-click="onClick"
    :icon-class-name="iconClassName" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 官方 `src/Field/InputClearButton.tsx` 的 DateInput 调用点（DateInput 三表面共用）。

/**
 * @file DateInputClearButton.vue
 * @input label（上下文可访问名 "Clear {label}"）/ onClick / iconClassName
 * @output 直接复用 Field 目录已落地的 `InputClearButton`（官方同：DateInput /
 *   TextInput / Selector 都经同一共享原语），不再在本目录内联 Button 接线。
 * @position DateInput 内部包装；DOM/主题 target/tooltip 语义归 `../Field`。
 *
 * 说明：官方把 `aggressive` 触摸命中带（WebKit 邻近点击）交给共享
 * `useTouchHitArea` 测量；Vue 版经 `Field/InputClearButton` 的
 * `ButtonHitAreaContext`（`composables/clearButtonHitArea.ts`）已接线
 * （W11-hitArea，见 docs/parity/composables.md §5）；SSR/DOM 结构不受影响。
 */

import {InputClearButton} from '../Field';

defineOptions({name: 'AstryxDateInputClearButton', inheritAttrs: false});

withDefaults(
  defineProps<{
    label: string;
    onClick?: (e: MouseEvent) => void;
    iconClassName?: string;
  }>(),
  {onClick: undefined, iconClassName: undefined},
);
</script>
