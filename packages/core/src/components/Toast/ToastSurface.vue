<template>
  <div
    v-bind="rootAttrs"
    ref="rootRef"
    @mouseenter="pauseForPointer"
    @mouseleave="resumeForPointer"
    @focusin="pauseForFocus"
    @focusout="resumeForFocus"
    @pointerdown="gestureBindings.onPointerDown"
    @pointermove="gestureBindings.onPointerMove"
    @pointerup="gestureBindings.onPointerUp"
    @pointercancel="gestureBindings.onPointerCancel"
    @lostpointercapture="gestureBindings.onLostPointerCapture"
    @touchstart="gestureBindings.onTouchStart"
    @touchmove="gestureBindings.onTouchMove"
    @touchend="gestureBindings.onTouchEnd"
    @touchcancel="gestureBindings.onTouchCancel">
    <MediaDarkPage :side="measuredMediaMode == null ? fallbackMedia.darkPageSide : null">
      <MediaTheme :mode="measuredMediaMode ?? fallbackMedia.mode">
        <div class="astryx-toast__side" :class="textSide && 'astryx-toast__side--' + textSide">
        <ToastRender v-if="renderContent" :render="renderedCustomContent" />
        <div v-else class="astryx-toast__inner">
          <div ref="bodyRef" class="astryx-toast__content">
            <slot v-if="hasBodySlot" />
            <ToastRender v-else :render="renderedBody" />
          </div>

          <div class="astryx-toast__end-content">
            <slot v-if="hasEndContentSlot" name="end-content" />
            <ToastRender
              v-else-if="endContent != null"
              :render="renderedEndContent" />
            <Button
              variant="ghost"
              size="sm"
              :icon="closeIcon"
              class="astryx-toast-close"
              :label="dismissLabel"
              :is-icon-only="true"
              @click="handleDismiss" />
          </div>
        </div>
        </div>
      </MediaTheme>
    </MediaDarkPage>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/Toast.tsx（535 行，ToastSurface 部分）
//           + src/Toast/useToastGesture.ts（手势行为，见同目录 useToastGesture.ts）

/**
 * @file ToastSurface.vue
 * @input ToastSurfaceProps（ToastProps + ToastViewport 内部接线
 *   announce / timerKey / isRenderedBodyAnnouncement / hasEntryStarted /
 *   gestureDirection）
 * @output 单条 toast 卡片：根 `.astryx-toast[data-type]`（主题 target），内部
 *   `.astryx-toast__inner` / `.astryx-toast__content` / `.astryx-toast__end-content`，
 *   关闭按钮 stable class `.astryx-toast-close`
 * @position 内部视觉表面（官方未导出的 ToastSurface）。公开 `Toast.vue` 是它的
 *   薄包装（gestureDirection 恒 1）；视口里的卡片由 ToastRow 直接复用本组件。
 *
 * 关键契约（逐条对齐官方）：
 * - 卡片本身不是 live region；播报由视口唯一的共享通道负责（role=status/alert
 *   在 useAnnounce 的常驻 region 上）。内联 Toast 的调用方拥有播报权。
 * - 自动消失：默认 5000ms；hover / 卡片内焦点 / 触摸手势 / 窗口失焦各自独立
 *   暂停（任一仍成立就不恢复计时）；暂停期间把已过时间从剩余时间里扣掉，
 *   恢复后至少再给 1000ms。
 * - MediaTheme 表面明暗面由主题填充色对比度决定（见 toastMedia.ts）。
 * - 视觉 props → data-* 反射只用官方 themeProps('toast', {type})。
 *
 * - 关闭按钮使用组件翻译器，富内容显示后走共享 DOM 播报。
 */

