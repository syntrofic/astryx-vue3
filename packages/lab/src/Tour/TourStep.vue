<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {getTestId} from '../internal/testId';
import {computed, h, inject, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, unref, useId, useTemplateRef, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Heading} from '@syntrofic/core/Heading';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {Layer, useLayerDismissal} from '@syntrofic/core/Layer';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {isVisiblyFocusable} from '@syntrofic/core/composables';
import {prepareFocusReturnOnRemoval, useInteractionModalityTracking} from '@syntrofic/core/internal/touch';
import {focusOutlineProps} from '@syntrofic/core/utils';
import {tourContext} from './TourContext';
import type {TourStepProps} from './Tour.types';

const props = withDefaults(defineProps<TourStepProps>(), {placement: 'below', alignment: 'start'});
const tour = inject(tourContext, null);
const id = useId();
const headingId = useId();
const isActive = computed(() => tour?.activeStepId === id);
const isFirst = computed(() => (tour?.activeStepIndex ?? 0) <= 0);
const isLast = computed(() => tour != null && tour.stepCount > 0 && tour.activeStepIndex === tour.stepCount - 1);
const target = computed(() => {
  const value = unref(props.targetRef);
  return value && 'current' in value ? value.current : value;
});
const overlay = ref<HTMLDivElement | null>(null);
const highlight = ref<HTMLDivElement | null>(null);
const region = ref<HTMLElement | null>(null);
const callout = useTemplateRef<InstanceType<typeof Layer>>('callout');
const rect = shallowRef<{top: string; left: string; width: string; height: string; borderRadius: string}>();
const highlighted = ref(false);
const modality = useInteractionModalityTracking();
const focus = focusOutlineProps.focusVisible();
const HeadingText = () => props.heading;
const ringPadding = 4;
let unregister: (() => void) | undefined;
let returnFocus: ReturnType<typeof prepareFocusReturnOnRemoval> | undefined;
let cancelFocus: (() => void) | undefined;
let lastTarget: HTMLElement | null = null;

onMounted(() => { unregister = tour?.registerStep(id); });
onBeforeUnmount(() => {
  finish();
  unregister?.();
});

useLayerDismissal({
  isActive,
  onDismiss: () => tour?.dismiss('escape'),
  getContainer: () => callout.value?.el ?? null,
});

function finish() {
  cancelFocus?.();
  cancelFocus = undefined;
  if (tour?.activeStepId == null) {
    const restore = returnFocus;
    const previousTarget = lastTarget;
    const opener = tour?.getOpener() ?? null;
    if (restore) void nextTick(() => {
      if (tour?.activeStepId != null) return;
      const canReturnToTarget = previousTarget?.isConnected && previousTarget.tabIndex >= 0 &&
        !previousTarget.matches(':disabled') && isVisiblyFocusable(previousTarget);
      restore(canReturnToTarget ? previousTarget : opener);
    });
  }
  returnFocus = undefined;
}

watch(isActive, active => {
  if (!active) finish();
}, {flush: 'pre'});

watch([isActive, target], ([active, element], _, cleanup) => {
  if (!active || !element) {
    rect.value = undefined;
    return;
  }
  lastTarget = element;
  const view = element.ownerDocument.defaultView;
  if (!view) return;
  const measure = () => {
    const box = element.getBoundingClientRect();
    rect.value = {
      top: `${box.top - ringPadding}px`,
      left: `${box.left - ringPadding}px`,
      width: `${box.width + ringPadding * 2}px`,
      height: `${box.height + ringPadding * 2}px`,
      borderRadius: view.getComputedStyle(element).borderRadius || '0px',
    };
  };
  measure();
  view.addEventListener('scroll', measure, true);
  view.addEventListener('resize', measure);
  cleanup(() => {
    view.removeEventListener('scroll', measure, true);
    view.removeEventListener('resize', measure);
  });
}, {flush: 'post'});

watch(overlay, (element, _, cleanup) => {
  highlighted.value = false;
  if (!element) return;
  if (typeof element.showPopover === 'function') {
    element.showPopover();
    cleanup(() => {
      if (element.isConnected && element.matches(':popover-open')) element.hidePopover();
    });
  } else {
    element.style.display = 'block';
  }
  highlighted.value = true;
}, {flush: 'post'});

watch(region, (element, _previous, cleanup) => {
  if (!element) return;
  const stopTracking = modality.ref(element);
  if (stopTracking) cleanup(stopTracking);
  returnFocus = prepareFocusReturnOnRemoval(element);
}, {flush: 'post'});

