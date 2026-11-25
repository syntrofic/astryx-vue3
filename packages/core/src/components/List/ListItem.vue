<template>
  <Item
    ref="itemRef"
    as="li"
    :class="rootClass"
    :data-astryx-item-key="itemKey == null ? undefined : String(itemKey)"
    v-bind="passthroughAttrs"
    :marker="marker"
    :start-content="startContent"
    :label="label"
    :description="description"
    :end-content="endContent"
    :align="align"
    :density="density"
    :on-click="onClick"
    :interactive-ref="interactiveRef"
    :interactive-el="interactiveEl"
    :href="href"
    :target="itemTarget"
    :rel="rel"
    :is-disabled="isDisabled"
    :is-selected="isSelected"
    :swipe="itemSwipe"
    :swipe-actions="itemSwipeActions"
    :swipe-behavior="itemSwipeBehavior"
    :xstyle="xstyle">
    <template v-if="slots.label" #label><slot name="label" /></template>
    <template v-if="slots.description" #description>
      <slot name="description" />
    </template>
    <template v-if="slots.start" #startContent><slot name="start" /></template>
    <template v-if="slots.end || (hasReorderHandle && endContent != null)" #endContent>
      <slot name="end"><component :is="endContent" v-if="endContent != null && typeof endContent === 'object'" /><template v-else>{{ endContent }}</template></slot>
      <component :is="reorderHandle" v-if="reorderHandle" />
    </template>
  </Item>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/List/ListItem.tsx（683 行）

/**
 * @file ListItem.vue
 * @input props: label / description / startContent / endContent / align /
 *   onClick / href / target / rel / isDisabled / isSelected / itemKey /
 *   interactiveEl（官方 interactiveRef 的 Vue 等价物）/ swipe / xstyle
 *   slots: label / description / start / end（内容优先，props 为 parity 简写；
 *   内部映射到 Item 的 label / description / startContent / endContent 插槽）
 * @output 组合 `Item as="li"`：`<li class="astryx-item astryx-list-item"
 *   data-density data-align …>`；在 List 内按 listStyle 绘制 marker；交互行
 *   由 Item 渲染隐形 button/anchor。ListItem 只保留 List 行语义（marker /
 *   编号共享列 / 分隔线 / 边缘 / 重排），行布局与交互全部来自 Item。
 * @position List 家族行实现。官方是 `Item` 的直接组合消费者：
 *   `<ItemListRowContext value>` + 编号行的 `<ItemMarkerColumnsContext value>`
 *   + 重排 handle 的 `<ItemTrailingContext>` / `<ItemLabelNeededContext>`
 *   通过 `../Item` 的内部上下文接缝注入。
 *
 * 行为逐条对齐官方：
 * - 行布局（start/label/description/end/trailing、align/density、截断、选中/
 *   禁用填充、焦点环、hover/按压 overlay）由 Item 承载；
 * - 交互 = onClick / href / interactiveEl（delegation）；Item 渲染隐形
 *   button/anchor、禁用拦截、delegation 表面点击代理；
 * - List 行标记（ItemListRowContext）→ 链接行在命中带/粗指针上的表面点击代理
 *   给行自己的 anchor（官方 Item 只在 ListItem 这样做）；
 * - 选中：role 允许 aria-selected 时写 aria-selected，否则回退 aria-current；
 * - 交互行展开 `data-astryx-pressable`（Item 的按压控制器）。
 *
 */

import {computed, h, inject, onBeforeUnmount, shallowRef, useAttrs, useSlots, watchEffect} from 'vue';
import type {VNode, VNodeChild} from 'vue';
import {cx, type ClassInput} from '../../utils';
import {useHitAreaWatch} from '../../composables/useTouchHitArea';
import {
  Item,
  provideItemLabelNeeded,
  provideItemListRow,
  provideItemMarkerColumns,
  provideItemTrailing,
} from '../Item';
import type {ItemSwipeActions, ItemSwipeBehavior, Swipe} from '../Item';
import {swipeWithItemKey} from '../Swipe';
import {ListContext} from './ListContext';
import {ListLayoutDetachContext} from './useListLayoutMotion';
import CheckboxInput from '../CheckboxInput/CheckboxInput.vue';
import {type ListMarker} from './ListContext';
import ListReorderHandle from './ListReorderHandle.vue';
import type {ListItemProps} from './ListItem.types';

