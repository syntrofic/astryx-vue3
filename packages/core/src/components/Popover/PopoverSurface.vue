<template>
  <Layer
    ref="layerControl"
    :open="open"
    :id="layerId"
    :as="layerAs"
    :role="layerRole"
    :aria-label="layerAriaLabel"
    :class="layerClass"
    :style="positionedLayerStyle"
    :xstyle="layerXstyle ?? undefined"
    @mouseenter="onLayerMouseEnter"
    @mouseleave="onLayerMouseLeave"
    :anchor="anchor"
    :get-focus-trigger="getTrigger"
    :waits-for-anchor="waitsForAnchor"
    :placement="placement"
    :alignment="alignment"
    :offset="offset"
    :positioning="positioning"
    :light-dismiss="hasLightDismiss"
    :watches-outside-pans="hasLightDismiss && !ownsOutsidePan ? watchOutsidePans : undefined"
    :dismiss-on-escape="canEscapeDismiss"
    :passes-escape-through="!canEscapeDismiss"
    :dismiss-on-outside-press="hasLightDismiss"
    :trap-focus="!isAnchorMissing"
    keeps-mounted
    @beforetoggle="handleLayerToggle"
    @presented="handlePresented"
    @placed-afresh="emit('placedAfresh')"
    @update:open="onLayerOpenChange">
    <div
      v-bind="attrs"
      :id="id"
      ref="surfaceEl"
      class="astryx-popover"
      :class="surfaceClass"
      :style="surfaceStyle"
      :role="dialogShown ? 'dialog' : undefined"
      :aria-modal="dialogShown && isModal ? 'true' : undefined"
      :aria-label="dialogShown ? label : undefined"
      :tabindex="role === 'dialog' ? -1 : undefined"
      :data-testid="dataTestid"
      @keydown="handleKeyDown">
      <slot />
      <div
        v-if="hasCloseButton"
        data-astryx-popover-fallback-close=""
        class="astryx-popover__fallback-close-wrapper">
        <Button
          variant="secondary"
          :label="closeButtonLabel ?? t('@astryx.popover.close')"
          @click="requestClose" />
      </div>
    </div>
  </Layer>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Popover/usePopover.tsx 的 render 函数（表面部分）

/**
 * @file PopoverSurface.vue
 * @input open / anchor / 方位 / role / isModal / label / width / padding /
 *   hasCloseButton / 关闭策略
 * @output 官方 popover 表面：稳定主题类 .astryx-popover（themeProps('popover')）、
 *   role=dialog + aria-modal/aria-label、内边距、宽度约束、隐藏兜底关闭按钮
 * @position Popover 内部渲染原语（官方不直接导出）；Popover.vue 使用。
 *
 * 官方 DOM（打开时）：
 * `<div class="astryx-popover" role="dialog" aria-modal aria-label tabindex=-1>`
 *   → 内容 + `<div data-astryx-popover-fallback-close=""><Button/></div>`。
 * Layer 容器本身不承担 role（role 在表面元素上）。
 *
 */

import {computed, onBeforeUnmount, ref, useAttrs, watch, watchPostEffect, type CSSProperties} from 'vue';
import {getFocusableElements, isDisabledWithin, preferTabStops} from '../../composables/focusableSelector';
import {closestAlongFlatTree, containsAlongFlatTree, deepActiveElementFor} from '../../composables/flatTree';
import {activeElementFor} from '../../composables/nodeType';
import {isFocusDetached} from '../../utils/isFocusDetached';
import {observeContent} from '../../composables/sharedMutationObserver';
import {usePopoverSurfaceMotion} from './PopoverTouch';
import {Button} from '../Button';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {Layer} from '../Layer';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/Popover/usePopover.generated';
import {watchOutsidePans} from '../Layer/outsidePanClaim';
import {ensurePopoverFocusStyles} from './popoverFocusStyles';
import type {LayerContextRenderProps} from '../Layer/Layer.types';
import type {SpacingStep} from './Popover.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxPopoverSurface', inheritAttrs: false});

const props = withDefaults(
  defineProps<{
    open: boolean;
    anchor: HTMLElement | SVGSVGElement | null;
    waitsForAnchor?: boolean;
    getTrigger?: () => HTMLElement | null;
    id: string;
    placement: 'above' | 'below' | 'start' | 'end';
    alignment: 'start' | 'center' | 'end';
    role: 'dialog' | 'none';
    isModal: boolean;
    label?: string;
    width?: number | string;
    padding?: SpacingStep;
    hasCloseButton: boolean;
    closeButtonLabel?: string;
    hasAutoFocus: boolean;
    hasLightDismiss: boolean;
    ownsOutsidePan?: boolean;
    hasEscapeDismiss: boolean;
    xstyle?: XStyle;
    className?: string;
    style?: CSSProperties;
    dataTestid?: string;
    hasSurface?: boolean;
    hasTouchMotion?: boolean;
    matchesTrigger?: boolean;
    surfaceTarget?: string;
    layerId?: string;
    layerAs?: LayerContextRenderProps['as'];
    layerRole?: string;
    layerAriaLabel?: string;
    layerClass?: string;
    layerStyle?: CSSProperties;
    layerXstyle?: XStyle;
    positioning?: LayerContextRenderProps['positioning'];
    offset?: string | number;
    onLayerMouseEnter?: (event: MouseEvent) => void;
    onLayerMouseLeave?: (event: MouseEvent) => void;
  }>(),
  {hasSurface: true, matchesTrigger: true, offset: 'var(--spacing-1)'},
);

