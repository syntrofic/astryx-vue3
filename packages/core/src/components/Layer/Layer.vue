<template>
  <!-- context 模式的惰性哨兵：SSR 与 hydration 稳定标记，关闭时只输出它 -->
  <slot v-if="!shouldRender" name="whileUnmounted" />
  <LayerMarker v-if="mode === 'context'" :ref="setMarkerRef" />
  <Teleport v-if="shouldRender" :key="portalGeneration" :to="teleportTarget" :disabled="teleportDisabled">
    <component
      :is="as"
      v-bind="mergedAttrs"
      :ref="setLayerEl"
      :class="rootClass"
      :style="rootStyle"
      :role="role"
      :aria-label="ariaLabel"
      @keydown="dispatchLayerEscapeKeyDown">
      <LayerDepthProvider>
        <LayerContentBoundary><slot /></LayerContentBoundary>
      </LayerDepthProvider>
    </component>
  </Teleport>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/useLayer.tsx（渲染层）

/**
 * @file Layer.vue
 * @input open / mode / placement / alignment / offset / anchor / 关闭策略 /
 *   焦点与滚动锁开关 / role / 异步 Teleport 目标
 * @output 官方 Layer 的 Vue 渲染层：context 模式渲染惰性 `<template>` 哨兵 +
 *   Teleport 到最近安全宿主（safe 时留在原位置）的 popover 容器；fixed 模式渲染
 *   显式坐标容器；关闭栈、焦点管理、滚动锁、入场动画落点、inset 变量
 * @position 全库浮层基础组件；Tooltip / HoverCard / Popover / InfoTip 使用，
 *   后续 Dialog / Drawer / BottomSheet / DropdownMenu / Selector 复用。
 *
 * 官方 DOM（context）：`<template>` marker + `<div popover="manual"
 * data-astryx-layer-root id role aria-label style="position-anchor/..." >`
 * 其中容器同时带调用方的 themeProps 稳定类（如 `astryx-tooltip`）。
 *
 * SSR：服务端只输出 marker（官方同样「hydration 后才解析挂载点」）；层内容
 * 仅在客户端挂载后渲染，因此 SSR 永不把浮层内容塞进 `<p>` 等受限容器。
 * fixed 模式官方 render 被调用即在 SSR/客户端渲染容器，关闭态可见性交给
 * Popover API（无 API 时由 display fallback 承担）；本实现保持一致。
 *
 * 原生关闭保留有限退场动画，焦点按打开者的链路归还。
 */

import {
  computed,
  nextTick,
  onMounted,
  onUpdated,
  ref,
  shallowRef,
  useAttrs,
  watch,
  type ComponentPublicInstance,
  type CSSProperties,
} from 'vue';
import {useFocusTrapInternal} from '../../composables/useFocusTrap';
import {clearNativeLayerOpener, noteNativeLayerOpener} from '../../utils/focusReturn';
import {useScrollLock} from '../../composables/useScrollLock';
import {observeMutations} from '../../composables/sharedMutationObserver';
import {parentAcrossShadow} from '../../composables/flatTree';
import {cx, toStyle} from '../../utils';
import type {LayerDismissReason, LayerProps} from './Layer.types';
import {LayerMarker} from './LayerMarker';
import {LayerContentBoundary, LayerDepthProvider} from './layerScopedContext';
import {resolveLayerPortalTarget} from './layerHost';
import {resolveAnchor, resolvePositionAnchor} from './resolveAnchor';
import {
  layerInsetProperties,
  useLayerContext,
  useLayerDepth,
} from './layerContext';
import {useLayer} from './useLayer';
import {dispatchLayerEscapeKeyDown} from './useLayerDismissal';
import './layerAnimations.css';

defineOptions({name: 'AstryxLayer', inheritAttrs: false});

const props = withDefaults(defineProps<LayerProps>(), {
  // Boolean prop 缺省会被 Vue 转成 false；显式默认 undefined，保留
  // 「undefined = 非受控」的官方受控语义。
  open: undefined,
  mode: 'context',
  placement: 'above',
  alignment: 'center',
  lightDismiss: false,
  dismissOnEscape: true,
  dismissOnOutsidePress: true,
  isDismissalEnabled: true,
  trapFocus: false,
  autofocus: false,
  returnFocus: true,
  scrollLock: false,
  as: 'div',
  scrollsOnOverflow: false,
});

