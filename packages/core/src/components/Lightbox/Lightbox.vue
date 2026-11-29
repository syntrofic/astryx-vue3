<template>
  <!--
    官方根：原生 <dialog> + showModal()（顶层表面 / 页面 inert / ::backdrop）。
    服务端与首帧渲染同样的 DOM（官方 Lightbox 不做 useIsHydrating 分叉）。
  -->
  <dialog
    v-if="hasItem"
    ref="dialogEl"
    v-bind="dialogAttrs"
    @click="handleDialogClick"
    @keydown="handleDialogKeyDown"
    @cancel="handleDialogCancel">
    <ModalAnnounceProvider :dialog="dialogEl" :is-open="isOpen">
      <LayerContentBoundary>
        <!-- 官方 <MediaTheme mode="dark">：data-astryx-media="dark" + display:contents 包裹层 -->
        <MediaTheme mode="dark">
          <div
            ref="containerEl"
            class="astryx-lightbox__container"
            @pointerdown="handlePointerDown">
            <!-- 控件层 1：close + prev -->
            <div data-lightbox-chrome="" class="astryx-lightbox__chrome-layer">
              <LightboxControl
                icon="close"
                :label="t('@astryx.lightbox.close')"
                :has-zoom="hasZoom"
                place-class="astryx-lightbox__close-button"
                @click="handleClose" />
              <LightboxControl
                v-if="isGallery"
                icon="chevronLeft"
                :label="t('@astryx.lightbox.previous')"
                :is-disabled="!canPrev"
                :has-zoom="hasZoom"
                is-mirrored
                :place-class="'astryx-lightbox__nav-button astryx-lightbox__nav-prev'"
                @click="goToPrev" />
            </div>

            <!-- 舞台：一叠页面（每页一张照片 + 其 caption 带） -->
            <div data-lightbox-media="" class="astryx-lightbox__media-group">
              <div
                ref="imageWrapperEl"
                :class="imageWrapperClass"
                @pointermove="handlePointerMove"
                @pointerleave="handlePointerLeave"
                @dblclick="handleDoubleClick">
                <div
                  ref="trackEl"
                  :class="trackClass">
                  <div
                    v-for="i in pageIndexes"
                    :key="i"
                    :data-lightbox-page="String(i)"
                    :data-current="i === index ? '' : undefined"
                    :inert="i !== index ? true : undefined"
                    :aria-hidden="i !== index ? 'true' : undefined"
                    class="astryx-lightbox__page"
                    :style="pageOffsetStyle(i)">
                    <div
                      :ref="(el) => bindPageMedia(i, el)"
                      data-lightbox-page-media=""
                      v-bind="pageMediaZoomAttrs(i)"
                      :class="pageMediaClass(i)"
                      @dblclick="handleMediaDoubleClick(i, $event)">
                      <video
                        v-if="mediaArray[i]?.type === 'video'"
                        :src="mediaArray[i].src"
                        :aria-label="mediaArray[i].alt"
                        :controls="true"
                        :autoplay="isOpen && i === index && hasAutoPlay ? true : undefined"
                        :preload="i === index ? 'auto' : 'metadata'"
                        class="astryx-lightbox__video" />
                      <img
                        v-else
                        :src="mediaArray[i]?.src"
                        :alt="i === index ? mediaArray[i]?.alt ?? '' : ''"
                        :aria-hidden="i !== index ? 'true' : undefined"
                        :draggable="false"
                        class="astryx-lightbox__image" />
                    </div>
                    <div
                      v-if="hasCaptionBand"
                      :ref="(el) => bindCaptionBand(i, el)"
                      :class="captionBandClass(i)">
                      <template v-if="isRenderable(mediaArray[i]?.caption)">
                        <div
                          :id="i === index ? fullCaptionId : undefined"
                          data-lightbox-caption=""
                          :class="captionInBandClass(i)">
                          <div class="astryx-lightbox__caption-body">
                            <Text
                              :id="i === index ? captionId : undefined"
                              as="div"
                              type="body"
                              :max-lines="i === index && isCaptionOpen ? 0 : 2"
                              :has-truncate-tooltip="false"
                              :class="captionTextClass(i)"
                              :style="i === index && isCaptionScrolling ? captionTextStyle : undefined">
                              <div class="astryx-lightbox__caption-flow">
                                <span
                                  aria-hidden="true"
                                  class="astryx-lightbox__caption-toggle-place"
                                  :class="i === index && showCaptionPlace && 'astryx-lightbox__caption-toggle-place--shown'"
                                  :style="i === index && showCaptionPlace ? captionPlaceStyle : undefined" />
                                <LightboxCaptionNode :node="mediaArray[i]?.caption" />
                              </div>
                            </Text>
                            <Link
                              v-if="i === index"
                              :ref="bindCaptionToggle"
                              :hidden="hasCaptionToggle ? undefined : ''"
                              type="inherit"
                              color="inherit"
                              has-underline
                              :aria-expanded="isCaptionOpen ? 'true' : 'false'"
                              :aria-controls="fullCaptionId"
                              :class="captionToggleClass"
                              @click="toggleCaption">
                              {{ isCaptionOpen ? t('@astryx.lightbox.captionLess') : t('@astryx.lightbox.captionMore') }}
                            </Link>
                          </div>
                        </div>
                      </template>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 控件层 2：next + counter -->
            <div data-lightbox-chrome="" class="astryx-lightbox__chrome-layer">
              <LightboxControl
                v-if="isGallery"
                icon="chevronRight"
                :label="t('@astryx.lightbox.next')"
                :is-disabled="!canNext"
                :has-zoom="hasZoom"
                is-mirrored
                :place-class="'astryx-lightbox__nav-button astryx-lightbox__nav-next'"
                @click="goToNext" />
              <Text
                v-if="isGallery"
                as="div"
                type="body"
                :color="hasZoom ? 'inherit' : undefined"
                :class="counterClass">
                {{ index + 1 }} / {{ mediaArray.length }}
              </Text>
            </div>
          </div>
        </MediaTheme>
      </LayerContentBoundary>
    </ModalAnnounceProvider>
  </dialog>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Lightbox/Lightbox.tsx（2713 行）+ useLightbox.tsx

/**
 * @file Lightbox.vue
 * @input isOpen / media / index / defaultIndex / hasZoom / hasAutoPlay /
 *   xstyle / className / style + 原生 attrs
 * @output 原生 `<dialog>` 全屏查看器：稳定类 .astryx-lightbox；MediaTheme(dark)
 *   表面；gallery 的 prev/next（aria-label Previous/Next，边界 aria-disabled）+
 *   counter；caption 带（两行 clamp + more/less 开关，aria-expanded/aria-controls）；
 *   zoom 目标 role=button/tabindex/aria-pressed/aria-label=Zoom；Escape 走共享
 *   关闭栈；焦点包含 + 关闭/卸载时焦点返回 opener。
 * @position Lightbox 家族核心实现（见 index.ts）。
 *
 * 与官方对齐的关键点：
 * - 官方不在 DOM 上写 `role="dialog"` / `aria-modal`：原生 `<dialog>` 的隐式 role
 *   与 `showModal()` 的模态语义才是契约（多写会破坏 L2 parity）。本组件逐字符一致。
 * - 关闭请求（Escape / cancel / 遮罩 / Close 按钮）全部走 `onOpenChange(false)`；
 *   焦点还给打开查看器的控件，焦点环跟随最近输入方式。
 * - 动态页面位置沿用官方「内联 CSS 变量」形态：
 *   `--astryx-lightbox-page-offset: calc(i * (100% + 40px))`（zoomMedia.viewer.pageGap = 40）。
 * - 缩放/手势已移植到共享手势与 motion 内核之上：pinch（含 ctrl+wheel）/
 *   惯性 coast（animator.decay，Reduce Motion 下保持动量）/ 拖拽关闭 /
 *   滑动翻页 / spring 连续性均逐字对齐官方；剩余偏差见 docs/parity/Lightbox.md。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {notifyTopLayerEntry, useModalOutlet} from '../Layer/modalOutlet';
import {ModalAnnounceProvider} from '../../composables/ModalAnnounceProvider';
import {announceInModal} from '../../composables/useAnnounce';
import {LayerContentBoundary} from '../Layer/layerScopedContext';
import {
  computed,
  nextTick,
  onMounted,
  ref,
  shallowRef,
  useAttrs,
  watch,
  type CSSProperties,
} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {
  capturePressFocus,
  focusForLastInput,
  moveFocusLeftBehind,
  noteFocusWithin,
  prePressOpener,
  prepareFocusReturnOnRemoval,
  returnFocusForLastInput,
} from '../../utils/focusReturn';
import {useInteractionModalityTracking} from '../../utils/interactionModality';
import {
  isHTMLElement,
  TOUCH_QUERY,
  useFocusRegionContainment,
  useMediaQuery,
  useScrollLock,
  useTouchHitArea,
} from '../../composables';
import {activeElementFor} from '../../composables/nodeType';
import {TapGestureRecognizer, useGestureRecognizer} from '../../composables/gestures';
import {usePressTracker} from '../../composables/gestures/usePressTracker';
import {useElementRef} from '../../composables/useMergedRefs';
import {provideLayerDepth, resolveAnchor, useLayerDepth, useLayerDismissal, useLayerId} from '../Layer';
import {MediaTheme} from '../../theme';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Lightbox/Lightbox.generated';
import {Text, useTruncation} from '../Text';
import {observeResizeAfterLayout} from '../../utils/sharedResizeObserver';
import {observeContent} from '../../composables/sharedMutationObserver';
import {Link} from '../Link';
import LightboxControl from './LightboxControl.vue';
import LightboxCaptionNode from './LightboxCaptionNode';
import {placeFitsBesideLastLine, wouldPlacePushBlock} from './captionLayout';
import {useZoomCore} from './useZoomCore';
import {useZoomStage} from './useZoomStage';
import {PAGE_GAP, useLightboxPager} from './usePager';
import {
  ZOOM_MEDIA,
  SETTLE_SPRING,
  dismissBackdropAlpha,
  dismissChromeAlpha,
} from './zoomStage';
import {
  createMotionEngine,
  toSpring,
  type MotionEngine,
  type SpringDescription,
} from './motionEngine';
import type {LightboxMedia, LightboxProps} from './Lightbox.types';

defineOptions({name: 'AstryxLightbox', inheritAttrs: false});
registerEnglishFallback(english);

const props = withDefaults(defineProps<LightboxProps>(), {
  defaultIndex: 0,
  hasZoom: false,
  hasAutoPlay: false,
});

const emit = defineEmits<{
  'update:isOpen': [isOpen: boolean];
  openChange: [isOpen: boolean];
  'update:index': [index: number];
  indexChange: [index: number];
}>();

const attrs = useAttrs();
const t = useComponentTranslator();

/** 官方 `isRenderable`：null/undefined/boolean/'' 之外都算有内容。 */
function isRenderable(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}