const emit = defineEmits<{
  (e: 'update:open', open: boolean): void;
  (e: 'surfaceChange', surface: HTMLDivElement | null): void;
  (e: 'presented'): void;
  (e: 'concealed'): void;
  (e: 'placedAfresh'): void;
}>();

const t = useComponentTranslator();
// 调用方 attrs（class/style/data-*/aria-*）合并到表面元素——与官方
// className/style/xstyle 的落点一致；内部接线属性显式绑定、优先。
const attrs = useAttrs();
const surfaceEl = ref<HTMLDivElement | null>(null);
const layerControl = ref<{focusFirst: () => void; moveFocusOut: (trigger?: HTMLElement | null) => void} | null>(null);
const overflow = ref(false);
const isPresented = ref(false);
// The native auto popover still answers Escape when light dismissal is on.
const canEscapeDismiss = computed(() => props.hasEscapeDismiss || props.hasLightDismiss);
const isAnchorMissing = computed(() => props.waitsForAnchor && !props.anchor);
const dialogShown = computed(() => isPresented.value && props.open &&
  !isAnchorMissing.value && props.role === 'dialog');
const touchMotion = usePopoverSurfaceMotion();
let cancelInitialFocus: (() => void) | undefined;
function handleConcealed() {
  cancelInitialFocus?.();
  cancelInitialFocus = undefined;
  const wasPresented = isPresented.value;
  isPresented.value = false;
  touchMotion.closeStart();
  if (wasPresented) emit('concealed');
}
function handlePresented() {
  if (!props.open) return;
  isPresented.value = true;
  const surface = surfaceEl.value;
  if (surface && props.hasTouchMotion) touchMotion.present(surface, props.anchor);
  emit('presented');
  if (!surface || !props.hasAutoFocus || isAnchorMissing.value) return;
  const doc = surface.ownerDocument;
  const active = deepActiveElementFor(surface);
  const hasFocus = containsAlongFlatTree(surface, active);
  if (active !== surface && hasFocus) return;
  // A control already mounted can take focus in the opening event.
  const focusedInEvent = !hasFocus && focusContentControl(surface);
  const view = doc.defaultView;
  if (!view) return;
  cancelInitialFocus?.();
  const focusFallback = () => {
    cancelInitialFocus = undefined;
    if (!props.open || !isPresented.value || isAnchorMissing.value || surfaceEl.value !== surface ||
        (focusedInEvent && !isFocusDetached(doc))) return;
    focusFirstContentControl();
  };
  if (typeof view.requestAnimationFrame === 'function') {
    const frame = view.requestAnimationFrame(focusFallback);
    cancelInitialFocus = () => view.cancelAnimationFrame(frame);
  } else {
    const timer = view.setTimeout(focusFallback, 0);
    cancelInitialFocus = () => view.clearTimeout(timer);
  }
}
watch(() => props.open, open => {
  if (!open) handleConcealed();
}, {flush: 'sync'});
onBeforeUnmount(() => {
  cancelInitialFocus?.();
  emit('surfaceChange', null);
});
watch(isAnchorMissing, missing => {
  const surface = surfaceEl.value;
  if (missing && containsAlongFlatTree(surface, deepActiveElementFor(surface))) {
    layerControl.value?.moveFocusOut(props.getTrigger?.());
  }
});

function handleLayerToggle(event: Event): void {
  if (event.target !== event.currentTarget) return;
  if ((event as ToggleEvent).newState === 'closed') {
    handleConcealed();
  }
}

