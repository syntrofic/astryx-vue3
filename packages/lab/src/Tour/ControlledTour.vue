<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab 0.7.23 Tour/Tour.tsx.
import {
  computed, h, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef,
  useAttrs, useId, watch, watchPostEffect, type FunctionalComponent,
} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Heading} from '@syntrofic/core/Heading';
import {useAnnounce} from '@syntrofic/core/hooks';
import {useTranslator} from '@syntrofic/core/i18n';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {
  containsAlongFlatTree, deepActiveElement, getActiveModalOutlet, isHTMLElement,
  isShownAsPopover, layerClickBoundary, matchesMediaQuery, takesFocusAsIs, usePopoverInternal,
} from '@syntrofic/core/internal/tour';
import {useLayerDismissal} from '@syntrofic/core/Layer';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {cx, devWarn, focusOutlineProps, isRenderable, themeProps} from '@syntrofic/core/utils';
import {
  createTourFocusEntry, hostAround, isInDocument, isOpenHost, layerOf, nextSurvivor, readAnchor,
  readableText, ringRadiusFor, uniqueSteps,
} from './tourFocus';
import type {TourProps, TourStep} from './Tour.types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<TourProps>(), {missingAnchorBehavior: 'center', hasScrollIntoView: true});
const attrs = useAttrs();
const t = useTranslator();
const announce = useAnnounce();
const titleId = useId();
const bodyId = useId();
const countId = useId();
const focus = focusOutlineProps.focusVisible();
const overlay = shallowRef<HTMLDivElement | null>(null);
const heading = shallowRef<{el?: HTMLElement | null} | null>(null);
const ready = ref(false);
const steps = computed(() => uniqueSteps(props.steps));
const effectiveId = ref<string | null>(null);
const pending = ref(false);
const host = shallowRef<Element | null>(null);
const anchorState = ref<'anchored' | 'centered' | 'absent'>('centered');
const radius = ref<string | null>(null);
interface ShownStep {
  step: TourStep;
  index: number;
  startedMissing: boolean;
  movesFocus: boolean;
}
const shown = shallowRef<ShownStep | null>(null);
const liveIndex = computed(() => steps.value.findIndex(step => step.id === shown.value?.step.id));
const step = computed(() => steps.value[liveIndex.value] ?? shown.value?.step ?? null);
const index = computed(() => liveIndex.value < 0 ? shown.value?.index ?? -1 : liveIndex.value);
const isLast = computed(() => index.value === steps.value.length - 1);
const hasRing = computed(() => anchorState.value === 'anchored' && !pending.value);
const hasBody = computed(() => isRenderable(step.value?.body));
const variants = computed(() => ({backdrop: props.hasBackdrop ? 'backdrop' : null}));
const overlayBoundary = layerClickBoundary({onClick: () => {
  if (props.hasBackdrop) props.onEnd('backdrop');
}});
const TitleContent = () => step.value?.title;
const BodyContent = () => step.value?.body;
const surface = shallowRef<HTMLDivElement | null>(null);
defineExpose({el: surface});

const entry = createTourFocusEntry(
  () => ({step: step.value, hasBackdrop: props.hasBackdrop}),
  () => surface.value, () => heading.value?.el ?? null,
);

function handleKeyDown(event: KeyboardEvent) {
  const own = attrs.onKeydown ?? attrs.onKeyDown;
  if (typeof own === 'function') own(event);
  if (!event.defaultPrevented) entry.handleCalloutKeyDown(event);
}

function calloutAnchor() {
  const data = step.value;
  if (!data || !shown.value) return null;
  const anchor = readAnchor(data);
  if (isInDocument(anchor)) return anchor;
  return data.anchorRef == null || shown.value.startedMissing || props.hasBackdrop ? overlay.value : null;
}

