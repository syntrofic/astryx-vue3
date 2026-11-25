<template>
  <div ref="rootEl" v-bind="rootBindings()" :class="className">
    <DirectedContent />
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/InputGroup/InputGroupText.tsx（120 行）

/**
 * @file InputGroupText.vue
 * @input slots: default（文本或图标）
 * @output `<div data-astryx-input-group-item="" class="astryx-input-group-text">`；
 *   纯文本内容无 RTL 字符时，文本包在 `<span dir="ltr">` 里（unicode-bidi isolate）。
 * @position InputGroup 的前/后缀文本单元格。
 *
 * DOM 契约（与官方 SSR 逐字符一致）：
 * - 运行时属性 `data-astryx-input-group-item=""` **必须原样保留**（官方预构建 CSS
 *   用 `[data-astryx-input-group-item]` 定位组成员）；
 * - 稳定类 `astryx-input-group-text`（官方 themeProps('input-group-text')，无 data 属性）；
 * - 方向放在内层 span，不放在单元格本身：单元格的逻辑圆角/边框重叠跟随组的方向。
 */
import {Text as VueText, computed, defineComponent, h, mergeProps, useAttrs, useSlots, useTemplateRef} from 'vue';
import {useElementRef} from '../../composables/useMergedRefs';
import {themeProps, toStyle} from '../../utils';
import {inputGroupItemProps} from './groupStyles';
import {textDirectionProps} from './textDirection';
import type {InputGroupTextProps} from './InputGroup.types';

defineOptions({name: 'AstryxInputGroupText', inheritAttrs: false});

const props = withDefaults(defineProps<InputGroupTextProps>(), {});

const slots = useSlots();
const attrs = useAttrs();

const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});
useElementRef(() => rootEl.value, () => props.elementRef);

// Resolve the slot in render, so updates can change the bidi override.
const DirectedContent = defineComponent({
  setup: () => () => {
    const nodes = slots.default?.();
    const content = nodes ?? props.children;
    const node = nodes?.length === 1 ? nodes[0] : undefined;
    const plain = node?.type === VueText ? node.children : content;
    const text = typeof plain === 'string' || typeof plain === 'number' ? String(plain) : null;
    return textDirectionProps(text).dir === 'ltr' ? h('span', {dir: 'ltr'}, [content]) : content;
  },
});

/** 成员标记运行时属性 + 稳定类（单个 v-bind；Vue 不允许重复 v-bind）。 */
const rootStyle = computed(() => toStyle(props.xstyle));
function rootBindings() {
  const {style, ...rest} = attrs;
  return mergeProps(rest, inputGroupItemProps, themeProps('input-group-text'), {style: [rootStyle.value, style]});
}
</script>

<style>
@layer astryx-base {
  /* 官方 styles.text 逐条翻译（含 :first-child / :last-child 条件值）。 */
  .astryx-input-group-text {
    display: flex;
    align-items: center;
    padding-inline: var(--spacing-2);
    background-color: var(--color-background-muted);
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color: var(--color-text-secondary);
    white-space: nowrap;
    unicode-bidi: isolate;
    flex-shrink: 0;
    border-width: var(--border-width);
    border-style: solid;
    border-color: var(--color-border-emphasized);
    margin-inline-start: calc(-1 * var(--border-width));
    border-start-start-radius: 0;
    border-end-start-radius: 0;
    border-start-end-radius: 0;
    border-end-end-radius: 0;
  }

  .astryx-input-group-text:first-child {
    margin-inline-start: 0;
    border-start-start-radius: var(--radius-element);
    border-end-start-radius: var(--radius-element);
  }

  .astryx-input-group-text:last-child {
    border-start-end-radius: var(--radius-element);
    border-end-end-radius: var(--radius-element);
  }
}
</style>