watchPostEffect(onCleanup => {
  const surface = surfaceEl.value;
  if (!props.open || !surface) return;
  const view = surface.ownerDocument.defaultView;
  const measure = () => {
    overflow.value = surface.scrollHeight > surface.clientHeight + 1 ||
      surface.scrollWidth > surface.clientWidth + 1;
  };
  let frame: number | null = null;
  const scheduleMeasure = () => {
    if (frame !== null) return;
    if (typeof view?.requestAnimationFrame !== 'function') {
      measure();
      return;
    }
    frame = view.requestAnimationFrame(() => {
      frame = null;
      measure();
    });
  };
  measure();
  const Observer = view?.ResizeObserver;
  const observer = Observer ? new Observer(scheduleMeasure) : null;
  observer?.observe(surface);
  const releaseContent = observeContent(surface, scheduleMeasure);
  surface.addEventListener('load', scheduleMeasure, true);
  view?.addEventListener('resize', scheduleMeasure);
  view?.visualViewport?.addEventListener('resize', scheduleMeasure);
  onCleanup(() => {
    observer?.disconnect();
    releaseContent();
    if (frame !== null) view?.cancelAnimationFrame(frame);
    surface.removeEventListener('load', scheduleMeasure, true);
    view?.removeEventListener('resize', scheduleMeasure);
    view?.visualViewport?.removeEventListener('resize', scheduleMeasure);
  });
});
watch(surfaceEl, surface => {
  if (surface) ensurePopoverFocusStyles(surface);
  emit('surfaceChange', surface);
}, {flush: 'post'});

const positionedLayerStyle = computed(() =>
  toStyle(
    props.positioning === 'custom' ? {
        insetBlockStart: 'auto',
        insetBlockEnd: 'auto',
        insetInlineStart: 'auto',
        insetInlineEnd: 'auto',
        justifySelf: 'auto',
        alignSelf: 'auto',
        'position-try-fallbacks': 'none',
    } as CSSProperties : undefined,
    props.layerStyle,
    isAnchorMissing.value ? {visibility: 'hidden'} : undefined,
  ),
);

const paddingClass = computed(
  () => props.padding === undefined ? undefined : `astryx-popover--padding-${String(props.padding).replace('.', '-')}`,
);

const widthValue = computed<string | null>(() => {
  if (props.width == null) return null;
  return typeof props.width === 'number' ? `${props.width}px` : props.width;
});

const surfaceClass = computed(() => {
  const classes: (string | undefined)[] = [
    props.hasSurface ? undefined : 'astryx-popover--bare',
    overflow.value ? 'astryx-popover--scrollable' : undefined,
    props.surfaceTarget ? themeProps(props.surfaceTarget).class : undefined,
    paddingClass.value,
  ];
  if (widthValue.value != null) {
    classes.push('astryx-popover--custom-width');
  } else if (props.matchesTrigger) {
    classes.push('astryx-popover--match-trigger');
  }
  classes.push(props.className);
  return cx(...classes);
});

const surfaceStyle = computed(() => {
  const widthVar = widthValue.value;
  const sizeStyle = widthVar == null
    ? undefined
    : ({'--astryx-popover-width': widthVar} as CSSProperties);
  return toStyle(sizeStyle, props.xstyle, props.style);
});

function onLayerOpenChange(next: boolean): void {
  emit('update:open', next);
}

function requestClose(): void {
  emit('update:open', false);
}

function handleKeyDown(event: KeyboardEvent): void {
  // Escape 由 Layer 的共享关闭栈统一处理；这里不重复响应。
  void event;
}

function attemptFocus(element: HTMLElement): boolean {
  try {
    element.focus();
  } catch {
    return false;
  }
  return activeElementFor(element) === element;
}

function focusContentControl(surface: HTMLElement): boolean {
  const ownLayer = closestAlongFlatTree(surface, '[data-astryx-layer-root]');
  const candidates = preferTabStops(getFocusableElements(surface).filter(element =>
    closestAlongFlatTree(element, '[data-astryx-layer-root]') === ownLayer &&
    !closestAlongFlatTree(element, '[data-astryx-popover-fallback-close]') &&
    !isDisabledWithin(element, surface),
  ));
  return candidates.some(attemptFocus);
}

function focusFirstContentControl(): void {
  const surface = surfaceEl.value;
  if (!surface) return;
  const active = deepActiveElementFor(surface);
  if (active !== surface && containsAlongFlatTree(surface, active)) return;
  if (focusContentControl(surface)) return;
  if (props.role === 'dialog') attemptFocus(surface);
  else layerControl.value?.focusFirst();
}

defineExpose({
  surface: surfaceEl,
  el: surfaceEl,
  focusFirstContentControl,
});
</script>