defineOptions({name: 'AstryxListItem', inheritAttrs: false});

const props = withDefaults(defineProps<ListItemProps>(), {
  label: undefined,
  description: undefined,
  startContent: undefined,
  endContent: undefined,
  onClick: undefined,
  interactiveEl: null,
  href: undefined,
  target: undefined,
  rel: undefined,
  isDisabled: false,
  isSelected: false,
  itemKey: undefined,
  align: undefined,
  swipe: undefined,
  swipeActions: undefined,
  swipeBehavior: undefined,
  xstyle: undefined,
});

const slots = useSlots();
const attrs = useAttrs();
const ctx = inject(ListContext, null);

// ---------------------------------------------------------------------------
// 上下文默认（官方 L543-L546）
// ---------------------------------------------------------------------------
const density = computed(() => ctx?.density ?? 'balanced');
const listLevelHasDividers = computed(() => ctx?.hasDividers ?? false);
const edge = computed(() => ctx?.edge ?? 'padded');
const listStyle = computed(() => ctx?.listStyle ?? 'none');
const markerKind = computed<ListMarker | null>(() =>
  listStyle.value === 'none' ? null : ctx?.marker ?? listStyle.value,
);
const usesNumberColumns = computed(() => listStyle.value === 'decimal' && !ctx?.isOutsideNumberColumns);
/** 官方 `isTouchTarget`：可点击 / 可链接 / 委托到嵌套控件，且未禁用。 */
const isTouchTarget = computed(
  () =>
    (props.onClick != null ||
      props.href != null ||
      props.interactiveRef != null ||
      props.interactiveEl != null) &&
    !props.isDisabled,
);

// ---------------------------------------------------------------------------
// marker（官方 L558-L594）：Item 负责渲染，ListItem 只构造节点并发布身份。
// ---------------------------------------------------------------------------
function markerEl(
  tag: string,
  classValue: string,
  children?: VNodeChild,
): VNode {
  return h(tag, {class: classValue}, children as never);
}

function renderMarker(): VNode | null {
  const kind = markerKind.value;
  if (kind == null) return null;
  const task = ctx?.task;
  if (task) {
    return markerEl('span', 'astryx-list-item__task-marker', [
      h(CheckboxInput, {size: 'sm', value: task.isChecked, label: task.label, isLabelHidden: true, isReadOnly: true}),
    ]);
  }
  if (kind === 'disc' || kind === 'circle' || kind === 'square') {
    return markerEl('span', 'astryx-list-item__marker', [
      markerEl('span', `astryx-list-item__marker-${kind}`),
    ]);
  }
  // 官方 markerStyles.number 独立于 markerStyles.container：编号 marker **不带**
  // 容器类（容器类的 width / marginTop 会撑高行；官方 number 自身有
  // min-width: --spacing-4，宽度等价）。此处只保留 number 三件套。
  return markerEl(
    'span',
    cx(
      'astryx-list-item__marker-number',
      `astryx-list-item__marker-number--${kind}`,
      ctx?.hasMarkerGutter && 'astryx-list-item__marker--gutter',
    ),
  );
}

/**
 * computed 缓存同一个 VNode：Item 以身份比较 marker 与上下文（官方 L744 的
 * `columnMarker === marker`）；缓存保证 props.marker 与接缝值始终同一对象。
 */
const marker = computed<VNode | null>(renderMarker);

