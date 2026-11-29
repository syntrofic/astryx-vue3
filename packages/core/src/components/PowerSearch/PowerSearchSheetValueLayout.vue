<template>
  <!--
    官方 PowerSearchBottomSheet value 步的正文布局（Vue 因模板无法条件包裹
    而提取的私有实现细节，产出 DOM 与官方一致）：
    - 有 Operator 组时：组与值编辑器各自包在 muted 容器（controlSection）里；
    -  lone editor（无组）直接坐在 sheet 的表面上。
    默认插槽是值编辑器（内建或 `components.*` Editor 覆盖）。
  -->
  <template v-if="showsOperatorGroup">
    <div class="astryx-power-search__bs-control-section">
      <RadioList
        :label="operatorGroupLabel"
        is-label-hidden
        :value="value"
        :is-disabled="isDisabled"
        @change="handleChange">
        <RadioListItem
          v-for="item in items"
          :key="item.key"
          :value="item.key"
          :label="item.label" />
      </RadioList>
    </div>
    <div class="astryx-power-search__bs-control-section">
      <slot />
    </div>
  </template>
  <slot v-else />
</template>

<script setup lang="ts">
/**
 * PowerSearchSheetValueLayout —— value 步正文布局（Operator 组 + 值编辑器）。
 *
 * 官方 React 把 `operatorGroup`/`valueEditor` 写成 JS 表达式后在 JSX 里按
 * 条件决定是否包 controlSection；Vue 模板做不到「同一实例的条件包裹」，
 * 因此提取这个纯布局组件。它不是官方组件，不导出。
 */
import {RadioList, RadioListItem} from '../RadioList';

defineProps<{
  /** 官方 `showsOperatorGroup`。 */
  showsOperatorGroup: boolean;
  /** RadioList 的 label（`@astryx.powersearch.editor.operator`，视觉隐藏）。 */
  operatorGroupLabel: string;
  /** 当前选中的操作符 key。 */
  value: string;
  isDisabled: boolean;
  /** 每个可见操作符：key + 行 label（fieldOperator 全文）。 */
  items: ReadonlyArray<{key: string; label: string}>;
}>();

const emit = defineEmits<{
  (e: 'operatorChange', key: string): void;
}>();

function handleChange(key: string): void {
  emit('operatorChange', key);
}
</script>