// =============================================================================
// DOM refs / 引用
// =============================================================================
const dialogEl = ref<HTMLDialogElement | null>(null);
useElementRef(() => dialogEl.value, () => props.elementRef);
const {ref: trackDialogModality} = useInteractionModalityTracking();
const containerEl = ref<HTMLDivElement | null>(null);
const imageWrapperEl = ref<HTMLDivElement | null>(null);
let triggerElement: HTMLElement | null = null;

/** 每个页的 page-media / caption band 元素（函数 ref；换页后由 index 取当前页）。 */
function bindPageMedia(i: number, el: unknown): void {
  const element = (el as HTMLElement | null) ?? null;
  if (element == null) zoomPageMedia.delete(i);
  else zoomPageMedia.set(i, element);
}

function bindCaptionBand(i: number, el: unknown): void {
  const element = (el as HTMLElement | null) ?? null;
  if (element == null) captionBands.delete(i);
  else captionBands.set(i, element);
}

// =============================================================================
// 索引（受控 + 非受控，与官方 useControllableState 语义一致）
// =============================================================================
const uncontrolledIndex = ref(props.defaultIndex);
const isControlledIndex = computed(() => props.index !== undefined);
const requestedIndex = computed(() =>
  isControlledIndex.value ? (props.index as number) : uncontrolledIndex.value,
);

const mediaArray = computed<LightboxMedia[]>(() =>
  Array.isArray(props.media) ? props.media : [props.media],
);
const isGallery = computed(() => mediaArray.value.length > 1);
// 官方 wholeIndex：NaN → 0，其余取整；再夹到 [0, len-1]。
const wholeIndex = computed(() =>
  Number.isNaN(requestedIndex.value) ? 0 : Math.round(requestedIndex.value),
);
const index = computed(() =>
  Math.max(0, Math.min(wholeIndex.value, mediaArray.value.length - 1)),
);
const currentItem = computed<LightboxMedia | null>(() =>
  mediaArray.value.length > 0 ? (mediaArray.value[index.value] ?? null) : null,
);
const currentType = computed(() => currentItem.value?.type ?? 'image');
const isVideo = computed(() => currentType.value === 'video');
const canPrev = computed(() => isGallery.value && index.value > 0);
const canNext = computed(
  () => isGallery.value && index.value < mediaArray.value.length - 1,
);
const hasItem = computed(() => currentItem.value != null);
const hasZoom = computed(() => props.hasZoom);
const isZoomTarget = computed(() => props.hasZoom && !isVideo.value);
const isOpen = computed(() => props.isOpen);
/** 官方 useTouchPresentation().isTouch（TOUCH_QUERY，服务端 false）。 */
const isTouch = useMediaQuery(TOUCH_QUERY, false);

function setIndex(value: number): void {
  if (!isControlledIndex.value) {
    uncontrolledIndex.value = value;
  }
  emit('update:index', value);
  emit('indexChange', value);
}

// =============================================================================
// 关闭请求 / 关闭栈 / 滚动锁 / 焦点包含（复用 Layer + composables）
// =============================================================================
provideLayerDepth(useLayerDepth());

function requestClose(): void {
  emit('update:isOpen', false);
  emit('openChange', false);
}

/** Close 按钮 / 遮罩 / Escape 的统一关闭入口（官方 handleClose）。 */
function handleClose(): void {
  requestClose();
}

const {shouldDismissOnCloseRequest} = useLayerDismissal({
  isActive: () => isOpen.value,
  onDismiss: requestClose,
  // 官方 getContainer：dialog 自己的 document 即本层 document（iframe/PiP 同栈）。
  getContainer: () => dialogEl.value,
});
useScrollLock(isOpen);
useFocusRegionContainment(dialogEl, isOpen);

function handleCancel(event: Event): void {
  // 从内部冒泡上来的 cancel（如文件选择器被关闭）不是本 dialog 的关闭请求。
  if (event.target !== event.currentTarget) {
    return;
  }
  // 受控 <dialog>：永远 preventDefault，再由关闭栈规则应答（与官方一致）。
  event.preventDefault();
  if (!shouldDismissOnCloseRequest()) {
    return;
  }
  requestClose();
}

// =============================================================================
// 原生 dialog 同步：showModal() / close() / 焦点返回
// =============================================================================
function isNativeDialogOpen(dialog: HTMLDialogElement): boolean {
  if (typeof dialog.open === 'boolean') {
    return dialog.open;
  }
  return dialog.hasAttribute('open');
}

function showHost(dialog: HTMLDialogElement): void {
  const fn = (dialog as unknown as {showModal?: () => void}).showModal;
  if (typeof fn === 'function') {
    try {
      fn.call(dialog);
      notifyTopLayerEntry();
      return;
    } catch {
      // jsdom / 旧浏览器：回退到 open 属性（无 top-layer / inert）。
    }
  }
  dialog.setAttribute('open', '');
}

function closeHost(dialog: HTMLDialogElement): void {
  const fn = (dialog as unknown as {close?: () => void}).close;
  if (typeof fn === 'function') {
    try {
      fn.call(dialog);
      return;
    } catch {
      // 回退到移除 open 属性。
    }
  }
  dialog.removeAttribute('open');
}

/** 让原生落焦点的光环跟随输入方式，缺少原生落焦时用第一个可聚焦控件。 */
function focusFirstControl(dialog: HTMLDialogElement): void {
  const active = activeElementFor(dialog);
  if (isHTMLElement(active) && dialog.contains(active)) {
    focusForLastInput(active);
    return;
  }
  const target = dialog.querySelector<HTMLElement>(
    'button:not([disabled]):not([aria-disabled="true"]), [tabindex="0"]',
  );
  if (target) focusForLastInput(target);
}

function restoreFocus(): void {
  const trigger = triggerElement;
  triggerElement = null;
  if (trigger != null && trigger.isConnected) {
    returnFocusForLastInput(trigger);
  }
}

