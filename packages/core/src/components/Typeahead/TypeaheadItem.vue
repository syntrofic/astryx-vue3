<template>
  <!--
    官方 TypeaheadItem DOM：
    <div class="astryx-typeahead-item" …themeProps('typeahead-item')>
      [icon]
      <div>（content）
        <span>label</span>
        [<span>description</span>]
      </div>
    </div>
  -->
  <template v-if="item.element">
    <Rendered :content="item.element" />
  </template>
  <div
    v-else
    ref="el"
    v-bind="rootBindings"
    class="astryx-typeahead-item"
    :class="[className, {'astryx-typeahead-item--disabled': isDisabled}]">
    <Rendered v-if="iconNode != null" :content="iconNode" />
    <div class="astryx-typeahead-item__content">
      <span class="astryx-typeahead-item__label">{{ item.label }}</span>
      <span v-if="description" class="astryx-typeahead-item__description">
        {{ description }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T extends SearchableItem">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Typeahead/TypeaheadItem.tsx（180 行）

/**
 * @file TypeaheadItem.vue
 * @input props: item / icon / description / isDisabled / group / xstyle
 * @output 默认搜索结果行：`themeProps('typeahead-item')` + 容器/内容/标签/描述；
 *   `item.element` 优先于默认渲染（官方同语义）。
 * @position Typeahead 家族展示组件；BaseTypeahead 默认 renderItem。
 */

import {computed, defineComponent, Fragment, h, isVNode, ref, type VNode, type VNodeChild} from 'vue';
import {themeProps, toStyle} from '../../utils';
import type {SearchableItem, TypeaheadItemProps} from './Typeahead.types';

defineOptions({name: 'AstryxTypeaheadItem', inheritAttrs: true});

const props = withDefaults(defineProps<TypeaheadItemProps<T>>(), {
  icon: undefined,
  description: undefined,
  isDisabled: false,
  group: undefined,
  xstyle: undefined,
});
const el = ref<HTMLDivElement | null>(null);
defineExpose({el});

function toVNodeContent(value: unknown): VNode | null {
  if (value == null || typeof value === 'boolean') return null;
  if (isVNode(value)) return value as VNode;
  if (Array.isArray(value)) return h(Fragment, null, value as VNodeChild[]);
  if (typeof value === 'string' || typeof value === 'number') {
    return h('span', null, String(value));
  }
  if (typeof value === 'function' || typeof value === 'object') {
    return h(value as never);
  }
  return null;
}

const Rendered = defineComponent({
  name: 'TypeaheadItemRendered',
  props: {content: {type: null, default: null}},
  setup(componentProps) {
    return () => toVNodeContent((componentProps as {content: unknown}).content);
  },
});

const iconNode = computed<VNode | null>(() =>
  props.icon == null ? null : toVNodeContent(props.icon),
);

const rootBindings = computed(() => ({
  ...themeProps('typeahead-item'),
  style: toStyle(props.xstyle),
}));
</script>

<style>
@layer astryx-base {
  /* 官方 TypeaheadItem 的 styles.container / content / label / description / disabled */
  .astryx-typeahead-item {
    min-width: 0;
    width: 100%;
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    min-height: 0;
  }
  .astryx-typeahead-item__content {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }
  .astryx-typeahead-item__label {
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .astryx-typeahead-item__description {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* 官方 `isDisabled && styles.disabled`（容器类组合，不是 data 属性反射）。 */
  .astryx-typeahead-item--disabled {
    opacity: 0.5;
  }
}
</style>
