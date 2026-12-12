<template>
  <span ref="rootEl" v-bind="rootProps()">
    <slot name="icon"><BadgeNode :content="icon" /></slot>
    <span class="astryx-badge__label" :class="{'astryx-text__page-align': labelDir != null}" :dir="labelDir">
      <slot><BadgeNode :content="label" /></slot>
    </span>
  </span>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Badge/Badge.tsx（396 行）+ index.ts

/**
 * @file Badge.vue
 * @input props：variant / label / icon / xstyle / style / data-testid，
 *   以及官方 BaseProps 允许的其余属性（经 Vue attrs 透传）
 * @output 状态/分类标签：稳定类 `.astryx-badge` + `data-variant` 反射、
 *   `title`（字符串/数字标签，全文可达）、标签 `dir="ltr"`（无强 RTL 字符时）
 * @position 核心实现；被业务与其它组件消费
 *
 * DOM 契约（官方 SSR 逐字符核对）：
 * `<span class="astryx-badge" data-variant="…" title="…"><icon?/><span dir="ltr?" class="astryx-badge__label" :class="{'astryx-text__page-align': labelDir != null}">label</span></span>`
 *
 * 样式契约（docs/02 §3 / ADR-1/4）：
 * - `themeProps('badge', {variant})` → class + `data-variant`（**始终输出**，
 *   官方主题 `theme.css` 依赖 `.astryx-badge[data-variant="…"]` 覆写）；
 * - 14 个内置变体逐项照抄官方 `variants` 的 backgroundColor / color；
 *   语义变体（info/success/warning/error）额外带 forced-colors 轮廓边界；
 * - 有标签时根元素加 `min-height: 1lh`（官方 `styles.grows`），用内部修饰类承载。
 */

import {cutTextDirection} from '../../utils/textDirection';
import {computed, defineComponent, h, isVNode, normalizeStyle, useAttrs, useSlots, useTemplateRef,
  type Component, type StyleValue, type VNodeChild} from 'vue';
import {useElementRef} from '../../composables/useMergedRefs';
import {cx, themeProps} from '../../utils';
import {isRenderableValue} from '../../utils/isRenderable';
import type {ClassInput} from '../../utils';
import type {BadgeProps} from './Badge.types';

defineOptions({name: 'Badge', inheritAttrs: false});

const props = withDefaults(defineProps<BadgeProps>(), {
  variant: 'neutral',
});

const attrs = useAttrs();
const slots = useSlots();

const rootEl = useTemplateRef<HTMLSpanElement>('rootEl');
defineExpose({el: rootEl});
useElementRef(() => rootEl.value, () => props.elementRef);

const BadgeNode = defineComponent({
  props: {content: {type: null}},
  setup: props => () => {
    const content = props.content;
    if (typeof content === 'function' ||
      (content != null && typeof content === 'object' && !Array.isArray(content) && !isVNode(content))) {
      return h(content as Component);
    }
    return isRenderableValue(content) ? content as VNodeChild : null;
  },
});

/** 是否有默认插槽（富标签）。有插槽时官方不存在对应 prop，故不写 title / dir。 */
const hasLabelSlot = computed(() => slots.default != null);

/** 官方 `hasLabel = isRenderable(label)`：渲染空标签时不撑高元素。 */
const hasLabel = computed(() =>
  hasLabelSlot.value ? true : isRenderableValue(props.label),
);

/** 官方 `labelTitle`：只对字符串（非空）/ 数字标签设置根元素 `title`。 */
function resolveLabelTitle(): string | undefined {
  if (hasLabelSlot.value) return undefined;
  const label = props.label;
  if (typeof label === 'number') return String(label);
  if (typeof label === 'string' && label.length > 0) return label;
  return undefined;
}

/** 官方 `cutTextDirection(label)` 的结果；富节点（插槽）不设置。 */
const labelDir = computed(() => {
  if (hasLabelSlot.value) return undefined;
  const label = props.label;
  if (typeof label !== 'string' && typeof label !== 'number') return undefined;
  return cutTextDirection(label);
});

/**
 * 根元素属性：稳定类名 + `data-variant`（`themeProps('badge', {variant})`）+
 * 条件修饰类 + 条件 title + 条件内联样式（xstyle；调用方 `style` 由 Vue attrs
 * 在根元素上合并，顺序与官方 `mergeProps(…, xstyle, className, style)` 一致）。
 *
 * 用对象整体 v-bind（而不是逐属性绑定），这样 `title` / `style` 不存在时
 * 完全不输出属性（Vue 对 `:style="undefined"` 会渲染空的 `style=""`）。
 */
