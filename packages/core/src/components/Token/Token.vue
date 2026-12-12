<template>
  <component
    :is="rootTag"
    ref="root"
    v-bind="rootAttrs"
    :class="[rootClass, props.className, $attrs.class]"
    @click="handleRootClick"
    @keydown="handleRootKeyDown"
    @mouseup="handleRootMouseUp"
    @pointerdown="handleRootPointerDown">
    <slot name="icon">
      <IconContent v-if="icon != null" />
    </slot>
    <component
      v-if="hasInnerAction"
      :is="innerTag"
      ref="action"
      v-bind="actionAttrs"
      data-astryx-focus-owner=""
      class="astryx-token__control"
      @click="handleActionClick"
      @keydown="handleActionKeyDown">
      <span :dir="labelDir" :class="[labelClass, labelDir && 'astryx-text__page-align']">{{ label }}</span>
    </component>
    <span v-else :dir="labelDir" :class="[labelClass, labelDir && 'astryx-text__page-align']">{{ label }}</span>
    <span v-if="$slots.end || (endContent != null && endContent !== '' && typeof endContent !== 'boolean')" class="astryx-token__end">
      <slot name="end"><EndContent /></slot>
    </span>
    <button
      v-if="onRemove != null"
      type="button"
      :aria-label="removeLabel"
      :aria-disabled="isDisabled || undefined"
      v-bind="pressable" data-astryx-token-remove=""
      class="astryx-token__remove"
      @click="handleRemove"
      @keydown="handleActionKeyDown">
      <Icon icon="close" size="xsm" color="inherit" />
    </button>
  </component>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Token/Token.tsx（631 行）+ TokenLink.tsx

/**
 * @file Token.vue
 * @input props: label / size / color / icon / isDisabled / onRemove / onClick /
 *   href / description / endContent / isLabelHidden / xstyle
 * @output 非交互 span、链接，或含主动作和独立移除按钮的容器。
 * @position Token 单项实现。
 *
 * 行为逐条对齐官方主分支：
 * - 颜色/尺寸 → data-color / data-size（主题契约）；禁用 → data-disabled="disabled"
 *   + opacity/pointer-events；
 * - isLabelHidden → 根元素 aria-label，label span 视觉隐藏；
 * - description → aria-description；endContent 在 label 后；
 * - 移除按钮使用组件翻译器，链接通过 LinkProvider 解析组件。
 */

import {cutTextDirection} from '../../utils/textDirection';
import {computed, defineComponent, inject, useAttrs, useTemplateRef} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {useInteractiveRole, usePressFeedback} from '../../composables';
import {cancelNestedPress, useClickableContainer} from '../../composables/useClickableContainer';
import {isElement} from '../../composables/nodeType';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Token/Token.generated';
import {Icon} from '../Icon';
import {resolveAnchor} from '../Layer/resolveAnchor';
import {useLinkComponent} from '../Link';
import {TokenNamingContext} from './TokenNamingContext';
import type {TokenProps} from './Token.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxToken', inheritAttrs: false});

const props = withDefaults(defineProps<TokenProps>(), {
  size: 'md',
  color: 'default',
  icon: null,
  isDisabled: false,
  onRemove: undefined,
  onClick: undefined,
  href: undefined,
  description: undefined,
  endContent: null,
  isLabelHidden: false,
  xstyle: undefined,
});

const attrs = useAttrs();
const t = useComponentTranslator();
const pressable = usePressFeedback();
const linkComponent = useLinkComponent();
const role = useInteractiveRole({
  href: () => props.href,
  onClick: () => props.onClick,
  isDisabled: () => props.isDisabled,
});
// 官方 `use(TokenNamingContext)`：可见文本超出 label 的 token（PowerSearch
// 把值渲染在 endContent）由调用方提供 action/remove 按钮的命名。
const naming = inject(TokenNamingContext, null);

const hasClick = computed(() => props.onClick != null || role.value === 'button');
const isDisabledLink = computed(() => props.href != null && props.isDisabled && !hasClick.value);
const isLink = computed(() => role.value === 'link' || isDisabledLink.value);
const hasInnerLink = computed(() => isLink.value && props.onRemove != null);
const hasInnerButton = computed(() => !isLink.value && hasClick.value);
const hasInnerAction = computed(() => hasInnerLink.value || hasInnerButton.value);
const rootTag = computed(() => {
  if (!isLink.value || hasInnerLink.value) return 'span';
  return isDisabledLink.value ? 'a' : linkComponent.value;
});
const innerTag = computed(() => hasInnerLink.value
  ? isDisabledLink.value ? 'a' : linkComponent.value
  : 'button');

// 官方：remove 按钮以 `naming?.removeName ?? label` 命名（remove 措辞仍随
// catalog，各 locale 保持自己的语序）。
const removeLabel = computed(() =>
  t('@astryx.token.remove', {label: naming?.removeName ?? props.label}),
);
const labelDir = computed(() => cutTextDirection(props.label));
const IconContent = defineComponent({setup: () => () => props.icon});
const EndContent = defineComponent({setup: () => () => props.endContent});