// ---------------------------------------------------------------------------
// Item 接缝（官方 L660-L677）：List 行标记 + 编号共享列 + trailing/label 占位。
// ---------------------------------------------------------------------------
provideItemListRow(true);
// 编号行把 marker 身份交给 Item：marker/content 两格包进 subgrid（官方 L663-L667）。
provideItemMarkerColumns(
  computed<VNodeChild>(() => (usesNumberColumns.value ? marker.value : null)),
);
const hasReorderHandle = computed(() => ctx?.reorder?.canReorder(props.itemKey) ?? false);
const reorderLabel = computed(() =>
  typeof attrs['aria-label'] === 'string' ? attrs['aria-label'] : typeof props.label === 'string' ? props.label : '',
);
const reorderHandle = computed(() => {
  if (!hasReorderHandle.value || props.itemKey == null || !ctx?.reorder) return null;
  return h(ListReorderHandle, {
    reorder: ctx.reorder,
    itemKey: props.itemKey,
    label: reorderLabel.value,
    isDisabled: props.isDisabled,
    rowAlign: slots.end || props.endContent != null ? undefined : props.align ?? 'center',
  });
});
provideItemTrailing(computed(() =>
  slots.end || props.endContent != null ? null : reorderHandle.value,
));
provideItemLabelNeeded(ctx?.reorder?.enabled.value ?? false);