/** 把原生 dialog 与 `isOpen` 同步（官方 useIsomorphicLayoutEffect）。 */
function syncDialogState(): void {
  const dialog = dialogEl.value;
  if (dialog == null) return;

  if (isOpen.value) {
    if (!isNativeDialogOpen(dialog)) {
      const doc = dialog.ownerDocument;
      capturePressFocus(doc);
      const active = activeElementFor(dialog);
      // WebKit 在按压瞬间把已聚焦的 button blur 到 body（mousedown 默认动作），
      // 此时读 activeElement 只能拿到页面根；按官方焦点归还契约回补按压前的
      // 焦点快照。其它引擎快照永不启用（activeElement 仍正确）。
      triggerElement =
        isHTMLElement(active) && active !== doc.body && active !== doc.documentElement
          ? active
          : (prePressOpener(doc) ?? (isHTMLElement(active) ? active : null));
      showHost(dialog);
      focusFirstControl(dialog);
    }
    return;
  }

  if (isNativeDialogOpen(dialog)) {
    closeHost(dialog);
    restoreFocus();
  }
}

watch(dialogEl, (dialog, _previous, onCleanup) => {
  trackDialogModality(dialog);
  if (!dialog) return;
  const repairFocus = prepareFocusReturnOnRemoval(dialog);
  onCleanup(() => {
    if (!isNativeDialogOpen(dialog)) return;
    repairFocus(triggerElement);
    triggerElement = null;
  });
}, {flush: 'post'});
watch([dialogEl, isOpen], syncDialogState, {flush: 'post'});

// =============================================================================
// 缩放/手势内核（官方 useZoomCore + useZoomStage + zoomStage）
//
// 真实内核：pinch 缩放（越界让位 + 回弹）、ctrl+wheel、双击（UIKit 语义：
// 填满舞台、保持点不动、已缩放则回适配）、触摸 pan 的惯性/回弹、拖拽关闭
// （Photos：照片跟手缩小 + 遮罩/控件分层淡出 + data-zoom-dismissing）、
// 换页复位；键盘 + = - 0 与缩放态方向键平移保留。几何/常量见 zoomStage.ts。
// =============================================================================
function announce(message: string): void {
  const dialog = dialogEl.value;
  if (dialog) announceInModal(dialog, message);
}
const isZoomed = ref(false);
const KEYBOARD_PAN_STEP = 50;
const KEYBOARD_PAN_OFFSETS: Record<string, [number, number]> = {
  ArrowLeft: [KEYBOARD_PAN_STEP, 0],
  ArrowRight: [-KEYBOARD_PAN_STEP, 0],
  ArrowUp: [0, KEYBOARD_PAN_STEP],
  ArrowDown: [0, -KEYBOARD_PAN_STEP],
};

/** 当前页的 page-media（舞台）/ caption band（拖拽关闭时作为控件层淡化）。 */
const zoomPageMedia = new Map<number, HTMLElement>();
const captionBands = new Map<number, HTMLElement>();
const trackEl = ref<HTMLElement | null>(null);

/** 舞台 = 当前页的 page-media 盒（与官方 pageMediaRef 同位置）。 */
function stageElement(): HTMLElement | null {
  return zoomPageMedia.get(index.value) ?? null;
}

const zoom = useZoomCore({
  stage: stageElement,
  surface: () => trackEl.value,
  isEnabled: () => isOpen.value && isZoomTarget.value,
  itemKey: () => currentItem.value,
  onZoomedChange: next => {
    isZoomed.value = next;
    announce(t(next ? '@astryx.lightbox.zoomedIn' : '@astryx.lightbox.zoomedOut'));
  },
});

// =============================================================================
// 拖拽关闭的分层淡出（Photos）：遮罩 + 控件/邻页/caption 带
// =============================================================================
/** 懒创建并缓存的元素动画器（官方 animatorFor）。 */
const elementEngines = new WeakMap<Element, MotionEngine>();
function animatorFor(element: Element | null): MotionEngine | null {
  if (element == null) return null;
  let animator = elementEngines.get(element);
  if (animator == null) {
    animator = createMotionEngine(element as HTMLElement);
    elementEngines.set(element, animator);
  }
  return animator;
}

/** 对话框 `::backdrop` 的不透明度（伪元素没有内联样式 → 自定义属性）。 */
let backdropEngine: MotionEngine | null = null;
function backdropAnimator(): MotionEngine | null {
  const dialog = dialogEl.value;
  if (dialog == null) return null;
  if (backdropEngine == null) {
    backdropEngine = createMotionEngine(dialog, {
      cssProperties: {opacity: '--astryx-lightbox-backdrop-opacity'},
    });
    if (!document.querySelector('style[data-astryx-lightbox-backdrop]')) {
      const style = document.createElement('style');
      style.setAttribute('data-astryx-lightbox-backdrop', '');
      style.textContent =
        '.astryx-lightbox[data-lightbox-backdrop-fade]::backdrop { opacity: var(--astryx-lightbox-backdrop-opacity, 1); }';
      document.head.appendChild(style);
    }
    dialog.setAttribute('data-lightbox-backdrop-fade', '');
  }
  return backdropEngine;
}

/** 一次拖拽关闭涉及的元素；重置时恢复成 1。 */
let fadedEngines: MotionEngine[] = [];

/** 官方 dismissFades：band + 控件层 + 邻页 + caption（排除邻页里的副本）。 */
function dismissFades(): {backdrop: MotionEngine | null; chrome: MotionEngine[]} {
  const dialog = dialogEl.value;
  const container = containerEl.value;
  if (dialog == null || container == null) return {backdrop: null, chrome: []};
  const band = captionBands.get(index.value) ?? null;
  const elements: HTMLElement[] = [];
  if (band != null) elements.push(band);
  for (const element of container.querySelectorAll<HTMLElement>(
    '[data-lightbox-chrome], [data-lightbox-page]:not([data-current]), [data-lightbox-caption]',
  )) {
    if (
      element.parentElement?.closest('[data-lightbox-page]:not([data-current])') == null &&
      band?.contains(element) !== true
    ) {
      elements.push(element);
    }
  }
  return {
    backdrop: backdropAnimator(),
    chrome: elements
      .map(element => animatorFor(element))
      .filter((animator): animator is MotionEngine => animator != null),
  };
}

/** 拖拽关闭时去掉遮罩模糊（官方 `--_lightbox-backdrop-filter`）。 */
function setBackdropMoving(moving: boolean): void {
  const dialog = dialogEl.value;
  if (dialog == null) return;
  if (moving) dialog.style.setProperty('--_lightbox-backdrop-filter', 'none');
  else dialog.style.removeProperty('--_lightbox-backdrop-filter');
}

// 遮罩移动一次计一次数：释放的动画落定只在之后没有再次移动遮罩时才恢复模糊
// （官方 backdropMovesRef）。
let backdropMoves = 0;

/** 打开 / 关闭 / 换页后把照片、遮罩与控件恢复到静止。 */
function restoreAfterDismissal(): void {
  zoomStage.reset();
  backdropMoves += 1;
  setBackdropMoving(false);
  const faded = fadedEngines;
  fadedEngines = [];
  for (const animator of faded) animator.set({opacity: 1});
  backdropAnimator()?.set({opacity: 1});
  zoom.refreshElements();
}

const zoomStage = useZoomStage(zoom, {
  stage: stageElement,
  surface: () => trackEl.value,
  isEnabled: () => isOpen.value && isZoomTarget.value,
  itemKey: () => currentItem.value,
  onTapOutside: () => {
    // 舞台/空白条上的手指单击 = 遮罩点击（caption 由手势层排除）。
    handleClose();
  },
  onDragStart: () => {
    didDrag = true;
  },
  isTouchPresentation: () => isTouch.value,
  hasOuterPager: () => isGallery.value && isTouch.value,
  shouldBeginPinch: target => {
    return !(
      target instanceof Element &&
      target.closest('[data-lightbox-caption]') != null
    );
  },
  dismiss: {
    // 触摸表现的一部分（coarse 主指针下）；fine pointer 的拖拽不移动照片。
    isEnabled: () => isOpen.value && !isVideo.value && isTouch.value,
    onDrag: travel => {
      const {backdrop, chrome} = dismissFades();
      fadedEngines = [...(backdrop == null ? [] : [backdrop]), ...chrome];
      backdropMoves += 1;
      setBackdropMoving(true);
      backdrop?.set({opacity: dismissBackdropAlpha(travel)});
      const opacity = dismissChromeAlpha(travel);
      for (const animator of chrome) animator.set({opacity});
    },
    onRelease: (dismisses, touch) => {
      const {backdrop, chrome} = dismissFades();
      fadedEngines = [...(backdrop == null ? [] : [backdrop]), ...chrome];
      // 与照片同步：关闭用官方测量的弹簧，取消用共享 settle。
      const spring = dismisses
        ? ZOOM_MEDIA.dismiss.dismissSizeSpring
        : (toSpring(SETTLE_SPRING) as unknown as SpringDescription);
      const opacity = dismisses ? 0 : 1;
      const move = (backdropMoves += 1);
      setBackdropMoving(true);
      const backdropMotion = backdrop?.animate(
        {opacity},
        {spring, touchRelease: touch},
      );
      for (const animator of chrome) {
        animator.animate({opacity}, {spring, touchRelease: touch});
      }
      // 回到静止：模糊恢复，除非遮罩在此期间又移动过（官方 backdropMovesRef）。
      void backdropMotion?.finished.then(() => {
        if (!dismisses && backdropMoves === move) {
          setBackdropMoving(false);
        }
      });
    },
    onDismissed: () => {
      handleClose();
      // 调用方可以拒绝关闭：下一次渲染把照片/遮罩/控件带回来。
      void nextTick(() => {
        if (isOpen.value) restoreAfterDismissal();
        else {
          for (const animator of fadedEngines) animator.set({opacity: 1});
          fadedEngines = [];
        }
      });
    },
  },
});

