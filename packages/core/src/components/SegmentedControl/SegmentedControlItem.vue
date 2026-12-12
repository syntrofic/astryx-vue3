<template>
  <button
    ref="rootEl"
    v-bind="rootAttrs"
    :class="rootClass"
    type="button"
    role="radio"
    :aria-checked="isSelected ? 'true' : 'false'"
    :aria-disabled="isItemDisabled || undefined"
    :aria-label="isLabelHidden ? label : undefined"
    :aria-describedby="describedBy"
    :data-value="value"
    :data-astryx-segment-disabled="isOwnDisabled ? '' : undefined"
    :tabindex="isSelected ? 0 : -1"
    @click="handleClick">
    <span v-if="hasIcon" :class="iconClass">
      <slot name="icon">
        <RenderedIcon />
      </slot>
    </span>
    <span v-if="!isLabelHidden" class="astryx-segmented-control-item__label astryx-text__page-align" :dir="cutTextDirection(label)" data-astryx-segment-title>
      <slot>{{ label }}</slot>
    </span>
  </button>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SegmentedControl/SegmentedControlItem.tsx（297 行）

/**
 * @file SegmentedControlItem.vue
 * @input props: value / label / isLabelHidden / icon / isDisabled / onClick / xstyle
 *   插槽：#icon / 默认（label）
 * @output `<button class="astryx-segmented-control-item" type="button"
 *   role="radio" aria-checked data-size data-selected? data-disabled?>`；
 *   icon 前置、label 单行截断，data-astryx-segment-title 供触屏 title 定位。
 * @position 分段项；必须位于 SegmentedControl 内（否则与官方一样抛错）。
 *
 * 行为逐条对齐官方：
 * - radio 语义：role="radio" + aria-checked（true/false 都输出）；
 * - 选中/禁用由 context + 自身 isDisabled 推导；
 * - consumer onClick 先执行，preventDefault() 可阻止选中；禁用项不调用 consumer；
 * - 未选中且未禁用时展开 `data-astryx-pressable`（控制器写 data-astryx-press）；
 * - 选中项 tabIndex=0（组禁用时也保留 Tab stop），其余 -1（roving tabindex）。
 *
 * focus outline 走 segmented-control-item 的共享 focus 样式（见 index.ts 引入的
 * focus.css）。触摸命中带（useTouchHitArea）已接线（粗指针下 `::after` 带）。
 */

import {cutTextDirection} from '../../utils/textDirection';
import {computed, defineComponent, h, isVNode, shallowRef, useAttrs, useSlots} from 'vue';
import {useHitAreaWatch} from '../../composables/useTouchHitArea';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {focusOutlineStyles} from '../../utils/focusOutline';
import {interactionOverlayStyles} from '../../utils/interactionOverlay';
import {usePressFeedback} from '../../composables';
import {joinAriaIDs} from './aria';
import {useSegmentedControlContext} from './SegmentedControlContext';
import type {SegmentedControlSize} from './SegmentedControlContext';
import type {SegmentedControlItemProps} from './SegmentedControlItem.types';

defineOptions({name: 'AstryxSegmentedControlItem', inheritAttrs: false});

const props = withDefaults(defineProps<SegmentedControlItemProps>(), {
  isLabelHidden: false,
  icon: null,
  isDisabled: false,
  onClick: undefined,
  xstyle: undefined,
});

const slots = useSlots();
const attrs = useAttrs();
const pressable = usePressFeedback();
const ctx = useSegmentedControlContext();

const isSelected = computed(() => ctx.value === props.value);
const isItemDisabled = computed(() => props.isDisabled || ctx.isDisabled);
const isOwnDisabled = computed(() => props.isDisabled);
const isFill = computed(() => ctx.layout === 'fill');
const size = computed<SegmentedControlSize>(() => ctx.size);

// ---------------------------------------------------------------------------
// 内容（icon）
// ---------------------------------------------------------------------------
function isRenderable(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}
const hasIcon = computed(() => slots.icon != null || isRenderable(props.icon));
const RenderedIcon = defineComponent({
  setup: () => () => {
    const icon = props.icon;
    if (icon == null || isVNode(icon) || typeof icon === 'string' || typeof icon === 'number') return icon;
    return h(icon);
  },
});
const iconClass = computed(() =>
  cx('astryx-segmented-control-item__icon', `astryx-segmented-control-item__icon--${size.value}`),
);

// ---------------------------------------------------------------------------
// 交互
// ---------------------------------------------------------------------------
const rootEl = shallowRef<HTMLButtonElement | null>(null);
// 官方 `useTouchHitArea(hasHitArea)`：禁用段不接受轻点，不给命中带；其余段在
// 粗指针下由 `::after` 画不可见命中带（insets 写到段自身，CSS 已就位）。
useHitAreaWatch(rootEl, computed(() => !isItemDisabled.value));

function handleClick(event: MouseEvent): void {
  if (!isItemDisabled.value) props.onClick?.(event);
  if (event.defaultPrevented) return;
  if (!isItemDisabled.value && !isSelected.value) ctx.onChange(props.value);
}

const describedBy = computed(() => {
  const caller = (attrs as Record<string, unknown>)['aria-describedby'];
  return joinAriaIDs(typeof caller === 'string' ? caller : undefined, ctx.disabledReasonID);
});

const pressableAttrs = computed(() =>
  !isSelected.value && !isItemDisabled.value ? pressable : {},
);

