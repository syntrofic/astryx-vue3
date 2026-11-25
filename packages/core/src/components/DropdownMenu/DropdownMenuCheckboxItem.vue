<template>
  <MenuRow
    ref="rowRef"
    :data-testid="props['data-testid'] ?? props.dataTestid ?? $attrs['data-testid']"
    :class="className"
    role="menuitemcheckbox"
    :label="label"
    :description="description"
    :end-content="endContent"
    :is-disabled="isDisabled"
    :size="menuSize"
    :aria-checked="value"
    :xstyle="xstyle"
    :on-select="handleSelect">
    <template #marker>
      <MenuIndicator
        kind="checkbox"
        :state="value ? 'checked' : 'unchecked'"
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
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuCheckboxItem.tsx（256 行）

/**
 * @file DropdownMenuCheckboxItem.vue
 * @input label / description / icon / value / onChange / isDisabled /
 *   hasCloseOnSelect / endContent / onClick / xstyle
 * @output 可独立勾选的菜单行（role="menuitemcheckbox"），装饰性 checkbox 指示器
 * @position DropdownMenu 子组件；键盘导航与 Enter/Space 激活来自父级菜单。
 *
 * 与 CheckboxInput 的区别（官方注释）：没有一个参与可访问性的原生 `<input>`；
 * 行自身拥有 role 与 aria-checked（WAI-ARIA menuitemcheckbox 模式），指示器
 * `aria-hidden` 且不接收指针事件。
 */

import {computed, useTemplateRef} from 'vue';
import {useDropdownMenuContext} from './menuContext';
import type {DropdownMenuCheckboxItemProps} from './DropdownMenuCheckboxItem.types';
import type {MenuRowSelectOptions} from './MenuRow.types';
import MenuRow from './MenuRow.vue';
import MenuIcon from './MenuIcon';
import MenuIndicator from './MenuIndicator.vue';

defineOptions({name: 'AstryxDropdownMenuCheckboxItem'});

const props = withDefaults(defineProps<DropdownMenuCheckboxItemProps>(), {
  isDisabled: false,
  hasCloseOnSelect: false,
});

const ctx = useDropdownMenuContext();
const menuSize = computed(() => ctx?.menuSize ?? 'md');
/** 控制件尺寸与 CheckboxInput 一致：sm 菜单用紧凑控制件，md/lg 用标准件。 */
const controlSize = computed<'sm' | 'md'>(() => (menuSize.value === 'sm' ? 'sm' : 'md'));

function handleSelect(event: MouseEvent, _options: MenuRowSelectOptions): void {
  void _options;
  if (props.isDisabled) return;
  props.onChange?.(!props.value);
  if (props.hasCloseOnSelect) {
    ctx?.closeMenu();
  }
  props.onClick?.(event);
}
const rowRef = useTemplateRef<InstanceType<typeof MenuRow>>('rowRef');
defineExpose({el: computed<HTMLElement | null>(() => rowRef.value?.el ?? null)});
</script>
