<template>
  <!--
    单个 token 本体；外层 `<span>` 槽由 PowerSearch.vue 提供（官方 Tokenizer 的
    token 槽结构）。组合方式逐条对齐官方 `renderFilterToken`：
    `TokenNamingContext`（action/remove 以 token 全文命名）+ 单颗 `<Token>`，
    交互与否只由 onClick/onRemove 是否存在决定（官方不分支）。
  -->
  <Token
    :label="labelText"
    :size="size"
    :icon="icon"
    v-bind="editorAttrs"
    :is-disabled="isDisabled"
    :onClick="clickHandler"
    :onRemove="removeHandler"
    :onMousedown="mouseDownHandler">
    <template v-if="hasValue" #end>
      <span class="astryx-power-search__token-value">{{ valueText }}</span>
    </template>
  </Token>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/PowerSearch.tsx 的
// renderFilterToken（TokenNamingContext + Token + endContent 分支）

/**
 * @file PowerSearchTokenChip.vue
 * @input labelText / valueText / fullText / 交互开关 / size / 图标
 * @output 一个过滤器 token：可编辑（点击开编辑器、× 移除）或纯展示
 * @position PowerSearch 内部组件（不公开导出）。
 *
 * 官方组合（2026-11-27 收尾恢复，原内联副本已删除）：
 * - `TokenNamingContext` 以 token 全文（label + value）命名 action/remove
 *   按钮；共享 `components/Token/Token.vue` 消费该 context——内层 button 的
 *   `aria-label`（无 aria-labelledby 时）与 remove 按钮的
 *   `t('@astryx.token.remove', {label})` 都读它；
 * - 交互 token：`onClick`（stopPropagation 后进入编辑）+ `onRemove` +
 *   `onMouseDown` preventDefault（挡住 Tokenizer 的 input-focus 重定向，Tab
 *   进入不受影响）+ 编辑器 token 的 `aria-haspopup="dialog"` /
 *   `aria-expanded`；
 * - 非交互 token（read-only / disabled / sheet 触发器展示态）：同一颗 Token
 *   不带交互 props，由 Token 自己落到纯展示分支。
 */

import {computed, provide, type VNode} from 'vue';
import {Token} from '../Token';
import {TokenNamingContext} from '../Token/TokenNamingContext';
import type {PowerSearchSize} from './PowerSearch.types';

defineOptions({name: 'PowerSearchTokenChip'});

const props = withDefaults(
  defineProps<{
    labelText: string;
    valueText?: string | null;
    fullText: string;
    size?: PowerSearchSize;
    isInteractive?: boolean;
    isExpanded?: boolean;
    hasEditor?: boolean;
    isDisabled?: boolean;
    icon?: VNode | string | null;
  }>(),
  {
    valueText: null,
    size: 'md',
    isInteractive: false,
    isExpanded: false,
    hasEditor: true,
    isDisabled: false,
    icon: undefined,
  },
);

const emit = defineEmits<{
  (e: 'click'): void;
  (e: 'remove'): void;
}>();

// 官方 `<TokenNamingContext value={{actionName: fullText, removeName: fullText}}>`：
// chip 自身就是逐 token 的 provider（每个 chip 一颗 token）；getter 保持响应。
provide(TokenNamingContext, {
  get actionName() {
    return props.fullText;
  },
  get removeName() {
    return props.fullText;
  },
});

const hasValue = computed(
  () => props.valueText != null && props.valueText !== '',
);

// 官方 `editorProps`：点击会打开编辑器（非 one-tap）的 token 声明它打开一个
// dialog 及其展开状态。aria-expanded 以字符串输出（Vue 对 false 会移除属性，
// 官方 React 序列化为 "false"）。
const editorAttrs = computed(() =>
  props.isInteractive && props.hasEditor
    ? {
        'aria-haspopup': 'dialog',
        'aria-expanded': props.isExpanded ? 'true' : 'false',
      }
    : {},
);

// 官方：`onClick` 先 stopPropagation 再进入编辑（tokenizer 的点击不穿透）。
const clickHandler = computed(() =>
  props.isInteractive
    ? (event: MouseEvent) => {
        event.stopPropagation();
        emit('click');
      }
    : undefined,
);

// 官方 `onRemove`：tokenizer 的移除回调；Token 的 remove 按钮自身
// stopPropagation。
const removeHandler = computed(() =>
  props.isInteractive ? () => emit('remove') : undefined,
);

// 官方 `onMouseDown`：挡住 Tokenizer 的 input-focus 重定向；作为 attr 透传到
// Token 根元素（Token 不声明该 prop，rest attrs 落到根 span）。
const mouseDownHandler = computed(() =>
  props.isInteractive
    ? (event: MouseEvent) => {
        event.preventDefault();
      }
    : undefined,
);
</script>
