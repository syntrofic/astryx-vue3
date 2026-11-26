<template>
  <PowerSearchEditPopover
    v-bind="$attrs"
    :config="internalConfig"
    :filter="filter"
    :mode="mode"
    :on-save="onSave"
    :on-cancel="onCancel"
    :save-button-label="saveButtonLabel"
    :is-read-only="isReadOnly"
    :timezone-i-d="timezoneID" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/PowerSearchFilterEditor.tsx（67 行）

/**
 * @file PowerSearchFilterEditor.vue
 * @input PowerSearchEditorProps（config / filter / mode / onSave / onCancel …）
 * @output 默认的过滤器编辑弹层内容
 * @position 公开组件：PowerSearch 内部使用，也供消费者作为自定义
 *   `components.Editor` 的基类。
 *
 * 官方 `dataAttributes` 透传到编辑器根元素；Vue 版由 `$attrs` 透传
 * （`data-*` / class / style）。
 */

import {computed} from 'vue';
import {createInternalConfig} from './internalConfig';
import PowerSearchEditPopover from './PowerSearchEditPopover.vue';
import type {
  PartialFilter,
  PowerSearchConfig,
  PowerSearchFilter,
} from './PowerSearch.types';

defineOptions({name: 'PowerSearchFilterEditor', inheritAttrs: false});

const props = withDefaults(
  defineProps<{
    config: PowerSearchConfig;
    filter: PartialFilter;
    mode: 'create' | 'edit';
    onSave: (filter: PowerSearchFilter | null) => void;
    onCancel: () => void;
    saveButtonLabel?: string;
    isReadOnly?: boolean;
    timezoneID?: string;
  }>(),
  {
    saveButtonLabel: undefined,
    isReadOnly: false,
    timezoneID: undefined,
  },
);

const internalConfig = computed(() => createInternalConfig(props.config));
</script>
