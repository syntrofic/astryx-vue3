<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onBeforeUnmount, onMounted, provide, shallowRef, watch, type CSSProperties} from 'vue';
import {BottomSheet} from '../BottomSheet';
import {BottomSheetEscapeContext} from '../BottomSheet/bottomSheetEscape';
import {Button} from '../Button';
import {closestAlongFlatTree, containsAlongFlatTree, deepActiveElementFor} from '../../composables/flatTree';
import {getFocusableElements, isDisabledWithin, preferTabStops} from '../../composables/focusableSelector';
import {isHTMLElement} from '../../composables/nodeType';
import type {XStyle} from '../../utils';
import type {SpacingStep} from './Popover.types';

defineOptions({inheritAttrs: false});
const props = defineProps<{
  open: boolean;
  id: string;
  label: string;
  padding: SpacingStep;
  hasCloseButton: boolean;
  closeButtonLabel: string;
  hasEscapeDismiss: boolean;
  finalFocusRef: {current: HTMLElement | null};
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
  dataTestid?: string;
}>();
const emit = defineEmits<{
  openChange: [open: boolean];
  settled: [];
  surfaceChange: [surface: HTMLElement | null];
}>();
provide(BottomSheetEscapeContext, computed(() => props.hasEscapeDismiss));

const sheet = shallowRef<InstanceType<typeof BottomSheet> | null>(null);
const panel = computed(() => sheet.value?.el() ?? null);
watch(panel, surface => emit('surfaceChange', surface), {flush: 'post'});
onBeforeUnmount(() => emit('surfaceChange', null));
onMounted(() => {
  // An opening can be cancelled before the async sheet chunk resolves.
  if (!props.open) emit('settled');
});
watch([() => props.open, panel], ([open, element], _, onCleanup) => {
  if (!open || !element) return;
  const view = element.ownerDocument.defaultView;
  if (!view) return;
  function focusContent() {
    const dialog = sheet.value?.dialogEl;
    if (!props.open || panel.value !== element || !dialog?.open || dialog.hasAttribute('inert')) return;
    const active = deepActiveElementFor(element);
    const fallbackClose = '[data-astryx-popover-fallback-close]';
    if (active !== element && containsAlongFlatTree(element, active) &&
        !closestAlongFlatTree(active, fallbackClose)) return;

    const target = element.querySelector<HTMLElement>('[data-autofocus]') ??
      preferTabStops(getFocusableElements(element).filter(candidate =>
        candidate.parentElement !== element &&
        closestAlongFlatTree(candidate, 'dialog') === dialog &&
        !closestAlongFlatTree(candidate, fallbackClose) &&
        !isDisabledWithin(candidate, element),
      ))[0];
    if (target) {
      target.focus({preventScroll: true});
      return;
    }
    const scroller = Array.from(element.children).find((child): child is HTMLElement =>
      isHTMLElement(child) && child.getAttribute('role') === 'group');
    if (!scroller) return;
    if (!scroller.hasAttribute('tabindex')) scroller.tabIndex = -1;
    scroller.focus({preventScroll: true});
  }
  if (typeof view.requestAnimationFrame === 'function') {
    const frame = view.requestAnimationFrame(focusContent);
    onCleanup(() => view.cancelAnimationFrame(frame));
  } else {
    const timer = view.setTimeout(focusContent, 0);
    onCleanup(() => view.clearTimeout(timer));
  }
}, {flush: 'post'});
watch(() => props.open, (open, _prior, onCleanup) => {
  if (open) return;
  const dialog = sheet.value?.dialogEl;
  const settle = () => {
    if (!props.open) emit('settled');
  };
  if (dialog?.open) {
    dialog.addEventListener('close', settle, {once: true});
    onCleanup(() => dialog.removeEventListener('close', settle));
  } else {
    settle();
  }
}, {flush: 'post'});
</script>

<template>
  <BottomSheet
    :id="id"
    ref="sheet"
    :is-open="open"
    :label="label"
    :final-focus-ref="finalFocusRef"
    :padding="padding"
    :xstyle="xstyle"
    :class-name="className"
    :style="style"
    :data-testid="dataTestid"
    height="tall"
    purpose="info"
    @open-change="emit('openChange', $event)">
    <slot />
    <Button
      v-if="hasCloseButton"
      :label="closeButtonLabel"
      variant="secondary"
      data-astryx-popover-fallback-close=""
      class="astryx-popover__sheet-fallback-close"
      @click="emit('openChange', false)" />
  </BottomSheet>
</template>