import {computed, h, onBeforeUnmount, onMounted, ref, useSlots, watch} from 'vue';
import {MediaTheme} from '../../theme';
import {cx, themeProps} from '../../utils';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {ToastRender} from './ToastRender';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Toast/Toast.generated';
import type {ToastDismissReason, ToastSurfaceProps} from './Toast.types';
import {renderContentValue, useToastMediaMode} from './toastMedia';
import {MediaDarkPage} from '../../theme/MediaDarkPage';
import {pickInvertedSide} from '../../theme/mediaSide';
import {useSurfaceMediaMode} from '../../theme/useAutoMediaMode';
import {useToastGesture} from './useToastGesture';
import {INTERACTIVE_SELECTORS} from '../../composables/useClickableContainer';
import {isElement, isNode} from '../../composables/nodeType';
import {useAnnounceRenderedText} from '../../composables/useAnnounceRenderedText';

registerEnglishFallback(english);

defineOptions({name: 'AstryxToastSurface'});

const t = useComponentTranslator();

const props = withDefaults(defineProps<ToastSurfaceProps>(), {
  endContent: undefined,
  isExiting: false,
  renderContent: undefined,
  announce: undefined,
  timerKey: undefined,
  isRenderedBodyAnnouncement: false,
  hasEntryStarted: false,
});

const emit = defineEmits<{
  (event: 'dismiss', reason: ToastDismissReason): void;
}>();

const slots = useSlots();
const hasBodySlot = computed(() => slots.default != null);
const hasEndContentSlot = computed(() => slots['end-content'] != null);

/** 官方 `t('@astryx.toast.dismiss')` = "Dismiss notification"。 */
const dismissLabel = computed(() => t('@astryx.toast.dismiss'));

const isError = computed(() => props.type === 'error');

/**
 * 官方 `SWIPE_INTERACTIVE_TARGET_SELECTOR`（INTERACTIVE_SELECTORS + 可聚焦/可编辑）：
 * 手指从这些元素上开始时不算滑动关闭，避免和按钮点击/文本选择冲突。
 */
const SWIPE_INTERACTIVE_TARGET_SELECTOR = [
  INTERACTIVE_SELECTORS,
  '[tabindex]',
  '[contenteditable]:not([contenteditable="false"])',
].join(',');

/** 官方 `TOAST_ANNOUNCEMENT_EXCLUDED_SELECTOR`：自定义布局播报时排除控件。 */
const TOAST_ANNOUNCEMENT_EXCLUDED_SELECTOR = [
  'button',
  'input',
  'select',
  'textarea',
  'a[href]',
  '[role="button"]',
  '[role="link"]',
  '[tabindex]',
  '[contenteditable]:not([contenteditable="false"])',
  'svg',
  '[role="img"]',
].join(',');

function isInteractiveTarget(
  target: EventTarget | null,
  root: HTMLElement,
): boolean {
  if (!isElement(target)) {
    return false;
  }
  let current: Element | null = target;
  while (
    current != null &&
    current !== root &&
    current !== root.ownerDocument.body
  ) {
    if (current.matches(SWIPE_INTERACTIVE_TARGET_SELECTOR)) {
      return true;
    }
    current = current.parentElement;
  }
  return false;
}

const fallbackMedia = useToastMediaMode(isError);

const closeIcon = computed(() => h(Icon, {icon: 'close', size: 'sm', color: 'inherit'}));

const rootAttrs = computed(() => {
  const base = themeProps('toast', {type: props.type});
  return {
    ...base,
    class: cx(
      base.class,
      !props.hasEntryStarted && 'astryx-toast--entering',
      props.isExiting && 'astryx-toast--exiting',
    ),
  };
});

// ---- 内容渲染（ReactNode → Vue 可渲染值） ----------------------------------

const renderedBody = () => renderContentValue(props.body);
const renderedEndContent = () => renderContentValue(props.endContent);
const renderedCustomContent = () =>
  props.renderContent == null
    ? null
    : renderContentValue(
        props.renderContent({
          body: props.body,
          endContent: props.endContent,
          type: props.type,
          isAutoHide: props.isAutoHide,
          autoHideDuration: props.autoHideDuration,
          dismiss: handleDismiss,
        }),
      );

// ---- 自动消失计时 + 暂停来源 ------------------------------------------------

type PauseSource = 'pointer' | 'focus' | 'gesture' | 'window';

