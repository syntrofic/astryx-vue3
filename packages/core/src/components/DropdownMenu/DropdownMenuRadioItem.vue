<template>
  <MenuRow
    ref="rowRef"
    :data-testid="props['data-testid'] ?? props.dataTestid ?? $attrs['data-testid']"
    :class="className"
    role="menuitemradio"
    :label="label"
    :description="description"
    :end-content="endContent"
    :is-disabled="isDisabled"
    :size="menuSize"
    :aria-checked="isChecked"
    :xstyle="xstyle"
    :on-select="handleSelect">
    <template #marker>
      <MenuIndicator
        kind="radio"
        :state="isChecked ? 'checked' : 'unchecked'"
        :size="controlSize"
        :is-disabled="isDisabled" />
    </template>
    <template v-if="icon != null" #start-content>
      <MenuIcon :icon="icon" color="secondary" />
    </template>
    <template v-if="$slots.label" #label><slot name="label" /></template>
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots['end-content']" #end-content><slot name="end-content" /></template>
  </MenuRow>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuRadioItem.tsx（242 行）

/**
 * @file DropdownMenuRadioItem.vue
 * @input value / label / description / icon / isDisabled / endContent / onClick
 * @output 单选组中的一个选项（role="menuitemradio"），装饰性 radio 指示器
 * @position DropdownMenu 子组件；必须在 DropdownMenuRadioGroup 内使用（官方同样
 *   在缺失组上下文时抛错）。
 *
 * 行自身拥有 role 与 aria-checked（WAI-ARIA menuitemradio 模式），没有嵌套的
 * 原生 `<input>`；选中状态与 onChange 来自 DropdownMenuRadioGroupContext。
 */

import {computed, useTemplateRef} from 'vue';
import {
  useDropdownMenuContext,
  useDropdownMenuRadioGroupContext,
} from './menuContext';
import type {DropdownMenuRadioItemProps} from './DropdownMenuRadioItem.types';
import type {MenuRowSelectOptions} from './MenuRow.types';
import MenuRow from './MenuRow.vue';
import MenuIcon from './MenuIcon';
import MenuIndicator from './MenuIndicator.vue';

defineOptions({name: 'AstryxDropdownMenuRadioItem'});

const props = withDefaults(defineProps<DropdownMenuRadioItemProps>(), {
  isDisabled: false,
});

const menuCtx = useDropdownMenuContext();
const groupCtx = useDropdownMenuRadioGroupContext();
if (groupCtx == null) {
  throw new Error('DropdownMenuRadioItem must be used within a DropdownMenuRadioGroup');
}

const menuSize = computed(() => menuCtx?.menuSize ?? 'md');
/** 控制件尺寸与 RadioList 一致：sm 菜单用紧凑件，md/lg 用标准件。 */
const controlSize = computed<'sm' | 'md'>(() => (menuSize.value === 'sm' ? 'sm' : 'md'));
const isChecked = computed(() => groupCtx.value === props.value);

/**
 * 官方 RadioItem 的指示器主题契约（`themeProps('dropdown-menu-radio', {size,
 * checked, disabled})`：稳定类 `astryx-dropdown-menu-radio` 与
 * data-size/data-checked/data-disabled）由 MenuIndicator 组合 `components/Indicator`
 * 的默认 radio visual 输出（不再内联复刻）。
 */
function handleSelect(event: MouseEvent, _options: MenuRowSelectOptions): void {
  void _options;
  if (props.isDisabled) return;
  groupCtx?.onChange(props.value);
  if (groupCtx?.hasCloseOnSelect) {
    menuCtx?.closeMenu();
  }
  props.onClick?.(event);
}
const rowRef = useTemplateRef<InstanceType<typeof MenuRow>>('rowRef');
defineExpose({el: computed<HTMLElement | null>(() => rowRef.value?.el ?? null)});
</script>
