<template>
  <Toolbar
    v-if="isVisible"
    ref="toolbar"
    v-bind="attrs"
    :label="label"
    :size="size"
    :variant="variant"
    :gap="gap"
    :orientation="orientation"
    :dividers="dividers"
    :xstyle="xstyle"
    :style="style"
    :start-content="startSlotContent"
    :center-content="centerSlotContent">
    <template v-if="slots.start" #start><slot name="start" /></template>
    <template v-if="slots.center" #center><slot name="center" /></template>
    <template #end>
      <span>
        <TableSlotContent v-if="renderSelectionLabel" :nodes="customSelectionLabel" />
        <template v-else>{{ selectionLabel }}</template>
      </span>
      <Button :label="clearLabel" variant="ghost" :size="size" @click="onClear" />
    </template>
  </Toolbar>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/TableSelectionToolbar.tsx（102 行）

/**
 * @file TableSelectionToolbar.vue
 * @input selection（useTableSelectionState 的共享状态）、label / clearLabel /
 *   renderSelectionLabel、Toolbar 透传属性（size / variant / gap / orientation /
 *   dividers / startContent / centerContent / xstyle / class / style）
 * @output 官方 Toolbar（Section + role=toolbar + 边缘补偿 lane）结构：
 *   选中计数 + 「Unselect All」清除按钮
 * @position 产品级选择 UI；永不由 Table 插件注入。
 *
 * 官方行为对齐：
 * - `selection.hasSelection === false` → 渲染 `null`（Vue 空注释节点，归一化后等价）；
 * - 文案经 i18n（`TableSelectionToolbar.generated` 英文回退）：`@astryx.table.selection.*`
 *   的 bulkActionsLabel / clearAll / selectedCount（ICU `{count, number} selected`）；
 * - 官方实现是 `<Toolbar {...toolbarProps} endContent={…}>`：本组件的 DOM / 布局 /
 *   边缘补偿 / roving tabindex 全部来自 `../Toolbar`（单一事实来源），不再手写镜像 CSS。
 *   历史 bug：原实现在 `Table/table-selection-toolbar.css` 里复制了一份 `.astryx-toolbar`
 *   规则，与 `Toolbar.vue` 的同名规则在构建产物里互相覆盖（后者的 [data-size]
 *   min-height 反压前者），Toolbar 的 L5 高度 44→56。
 *
 * TEMP-PENDING（登记于 docs/parity/TableSelectionToolbar.md）：
 * - 官方 SizeProvider 尺寸上下文未移植：Button 显式传 size（DOM 等价）。
 */

import {computed, useAttrs, useSlots, useTemplateRef, type VNode} from 'vue';
import {Toolbar} from '../Toolbar';
import {Button} from '../Button';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/Table/TableSelectionToolbar.generated';
import TableSlotContent from './TableSlotContent';
import type {TableSelectionToolbarProps} from './TableSelectionToolbar.types';

registerEnglishFallback(english);

defineOptions({name: 'TableSelectionToolbar', inheritAttrs: false});

const props = withDefaults(defineProps<TableSelectionToolbarProps>(), {
  size: 'sm',
  variant: 'muted',
  gap: 1,
  orientation: 'horizontal',
  startContent: undefined,
  centerContent: undefined,
});
const attrs = useAttrs();
const slots = useSlots();
const t = useComponentTranslator();
const toolbar = useTemplateRef<InstanceType<typeof Toolbar>>('toolbar');
defineExpose({el: computed(() => toolbar.value?.el ?? null)});

/** 官方 TableSelectionToolbarProps 继承 ToolbarProps：startContent/centerContent 的
 *  ReactNode 在 Vue 侧类型面是 TableContent(=unknown)，交给 Toolbar 前收窄为
 *  Toolbar 的插槽内容类型（字符串文本或 VNode）。 */
const startSlotContent = computed(
  () => props.startContent as string | VNode | null | undefined,
);
const centerSlotContent = computed(
  () => props.centerContent as string | VNode | null | undefined,
);

// =============================================================================
// 可见性 / 文案
// =============================================================================

/** 官方：`if (!selection.hasSelection) return null`。 */
const isVisible = computed(() => props.selection != null && props.selection.hasSelection);

/** 官方 `labelFromProps ?? t('@astryx.table.selection.bulkActionsLabel')`。 */
const label = computed(
  () => props.label ?? t('@astryx.table.selection.bulkActionsLabel'),
);
/** 官方 `clearLabelFromProps ?? t('@astryx.table.selection.clearAll')`。 */
const clearLabel = computed(
  () => props.clearLabel ?? t('@astryx.table.selection.clearAll'),
);
/** 官方 `renderSelectionLabel == null` 分支：`t('…selectedCount', {count})`。 */
const selectionLabel = computed(() =>
  t('@astryx.table.selection.selectedCount', {
    count: props.selection.selectedCount,
  }),
);
const customSelectionLabel = computed(() =>
  props.renderSelectionLabel?.(props.selection.selectedCount),
);

function onClear(): void {
  props.selection.clearSelection();
}
</script>