// ---------------------------------------------------------------------------
// 根元素属性 / 类（List 行语义；astryx-item 部分由 Item 计算）
// ---------------------------------------------------------------------------
/** 透传调用方 attrs（class 单独合并，见 rootClass）。 */
const passthroughAttrs = computed<Record<string, unknown>>(() => {
  const {class: _class, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

const callerClass = computed<ClassInput | undefined>(
  () =>
    (attrs as Record<string, unknown>).class as ClassInput | undefined,
);

const rootClass = computed(() =>
  cx(
    'astryx-list-item',
    listLevelHasDividers.value && 'astryx-list-item--dividers',
    edge.value === 'flush' && 'astryx-list-item--edge-flush',
    edge.value === 'outset' && 'astryx-list-item--edge-outset',
    edge.value === 'bleed' && 'astryx-list-item--edge-bleed',
    usesNumberColumns.value && 'astryx-list-item--number-columns',
    listStyle.value !== 'none' && 'astryx-list-item--counter',
    isTouchTarget.value && 'astryx-list-item--hit-area',
    props.className,
    callerClass.value,
  ),
);

// ---------------------------------------------------------------------------
// 透传给 Item 的 target / swipe。官方 ListItem 把 target 直接给 Item
// （`'_blank' | '_self'`），swipe 经 `swipeWithItemKey(swipe, itemKey)` 包装后
// 交给 Item，于是每个操作拿到行的 itemKey。
// ---------------------------------------------------------------------------
const itemTarget = computed<'_blank' | '_self' | undefined>(
  () => props.target as '_blank' | '_self' | undefined,
);
const itemSwipe = computed<Swipe | undefined>(() =>
  props.swipe == null ? undefined : swipeWithItemKey(props.swipe, props.itemKey),
);
const itemSwipeActions = computed(
  () => props.swipeActions as ItemSwipeActions | undefined,
);
const itemSwipeBehavior = computed(
  () => props.swipeBehavior as ItemSwipeBehavior | undefined,
);

// ---------------------------------------------------------------------------
// ref 转发（官方 ref → <li>；Item 暴露 el）
// ---------------------------------------------------------------------------
const itemRef = shallowRef<unknown>(null);
const rootEl = computed<HTMLElement | null>(() => {
  const exposed = itemRef.value as {el?: HTMLElement | null} | null;
  return exposed?.el ?? null;
});
const captureExit = inject(ListLayoutDetachContext, null);
onBeforeUnmount(() => {
  const row = rootEl.value;
  if (row) captureExit?.(row);
});
// 官方 `hitAreaRef = useTouchHitArea(isTouchTarget)` 合并进 Item 的 ref：粗指针
// 下整行是不可见命中带（`::after`），insets 写到行根上（行根已 relative）。
useHitAreaWatch(rootEl, isTouchTarget);
watchEffect(onCleanup => {
  const element = rootEl.value;
  const key = props.itemKey;
  if (element && ctx?.reorder) {
    onCleanup(ctx.reorder.register({
      element,
      key,
      label: () => reorderLabel.value || element.textContent?.trim() || '',
      disabled: () => props.isDisabled,
    }));
  }
}, {flush: 'post'});
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ---- ListItem.styles.numberColumns：有序行向 List 的 subgrid 贡献两格 ---- */
  .astryx-list-item--number-columns {
    display: flex;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
  }

  @supports (grid-template-columns: subgrid) {
    .astryx-list-item--number-columns {
      display: grid;
    }
  }

  .astryx-list-item--number-columns-outside {
    grid-column: 1 / -1;
  }

  /* ListItem.styles.withCounter */
  .astryx-list-item--counter {
    counter-increment: astryx-list;
  }

  /* ---- 边缘处理 ---- */
  .astryx-list-item--edge-flush {
    --_item-inset-inline: 0px;
  }

  .astryx-list-item--edge-outset {
    margin-inline-start: max(var(--container-padding-inline-start, 0px) - var(--_item-inset-inline), 0px);
    margin-inline-end: max(var(--container-padding-inline-end, 0px) - var(--_item-inset-inline), 0px);
  }

  .astryx-list-item--edge-bleed {
    padding-inline-start: max(var(--container-padding-inline-start, 0px), var(--_item-inset-inline));
    padding-inline-end: max(var(--container-padding-inline-end, 0px), var(--_item-inset-inline));
    border-radius: 0;
  }

  .astryx-list-item--edge-bleed:first-child {
    border-start-start-radius: var(--_list-corner-start-start, 0px);
    border-start-end-radius: var(--_list-corner-start-end, 0px);
  }

  .astryx-list-item--edge-bleed:last-child {
    border-end-start-radius: var(--_list-corner-end-start, 0px);
    border-end-end-radius: var(--_list-corner-end-end, 0px);
  }

  /* bandRaised：触屏下行命中带抬起。 */
  @media (pointer: coarse) {
    .astryx-list-item--dividers.astryx-item--interactive::after {
      z-index: 1;
    }
    /* ---- touchHitAreaStyles.layer（官方 internal/touchHitArea.stylex.ts） ----
     * 粗指针下行的 `::after` 是不可见命中带；insets 由 useTouchHitArea 测量写
     * 到行根上。有分隔线的行在 `::after` 上声明 `--_hit-border-bottom`（官方
     * withDivider 的同一形态），带因此从边框外沿起算。 */
    .astryx-list-item--hit-area::after {
      content: '';
      position: absolute;
      inset: calc((var(--astryx-hit-inset-top, 0px) + var(--_hit-border-top, 0px)) * -1) calc((var(--astryx-hit-inset-right, 0px) + var(--_hit-border-right, 0px)) * -1) calc((var(--astryx-hit-inset-bottom, 0px) + var(--_hit-border-bottom, 0px)) * -1) calc((var(--astryx-hit-inset-left, 0px) + var(--_hit-border-left, 0px)) * -1);
      clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px));
    }
  }

  /* ---- withDivider ---- */
  .astryx-list-item--dividers {
    border-block-end-width: var(--border-width);
    border-block-end-style: solid;
    border-block-end-color: var(--color-border);
    border-radius: 0;
  }

  .astryx-list-item--dividers:last-child {
    border-block-end-width: 0;
  }

  .astryx-list-item--dividers::after {
    --_hit-border-bottom: var(--border-width);
  }

  .astryx-list-item--dividers:last-child::after {
    --_hit-border-bottom: 0px;
  }

  /* ---- markerStyles ---- */
  .astryx-list-item__marker {
    align-self: baseline;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: var(--spacing-4);
    margin-top: calc((1em * var(--text-body-leading) - 6px) / 2);
  }

  .astryx-list-item__marker-disc {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background-color: var(--color-text-primary);
  }

  .astryx-list-item__marker-circle {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    border-width: 1px;
    border-style: solid;
    border-color: var(--color-text-primary);
    background-color: transparent;
  }

  .astryx-list-item__marker-square {
    width: 6px;
    height: 6px;
    background-color: var(--color-text-primary);
  }

  .astryx-list-item__marker-number {
    align-self: baseline;
    display: flex;
    justify-content: flex-end;
    flex-shrink: 0;
    color: var(--color-text-primary);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-variant-numeric: tabular-nums;
    min-width: var(--spacing-4);
    width: auto;
    white-space: nowrap;
  }

  .astryx-list-item__marker-number--decimal::before {
    content: counter(astryx-list) '.';
    margin-inline-start: calc(-1 * var(--_item-inset-inline));
  }

  .astryx-list-item__marker-number--lower-alpha::before {
    content: counter(astryx-list, lower-alpha) '.';
    margin-inline-start: calc(-1 * var(--_item-inset-inline));
  }

  .astryx-list-item__marker-number--lower-roman::before {
    content: counter(astryx-list, lower-roman) '.';
    margin-inline-start: calc(-1 * var(--_item-inset-inline));
  }

  .astryx-list-item__marker--gutter {
    width: var(--spacing-4);
    margin-inline-start: 0;
    flex-shrink: 0;
  }

  .astryx-list-item__marker--gutter::before {
    margin-inline-start: 0;
    flex-shrink: 0;
  }

  /* taskMarkerStyles.container：task 行 checkbox 位（ListMarkerScope 内部 API
     未移植，当前由 future CheckboxInput 组合；规则保留）。 */
  .astryx-list-item__task-marker {
    align-self: flex-start;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    height: calc(1em * var(--text-body-leading));
  }

  /* ---- 重排 handle ---- */
  .astryx-list-item__reorder-handle {
    position: relative;
    align-self: center;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 28px;
    height: 28px;
    margin-block: -7px;
    margin-inline-end: calc(-1 * min(8px, var(--_item-inset-inline, 8px)));
    padding: 0;
    border-width: 0;
    border-radius: 4px;
    outline-offset: 0;
    background-color: transparent;
    color: var(--color-icon-secondary);
    forced-color-adjust: none;
    cursor: grab;
  }

  .astryx-list-item__reorder-handle:is([data-astryx-reordering] *) {
    cursor: grabbing;
  }

  .astryx-list-item__reorder-handle[aria-disabled='true'] {
    cursor: default;
  }

  .astryx-list-item__reorder-handle:focus-visible {
    outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color);
    outline-offset: calc(-1 * var(--focus-outline-width));
  }

  .astryx-list-item__reorder-handle[aria-pressed='true'] {
    background-color: var(--color-overlay-pressed);
    color: var(--color-icon-secondary);
  }

  @media (forced-colors: active) {
    .astryx-list-item__reorder-handle[aria-pressed='true'] {
      background-color: Highlight;
      color: HighlightText;
    }
  }

  .astryx-list-item__reorder-handle[aria-disabled='true'] {
    color: var(--color-icon-disabled);
  }

  @media (pointer: coarse) {
    .astryx-list-item__reorder-handle {
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
  }

  .astryx-list-item__reorder-handle::before {
    content: '';
    display: block;
    width: 20px;
    height: 2px;
    border-radius: 1px;
    background-color: currentColor;
    box-shadow: 0 -6px currentColor, 0 6px currentColor;
    forced-color-adjust: none;
    pointer-events: none;
  }

  .astryx-list-item__reorder-handle--in-row {
    margin-inline-start: auto;
  }

  .astryx-list-item__reorder-handle--in-row-start {
    align-self: flex-start;
  }

  .astryx-list-item__reorder-handle--in-row-first-line {
    align-self: flex-start;
    margin-block-start: calc((var(--text-body-leading) - 28px) / 2);
  }

  /* 重排指示线（listStyles.list 的 ::after 声明，逐条转写）。 */
  .astryx-list__reorder-line {
    content: '';
    position: absolute;
    top: 0;
    inset-inline-start: var(--astryx-reorder-line-start, 0px);
    inline-size: var(--astryx-reorder-line-size, 0px);
    block-size: 2px;
    border-radius: 1px;
    background-color: var(--color-accent);
    forced-color-adjust: none;
    translate: 0 var(--astryx-reorder-line-y, 0px);
    pointer-events: none;
    z-index: 2;
  }

  @media (forced-colors: active) {
    .astryx-list__reorder-line {
      background-color: Highlight;
    }
  }

  /* 重排 hint（listReorderEngine hintStyles）。 */
  .astryx-list__reorder-hint-button {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin: 0;
    padding: 0;
    border-width: 0;
    border-radius: 4px;
    background-color: transparent;
    color: inherit;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    cursor: pointer;
  }

  .astryx-list__reorder-hint-button:disabled {
    cursor: default;
  }

  .astryx-list__reorder-hint-done {
    padding-inline: var(--spacing-1);
  }
}
</style>
