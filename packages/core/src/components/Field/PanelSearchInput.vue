<template>
  <div :class="wrapperClass()" :style="wrapperStyle()" @keydown="onContainerKeyDown">
    <div
      :data-keyboard-focus="isKeyboardFocus ? 'true' : undefined"
      class="astryx-field-panel-search__field"
      :class="fieldClasses"
      :style="toStyle(fieldXstyle)">
      <Icon icon="search" size="sm" color="secondary" class="astryx-field-panel-search__icon" />
      <input
        :ref="inputRef"
        type="text"
        enterkeyhint="search"
        autocorrect="off"
        :aria-label="label"
        :placeholder="placeholder"
        :value="value"
        v-bind="inputAttrs()"
        class="astryx-field-panel-search__input"
        @input="handleInput"
        @keydown="onKeyDown"
        @focus="handleFocus"
        @blur="handleBlur" />
      <InputClearButton
        v-if="value !== ''"
        :label="clearLabel"
        @click="handleClear" />
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/PanelSearchInput.tsx（312 行，内部件）

/**
 * @file PanelSearchInput.vue（内部件）
 * @input props: label / clearLabel / placeholder / value / onValueChange /
 *   onKeyDown / onFocus / onBlur / onContainerKeyDown / fieldXstyle /
 *   hasInputBox / xstyle
 * @output 下拉面板顶部的搜索行：放大镜 + 无边框 input + 有值时的清除按钮；
 *   键盘焦点时在圆角盒上画内部焦点环。
 * @position 官方包内部件（Selector / MultiSelector 的搜索行），不对外导出；
 *   本文件同时承载官方 PanelSearchInput styles 的 CSS（parity:css 的 Field 单元
 *   包含该文件的 style keys）。
 *
 */
import {computed, ref, useAttrs} from 'vue';
import type {CSSProperties} from 'vue';
import {mergeRefs} from '../../composables/useMergedRefs';
import {cx, toStyle, type ClassInput, type XStyle} from '../../utils';
import {useInteractionModalityTracking} from '../../utils/interactionModality';
import {Icon} from '../Icon';
import InputClearButton from './InputClearButton.vue';
import {inputWrapperStyles} from './inputStyles';
import {textEntryTraitAttributes} from './textEntryTraits';

defineOptions({name: 'AstryxPanelSearchInput', inheritAttrs: false});

const props = withDefaults(
  defineProps<{
    label: string;
    clearLabel: string;
    placeholder?: string;
    value: string;
    onValueChange?: (value: string) => void;
    onKeyDown?: (event: KeyboardEvent) => void;
    onFocus?: (event: FocusEvent) => void;
    onBlur?: (event: FocusEvent) => void;
    onContainerKeyDown?: (event: KeyboardEvent) => void;
    fieldXstyle?: XStyle;
    hasInputBox?: boolean;
    className?: string;
    xstyle?: XStyle;
  }>(),
  {hasInputBox: false},
);

const emit = defineEmits<{valueChange: [value: string]}>();

const attrs = useAttrs();

const inputEl = ref<HTMLInputElement | null>(null);
const modality = useInteractionModalityTracking();
const inputRef = mergeRefs<HTMLInputElement>(inputEl, modality.ref);
const isKeyboardFocus = ref(false);

// 官方 textEntryTraitAttributes({enterKeyHint:'search', hasAutoCorrect:false}) 的
// 结果在模板里以静态属性输出（enterkeyhint / autocorrect），无额外逻辑。
void textEntryTraitAttributes;

function wrapperClass() {
  return cx('astryx-field-panel-search__wrapper', props.className, attrs.class as ClassInput);
}

function wrapperStyle() {
  const xstyle = toStyle(props.xstyle) as CSSProperties | undefined;
  return attrs.style != null ? [xstyle, attrs.style] : xstyle;
}

function inputAttrs() {
  const {class: _class, style: _style, ...rest} = attrs;
  return rest;
}

const fieldClasses = computed(() =>
  cx(
    props.hasInputBox ? inputWrapperStyles.base : null,
    props.hasInputBox ? inputWrapperStyles.textField : null,
    'astryx-field-panel-search__field--focusable',
  ),
);

function handleFocus(event: FocusEvent): void {
  isKeyboardFocus.value = modality.readModality() === 'keyboard';
  props.onFocus?.(event);
}

function handleBlur(event: FocusEvent): void {
  isKeyboardFocus.value = false;
  props.onBlur?.(event);
}

function emitValue(next: string): void {
  // `emit('valueChange')` 会调用 vnode props 上的 `onValueChange`；手动再调会重复。
  emit('valueChange', next);
}

function handleInput(event: Event): void {
  const target = event.target as HTMLInputElement | null;
  if (target != null) emitValue(target.value);
}

function handleClear(event: MouseEvent): void {
  emitValue('');
  inputEl.value?.focus(event.detail === 0 ? undefined : {preventScroll: true});
}

defineExpose({el: inputEl});
</script>

<style>
@layer astryx-base {
  /* 官方 PanelSearchInput styles.wrapper / field / fieldKeyboardFocus / icon / input。 */
  .astryx-field-panel-search__wrapper {
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-1);
  }

  .astryx-field-panel-search__field {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    width: 100%;
    padding-block: var(--spacing-1-5);
    padding-inline: var(--spacing-2);
    border-radius: var(--radius-element);
    transition-property: box-shadow;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    box-shadow: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-field-panel-search__field {
      transition-duration: 0s;
    }
  }

  /* 官方 fieldKeyboardFocus：只有键盘焦点才在圆角盒上画内部焦点环。
     Vue 版用 `data-keyboard-focus`（官方同样是 data 属性）承载判定。 */
  .astryx-field-panel-search__field[data-keyboard-focus='true'] {
    box-shadow: inset 0 0 0 2px var(--color-accent);
  }

  .astryx-field-panel-search__icon {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }

  .astryx-field-panel-search__input {
    flex-grow: 1;
    flex-shrink: 1;
    min-width: 0;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: var(--color-text-primary);
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    outline: none;
  }

  /* iOS 聚焦时不缩放（只有 iOS WebKit 实现 -webkit-touch-callout）。 */
  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-field-panel-search__input {
        font-size: max(1rem, var(--text-label-size));
      }
    }
  }

  .astryx-field-panel-search__input::placeholder {
    color: var(--color-text-secondary);
  }
}
</style>