const popover = usePopoverInternal(() => {
  const {'onKeyDown': _onKeyDown, ...rest} = attrs;
  const describedBy = [hasBody.value && bodyId, props.hasStepCount && countId].filter(Boolean).join(' ');
  return {
    anchorRef: {get current() { return calloutAnchor(); }},
    role: 'none',
    surfaceProps: {
      ...rest, onKeydown: handleKeyDown, role: 'dialog',
      'aria-modal': props.hasBackdrop || undefined,
      'aria-labelledby': titleId,
      'aria-describedby': describedBy || undefined,
      'aria-busy': pending.value || undefined,
    },
    surfaceRef: surface,
    getInvoker: entry.chooseInvoker,
    xstyle: props.xstyle,
    className: cx('astryx-tour__callout', props.className),
    style: props.style,
    isModal: props.hasBackdrop,
    tabBehavior: props.hasBackdrop ? 'contain' : 'pageOrder',
    hasLightDismiss: false,
    hasEscapeDismiss: false,
    hasAutoFocus: false,
    hasCloseButton: false,
    padding: 3,
    surfaceTarget: 'tour',
  };
});
const Callout: FunctionalComponent = (_, {slots}) => {
  const render = () => slots.default?.();
  const className = pending.value ? 'astryx-tour__pending' : undefined;
  return anchorState.value === 'centered'
    ? popover.render(render, {
        positioning: 'custom', className,
        style: {
          insetBlockStart: 0, insetBlockEnd: 0, insetInlineStart: 0, insetInlineEnd: 0,
          marginBlockStart: 'auto', marginBlockEnd: 'auto', marginInlineStart: 'auto', marginInlineEnd: 'auto',
        },
      })
    : popover.render(render, {
        placement: step.value?.placement ?? 'below', alignment: step.value?.alignment ?? 'start',
        offset: 'var(--spacing-3)', className,
      });
};

useLayerDismissal({
  isActive: () => effectiveId.value != null && shown.value != null && popover.isOpen,
  onDismiss: () => props.onEnd('escape'),
  getContainer: () => surface.value,
  isPresent: () => props.hasBackdrop || popover.isFocusInScope(surface.value),
});

// Remember the order before a removal. Newly inserted or previously earlier
// steps are not candidates for promotion when the controlled id disappears.
let former: string[] = [];
let promotion: {from: string; to: string | null} | null = null;
watch([ready, steps, () => props.activeId], ([mounted, list, activeId]) => {
  if (!mounted) return;
  const ids = list.map(item => item.id);
  const before = promotion;
  if (ids.length !== props.steps.length) {
    devWarn('Tour', 'Two steps share an id. The later step is ignored. Give each step a unique id.');
  }
  if (activeId == null || ids.includes(activeId)) {
    promotion = null;
  } else if (promotion?.from !== activeId) {
    const next = nextSurvivor(former, activeId, ids);
    promotion = next === undefined ? null : {from: activeId, to: next};
  } else if (promotion.to != null && !ids.includes(promotion.to)) {
    promotion = {from: activeId, to: nextSurvivor(former, promotion.to, ids) ?? null};
  }
  former = ids;
  effectiveId.value = activeId != null && ids.includes(activeId) ? activeId : promotion?.to ?? null;
  if (promotion != null && before !== promotion) {
    if (promotion.to == null) props.onEnd('complete');
    else props.onActiveIdChange(promotion.to);
  } else if (activeId != null && !promotion && effectiveId.value == null) {
    devWarn('Tour', `activeId "${activeId}" matches no step, so nothing shows.`);
  }
}, {flush: 'post'});

function holdsFocus(includeAnchor: boolean) {
  const box = surface.value;
  const doc = box?.ownerDocument ?? document;
  const active = deepActiveElement(doc);
  const anchor = readAnchor(step.value);
  return !active || active === doc.body || (!!box && containsAlongFlatTree(box, active)) ||
    (includeAnchor && !!anchor && containsAlongFlatTree(anchor, active));
}

function stop() {
  const anchor = readAnchor(step.value);
  if (shown.value && holdsFocus(false) && isHTMLElement(anchor) && anchor.isConnected && takesFocusAsIs(anchor)) {
    anchor.focus();
  }
  entry.removeFocusEntry();
  popover.hide();
  pending.value = false;
  shown.value = null;
  host.value = null;
  focusPlan = null;
}

type Travel = 'forward' | 'back';
let travel: {id: string; direction: Travel} | null = null;
let focusPlan: ShownStep | null = null;
let announced: ShownStep | null = null;

function skipMissing(id: string, direction: Travel) {
  const ix = steps.value.findIndex(item => item.id === id);
  const next = steps.value[ix + (direction === 'back' ? -1 : 1)];
  if (next) {
    travel = {id: next.id, direction};
    props.onActiveIdChange(next.id);
  } else if (direction === 'back' && shown.value && liveIndex.value >= 0) {
    props.onActiveIdChange(shown.value.step.id);
  } else {
    props.onEnd('complete');
  }
}

