<template>
  <div
    ref="viewportEl"
    class="astryx-toast__viewport"
    :class="viewportClasses"
    :style="insetStyle"
    :role="hasToasts ? 'region' : undefined"
    :aria-label="hasToasts ? label : undefined"
    :tabindex="hasToasts ? -1 : undefined"
    :popover="popoverEnabled ? 'manual' : undefined"
    data-astryx-layer-root=""
    @focusin="handleFocusIn">
    <ToastRow
      v-for="entry in visibleToasts"
      :key="entry.rowKey ?? entry.id"
      :entry="entry"
      :is-exiting="isExiting(entry.id)"
      :is-reversed="isReversed"
      :announce="store.announce"
      @exited="store.handleExited"
      @dismiss="handleDismiss" />
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/ToastViewport.tsx（视口元素 + 堆栈 + F6 + popover）

/**
 * @file ToastStack.vue
 * @input store / position / isTopLayer / aria-label / inset 内联样式
 * @output `.astryx-toast__viewport[...]` 视口元素 + toast 行堆栈
 * @position ToastViewportHost 私有渲染层：负责 CSS 栈、顶层 popover、F6
 *   「跳到通知」、焦点进入记录与焦点交接所需的 DOM。
 *
 * 官方语义逐条保留：
 * - 空视口 `display: none`（iOS Safari 底部工具栏着色问题）；
 * - 有 toast 时 `role="region"` + `aria-label="Notifications"` + `tabindex="-1"`；
 * - F6 把焦点移进最新 toast 的第一个控件（或行本身/视口）；Shift+Tab / Escape
 *   可自然离开（非模态，不做焦点陷阱）；
 * - `popover="manual"` + `showPopover()` 进入顶层，盖在 dialog 之上；
 * - focusin 记录「进入视口前」的元素，供关闭最后一条 toast 时归还焦点。
 */

import {computed, nextTick, onBeforeUnmount, onMounted, ref} from 'vue';
import type {CSSProperties} from 'vue';
import {cx} from '../../utils';
import {isHTMLElement, isNode} from '../../composables/nodeType';
import type {ToastDismissReason, ToastPosition} from './Toast.types';
import type {ToastStore} from './toastStore';
import {getFocusableIn} from './toastStore';
import ToastRow from './ToastRow.vue';

defineOptions({name: 'AstryxToastStack'});

const props = defineProps<{
  store: ToastStore;
  position: ToastPosition;
  isTopLayer: boolean;
  label: string;
  insetStyle?: CSSProperties;
}>();

const viewportEl = ref<HTMLDivElement | null>(null);
/**
 * 官方无条件写 `popover="manual"`；Vue 版按运行时能力探测后再写：
 * jsdom / 老浏览器没有 popover API，却可能有 `[popover]{display:none}` 的 UA
 * 规则，无条件写会把视口永久隐藏。真实浏览器（支持 showPopover）行为与官方一致：
 * 顶层提升 + showPopover()。见 docs/parity/Toast.md 偏差。
 */
const popoverSupported = ref(false);
const popoverEnabled = computed(
  () => props.isTopLayer && popoverSupported.value,
);
/** 焦点在视口内部（含 portaled 内容）最后到达的元素。 */
let lastFocusedWithin: EventTarget | null = null;

const hasToasts = computed(() => props.store.hasToasts.value);
const visibleToasts = computed(() => props.store.visibleToasts.value);
const isReversed = computed(
  () => props.position === 'topEnd' || props.position === 'topStart',
);

const positionClass = computed(() => {
  switch (props.position) {
    case 'topEnd':
      return 'astryx-toast__viewport--top-end';
    case 'topStart':
      return 'astryx-toast__viewport--top-start';
    case 'bottomStart':
      return 'astryx-toast__viewport--bottom-start';
    default:
      return 'astryx-toast__viewport--bottom-end';
  }
});

const viewportClasses = computed(() =>
  cx(
    'astryx-toast__viewport--inline-span',
    positionClass.value,
    !hasToasts.value && 'astryx-toast__viewport--empty',
  ),
);

const isExiting = (id: string): boolean => props.store.isExiting(id);

function handleDismiss(id: string, reason: ToastDismissReason): void {
  props.store.removeToast(id, reason);
}

function handleFocusIn(event: FocusEvent): void {
  // Focus entering from outside, however it came, is where a dismissal of the
  // last toast returns it. Focus coming back from the last element focused
  // within is not an entry, though it sits outside this element.
  const from = event.relatedTarget;
  const fromWithin =
    from === lastFocusedWithin ||
    (isNode(from) &&
      (event.currentTarget as HTMLElement).contains(from));
  lastFocusedWithin = event.target;
  if (isHTMLElement(from) && !fromWithin) {
    props.store.prevFocus.value = from;
  }
}

// F6 jumps focus into the toast viewport — the standard "go to notifications"
// affordance. Toasts are non-modal, so this only moves focus in; Shift+Tab /
// Escape let focus leave naturally.
function handleKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'F6') {
    return;
  }
  const el = viewportEl.value;
  if (el == null || !props.store.hasToasts.value) {
    return;
  }
  // Already inside the viewport — nothing to do.
  const active = el.ownerDocument.activeElement;
  if (isNode(active) && el.contains(active)) {
    return;
  }
  event.preventDefault();
  if (isHTMLElement(active)) {
    props.store.prevFocus.value = active;
  }
  // Newest toast is the last one rendered in the DOM.
  const toastNodes = el.querySelectorAll<HTMLElement>('[data-toast-id]');
  const newest = toastNodes[toastNodes.length - 1] ?? null;
  const focusable = getFocusableIn(newest) ?? newest ?? el;
  focusable.focus();
}