const root = useTemplateRef<unknown>('root');
const action = useTemplateRef<unknown>('action');
const rootEl = computed(() => resolveAnchor(root.value));
const actionEl = computed(() => resolveAnchor(action.value));
const compositeLink = computed(() => hasInnerLink.value ? rootEl.value : null);
const surfaceLink = useClickableContainer(() => ({
  containerRef: compositeLink,
  interactiveRef: actionEl,
  href: props.href,
  disabled: props.isDisabled,
}));

const labelClass = computed(() =>
  cx('astryx-token__label', props.isLabelHidden && 'astryx-token__label--hidden'),
);

function suppressClick(event: MouseEvent): void {
  event.preventDefault();
  event.stopPropagation();
}

function handleActionClick(event: MouseEvent): void {
  if (props.isDisabled) suppressClick(event);
  else props.onClick?.(event);
}

function handleActionKeyDown(event: KeyboardEvent): void {
  if (props.isDisabled && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
  }
}

function handleRemove(event: MouseEvent): void {
  event.stopPropagation();
  if (props.isDisabled) event.preventDefault();
  else props.onRemove?.(event);
}

function callListener(event: Event, name: string, camelName: string): void {
  const listener = attrs[name] ?? attrs[camelName];
  for (const each of Array.isArray(listener) ? listener : [listener]) {
    if (typeof each === 'function') each(event);
  }
}

function handleRootClick(event: MouseEvent): void {
  if (hasInnerLink.value) {
    surfaceLink.onClick(event);
  } else if (isLink.value) {
    handleActionClick(event);
  } else if (hasInnerButton.value && !props.isDisabled && isElement(event.target) && !event.target.closest('button, a')) {
    props.onClick?.(event);
  }
}

function handleRootKeyDown(event: KeyboardEvent): void {
  if (isDisabledLink.value && !hasInnerLink.value) handleActionKeyDown(event);
  callListener(event, 'onKeydown', 'onKeyDown');
}

function handleRootMouseUp(event: MouseEvent): void {
  callListener(event, 'onMouseup', 'onMouseUp');
  if (!event.defaultPrevented && hasInnerLink.value) surfaceLink.onMouseUp(event);
}

function handleRootPointerDown(event: PointerEvent): void {
  callListener(event, 'onPointerdown', 'onPointerDown');
  if (hasInnerLink.value && !event.defaultPrevented) surfaceLink.onPointerDown(event);
  else if (hasInnerButton.value && !props.isDisabled) cancelNestedPress(event, rootEl.value, actionEl.value);
}

// ---------------------------------------------------------------------------
// 根元素属性 / 类
// ---------------------------------------------------------------------------
const themedData = computed(() =>
  themeProps('token', {
    color: props.color,
    size: props.size,
    disabled: props.isDisabled ? 'disabled' : null,
  }),
);

const splitAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    onKeydown: _keydown,
    onKeyDown: _keyDown,
    onMouseup: _mouseup,
    onMouseUp: _mouseUp,
    onPointerdown: _pointerdown,
    onPointerDown: _pointerDown,
    'aria-labelledby': labelledBy,
    'aria-describedby': describedBy,
    'aria-haspopup': hasPopup,
    'aria-expanded': expanded,
    'aria-pressed': pressed,
    ...rest
  } = attrs;
  return {rest, naming: {
    'aria-labelledby': labelledBy,
    'aria-describedby': describedBy,
    'aria-haspopup': hasPopup,
    'aria-expanded': expanded,
    'aria-pressed': pressed,
  }};
});

const disabledLinkAttrs = {role: 'link', 'aria-disabled': true, tabindex: 0} as const;
const actionAttrs = computed(() => {
  if (hasInnerLink.value) {
    return isDisabledLink.value ? disabledLinkAttrs : {href: props.href};
  }
  // 官方内层 button：`aria-label={ariaLabelledBy == null ? naming?.actionName
  // : undefined}`——只有调用方没有给 aria-labelledby 时才用命名 context 的
  // actionName 命名主动作。
  const labelledBy = splitAttrs.value.naming['aria-labelledby'];
  const actionName =
    labelledBy == null ? naming?.actionName : undefined;
  return {
    type: 'button',
    ...(actionName != null ? {'aria-label': actionName} : null),
    ...splitAttrs.value.naming,
    'aria-disabled': props.isDisabled || undefined,
  };
});

const rootAttrs = computed(() => {
  const {class: _themedClass, ...themedAttrs} = themedData.value;
  const out: Record<string, unknown> = {...splitAttrs.value.rest, ...themedAttrs};
  if (!hasInnerButton.value) Object.assign(out, splitAttrs.value.naming);
  if (isLink.value && !hasInnerLink.value) {
    if (isDisabledLink.value) Object.assign(out, disabledLinkAttrs);
    else out.href = props.href;
  }
  if (hasInnerAction.value || (isLink.value && !isDisabledLink.value)) Object.assign(out, pressable);
  if (props.isLabelHidden) out['aria-label'] = props.label;
  if (props.description != null) out['aria-description'] = props.description;
  out['data-color'] = props.color;
  out['data-size'] = props.size;
  out['data-disabled'] = props.isDisabled ? 'disabled' : undefined;
  const style = rootStyle.value;
  if (style != null) out['style'] = style;
  return out;
});