// ---------------------------------------------------------------------------
// 根元素属性 / 类
// ---------------------------------------------------------------------------
const themedData = computed(() =>
  themeProps('segmented-control-item', {
    size: size.value,
    selected: isSelected.value ? 'selected' : null,
    disabled: isItemDisabled.value ? 'disabled' : null,
  }),
);

const callerAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    onClick: _onClick,
    'aria-describedby': _describedBy,
    ...rest
  } = attrs as Record<string, unknown> & {class?: unknown; style?: unknown};
  return rest;
});
const callerClass = computed(() => (attrs.class as string | undefined) ?? undefined);

const rootAttrs = computed(() => {
  const out: Record<string, unknown> = {};
  const {class: _themedClass, ...themedAttrs} = themedData.value;
  Object.assign(out, themedAttrs);
  Object.assign(out, callerAttrs.value);
  Object.assign(out, pressableAttrs.value);
  const style = rootStyle.value;
  if (style != null) out['style'] = style;
  return out;
});

// 官方 focusOutlineProps.focusVisible(...) 包住段的样式，并只在按压能改变的段
// （未选中、未禁用）组合 interactionOverlayStyles.backgroundColor。
const rootClass = computed(() =>
  cx(
    themedData.value.class,
    focusOutlineStyles.focusVisible,
    !isSelected.value && !isItemDisabled.value && interactionOverlayStyles.backgroundColor,
    isSelected.value && 'astryx-segmented-control-item--selected',
    isFill.value && 'astryx-segmented-control-item--fill',
    props.isLabelHidden && 'astryx-segmented-control-item--icon-only',
    !isItemDisabled.value && 'astryx-segmented-control-item--hit-area',
    isItemDisabled.value && 'astryx-segmented-control-item--disabled',
    callerClass.value,
  ),
);

const rootStyle = computed(() => toStyle(props.xstyle, attrs.style as XStyle));

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ---- base ---- */
  .astryx-segmented-control-item {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-1);
    padding-inline: var(--spacing-3);
    background-color: transparent;
    border-width: 0;
    border-style: none;
    font-family: inherit;
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    cursor: pointer;
    white-space: nowrap;
    min-width: 0;
    transition-property: color, background-color, box-shadow;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  /* ---- touchHitAreaStyles.layer（官方 internal/touchHitArea.stylex.ts） ----
   * 粗指针下段的 `::after` 是不可见命中带；insets 由 useTouchHitArea 测量写到
   * 段自身上（base 已 position: relative）。 */
  @media (pointer: coarse) {
    .astryx-segmented-control-item--hit-area::after {
      content: '';
      position: absolute;
      inset: calc((var(--astryx-hit-inset-top, 0px) + var(--_hit-border-top, 0px)) * -1) calc((var(--astryx-hit-inset-right, 0px) + var(--_hit-border-right, 0px)) * -1) calc((var(--astryx-hit-inset-bottom, 0px) + var(--_hit-border-bottom, 0px)) * -1) calc((var(--astryx-hit-inset-left, 0px) + var(--_hit-border-left, 0px)) * -1);
      clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px));
    }
  }

  .astryx-segmented-control-item:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* ---- selected ---- */
  .astryx-segmented-control-item--selected {
    forced-color-adjust: none;
    color: var(--color-text-primary);
    font-weight: var(--font-weight-semibold);
    background-color: var(--color-background-surface);
    box-shadow: var(--shadow-low);
  }

  @media (forced-colors: active) {
    .astryx-segmented-control-item--selected {
      color: HighlightText;
      background-color: Highlight;
    }
  }

  /* ---- disabled ---- */
  .astryx-segmented-control-item--disabled {
    cursor: default;
    color: var(--color-text-disabled);
  }

  /* ---- fill / iconOnly ---- */
  .astryx-segmented-control-item--fill {
    flex: 1;
    min-width: 0;
    justify-content: center;
  }

  .astryx-segmented-control-item--icon-only {
    flex-shrink: 0;
  }

  /* ---- icon ---- */
  .astryx-segmented-control-item__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .astryx-segmented-control-item__icon--sm {
    width: 14px;
    height: 14px;
  }

  .astryx-segmented-control-item__icon--md {
    width: 16px;
    height: 16px;
  }

  .astryx-segmented-control-item__icon--lg {
    width: 18px;
    height: 18px;
  }

  /* ---- labelText ---- */
  .astryx-segmented-control-item__label {
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  /* ---- touchPresentation：触屏时脚本负责动画，CSS transition 关掉 ---- */
  .astryx-segmented-control--touch .astryx-segmented-control-item {
    transition-property: none;
  }

  /* ---- sizeStyles ---- */
  .astryx-segmented-control-item[data-size='sm'] {
    height: max(calc(var(--size-element-sm) - 4px), 1lh);
    border-radius: max(0px, calc(var(--_segmented-control-radius) - var(--_segmented-control-padding)));
    padding-inline: var(--spacing-2);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }

  .astryx-segmented-control-item[data-size='md'] {
    height: max(calc(var(--size-element-md) - 4px), 1lh);
    border-radius: max(0px, calc(var(--_segmented-control-radius) - var(--_segmented-control-padding)));
    padding-inline: var(--spacing-3);
  }

  .astryx-segmented-control-item[data-size='lg'] {
    height: max(calc(var(--size-element-lg) - 4px), 1lh);
    border-radius: max(0px, calc(var(--_segmented-control-radius) - var(--_segmented-control-padding)));
    padding-inline: var(--spacing-3);
  }
}
</style>
