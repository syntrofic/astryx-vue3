<template>
  <!--
    步骤的标签行内容：indicator 插槽（可选）+ 空格 + 标签 + 隐藏状态文本 +
    Optional 提示 + endContent 插槽。官方 Step.tsx 的 iconLabelNode / labelLineNode
    在三种布局里渲染同一段内容，仅行容器类不同（rowVariant），故独立成内部件。
  -->
  <div :class="rowClass">
    <slot name="indicator" />
    <template v-if="leadingSpace">{{ ' ' }}</template>
    <span
      v-bind="labelTheme"
      :class="['astryx-step__label', labelColorClass]">{{ label }}</span>
    <VisuallyHidden v-if="statusText != null">{{ statusText }}</VisuallyHidden>
    <template v-if="isOptional">
      <span class="astryx-step__optional-dot">•</span>
      <span class="astryx-step__optional-text">{{
        t('@astryx.step.optional')
      }}</span>
    </template>
    <slot name="endContent" />
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Stepper/Step.tsx（iconLabelNode / labelLineNode）

/**
 * @file StepLabelRow.vue
 * @input label / progress / status / isDisabled / isActive / isOptional /
 *   statusText / rowVariant / leadingSpace；`indicator`、`endContent` 插槽
 * @output 标签行（官方 iconLabelRow / otLabelRowStart / otLabelRowCenter 三个变体）
 * @position Step 内部件（不导出）。`.astryx-step-label` 主题目标带官方 data-* 反射。
 */

import {computed} from 'vue';
import {themeProps} from '../../utils';
import {VisuallyHidden} from '../VisuallyHidden';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Stepper/Step.generated';
import type {StepStatus} from './Stepper.types';

const props = withDefaults(
  defineProps<{
    label: string;
    progress: 'completed' | 'in-progress' | 'not-started';
    status?: StepStatus;
    isDisabled: boolean;
    isActive: boolean;
    isOptional: boolean;
    /** 官方 `statusText`：已完成的 "completed" / 语义状态词；无则为 null。 */
    statusText?: string | null;
    /**
     * 行容器变体：`default` = iconLabelRow（分离布局），
     * `start` = otLabelRowStart（垂直 on-track），`center` = otLabelRowCenter（水平 on-track）。
     */
    rowVariant: 'default' | 'start' | 'center';
    /** 官方 iconLabelNode 在 indicator 与 label 之间显式渲染 `{' '}`。 */
    leadingSpace: boolean;
  }>(),
  {
    status: undefined,
    statusText: null,
  },
);

registerEnglishFallback(english);
const t = useComponentTranslator();

const rowClass = computed(() => {
  if (props.rowVariant === 'start') return 'astryx-step__ot-label-row-start';
  if (props.rowVariant === 'center') return 'astryx-step__ot-label-row-center';
  return 'astryx-step__icon-label-row';
});

/** 官方 themeProps('step-label', {progress, status, disabled, selected})。 */
const labelTheme = computed(() =>
  themeProps('step-label', {
    progress: props.progress,
    status: props.status ?? undefined,
    disabled: props.isDisabled ? 'disabled' : null,
    selected: props.isActive ? 'selected' : null,
  }),
);

/** 官方 labelColorStyle：disabled > not-started > in-progress > 无。 */
const labelColorClass = computed<string | undefined>(() => {
  if (props.isDisabled) return 'astryx-step__label--disabled';
  if (props.progress === 'not-started') return 'astryx-step__label--not-started';
  if (props.isActive) return 'astryx-step__label--in-progress';
  return undefined;
});
</script>

<style>
@layer astryx-base {
  /* 官方 styles.iconLabelRow。 */
  .astryx-step__icon-label-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: var(--spacing-2);
    min-width: 0;
  }

  /* 官方 styles.otLabelRowStart / otLabelRowCenter。 */
  .astryx-step__ot-label-row-start {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: var(--spacing-2);
  }
  .astryx-step__ot-label-row-center {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: var(--spacing-1);
  }

  /* 官方 styles.label。 */
  .astryx-step__label {
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-primary);
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .astryx-step__label--in-progress {
    font-weight: var(--font-weight-semibold);
  }
  .astryx-step__label--not-started {
    color: var(--color-text-secondary);
  }
  .astryx-step__label--disabled {
    color: var(--color-text-disabled);
  }

  /* 官方 styles.optionalDot / optionalText。 */
  .astryx-step__optional-dot {
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color: var(--color-text-secondary);
  }
  .astryx-step__optional-text {
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color: var(--color-text-secondary);
  }
}
</style>
