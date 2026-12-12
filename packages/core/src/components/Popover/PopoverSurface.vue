<template>
  <Layer
    ref="layerControl"
    :open="open"
    :id="layerId"
    :as="layerAs"
    :role="layerRole"
    :aria-label="layerAriaLabel"
    :class="[widthLayerClass, layerClass, isAnchorMissing && 'astryx-popover--unanchored']"
    :style="positionedLayerStyle"
    :xstyle="layerXstyle ?? undefined"
    @mouseenter="onLayerMouseEnter"
    @mouseleave="onLayerMouseLeave"
    :anchor="anchor"
    :get-focus-trigger="getTrigger"
    :get-native-invoker="getInvoker"
    :get-restore-target="getRestoreTarget"
    :get-restore-fallback="getRestoreFallback"
    :restore-focus-to="restoreFocusTo"
    :is-escape-in-scope="isEscapeInScope"
    :writes-entrance-side="writesEntranceSide"
    :waits-for-anchor="waitsForAnchor"
    :placement="placement"
    :alignment="alignment"
    :offset="offset"
    :positioning="positioning"
    :light-dismiss="hasLightDismiss && !passesTab"
    :watches-outside-pans="hasLightDismiss && !ownsOutsidePan ? watchOutsidePans : undefined"
    :dismiss-on-escape="canEscapeDismiss"
    :passes-escape-through="!canEscapeDismiss"
    :dismiss-on-outside-press="hasLightDismiss"
    :trap-focus="!isAnchorMissing && !passesTab"
    :has-entrance-animation="false"
    keeps-mounted
    @beforetoggle="handleLayerToggle"
    @presented="handlePresented"
    @open-pending-change="emit('openPendingChange', $event)"
    @placed-afresh="emit('placedAfresh')"
    @update:open="onLayerOpenChange">
    <PopoverSurfaceBox
      v-bind="dataTestid != null ? {...attrs, 'data-testid': dataTestid} : attrs"
      :ref="setSurfaceEl"
      :open="open"
      :surface-target="surfaceTarget"
      :surface-props="surfaceProps"
      :has-surface="hasSurface"
      :padding="padding"
      :role="role"
      :is-modal="isModal"
      :label="label"
      :has-close-button="hasCloseButton"
      :close-button-label="closeButtonLabel ?? t('@astryx.popover.close')"
      :xstyle="boxXstyle"
      :class-name="surfaceClass"
      :style="boxStyle"
      @keydown="handleKeyDown"
      @close="requestClose">
      <slot />
    </PopoverSurfaceBox>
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
import {cx, toStyle, type XStyle} from '../../utils';
import {Layer} from '../Layer';
import {layerAnimations} from '../Layer/layerAnimations.stylex';
import PopoverSurfaceBox from './PopoverSurfaceBox.vue';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/Popover/usePopover.generated';
import {watchOutsidePans} from '../Layer/outsidePanClaim';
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
    getInvoker?: () => HTMLElement | null;
    getRestoreTarget?: () => HTMLElement | null;
    getRestoreFallback?: () => HTMLElement | null;
    restoreFocusTo?: (element: HTMLElement) => void;
    isEscapeInScope?: (surface: Element | null) => boolean;
    writesEntranceSide?: boolean;
    passesTab?: boolean;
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
    /**
     * 公共 Popover 呈现附加（官方 Popover.tsx 经 hook xstyle 追加、bare
     * usePopover 没有）：viewport-fit 收敛 + 溢出滚动测量 + 表面入场动画。
     */
    viewportFit?: boolean;
    surfaceTarget?: string;
    surfaceProps?: Record<string, unknown>;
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
  (e: 'openPendingChange', pending: boolean): void;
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
const canEscapeDismiss = computed(() => props.hasEscapeDismiss || (props.hasLightDismiss && !props.passesTab));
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
  // 溢出滚动测量是公共 Popover 的呈现附加（官方 Popover.tsx 的 hasOverflow）；
  // bare usePopover 表面不测量、不滚动（上游无此行为）。
  if (!props.viewportFit || !props.open || !surface) return;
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
    // 宽度变量随宽度类一起落在 Layer 根（官方 StyleX 动态样式的私有变量
    // 也在层元素上）；自定义属性不向上继承，不能留在表面盒。
    widthValue.value != null
      ? ({'--astryx-popover-width': widthValue.value} as CSSProperties)
      : undefined,
    props.layerStyle,
  ),
);

const widthValue = computed<string | null>(() => {
  if (props.width == null) return null;
  return typeof props.width === 'number' ? `${props.width}px` : props.width;
});

// 传给盒的 className 只携带公共呈现附加与调用方类：bare/target/padding 由
// PopoverSurfaceBox 自己按 props 生成（与官方 usePopover 的所有权一致）。
const surfaceClass = computed(() => {
  const classes: (string | undefined)[] = [
    props.viewportFit ? 'astryx-popover--viewport-fit' : undefined,
    props.viewportFit && overflow.value ? 'astryx-popover--scrollable' : undefined,
  ];
  classes.push(props.className);
  return cx(...classes);
});

// 宽度约束（官方 `popoverSizeXstyle`）是 render 级 xstyle，落在 **Layer 根**
// 而非表面盒：显式宽度优先，否则按触发器宽度（spec:AST-059 FR2/FR7）。表面盒
// 是块级子元素，自动填满层根宽度。
const widthLayerClass = computed(() => {
  if (widthValue.value != null) return 'astryx-popover--custom-width';
  if (props.matchesTrigger) return 'astryx-popover--match-trigger';
  return undefined;
});

// hook 级 xstyle 落点（官方 `xstyle: […, layerAnimations[placement], xstyle]`）：
// 公共呈现在表面上播入场动画，调用方 xstyle 在其后可覆盖。bare 路径（组合式
// usePopover）无动画——与官方一致。
const boxXstyle = computed<XStyle>(() => {
  const entrance = props.viewportFit
    ? layerAnimations[props.placement] as CSSProperties
    : undefined;
  if (entrance == null) return props.xstyle;
  if (props.xstyle == null) return entrance;
  return [entrance, ...(Array.isArray(props.xstyle) ? props.xstyle : [props.xstyle])];
});

const boxStyle = computed(() => toStyle(props.style));

function setSurfaceEl(instance: unknown): void {
  const box = instance as {el?: HTMLDivElement | null; $el?: HTMLDivElement} | null;
  surfaceEl.value = box?.el ?? box?.$el ?? null;
}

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
  .astryx-popover--unanchored {
    visibility: hidden;
  }
}
</style>