const emit = defineEmits<{
  (e: 'update:open', open: boolean): void;
  (e: 'openChange', open: boolean): void;
  (e: 'show'): void;
  (e: 'presented', layer: HTMLElement): void;
  (e: 'layerElementChange', layer: HTMLElement | null): void;
  (e: 'openPendingChange', isPending: boolean): void;
  (e: 'placedAfresh'): void;
  (e: 'hide'): void;
  (e: 'dismiss', reason: LayerDismissReason): void;
}>();

const attrs = useAttrs();
const depth = useLayerDepth();
const layerContext = useLayerContext();

// ---- 打开状态 + 定位 + 关闭栈 ---------------------------------------------
let isRehosting = false;
const layerOptions = {
  open: () => props.open,
  mode: () => props.mode,
  positioning: () => props.positioning,
  placement: () => props.placement,
  alignment: () => props.alignment,
  offset: () => props.offset,
  x: () => props.x,
  y: () => props.y,
  defaultOpen: props.defaultOpen,
  id: props.id,
  // 防御：消费方经模板 ref 传进来的可能是组件实例而不是元素（Vue 不转发 ref）。
  anchor: () => resolvePositionAnchor(props.anchor),
  lightDismiss: props.lightDismiss,
  get escapeBehavior() { return props.escapeBehavior; },
  get dismissOnEscape() { return props.dismissOnEscape; },
  get passesEscapeThrough() { return props.passesEscapeThrough; },
  get isEscapeInScope() { return props.isEscapeInScope; },
  get isDismissalEnabled() { return props.isDismissalEnabled; },
  dismissOnOutsidePress: props.dismissOnOutsidePress,
  hasCustomOutsidePress: () => props.shouldDismissOutsidePress != null,
  shouldDismissOutsidePress: (event: PointerEvent) => props.shouldDismissOutsidePress?.(event) ?? true,
  keepsAnchorClear: props.keepsAnchorClear,
  waitsForAnchor: () => props.waitsForAnchor === true,
  writesEntranceSide: props.writesEntranceSide,
  hasEntranceAnimation: props.hasEntranceAnimation,
  watchesOutsidePans: props.watchesOutsidePans,
  scrollsOnOverflow: props.scrollsOnOverflow,
  depth,
  onOpenRequest: (open: boolean) => {
    if (open) emit('show');
    else emit('hide');
    emit('update:open', open);
    emit('openChange', open);
  },
  onPresented: (element: HTMLElement) => emit('presented', element),
  getNativeInvoker: () => props.getNativeInvoker ? props.getNativeInvoker() : getFocusTrigger(),
  onBeforeNativeShow: (element: HTMLElement): void => {
    if (props.returnFocus) noteNativeLayerOpener(element, getFocusTrigger());
  },
  onBeforeNativeHide: (): void => {
    focusTrap.returnFocus();
    const element = layer.layerRef.value;
    if (element) clearNativeLayerOpener(element);
  },
  isRehosting: () => isRehosting,
  onOpenPendingChange: (pending: boolean) => emit('openPendingChange', pending),
  onPlacedAfresh: () => emit('placedAfresh'),
  onDismiss: (reason: LayerDismissReason) => {
    emit('dismiss', reason);
  },
} as const;

const layer = useLayer(layerOptions);
const {isOpen, isOpenPending, retainsElement} = layer;
const hasPresented = ref(false);
watch(isOpen, open => { if (open) hasPresented.value = true; }, {immediate: true});

// ---- marker / corrective portal -------------------------------------------
const marker = shallowRef<HTMLTemplateElement | null>(null);
const markerParent = shallowRef<HTMLElement | null>(null);
const resolvedPortalHost = shallowRef<HTMLElement | null>(null);

function syncPortalHost(): void {
  const parent = marker.value?.parentElement ?? null;
  markerParent.value = parent;
  resolvedPortalHost.value = resolveLayerPortalTarget(parent);
}

function setMarkerRef(instance: Element | ComponentPublicInstance | null): void {
  marker.value = (instance as {el?: HTMLTemplateElement | null} | null)?.el ?? null;
  syncPortalHost();
}