// =============================================================================
// 画廊分页（官方 usePager 的 Vue 最小等价，见 usePager.ts）
// =============================================================================
/** 官方 onSettle：落定后把非落定页上残留的缩放/拖拽 transform 复位。 */
function resetSettledPageTransforms(settled: number): void {
  const track = trackEl.value;
  if (track == null) return;
  for (const page of Array.from(
    track.querySelectorAll<HTMLElement>('[data-lightbox-page]'),
  )) {
    if (page.getAttribute('data-lightbox-page') === String(settled)) continue;
    const media = page.querySelector<HTMLElement>('[data-lightbox-page-media]');
    if (media != null) {
      media.style.removeProperty('translate');
      media.style.removeProperty('scale');
    }
    const image = page.querySelector<HTMLImageElement>('img');
    if (image != null) {
      image.style.removeProperty('translate');
      image.style.removeProperty('scale');
    }
  }
}

const pager = useLightboxPager({
  viewport: () => imageWrapperEl.value,
  track: () => trackEl.value,
  count: () => mediaArray.value.length,
  index: () => index.value,
  // 拖拽翻页属于触摸表现（官方 isPanEnabled: isOpen && isGallery && isTouch）。
  isEnabled: () => isOpen.value && isGallery.value && isTouch.value,
  isAnimatedControlledChange: () => isTouch.value,
  isZoomed: () => zoom.api.isZoomed(),
  isAtEdge: direction => zoom.api.isAtEdge(direction),
  onIndexChange: next => {
    // 拖拽翻页：缩放照片在边缘把手势交给 pager；换页前复位缩放。
    setIndex(next);
  },
  onSettle: settled => resetSettledPageTransforms(settled),
  onTakeOverFromZoom: () => {
    zoomStage.reset();
  },
});

// The current page becomes inert during a Vue patch. Replace only focus that
// belonged to that outgoing page; keep focus on navigation and caption controls.
watch(index, () => {
  const viewport = imageWrapperEl.value;
  const note = noteFocusWithin(viewport?.querySelector<HTMLElement>('[data-current]'));
  if (!note || !isOpen.value) return;
  void nextTick(() => {
    if (!isOpen.value || !viewport?.isConnected) return;
    const target = isZoomTarget.value
      ? viewport.querySelector<HTMLElement>('[data-current] [data-lightbox-page-media]')
      : dialogEl.value?.querySelector<HTMLElement>('.astryx-lightbox__close-button');
    moveFocusLeftBehind(note, target, note.container);
  });
});

// 新媒体项从「未缩放」开始（官方渲染期 setIsZoomed(false)：新页不会先画成
// 缩放态；舞台在绘制前已把照片复位）。
watch(
  [() => index.value, () => currentItem.value?.src],
  () => {
    isZoomed.value = false;
  },
);

// 打开 / 换页 / 开关 zoom：核心按 itemKey 复位照片；这里补元素绑定与分层恢复。
watch(
  [index, isOpen, hasZoom],
  () => {
    void nextTick(() => {
      if (!isOpen.value) {
        zoomStage.reset();
        return;
      }
      restoreAfterDismissal();
    });
  },
  {flush: 'post'},
);
onMounted(() => {
  // WebKit 按压落焦偏差：捕获监听必须早于任何按压就位——syncDialogState 里再装
  // 时打开 viewer 的那次按压已经把焦点 blur 走了。挂载即装（幂等，每文档一次）。
  const doc = dialogEl.value?.ownerDocument ?? null;
  if (doc) capturePressFocus(doc);
  void nextTick(() => {
    if (isOpen.value) restoreAfterDismissal();
  });
});

// =============================================================================
// 指针（悬停光标 / 双击）
// =============================================================================
const OVER_PHOTO_ATTRIBUTE = 'data-lightbox-over-photo';
let pointerType = '';
let pressPoint: {x: number; y: number} | null = null;
let didDrag = false;

function handlePointerDown(event: PointerEvent): void {
  pointerType = event.pointerType || '';
  pressPoint = {x: event.clientX, y: event.clientY};
  const isOnStage =
    event.target instanceof Node &&
    imageWrapperEl.value?.contains(event.target) === true;
  if (event.pointerType !== 'touch' || isOnStage) {
    didDrag = false;
  }
}

function markPointerOverPhoto(event: PointerEvent): void {
  if (!isZoomTarget.value) return;
  const target = event.currentTarget as HTMLElement | null;
  if (target == null) return;
  if (event.pointerType === 'touch' || event.buttons !== 0) return;
  const photo =
    target.querySelector('[data-current] img') ?? target.querySelector('img');
  const rect = photo?.getBoundingClientRect();
  target.toggleAttribute(
    OVER_PHOTO_ATTRIBUTE,
    rect != null &&
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom,
  );
}

function handlePointerMove(event: PointerEvent): void {
  markPointerOverPhoto(event);
}

function handlePointerLeave(event: PointerEvent): void {
  if (!isZoomTarget.value) return;
  (event.currentTarget as HTMLElement | null)?.removeAttribute(OVER_PHOTO_ATTRIBUTE);
}

function handleDoubleClick(event: MouseEvent): void {
  // 手指的双击由手势层的双击判定负责；鼠标/笔走浏览器原生 dblclick。
  if (!isZoomTarget.value || pointerType === 'touch' ||
    (event.target instanceof Element && event.target.closest('[data-lightbox-caption], button, a'))) return;
  zoom.api.doubleClickAt(event.clientX, event.clientY);
}

/** page-media 上的双击（事件冒泡到 wrapper 也会触发；这里直接交给 core 一次）。 */
function handleMediaDoubleClick(i: number, event: MouseEvent): void {
  if (i !== index.value) return;
  event.stopPropagation();
  handleDoubleClick(event);
}

// =============================================================================
// 遮罩点击（官方 handleBackdropClick + isClickOutsideMedia 简化版）
// =============================================================================
function isOnCurrentMedia(x: number, y: number): boolean {
  const page = imageWrapperEl.value?.querySelector('[data-current]');
  const sized = (element: Element | null | undefined) => {
    const rect = element?.getBoundingClientRect();
    return rect && rect.width > 0 && rect.height > 0 ? rect : null;
  };
  const media = sized(page?.querySelector('img')) ?? sized(page?.querySelector('video'));
  const caption = sized(page?.querySelector('[data-lightbox-caption]'));
  if (caption && pointInRect(caption, x, y)) return true;
  return !!media && y >= media.top && y <= media.bottom &&
    x >= Math.min(media.left, caption?.left ?? media.left) &&
    x <= Math.max(media.right, caption?.right ?? media.right);
}

