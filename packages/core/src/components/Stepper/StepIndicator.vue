<template>
  <!--
    步骤指示器：与官方 Step.tsx 内联构建的 indicatorNode 逐节点一致。
    - `auto`：未到达显示数字，完成后显示对勾/当前环；
    - `number`：始终数字；
    - `none`：本组件不渲染（Step 侧用 v-if 保证，不产生包裹元素）；
    - 自定义节点：`hasCustom` + 默认插槽（官方 customIcon）。
    指示器 glyph 全部 aria-hidden（纯装饰），可访问状态由 Step 的隐藏文本承载。
  -->
  <div
    v-if="preset !== 'none'"
    aria-hidden="true"
    v-bind="indicatorTheme"
    :class="[
      showNumber ? 'astryx-step-indicator__badge' : 'astryx-step-indicator__icon',
      showNumber ? numberColorClass : iconColorClass,
    ]">
    <template v-if="showNumber">{{ stepNumber }}</template>
    <slot v-else-if="hasCustom" />
    <Icon
      v-else-if="statusGlyph === 'success'"
      icon="success"
      size="sm"
      :color="isDisabled ? 'disabled' : 'success'" />
    <Icon
      v-else-if="statusGlyph === 'warning'"
      icon="warning"
      size="sm"
      :color="isDisabled ? 'disabled' : 'warning'" />
    <Icon
      v-else-if="statusGlyph === 'error'"
      icon="error"
      size="sm"
      :color="isDisabled ? 'disabled' : 'error'" />
    <svg
      v-else-if="progress === 'completed'"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none">
      <circle cx="8" cy="8" r="8" fill="currentColor" />
      <path
        d="M4.75 8.25 7 10.5l4.25-4.5"
        stroke="var(--color-background-surface)"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round" />
    </svg>
    <svg v-else width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="7" stroke="currentColor" stroke-width="2" />
      <circle cx="8" cy="8" r="4" fill="currentColor" />
    </svg>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Stepper/Step.tsx（indicatorNode 分支 + 指示器样式）

/**
 * @file StepIndicator.vue
 * @input progress / status / isDisabled / isActive / preset / hasCustom / stepNumber
 * @output `.astryx-step-indicator` 主题目标 + 内部徽标/图标类；数字、语义字形、
 *   完成对勾、当前环或自定义插槽内容
 * @position Step 内部件（不导出到包入口）。官方在 Step.tsx 内联构建该节点；
 *   为让纯展示模板可复用而独立成内部 SFC，渲染结果不增加任何包裹层级。
 */

import {computed} from 'vue';
import {themeProps} from '../../utils';
import {Icon} from '../Icon';
import type {StepIndicatorPreset, StepStatus} from './Stepper.types';

const props = withDefaults(
  defineProps<{
    /** 由父级 activeStep 推导的内部进度（非公开 `status`）。 */
    progress: 'completed' | 'in-progress' | 'not-started';
    /** 公开语义状态，仅重着色指示器。 */
    status?: StepStatus;
    isDisabled: boolean;
    /** 是否为当前步骤（官方 `isActive`）。 */
    isActive: boolean;
    preset: StepIndicatorPreset;
    /** 是否有自定义指示器插槽内容（官方 customIcon != null）。 */
    hasCustom: boolean;
    /** 官方 `{step + 1}`。 */
    stepNumber: number;
  }>(),
  {
    status: undefined,
    hasCustom: false,
  },
);

/** 官方 statusGlyph：仅 auto + 无自定义图标 + 非当前步 + 语义 status 时生效。 */
const statusGlyph = computed<'success' | 'warning' | 'error' | null>(() => {
  if (props.preset !== 'auto' || props.hasCustom || props.isActive) return null;
  return props.status === 'success' ||
    props.status === 'warning' ||
    props.status === 'error'
    ? props.status
    : null;
});

/** 官方 showNumber 判定。 */
const showNumber = computed(
  () =>
    !props.hasCustom &&
    statusGlyph.value == null &&
    (props.preset === 'number' ||
      (props.preset === 'auto' && props.progress === 'not-started')),
);

/** 官方 numberColorStyle 选择链（disabled 最优先）。 */
const numberColorClass = computed<string | undefined>(() => {
  const {progress, status, isDisabled} = props;
  const isReached = progress === 'completed' || progress === 'in-progress';
  if (isDisabled) return 'astryx-step-indicator__badge--disabled';
  if (isReached && status === 'accent') {
    return 'astryx-step-indicator__badge--accent';
  }
  if (isReached && status === 'success') {
    return 'astryx-step-indicator__badge--success';
  }
  if (isReached && status === 'warning') {
    return 'astryx-step-indicator__badge--warning';
  }
  if (isReached && status === 'error') {
    return 'astryx-step-indicator__badge--error';
  }
  if (progress === 'completed') return 'astryx-step-indicator__badge--completed';
  if (progress === 'in-progress') {
    return 'astryx-step-indicator__badge--in-progress';
  }
  return 'astryx-step-indicator__badge--not-started';
});