onUpdated(syncPortalHost);
watch([isOpen, marker, markerParent], ([open, markerElement, parent], _, cleanup) => {
  if (!open || !markerElement || !parent || props.teleportTo !== undefined) return;

  // See a detach or move of any ancestor without observing every mutation in
  // the document. The next binding follows the new chain.
  const view = markerElement.ownerDocument.defaultView;
  const observed: Node[] = [];
  for (let node: Node | null = parent; node; node = parentAcrossShadow(node)) observed.push(node);
  let frame: number | undefined;
  const scheduleCheck = () => {
    if (!view || typeof view.requestAnimationFrame !== 'function') {
      syncPortalHost();
      return;
    }
    if (frame !== undefined) return;
    frame = view.requestAnimationFrame(() => {
      frame = undefined;
      syncPortalHost();
    });
  };
  const stop = observed.map(node => observeMutations(node, {childList: true}, scheduleCheck));
  cleanup(() => {
    for (const release of stop) release();
    if (frame !== undefined) view?.cancelAnimationFrame(frame);
  });
}, {flush: 'post'});

const mounted = ref(false);
onMounted(() => {
  mounted.value = true;
});

/** 官方 corrective portal：null = 留在原位置（Teleport disabled）。 */
const portalTarget = computed<string | HTMLElement | null>(() => {
  const to = props.teleportTo;
  if (to !== undefined) {
    return to;
  }
  return props.mode === 'fixed' ? null : resolvedPortalHost.value;
});

const teleportTarget = computed<string | HTMLElement>(() =>
  portalTarget.value === null ? 'body' : portalTarget.value,
);
const portalGeneration = ref(0);
watch(portalTarget, () => {
  const generation = ++portalGeneration.value;
  isRehosting = isOpen.value && layer.layerRef.value != null;
  void nextTick(() => {
    if (portalGeneration.value === generation) isRehosting = false;
  });
}, {flush: 'sync'});

const portalWritingContext = computed<CSSProperties>(() => {
  if (!isOpen.value) return {};
  const source = markerParent.value;
  const target = portalTarget.value;
  const view = source?.ownerDocument.defaultView;
  if (!source || !target || typeof target === 'string' || !view || !source.isConnected) return {};
  const logical = view.getComputedStyle(source);
  const inherited = target.ownerDocument.defaultView?.getComputedStyle(target);
  if (!inherited) return {};
  return {
    ...(logical.direction !== inherited.direction && {direction: logical.direction as CSSProperties['direction']}),
    ...(logical.writingMode !== inherited.writingMode && {writingMode: logical.writingMode as CSSProperties['writingMode']}),
  };
});

const teleportDisabled = computed<boolean>(() => portalTarget.value === null);
// context 模式：客户端挂载后才渲染层内容（SSR 只输出 marker，官方同语义）。
// fixed 模式：官方 renderFixed 被调用就无条件输出容器；可见性由 Popover API
// （或其 display fallback）拥有，不由 v-show/条件渲染拥有。调用方要不常驻，
// 按官方同一方式条件调用 render（Vue 中即条件渲染 Layer 本身）。
const shouldRender = computed<boolean>(() =>
  props.mode === 'fixed'
    ? true
    : mounted.value && (
      isOpen.value || retainsElement.value || props.keepsMounted === true
      || (props.keepsMountAfterShow === true && hasPresented.value)
    ),
);

function getFocusTrigger(): HTMLElement | null {
  return props.getFocusTrigger?.() ?? layer.triggerRef.value;
}

// ---- 焦点 / 滚动锁 ---------------------------------------------------------
const focusTrap = useFocusTrapInternal({
  isActive: () => props.trapFocus && isOpen.value,
  tracksFocusWhile: isOpen,
  restoresFocus: () => props.returnFocus,
  getTrigger: getFocusTrigger,
  getRestoreTarget: () => props.getRestoreTarget?.() ?? null,
  getRestoreFallback: () => props.getRestoreFallback?.() ?? null,
  getAnchor: () => resolvePositionAnchor(props.anchor),
  get restoreFocusTo() { return props.restoreFocusTo; },
  layerId: layer.id,
});