function pointInRect(rect: DOMRect | null | undefined, x: number, y: number): boolean {
  return !!rect && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

useGestureRecognizer(imageWrapperEl, () => new TapGestureRecognizer({
  name: 'lightbox-backdrop-tap',
  allowedPointerTypes: ['touch'],
  shouldBegin: tap => {
    const target = tap.trackedTouches[0]?.target;
    return !(target instanceof Element && target.closest('[data-lightbox-caption], [data-lightbox-chrome]'));
  },
}), tap => {
  if (tap.state !== 'ended') return;
  const {x, y} = tap.location();
  if (!isOnCurrentMedia(x, y)) handleClose();
}, {isEnabled: () => isOpen.value && !isZoomTarget.value, manageStyle: false});

function isClickOutsideMedia(event: MouseEvent): boolean {
  const wrapper = imageWrapperEl.value;
  const group = wrapper?.closest('[data-lightbox-media]');
  if (event.detail === 0 || pointerType === 'touch' || !group ||
    !(event.target instanceof Node) || !group.contains(event.target)) return false;
  const page = wrapper?.querySelector('[data-current]');
  const media = page?.querySelector('img') ?? page?.querySelector('video');
  const box = media?.parentElement;
  if (!media || !box) return false;
  const shown = media.getBoundingClientRect();
  const caption = page?.querySelector('[data-lightbox-caption]');
  const captionBox = caption?.getBoundingClientRect();
  const bandBox = caption?.parentElement?.getBoundingClientRect();
  const boxRect = box.getBoundingClientRect();
  const top = boxRect.top + (box.clientHeight - media.offsetHeight) / 2;
  const middle = boxRect.left + box.clientWidth / 2;
  const outside = (x: number, y: number): boolean =>
    !pointInRect(shown, x, y) && !pointInRect(captionBox, x, y) &&
    !pointInRect(bandBox, x, y) &&
    !(y >= top && y <= top + media.offsetHeight && Math.abs(x - middle) <= media.offsetWidth / 2);
  return outside(event.clientX, event.clientY) || (pressPoint !== null && outside(pressPoint.x, pressPoint.y));
}

function handleBackdropClick(event: MouseEvent): void {
  if (didDrag) {
    didDrag = false;
    return;
  }
  if (event.target instanceof Element && event.target.closest('[data-lightbox-caption], [data-lightbox-chrome]')) return;
  const isMediaClose = pointerType !== 'touch' && isClickOutsideMedia(event);
  if (
    event.target === event.currentTarget ||
    event.target === containerEl.value ||
    isMediaClose
  ) {
    requestClose();
  }
}

// =============================================================================
// 键盘：缩放 / 平移 / 画廊方向键（RTL 跟随渲染方向）
// =============================================================================
function isRtlElement(el: HTMLElement | null): boolean {
  if (el == null || typeof window === 'undefined') return false;
  return window.getComputedStyle(el).direction === 'rtl';
}

function goToPrev(): void {
  if (!canPrev.value) return;
  zoomStage.reset();
  setIndex(index.value - 1);
}

function goToNext(): void {
  if (!canNext.value) return;
  zoomStage.reset();
  setIndex(index.value + 1);
}

function handleKeyDown(event: KeyboardEvent): void {
  if (isZoomTarget.value) {
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoom.api.zoomIn();
      return;
    }
    if (event.key === '-') {
      event.preventDefault();
      zoom.api.zoomOut();
      return;
    }
    // Ctrl/Cmd + 0 是浏览器页面缩放的复位；让给浏览器。
    if (event.key === '0' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      zoom.api.zoomOut();
      return;
    }
    const panOffset = KEYBOARD_PAN_OFFSETS[event.key];
    if (zoom.api.isZoomed() && panOffset !== undefined) {
      event.preventDefault();
      const [dx, dy] = panOffset;
      zoom.api.panBy(dx, dy);
      return;
    }
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    const towardEnd =
      (event.key === 'ArrowRight') !== isRtlElement(dialogEl.value);
    if (towardEnd) {
      goToNext();
    } else {
      goToPrev();
    }
  }
}

/** zoom 目标的 Enter/Space（官方 handleImageKeyDown：只有目标本身才处理）。 */
function handleImageKeyDown(event: KeyboardEvent): void {
  if (event.target !== event.currentTarget) return;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    zoom.api.toggle();
  }
}

// =============================================================================
// 视频：翻页/关闭时暂停，hasAutoPlay 时播放当前
// =============================================================================
function syncVideos(): void {
  const container = containerEl.value;
  if (container == null) return;
  if (!isOpen.value) {
    for (const video of container.querySelectorAll<HTMLVideoElement>('video')) {
      if (!video.paused) video.pause();
    }
    return;
  }
  for (const video of container.querySelectorAll<HTMLVideoElement>(
    '[data-lightbox-page]:not([data-current]) video',
  )) {
    if (!video.paused) video.pause();
  }
  const onAPage = container.querySelector('[data-lightbox-page]') != null;
  const current = onAPage
    ? container.querySelector<HTMLVideoElement>(
        '[data-lightbox-page][data-current] [data-lightbox-page-media] video',
      )
    : (imageWrapperEl.value?.querySelector<HTMLVideoElement>('video') ?? null);
  if (props.hasAutoPlay && current != null && current.paused) {
    try {
      void Promise.resolve(current.play?.()).catch(() => {});
    } catch {
      // 浏览器可以拒绝无手势的播放。
    }
  }
}

watch([index, () => props.hasAutoPlay, isOpen], syncVideos, {flush: 'post'});
onMounted(syncVideos);

// =============================================================================
// 在对话框内播报画廊翻页
// =============================================================================
let previousIndex = index.value;
let wasOpenBefore = isOpen.value;
watch(
  [index, isOpen],
  ([nextIndex, nextOpen]) => {
    const indexChanged = previousIndex !== nextIndex;
    const wasOpen = wasOpenBefore;
    previousIndex = nextIndex;
    wasOpenBefore = nextOpen;
    // 只在「已经打开着的会话中切换图片」时播报：挂载 / 打开 / 关闭都不播。
    if (!indexChanged || !nextOpen || !wasOpen) return;
    const item = mediaArray.value[nextIndex];
    const position = {index: nextIndex + 1, total: mediaArray.value.length};
    announce(
      item?.alt
        ? t('@astryx.lightbox.mediaPosition', {alt: item.alt, ...position})
        : t('@astryx.lightbox.imagePosition', position),
    );
  },
  {flush: 'post'},
);

// =============================================================================
// Caption：两行 clamp + more/less 开关
// =============================================================================
const captionId = useLayerId();
const fullCaptionId = useLayerId();
const openCaptionIndex = ref<number | null>(null);
const isCaptionOpen = computed(() => openCaptionIndex.value === index.value);
const captionTruncation = useTruncation({
  maxLines: 2,
  get isExpanded() { return isCaptionOpen.value; },
});
const isCaptionClamped = captionTruncation.isTruncated;
const captionShownLines = ref(0);
const captionToggleWidth = ref(0);
const captionPlaceOff = ref(false);
const isCaptionScrolling = ref(false);
const hasCaptionToggle = computed(() => isCaptionClamped.value || isCaptionOpen.value);
const showCaptionPlace = computed(() =>
  hasCaptionToggle.value && !isCaptionScrolling.value && !captionPlaceOff.value &&
  captionShownLines.value > 0 && captionToggleWidth.value > 0,
);
const captionPlaceStyle = computed(() => ({
  '--astryx-lightbox-caption-lines': captionShownLines.value,
  '--astryx-lightbox-caption-width': `${captionToggleWidth.value}px`,
}));
const captionTextStyle = computed(() => ({
  '--astryx-lightbox-caption-beside-toggle': `${captionToggleWidth.value}px`,
}));
const captionToggleEl = shallowRef<HTMLElement | null>(null);
// 官方 `useTouchHitArea(hasCaptionToggle)`：开关一需要就拿 44px 粗指针命中带；
// 不再额外按 isOpen 关门（官方 hook 不看 isOpen）。
const captionTouchHitArea = useTouchHitArea(hasCaptionToggle);
function bindCaptionToggle(node: unknown): void {
  const element = resolveAnchor(node);
  captionToggleEl.value = element;
  captionTouchHitArea(element);
}
usePressTracker(captionToggleEl, {isEnabled: () => isOpen.value && hasCaptionToggle.value});
const hasCaptionBand = computed(() =>
  mediaArray.value.some((item) => isRenderable(item.caption)),
);

watch(index, () => {
  if (openCaptionIndex.value != null && openCaptionIndex.value !== index.value) {
    openCaptionIndex.value = null;
  }
});

