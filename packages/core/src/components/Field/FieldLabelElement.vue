<template>
  <component
    :is="isGroupLabel ? 'span' : 'label'"
    :ref="setRootEl"
    :id="labelID"
    :for="isGroupLabel ? undefined : inputID"
    v-bind="themeProps('field-label')"
    :class="[
      isDisabled ? 'astryx-field-label--disabled' : null,
      isLabelHidden ? 'astryx-field-label--sr-only' : null,
      className,
    ]"
    :style="rootStyle">
    <component v-if="labelIcon != null" :is="renderLabelIcon" />
    <component :is="renderDirectedLabel" />
    <span v-if="statusText" class="astryx-field-label__optional">
      <span aria-hidden="true"> ∙ </span>{{ statusText }}
    </span>
  </component>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/FieldLabel.tsx 的 label 元素分支

/**
 * @file FieldLabelElement.vue（内部件）
 * @input label / inputID / labelID / isGroupLabel / isLabelHidden / isDisabled /
 *   labelIcon / 解析后的状态文案 / xstyle
 * @output label 元素本身：`<label class="astryx-field-label">` 或 group label 的
 *   `<span class="astryx-field-label">`；内容 = 图标槽 + 文本 + Required/Optional 标记。
 * @position FieldLabel 的元素层：外层（group 包裹 / tooltip 行 / description）
 *   在 FieldLabel.vue。拆分原因：官方 FieldLabel 用同一段 JSX 构造 label 节点并在
 *   多个包裹分支里复用；Vue 模板没有局部模板片段，故拆为内部组件，避免同一段
 *   标记复制多份产生漂移。
 *
 * DOM 契约（与官方 SSR 逐字符一致）：
 * - 元素：`isGroupLabel ? <span> : <label>`，`id=labelID`，非 group 时
 *   `for=inputID`（group label 没有 htmlFor）；
 * - 稳定类 `astryx-field-label`（官方 themeProps('field-label')）+ 内部修饰类；
 * - Required/Optional 标记：`<span><span aria-hidden="true"> ∙ </span>Required</span>`，
 *   字面量中的空格与 U+2219 与官方一致。
 */
import {withTextDirection} from '../../utils/textDirection';
import {computed, ref} from 'vue';
import type {Component, CSSProperties, VNode} from 'vue';
import {themeProps, toStyle, type XStyle} from '../../utils';
import {isHTMLElement} from '../../composables/nodeType';
import {renderIconSlot} from '../Icon';

defineOptions({name: 'AstryxFieldLabelElement', inheritAttrs: true});

const renderDirectedLabel = () => props.isLabelHidden ? props.label : withTextDirection(props.label);
const props = withDefaults(
  defineProps<{
    label: string;
    inputID: string;
    labelID?: string;
    isGroupLabel?: boolean;
    isLabelHidden?: boolean;
    isDisabled?: boolean;
    labelIcon?: string | Component | VNode;
    /** 解析后的可选/必填标记文案（'Required' / 'Optional' / null）。 */
    statusText?: string | null;
    xstyle?: XStyle;
    className?: string;
  }>(),
  {
    isGroupLabel: false,
    isLabelHidden: false,
    isDisabled: false,
    statusText: null,
  },
);

const labelEl = ref<HTMLElement | null>(null);

function setRootEl(value: unknown): void {
  labelEl.value = isHTMLElement(value) ? value : null;
}

const rootStyle = computed<CSSProperties | undefined>(() =>
  toStyle(props.xstyle),
);

const renderLabelIcon = () => renderIconSlot(props.labelIcon, {size: 'sm', color: 'inherit'});

defineExpose({el: labelEl});
</script>

<style>
@layer astryx-base {
  /* 官方 styles.label / labelDisabled / srOnly / optionalRequired 逐条翻译。 */
  .astryx-field-label {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    /* 系统字体里 500 字重常缺失会被解析为 regular；semibold 保证 label 始终
       比 description 更重。 */
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    cursor: pointer;
  }

  .astryx-field-label:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-field-label--disabled {
    color: var(--color-text-disabled);
    cursor: default;
  }

  /* 官方 styles.srOnly（VisuallyHidden 同款 clip 方案，逐条照抄）。 */
  .astryx-field-label--sr-only {
    border-style: none;
    clip: rect(0, 0, 0, 0);
    height: 1px;
    inset-inline-start: 0;
    margin: -1px;
    overflow: hidden;
    padding: 0;
    pointer-events: none;
    position: absolute;
    top: 0;
    user-select: none;
    white-space: nowrap;
    width: 1px;
  }

  /* 官方 styles.optionalRequired：标记跟随 label 的次级文本色。 */
  .astryx-field-label__optional {
    font-weight: var(--font-weight-normal);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }
}
</style>