/** Every condition that holds the auto-hide timer is tracked on its own. */
const pauseSources = new Set<PauseSource>();
const bodyRef = ref<HTMLDivElement | null>(null);
let timer: ReturnType<typeof setTimeout> | null = null;
let remaining = props.autoHideDuration;
let startTime: number | null = null;
let boundWindow: Window | null = null;

function clearTimer(): void {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

function startTimer(): void {
  if (!props.isAutoHide) {
    // 官方 effect 的 cleanup 会清掉旧计时器后再 startTimer；Vue 版在
    // isAutoHide 由 true 变 false 时也必须取消已排队的计时。
    clearTimer();
    return;
  }
  if (pauseSources.size > 0) {
    return;
  }
  clearTimer();
  startTime = Date.now();
  timer = setTimeout(() => {
    emit('dismiss', 'auto');
  }, remaining);
}

function pauseTimer(source: PauseSource): void {
  const wasRunning = pauseSources.size === 0;
  pauseSources.add(source);
  if (!wasRunning) {
    return;
  }
  clearTimer();
  if (startTime != null) {
    const elapsed = Date.now() - startTime;
    remaining = Math.max(remaining - elapsed, 1000);
  }
}

function resumeTimer(source: PauseSource): void {
  if (!pauseSources.delete(source)) {
    return;
  }
  const root = rootRef.value;
  if (
    pauseSources.has('focus') &&
    root != null &&
    !root.contains(root.ownerDocument.activeElement)
  ) {
    pauseSources.delete('focus');
  }
  if (pauseSources.size > 0) {
    return;
  }
  startTimer();
}

function pruneStaleFocusHold(): void {
  const root = rootRef.value;
  if (
    pauseSources.has('focus') &&
    root != null &&
    !root.contains(root.ownerDocument.activeElement)
  ) {
    pauseSources.delete('focus');
  }
}

function pauseForPointer(): void {
  pauseTimer('pointer');
}

function resumeForPointer(): void {
  resumeTimer('pointer');
}

function pauseForFocus(): void {
  pauseTimer('focus');
}

function resumeForFocus(event: FocusEvent): void {
  // Focus moving between controls inside the card keeps it held.
  const next = event.relatedTarget;
  const root = rootRef.value;
  if (isNode(next) && root != null && root.contains(next)) {
    return;
  }
  resumeTimer('focus');
}

function pauseForGesture(): void {
  pauseTimer('gesture');
}

function resumeForGesture(): void {
  resumeTimer('gesture');
}

function bindWindowListeners(): void {
  const doc = rootRef.value?.ownerDocument;
  const view = doc?.defaultView;
  if (!doc || !view || boundWindow === view) return;
  unbindWindowListeners();
  boundWindow = view;
  view.addEventListener('blur', pauseForWindow);
  view.addEventListener('focus', resumeForWindow);
  // A toast raised in a blurred window starts held, until that window focuses.
  if (!doc.hasFocus()) pauseTimer('window');
}

function unbindWindowListeners(): void {
  boundWindow?.removeEventListener('blur', pauseForWindow);
  boundWindow?.removeEventListener('focus', resumeForWindow);
  boundWindow = null;
  pauseSources.delete('window');
}

function pauseForWindow(): void {
  pauseTimer('window');
}

function resumeForWindow(): void {
  resumeTimer('window');
}

function handleDismiss(): void {
  emit('dismiss', 'manual');
}

// ---- 手势 ------------------------------------------------------------------

const {rootRef, bindings: gestureBindings} = useToastGesture({
  direction: () => props.gestureDirection,
  isEnabled: () => !props.isExiting,
  canPauseTimer: () => props.isAutoHide,
  isTimerPaused: () => pauseSources.size > 0,
  pauseTimer: pauseForGesture,
  resumeTimer: resumeForGesture,
  dismiss: () => emit('dismiss', 'manual'),
  shouldIgnoreTarget: isInteractiveTarget,
});
const measuredMediaMode = useSurfaceMediaMode(rootRef, () => true, pickInvertedSide);
const textSide = computed(() => measuredMediaMode.value ??
  (fallbackMedia.value.unknownTextSide ? null : fallbackMedia.value.mode));

useAnnounceRenderedText(
  () => props.renderContent != null ? rootRef.value : bodyRef.value,
  () => props.announce != null && (props.renderContent != null || props.isRenderedBodyAnnouncement),
  () => props.timerKey ?? '',
  () => ({
    announce: props.announce,
    politeness: isError.value ? 'assertive' : 'polite',
    exclude: props.renderContent != null ? TOAST_ANNOUNCEMENT_EXCLUDED_SELECTOR : undefined,
  }),
);

// ---- 生命周期 / 计时器重置 ---------------------------------------------------

onMounted(() => {
  pruneStaleFocusHold();
  startTimer();
  if (props.isAutoHide) {
    bindWindowListeners();
  }
});

watch(
  () => [props.autoHideDuration, props.isAutoHide, props.timerKey] as const,
  () => {
    remaining = props.autoHideDuration;
    // An update in place can remove the focused control, which fires no blur:
    // a focus hold whose focus has left the card is stale.
    pruneStaleFocusHold();
    startTimer();
    if (props.isAutoHide) {
      bindWindowListeners();
    } else {
      unbindWindowListeners();
    }
  },
  {flush: 'post'},
);

onBeforeUnmount(() => {
  clearTimer();
  unbindWindowListeners();
});
</script>

<style>
@layer astryx-base {
  .astryx-toast {
    padding-block: var(--spacing-4);
    padding-inline: var(--spacing-4);
    border-radius: var(--radius-container);
    box-sizing: border-box;
    width: 400px;
    max-width: 100%;
    box-shadow: var(--shadow-med);
    opacity: var(--_toast-swipe-opacity, 1);
    font-family: var(--font-family-body);
    /* 官方 typeScaleDefaults['--text-body-size' / '--text-body-leading']，编译产物
       astryx.css 为 var(--text-body-size) / var(--text-body-leading)。 */
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    transform: translateY(var(--_toast-swipe-y, 0px)) scale(var(--_toast-swipe-scale, 1));
    transition-property: opacity, transform;
    transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)) + 0.01s * var(--_astryx-reduced-motion, 0));
    transition-timing-function: var(--ease-standard);
    background-color: var(--color-background-inverted);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-toast {
      transition-duration: 0.01ms;
    }
  }

  @starting-style {
    .astryx-toast--entering {
      opacity: 0;
      transform: translateY(var(--_toast-slide-y, var(--spacing-2)));
    }
  }

  .astryx-toast[data-type='error'] {
    background-color: var(--color-background-error-inverted);
  }

  .astryx-toast__side { display: contents; }
  .astryx-toast__side--dark { --color-text-primary: var(--color-on-dark); color: var(--color-on-dark); }
  .astryx-toast__side--light { --color-text-primary: var(--color-on-light); color: var(--color-on-light); }

  .astryx-toast__inner {
    display: flex;
    align-items: flex-start;
    flex-wrap: nowrap;
    gap: var(--spacing-3);
    width: 100%;
  }

  .astryx-toast__content {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
    --_astryx-text-overflow-wrap: anywhere;
  }

  .astryx-toast--exiting {
    opacity: 0;
    transform: translateY(var(--_toast-swipe-exit-y, var(--_toast-swipe-y, var(--_toast-slide-y, var(--spacing-2))))) scale(var(--_toast-swipe-scale, 1));
  }

  /* The close button draws in the card's text color, the color the card's
     body text inherits. */
  /* 官方 close 样式在 Button 的 xstyle 末位（last-wins 盖过 ghost 的 color）；
     双类特异性才能赢过 `.astryx-button[data-variant='ghost']`。 */
  .astryx-button.astryx-toast-close {
    color: inherit;
  }

  .astryx-toast__end-content {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    height: calc(var(--text-body-size) * var(--text-body-leading));
    margin-inline-end: calc(var(--spacing-1) * -1);
  }
}
</style>