useScrollLock(() => props.scrollLock && isOpen.value);

watch(
  () => isOpen.value,
  open => {
    if (!open) {
      return;
    }
    if (props.autofocus) {
      void nextTick(() => focusTrap.focusFirst());
    }
  },
  {flush: 'post'},
);

function setLayerEl(instance: Element | ComponentPublicInstance | null): void {
  const el = resolveAnchor(instance);
  if (layer.layerRef.value === el) return;
  layer.setLayer(el);
  focusTrap.containerRef.value = el;
  emit('layerElementChange', el);
}

// ---- 类名 / 样式 ----------------------------------------------------------
const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

const rootClass = computed(() =>
  cx(layer.layerClassName.value, props.className, callerClass.value),
);

/** provider 声明的视口 inset：写在层容器上，corrective portal 也逃不掉。 */
const insetStyle = computed<CSSProperties>(() =>
  layerInsetProperties(layerContext?.inset) as CSSProperties,
);

const rootStyle = computed(() => {
  const style = toStyle(
    layer.layerStyle.value,
    insetStyle.value,
    portalWritingContext.value,
    props.xstyle,
    props.style,
    callerStyle.value,
  );
  return style;
});

const mergedAttrs = computed<Record<string, unknown>>(() => ({
  ...restAttrs.value,
  ...layer.layerAttrs.value,
}));

defineExpose({
  /** 当前是否打开。 */
  isOpen,
  isOpenPending,
  show: layer.show,
  hide: layer.hide,
  /** 层容器元素（官方 ref 转发语义）。 */
  el: layer.layerRef,
  /** 唯一 id / CSS anchor name。 */
  id: layer.id,
  anchorId: layer.anchorId,
  focusFirst: focusTrap.focusFirst,
  moveFocusOut: focusTrap.moveFocusOut,
  /** 命令式关闭（官方 `hide()`）。 */
  close: (reason: LayerDismissReason = 'api') => layer.hide(reason),
});

