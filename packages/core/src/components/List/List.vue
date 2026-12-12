<template>
  <div
    v-if="hasHeader"
    :class="wrapperClass"
    v-bind="wrapperAttrs">
    <div :id="headerId" class="astryx-list__header">
      <slot name="header"><RenderContent :content="header" /></slot>
    </div>
    <component :is="listTag" :ref="setListEl" v-bind="listAttrs" :class="listClass" @focusout="reorder.onFocusOut">
      <slot />
    </component>
  </div>
  <component v-else :is="listTag" :ref="setListEl" v-bind="listAttrs" :class="listClass" @focusout="reorder.onFocusOut">
    <slot />
  </component>
  <ListReorderHint :reorder="reorder" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/List/List.tsx（514 行）+ ListContext.tsx

/**
 * @file List.vue
 * @input props: children（默认插槽）/ density / hasDividers / animatedLayout /
 *   reorderable / edge / edgeCompensation / header / listStyle / start /
 *   xstyle / className / style / data-testid
 * @output 语义 `<ul>`（`listStyle="none"` 等）或 `<ol>`（`decimal`）；有 header 时
 *   外层 `<div>` 包裹 header + 列表，并通过 aria-labelledby 关联。
 * @position List 家族核心实现；ListItem 通过 ListContext 读取 density /
 *   hasDividers / edge / listStyle。
 *
 * 行为逐条对齐官方：
 * - `edge` 优先于已废弃的 `edgeCompensation`（`inline` → `outset`）；
 * - `listStyle="decimal"` 渲染 `<ol>`，`start != null && start !== 1` 时才写
 *   `start` 属性，并用动态 counter-reset（内联 CSS 变量，镜像 StyleX 动态样式）；
 * - 始终 `role="list"`（Safari/VoiceOver 对 `list-style: none` 会丢列表语义）；
 * - `edge="bleed"` 且无 header 时列表元素写 `data-container-corner`；有 header 时
 *   由外层包裹元素写（镜像官方 DOM）。
 *
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {computed, Fragment, h, inject, provide, shallowReactive, shallowRef, useAttrs, useId, useSlots,
  type FunctionalComponent, type VNodeArrayChildren} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import type {CSSProperties} from 'vue';
import ListReorderHint from './ListReorderHint.vue';
import {ListContext, ListStaticContext} from './ListContext';
import {useListLayoutMotion} from './useListLayoutMotion';
import {useListReorder} from './useListReorder';
import './listReorder.css';
import type {ListEdge, ListProps} from './List.types';

defineOptions({name: 'AstryxList', inheritAttrs: false});

const props = withDefaults(defineProps<ListProps>(), {
  density: 'balanced',
  hasDividers: false,
  animatedLayout: undefined,
  reorderable: undefined,
  edge: undefined,
  edgeCompensation: undefined,
  header: undefined,
  listStyle: 'none',
  start: undefined,
  xstyle: undefined,
});

const slots = useSlots();
const attrs = useAttrs();
const headerId = useId();
const listEl = shallowRef<HTMLUListElement | HTMLOListElement | null>(null);
const staticMark = inject(ListStaticContext, null);
const parentList = inject(ListContext, null);
const isStatic = computed(() => staticMark != null && parentList?.staticMark !== staticMark);
const reorder = useListReorder(listEl, () => props.reorderable, `${headerId}h`);
// 官方 measureUnlessReordering：拖拽或重排模式移动的提交由重排自己移动行，
// 布局更新对它们什么都不测量（List.tsx L368-L372 的 reorderSession.ownsCommit）。
useListLayoutMotion(listEl, () => props.animatedLayout, () => reorder.ownsCommit());

// ---------------------------------------------------------------------------
// edge / 渲染标签（官方 L379-L394）
// ---------------------------------------------------------------------------
const edge = computed<ListEdge>(
  () => props.edge ?? (props.edgeCompensation === 'inline' ? 'outset' : 'padded'),
);
const reachesContainerPadding = computed(
  () => edge.value === 'outset' || edge.value === 'bleed',
);
const isOrdered = computed(() => props.listStyle === 'decimal');
const listTag = computed(() => (isOrdered.value ? 'ol' : 'ul'));
const hasHeader = computed(() => slots.header != null || props.header != null);

// 官方 `header: ReactNode` → Vue 内容值（prop 与 #header 插槽并存）。
const RenderContent: FunctionalComponent<{content?: unknown}> = (
  contentProps,
) => h(Fragment, null, [contentProps.content] as VNodeArrayChildren);
const hasDividers = computed(() => props.hasDividers);
const density = computed(() => props.density);

// ---------------------------------------------------------------------------
// 官方动态样式 counterStart（ADR-4：类规则 + 内联变量）
// ---------------------------------------------------------------------------
const counterStyle = computed<CSSProperties | undefined>(() =>
  props.listStyle !== 'none' && props.start != null && props.start !== 1
    ? ({
        '--astryx-list-counter': `astryx-list ${props.start - 1}`,
      } as CSSProperties)
    : undefined,
);
const showCounter = computed(
  () => props.listStyle !== 'none' && !counterStyle.value,
);

// ---------------------------------------------------------------------------
// ListContext（官方 contextValue）
// ---------------------------------------------------------------------------
provide(
  ListContext,
  shallowReactive({
    get density() { return props.density; },
    get hasDividers() { return props.hasDividers; },
    get edge() { return edge.value; },
    get listStyle() { return props.listStyle; },
    get animatedLayout() { return props.animatedLayout; },
    reorder,
    staticMark,
  }),
);

// ---------------------------------------------------------------------------
// 根元素属性 / 类
// ---------------------------------------------------------------------------
const themedData = computed(() =>
  themeProps('list', {density: props.density, listStyle: props.listStyle}),
);

const callerAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    ...rest
  } = attrs as Record<string, unknown> & {class?: unknown; style?: unknown};
  return rest;
});
const callerClass = computed(() => (attrs.class as string | undefined) ?? undefined);

const listAttrs = computed(() => {
  // 官方 `{...props}` 最先展开，随后的契约属性（data-testid / aria-labelledby /
  // start / role / data-container-corner / theme data-* / class / style）一律获胜。
  const out: Record<string, unknown> = {...callerAttrs.value};
  out['data-testid'] = getDataTestId(props);
  if (hasHeader.value) out['aria-labelledby'] = headerId;
  // 官方只对有序列表写 start；无序列表不写。
  if (isOrdered.value && props.start != null && props.start !== 1) {
    out['start'] = props.start;
  }
  out['role'] = 'list';
  if (edge.value === 'bleed' && !hasHeader.value) out['data-container-corner'] = '';
  const {class: _themedClass, ...themedAttrs} = themedData.value;
  Object.assign(out, themedAttrs);
  const style = listStyleValue.value;
  if (style != null) out['style'] = style;
  return out;
});

// Only an adaptive grip that can hang outside the row needs a gutter.
const reorderGutter = computed(() => {
  const handle = reorder.handle.value;
  if (handle?.revealBehavior !== 'adaptive' || edge.value === 'bleed' || edge.value === 'outset') return null;
  if (handle.placement === 'start' && props.listStyle !== 'none') return null;
  return handle.placement === 'start' ? 'astryx-list--grip-start' : 'astryx-list--grip-end';
});

/** 官方 stylex.props 参数顺序：list → noInlineClip/… → numberColumns → …xstyle。 */
const listClass = computed(() =>
  cx(
    themedData.value.class,
    props.listStyle === 'decimal' && 'astryx-list--number-columns',
    props.listStyle !== 'none' && showCounter.value && 'astryx-list--counter',
    counterStyle.value != null && 'astryx-list--counter-start',
    hasDividers.value && 'astryx-list--dividers',
    reachesContainerPadding.value && 'astryx-list--reaches-container',
    edge.value === 'bleed' && !hasHeader.value && 'astryx-list--bleed',
    props.animatedLayout != null && 'astryx-list--animated',
    reorder.handle.value && 'astryx-list--grips',
    reorder.handle.value && edge.value === 'bleed' && 'astryx-list--grip-bleed',
    reorderGutter.value,
    reorderGutter.value && edge.value === 'flush' && 'astryx-list--grip-flush',
    isStatic.value && 'astryx-list--static',
    props.className,
    callerClass.value,
  ),
);

