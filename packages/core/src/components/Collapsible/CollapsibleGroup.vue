<template>
  <div v-if="hasDividers" ref="wrapperEl" v-bind="wrapperProps">
    <slot />
  </div>
  <slot v-else />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Collapsible/CollapsibleGroup.tsx（287 行）+ index.ts

/**
 * @file CollapsibleGroup.vue
 * @input props：type / defaultValue / value / onChange / hasDividers / density /
 *   chevronPosition / xstyle，以及其余 attrs；默认插槽 = items
 * @output 无 wrapper 的协调 provider（默认），或 hasDividers 时的
 *   `.astryx-collapsible-group` wrapper（data-density 反射 + 纵向 flex）
 * @position Collapsible 模块的 group 协调器；通过 provide 把开关状态与行 chrome
 *   传给子 Collapsible
 *
 * 官方契约（逐条核对）：
 * - 默认**不渲染 wrapper DOM**（`<CollapsibleGroup>` 只输出 children）——
 *   `ref`/`xstyle`/`className`/`style` 只在 hasDividers 的 wrapper 模式生效；
 * - `hasDividers` 时渲染 `div.astryx-collapsible-group[data-density]`，density 默认
 *   'balanced'；每个 item 自己画 border-block-start（:first-child 抑制），因为
 *   StyleX 没有子选择器；
 * - single 模式：打开一项关闭其它；multiple 模式：独立切换；
 *   `onChange` 单模式回传 string（空态 `''`）、多模式回传 string[]；
 * - 受控（value 提供）与非受控（defaultValue → 内部 state）语义与官方一致。
 */

import {computed, provide, reactive, useAttrs, useTemplateRef} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import type {CollapsibleGroupProps} from './Collapsible.types';
import type {
  CollapsibleGroupContextValue,
  CollapsibleGroupPresentationValue,
} from './CollapsibleGroupContext';
import {
  CollapsibleGroupContext,
  CollapsibleGroupPresentationContext,
} from './CollapsibleGroupContext';

defineOptions({name: 'AstryxCollapsibleGroup', inheritAttrs: false});

const props = withDefaults(defineProps<CollapsibleGroupProps>(), {
  type: 'single',
  hasDividers: false,
  defaultValue: undefined,
  value: undefined,
  density: undefined,
  chevronPosition: undefined,
});

const emit = defineEmits<{
  (event: 'change', value: string | string[]): void;
}>();

const attrs = useAttrs();
const wrapperEl = useTemplateRef<HTMLDivElement>('wrapperEl');
defineExpose({el: wrapperEl});

function normalizeToArray(value: string | string[] | undefined): string[] {
  if (value == null) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

const isControlled = computed(() => props.value !== undefined);

/** 非受控模式内部状态（官方 useState<string[]>）。 */
const internalValue = reactive<string[]>(normalizeToArray(props.defaultValue));

/** 当前打开的 value 列表（受控优先）。 */
const openValues = computed<string[]>(() =>
  isControlled.value ? normalizeToArray(props.value) : internalValue.slice(),
);

const isOpen = (itemValue: string): boolean => openValues.value.includes(itemValue);

const toggle = (itemValue: string): void => {
  let nextValues: string[];

  if (props.type === 'single') {
    // 打开已开项 → 关闭；打开已关项 → 打开并关闭其它项。
    nextValues = openValues.value.includes(itemValue) ? [] : [itemValue];
  } else {
    nextValues = openValues.value.includes(itemValue)
      ? openValues.value.filter(v => v !== itemValue)
      : [...openValues.value, itemValue];
  }

  if (!isControlled.value) {
    internalValue.splice(0, internalValue.length, ...nextValues);
  }

  // 与官方一致：single 回传 string（空态 ''），multiple 回传 string[]。
  const payload: string | string[] = props.type === 'single' ? (nextValues[0] ?? '') : nextValues;
  // `emit('change')` 会调用 vnode props 上的 `onChange`；不再手动重复调用。
  emit('change', payload);
};

provide<CollapsibleGroupContextValue>(CollapsibleGroupContext, {isOpen, toggle});

/** 解析后的行密度：density 优先，否则 hasDividers 时 'balanced'。 */
const resolvedDensity = computed(() => props.density ?? (props.hasDividers ? 'balanced' : null));

/**
 * 呈现上下文。用 getter 保持响应式（Vue `provide` 不会自动解包 ref；
 * 官方 context 值是每次渲染新建的普通对象，语义等价）。
 */
const presentationValue: CollapsibleGroupPresentationValue = {
  get hasDividers(): boolean {
    return props.hasDividers;
  },
  get density(): CollapsibleGroupPresentationValue['density'] {
    return resolvedDensity.value;
  },
  get chevronPosition(): CollapsibleGroupPresentationValue['chevronPosition'] {
    return props.chevronPosition ?? null;
  },
};

provide<CollapsibleGroupPresentationValue | null>(
  CollapsibleGroupPresentationContext,
  presentationValue,
);

/** wrapper 属性（仅 hasDividers 模式使用；官方 themeProps + stylex + attrs）。 */
const wrapperProps = computed<Record<string, unknown>>(() => {
  const {class: themeClass, ...themeData} = themeProps('collapsible-group', {
    density: resolvedDensity.value ?? undefined,
  });
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const style = toStyle(props.xstyle, consumerStyle as never);
  return {
    ...themeData,
    ...rest,
    class: cx(themeClass, props.className, consumerClass as ClassInput),
    ...(style !== undefined ? {style} : {}),
  };
});
</script>

<style>
@layer astryx-base {
  /* 官方 CollapsibleGroup.tsx stylex.create({wrapper})：逐条照抄。 */
  .astryx-collapsible-group {
    display: flex;
    flex-direction: column;
  }
}
</style>
