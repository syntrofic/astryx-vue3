<template>
  <!--
    指示器 visual 归 `components/Indicator`（官方 `useIndicator('checkbox'|'radio')`）。
    菜单只负责它在行内的位置（内部类 `astryx-dropdown-menu-item__marker`）与 radio 的
    菜单主题目标（`dropdown-menu-radio`）；统一入口只做分发，不产生额外 DOM 包裹。
  -->
  <component
    :is="Control"
    v-bind="controlBindings"
    :state="resolvedState"
    :size="size"
    :is-disabled="isDisabled" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuCheckboxItem.tsx /
// DropdownMenuRadioItem.tsx（marker 槽的装饰性指示器）

/**
 * @file MenuIndicator.vue
 * @input kind（checkbox/radio）、state、size、isDisabled
 * @output 菜单行里的装饰性选中指示器（**内部组件，不导出**）：组合
 *   `components/Indicator` 的默认 visual（checkbox / radio），保留官方菜单侧的
 *   `astryx-dropdown-menu-item__marker` 内部类与 radio 的 `astryx-dropdown-menu-radio`
 *   主题目标；不产生额外包裹元素。
 * @position DropdownMenu 家族内部；CheckboxItem / RadioItem 的 marker 槽适配层。
 *
 * 与官方的对应（官方没有独立的菜单指示器组件，两个行组件各自解析）：
 * - checkbox：`useIndicator('checkbox')` + `xstyle={styles.marker}` —— 没有菜单专属
 *   主题目标，共享 `astryx-checkbox-indicator` 稳定类；
 * - radio：`useIndicator('radio')` + `xstyle={styles.marker}` +
 *   `themeProps('dropdown-menu-radio', {size, checked, disabled})`。
 * 菜单行**不**打 `indicatorScope`（行 hover 不染 indicator，官方同款）。
 */

import {computed} from 'vue';
import {cx, themeProps} from '../../utils';
import {useIndicatorComponent} from '../Indicator/indicatorRegistry';
import type {MenuIndicatorProps} from './MenuIndicator.types';

defineOptions({name: 'AstryxMenuIndicator'});

const props = withDefaults(defineProps<MenuIndicatorProps>(), {
  state: 'unchecked',
  size: 'md',
  isDisabled: false,
});

/** 官方两个行组件各自 `useIndicator(...)`：这里的 kind 选择等价于它们的分支。 */
const CheckboxControl = useIndicatorComponent('checkbox');
const RadioControl = useIndicatorComponent('radio');
const Control = computed(() =>
  props.kind === 'checkbox' ? CheckboxControl.value : RadioControl.value,
);

/** 菜单只有勾/不勾：官方把 `mixed` 视作勾（`state={value ? 'checked' : 'unchecked'}`）。 */
const resolvedState = computed<'unchecked' | 'checked'>(() =>
  props.state === 'checked' || props.state === 'mixed' ? 'checked' : 'unchecked',
);

/**
 * 调用方属性：行内位置（官方 `xstyle={styles.marker}`）+ radio 的菜单主题目标。
 * class 合并顺序与官方 DOM 一致：indicator 稳定类 → dropdown-menu-radio → marker。
 */
const controlBindings = computed<Record<string, unknown>>(() => {
  const markerClass = 'astryx-dropdown-menu-item__marker';
  if (props.kind === 'checkbox') {
    return {class: markerClass};
  }
  const theme = themeProps('dropdown-menu-radio', {
    size: props.size,
    checked: resolvedState.value === 'checked' ? 'checked' : null,
    disabled: props.isDisabled ? 'disabled' : null,
  });
  const {class: themeClass, ...themeData} = theme;
  return {...themeData, class: cx(themeClass, markerClass)};
});
</script>
