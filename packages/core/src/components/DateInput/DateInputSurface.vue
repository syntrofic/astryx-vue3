<template>
  <Field
    v-if="hasFieldBox"
    v-bind="fieldProps"
    :class="containerClassName"
    :style="containerStyle">
    <slot />
  </Field>
  <slot v-else />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/fieldParts.ts 的 hasFieldBox 分支语义。

/**
 * @file DateInputSurface.vue
 * @input hasFieldBox / fieldProps / containerClassName / containerStyle /
 *   默认插槽（控件 DOM）
 * @output 有 Field 盒子时把控件包进 Field（label/description/status 外壳）；
 *   在 InputGroup 或 horizontal-labels FormLayout 里直接渲染控件（官方同义）。
 * @position 四个 Field 组合输入共用的「外壳」接线点（每个组件目录各持一份，
 *   遵循「组件目录之间不 import 私有文件」的契约）。
 */

import {Field, type FieldProps} from '../Field';

defineOptions({name: 'AstryxDateInputSurface'});

defineProps<{
  hasFieldBox: boolean;
  fieldProps: FieldProps;
  containerClassName?: string;
  containerStyle?: import('vue').CSSProperties;
}>();
</script>