// Only id changes start preparations. A replacement object with the same id
// updates the live title/anchor without replaying the application's action.
watch(effectiveId, (id, _, cleanup) => {
  if (id == null) {
    stop();
    return;
  }
  const data = steps.value.find(item => item.id === id);
  if (!data) return;
  const direction = travel?.id === id ? travel.direction : 'forward';
  travel = null;
  let stale = false;
  cleanup(() => { stale = true; });
  const heldFocus = holdsFocus(true);
  function start(rejected: boolean) {
    if (stale || !ready.value || !data) return;
    const anchor = readAnchor(data);
    const missing = rejected || (data.anchorRef != null && !isInDocument(anchor));
    if (missing) {
      props.onMissingAnchor?.(data.id);
      devWarn('Tour', `Step "${data.id}" started without its anchor in the document.`);
      if (props.missingAnchorBehavior === 'endTour') return props.onEnd('complete');
      if (props.missingAnchorBehavior === 'skipStep') return skipMissing(data.id, direction);
    }
    const target = !missing && isInDocument(anchor) ? anchor : null;
    const parent = target ? hostAround(target) : getActiveModalOutlet();
    const active = deepActiveElement(surface.value?.ownerDocument ?? document);
    const focusedHost = !!parent && !!active && (layerOf(parent) ?? parent).contains(active);
    const movesFocus = props.hasBackdrop || holdsFocus(true) || (heldFocus && focusedHost);
    pending.value = false;
    host.value = parent;
    anchorState.value = target ? 'anchored' : 'centered';
    radius.value = target ? ringRadiusFor(target) : null;
    focusPlan = {step: data, index: steps.value.findIndex(item => item.id === data.id), startedMissing: missing, movesFocus};
    shown.value = focusPlan;
  }
  let preparation: void | Promise<void>;
  try {
    preparation = data.showAction?.();
  } catch {
    start(true);
    return;
  }
  if (preparation == null) start(false);
  else {
    pending.value = true;
    preparation.then(() => start(false), () => start(true));
  }
}, {flush: 'post'});

function go(direction: Travel) {
  if (pending.value) return;
  const next = steps.value[index.value + (direction === 'back' ? -1 : 1)];
  if (!next) {
    if (direction === 'forward') props.onEnd('complete');
    return;
  }
  if (direction === 'back') travel = {id: next.id, direction};
  props.onActiveIdChange(next.id);
}

function place() {
  if (!shown.value) return;
  const target = calloutAnchor();
  const anchored = target != null && target !== overlay.value;
  const previous = host.value;
  const parent = anchored ? hostAround(target) : previous && isOpenHost(previous) ? previous : null;
  if (parent !== previous && surface.value && holdsFocus(false)) {
    focusPlan = {...shown.value, movesFocus: true};
  }
  host.value = parent;
  radius.value = anchored ? ringRadiusFor(target) : null;
  anchorState.value = anchored ? 'anchored' : target ? 'centered' : 'absent';
  entry.syncFocusEntry(false);
}

watch(host, (parent, _, cleanup) => {
  const layer = parent && layerOf(parent);
  if (!layer) return;
  layer.addEventListener('toggle', place);
  layer.addEventListener('close', place);
  cleanup(() => {
    layer.removeEventListener('toggle', place);
    layer.removeEventListener('close', place);
  });
});
watchPostEffect(place);
onUpdated(place);
onMounted(() => { ready.value = true; });
onBeforeUnmount(() => {
  ready.value = false;
  entry.removeFocusEntry();
});

watch(overlay, element => {
  if (element && typeof element.showPopover === 'function' && !isShownAsPopover(element)) {
    element.showPopover();
  }
}, {flush: 'post'});

watch(shown, async current => {
  if (!current) return;
  await nextTick();
  if (shown.value !== current || !ready.value) return;
  const anchor = readAnchor(step.value);
  if (props.hasScrollIntoView && isInDocument(anchor)) {
    anchor.scrollIntoView?.({
      block: 'nearest', inline: 'nearest',
      behavior: matchesMediaQuery(anchor.ownerDocument.defaultView, '(prefers-reduced-motion: reduce)') ? 'instant' : 'smooth',
    });
  }
  popover.show({skipAutoFocus: true});
}, {flush: 'post'});

watchPostEffect(() => {
  const current = shown.value;
  const title = heading.value?.el;
  if (!current || !title || !popover.isOpen || pending.value) return;
  if (focusPlan?.step.id === current.step.id) {
    if (focusPlan.movesFocus) title.focus({preventScroll: true});
    focusPlan = null;
  }
  if (!current.movesFocus && announced !== current) {
    const text = readableText(title);
    if (text) {
      announced = current;
      announce(text, 'polite');
    }
  }
});
</script>

