<template>
  <div
    v-if="hasDescription"
    class="astryx-field-label__group"
    :class="{'astryx-field-label__group--hidden': isLabelHidden}">
    <span
      v-if="labelTooltip"
      class="astryx-field-label__row"
      :class="{'astryx-field-label__row--hidden': isLabelHidden}">
      <FieldLabelElement ref="labelRef" v-bind="labelElementBindings()" />
      <InfoTip
        :content="labelTooltip"
        :label="infoTipLabel"
        :class="{'astryx-field-label__info-tip--hidden': isLabelHidden}" />
    </span>
    <FieldLabelElement v-else ref="labelRef" v-bind="labelElementBindings()" />
    <span
      :ref="forwardsDescriptionClick ? setDescriptionEl : undefined"
      :id="descriptionID"
      v-bind="forwardsDescriptionClick ? descriptionClickProps : undefined"
      class="astryx-field-label__description"
      :class="[
        forwardsDescriptionClick
          ? 'astryx-field-label__description--clickable'
          : null,
        isLabelHidden ? 'astryx-field-label--sr-only' : null,
      ]">
      <component :is="descriptionContent" />
    </span>
  </div>

  <span
    v-else-if="labelTooltip"
    class="astryx-field-label__row"
    :class="{'astryx-field-label__row--hidden': isLabelHidden}">
    <FieldLabelElement ref="labelRef" v-bind="labelElementBindings()" />
    <InfoTip
      :content="labelTooltip"
      :label="infoTipLabel"
      :class="{'astryx-field-label__info-tip--hidden': isLabelHidden}" />
  </span>

  <FieldLabelElement v-else ref="labelRef" v-bind="labelElementBindings()" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/FieldLabel.tsx（393 行）

/**
 * @file FieldLabel.vue
 * @input props: label / inputID / labelID / isGroupLabel / isLabelHidden /
 *   isDisabled / isOptional / isRequired / labelIcon / labelTooltip / description /
 *   descriptionID / xstyle
 * @output label 元素 + 可选 description 组包裹 + 可选 tooltip 行；Required/Optional
 *   标记由 FormLayoutContext.defaultOptionality 解析；description 点击转发到控件。
 * @position 表单标签实现；Field / CheckboxInput / Switch 复用（官方同）。
 *
 * DOM 契约（与官方 SSR 逐节点一致）：
 * - 无 description：根就是 `<label class="astryx-field-label">`（或 group 的 `<span>`）；
 * - 有 description：根 `<div class="astryx-field-label__group">`（内部类）> label +
 *   `<span class="…__description" id=descriptionID>`（description 在 label **外**，
 *   避免被折进控件可访问名重复播报）；
 * - `isLabelHidden`：整个 label 组 sr-only（group 用 display:contents 不占布局位）；
 * - description 点击转发到 `inputID` 指向的控件（popup trigger 用 click，其余 focus；
 *   嵌套交互元素与文本选择不转发）。
 *
 * `labelTooltip`：官方渲染 `<InfoTip content=… label="About {label}" xstyle={infoTipHidden}/>`；
 * Vue 版直接复用已落地的 `components/InfoTip`（InfoTip 组合 Tooltip + Layer），
 * 隐藏 label 时用内部类 `astryx-field-label__info-tip--hidden` 承接官方
 * `styles.infoTipHidden`（`:focus-visible` 时回到文档流）。
 *
 * 偏差（登记 docs/parity/FieldLabel.md）：
 * - 官方 `useInputContainer` 的按压反馈/`data-pressable-container` 时机见
 *   useInputContainer.ts。
 */
import {withTextDirection} from '../../utils/textDirection';
import {computed, ref, useAttrs, type ComponentPublicInstance} from 'vue';
import {isHTMLElement} from '../../composables/nodeType';
import {useFieldTranslator} from './i18n';
import FieldLabelElement from './FieldLabelElement.vue';
import {InfoTip} from '../InfoTip';
import {useInputContainer} from './useInputContainer';
import {useResolvedOptionality} from './useResolvedOptionality';
import type {FieldLabelProps} from './FieldLabel.types';

defineOptions({name: 'AstryxFieldLabel', inheritAttrs: false});

const props = withDefaults(defineProps<FieldLabelProps>(), {
  isGroupLabel: false,
  isLabelHidden: false,
  isDisabled: false,
  isOptional: false,
  isRequired: false,
});

const t = useFieldTranslator();

const resolved = useResolvedOptionality({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});

/** 可见标记只显示「例外」；每个控件自己解析 aria-required。 */
const statusText = computed<string | null>(() => {
  if (resolved.value.showsOptionalMarker) return t('@astryx.field.optional');
  if (resolved.value.showsRequiredMarker) return t('@astryx.field.required');
  return null;
});

const hasDescription = computed(() => Boolean(props.description));
const descriptionContent = () => props.isLabelHidden ? props.description : withTextDirection(props.description);

