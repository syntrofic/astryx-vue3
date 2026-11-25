<template>
  <div ref="rootEl" v-bind="rootProps" :data-testid="getDataTestId(props)">
    <div v-if="hasTitle" class="astryx-metadata-list__title">
      <slot name="title">
        <NodeContent :node="title" />
      </slot>
    </div>
    <dl :id="contentID" :class="dlClass" v-bind="dlAttrs">
      <template v-if="isSliced">
        <NodeContent
          v-for="(child, index) in visibleChildren"
          :key="index"
          :node="child" />
      </template>
      <slot v-else />
    </dl>
    <button
      v-if="isExceedMax"
      type="button"
      class="astryx-metadata-list__toggle"
      :aria-controls="contentID"
      :aria-expanded="isShowAll"
      @click="toggleShowAll">
      {{ isShowAll ? showLessText : showMoreText }}
    </button>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MetadataList/MetadataList.tsx（341 行）

/**
 * @file MetadataList.vue
 * @input props: columns / label / maxNumOfItems / orientation / title / xstyle；
 *   slots: default（MetadataListItem 列表）、title（可选的任意节点标题）
 * @output 语义化 `<dl>` 容器：稳定类 `.astryx-metadata-list` +
 *   `data-columns` / `data-orientation` 反射；列/标签位置决定 `<dl>` 的布局类；
 *   固定列数或自定义 label 宽度走「内联 CSS 变量 + 类规则」（ADR-4）；超过
 *   `maxNumOfItems` 时渲染「Show more / Show less」折叠按钮。
 * @position MetadataList/MetadataListItem 的父容器与上下文提供者。
 *
 * DOM（官方 SSR 逐节点核对）：
 * ```html
 * <div class="astryx-metadata-list" data-columns="single" data-orientation="vertical">
 *   <div class="…title…">title</div>?
 *   <dl id="…" class="…">…children…</dl>
 *   <button type="button" aria-controls="…" aria-expanded="false">Show more</button>?
 * </div>
 * ```
 *
 * 已登记偏差（docs/parity/MetadataList.md）：
 * - `title`/`children` 官方 ReactNode → Vue prop + 插槽；文本渲染结果一致。
 * - show more/less 文案走共享 i18n（英文兜底与官方目录逐字一致）。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {computed, useAttrs, useSlots, useId, useTemplateRef, ref} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle, type ClassInput} from '../../utils';
import {
  NodeContent,
  collectChildren,
  isRenderable,
} from './MetadataList.render';
import {
  provideMetadataList,
  useResolvedMetadataListContext,
} from './MetadataList.context';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/MetadataList/MetadataList.generated';
import type {MetadataListProps} from './MetadataList.types';

defineOptions({name: 'MetadataList', inheritAttrs: false});

const props = withDefaults(defineProps<MetadataListProps>(), {
  columns: 'single',
  orientation: 'vertical',
});

const attrs = useAttrs();
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});
const slots = useSlots();

// ---------------------------------------------------------------------------
// i18n（官方 `t('@astryx.metadataList.showMore' / 'showLess')`；英文兜底由
// generated-english/MetadataList 注册）
// ---------------------------------------------------------------------------
registerEnglishFallback(english);
const t = useComponentTranslator();
const showMoreText = computed(() => t('@astryx.metadataList.showMore'));
const showLessText = computed(() => t('@astryx.metadataList.showLess'));

// ---------------------------------------------------------------------------
// id（官方 useId() 顺序：contentId）
// ---------------------------------------------------------------------------
const contentID = useId();

// ---------------------------------------------------------------------------
// 布局判定（官方 isMultiColumn / labelConfig / getGridStyle / getGridTemplateColumns）
// ---------------------------------------------------------------------------
const isHorizontal = computed(() => props.orientation === 'horizontal');
const isMultiColumn = computed(
  () =>
    props.columns === 'multi' ||
    (typeof props.columns === 'number' && props.columns > 1),
);
const defaultLabelPosition = computed<'start' | 'top'>(() =>
  isMultiColumn.value ? 'top' : 'start',
);
const labelConfig = computed(() => ({
  ...props.label,
  position: props.label?.position ?? defaultLabelPosition.value,
}));

const context = useResolvedMetadataListContext({
  label: () => props.label,
  defaultPosition: () => defaultLabelPosition.value,
  orientation: () => props.orientation,
});
provideMetadataList(context);

/** 官方 getGridStyle：字段顺序与官方一致，后者覆盖前者。 */
const gridStyleClass = computed(() => {
  if (isHorizontal.value) return 'astryx-metadata-list__dl--horizontal';
  const isStacked = labelConfig.value.position === 'top';
  if (isStacked) {
    return props.columns === 'single' || props.columns === 1
      ? 'astryx-metadata-list__dl--stacked-single'
      : 'astryx-metadata-list__dl--stacked-multi';
  }
  if (props.columns === 'single' || props.columns === 1) {
    return 'astryx-metadata-list__dl--single';
  }
  return 'astryx-metadata-list__dl--multi';
});