const rootClass = computed(() =>
  cx(
    themedData.value.class,
    props.isDisabled && 'astryx-token--disabled',
    (isLink.value || hasClick.value) && 'astryx-token--interactive',
    // 容器分支（内部渲染 owner 控件 = 官方 focusWithinOwner 臂）：Token.tsx
    // L505-516 / L560-571 —— 只有带内层 button/link 的 token 才组合 owner 环；
    // 纯展示 token 无任何环类，链接根 token 用 focusVisible 自环。
    hasInnerAction.value && 'astryx-token--inner-action',
    props.isLabelHidden && 'astryx-token--label-hidden',
  ),
);

const rootStyle = computed(() => toStyle(props.xstyle, attrs.style as XStyle));
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  .astryx-token__end {
    display: inline-flex;
    align-items: center;
    min-width: 0;
    overflow: hidden;
    padding: calc(var(--focus-outline-width) + var(--focus-outline-offset));
    margin: calc(-1 * (var(--focus-outline-width) + var(--focus-outline-offset)));
  }
  .astryx-token__end:empty { display: none; }
  /* ---- base ---- */
  .astryx-token {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-1);
    padding-block: 0;
    border-width: 0;
    border-style: none;
    border-radius: var(--radius-inner);
    font-family: inherit;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--font-weight-medium);
    white-space: nowrap;
    text-decoration: none;
    max-width: 100%;
    overflow: hidden;
  }

  /* ---- label ---- */
  .astryx-token__label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
    unicode-bidi: isolate;
  }

  /* ---- interactive / disabled ---- */
  .astryx-token--interactive {
    cursor: pointer;
    transition-property: background-image;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  .astryx-token--interactive:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-token--disabled {
    cursor: default;
    opacity: 0.5;
    pointer-events: none;
  }

  /* ---- labelHidden ---- */
  .astryx-token__label--hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border-width: 0;
  }

  /* ---- invisibleButton ---- */
  .astryx-token__control {
    cursor: inherit;
    color: inherit;
    outline: none;
    overflow: hidden;
    min-width: 0;
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-1);
    padding: 0;
    border-width: 0;
    background-color: transparent;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    font-weight: inherit;
    text-decoration: none;
  }

  .astryx-token__control:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* ---- removeButton ---- */
  .astryx-token__remove {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    position: relative;
    padding: 0;
    margin-inline-end: calc(-1 * var(--spacing-1));
    cursor: pointer;
    border-radius: var(--radius-full);
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    color: inherit;
    border-width: 0;
    background-color: transparent;
  }

  .astryx-token__remove:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-token__remove::after {
    content: '';
    position: absolute;
    inset: -4px;
  }

  /* ---- sizes ---- */
  .astryx-token[data-size='sm'] {
    height: calc(var(--size-element-sm) - 8px);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    padding-inline: var(--spacing-2);
  }

  .astryx-token[data-size='md'] {
    height: calc(var(--size-element-md) - 8px);
    padding-inline: var(--spacing-2);
  }

  .astryx-token[data-size='lg'] {
    height: calc(var(--size-element-lg) - 8px);
    padding-inline: var(--spacing-2);
  }

  /* ---- colors ---- */
  .astryx-token[data-color='default'] {
    background-color: var(--color-neutral);
    color: var(--color-text-primary);
  }

  .astryx-token[data-color='red'] {
    background-color: var(--color-background-red);
    color: var(--color-text-red);
  }

  .astryx-token[data-color='orange'] {
    background-color: var(--color-background-orange);
    color: var(--color-text-orange);
  }

  .astryx-token[data-color='yellow'] {
    background-color: var(--color-background-yellow);
    color: var(--color-text-yellow);
  }

  .astryx-token[data-color='green'] {
    background-color: var(--color-background-green);
    color: var(--color-text-green);
  }

  .astryx-token[data-color='teal'] {
    background-color: var(--color-background-teal);
    color: var(--color-text-teal);
  }

  .astryx-token[data-color='cyan'] {
    background-color: var(--color-background-cyan);
    color: var(--color-text-cyan);
  }

  .astryx-token[data-color='blue'] {
    background-color: var(--color-background-blue);
    color: var(--color-text-blue);
  }

  .astryx-token[data-color='purple'] {
    background-color: var(--color-background-purple);
    color: var(--color-text-purple);
  }

  .astryx-token[data-color='pink'] {
    background-color: var(--color-background-pink);
    color: var(--color-text-pink);
  }

  .astryx-token[data-color='gray'] {
    background-color: var(--color-background-gray);
    color: var(--color-text-gray);
  }
}
</style>