function rootProps(): Record<string, unknown> {
  const {class: themeClass, ...themeData} = themeProps('badge', {variant: props.variant});
  const {class: consumerClass, style: consumerStyle, title: consumerTitle, ...rest} = attrs;
  const style = normalizeStyle([props.xstyle, consumerStyle as StyleValue]);
  const title = 'title' in attrs ? consumerTitle : resolveLabelTitle();
  return {
    ...themeData,
    ...rest,
    class: cx(
      themeClass,
      hasLabel.value && 'astryx-badge--has-label',
      props.className,
      consumerClass as ClassInput,
    ),
    ...(title !== undefined ? {title} : {}),
    ...(style != null && Object.keys(style).length > 0 ? {style} : {}),
  };
}
</script>

<style>
@layer astryx-base {
  /* 官方 stylex.create({base, grows, label}) —— 逐条照抄。 */
  .astryx-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-1);
    height: var(--spacing-5);
    padding-block: 0;
    padding-inline: var(--spacing-2);
    border-radius: var(--radius-full);
    font-family: inherit;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--font-weight-medium);
    white-space: nowrap;
    /* 徽章宽度跟随标签：grid 单元 / stack 交叉轴不会把它拉伸。 */
    width: fit-content;
    /* 单行 + nowrap：超宽标签必须被自己裁掉，而不是溢出容器。 */
    max-width: 100%;
    min-width: 0;
  }

  /* 官方 styles.grows：有标签时至少一行高（随文本大小增长）。 */
  .astryx-badge--has-label {
    min-height: 1lh;
  }

  /* 官方 styles.label：省略号放在标签上（元素保持 inline-flex 以保留图标居中）。 */
  .astryx-badge__label {
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
    unicode-bidi: isolate;
  }

  /* 官方 variants —— 14 个内置变体逐项照抄。 */
  .astryx-badge[data-variant='neutral'] {
    /* 在 primary/destructive Button 内，中性浅色背景对比度不足，改用按钮色对的反色。 */
    background-color: var(--_button-on-fill, var(--color-neutral));
    color: var(--_button-fill, var(--color-text-primary));
  }

  .astryx-badge[data-variant='info'] {
    background-color: var(--color-info);
    color: var(--color-on-info);
  }

  .astryx-badge[data-variant='success'] {
    background-color: var(--color-success);
    color: var(--color-on-success);
  }

  .astryx-badge[data-variant='warning'] {
    background-color: var(--color-warning);
    color: var(--color-on-warning);
  }

  .astryx-badge[data-variant='error'] {
    background-color: var(--color-error);
    color: var(--color-on-error);
  }

  .astryx-badge[data-variant='blue'] {
    background-color: var(--color-background-blue);
    color: var(--color-text-blue);
  }

  .astryx-badge[data-variant='cyan'] {
    background-color: var(--color-background-cyan);
    color: var(--color-text-cyan);
  }

  .astryx-badge[data-variant='green'] {
    background-color: var(--color-background-green);
    color: var(--color-text-green);
  }

  .astryx-badge[data-variant='orange'] {
    background-color: var(--color-background-orange);
    color: var(--color-text-orange);
  }

  .astryx-badge[data-variant='pink'] {
    background-color: var(--color-background-pink);
    color: var(--color-text-pink);
  }

  .astryx-badge[data-variant='purple'] {
    background-color: var(--color-background-purple);
    color: var(--color-text-purple);
  }

  .astryx-badge[data-variant='red'] {
    background-color: var(--color-background-red);
    color: var(--color-text-red);
  }

  .astryx-badge[data-variant='teal'] {
    background-color: var(--color-background-teal);
    color: var(--color-text-teal);
  }

  .astryx-badge[data-variant='yellow'] {
    background-color: var(--color-background-yellow);
    color: var(--color-text-yellow);
  }

  /* 语义变体在 forced-colors 下用 CanvasText 轮廓保住形状（官方逐条照抄）。 */
  @media (forced-colors: active) {
    .astryx-badge[data-variant='info'],
    .astryx-badge[data-variant='success'],
    .astryx-badge[data-variant='warning'],
    .astryx-badge[data-variant='error'] {
      outline-width: 1px;
      outline-style: solid;
      outline-color: CanvasText;
      outline-offset: -1px;
    }
  }
}
</style>
