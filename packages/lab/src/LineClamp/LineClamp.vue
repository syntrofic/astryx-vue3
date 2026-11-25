<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab LineClamp v0.7.17 (MIT).
import {computed, defineComponent, Fragment, h, mergeProps, onUpdated, shallowRef, useAttrs, watch} from 'vue';
import {focusOutlineStyles, isElement, isHTMLElement, themeProps, toStyle} from '@syntrofic/core';
import {useTruncation} from '@syntrofic/core/Text';
import {TruncationTooltip, useTruncationTooltipInterest} from '@syntrofic/core/internal/line-clamp';
import {flushFocusableClipping, observeClampRoot, ROOT_ATTRIBUTE, syncFocusableClipping} from './focusableClipping';
import type {LineClampProps} from './LineClamp.types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<LineClampProps>(), {as: 'div', hasTruncateTooltip: true, truncateTooltipPlacement: 'above'});
const attrs = useAttrs();
const el = shallowRef<HTMLElement | null>(null);
defineExpose({el});

const lineCount = computed(() => Number.isFinite(props.maxLines) ? Math.max(0, Math.trunc(props.maxLines)) : 0);
// Even a one-line clamp wraps vertically. Measure its hidden height, as for multi-line content.
const {ref: measure, fullText, isTruncated} = useTruncation({
  get maxLines() { return lineCount.value > 0 ? Math.max(lineCount.value, 2) : 0; },
});
const tooltipEnabled = computed(() => props.hasTruncateTooltip && lineCount.value > 0 && isTruncated.value);
const interest = useTruncationTooltipInterest(tooltipEnabled);
const showTooltip = computed(() => tooltipEnabled.value && interest.isWanted.value);
const Fallback = defineComponent({setup: () => () => h(Fragment, null, [props.children])});

function setElement(element: unknown) {
  const root = isHTMLElement(element) ? element : null;
  if (el.value === root) return;
  el.value = root;
  measure(root);
}
watch([el, () => lineCount.value > 0], ([root, isClamped], _, onCleanup) => {
  if (root && isClamped) onCleanup(observeClampRoot(root));
}, {flush: 'post'});
onUpdated(() => {
  if (el.value && lineCount.value > 0) {
    flushFocusableClipping();
    syncFocusableClipping(el.value);
  }
});

function focusOut(event: FocusEvent) {
  interest.onBlur(event);
  if (el.value && lineCount.value > 0) {
    syncFocusableClipping(el.value, isElement(event.relatedTarget) ? event.relatedTarget : null);
  }
}
function rootProps() {
  const {style, ...rest} = attrs;
  return mergeProps(themeProps('line-clamp'), {
    class: [focusOutlineStyles.focusVisible, props.className, lineCount.value > 0 && 'astryx-line-clamp--clamped'],
    [ROOT_ATTRIBUTE]: '',
    tabindex: tooltipEnabled.value ? 0 : undefined,
    onPointerenter: interest.onPointerEnter,
    onPointerleave: interest.onPointerLeave,
    onPointerdown: interest.onPointerDown,
    onFocusin: interest.onFocus,
    onFocusout: focusOut,
  }, rest, {style: [toStyle(props.xstyle), props.style, style, {WebkitLineClamp: lineCount.value || undefined}]});
}
</script>

<template>
  <component :is="as" :ref="setElement" v-bind="rootProps()"><slot><Fallback /></slot></component>
  <TruncationTooltip v-if="showTooltip" :anchor="el" :content="fullText" :placement="truncateTooltipPlacement" :interest="interest" />
</template>

<style>
@layer astryx-base {
  .astryx-line-clamp--clamped { display: -webkit-box; -webkit-box-orient: vertical; overflow: clip; word-break: break-word; overflow-wrap: break-word; }
}
</style>
