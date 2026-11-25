<template>
  <Field v-if="hasFieldBox" v-bind="fieldProps">
    <slot />
  </Field>
  <slot v-else />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/fieldParts.ts 的 hasFieldBox 分支语义。

/**
 * @file FileInputSurface.vue
 * @input hasFieldBox / fieldProps / 默认插槽（控件 DOM）
 * @output 有 Field 盒子时把控件包进 Field（label/description/status 外壳）；
 *   在 InputGroup 或 horizontal-labels FormLayout 里直接渲染控件（官方同义）。
 * @position FileInput 的「外壳」接线点（每个 Field 组合输入各持一份，遵循
 *   「组件目录之间不 import 私有文件」的契约）。
 */

import {Field, type FieldProps} from '../Field';

defineOptions({name: 'AstryxFileInputSurface'});

defineProps<{
  hasFieldBox: boolean;
  fieldProps: FieldProps;
}>();
</script>
