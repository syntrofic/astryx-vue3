<template>
  <div
    ref="rootEl"
    v-bind="rootAttrs()"
    :class="rootClass"
    role="group"
    :aria-label="label"
    :data-testid="getDataTestId(props)">
    <slot><GroupContent /></slot>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ToggleButton/ToggleButtonGroup.tsx（311 行）

/**
 * @file ToggleButtonGroup.vue
 * @input props: label / orientation / size / isDisabled / type / value /
 *   onChange（+ `change` / `update:value` 事件）；默认插槽 = ToggleButton 成员
 * @output 组容器：根 `<div role="group" aria-label>`，稳定类名
 *   `.astryx-toggle-button-group`；通过 ToggleButtonGroupContext 把选中值/尺寸/
 *   禁用状态交给成员。
 * @position single / multiple 两种选择模式（官方判别联合）。
 *
 * DOM 与官方 SSR 一致（官方 `<PressGroupContext value={null}>{children}</PressGroupContext>`
 * 不产出 DOM，Vue 直接用默认插槽）。
 *
 * 已登记偏差（详见 docs/parity/ToggleButtonGroup.md）：
 * - 官方 `value`/`onChange` 是普通 props；Vue 版额外支持 `change` /
 *   `update:value` 事件（v-model:value），prop 形式保留兼容（ADR-5）。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {computed, defineComponent, normalizeStyle, provide, reactive, useAttrs, useTemplateRef, watch, type StyleValue} from 'vue';
import {cx, themeProps} from '../../utils';
import {useTouchPresentation} from '../../composables/useTouchPresentation';
import {useGroupPressTracking} from '../../composables/useGroupPressTracking';
import {PressGroupContext} from '../../composables/pressGroupContext';
import {touchHitAreaStyles} from '../../internal/touchHitArea.stylex';
import {ToggleButtonGroupContext} from './ToggleButtonGroupContext';
import type {ToggleButtonGroupRuntimeProps} from './ToggleButtonGroup.types';

defineOptions({name: 'AstryxToggleButtonGroup', inheritAttrs: false});

const props = defineProps<ToggleButtonGroupRuntimeProps>();

const emit = defineEmits<{
  'update:value': [value: string | string[] | null];
}>();

const GroupContent = defineComponent({setup: () => () => props.children});
const attrs = useAttrs();
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
/** 官方 `ref` 指向根 div；Vue 版暴露根元素。 */
defineExpose({el: rootEl});
const isMultiple = computed(() => props.type === 'multiple');

const selectedValues = computed<Set<string>>(() => {
  if (isMultiple.value) {
    const current = Array.isArray(props.value) ? props.value : [];
    return new Set(current);
  }
  const single = typeof props.value === 'string' ? props.value : null;
  return single != null ? new Set([single]) : new Set<string>();
});

function notify<T extends string | string[] | null>(next: T, change?: (value: T) => void): void {
  // A listener passed through v-bind can be merged with a template @change.
  if (Array.isArray(change)) {
    for (const listener of change as Array<(value: T) => void>) listener(next);
  } else {
    change?.(next);
  }
  emit('update:value', next);
}

function toggle(itemValue: string): void {
  if (props.type === 'multiple') {
    const current = Array.isArray(props.value) ? props.value : [];
    notify(
      current.includes(itemValue)
        ? current.filter(value => value !== itemValue)
        : [...current, itemValue],
      props.onChange,
    );
    return;
  }
  const current = typeof props.value === 'string' ? props.value : null;
  // 允许取消选中：点已选中的 → null
  notify(current === itemValue ? null : itemValue, props.onChange);
}

const touch = useTouchPresentation();
const tracksPress = computed(() => !props.isDisabled && touch.value.isTouch);
const {hitAreaRef} = useGroupPressTracking(rootEl, tracksPress);
watch(rootEl, hitAreaRef, {flush: 'post'});

provide(
  ToggleButtonGroupContext,
  reactive({
    selectedValues,
    toggle,
    size: computed(() => props.size),
    isDisabled: computed(() => props.isDisabled),
    tracksPress,
  }),
);
provide(PressGroupContext, null);

const rootClass = computed(() =>
  cx(
    themeProps('toggle-button-group').class,
    props.orientation === 'vertical' && 'astryx-toggle-button-group--vertical',
    tracksPress.value && 'astryx-toggle-button-group--tracking',
    tracksPress.value && touchHitAreaStyles.layerBelowChildren,
    props.className,
    attrs.class as string | undefined,
  ),
);

function rootAttrs() {
  const {class: _class, style: callerStyle, ...rest} = attrs;
  const style = normalizeStyle([props.xstyle, callerStyle as StyleValue]);
  return {...rest, ...(style != null && Object.keys(style).length > 0 ? {style} : {})};
}
</script>

<style>
@layer astryx-base {
  /* 官方 ToggleButtonGroup.tsx styles.group / vertical / tracking —— 逐条照抄。 */
  .astryx-toggle-button-group {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--spacing-1);
    max-width: 100%;
  }
  .astryx-toggle-button-group--vertical {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
  }
  .astryx-toggle-button-group--tracking {
    position: relative;
  }
}
</style>
