<template>
  <th
    ref="cellEl"
    v-bind="rootAttrs"
    :scope="scope"
    :class="[rootClass, props.className, attrs.class]"
    @focusin="handleFocus"
    @focusout="handleBlur"
    @pointerdown="handlePointerDown">
    <TableContextMenu
      v-if="contextMenuActions && hasContextMenu"
      :actions="contextMenuActions">
      <HeadingContent />
    </TableContextMenu>
    <HeadingContent v-else />
    <!-- 官方 `UndescribedTooltip`（不带 aria-describedby 的同源 Tooltip）：
         键盘焦点进入被截断的表头时展示完整文本。 -->
    <CutTextTooltip
      v-if="cutText != null && cellEl"
      :anchor="cellEl"
      :content="cutText"
      @hide="cutHeading.hide" />
  </th>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/TableHeaderCell.tsx（245 行）

/**
 * @file TableHeaderCell.vue
 * @input children（默认插槽）、scope、xstyle、contextMenuActions、原生属性
 * @output `<th class="astryx-table-header-cell">`；在 Table 内反射 `data-density`
 * @position Table 子组件；表头单元格包装（密度/表头字重/分隔线感知）。
 *
 * 官方行为逐条对齐：
 * - 无 TableContext：裸 `<th>`（官方把 "plain" 与 "context-aware" 分成两条渲染路径）；
 * - 有 TableContext：`themeProps('table-header-cell', {density})` + 表头样式/分隔线；
 * - `textOverflow='truncate'` 时，键盘焦点进入被裁剪的单元格 → 弹出完整文本
 *   tooltip（`useCutTextOnKeyboardFocus`；Tooltip 子系统已移植，sibling 模式）。
 * */

import {cutTextDirection, plainSlotText} from '../../utils/textDirection';
import {computed, normalizeStyle, ref, useAttrs, h, useSlots} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {useTableContextRef} from './table-context';
import {hasTableContextActions, TableContextMenu} from './tableContextMenu';
import {CutTextTooltip, useCutTextOnKeyboardFocus} from '../../composables/useCutTextOnKeyboardFocus';
import type {TableHeaderCellProps} from './TableHeaderCell.types';

defineOptions({name: 'TableHeaderCell', inheritAttrs: false});

const props = withDefaults(defineProps<TableHeaderCellProps>(), {  // VNodeChild prop 缺省会被 Vue 布尔转型为 false；显式 undefined 保持 != null 判空语义。
  children: undefined,
});
const attrs = useAttrs();
const ctx = useTableContextRef();
const hasContextMenu = computed(() => hasTableContextActions(props.contextMenuActions));

const cellEl = ref<HTMLTableCellElement | null>(null);
/** 官方：只有截断模式的表头才能被裁剪。 */
const truncates = computed(() => ctx.value?.textOverflow === 'truncate');
const slots = useSlots();
const HeadingContent = () => {
  const content = slots.default?.();
  const dir = truncates.value ? cutTextDirection(plainSlotText(content, props.children)) : undefined;
  return dir == null ? content ?? props.children
    : h('span', {dir, class: 'astryx-table__cut-heading astryx-text__page-align'}, [content ?? props.children]);
};
const cutHeading = useCutTextOnKeyboardFocus({
  anchorRef: cellEl,
  isEnabled: () => truncates.value,
});
const cutText = cutHeading.cutText;

const theme = computed(() =>
  themeProps('table-header-cell', {density: ctx.value?.density}),
);

const rootClass = computed(() =>
  cx(
    theme.value.class,
    ctx.value && hasContextMenu.value && 'astryx-table-header-cell--context-menu',
  ),
);

/** 消费方的 focus/blur/pointerdown 处理器（与内部截断检测组合）。 */
const callerHandlers = computed(() => {
  const out: {
    focus?: (event: FocusEvent) => void;
    blur?: (event: FocusEvent) => void;
    pointerdown?: (event: PointerEvent) => void;
  } = {};
  const focus = attrs.onFocus;
  if (typeof focus === 'function') out.focus = focus as (event: FocusEvent) => void;
  const blur = attrs.onBlur;
  if (typeof blur === 'function') out.blur = blur as (event: FocusEvent) => void;
  const pointerdown = attrs.onPointerdown;
  if (typeof pointerdown === 'function') {
    out.pointerdown = pointerdown as (event: PointerEvent) => void;
  }
  return out;
});

const rootAttrs = computed(() => {
  const {
    class: _class,
    style: consumerStyle,
    onFocus: _onFocus,
    onBlur: _onBlur,
    onPointerdown: _onPointerdown,
    ...rest
  } = attrs;
  const {class: _themeClass, ...themeData} = theme.value;
  const mergedStyle = toStyle(
    props.xstyle,
    normalizeStyle(consumerStyle) as CSSProperties | undefined,
  );
  return {
    ...themeData,
    ...rest,
    ...(mergedStyle ? {style: mergedStyle} : {}),
  };
});

function handleFocus(event: FocusEvent): void {
  callerHandlers.value.focus?.(event);
  cutHeading.onFocus(event);
}
function handleBlur(event: FocusEvent): void {
  callerHandlers.value.blur?.(event);
  cutHeading.onBlur(event);
}
function handlePointerDown(event: PointerEvent): void {
  callerHandlers.value.pointerdown?.(event);
  cutHeading.onPointerDown();
}
defineExpose({el: cellEl});
</script>


<style>
@layer astryx-base {
  .astryx-table__cut-heading {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .astryx-table-header-cell--context-menu > .astryx-context-menu__trigger {
    position: static;
  }
  .astryx-table-header-cell--context-menu {
    position: relative;
  }
}
</style>