// Keep reads together after layout. Ref changes, gallery paging and content
// changes renew the corresponding shared observer registrations.
watch(
  [dialogEl, index, isOpen, () => currentItem.value?.caption],
  ([dialog, _index, open, content], _previous, onCleanup) => {
    captionShownLines.value = 0;
    captionPlaceOff.value = false;
    isCaptionScrolling.value = false;
    const caption = open && isRenderable(content)
      ? dialog?.querySelector<HTMLElement>('[data-current] .astryx-lightbox__caption')
      : null;
    captionTruncation.ref(caption ?? null);
    if (!caption) return;
    const flow = caption.querySelector<HTMLElement>('.astryx-lightbox__caption-flow');
    const view = caption.ownerDocument.defaultView;
    if (!flow || !view) return;
    let active = true;
    let queued = false;
    const layout: CaptionLayout = {width: 0, cancelShrink: null, isCurrent: () => active};
    const measure = () => {
      if (!active || queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        if (active) measureCaption(caption, flow, view, layout);
      });
    };
    const box = caption.closest('[data-lightbox-caption]') ?? caption;
    const stopBox = observeResizeAfterLayout(box, measure);
    const stopFlow = observeResizeAfterLayout(flow, measure);
    const stopContent = observeContent(flow, measure);
    const onCaptionMediaLoad = () => {
      if (!isCaptionOpen.value) captionTruncation.ref(caption);
      measure();
    };
    flow.addEventListener('load', onCaptionMediaLoad, true);
    flow.addEventListener('loadedmetadata', onCaptionMediaLoad, true);
    const stopToggle = watch(captionToggleEl, (toggle, _, stop) => {
      if (!toggle) return;
      const unsubscribe = observeResizeAfterLayout(toggle, measure);
      if (unsubscribe) stop(unsubscribe);
      measure();
    }, {flush: 'post', immediate: true});
    const stopState = watch([isCaptionOpen, isCaptionClamped], measure, {flush: 'post'});
    measure();
    onCleanup(() => {
      active = false;
      layout.cancelShrink?.();
      stopBox?.();
      stopFlow?.();
      stopContent();
      flow.removeEventListener('load', onCaptionMediaLoad, true);
      flow.removeEventListener('loadedmetadata', onCaptionMediaLoad, true);
      stopToggle();
      stopState();
    });
  },
  {flush: 'post', immediate: true},
);

interface CaptionLayout {
  width: number;
  cancelShrink: (() => void) | null;
  isCurrent: () => boolean;
}

function measureCaption(
  caption: HTMLElement,
  flow: HTMLElement,
  view: Window,
  layout: CaptionLayout,
): void {
  const wasShrinking = layout.cancelShrink != null;
  layout.cancelShrink?.();
  layout.cancelShrink = null;
  const toggleWidth = captionToggleEl.value?.offsetWidth ?? 0;
  const open = isCaptionOpen.value;
  const scrolling = open && caption.scrollHeight > caption.clientHeight + 1;
  const style = view.getComputedStyle(caption);
  const line = parseFloat(style.lineHeight);
  isCaptionScrolling.value = scrolling;
  if (toggleWidth > 0) captionToggleWidth.value = toggleWidth;
  if (!Number.isFinite(line) || line <= 0) return;

  const verticalPadding = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
  const linesOf = (height: number) => Math.max(0, Math.round((height - verticalPadding) / line));
  const lineCount = linesOf(caption.clientHeight);
  const flowBox = flow.getBoundingClientRect();
  const textLines = Math.max(0, Math.round(flowBox.height / line));
  const hasNewWidth = layout.width !== caption.clientWidth;
  layout.width = caption.clientWidth;
  if (!open) {
    captionShownLines.value = lineCount;
    return;
  }

  // 图注流的首子是组件自己渲染的浮动元素（跨文档时 instanceof 不可靠，直接按
  // 官方语义作为 HTMLElement 使用）。
  const place = flow.firstElementChild as HTMLElement | null;
  if (!place) return;
  const placeBox = place.getBoundingClientRect();
  // Opening starts with the float hidden, so this layout has the text's natural lines.
  if (!scrolling && !captionPlaceOff.value && captionShownLines.value === 0) {
    const margin = parseFloat(view.getComputedStyle(place).marginInlineStart) || 0;
    captionPlaceOff.value = toggleWidth > 0 &&
      wouldPlacePushBlock(
        flow, place, view, flowBox.width - toggleWidth - margin,
        flowBox.top + textLines * line, line,
      );
    captionShownLines.value = textLines;
    return;
  }

  const shrinkNextFrame = (apply: () => void) => {
    const frame = view.requestAnimationFrame(() => {
      layout.cancelShrink = null;
      if (layout.isCurrent() && isCaptionOpen.value) apply();
    });
    layout.cancelShrink = () => view.cancelAnimationFrame(frame);
  };

  // A block pushed below the float would otherwise keep increasing the
  // measured height and the float's length on each resize delivery.
  if (!captionPlaceOff.value && placeBox.height > 0) {
    const blockBelow = Array.from(flow.querySelectorAll('*')).find(element =>
      element !== place &&
      !/^(?:inline|contents|none)/.test(view.getComputedStyle(element).display) &&
      Math.abs(element.getBoundingClientRect().top - placeBox.bottom) <= 1,
    );
    const range = flow.ownerDocument.createRange();
    if (blockBelow && typeof range.getBoundingClientRect === 'function') {
      range.setStartAfter(place);
      range.setEndBefore(blockBelow);
      const textBox = range.getBoundingClientRect();
      const blockTop = blockBelow.getBoundingClientRect().top;
      if (blockTop - (textBox.height > 0 ? textBox.bottom : flowBox.top) > line / 2) {
        const lines = Math.round(textBox.height / line) +
          Math.round((flowBox.bottom - blockTop) / line);
        shrinkNextFrame(() => {
          captionPlaceOff.value = true;
          captionShownLines.value = lines;
        });
        return;
      }
    }
  }

  captionShownLines.value = lineCount;
  if ((!hasNewWidth && !wasShrinking) || textLines >= lineCount || scrolling) return;
  const fit = placeFitsBesideLastLine(flow, line);
  const lines = fit === false && lineCount === textLines + 1 ? lineCount : textLines;
  if (lines >= lineCount) return;
  shrinkNextFrame(() => {
    captionShownLines.value = lines;
    if (fit == null) {
      // Vue commits the smaller float on the next microtask in this frame.
      void nextTick(() => {
        if (layout.isCurrent() && isCaptionOpen.value) {
          captionShownLines.value = Math.max(lines, linesOf(caption.clientHeight));
        }
      });
    }
  });
}

function toggleCaption(): void {
  if (!isCaptionOpen.value) captionShownLines.value = 0;
  captionPlaceOff.value = false;
  openCaptionIndex.value = isCaptionOpen.value ? null : index.value;
}


// =============================================================================
// 根元素属性（官方：themeProps + mergeProps + className/style + {...props} |
// layerClickBoundary 的 data-astryx-layer-root 与事件边界）
// =============================================================================
const rootTheme = themeProps('lightbox');

const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | string | undefined);
const rootClass = computed(() =>
  cx(rootTheme.class, props.className, callerClass.value),
);
const rootStyle = computed(() => {
  const styleProp = props.style;
  const callerStyleValue = callerStyle.value;
  return toStyle(
    props.xstyle as XStyle,
    typeof styleProp === 'string' ? undefined : styleProp,
    typeof callerStyleValue === 'string' ? undefined : callerStyleValue,
  );
});

const dialogAttrs = computed<Record<string, unknown>>(() => {
  const {
    class: _class,
    style: _style,
    onClick: _callerClick,
    onKeyDown: _callerKeyDown,
    onCancel: _callerCancel,
    ...rest
  } = attrs as Record<string, unknown>;

  const out: Record<string, unknown> = {
    class: rootClass.value,
    'data-astryx-layer-root': '',
    'aria-label': currentItem.value?.alt || t('@astryx.lightbox.mediaViewer'),
  };
  if (isRenderable(currentItem.value?.caption)) {
    out['aria-describedby'] = captionId;
  }
  const style = rootStyle.value;
  if (style != null) out.style = style;
  // 官方 `{...props}` 在 mergeProps 之后：调用方的 aria-* / id / data-* 覆盖内部值。
  Object.assign(out, rest);
  const testId = getDataTestId(props);
  if (testId != null) out['data-testid'] = testId;
  return out;
});

/** 读取调用方在 attrs 上的事件 handler（Vue 事件名大小写两种形态都认）。 */
function callerHandler(name: string): ((event: never) => void) | undefined {
  const map = attrs as Record<string, unknown>;
  const capitalized = `on${name.charAt(0).toUpperCase()}${name.slice(1)}`;
  const value = map[name] ?? map[capitalized];
  return typeof value === 'function' ? (value as (event: never) => void) : undefined;
}

/** 官方 layerClickBoundary：内部 handler 先执行，再调用调用方 onClick。 */
function handleDialogClick(event: MouseEvent): void {
  handleBackdropClick(event);
  callerHandler('onClick')?.(event as never);
}

function handleDialogKeyDown(event: KeyboardEvent): void {
  handleKeyDown(event);
  callerHandler('onKeyDown')?.(event as never);
}

/**
 * 官方把 onCancel 放在 `{...props}` 里：调用方传了 onCancel 会覆盖内部 handler。
 * 没有调用方 handler 时走关闭栈规则。
 */
