<template>
  <CheckboxIndicator
    v-if="type === 'checkbox' || type === 'dash'"
    v-bind="attrs"
    :state="checkboxState"
    :size="size"
    :is-disabled="isDisabled"
    :xstyle="xstyle">
    <slot />
  </CheckboxIndicator>
  <CheckIndicator
    v-else-if="type === 'check'"
    v-bind="attrs"
    :state="checkState"
    :size="size"
    :is-disabled="isDisabled"
    :xstyle="xstyle">
    <slot />
  </CheckIndicator>
  <RadioIndicator
    v-else-if="type === 'radio'"
    v-bind="attrs"
    :state="radioState"
    :size="size"
    :is-disabled="isDisabled"
    :xstyle="xstyle">
    <slot />
  </RadioIndicator>
  <Icon
    v-else
    v-bind="arrowAttrs"
    aria-hidden="true"
    icon="chevronRight"
    size="sm"
    color="inherit"
    :xstyle="arrowXstyle" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植/整合自 @astryxdesign/core@0.7.17 src/Indicator/（Indicator/CheckboxIndicator/
// CheckIndicator/RadioIndicator + types）

/**
 * @file Indicator.vue
 * @input props（见 Indicator.types.ts `IndicatorProps`）：type / state / size /
 *   isDisabled / xstyle；默认插槽等价官方 `children`
 * @output 统一 indicator seam：按 `type` 分发到官方三个默认 visual 之一
 *   （checkbox / check / radio）或两个目录内视觉（dash / arrow）。
 * @position **内部件（不承诺公开 API）**。CheckboxInput / RadioList /
 *   DropdownMenu / TreeList 目前各自内联复刻了官方默认 indicator；本组件是它们的
 *   共同上游 —— 接入指引见 README「接入指引」。
 *
 * 为什么既保留三个官方形状的 SFC、又要有这个统一入口：
 * - 三个官方组件（`CheckboxIndicator.vue` / `CheckIndicator.vue` /
 *   `RadioIndicator.vue`）逐行对齐官方 DOM/样式，供 parity:dom 与官方 React 版
 *   逐节点比较；
 * - 兄弟组件的实际需求是「一处替换内联复刻」，一个 `type` 选择就够，不必知道
 *   官方把它拆成了几个组件。`dash` / `arrow` 是官方没有独立组件、但调用方确实在
 *   内联复刻的视觉（不确定横杠、开合箭头），因此只存在于这个统一入口。
 *
 * 分发规则：
 * - `checkbox` → CheckboxIndicator（方盒 + 勾/横杠）；
 * - `dash`     → CheckboxIndicator state="indeterminate"（方盒 + 横杠的快捷方式）；
 * - `check`    → CheckIndicator（只画勾，未选中不画）；
 * - `radio`    → RadioIndicator（圆圈 + 实心点）；
 * - `arrow`    → `<Icon icon="chevronRight">`（官方 `tree-disclosure` 无内置时的
 *   chevron 等价物；`state="expanded"` 时内联 rotate(90deg)）。
 *
 * `arrow` 刻意不声明任何 CSS：官方 Indicator 的声明面里没有它的属性，加规则会让
 * parity:css 把「多余声明」算到 Indicator 头上；旋转只是内部便利，规范化样式仍在
 * 宿主（TreeList 的 `.astryx-tree-list__chevron-icon` 规则待迁移时再收敛）。
 */

import {computed, useAttrs, type CSSProperties} from 'vue';
import {Icon} from '../Icon';
import {mergeIndicatorStyle} from './indicatorInternals';
import type {XStyle} from '../../utils';
import CheckboxIndicator from './CheckboxIndicator.vue';
import CheckIndicator from './CheckIndicator.vue';
import RadioIndicator from './RadioIndicator.vue';
import type {
  CheckboxIndicatorProps,
  CheckIndicatorProps,
  IndicatorProps,
  RadioIndicatorProps,
} from './Indicator.types';

defineOptions({name: 'AstryxIndicator', inheritAttrs: false});

const props = withDefaults(defineProps<IndicatorProps>(), {
  type: 'check',
  state: 'unchecked',
  size: 'md',
  isDisabled: false,
});

const attrs = useAttrs();

/** 统一 state → checkbox 家族状态（`dash` 固定 indeterminate）。 */
const checkboxState = computed<CheckboxIndicatorProps['state']>(() => {
  if (props.type === 'dash') return 'indeterminate';
  if (props.state === 'checked' || props.state === 'indeterminate') {
    return props.state;
  }
  return 'unchecked';
});

/** 统一 state → 单选家族状态（除 `checked` 外读作 unchecked）。 */
const checkState = computed<CheckIndicatorProps['state']>(() =>
  props.state === 'checked' ? 'checked' : 'unchecked',
);
const radioState = computed<RadioIndicatorProps['state']>(() =>
  props.state === 'checked' ? 'checked' : 'unchecked',
);

/**
 * `arrow` 的开合旋转（官方 TreeList 在 chevron 的 `xstyle` 上叠加
 * `chevronExpanded/Collapsed`）。RTL 的 `scaleX(-1)` 折叠暂留在宿主样式里。
 */
const arrowStyle = computed<CSSProperties | undefined>(() =>
  props.state === 'expanded'
    ? {transform: 'rotate(90deg)'}
    : undefined,
);

/**
 * arrow 的调用方属性：除 `style` 外全部（`style` 并进 xstyle，理由同
 * CheckIndicator —— 官方 Icon 的属性类型把 style 收窄为 CSSProperties）。
 */
const arrowAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'style') continue;
    out[key] = value;
  }
  return out;
});

/** xstyle 顺序：调用方 xstyle → 开合旋转 → 调用方 style（后者覆盖前者）。 */
const arrowXstyle = computed(
  () =>
    mergeIndicatorStyle(
      props.xstyle,
      arrowStyle.value,
      attrs.style,
    ) as XStyle | undefined,
);
</script>
