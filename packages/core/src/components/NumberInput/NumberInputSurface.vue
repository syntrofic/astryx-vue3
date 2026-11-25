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
 * @file NumberInputSurface.vue
 * @input hasFieldBox / fieldProps / 默认插槽（控件 DOM）
 * @output 有 Field 盒子时把控件包进 Field（label/description/status 外壳）；
 *   在 InputGroup 里直接渲染控件。横向标签由 Field 自身渲染。
 * @position 四个 Field 组合输入共用的「外壳」接线点（每个组件目录各持一份，
 *   遵循「组件目录之间不 import 私有文件」的契约）。
 */

import {Field, type FieldProps} from '../Field';

defineOptions({name: 'AstryxNumberInputSurface'});

defineProps<{
  hasFieldBox: boolean;
  fieldProps: FieldProps;
}>();
</script>