function handleDialogCancel(event: Event): void {
  const caller = callerHandler('onCancel');
  if (caller != null) {
    caller(event as never);
    return;
  }
  handleCancel(event);
}

// =============================================================================
// 渲染视图模型
// =============================================================================
const pageIndexes = computed(() =>
  [index.value - 1, index.value, index.value + 1].filter(
    (i) => i >= 0 && i < mediaArray.value.length,
  ),
);

/** zoomMedia.viewer.pageGap = 40（官方 motion/uikit/zoomMedia）。 */

function pageOffsetStyle(i: number): CSSProperties {
  return {
    '--astryx-lightbox-page-offset': `calc(${i} * (100% + ${PAGE_GAP}px))`,
  } as CSSProperties;
}

const imageWrapperClass = computed(() => [
  'astryx-lightbox__image-wrapper',
  isZoomTarget.value && !isZoomed.value && 'astryx-lightbox__image-wrapper--zoomable',
  isZoomTarget.value && isZoomed.value && 'astryx-lightbox__image-wrapper--zoomed',
]);

const trackClass = computed(() => [
  'astryx-lightbox__track',
  isZoomTarget.value && 'astryx-lightbox__track--zoom-target',
  // 官方把 imageWrapperDismissTarget 应用在 track 上（触摸展示的拖拽关闭）。
  isTouch.value &&
    !isZoomTarget.value &&
    !isVideo.value &&
    'astryx-lightbox__image-wrapper--dismiss-target',
]);

function pageMediaClass(i: number): unknown[] {
  return [
    'astryx-lightbox__page-media',
    isZoomTarget.value && 'astryx-lightbox__page-media--zoom-target',
    isZoomTarget.value && i === index.value && 'astryx-lightbox__page-media--focus-ring',
  ];
}

function pageMediaZoomAttrs(i: number): Record<string, unknown> | undefined {
  if (!isZoomTarget.value || i !== index.value) return undefined;
  return {
    role: 'button',
    tabindex: '0',
    'aria-pressed': isZoomed.value ? 'true' : 'false',
    'aria-label': t('@astryx.lightbox.zoom'),
    onKeydown: handleImageKeyDown,
  };
}

function captionBandClass(i: number): unknown[] {
  return [
    'astryx-lightbox__caption-band',
    !isRenderable(mediaArray.value[i]?.caption) &&
      'astryx-lightbox__caption-band--bare',
    i === index.value &&
      isCaptionOpen.value &&
      'astryx-lightbox__caption-band--under-open',
  ];
}

function captionInBandClass(i: number): unknown[] {
  return [
    'astryx-lightbox__caption-in-band',
    i === index.value && isCaptionOpen.value && 'astryx-lightbox__caption-open',
  ];
}

function captionTextClass(i: number): unknown[] {
  return [
    'astryx-lightbox__caption',
    'astryx-lightbox__caption-clamped',
    i === index.value &&
      isCaptionOpen.value &&
      'astryx-lightbox__caption-text--open',
    i === index.value &&
      hasCaptionToggle.value &&
      isCaptionScrolling.value &&
      'astryx-lightbox__caption-text--beside-toggle',
    i === index.value && isCaptionOpen.value && captionPlaceOff.value &&
      !isCaptionScrolling.value && 'astryx-lightbox__caption-text--own-toggle-line',
  ];
}

const captionToggleClass = computed(() => [
  'astryx-lightbox__caption-toggle',
  !hasCaptionToggle.value && 'astryx-lightbox__caption-toggle--hidden',
]);

const counterClass = computed(() => [
  'astryx-lightbox__counter',
  hasZoom.value && 'astryx-lightbox__counter-backing',
  hasZoom.value && 'astryx-lightbox__counter-on-dark',
]);