/** 官方 iconColorStyle 选择链（disabled → 自定义图标 status → statusGlyph → progress）。 */
const iconColorClass = computed<string>(() => {
  const {progress, status, isDisabled, hasCustom} = props;
  const glyph = statusGlyph.value;
  if (isDisabled) return 'astryx-step-indicator__icon--disabled';
  if (hasCustom) {
    if (status === 'accent') return 'astryx-step-indicator__icon--accent';
    if (status === 'success') return 'astryx-step-indicator__icon--success';
    if (status === 'warning') return 'astryx-step-indicator__icon--warning';
    if (status === 'error') return 'astryx-step-indicator__icon--error';
  } else {
    if (glyph === 'success') return 'astryx-step-indicator__icon--success';
    if (glyph === 'warning') return 'astryx-step-indicator__icon--warning';
    if (glyph === 'error') return 'astryx-step-indicator__icon--error';
  }
  if (progress === 'completed') return 'astryx-step-indicator__icon--completed';
  if (progress === 'in-progress') {
    return 'astryx-step-indicator__icon--in-progress';
  }
  return 'astryx-step-indicator__icon--not-started';
});

/** 官方 themeProps('step-indicator', {progress, status, disabled, selected})。 */
const indicatorTheme = computed(() =>
  themeProps('step-indicator', {
    progress: props.progress,
    status: props.status ?? undefined,
    disabled: props.isDisabled ? 'disabled' : null,
    selected: props.isActive ? 'selected' : null,
  }),
);
</script>

<style>
@layer astryx-base {
  /* 官方 styles.icon —— 每个指示器（对勾/环/自定义图标/数字徽标）占同一个盒子，
     auto 模式在数字与对勾之间切换时不会推动标签或轨道。 */
  .astryx-step-indicator__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--spacing-4);
    height: var(--spacing-4);
    flex-shrink: 0;
  }

  /* 官方 styles.numberBadge。 */
  .astryx-step-indicator__badge {
    display: grid;
    place-items: center;
    width: var(--spacing-4);
    height: var(--spacing-4);
    border-radius: var(--radius-full);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    flex-shrink: 0;
    text-align: center;
  }

  /* forced-colors 下替换状态填充为 Canvas，保留填充形状边界（官方同款）。 */
  @media (forced-colors: active) {
    .astryx-step-indicator__badge {
      outline-width: 1px;
      outline-style: solid;
      outline-color: CanvasText;
      outline-offset: -1px;
    }
  }

  /* 图标颜色（官方 icon* 样式键）。 */
  .astryx-step-indicator__icon--completed {
    color: var(--color-accent);
  }
  .astryx-step-indicator__icon--in-progress {
    color: var(--color-accent);
  }
  .astryx-step-indicator__icon--not-started {
    color: var(--color-icon-secondary);
  }
  .astryx-step-indicator__icon--disabled {
    color: var(--color-icon-disabled);
    opacity: 0.5;
  }
  .astryx-step-indicator__icon--accent {
    color: var(--color-accent);
  }
  .astryx-step-indicator__icon--success {
    color: var(--color-icon-success);
  }
  .astryx-step-indicator__icon--warning {
    color: var(--color-icon-warning);
  }
  .astryx-step-indicator__icon--error {
    color: var(--color-icon-error);
  }

  /* 数字徽标颜色（官方 number* 样式键）。 */
  .astryx-step-indicator__badge--completed {
    background-color: var(--color-accent);
    color: var(--color-background-surface);
  }
  .astryx-step-indicator__badge--in-progress {
    background-color: var(--color-accent);
    color: var(--color-background-surface);
  }
  .astryx-step-indicator__badge--not-started {
    background-color: var(--color-background-muted);
    color: var(--color-text-secondary);
  }
  .astryx-step-indicator__badge--disabled {
    background-color: var(--color-background-muted);
    color: var(--color-text-disabled);
    opacity: 0.5;
  }
  .astryx-step-indicator__badge--accent {
    background-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  .astryx-step-indicator__badge--success {
    background-color: var(--color-success);
    color: var(--color-on-success);
  }
  .astryx-step-indicator__badge--warning {
    background-color: var(--color-warning);
    color: var(--color-on-warning);
  }
  .astryx-step-indicator__badge--error {
    background-color: var(--color-error);
    color: var(--color-on-error);
  }
}
</style>
