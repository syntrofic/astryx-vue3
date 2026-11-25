<template>
  <div v-if="isStacked" ref="rootEl" v-bind="stackedRootProps">
    <dt class="astryx-metadata-list-item__stacked-label"><span v-if="hasIcon" class="astryx-metadata-list-item__icon"><slot name="icon"><NodeContent :node="icon" /></slot></span>{{ label }}</dt>
    <dd class="astryx-metadata-list-item__stacked-value"><slot /></dd>
  </div>

  <template v-else>
    <dt ref="rootEl" v-bind="labelProps"><span v-if="hasIcon" class="astryx-metadata-list-item__icon"><slot name="icon"><NodeContent :node="icon" /></slot></span>{{ label }}</dt>
    <dd
      class="astryx-metadata-list-item__value"
      :data-testid="testId ? `${testId}-value` : undefined">
      <slot />
    </dd>
  </template>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MetadataList/MetadataListItem.tsx（227 行）

/**
 * @file MetadataListItem.vue
 * @input props: label / icon / xstyle；slots: default（值）、icon（可选图标）
 * @output 单个「标签 + 值」：side-by-side 布局输出 `<dt>/<dd>` 兄弟节点，
 *   stacked 布局（label position = 'top' 或父级 orientation = horizontal）
 *   输出 `<div>` 包裹的 `<dt>/<dd>`；标签在 dt 内，值是 dd。
 * @position MetadataList 的条目；布局由父级 MetadataListContext 决定。
 *
 * DOM（官方 SSR 逐节点核对）：
 * - inline：`<dt class="astryx-metadata-list-item" data-testid="x-label">…</dt>`
 *   + `<dd data-testid="x-value">…</dd>`（无稳定类的 dd）
 * - stacked：`<div class="astryx-metadata-list-item" data-testid="x">`
 *   + `<dt>…</dt>` + `<dd>…</dd>` + `</div>`
 *
 * 已登记偏差：`icon` / `children` 官方 ReactNode → Vue prop + 插槽（文本渲染
 * 结果一致；组件/VNode 由本地 NodeContent 桥接）。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {computed, useAttrs, useSlots, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle, type ClassInput} from '../../utils';
import {NodeContent, isRenderable} from './MetadataList.render';
import {useMetadataListContext} from './MetadataList.context';
import type {MetadataListItemProps} from './MetadataListItem.types';

defineOptions({name: 'MetadataListItem', inheritAttrs: false});

const props = defineProps<MetadataListItemProps>();

const attrs = useAttrs();
const slots = useSlots();
const rootEl = useTemplateRef<HTMLElement>('rootEl');

// ---------------------------------------------------------------------------
// 布局（官方 use(MetadataListContext) + isStacked）
// ---------------------------------------------------------------------------
const ctx = useMetadataListContext();
const labelPosition = computed(
  () => ctx?.value.labelConfig.position ?? 'start',
);
const isStacked = computed(
  () =>
    labelPosition.value === 'top' ||
    ctx?.value.orientation === 'horizontal',
);

// ---------------------------------------------------------------------------
// 图标（官方 isRenderable(icon)）；Vue 增补 #icon 插槽
// ---------------------------------------------------------------------------
const hasIcon = computed(
  () => slots.icon != null || isRenderable(props.icon),
);

// ---------------------------------------------------------------------------
// 元素属性
//
// 官方 inline：mergeProps(themeProps('metadata-list-item'),
//   stylex.props(styles.label, xstyle), className, style) + {...rest} 落到 dt。
// 官方 stacked：同一 merge 落到包裹 div。
// Vue 的 class/style 走 attrs（ADR-5），因此在这里与 xstyle 合并后整体 v-bind。
// ---------------------------------------------------------------------------
const testId = computed(() => getDataTestId(props));

function elementProps(withTestId: string | undefined): Record<string, unknown> {
  const {
    class: consumerClass,
    style: consumerStyle,
    ...rest
  } = attrs;
  const {class: themeClass} = themeProps('metadata-list-item');
  const style = toStyle(props.xstyle, normalizeConsumerStyle(consumerStyle));
  return {
    ...rest,
    class: cx(
      themeClass,
      'astryx-metadata-list-item__label',
      props.className,
      consumerClass as ClassInput,
    ),
    ...(withTestId !== undefined ? {'data-testid': withTestId} : {}),
    ...(style !== undefined ? {style} : {}),
  };
}

const labelProps = computed(() =>
  elementProps(testId.value ? `${testId.value}-label` : undefined),
);

const stackedRootProps = computed<Record<string, unknown>>(() => {
  const {
    class: consumerClass,
    style: consumerStyle,
    ...rest
  } = attrs;
  const {class: themeClass} = themeProps('metadata-list-item');
  const style = toStyle(props.xstyle, normalizeConsumerStyle(consumerStyle));
  return {
    ...rest,
    class: cx(
      themeClass,
      'astryx-metadata-list-item__stacked-wrapper',
      props.className,
      consumerClass as ClassInput,
    ),
    ...(testId.value !== undefined ? {'data-testid': testId.value} : {}),
    ...(style !== undefined ? {style} : {}),
  };
});

/** 调用方 `style` 可能是字符串（模板属性）或对象；统一成对象后与 xstyle 合并。 */
function normalizeConsumerStyle(value: unknown): CSSProperties | undefined {
  if (value == null) return undefined;
  if (typeof value !== 'string') return value as CSSProperties;
  const parsed: Record<string, string> = {};
  for (const segment of value.split(';')) {
    const colon = segment.indexOf(':');
    if (colon <= 0) continue;
    const key = segment.slice(0, colon).trim();
    const declaration = segment.slice(colon + 1).trim();
    if (key && declaration) parsed[key] = declaration;
  }
  return parsed as CSSProperties;
}

/** 官方 `ref` 转发：inline 落到 dt，stacked 落到包裹 div。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 styles.label（inline 的 dt） */
  .astryx-metadata-list-item__label {
    color: var(--color-text-secondary);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-weight: var(--font-weight-medium);
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    margin: 0;
    padding: 0;
    min-height: 24px;
    word-break: break-word;
  }

  /* 官方 styles.value（inline 的 dd） */
  .astryx-metadata-list-item__value {
    color: var(--color-text-primary);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    margin: 0;
    padding: 0;
    min-height: 24px;
    overflow-wrap: break-word;
  }

  /* 官方 styles.stackedWrapper（stacked 的包裹 div） */
  .astryx-metadata-list-item__stacked-wrapper {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    min-width: 0;
  }

  /* 官方 styles.stackedLabel */
  .astryx-metadata-list-item__stacked-label {
    color: var(--color-text-secondary);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-weight: var(--font-weight-medium);
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    margin: 0;
    padding: 0;
    word-break: break-word;
  }

  /* 官方 styles.stackedValue */
  .astryx-metadata-list-item__stacked-value {
    color: var(--color-text-primary);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    margin: 0;
    padding: 0;
    overflow-wrap: break-word;
  }

  /* 官方 styles.iconWrapper */
  .astryx-metadata-list-item__icon {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    color: var(--color-text-secondary);
  }
}
</style>
