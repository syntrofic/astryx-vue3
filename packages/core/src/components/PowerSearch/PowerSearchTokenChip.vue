<template>
  <!--
    单个 token 本体；外层 `<span>` 槽由 PowerSearch.vue 提供（官方 Tokenizer 的
    token 槽结构）。
  -->
  <span
    v-if="isInteractive"
      data-astryx-pressable=""
      class="astryx-token astryx-token--interactive"
      data-color="default"
      :data-size="size">
      <Rendered v-if="icon != null" :content="icon" />
      <button
        type="button"
        :aria-label="fullText"
        :aria-haspopup="hasEditor ? 'dialog' : undefined"
        :aria-expanded="hasEditor ? (isExpanded ? 'true' : 'false') : undefined"
        data-astryx-focus-owner=""
        class="astryx-token__control"
        @mousedown.prevent
        @click.stop="emit('click')">
        <span dir="ltr" class="astryx-token__label">{{ labelText }}</span>
      </button>
    <span v-if="hasValue" class="astryx-power-search__token-value">{{
      valueText
    }}</span>
    <button
      type="button"
      :aria-label="`Remove ${fullText}`"
      data-astryx-token-remove=""
      class="astryx-token__remove"
      @click.stop="emit('remove')">
      <Icon icon="close" size="xsm" color="inherit" />
    </button>
  </span>

  <!--
    非交互 token（read-only / disabled / 展示态）：复用 Token 组件的官方 DOM
    （`<span class="astryx-token">` + 可选 endContent + 可选 disabled）。
  -->
  <Token
    v-else
    :label="labelText"
    :size="size"
    :is-disabled="isDisabled"
    :icon="icon">
    <template v-if="hasValue" #end>
      <span class="astryx-power-search__token-value">{{ valueText }}</span>
    </template>
  </Token>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/PowerSearch.tsx 的
// renderFilterToken（Token + TokenNamingContext + endContent 分支）
//         + src/Token/Token.tsx 的相关 DOM 契约

/**
 * @file PowerSearchTokenChip.vue
 * @input labelText / valueText / fullText / 交互开关 / size / 图标
 * @output 一个过滤器 token：可编辑（点击开编辑器、× 移除）或纯展示
 * @position PowerSearch 内部组件（不公开导出）。
 *
 * 为什么交互分支不用 Token 组件：
 * - 官方通过 `TokenNamingContext` 把 action/remove 按钮的 aria-label 设为
 *   token 全文（"Status: is Open" / "Remove Status: is Open"），并把
 *   `aria-haspopup/aria-expanded` 透传到内部 button；Vue Token 组件尚未移植
 *   naming context 与 button 级 aria 透传。此处按官方 Token 的 DOM 契约
 *   内联渲染交互分支（稳定类 `astryx-token` 与内部 BEM 类逐条照抄），
 *   由 Token 组件的全局样式提供外观；只用于 PowerSearch 目录内部。
 * - 非交互分支行为与官方一致，直接用 Token 组件（DOM 与官方一致）。
 *
 * TEMP-PENDING：Token 组件补齐 naming context / button aria 透传后，交互分支
 * 改为 `<Token>`（登记 docs/parity/PowerSearch.md）。
 */

import {
  computed,
  defineComponent,
  h,
  isVNode,
  type Component,
  type VNode,
} from 'vue';
import {Icon} from '../Icon';
import {Token} from '../Token';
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

const hasValue = computed(
  () => props.valueText != null && props.valueText !== '',
);

function toVNodeContent(value: unknown): VNode | null {
  if (value == null || typeof value === 'boolean') return null;
  if (isVNode(value)) return value as VNode;
  if (typeof value === 'string' || typeof value === 'number') {
    return h('span', null, String(value));
  }
  if (typeof value === 'function' || typeof value === 'object') {
    return h(value as Component);
  }
  return null;
}

/** 内容型 icon（官方 ReactNode）→ 渲染为节点。 */
const Rendered = defineComponent({
  name: 'PowerSearchTokenIcon',
  props: {content: {type: null, default: null}},
  setup(componentProps) {
    return () => toVNodeContent((componentProps as {content: unknown}).content);
  },
});
</script>