<template>
  <Teleport v-if="step" :key="step.id" :to="host ?? 'body'" :disabled="!host">
    <div ref="overlay" popover="manual" aria-hidden="true" v-bind="{...themeProps('tour-overlay', variants), ...overlayBoundary}"
      :class="{'astryx-tour-overlay--dimmed': hasBackdrop && !hasRing}">
      <div v-if="hasRing" v-bind="themeProps('tour-highlight', variants)"
        :style="{positionAnchor: popover.anchorId, borderRadius: radius ?? 'var(--radius-element)'}" />
    </div>
    <Callout>
      <VStack :gap="1">
        <HStack :gap="2" class="astryx-tour__header">
          <Heading ref="heading" :id="titleId" :level="4" tabindex="-1" class="astryx-tour__title" v-bind="focus">
            <TitleContent />
          </Heading>
          <IconButton variant="ghost" size="sm" :label="t('@astryx.tour.close')" :icon="h(Icon, {icon: 'close', size: 'sm'})"
            :on-click="() => props.onEnd('close')" />
        </HStack>
        <Text v-if="hasBody" type="body" :id="bodyId"><BodyContent /></Text>
      </VStack>
      <HStack :gap="2" wrap="wrap" class="astryx-tour__footer" :class="{'astryx-tour__footer--no-count': !hasStepCount}">
        <Text v-if="hasStepCount" type="supporting" color="secondary" :id="countId">
          {{ t('@astryx.tour.stepCount', {current: index + 1, total: steps.length}) }}
        </Text>
        <HStack :gap="2" wrap="wrap" justify="end">
          <Button v-if="hasSkipButton" variant="ghost" size="sm" :label="skipLabel ?? t('@astryx.tour.skip')"
            :on-click="() => props.onEnd('skip')" />
          <Button v-if="index !== 0" variant="ghost" size="sm" :label="t('@astryx.tour.back')"
            :aria-disabled="pending || undefined" :on-click="() => go('back')" />
          <Button variant="primary" size="sm"
            :label="isLast ? (doneLabel ?? t('@astryx.tour.done')) : (nextLabel ?? t('@astryx.tour.next'))"
            :aria-disabled="pending || undefined" :on-click="() => go('forward')" />
        </HStack>
      </HStack>
    </Callout>
  </Teleport>
</template>

<style>
@layer astryx-base {
  .astryx-tour-overlay {
    position: fixed;
    inset-block-start: 0;
    inset-block-end: 0;
    inset-inline-start: 0;
    inset-inline-end: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    overflow: visible;
    pointer-events: none;
  }
  .astryx-tour-overlay[data-backdrop] {
    pointer-events: auto;
    background-color: var(--color-overlay);
  }
  .astryx-tour-highlight {
    display: none;
    position: fixed;
    top: calc(anchor(top) - var(--spacing-1));
    left: calc(anchor(left) - var(--spacing-1));
    width: calc(anchor-size(width) + 2 * var(--spacing-1));
    height: calc(anchor-size(height) + 2 * var(--spacing-1));
    pointer-events: none;
    position-visibility: anchors-visible;
    box-shadow: 0 0 0 var(--focus-outline-width) var(--color-background-surface), 0 0 0 calc(2 * var(--focus-outline-width)) var(--color-accent);
    outline-style: none;
    outline-width: var(--focus-outline-width);
    outline-color: Highlight;
  }
  .astryx-tour-highlight[data-backdrop] {
    box-shadow: 0 0 0 var(--focus-outline-width) var(--color-background-surface), 0 0 0 calc(2 * var(--focus-outline-width)) var(--color-accent), 0 0 0 9999px var(--color-overlay);
  }
  @supports (anchor-name: --a) {
    .astryx-tour-overlay[data-backdrop]:not(.astryx-tour-overlay--dimmed) { background-color: transparent; }
    .astryx-tour-highlight { display: block; }
  }
  @media (forced-colors: active) {
    .astryx-tour-highlight { outline-style: solid; }
  }
  .astryx-tour__pending {
    opacity: 0;
    pointer-events: none;
  }
  .astryx-tour.astryx-tour__callout {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-3);
    max-width: 320px;
  }
  .astryx-tour .astryx-tour__header {
    align-items: flex-start;
    justify-content: space-between;
  }
  .astryx-tour__title {
    outline-style: none;
  }
  .astryx-tour .astryx-tour__footer {
    align-items: center;
    justify-content: space-between;
  }
  .astryx-tour .astryx-tour__footer--no-count { justify-content: flex-end; }
  .astryx-tour__focus-entry {
    position: fixed;
    inset-block-start: 0;
    inset-inline-start: 0;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    border-style: none;
    outline-style: none;
    pointer-events: none;
    user-select: none;
  }
}
</style>