function focusCallout(layer: HTMLElement) {
  cancelFocus?.();
  const view = layer.ownerDocument.defaultView;
  if (!view) return;
  const frame = view.requestAnimationFrame(() => {
    if (isActive.value) region.value?.focus({preventScroll: true});
  });
  cancelFocus = () => view.cancelAnimationFrame(frame);
}
</script>

<template>
  <template v-if="isActive && tour">
    <div ref="overlay" popover="manual" class="astryx-tour-step__overlay"
      :class="{'astryx-tour-step__overlay--interactive': tour.hasBackdrop}"
      :data-testid="tour.hasBackdrop ? 'tour-backdrop' : undefined" aria-hidden="true"
      @click="tour.hasBackdrop && tour.dismiss('backdrop')">
      <div ref="highlight" data-testid="tour-highlight" class="astryx-tour-step__highlight"
        :class="{'astryx-tour-step__highlight--cutout': tour.hasBackdrop}"
        :style="rect ?? {opacity: 0}" />
    </div>
    <Layer v-if="highlighted" ref="callout" :open="true" :anchor="highlight" :placement="placement" :alignment="alignment" :teleport-to="null"
      offset="var(--spacing-1)" :class-name="`astryx-tour-step__callout--${placement}`"
      :return-focus="false" :dismiss-on-outside-press="false" :is-dismissal-enabled="false" @presented="focusCallout">
      <section ref="region" :aria-labelledby="headingId" tabindex="-1" v-bind="focus"
        :data-testid="getTestId(props)" class="astryx-tour-step__surface">
        <div class="astryx-tour-step__content">
          <VStack :gap="1">
            <HStack :gap="2" :xstyle="{alignItems: 'flex-start', justifyContent: 'space-between'}">
              <Heading :id="headingId" :level="4"><HeadingText /></Heading>
              <IconButton variant="ghost" size="sm" label="Close tour" :icon="h(Icon, {icon: 'close', size: 'sm'})"
                :on-click="() => tour?.dismiss('close')" />
            </HStack>
            <Text v-if="$slots.default" type="body"><slot /></Text>
          </VStack>
          <HStack :gap="2" :xstyle="{alignItems: 'center', justifyContent: 'space-between'}">
            <Text v-if="tour.isStepCountShown && tour.stepCount > 0" type="supporting" color="secondary">
              {{ tour.activeStepIndex + 1 }} of {{ tour.stepCount }}
            </Text>
            <span v-else />
            <HStack :gap="2">
              <Button v-if="!isFirst" variant="ghost" size="sm" label="Back" :on-click="tour.previous" />
              <Button variant="primary" size="sm" :label="isLast ? 'Done' : 'Next'" :on-click="tour.next" />
            </HStack>
          </HStack>
        </div>
      </section>
    </Layer>
  </template>
</template>

<style>
@layer astryx-base {
  .astryx-tour-step__overlay {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    overflow: visible;
    pointer-events: none;
  }
  .astryx-tour-step__overlay--interactive { pointer-events: auto; }
  .astryx-tour-step__highlight {
    position: absolute;
    pointer-events: none;
    box-shadow: 0 0 0 2px var(--color-background-surface), 0 0 0 4px var(--color-accent);
    transition: top var(--duration-fast) var(--ease-standard), left var(--duration-fast) var(--ease-standard),
      width var(--duration-fast) var(--ease-standard), height var(--duration-fast) var(--ease-standard);
  }
  .astryx-tour-step__highlight--cutout {
    box-shadow: 0 0 0 2px var(--color-background-surface), 0 0 0 4px var(--color-accent), 0 0 0 9999px var(--color-overlay);
  }
  .astryx-tour-step__surface {
    background: var(--color-background-popover);
    border-radius: var(--radius-container);
    box-shadow: var(--shadow-low);
    padding: var(--spacing-3);
  }
  .astryx-tour-step__content { display: flex; flex-direction: column; gap: var(--spacing-3); max-width: 320px; }
  .astryx-layer__root.astryx-tour-step__callout--below { margin-block-start: var(--spacing-2); }
  .astryx-layer__root.astryx-tour-step__callout--above { margin-block-end: var(--spacing-2); }
  .astryx-layer__root.astryx-tour-step__callout--start { margin-inline-end: var(--spacing-2); }
  .astryx-layer__root.astryx-tour-step__callout--end { margin-inline-start: var(--spacing-2); }
}
</style>
