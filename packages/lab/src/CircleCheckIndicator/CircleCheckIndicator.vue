<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {useAttrs, useSlots, useTemplateRef, type StyleValue} from 'vue';
import {cx, hasRenderableSlot, themeProps, toStyle, type CheckboxIndicatorProps, type ClassInput} from '@syntrofic/core';
import {indicatorPressScope} from '@syntrofic/core/internal/indicatorPress.stylex';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<CheckboxIndicatorProps>(), {size: 'md', isDisabled: false});
const slots = useSlots();
const attrs = useAttrs();
function circleAttrs() {
  const {class: callerClass, className, style, ...rest} = attrs;
  const theme = themeProps('circle-check-indicator', {
    size: props.size,
    checked: props.state === 'unchecked' ? null : props.state,
    disabled: props.isDisabled ? 'disabled' : null,
  });
  return {
    ...rest,
    ...indicatorPressScope,
    ...theme,
    class: cx(theme.class, callerClass as ClassInput, className as ClassInput),
    style: [toStyle(props.xstyle), style as StyleValue],
    'aria-hidden': 'true' as const,
  };
}
const el = useTemplateRef<HTMLSpanElement>('el');
defineExpose({el});
</script>

<template>
  <span ref="el" v-bind="circleAttrs()">
    <slot v-if="hasRenderableSlot(slots)" />
    <template v-else>
      <svg v-bind="themeProps('circle-check-indicator-check', {size})" viewBox="0 0 10 10">
        <path d="M0.75 5.25L3.75 9.25L9.25 0.75" stroke="currentColor" stroke-width="1.5"
          fill="none" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span v-bind="themeProps('circle-check-indicator-dash', {size})" />
    </template>
  </span>
</template>

<style>
@layer astryx-base {
  .astryx-circle-check-indicator {
    --_circle-diameter: 21.8px;
    --_circle-stroke: 1.54px;
    --_circle-check-size: 9px;
    --_circle-check-offset-y: 1px;
    --_circle-dash-height: 1.35px;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: var(--_circle-diameter);
    height: var(--_circle-diameter);
    border-radius: var(--radius-full);
    border: 0 none transparent;
    box-shadow: inset 0 0 0 var(--_circle-stroke) var(--color-border-emphasized);
    background-color: transparent;
    transition: background-color var(--duration-fast) var(--ease-standard), box-shadow var(--duration-fast) var(--ease-standard);
  }
  .astryx-circle-check-indicator[data-size="sm"] {
    --_circle-diameter: 18px;
    --_circle-stroke: 1.27px;
    --_circle-check-size: 8px;
    --_circle-check-offset-y: .83px;
    --_circle-dash-height: 1.2px;
  }
  .astryx-circle-check-indicator[data-checked] {
    color: var(--color-on-accent);
    box-shadow: none;
    background-color: var(--color-accent);
  }
  .astryx-circle-check-indicator[data-disabled] { opacity: .5; }
  .astryx-circle-check-indicator:not([data-disabled]) { position: relative; }
  .astryx-circle-check-indicator:not([data-disabled])::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: var(--radius-full);
    pointer-events: none;
    background-image: var(--_indicator-press-image, none);
  }
  @media (hover: hover) {
    [data-astryx-indicator-scope]:hover .astryx-circle-check-indicator:not([data-disabled], [data-checked]) {
      box-shadow: inset 0 0 0 var(--_circle-stroke) color-mix(in srgb, var(--color-border-emphasized), var(--color-tint-hover) 20%);
    }
    [data-astryx-indicator-scope]:hover .astryx-circle-check-indicator[data-checked]:not([data-disabled]) {
      background-color: color-mix(in srgb, var(--color-accent), var(--color-tint-hover) 15%);
    }
  }
  @media not (pointer: coarse) {
    [data-astryx-indicator-scope]:active .astryx-circle-check-indicator:not([data-disabled])::after {
      background-color: var(--_indicator-active-press, var(--color-overlay-pressed));
    }
  }
  .astryx-circle-check-indicator-check,
  .astryx-circle-check-indicator-dash { display: none; flex-shrink: 0; width: var(--_circle-check-size); }
  .astryx-circle-check-indicator-check {
    height: var(--_circle-check-size);
    translate: 0 var(--_circle-check-offset-y);
    overflow: visible;
    color: var(--color-on-accent);
  }
  .astryx-circle-check-indicator-dash {
    height: var(--_circle-dash-height);
    border-radius: var(--radius-full);
    background-color: var(--color-on-accent);
  }
  [data-checked="checked"] > .astryx-circle-check-indicator-check,
  [data-checked="indeterminate"] > .astryx-circle-check-indicator-dash { display: block; }
  @media (prefers-reduced-motion: reduce) {
    .astryx-circle-check-indicator { transition-duration: 0s; }
  }
  @media (forced-colors: active) {
    .astryx-circle-check-indicator { border: 1px solid CanvasText; }
    .astryx-circle-check-indicator-check { color: CanvasText; }
    .astryx-circle-check-indicator-dash { background-color: CanvasText; }
  }
}
</style>