function showPopover(): void {
  const el = viewportEl.value;
  if (el == null || !props.isTopLayer) {
    return;
  }
  const show = (
    el as unknown as {showPopover?: () => void}
  ).showPopover;
  if (typeof show !== 'function') {
    return;
  }
  try {
    show.call(el);
  } catch {
    /* already showing / unsupported */
  }
}

function hidePopover(): void {
  const el = viewportEl.value;
  if (el == null) {
    return;
  }
  const hide = (
    el as unknown as {hidePopover?: () => void}
  ).hidePopover;
  if (typeof hide !== 'function') {
    return;
  }
  try {
    if (el.matches(':popover-open')) {
      hide.call(el);
    }
  } catch {
    /* :popover-open unsupported */
  }
}

onMounted(() => {
  props.store.viewportEl.value = viewportEl.value;
  viewportEl.value?.ownerDocument.addEventListener('keydown', handleKeyDown);
  const el = viewportEl.value as unknown as {showPopover?: () => void} | null;
  popoverSupported.value = typeof el?.showPopover === 'function';
  void nextTick(showPopover);
});

onBeforeUnmount(() => {
  viewportEl.value?.ownerDocument.removeEventListener('keydown', handleKeyDown);
  hidePopover();
  if (props.store.viewportEl.value === viewportEl.value) {
    props.store.viewportEl.value = null;
  }
});
</script>

<style>
@layer astryx-base {
  .astryx-toast__viewport {
    /* 官方 rootOutlet（display:contents 的宿主占位）与视口本体共用本组声明之外的规则。 */
    position: fixed;
    z-index: 500;
    display: flex;
    box-sizing: border-box;
    flex-direction: column;
    padding-block-start: max(var(--spacing-4), env(safe-area-inset-top, 0px));
    padding-block-end: calc(var(--spacing-4) + env(safe-area-inset-bottom, 0px));
    padding-inline-start: max(var(--spacing-4), env(safe-area-inset-left, 0px));
    padding-inline-end: max(var(--spacing-4), env(safe-area-inset-right, 0px));
    pointer-events: none;
    /* Reset popover styles — the popover attribute puts us in the top layer
       (above dialogs), but we don't want its default styles. */
    inset: unset;
    width: auto;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: inherit;
    overflow: visible;
  }

  @media (pointer: coarse) {
    .astryx-toast__viewport {
      padding-block-end: calc(var(--spacing-4) + max(env(safe-area-inset-bottom, 0px), 34px));
    }
  }

  .astryx-toast__viewport:is([dir='rtl'] *) {
    padding-inline-start: max(var(--spacing-4), env(safe-area-inset-right, 0px));
    padding-inline-end: max(var(--spacing-4), env(safe-area-inset-left, 0px));
  }

  .astryx-toast__viewport--empty {
    display: none;
  }

  .astryx-toast__viewport--inline-span {
    inset-inline-start: var(--astryx-layer-inset-inline-start, 0px);
    inset-inline-end: var(--astryx-layer-inset-inline-end, 0px);
  }

  .astryx-toast__viewport--bottom-end {
    bottom: var(--astryx-layer-inset-block-end, 0px);
    align-items: flex-end;
  }

  .astryx-toast__viewport--bottom-start {
    bottom: var(--astryx-layer-inset-block-end, 0px);
    align-items: flex-start;
  }

  .astryx-toast__viewport--top-end {
    top: var(--astryx-layer-inset-block-start, 0px);
    align-items: flex-end;
    flex-direction: column-reverse;
  }

  .astryx-toast__viewport--top-start {
    top: var(--astryx-layer-inset-block-start, 0px);
    align-items: flex-start;
    flex-direction: column-reverse;
  }

  .astryx-toast__row {
    pointer-events: auto;
    display: grid;
    width: 100%;
    max-width: 400px;
    min-width: 0;
    grid-template-rows: 1fr;
    transition-property: grid-template-rows, padding;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-toast__row {
      transition-duration: 0.01ms;
    }
  }

  /* A row opens from a closed track only when it first renders. */
  @starting-style {
    .astryx-toast__row--entering {
      grid-template-rows: 0fr;
      padding-block-end: 0;
    }
  }

  .astryx-toast__row--from-bottom {
    --_toast-slide-y: var(--spacing-2);
  }

  .astryx-toast__row--from-top {
    --_toast-slide-y: calc(-1 * var(--spacing-2));
  }

  /* The inter-toast gap is padding on each wrapper so it collapses with the
     grid track. The wrapper nearest the viewport edge drops that padding; the
     child flips because top stacks use column-reverse. */
  .astryx-toast__row--gap {
    padding-block-end: var(--spacing-2);
  }

  .astryx-toast__row--gap-reversed {
    padding-block-end: var(--spacing-2);
  }

  .astryx-toast__row--gap:last-child {
    padding-block-end: 0;
  }

  .astryx-toast__row--gap-reversed:first-child {
    padding-block-end: 0;
  }

  .astryx-toast__row--exiting {
    grid-template-rows: 0fr;
    padding-block-end: 0;
  }

  .astryx-toast__row-inner {
    width: 100%;
    max-width: 100%;
    min-width: 0;
    min-height: 0;
    /* Clip while the grid row opens and closes so the toast reads as folding
       into the stack. Once the entry transition settles, the companion style
       below releases the clip so the card's shadow can paint. */
    overflow: hidden;
  }

  .astryx-toast__row-inner--settled {
    overflow: visible;
  }

  /* 官方 rootOutlet / host（display:contents 的 Teleport 宿主） */
  .astryx-toast__outlet {
    display: contents;
  }
}
</style>