/** Clicking the description forwards to the associated control. */
const forwardsDescriptionClick = computed(
  () => !props.isGroupLabel && props.inputID != null,
);

const infoTipLabel = computed(() =>
  t('@astryx.field.labelTooltip', {label: props.label}),
);

const labelRef = ref<ComponentPublicInstance | null>(null);
const labelEl = computed(() =>
  (labelRef.value as (ComponentPublicInstance & {el?: HTMLElement | null}) | null)?.el ?? null,
);

const attrs = useAttrs();

/** description 元素 ref（点击转发用；仅在有可转发控件时绑定）。 */
const descriptionEl = ref<HTMLSpanElement | null>(null);

function setDescriptionEl(value: unknown): void {
  descriptionEl.value = isHTMLElement(value) ? (value as HTMLSpanElement) : null;
}

/**
 * 官方用 ref 形状的 getter 按 `inputID` 懒查找控件（不持有 ref，避免订阅整棵树）。
 */
const controlRef = {
  get current(): HTMLElement | null {
    const inputID = props.inputID;
    if (inputID == null) return null;
    return (descriptionEl.value ?? labelEl.value)?.ownerDocument.getElementById(inputID) ?? null;
  },
};

const {onClick, onMouseUp} = useInputContainer({
  containerRef: descriptionEl,
  inputRef: controlRef,
  disabled: computed(() => !forwardsDescriptionClick.value),
});

const descriptionClickProps = {onClick, onMouseup: onMouseUp};

/**
 * FieldLabelElement 的显式输入（label 元素的所有 props）。
 * id / for 由元素组件按 isGroupLabel 规则输出；attrs（含 class/style/aria-*）
 * 由 Vue 自动继承到 label 元素根（与官方 `{...rest}` 展开到 label 一致）。
 */
const elementProps = computed(() => ({
  label: props.label,
  inputID: props.inputID,
  labelID: props.labelID,
  isGroupLabel: props.isGroupLabel,
  isLabelHidden: props.isLabelHidden,
  isDisabled: props.isDisabled,
  labelIcon: props.labelIcon,
  statusText: statusText.value,
  xstyle: props.xstyle,
  className: props.className,
}));

/**
 * label 元素的完整绑定：调用方 attrs（class/style/id/aria/data/事件）在前，
 * 组件显式 props 在后 —— 单个 v-bind（Vue 不允许同元素多个 v-bind）。
 */
function labelElementBindings() {
  return {...attrs, ...elementProps.value};
}

defineExpose({
  /** 官方 ref 转发到 label 元素。 */
  el: labelEl,
  /** 指向的控件元素（官方 getter 语义）。 */
  get control() { return controlRef.current; },
});
</script>

<style>
@layer astryx-base {
  /* 官方 styles.labelGroup / labelGroupHidden：label 与 description 读作一个块，
     无内部间隙；包裹层让外层列 gap 只作用一次。 */
  .astryx-field-label__group {
    display: flex;
    flex-direction: column;
  }

  /* 隐藏的 label 组不占调用方布局的槽位（否则空盒会画出外层 gap）。 */
  .astryx-field-label__group--hidden {
    display: contents;
  }

  /* 官方 styles.labelRow / labelRowHidden：button 在 label 外，与 label 同一行。 */
  .astryx-field-label__row {
    display: inline-flex;
    align-items: center;
    vertical-align: top;
    gap: var(--spacing-1);
  }

  .astryx-field-label__row--hidden {
    display: contents;
  }

  /* 官方 styles.description / descriptionClickable。 */
  .astryx-field-label__description {
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-secondary);
  }

  .astryx-field-label__description--clickable {
    cursor: pointer;
  }

  .astryx-field-label__description--clickable:is(
      :disabled,
      [aria-disabled='true']
    ) {
    cursor: default;
  }

  /* 官方 styles.infoTipHidden：隐藏 label 时 info 按钮不占布局位，键盘聚焦时
     回到文档流（避免被裁剪）。InfoTip 的按钮是宿主，位置由本类决定。 */
  /* 官方 styles.infoTipHidden 作为 InfoTip 的 xstyle 最后应用；Vue 侧
     InfoTip.vue 的 `.astryx-info-tip__trigger { position: relative }`(0,1,0)
     与单类规则同级、顺序在后会反压 → 复合选择器（0,2,0）表达覆盖方向。
     （position 若丢成 relative，隐藏 label 的 info 按钮会占 20px 行高：
     L5 800×1 → 800×21。） */
  .astryx-field-label__info-tip--hidden.astryx-info-tip__trigger {
    position: absolute;
    align-self: flex-start;
    clip: rect(0, 0, 0, 0);
    overflow: hidden;
    white-space: nowrap;
  }

  .astryx-field-label__info-tip--hidden.astryx-info-tip__trigger:focus-visible {
    position: relative;
    clip: auto;
    overflow: visible;
  }
}
</style>