const listStyleValue = computed(() =>
  toStyle(counterStyle.value, props.xstyle, attrs.style as XStyle),
);

const wrapperClass = computed(() =>
  cx(
    'astryx-list__wrapper',
    edge.value === 'bleed' && hasHeader.value && 'astryx-list__wrapper--bleed-corners',
  ),
);
const wrapperAttrs = computed<Record<string, unknown>>(() =>
  edge.value === 'bleed' && hasHeader.value ? {'data-container-corner': ''} : {},
);

// ---------------------------------------------------------------------------
// ref 转发（官方 ref → ul/ol）
// ---------------------------------------------------------------------------
function setListEl(el: unknown): void {
  if (el instanceof HTMLElement) {
    listEl.value = el as HTMLUListElement | HTMLOListElement;
    return;
  }
  if (el != null && typeof el === 'object' && '$el' in el) {
    const inner = (el as {$el?: unknown}).$el;
    listEl.value =
      inner instanceof HTMLElement ? (inner as HTMLUListElement | HTMLOListElement) : null;
    return;
  }
  listEl.value = null;
}
defineExpose({el: listEl});
</script>

<style>
@layer astryx-base {
  /* List.styles.root：有 header 时的外层包裹。 */
  .astryx-list__wrapper {
    display: flex;
    flex-direction: column;
  }

  /* List.styles.list：列表本体。 */
  .astryx-list {
    margin: 0;
    padding-inline-start: 0;
    list-style-type: none;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    /* 官方 `overflowInline: 'clip'`，StyleX 编译为 overflow-x。 */
    overflow-x: clip;
    /* 官方在 @media (pointer: coarse) 下隔离；此处以媒体查询表达。 */
  }

  @media (pointer: coarse) {
    .astryx-list {
      isolation: isolate;
    }
  }

  /* noInlineClip：静态列表允许焦点环和计数器越出 inline 边缘。 */
  .astryx-list--static {
    overflow-x: visible;
  }

  /* animatedIsolation：animatedLayout 存在时对所有指针隔离。 */
  .astryx-list--animated {
    isolation: isolate;
  }

  /* List.styles.numberColumns：有序列表的共享 marker 列。 */
  .astryx-list--number-columns {
    display: flex;
    grid-template-columns: max-content minmax(0, 1fr);
    column-gap: var(--spacing-2);
  }

  @supports (grid-template-columns: subgrid) {
    .astryx-list--number-columns {
      display: grid;
    }
  }

  /* reachesContainerPadding：outset / bleed 时列表先到达容器内边距边。 */
  .astryx-list--reaches-container {
    margin-inline-start: calc(-1 * var(--container-padding-inline-start, 0px));
    margin-inline-end: calc(-1 * var(--container-padding-inline-end, 0px));
    width: calc(100% + var(--container-padding-inline-start, 0px) + var(--container-padding-inline-end, 0px));
  }

  /* bleedCorners：bleed 且无 header 时，列表作为容器子元素读取容器圆角。 */
  .astryx-list--bleed {
    --_list-corner-start-start: 0px;
    --_list-corner-start-end: 0px;
    --_list-corner-end-start: 0px;
    --_list-corner-end-end: 0px;
  }

  .astryx-list--bleed:first-child {
    --_list-corner-start-start: max(
      0px,
      var(--container-corner-start-start, 0px) -
        var(--container-padding-block-start, 0px)
    );
    --_list-corner-start-end: max(
      0px,
      var(--container-corner-start-end, 0px) -
        var(--container-padding-block-start, 0px)
    );
  }

  .astryx-list--bleed:last-child {
    --_list-corner-end-start: max(
      0px,
      var(--container-corner-end-start, 0px) -
        var(--container-padding-block-end, 0px)
    );
    --_list-corner-end-end: max(
      0px,
      var(--container-corner-end-end, 0px) -
        var(--container-padding-block-end, 0px)
    );
  }

  /* bleedCornersBelowHeader：有 header 时由包裹元素作为容器子元素读取圆角。 */
  .astryx-list__wrapper--bleed-corners {
    --_list-corner-start-start: 0px;
    --_list-corner-start-end: 0px;
    --_list-corner-end-start: 0px;
    --_list-corner-end-end: 0px;
  }

  .astryx-list__wrapper--bleed-corners:last-child {
    --_list-corner-end-start: max(
      0px,
      var(--container-corner-end-start, 0px) -
        var(--container-padding-block-end, 0px)
    );
    --_list-corner-end-end: max(
      0px,
      var(--container-corner-end-end, 0px) -
        var(--container-padding-block-end, 0px)
    );
  }

  /* withDividers：行间距交给行上的分隔线。 */
  .astryx-list--dividers {
    row-gap: 0;
  }

  /* withCounter / dynamicStyles.counterStart：CSS 计数器起点。 */
  .astryx-list--counter {
    counter-reset: astryx-list;
  }

  .astryx-list--counter-start {
    counter-reset: var(--astryx-list-counter);
  }

  /* header。 */
  .astryx-list__header {
    margin-bottom: var(--spacing-2);
  }
}
</style>