</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 useLayer.tsx styles + layerTextReset + layerStructureReset 逐条翻译
   * ========================================================================== */

  /* ---- base：所有层容器的 reset（含 popover 的 UA 背景覆盖） --------------- */
  .astryx-layer__root {
    margin-top: 0;
    margin-bottom: 0;
    margin-inline-start: 0;
    margin-inline-end: 0;
    padding-top: 0;
    padding-bottom: 0;
    padding-inline-start: 0;
    padding-inline-end: 0;
    border-width: 0;
    border-style: none;
    overflow: visible;
    background-color: transparent;
  }

  /* ---- layerTextReset.reset：层内容边界的排版基线 ------------------------- */
  .astryx-layer__root {
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    font-weight: var(--text-body-weight);
    line-height: var(--text-body-leading);
    font-style: normal;
    text-align: start;
    text-align-last: auto;
    text-indent: 0;
    text-transform: none;
    letter-spacing: normal;
    word-spacing: normal;
    text-shadow: none;
    white-space: normal;
    word-break: normal;
    overflow-wrap: normal;
    hyphens: manual;
  }

  /* ---- layerStructureReset.reset：结构性自定义属性停在层边界 -------------- */
  .astryx-layer__root {
    --step-connector-gap: initial;
    --_astryx-text-overflow-wrap: initial;
  }

  /* ---- keyboardCap：每个层都写自己的软键盘三变量（静态默认，内联可覆盖） -- */
  .astryx-layer__root {
    --_layer-keyboard-max-block-size: 100vh;
    --_layer-keyboard-overflow: visible;
    --_layer-keyboard-inset-block-end: initial;
  }

  /* ---- viewportFit：层盒被视口（减去 gutter）与软键盘 cap 限死 ------------
   * 官方 viewportStyles 只在 positioning === 'anchor' 时应用；custom 定位的层
   * 没有任何放置派生几何（useLayer.tsx viewportStyles/offsetStyle 为 null）。 */
  .astryx-layer__root.astryx-layer__mode-context:not(.astryx-layer__positioning-custom) {
    box-sizing: border-box;
    max-width: calc(calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    max-width: calc(calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
    max-height: calc(min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    max-height: calc(min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
  }

  /* ---- fixed 模式 --------------------------------------------------------- */
  .astryx-layer__root.astryx-layer__mode-fixed {
    inset: auto;
    position: fixed;
  }

  /* =========================================================================
   * 放置轴几何（官方 sideAbove/sideBelow/sideEnd/sideStart 与 placementAbove 等
   * 边距样式）。锚点侧 inset 接锚点远边，另一侧接视口边；offset 由内联变量提供。
   * custom 定位的层不派生任何几何（官方 positioning === 'custom' 语义）。
   * ========================================================================= */
  .astryx-layer__root.astryx-layer__placement-above:not(.astryx-layer__positioning-custom) {
    top: calc(0px - var(--_astryx-layer-lift, 0px));
    bottom: calc(anchor(outside) + var(--_astryx-layer-lift, 0px));
    margin-bottom: var(--_astryx-layer-clearance);
    margin-top: calc(max(var(--spacing-4), env(safe-area-inset-top, 0px), env(safe-area-inset-bottom, 0px)) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px)));
  }
  .astryx-layer__root.astryx-layer__placement-below:not(.astryx-layer__positioning-custom) {
    top: calc(anchor(outside) - var(--_astryx-layer-lift, 0px));
    bottom: calc(var(--_astryx-layer-lift, 0px));
    margin-top: var(--_astryx-layer-clearance);
    margin-bottom: calc(max(var(--spacing-4), env(safe-area-inset-top, 0px), env(safe-area-inset-bottom, 0px)) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px)));
  }
  .astryx-layer__root.astryx-layer__placement-start:not(.astryx-layer__positioning-custom) {
    inset-inline-start: 0;
    inset-inline-end: anchor(outside);
    margin-inline-end: var(--_astryx-layer-clearance);
    margin-inline-start: calc(max(var(--spacing-4), env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px)));
  }
  .astryx-layer__root.astryx-layer__placement-end:not(.astryx-layer__positioning-custom) {
    inset-inline-start: anchor(outside);
    inset-inline-end: 0;
    margin-inline-start: var(--_astryx-layer-clearance);
    margin-inline-end: calc(max(var(--spacing-4), env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px)));
  }

  /* =========================================================================
   * 对齐轴几何（官方 centerInline/centerBlock、alignInline* / alignBlock*、held*）
   * firstThatWorks 回退对必须与官方编译产物同序：先 env() -free 回退值，
   * 后完整值——支持 env() 的引擎取后者（官方 astryx.css 实测，如
   * `.xjlsgp1{inset-inline-start:max(calc(var(--spacing-4) + …),anchor(inside));
   * inset-inline-start:max(calc(max(var(--spacing-4),env(…)…)…),anchor(inside))}`）。
   * ========================================================================= */
  .astryx-layer__root.astryx-layer__align-center.astryx-layer__placement-above:not(.astryx-layer__positioning-custom),
  .astryx-layer__root.astryx-layer__align-center.astryx-layer__placement-below:not(.astryx-layer__positioning-custom) {
    inset-inline-start: 0;
    inset-inline-end: 0;
    margin-inline-start: calc(calc(var(--spacing-4) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px))));
    margin-inline-start: calc(calc(max(var(--spacing-4), env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px))));
    margin-inline-end: calc(calc(var(--spacing-4) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px))));
    margin-inline-end: calc(calc(max(var(--spacing-4), env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px))));
  }
  .astryx-layer__root.astryx-layer__align-center.astryx-layer__placement-start:not(.astryx-layer__positioning-custom),
  .astryx-layer__root.astryx-layer__align-center.astryx-layer__placement-end:not(.astryx-layer__positioning-custom) {
    top: calc(0px - var(--_astryx-layer-lift, 0px));
    bottom: calc(var(--_astryx-layer-lift, 0px));
    margin-top: calc(calc(var(--spacing-4) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px))));
    margin-top: calc(calc(max(var(--spacing-4), env(safe-area-inset-top, 0px), env(safe-area-inset-bottom, 0px)) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px))));
    margin-bottom: calc(calc(var(--spacing-4) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px))));
    margin-bottom: calc(calc(max(var(--spacing-4), env(safe-area-inset-top, 0px), env(safe-area-inset-bottom, 0px)) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px))));
  }

  .astryx-layer__root.astryx-layer__align-start.astryx-layer__placement-above:not(.astryx-layer__positioning-custom),
  .astryx-layer__root.astryx-layer__align-start.astryx-layer__placement-below:not(.astryx-layer__positioning-custom) {
    inset-inline-start: max(calc(var(--spacing-4) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px))), anchor(inside));
    inset-inline-start: max(calc(max(var(--spacing-4), env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px))), anchor(inside));
    inset-inline-end: 0;
    margin-inline-end: calc(calc(var(--spacing-4) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px))));
    margin-inline-end: calc(calc(max(var(--spacing-4), env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px))));
  }
  .astryx-layer__root.astryx-layer__align-end.astryx-layer__placement-above:not(.astryx-layer__positioning-custom),
  .astryx-layer__root.astryx-layer__align-end.astryx-layer__placement-below:not(.astryx-layer__positioning-custom) {
    inset-inline-start: 0;
    inset-inline-end: max(calc(var(--spacing-4) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px))), anchor(inside));
    inset-inline-end: max(calc(max(var(--spacing-4), env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px))), anchor(inside));
    margin-inline-start: calc(calc(var(--spacing-4) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px))));
    margin-inline-start: calc(calc(max(var(--spacing-4), env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px))));
  }
  .astryx-layer__root.astryx-layer__align-start.astryx-layer__placement-start:not(.astryx-layer__positioning-custom),
  .astryx-layer__root.astryx-layer__align-start.astryx-layer__placement-end:not(.astryx-layer__positioning-custom) {
    top: calc(max(calc(var(--spacing-4) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px))), anchor(inside)) - var(--_astryx-layer-lift, 0px));
    top: calc(max(calc(max(var(--spacing-4), env(safe-area-inset-top, 0px), env(safe-area-inset-bottom, 0px)) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px))), anchor(inside)) - var(--_astryx-layer-lift, 0px));
    bottom: calc(var(--_astryx-layer-lift, 0px));
    margin-bottom: calc(calc(var(--spacing-4) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px))));
    margin-bottom: calc(calc(max(var(--spacing-4), env(safe-area-inset-top, 0px), env(safe-area-inset-bottom, 0px)) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px))));
  }
  .astryx-layer__root.astryx-layer__align-end.astryx-layer__placement-start:not(.astryx-layer__positioning-custom),
  .astryx-layer__root.astryx-layer__align-end.astryx-layer__placement-end:not(.astryx-layer__positioning-custom) {
    top: calc(0px - var(--_astryx-layer-lift, 0px));
    bottom: calc(max(calc(var(--spacing-4) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px))), anchor(inside)) + var(--_astryx-layer-lift, 0px));
    bottom: calc(max(calc(max(var(--spacing-4), env(safe-area-inset-top, 0px), env(safe-area-inset-bottom, 0px)) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px))), anchor(inside)) + var(--_astryx-layer-lift, 0px));
    margin-top: calc(calc(var(--spacing-4) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px))));
    margin-top: calc(calc(max(var(--spacing-4), env(safe-area-inset-top, 0px), env(safe-area-inset-bottom, 0px)) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px))));
  }

  /* held*：锚点不在视口内时对齐 inset 跟随锚点、不再受 gutter 约束，让层保持
   * flip 给出的位置（官方 getAnchorGeometry：isAnchorInView 为 false 时在
   * [side, aligned] 之后追加 held*，同属性后者胜出；此处以更高特异度复现）。
   * 官方按对齐轴选 key：above/below 的对齐轴是 inline（heldInline*），
   * start/end 的对齐轴是 block（heldBlock*）——inline 的 held 绝不能落在
   * start/end 放置上，否则会覆盖放置轴自身的 anchor(outside) inset。 */
  .astryx-layer__root.astryx-layer__held.astryx-layer__align-start.astryx-layer__placement-above:not(.astryx-layer__positioning-custom),
  .astryx-layer__root.astryx-layer__held.astryx-layer__align-start.astryx-layer__placement-below:not(.astryx-layer__positioning-custom) {
    inset-inline-start: anchor(inside);
  }
  .astryx-layer__root.astryx-layer__held.astryx-layer__align-end.astryx-layer__placement-above:not(.astryx-layer__positioning-custom),
  .astryx-layer__root.astryx-layer__held.astryx-layer__align-end.astryx-layer__placement-below:not(.astryx-layer__positioning-custom) {
    inset-inline-end: anchor(inside);
  }
  .astryx-layer__root.astryx-layer__held.astryx-layer__align-start.astryx-layer__placement-start:not(.astryx-layer__positioning-custom),
  .astryx-layer__root.astryx-layer__held.astryx-layer__align-start.astryx-layer__placement-end:not(.astryx-layer__positioning-custom) {
    top: calc(anchor(inside) - var(--_astryx-layer-lift, 0px));
  }
  .astryx-layer__root.astryx-layer__held.astryx-layer__align-end.astryx-layer__placement-start:not(.astryx-layer__positioning-custom),
  .astryx-layer__root.astryx-layer__held.astryx-layer__align-end.astryx-layer__placement-end:not(.astryx-layer__positioning-custom) {
    bottom: calc(anchor(inside) + var(--_astryx-layer-lift, 0px));
  }

  /* ---- 工具提示等 keepsAnchorClear：内容溢出时在层内滚动 ------------------ */
  .astryx-layer__root.astryx-layer__scrolls-on-overflow {
    overflow-y: auto;
  }
  .astryx-layer__root.astryx-layer__anchor-clear {
    overflow-y: auto;
  }

  /* ==========================================================================
   * 入场动画（官方 layerAnimations.stylex.ts 逐条翻译）
   * 应用在填充层表面的元素上（layer 容器本身），方向取层落点侧。
   * ========================================================================== */
  .astryx-layer__root .astryx-layer__anim-target {
    display: contents;
  }
  .astryx-layer__root.astryx-layer__placement-below {
    animation-name: astryx-layer-enter-below;
    animation-duration: var(--duration-fast-max);
    animation-timing-function: var(--ease-standard);
    animation-fill-mode: backwards;
    transform-origin: var(--_astryx-layer-enter-origin, 50% 50%);
  }
  .astryx-layer__root.astryx-layer__placement-above {
    animation-name: astryx-layer-enter-above;
    animation-duration: var(--duration-fast-max);
    animation-timing-function: var(--ease-standard);
    animation-fill-mode: backwards;
    transform-origin: var(--_astryx-layer-enter-origin, 50% 50%);
  }
  .astryx-layer__root.astryx-layer__placement-end {
    animation-name: astryx-layer-enter-end;
    animation-duration: var(--duration-fast-max);
    animation-timing-function: var(--ease-standard);
    animation-fill-mode: backwards;
    transform-origin: var(--_astryx-layer-enter-origin, 50% 50%);
  }
  .astryx-layer__root.astryx-layer__placement-start {
    animation-name: astryx-layer-enter-start;
    animation-duration: var(--duration-fast-max);
    animation-timing-function: var(--ease-standard);
    animation-fill-mode: backwards;
    transform-origin: var(--_astryx-layer-enter-origin, 50% 50%);
  }
  .astryx-layer__root:where([dir='rtl'] *).astryx-layer__placement-end {
    animation-name: astryx-layer-enter-end-rtl;
  }
  .astryx-layer__root:where([dir='rtl'] *).astryx-layer__placement-start {
    animation-name: astryx-layer-enter-start-rtl;
  }

  /* hasEntranceAnimation=false：官方 useLayer 从不给层容器加动画；usePopover
   * 系浮层的入场所有权在内层表面（或官方根本无动画）。 */
  .astryx-layer__root.astryx-layer__no-entrance {
    animation-name: none;
  }

  /* Reduce Motion：非 coarse 直接出现；coarse（手指）用 200ms 交叉淡入。 */
  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-layer__root:is(.astryx-layer__placement-below, .astryx-layer__placement-above, .astryx-layer__placement-end, .astryx-layer__placement-start) {
      animation-name: none;
    }
  }
  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-layer__root.astryx-layer__placement-below,
    .astryx-layer__root.astryx-layer__placement-above,
    .astryx-layer__root.astryx-layer__placement-end,
    .astryx-layer__root.astryx-layer__placement-start {
      animation-name: astryx-layer-enter-fade;
      animation-duration: 200ms;
    }
  }

}
</style>