defineExpose({
  /** 根元素（`<dialog>`）。 */
  el: dialogEl,
  /** 当前受控/非受控索引。 */
  index,
  /** 当前渲染的打开态。 */
  isOpen,
  show: () => {
    const dialog = dialogEl.value;
    if (dialog != null && !isNativeDialogOpen(dialog)) showHost(dialog);
  },
  close: () => {
    const dialog = dialogEl.value;
    if (dialog != null && isNativeDialogOpen(dialog)) closeHost(dialog);
  },
});
useModalOutlet(dialogEl, () => isOpen.value);
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 Lightbox.tsx styles（stylex.create → 声明逐条翻译）
   * ========================================================================== */

  /* ---- styles.dialog：原生 dialog 全屏表面 + layerTextReset/StructureReset/PaddingReset ---- */
  .astryx-lightbox {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    overflow: hidden;
    outline: none;
    /* 官方 layerTextReset.reset */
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
    /* 官方 layerStructureReset.reset */
    --step-connector-gap: initial;
    --_astryx-text-overflow-wrap: initial;
    /* 官方 overlayPaddingReset.reset */
    --container-padding-inline-start: 0px;
    --container-padding-inline-end: 0px;
    --container-padding-block-start: 0px;
    --container-padding-block-end: 0px;
    --container-corner-start-start: 0px;
    --container-corner-start-end: 0px;
    --container-corner-end-start: 0px;
    --container-corner-end-end: 0px;
    --_container-bleed-block-start: 0px;
    --_container-bleed-block-end: 0px;
    --layout-padding-outer-x: initial;
    --layout-padding-outer-y: initial;
    --layout-padding-own-outer-x: initial;
    --layout-padding-own-outer-y: initial;
    --layout-padding-inner-x: initial;
    --layout-padding-inner-y: initial;
    --_section-padding-propagated: initial;
  }

  /* 官方 stylex.firstThatWorks('100dvh', '100vh')：动态视口高度，旧引擎回退 100vh。 */
  @supports (height: 100dvh) {
    .astryx-lightbox {
      height: 100dvh;
    }
  }

  /* 官方 '::backdrop'：主题 overlay 色 + 2px 模糊（拖拽关闭时经变量移除模糊）。 */
  .astryx-lightbox::backdrop {
    background-color: var(--color-overlay);
    backdrop-filter: var(--_lightbox-backdrop-filter, blur(2px));
  }

  /* ---- styles.container ---- */
  .astryx-lightbox__container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    position: relative;
  }

  /* ---- styles.mediaGroup ---- */
  .astryx-lightbox__media-group {
    display: flex;
    flex-direction: column;
    align-items: center;
    align-self: stretch;
    flex-grow: 1;
    min-height: 0;
    max-width: 100%;
    max-height: 100%;
    overflow: hidden;
  }

  .astryx-lightbox__media-group:has([data-zoom-dismissing]) {
    overflow: visible;
  }

  /* ---- styles.imageWrapper ---- */
  .astryx-lightbox__image-wrapper {
    display: flex;
    align-items: center;
    justify-content: center;
    align-self: stretch;
    flex-grow: 1;
    flex-shrink: 1;
    flex-basis: 0;
    position: relative;
    overflow: hidden;
    cursor: default;
    user-select: none;
    min-height: 0;
  }

  .astryx-lightbox__image-wrapper:has([data-zoom-dismissing]) {
    overflow: visible;
  }

  /* ---- styles.imageWrapperDismissTarget（官方应用在 track 上） ---- */
  .astryx-lightbox__image-wrapper--dismiss-target {
    touch-action: pinch-zoom;
  }

  /* ---- styles.trackZoomTarget ---- */
  .astryx-lightbox__track--zoom-target {
    touch-action: pinch-zoom;
  }

  /* ---- styles.pageMediaZoomTarget ---- */
  .astryx-lightbox__page-media--zoom-target {
    touch-action: none;
    cursor: inherit;
  }

  .astryx-lightbox__page-media--zoom-target:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* ---- styles.track ---- */
  .astryx-lightbox__track {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-columns: 100%;
    grid-template-rows: minmax(0, 1fr) auto;
  }

  /* ---- styles.page + pageStyles.position（ADR-4：类规则 + 内联 CSS 变量） ---- */
  .astryx-lightbox__page {
    position: relative;
    grid-column: 1;
    grid-row: 1 / span 2;
    display: grid;
    grid-template-columns: 100%;
    grid-template-rows: subgrid;
    min-height: 0;
    will-change: transform;
    inset-inline-start: var(--astryx-lightbox-page-offset);
  }

  /* ---- styles.pageMedia ---- */
  .astryx-lightbox__page-media {
    grid-row: 1;
    min-height: 0;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  .astryx-lightbox__page-media:is([data-zoom-dismissing]) {
    overflow: visible;
    z-index: 1;
  }

  /* ---- 官方 focusOutlineStyles.focusVisible + styles.zoomButtonFocusInset ---- */
  .astryx-lightbox__page-media--focus-ring {
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }

  .astryx-lightbox__page-media--focus-ring:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: calc(-1 * var(--focus-outline-width));
  }

  /* ---- styles.captionBand ---- */
  .astryx-lightbox__caption-band {
    grid-row: 2;
    position: relative;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    min-width: 0;
    box-sizing: content-box;
    /* caption Text 的 type（SYNC：本文件 Text 的 type="body"） */
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    height: calc(var(--spacing-2) + 2lh);
    padding-bottom: calc(var(--spacing-3) + env(safe-area-inset-bottom, 0px));
    background-color: color-mix(in srgb, var(--color-on-light) 90%, transparent);
  }

  .astryx-lightbox__caption-band--under-open {
    background-color: transparent;
  }

  .astryx-lightbox__caption-band--bare {
    background-color: transparent;
  }

  /* ---- styles.captionInBand ---- */
  .astryx-lightbox__caption-in-band {
    display: flex;
    min-width: 0;
    max-width: 100%;
  }

  /* ---- styles.captionBody ---- */
  .astryx-lightbox__caption-body {
    position: relative;
    display: flex;
    align-items: flex-start;
    min-width: 0;
    max-width: 100%;
  }

  /* ---- styles.captionClamped ---- */
  .astryx-lightbox__caption-clamped {
    flex-shrink: 1;
    min-width: 0;
  }

  /* ---- styles.captionFlow ---- */
  .astryx-lightbox__caption-flow {
    display: block;
  }

  /* ---- styles.captionTogglePlace ---- */
  .astryx-lightbox__caption-toggle-place {
    float: right;
    display: none;
    margin-inline-start: var(--spacing-1);
    overflow: hidden;
    white-space: pre;
    user-select: none;
    visibility: hidden;
  }

  .astryx-lightbox__caption-toggle-place:dir(rtl) {
    float: left;
  }

  /* 官方 captionTogglePlace '::before'：每行一个 no-break space，占位与 caption 行数一致。 */
  .astryx-lightbox__caption-toggle-place::before {
    content: "\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0\A\A0";
  }

  /* ---- styles.captionTogglePlaceShown（动态：行数/宽度走内联变量，ADR-4） ---- */
  .astryx-lightbox__caption-toggle-place--shown {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--astryx-lightbox-caption-lines);
    width: var(--astryx-lightbox-caption-width);
    shape-outside: inset(calc(100% - 1lh + 0.5px) 0 0 0);
  }

  /* ---- styles.captionToggle ---- */
  .astryx-lightbox__caption-toggle {
    position: absolute;
    inset-inline-end: var(--spacing-3);
    bottom: 0;
  }

  /* ---- touchHitAreaStyles.layer（官方 internal/touchHitArea.stylex.ts） ----
     粗指针下 caption toggle 的 `::after` 是不可见命中带；insets 由共享
     useTouchHitArea/watchHitArea 测量并写到同一元素上。宿主本身 absolute，
     已经是命中带的 containing block。 */
  @media (pointer: coarse) {
    .astryx-lightbox__caption-toggle::after {
      content: '';
      position: absolute;
      inset: calc((var(--astryx-hit-inset-top, 0px) + var(--_hit-border-top, 0px)) * -1) calc((var(--astryx-hit-inset-right, 0px) + var(--_hit-border-right, 0px)) * -1) calc((var(--astryx-hit-inset-bottom, 0px) + var(--_hit-border-bottom, 0px)) * -1) calc((var(--astryx-hit-inset-left, 0px) + var(--_hit-border-left, 0px)) * -1);
      clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) var(--astryx-hit-inset-top, 0px), calc(100% - var(--astryx-hit-inset-right, 0px)) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) calc(100% - var(--astryx-hit-inset-bottom, 0px)), var(--astryx-hit-inset-left, 0px) var(--astryx-hit-inset-top, 0px));
    }
  }

  /* ---- styles.captionTextToggleOwnLine ---- */
  .astryx-lightbox__caption.astryx-lightbox__caption-text--own-toggle-line {
    padding-bottom: 1lh;
  }

  /* ---- styles.captionToggleHidden ---- */
  .astryx-lightbox__caption-toggle--hidden {
    display: none;
  }

  /* ---- styles.captionOpen ---- */
  .astryx-lightbox__caption-open {
    position: absolute;
    inset-inline: 0;
    bottom: 0;
    justify-content: center;
    max-width: none;
    padding-bottom: calc(var(--spacing-3) + env(safe-area-inset-bottom, 0px));
    background-color: color-mix(in srgb, var(--color-on-light) 90%, transparent);
  }

  /* ---- styles.captionTextOpen ---- */
  .astryx-lightbox__caption-text--open {
    max-height: calc(60dvh - var(--spacing-3) - env(safe-area-inset-bottom, 0px));
    overflow-y: auto;
    touch-action: pan-y pinch-zoom;
  }

  /* ---- styles.captionTextBesideToggle（动态宽度走内联变量，ADR-4） ---- */
  .astryx-lightbox__caption.astryx-lightbox__caption-text--beside-toggle {
    padding-inline-end: var(--astryx-lightbox-caption-beside-toggle);
  }

  /* ---- styles.imageWrapperZoomable ---- */
  .astryx-lightbox__image-wrapper--zoomable {
    cursor: default;
  }

  .astryx-lightbox__image-wrapper--zoomable:is([data-lightbox-over-photo]) {
    cursor: zoom-in;
  }

  .astryx-lightbox__image-wrapper--zoomable:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* ---- styles.imageWrapperZoomed ---- */
  .astryx-lightbox__image-wrapper--zoomed {
    cursor: grab;
  }

  .astryx-lightbox__image-wrapper--zoomed:is([data-zoom-dragging]) {
    cursor: grabbing;
  }

  .astryx-lightbox__image-wrapper--zoomed:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* ---- styles.image ---- */
  .astryx-lightbox__image {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    pointer-events: none;
    /* 缩放阶段以左上角为原点，用独立的 scale / translate 属性移动。 */
    transform-origin: 0 0;
  }

  /* ---- styles.video ---- */
  .astryx-lightbox__video {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    outline: none;
  }

  /* ---- styles.caption ---- */
  .astryx-lightbox__caption {
    padding-top: var(--spacing-2);
    padding-bottom: 0;
    padding-inline: var(--spacing-3);
    max-width: 600px;
    flex-shrink: 0;
  }

  /* ---- styles.closeButton ---- */
  .astryx-lightbox__close-button {
    position: absolute;
    top: var(--spacing-3);
    inset-inline-end: var(--spacing-3);
    z-index: 1;
  }

  /* ---- styles.navButton / navPrev / navNext ---- */
  .astryx-lightbox__nav-button {
    position: absolute;
    top: 50%;
    translate: 0 -50%;
    z-index: 1;
  }

  .astryx-lightbox__nav-prev {
    inset-inline-start: var(--spacing-3);
  }

  .astryx-lightbox__nav-next {
    inset-inline-end: var(--spacing-3);
  }

  /* ---- styles.counter ---- */
  .astryx-lightbox__counter {
    position: absolute;
    top: var(--spacing-3);
    inset-inline-start: var(--spacing-3);
    z-index: 1;
    pointer-events: auto;
  }

  /* ---- styles.controlButton ---- */
  .astryx-lightbox__control-button {
    pointer-events: auto;
  }

  /* ---- styles.chromeLayer ---- */
  .astryx-lightbox__chrome-layer {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
  }

  /* ---- styles.controlBacking ---- */
  .astryx-lightbox__control-backing {
    display: inline-flex;
    background-color: color-mix(in srgb, var(--color-on-light) 75%, transparent);
    border-radius: var(--radius-full);
  }

  /* ---- styles.counterBacking ---- */
  .astryx-lightbox__counter-backing {
    background-color: color-mix(in srgb, var(--color-on-light) 75%, transparent);
    border-radius: var(--radius-full);
    padding-inline: var(--spacing-2);
  }

  /* ---- styles.controlIcon（官方 xstyle 类；主题改按钮也保不住用于 on-dark） ---- */
  .astryx-lightbox .astryx-icon.astryx-lightbox--icon-control {
    color: var(--color-on-dark);
  }

  /* ---- 官方 rtlStyles.mirror（画廊箭头在 RTL 下镜像） ---- */
  .astryx-lightbox .astryx-icon.astryx-lightbox--icon-mirror:dir(rtl) {
    transform: scaleX(-1);
  }

  /* ---- styles.counterOnDark ---- */
  .astryx-lightbox__counter-on-dark {
    color: var(--color-on-dark);
  }
}
</style>