<style>
@layer astryx-base {
  /* ---- contentWrapper + surface（官方 usePopover.stylex.ts） -------------- */
  .astryx-popover {
    position: relative;
    background-color: var(--color-background-popover);
    --_popover-radius: var(--radius-container);
    border-radius: var(--_popover-radius);
    box-shadow: var(--shadow-low);
  }
  @media (forced-colors: active) {
    .astryx-popover:where(:not(.astryx-popover--bare)) {
      border-width: 1px;
      border-style: solid;
      border-color: CanvasText;
    }
  }

  /* ---- surfaceViewportFit（官方 Popover.stylex.ts） ---------------------- */
  .astryx-popover {
    box-sizing: border-box;
    max-inline-size: calc(calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    max-inline-size: calc(calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
    max-block-size: calc(min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    max-block-size: calc(min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    overflow: var(--_layer-keyboard-overflow, visible);
  }

  /* ---- unanchored：锚点解析不到时先不显示（官方 isAnchorMissing） -------- */
  .astryx-popover--unanchored {
    visibility: hidden;
  }

  /* ---- surfaceScrollable -------------------------------------------------- */
  .astryx-popover--scrollable {
    overflow: auto;
    overscroll-behavior: contain;
  }

  /* ---- 宽度：显式宽度优先；否则按触发器宽度（官方 matchTrigger） -------- */
  .astryx-popover--custom-width {
    width: var(--astryx-popover-width);
  }
  .astryx-popover--match-trigger {
    min-width: anchor-size(width);
    min-width: min(anchor-size(width), calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    min-width: min(anchor-size(width), calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
  }

  /* ---- 内边距（官方 Layout/paddingStyles.stylex.ts） --------------------- */
  .astryx-popover--padding-0 {
    padding-block-start: var(--spacing-0);
    padding-block-end: var(--spacing-0);
    padding-inline-start: var(--spacing-0);
    padding-inline-end: var(--spacing-0);
  }
  .astryx-popover--padding-0-5 {
    padding-block-start: var(--spacing-0-5);
    padding-block-end: var(--spacing-0-5);
    padding-inline-start: var(--spacing-0-5);
    padding-inline-end: var(--spacing-0-5);
  }
  .astryx-popover--padding-1 {
    padding-block-start: var(--spacing-1);
    padding-block-end: var(--spacing-1);
    padding-inline-start: var(--spacing-1);
    padding-inline-end: var(--spacing-1);
  }
  .astryx-popover--padding-1-5 {
    padding-block-start: var(--spacing-1-5);
    padding-block-end: var(--spacing-1-5);
    padding-inline-start: var(--spacing-1-5);
    padding-inline-end: var(--spacing-1-5);
  }
  .astryx-popover--padding-2 {
    padding-block-start: var(--spacing-2);
    padding-block-end: var(--spacing-2);
    padding-inline-start: var(--spacing-2);
    padding-inline-end: var(--spacing-2);
  }
  .astryx-popover--padding-3 {
    padding-block-start: var(--spacing-3);
    padding-block-end: var(--spacing-3);
    padding-inline-start: var(--spacing-3);
    padding-inline-end: var(--spacing-3);
  }
  .astryx-popover--padding-4 {
    padding-block-start: var(--spacing-4);
    padding-block-end: var(--spacing-4);
    padding-inline-start: var(--spacing-4);
    padding-inline-end: var(--spacing-4);
  }
  .astryx-popover--padding-5 {
    padding-block-start: var(--spacing-5);
    padding-block-end: var(--spacing-5);
    padding-inline-start: var(--spacing-5);
    padding-inline-end: var(--spacing-5);
  }
  .astryx-popover--padding-6 {
    padding-block-start: var(--spacing-6);
    padding-block-end: var(--spacing-6);
    padding-inline-start: var(--spacing-6);
    padding-inline-end: var(--spacing-6);
  }
  .astryx-popover--padding-8 {
    padding-block-start: var(--spacing-8);
    padding-block-end: var(--spacing-8);
    padding-inline-start: var(--spacing-8);
    padding-inline-end: var(--spacing-8);
  }
  .astryx-popover--padding-10 {
    padding-block-start: var(--spacing-10);
    padding-block-end: var(--spacing-10);
    padding-inline-start: var(--spacing-10);
    padding-inline-end: var(--spacing-10);
  }

  /* ---- closeButtonWrapper（官方 usePopover.stylex.ts） ------------------- */
  .astryx-popover__fallback-close-wrapper {
    position: absolute;
    bottom: 0;
    z-index: 1;
    inset-inline-start: 50%;
    transform: translateX(-50%) translateY(100%);
    pointer-events: none;
    padding-block-start: 0;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .astryx-popover__fallback-close-wrapper:focus-within {
    pointer-events: auto;
    padding-block-start: var(--spacing-1);
    width: auto;
    height: auto;
    overflow: visible;
    clip-path: none;
  }
  [dir='rtl'] .astryx-popover__fallback-close-wrapper {
    transform: translateX(50%) translateY(100%);
  }

  /* ---- sheetFallbackClose（官方 Popover.stylex.ts） -------------------- */
  .astryx-popover__sheet-fallback-close {
    position: absolute;
    clip-path: inset(50%);
    margin-block-start: 0;
  }
  .astryx-popover__sheet-fallback-close:focus {
    position: relative;
    clip-path: none;
    margin-block-start: var(--spacing-3);
    display: flex;
    width: fit-content;
  }

}
</style>
