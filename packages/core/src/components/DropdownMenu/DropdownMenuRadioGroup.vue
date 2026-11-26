<template>
  <div
    ref="rootEl"
    v-bind="rootAttrs()"
    role="group"
    :aria-label="label">
    <slot><GroupChildren /></slot>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuRadioGroup.tsx（124 行）

/**
 * @file DropdownMenuRadioGroup.vue
 * @input value / onChange / label / hasCloseOnSelect / 调用方 attrs
 * @output 单选菜单组（role="group" + aria-label），向子 DropdownMenuRadioItem
 *   提供选中状态（provide/inject）
 * @position DropdownMenu 子组件；键盘导航来自父级菜单（menuitemradio 行）。
 *
 * 组内部间距与菜单自身的行间距（`--spacing-0-5`）一致，一组 radio 不会挤在一起。
 */

import {normalizeStyle, useAttrs, useTemplateRef, type CSSProperties, type StyleValue} from 'vue';

import {cx, toStyle, type ClassInput} from '../../utils';
import {
  provideDropdownMenuRadioGroupContext,
  type DropdownMenuRadioGroupContextValue,
} from './menuContext';
import type {DropdownMenuRadioGroupProps} from './DropdownMenuRadioGroup.types';

defineOptions({name: 'AstryxDropdownMenuRadioGroup', inheritAttrs: false});

const props = withDefaults(defineProps<DropdownMenuRadioGroupProps>(), {
  hasCloseOnSelect: true,
});
const attrs = useAttrs();
/** 官方 `children` 是必填 ReactNode；Vue 版默认插槽优先，`children` prop 为插槽回退（与 DropdownMenuGroup 一致）。 */
const GroupChildren = () => props.children;

function rootAttrs() {
  const {class: callerClass, style: callerStyle, ...rest} = attrs;
  return {
    ...rest,
    class: cx('astryx-dropdown-menu__radio-group', props.className, callerClass as ClassInput),
    style: toStyle(props.xstyle, normalizeStyle([callerStyle as StyleValue]) as CSSProperties | undefined),
  };
}

/**
 * 组的选中状态用 getter 提供：Vue 的 provide 不追踪响应式来源，getter 让消费侧
 * 每次读取都看到当前 props（等价官方每次 render 重新 provide 的上下文对象）。
 */
provideDropdownMenuRadioGroupContext({
  get value() {
    return props.value;
  },
  onChange: (value: string) => props.onChange?.(value),
  get hasCloseOnSelect() {
    return props.hasCloseOnSelect;
  },
} as DropdownMenuRadioGroupContextValue);
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 DropdownMenuRadioGroup.styles.group：与菜单自身的行间距一致。 */
  .astryx-dropdown-menu__radio-group {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
  }
}
</style>