/** 官方 getGridTemplateColumns：固定列数 / 自定义 label 宽度的运行时值。 */
const gridTemplateColumns = computed<string | null>(() => {
  if (isHorizontal.value) return null;
  const isStacked = labelConfig.value.position === 'top';
  if (typeof props.columns === 'number' && props.columns > 1) {
    return isStacked
      ? `repeat(${props.columns}, 1fr)`
      : `repeat(${props.columns}, auto minmax(0, 1fr))`;
  }
  if (!isStacked && props.label?.width != null) {
    const width =
      typeof props.label.width === 'number'
        ? `${props.label.width}px`
        : props.label.width;
    return `${width} minmax(0, 1fr)`;
  }
  return null;
});

const dlClass = computed(() =>
  cx(
    'astryx-metadata-list__dl',
    gridStyleClass.value,
    gridTemplateColumns.value != null &&
      'astryx-metadata-list__dl--template',
  ),
);

const dlAttrs = computed<Record<string, unknown>>(() =>
  gridTemplateColumns.value == null
    ? {}
    : {
        style: {
          '--astryx-metadata-list-grid-template-columns':
            String(gridTemplateColumns.value),
        } as CSSProperties,
      },
);

// ---------------------------------------------------------------------------
// 折叠（官方 useState(isShowAll) + Children.toArray 切片）
// ---------------------------------------------------------------------------
const isShowAll = ref(false);

/** 插槽子节点（官方 Children.toArray）；在 render 阶段读取以保留依赖追踪。 */
const children = computed(() =>
  collectChildren(slots.default?.()),
);
const effectiveMax = computed(() =>
  isHorizontal.value ? undefined : props.maxNumOfItems,
);
const isExceedMax = computed(
  () =>
    effectiveMax.value != null && children.value.length > effectiveMax.value,
);
const isSliced = computed(() => isExceedMax.value && !isShowAll.value);
const visibleChildren = computed(() =>
  isSliced.value
    ? children.value.slice(0, effectiveMax.value as number)
    : children.value,
);

function toggleShowAll(): void {
  isShowAll.value = !isShowAll.value;
}

// ---------------------------------------------------------------------------
// 标题（官方 isRenderable(title) ? <div>{title}</div> : null）
// ---------------------------------------------------------------------------
const hasTitle = computed(
  () => slots.title != null || isRenderable(props.title),
);

// ---------------------------------------------------------------------------
// 根元素属性（官方 mergeProps(themeProps, stylex.props(root, xstyle), className, style)）
// ---------------------------------------------------------------------------
const rootProps = computed<Record<string, unknown>>(() => {
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const {class: themeClass, ...themeData} = themeProps('metadata-list', {
    columns: String(props.columns),
    orientation: props.orientation,
  });
  const style = toStyle(
    props.xstyle,
    normalizeConsumerStyle(consumerStyle),
  );
  return {
    ...themeData,
    ...rest,
    class: cx(themeClass, props.className, consumerClass as ClassInput),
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
</script>

<style>
@layer astryx-base {
  /* 官方 styles.root */
  .astryx-metadata-list {
    display: flex;
    flex-direction: column;
  }

  /* 官方 styles.title */
  .astryx-metadata-list__title {
    margin-bottom: var(--spacing-3);
  }

  /* 官方 styles.dl（dl reset） */
  .astryx-metadata-list__dl {
    margin: 0;
    padding: 0;
  }

  /* 官方 styles.gridSingle */
  .astryx-metadata-list__dl--single {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--spacing-2) var(--spacing-4);
    align-items: baseline;
  }

  /* 官方 styles.gridMulti */
  .astryx-metadata-list__dl--multi {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: var(--spacing-4);
  }

  /* 官方 styles.gridStackedSingle */
  .astryx-metadata-list__dl--stacked-single {
    display: grid;
    grid-template-columns: 1fr;
    gap: var(--spacing-3);
  }

  /* 官方 styles.gridStackedMulti */
  .astryx-metadata-list__dl--stacked-multi {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: var(--spacing-4);
  }

  /* 官方 styles.horizontal */
  .astryx-metadata-list__dl--horizontal {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: var(--spacing-4);
  }

  /* 官方 dynamicStyles.gridTemplate（StyleX 动态样式 → 类 + 内联变量，ADR-4） */
  .astryx-metadata-list__dl--template {
    grid-template-columns: var(--astryx-metadata-list-grid-template-columns);
  }

  /* 官方 styles.toggleButton */
  .astryx-metadata-list__toggle {
    appearance: none;
    background-color: transparent;
    border-width: 0;
    border-style: none;
    padding: var(--spacing-2) 0;
    cursor: pointer;
    color: var(--color-text-accent);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-weight: var(--font-weight-medium);
    font-family: inherit;
    text-align: start;
    align-self: flex-start;
  }

  /* 官方 toggleButton 的 cursor 条件值 */
  .astryx-metadata-list__toggle:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
}
</style>
