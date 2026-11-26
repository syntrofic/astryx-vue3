<template>
  <dialog
    ref="dialogEl"
    v-bind="dialogAttrs"
    :class="dialogClass"
    :style="dialogStyle"
    @cancel="handleCancel"
    @click="handleDialogClick">
    <template v-if="isSwitcherItem">
      <div
        ref="positionerEl"
        class="astryx-bottom-sheet__positioner"
        :class="{
          'astryx-bottom-sheet__positioner--top': isInteractive,
          'astryx-bottom-sheet__positioner--aligning': phase === 'aligning' || phase === 'fading' || phase === 'covered',
        }"
        :style="switcherPositionerStyle"
        :hidden="!isPresented"
        :aria-hidden="isBlocked ? 'true' : undefined"
        :inert="isBlocked ? true : undefined">
        <BottomSheetPanel
          v-bind="panelAttrs"
          ref="panelEl"
          :state="panelState"
          :is-entering="phase === 'entering'"
          :is-entry-settled="false"
          :is-swipe-dismiss-allowed="isInteractive && purpose === 'info'"
          :is-dismiss-requested-open="isInteractive"
          :height="height"
          :label="label"
          :padding="padding"
          :snap-points="snapPoints"
          :xstyle="xstyle"
          :class-name="panelClassName"
          :style="panelStyle"
          :is-open-requested="isInteractive"
          :is-page-scroll-locked="hasScrim"
          @dismiss="requestClose"
          @swipe-exit-settled="finishSwipeExit"
          @scrim-fade="handleScrimFade"
          @scrim-opacity="handleScrimOpacity">
          <ModalAnnounceProvider :dialog="dialogEl" :is-open="isPresented && hasScrim">
            <LayerContentBoundary>
              <BottomSheetHostBoundary :is-open="isInteractive"><slot /></BottomSheetHostBoundary>
            </LayerContentBoundary>
          </ModalAnnounceProvider>
        </BottomSheetPanel>
      </div>
    </template>
    <BottomSheetPanel
      v-else
      v-bind="panelAttrs"
      ref="panelEl"
      :state="panelState"
      :is-entering="isEntering"
      :is-entry-settled="isEntrySettled"
      :is-swipe-dismiss-allowed="purpose === 'info'"
      :is-dismiss-requested-open="isOpen"
      :height="height"
      :label="label"
      :padding="padding"
      :snap-points="snapPoints"
      :xstyle="xstyle"
      :class-name="panelClassName"
      :style="panelStyle"
      :is-open-requested="isPresented"
      :is-page-scroll-locked="hasScrim"
      @dismiss="requestClose"
      @scrim-fade="handleScrimFade"
      @scrim-opacity="handleScrimOpacity"
      @entry-settled="releaseSettled"
      @swipe-exit-settled="finishSwipeExit">
      <ModalAnnounceProvider :dialog="dialogEl" :is-open="isPresented && hasScrim">
        <LayerContentBoundary>
          <BottomSheetHostBoundary :is-open="isOpen"><slot /></BottomSheetHostBoundary>
        </LayerContentBoundary>
      </ModalAnnounceProvider>
    </BottomSheetPanel>
    <BottomSheetEdgeTint v-if="isPresented" />
  </dialog>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/BottomSheet/BottomSheet.tsx（1384 行，host 子集）
//           + BottomSheetSwitcher.tsx 的 step host 部分

/**
 * @file BottomSheet.vue
 * @input label / isOpen + onOpenChange（standalone）或 sheetId（switcher step）/
 *   height / snapPoints / hasScrim / purpose / padding / xstyle / className /
 *   style + 默认插槽
 * @output 原生 `<dialog>` 承载的底部面板：模态（showModal + ::backdrop +
 *   滚动锁 + 焦点包含）或非模态（showPopover('manual')）；panel 的 DOM 由
 *   BottomSheetPanel 复刻官方 SSR 结构。
 * @position 遮罩层家族；BottomSheetSwitcher 内作为 step 复用同一实现。
 *
 * 关键行为（对齐官方注释）：
 * - 服务端/水合首帧关闭；水合后首次打开「静默」（无升起动画）。
 * - `hasScrim` 决定 showModal vs showPopover；scrim 点击关闭只在 purpose=info；
 *   Escape 交给共享关闭栈（required 吞键）。
 * - 关闭保留 panel 到退出过渡结束（样式 `--closing`），然后再离开原生宿主。
 *
 * 已登记裁剪（TEMP-PENDING，见 docs/parity/BottomSheet.md）：
 * - bottomSheetStack 的按压来源判定、closing group 与中断接续；
 * - 触摸入场 input hold；
 */

import {useModalOutlet} from '../Layer/modalOutlet';
import {ModalAnnounceProvider} from '../../composables/ModalAnnounceProvider';
import {LayerContentBoundary} from '../Layer/layerScopedContext';
import {
  computed,
  inject,
  isRef,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  toValue,
  useAttrs,
  watch,
  type CSSProperties,
} from 'vue';
import {isHTMLElement, useFocusRegionContainment, useIsHydrating, useScrollLock} from '../../composables';
import {closestAlongFlatTree, containsAlongFlatTree, deepActiveElementFor} from '../../composables/flatTree';
import {activeElementFor} from '../../composables/nodeType';
import {cx, toStyle, type XStyle} from '../../utils';
import {provideLayerDepth, resolveAnchor, useLayerDepth, useLayerDismissal} from '../Layer';
import BottomSheetPanel from './BottomSheetPanel.vue';
import BottomSheetEdgeTint from './BottomSheetEdgeTint.vue';
import {BottomSheetEscapeContext} from './bottomSheetEscape';
import {BottomSheetHostBoundary, BottomSheetHostContext} from './BottomSheetHostBoundary';
import {BottomSheetSwitcherContext} from './BottomSheetSwitcher.context';
import {focusForLastInput, prepareFocusRepairOnRemoval, returnFocusForLastInput} from '../../utils/focusReturn';
import {useInteractionModalityTracking} from '../../utils/interactionModality';
import {
  BOTTOM_SHEET_STACK_DEFAULT_VIEW,
  cancelDeferredNonModalSheet,
  cancelScrimWrite,
  getBottomSheetBeneath,
  hasBottomSheetAbove,
  reportClosedTogether,
  writeScrimOpacity,
  type BottomSheetScrimWrite,
  showNonModalSheet,
  notifyBottomSheetHostChanged,
  registerBottomSheetHost,
  type BottomSheetStackView,
} from './bottomSheetStack';
import type {BottomSheetRuntimeProps} from './BottomSheet.types';
import {useSettledOpen} from './useSettledOpen';

defineOptions({name: 'AstryxBottomSheet', inheritAttrs: false});

const props = withDefaults(defineProps<BottomSheetRuntimeProps>(), {
  height: 'capped',
  hasScrim: true,
  purpose: 'info',
  padding: undefined,
  snapPoints: undefined,
  isOpen: undefined,
  onOpenChange: undefined,
  finalFocusRef: undefined,
  sheetId: undefined,
});

const emit = defineEmits<{
  'update:isOpen': [isOpen: boolean];
  openChange: [isOpen: boolean];
}>();

const attrs = useAttrs();
const switcher = inject(BottomSheetSwitcherContext, null);
const escapeDismiss = inject(BottomSheetEscapeContext, true);
const isSwitcherItem = computed(
  () => switcher != null && typeof props.sheetId === 'string' && props.sheetId.length > 0,
);

const isHydrating = useIsHydrating();
const hostOpen = BottomSheetHostContext.inject();
const isOpen = computed(
  () =>
    isSwitcherItem.value || props.isOpen == null
      ? false
      : props.isOpen && (hostOpen?.value ?? true) && !isHydrating.value,
);
const {settled, release: releaseSettled} = useSettledOpen(
  () => props.isOpen === true,
  () => isOpen.value,
  false,
);
const isEntrySettled = computed(() => settled.value && isOpen.value);

/** 面板状态（官方 BottomSheetPanelState 的字符串投影）。 */
const panelState = computed<'hidden' | 'open' | 'held' | 'retained' | 'exiting'>(() => {
  if (isSwitcherItem.value) {
    if (phase.value === 'active' || phase.value === 'entering' ||
        phase.value === 'covered' || phase.value === 'aligning') return 'open';
    if (phase.value === 'hidden') return 'hidden';
    if (phase.value === 'exiting') return 'exiting';
    return 'retained';
  }
  if (isOpen.value) return 'open';
  if (isReplacing.value) return replacementPhase.value === 'fading' ? 'retained' : 'held';
  if (!presented.value) return 'hidden';
  return isCloseSettled.value ? 'exiting' : 'open';
});

// ---- switcher step phase ------------------------------------------------------
const hasScrim = computed(() =>
  isSwitcherItem.value ? switcher?.hasScrim ?? props.hasScrim : props.hasScrim,
);
const phase = computed(() =>
  isSwitcherItem.value
    ? switcher!.getSheetPhase(String(props.sheetId ?? ''))
    : isOpen.value
      ? 'active'
      : presented.value
        ? 'exiting'
        : 'hidden',
);
const isPresented = computed(() =>
  isSwitcherItem.value ? phase.value !== 'hidden' : presented.value,
);
const sheetId = computed(() => String(props.sheetId ?? ''));
const ownsSwitcherScrim = computed(() => switcher?.ownsScrim(sheetId.value) === true);
const switcherPositionerStyle = computed(() => ({
  '--_sheet-switcher-alignment': `${switcher?.alignmentOffset(sheetId.value) ?? 0}px`,
}));
const isInteractive = computed(() =>
  isSwitcherItem.value ? phase.value === 'active' || phase.value === 'entering' : isOpen.value,
);
const isBlocked = computed(
  () =>
    (isSwitcherItem.value &&
      phase.value !== 'active' &&
      phase.value !== 'entering') ||
    stackView.value.isBlocked,
);

// ---- bottomSheetStack（多 sheet 堆叠 / 让位 / scrim 归属） --------------------
const stackKey = {};
const stackView = shallowRef<BottomSheetStackView>(BOTTOM_SHEET_STACK_DEFAULT_VIEW);
let unregisterStackHost: (() => void) | null = null;
const scrimWrite: BottomSheetScrimWrite = {cancel: null};
let scrimFadeDuration: string | null = null;

function handleScrimFade(fade: {durationMs: number; easing: string} | null): void {
  const dialog = dialogEl.value;
  if (!dialog) return;
  const {style} = dialog;
  const currentDuration = style.getPropertyValue('--_sheet-scrim-duration');
  if (!fade) {
    if (scrimFadeDuration !== null && currentDuration === scrimFadeDuration) {
      style.removeProperty('--_sheet-scrim-duration');
      style.removeProperty('--_sheet-scrim-easing');
    }
    scrimFadeDuration = null;
    return;
  }
  if (!hasScrim.value || currentDuration === '0s' ||
    (isSwitcherItem.value ? !ownsSwitcherScrim.value : stackView.value.isStacked && !stackView.value.ownsScrim)) return;
  scrimFadeDuration = `${fade.durationMs}ms`;
  style.setProperty('--_sheet-scrim-duration', scrimFadeDuration);
  style.setProperty('--_sheet-scrim-easing', fade.easing);
}

function applyStackView(view: BottomSheetStackView): void {
  const previous = stackView.value;
  stackView.value = view;
  if (view.isTop && previous.isCovered) {
    queueMicrotask(() => {
      if (stackView.value.isTop && isInteractive.value) focusPanel('reveal');
    });
  }
  const dialog = dialogEl.value;
  if (!dialog || !hasScrim.value) return;
  if (isSwitcherItem.value) {
    publishSwitcherOutlet(dialog);
    writeSwitcherScrim();
    return;
  }
  if (isOpen.value || isReplacing.value) {
    writeScrimOpacity(dialog, view.isStacked && !view.ownsScrim ? '0' : '1', scrimWrite);
  } else if (view.isScrimTakenOver) {
    writeScrimOpacity(dialog, '0', scrimWrite);
  }
}

// ---- 关闭呈现（standalone）：保留 panel 到退出过渡结束 -----------------------
const presented = ref(false);
const isEntering = ref(false);
const isCloseSettled = ref(false);
watch(isOpen, () => { isCloseSettled.value = false; }, {flush: 'sync'});

// ---- host / 焦点 --------------------------------------------------------------
const dialogEl = ref<HTMLDialogElement | null>(null);
const modality = useInteractionModalityTracking();
watch(dialogEl, (dialog, _previous, onCleanup) => onCleanup(modality.ref(dialog)), {flush: 'post'});
const panelEl = ref<InstanceType<typeof BottomSheetPanel> | null>(null);
const positionerEl = ref<HTMLDivElement | null>(null);
let triggerElement: HTMLElement | null = null;
let hadFocusAtClose = false;
watch(isOpen, open => {
  const dialog = dialogEl.value;
  hadFocusAtClose = !open && containsAlongFlatTree(dialog, deepActiveElementFor(dialog));
});
let cancelExit: (() => void) | null = null;
const isReplacing = ref(false);
const replacementPhase = ref<'covered' | 'aligning' | 'fading'>('covered');
const replacementOffset = ref(0);
let replacementRecovery: Animation | null = null;

function recoverReplacement(): void {
  const panel = panelElement();
  const view = panel?.ownerDocument.defaultView;
  const sampled = panel && view && isReplacing.value
    ? view.getComputedStyle(panel)
    : null;
  const from = sampled ? {transform: sampled.transform, opacity: sampled.opacity} : null;
  cancelExit?.();
  cancelExit = null;
  replacementRecovery?.cancel();
  replacementRecovery = null;
  if (!from || !panel || typeof panel.animate !== 'function' ||
    view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const animation = panel.animate([from, {transform: 'translateY(0)', opacity: 1}], {
    duration: 220, easing: 'ease-out',
  });
  replacementRecovery = animation;
  animation.onfinish = () => { if (replacementRecovery === animation) replacementRecovery = null; };
}

function panelElement(): HTMLElement | null {
  return resolveAnchor(panelEl.value);
}

function isHostOpen(dialog: HTMLDialogElement): boolean {
  if (typeof dialog.open === 'boolean' && dialog.open) return true;
  try {
    return dialog.matches(':popover-open');
  } catch {
    return false;
  }
}

function showHost(dialog: HTMLDialogElement): void {
  if (hasScrim.value) {
    const fn = (dialog as unknown as {showModal?: () => void}).showModal;
    if (typeof fn === 'function') fn.call(dialog);
    else dialog.setAttribute('open', '');
    return;
  }
  showNonModalSheet(dialog, panelElement());
}

function hideHost(dialog: HTMLDialogElement): void {
  cancelDeferredNonModalSheet(dialog);
  if (!dialog.open && typeof dialog.hidePopover === 'function') {
    dialog.hidePopover();
    return;
  }
  const close = (dialog as unknown as {close?: () => void}).close;
  if (typeof close === 'function') close.call(dialog);
  else dialog.removeAttribute('open');
}

function focusPanel(reason: 'open' | 'replace' | 'reveal' = 'open'): void {
  const panel = panelElement();
  const dialog = dialogEl.value;
  if (!panel || !dialog || isBlocked.value || dialog.hasAttribute('inert')) return;
  const active = deepActiveElementFor(dialog);
  const hasOwnFocus = !!active && containsAlongFlatTree(panel, active) &&
    closestAlongFlatTree(active, 'dialog') === dialog;
  if (reason === 'reveal') {
    if (!hasOwnFocus) focusForLastInput(panel, {preventScroll: true});
    return;
  }
  if (hasOwnFocus && (active.hasAttribute('data-autofocus') ||
    (reason === 'replace' && active !== panel))) return;
  const candidates = panel.querySelectorAll<HTMLElement>('[data-autofocus]');
  for (const candidate of candidates) {
    if (closestAlongFlatTree(candidate, 'dialog') !== dialog ||
      closestAlongFlatTree(candidate, '[inert], [aria-hidden="true"], [hidden]') ||
      candidate.matches(':disabled, [aria-disabled="true"]') ||
      (typeof candidate.checkVisibility === 'function' && !candidate.checkVisibility())) continue;
    candidate.focus({preventScroll: true});
    if (activeElementFor(candidate) === candidate) return;
  }
  if (!hasOwnFocus && (hasScrim.value || reason === 'replace')) panel.focus({preventScroll: true});
}

function transitionTime(value: string): number | null {
  const normalized = value.trim();
  if (normalized === '') return 0;
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed)) return null;
  return normalized.endsWith('ms') ? parsed : normalized.endsWith('s') ? parsed * 1000 : null;
}

function waitForExit(
  complete: () => void,
  target = panelElement(),
  channel?: 'transform' | 'opacity',
  waitsForSwipe = true,
): () => void {
  const panel = target;
  const view = panel?.ownerDocument.defaultView;
  if (!panel || !view) {
    complete();
    return () => {};
  }
  // The swipe animator signals its own exit, without a CSS transition.
  if (waitsForSwipe && panelEl.value?.isSwipeExiting) return () => {};
  const reduced = view.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  const property = channel ?? (reduced && view.matchMedia?.('(pointer: coarse)').matches === true
    ? 'opacity' : 'transform');
  const style = view.getComputedStyle(panel);
  const properties = style.transitionProperty.split(',').map(value => value.trim());
  const durations = style.transitionDuration.split(',').map(transitionTime);
  const delays = style.transitionDelay.split(',').map(transitionTime);
  let unresolved = false;
  let duration = 0;
  properties.forEach((name, index) => {
    if (name !== property && name !== 'all') return;
    const time = durations[index % durations.length];
    const delay = delays[index % delays.length];
    if (time == null || delay == null) unresolved = true;
    else duration = Math.max(duration, time + delay);
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let done = false;
  const finish = (): void => {
    if (done) return;
    cleanup();
    if (!waitsForSwipe || !panelEl.value?.isSwipeExiting) complete();
  };
  const handle = (event: TransitionEvent): void => {
    if (event.target !== panel || event.propertyName !== property) return;
    const hasReplacement = event.type === 'transitioncancel' && panel.getAnimations?.().some(animation =>
      (animation as Animation & {transitionProperty?: string}).transitionProperty === property &&
      (animation.playState === 'running' || animation.playState === 'paused'));
    if (hasReplacement) {
      clearTimeout(timer);
      if (!unresolved) timer = setTimeout(finish, duration + 50);
    } else {
      finish();
    }
  };
  function cleanup(): void {
    done = true;
    clearTimeout(timer);
    panel!.removeEventListener('transitionend', handle);
    panel!.removeEventListener('transitioncancel', handle);
  }
  panel.addEventListener('transitionend', handle);
  panel.addEventListener('transitioncancel', handle);
  if (style.transition.trim() === 'none' || panel.style.transition.trim() === 'none' ||
      (reduced && property === 'transform') || (!unresolved && duration <= 0)) {
    queueMicrotask(finish);
  } else if (!unresolved) {
    timer = setTimeout(finish, duration + 50);
  }
  return cleanup;
}

function finishSwipeExit(): void {
  if (isSwitcherItem.value) {
    if (phase.value === 'exiting') switcher?.complete(sheetId.value, 'exiting');
    return;
  }
  if (isOpen.value || isReplacing.value || !presented.value) return;
  cancelExit?.();
  finishStandaloneExit(true);
}

function finishStandaloneExit(restoreFocus: boolean): void {
  handleScrimFade(null);
  cancelExit = null;
  isReplacing.value = false;
  const dialog = dialogEl.value;
  const isCovered = hasScrim.value && hasBottomSheetAbove(stackKey);
  const revealed = hasScrim.value && !isCovered ? getBottomSheetBeneath(stackKey) : null;
  const closingOpener = hasScrim.value || hadFocusAtClose ? triggerElement : null;
  if (dialog != null) {
    const active = deepActiveElementFor(dialog);
    const keepsPageFocus = !hasScrim.value && closingOpener == null && finalFocusTarget() == null;
    const preserve = (!restoreFocus || isCovered || keepsPageFocus) &&
      isHTMLElement(active) && active.isConnected && !containsAlongFlatTree(dialog, active) &&
      active !== dialog.ownerDocument.body;
    hideHost(dialog);
    if (preserve && deepActiveElementFor(active) !== active) returnFocusForLastInput(active);
  }
  const closedWithGroup = reportClosedTogether(stackKey);
  presented.value = false;
  triggerElement = null;
  if (closedWithGroup || !restoreFocus || isCovered) return;
  const target = finalFocusTarget() ?? closingOpener;
  if (revealed && (!target || !target.isConnected || !containsAlongFlatTree(revealed.element, target))) {
    revealed.focus();
  } else if (target?.isConnected) {
    returnFocusForLastInput(target);
  }
}

function startReplacement(incoming: HTMLElement, entersInPlace: boolean): void {
  const outgoing = panelElement();
  const view = outgoing?.ownerDocument.defaultView;
  if (!outgoing || !view) return;
  recoverReplacement();
  isReplacing.value = true;
  replacementPhase.value = 'covered';
  replacementOffset.value = 0;
  applyStackView(stackView.value);
  panelEl.value?.interruptSwipeExit();
  let cancelled = false;
  let entered = entersInPlace;
  let aligned = true;
  const observers: (() => void)[] = [];
  cancelExit = () => {
    cancelled = true;
    for (const cancel of observers) cancel();
    isReplacing.value = false;
    replacementOffset.value = 0;
  };

  function maybeFade(): void {
    if (cancelled || !entered || !aligned || replacementPhase.value === 'fading') return;
    replacementPhase.value = 'fading';
    void nextTick(() => {
      if (cancelled) return;
      observers.push(waitForExit(() => {
        if (cancelled) return;
        for (const cancel of observers) cancel();
        finishStandaloneExit(false);
      }, outgoing, 'opacity', false));
    });
  }

  void nextTick(() => {
    if (cancelled) return;
    const reduced = view.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    const incomingTop = incoming.getBoundingClientRect().top;
    const transform = view.getComputedStyle(incoming).transform;
    const y = transform !== 'none' && transform !== '' && typeof view.DOMMatrixReadOnly === 'function'
      ? new view.DOMMatrixReadOnly(transform).m42
      : 0;
    const offset = incomingTop - y - outgoing.getBoundingClientRect().top;
    if (!reduced && offset > 1) {
      aligned = false;
      replacementPhase.value = 'aligning';
      replacementOffset.value = offset;
      void nextTick(() => {
        if (cancelled) return;
        observers.push(waitForExit(() => {
          aligned = true;
          maybeFade();
        }, outgoing, 'transform', false));
      });
    }
    if (!entered) {
      observers.push(waitForExit(() => {
        entered = true;
        maybeFade();
      }, incoming, undefined, false));
    }
    maybeFade();
  });
}

function finalFocusTarget(): HTMLElement | null {
  const target = 'finalFocusRef' in props ? props.finalFocusRef : null;
  if (isRef(target)) return resolveAnchor(target.value);
  return resolveAnchor(target && 'current' in target ? target.current : target);
}

function requestClose(): void {
  if (isSwitcherItem.value) {
    switcher!.requestClose();
    return;
  }
  emit('update:isOpen', false);
  emit('openChange', false);
}

// ---- standalone open/close lifecycle -----------------------------------------
watch(
  [isOpen],
  () => {
    if (typeof window === 'undefined' || isSwitcherItem.value) return;
    const dialog = dialogEl.value;
    if (dialog == null) return;

    if (isOpen.value) {
      notifyBottomSheetHostChanged(stackKey);
      recoverReplacement();
      if (presented.value && !isEntering.value) {
        if (hasScrim.value) applyStackView(stackView.value);
        return;
      }
      presented.value = true;
      isEntering.value = !isEntrySettled.value;
      const active = deepActiveElementFor(dialog);
      if (!triggerElement && isHTMLElement(active)) triggerElement = active;
      if (!isHostOpen(dialog)) {
        if (!stackView.value.isStacked) dialog.style.removeProperty('--_sheet-scrim-opacity');
        showHost(dialog);
        focusPanel();
      }
      return;
    }

    if (!presented.value) return;
    isEntering.value = false;
    notifyBottomSheetHostChanged(stackKey);
    cancelExit?.();
    let cancelled = false;
    cancelExit = () => { cancelled = true; };
    // Hold the open pose until the stack decides if this close is a replace.
    queueMicrotask(() => {
      if (cancelled || isOpen.value || isReplacing.value) return;
      isCloseSettled.value = true;
      void nextTick(() => {
        if (cancelled || isOpen.value || isReplacing.value) return;
        if (hasScrim.value && !stackView.value.isScrimTakenOver && !panelEl.value?.isSwipeExiting) {
          cancelScrimWrite(scrimWrite);
          dialog.style.setProperty('--_sheet-scrim-opacity', '0');
        }
        cancelExit = waitForExit(() => finishStandaloneExit(true));
      });
    });
  },
  {flush: 'post', immediate: true},
);

// ---- switcher step lifecycle --------------------------------------------------
watch([dialogEl, sheetId], ([dialog, id], _previous, onCleanup) => {
  if (!isSwitcherItem.value || !dialog || !switcher) return;
  switcher.registerSheetDialog(id, dialog);
  onCleanup(() => switcher.registerSheetDialog(id, null));
}, {flush: 'post'});
watch([panelEl, sheetId], ([_panel, id], _previous, onCleanup) => {
  if (!isSwitcherItem.value || !switcher) return;
  switcher.registerSheetPanel(id, panelElement());
  onCleanup(() => switcher.registerSheetPanel(id, null));
}, {flush: 'post'});

function publishSwitcherOutlet(dialog: HTMLDialogElement): void {
  const view = stackView.value;
  switcher?.updateModalOutlet(sheetId.value, dialog, view.isTop || !view.isStacked);
}

function writeSwitcherScrim(): void {
  const dialog = dialogEl.value;
  if (!isSwitcherItem.value || !hasScrim.value || !dialog) return;
  const isClosing = phase.value === 'exiting';
  if (phase.value === 'hidden') handleScrimFade(null);
  if (isClosing && ownsSwitcherScrim.value && panelEl.value?.isSwipeExiting) return;
  if (isClosing && ownsSwitcherScrim.value && !stackView.value.isScrimTakenOver) {
    cancelScrimWrite(scrimWrite);
    dialog.style.setProperty('--_sheet-scrim-opacity', '0');
    return;
  }
  const owns = ownsSwitcherScrim.value &&
    (!stackView.value.isStacked || stackView.value.ownsScrim || !isInteractive.value);
  writeScrimOpacity(dialog, owns ? '1' : '0', scrimWrite);
}

watch([phase, isInteractive, dialogEl, hasScrim], ([step, interactive, dialog, modal], previous, onCleanup) => {
  if (!isSwitcherItem.value || !dialog || !switcher) return;
  const id = sheetId.value;
  if (step === 'hidden') {
    handleScrimFade(null);
    if (isHostOpen(dialog)) {
      const active = deepActiveElementFor(dialog);
      const keep = isHTMLElement(active) && active.isConnected && !containsAlongFlatTree(dialog, active);
      hideHost(dialog);
      if (keep && deepActiveElementFor(active) !== active) returnFocusForLastInput(active);
    }
    if (!reportClosedTogether(stackKey)) switcher.afterHide(stackKey);
    return;
  }
  const wasModal = previous?.[3];
  if (wasModal !== undefined && wasModal !== modal && isHostOpen(dialog)) hideHost(dialog);
  const resuming = step === 'entering' && previous?.[0] !== 'hidden' &&
    previous?.[1] === false && isHostOpen(dialog);
  // A retained step can still be open under its successor when selected again.
  // Re-present it through the same focus and scrim handoff as a fresh step.
  if (resuming) hideHost(dialog);
  if (!isHostOpen(dialog)) {
    switcher.beforePresent(id);
    const focused = deepActiveElementFor(dialog);
    if (modal && isHTMLElement(focused) && focused !== dialog.ownerDocument.body) focused.blur();
    const needsClearScrim = modal && !ownsSwitcherScrim.value;
    if (needsClearScrim) {
      cancelScrimWrite(scrimWrite);
      dialog.style.setProperty('--_sheet-scrim-duration', '0s');
      dialog.style.setProperty('--_sheet-scrim-opacity', '0');
    }
    showHost(dialog);
    if (needsClearScrim) {
      void dialog.ownerDocument.defaultView?.getComputedStyle(dialog, '::backdrop').opacity;
      dialog.style.removeProperty('--_sheet-scrim-duration');
    }
    if (interactive) focusPanel(resuming ? 'replace' : undefined);
  }
  if (interactive) publishSwitcherOutlet(dialog);
  writeSwitcherScrim();
  const complete = () => switcher.complete(id, step);
  if (step === 'entering') onCleanup(waitForExit(complete, panelElement(), undefined, false));
  else if (step === 'aligning') onCleanup(waitForExit(complete, positionerEl.value, 'transform', false));
  else if (step === 'fading') onCleanup(waitForExit(complete, panelElement(), 'opacity', false));
  else if (step === 'exiting') {
    notifyBottomSheetHostChanged(stackKey);
    onCleanup(waitForExit(complete));
  }
}, {flush: 'post', immediate: true});

watch(ownsSwitcherScrim, writeSwitcherScrim, {flush: 'post'});

// ---- stack 注册与置顶/让位重算 ------------------------------------------------
onMounted(() => {
  unregisterStackHost = registerBottomSheetHost({
    key: stackKey,
    flowKey: isSwitcherItem.value ? switcher?.flowKey : undefined,
    isPresented: () => isPresented.value,
    isOpenRequested: () =>
      isSwitcherItem.value ? isInteractive.value : isOpen.value,
    isModal: () => hasScrim.value,
    getDialog: () => dialogEl.value,
    focusRevealed: () => focusPanel('reveal'),
    applyView: view => applyStackView(view),
    getReturnTarget: () => isSwitcherItem.value ? switcher?.getReturnTarget() ?? null : finalFocusTarget() ?? triggerElement,
    ...(isSwitcherItem.value ? {} : {
      getPanel: panelElement,
      getOpener: () => triggerElement,
      acceptReplacement(opener, reversing) {
        triggerElement = opener;
        const dialog = dialogEl.value;
        if (reversing && dialog && isHostOpen(dialog)) {
          // The leaving dialog is above this retained one in the native stack.
          hideHost(dialog);
          showHost(dialog);
        }
        queueMicrotask(() => {
          if (isOpen.value) focusPanel('replace');
        });
      },
      finishReplacement() {
        if (!isReplacing.value || isOpen.value) return;
        cancelExit?.();
        finishStandaloneExit(false);
      },
      startReplacement,
    }),
  });
  notifyBottomSheetHostChanged(stackKey);
});

watch(
  [
    isPresented,
    () => (isSwitcherItem.value ? isInteractive.value : isOpen.value),
    () => hasScrim.value,
  ],
  () => {
    // 提交阶段重算：绘制前完成顶层顺序校正（官方同）。
    notifyBottomSheetHostChanged(stackKey);
  },
  {flush: 'post'},
);

onBeforeUnmount(() => {
  replacementRecovery?.cancel();
  handleScrimFade(null);
  cancelScrimWrite(scrimWrite);
  cancelExit?.();
  cancelExit = null;
  const dialog = dialogEl.value;
  const willLeave = dialog != null && isHostOpen(dialog);
  const target = finalFocusTarget() ?? triggerElement;
  const canRepair = !isSwitcherItem.value && willLeave &&
    (!hasScrim.value || !hasBottomSheetAbove(stackKey));
  const revealed = canRepair && hasScrim.value ? getBottomSheetBeneath(stackKey) : null;
  const repair = canRepair && dialog ? prepareFocusRepairOnRemoval(dialog, {keepRestingFocus: true}) : null;
  if (willLeave && dialog) hideHost(dialog);
  const closedWithGroup = reportClosedTogether(stackKey);
  if (!closedWithGroup) {
    if (willLeave && isSwitcherItem.value) switcher?.afterHide(stackKey);
    repair?.(() => {
      if (revealed && !revealed.element.isConnected) return;
      if (revealed && (!target || !target.isConnected || !containsAlongFlatTree(revealed.element, target))) revealed.focus();
      else if (target?.isConnected) returnFocusForLastInput(target);
    });
  }
  unregisterStackHost?.();
  unregisterStackHost = null;
  triggerElement = null;
});

// ---- 关闭栈 / 滚动锁 / 焦点包含 -----------------------------------------------
const canEscape = computed(() =>
  isSwitcherItem.value ? isInteractive.value : isOpen.value,
);
const isEscapeAllowed = computed(() => canEscape.value && toValue(escapeDismiss) && props.purpose !== 'required');

function dismissOnEscape(): void {
  if (isEscapeAllowed.value) requestClose();
}

const {shouldDismissOnCloseRequest} = useLayerDismissal({
  isActive: () => isPresented.value,
  escapeBehavior: () => isEscapeAllowed.value ? 'close' : 'block',
  onDismiss: dismissOnEscape,
  getContainer: () => dialogEl.value,
  isPresent: () => isPresented.value && !isBlocked.value,
});

useScrollLock(() => isPresented.value && hasScrim.value);
useFocusRegionContainment(
  dialogEl,
  () => isInteractive.value && hasScrim.value && !stackView.value.isBlocked,
);
provideLayerDepth(useLayerDepth());

// ---- attrs / 类名 / 样式 ------------------------------------------------------
const panelAttrs = computed<Record<string, unknown>>(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

const panelClassName = computed(() =>
  cx(props.className, attrs.class as string | undefined),
);

const panelStyle = computed(() =>
  toStyle(
    attrs.style as CSSProperties | undefined,
    props.style as CSSProperties | undefined,
    isReplacing.value && replacementOffset.value > 0
      ? {transform: `translateY(${replacementOffset.value}px)`}
      : undefined,
  ),
);

const dialogProps = computed(() => (switcher?.dialogProps ?? {}) as Record<string, unknown>);

const dialogClass = computed(() =>
  cx(
    'astryx-bottom-sheet__dialog',
    dialogProps.value.class as string | undefined,
    isPresented.value && 'astryx-bottom-sheet__dialog--open',
    isPresented.value && 'astryx-bottom-sheet__dialog--panel-host',
    hasScrim.value && 'astryx-bottom-sheet__dialog--scrim',
    hasScrim.value && isPresented.value && 'astryx-bottom-sheet__dialog--scrim-open',
    hasScrim.value && phase.value === 'exiting' && !isReplacing.value && 'astryx-bottom-sheet__dialog--scrim-closing',
    !hasScrim.value && 'astryx-bottom-sheet__dialog--non-modal',
    // 官方 stackPositionerStyles：被覆盖的 sheet 以 dialog（standalone）为
    // positioner 后退；switcher step 由 Switcher 的 positioner 承担（Vue
    // Switcher 未参与栈视图，见 bottomSheetStack.ts 头注）。
    stackView.value.isStacked &&
      'astryx-bottom-sheet__positioner--stack-motion',
    stackView.value.depth === 1 &&
      'astryx-bottom-sheet__positioner--receded-1',
    stackView.value.depth >= 2 &&
      'astryx-bottom-sheet__positioner--receded-2',
  ),
);

const dialogStyle = computed(() =>
  toStyle(
    dialogProps.value.xstyle as XStyle,
    dialogProps.value.style as CSSProperties | undefined,
  ),
);

const dialogAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {
    'aria-label': props.label,
    'data-astryx-layer-root': '',
  };
  if (!hasScrim.value) out.popover = 'manual';
  if (isReplacing.value) out.inert = true;
  if (hasScrim.value && isOpen.value) out['aria-modal'] = 'true';
  if (props.purpose === 'required' && hasScrim.value) out.role = 'alertdialog';
  if (isBlocked.value || isReplacing.value) out['aria-hidden'] = 'true';
  if (isBlocked.value) out.inert = true;
  if (hasScrim.value && stackView.value.isStacked) {
    out['data-sheet-stack'] = !isOpen.value
      ? 'exiting'
      : stackView.value.isTop
        ? 'top'
        : 'covered';
    if (stackView.value.depth > 0) {
      out['data-sheet-stack-depth'] = stackView.value.depth;
    }
  }
  if (switcher?.isHostSheet(String(props.sheetId ?? ''))) {
    const hostId = dialogProps.value.id;
    if (hostId != null) out.id = hostId;
    const testId = dialogProps.value['data-testid'] ?? dialogProps.value.dataTestid;
    if (testId != null) out['data-testid'] = testId;
  }
  return out;
});

function handleScrimOpacity(opacity: number): void {
  const dialog = dialogEl.value;
  if (dialog == null || !hasScrim.value) return;
  // 堆叠中被覆盖的 sheet 永远不显示自己的 backdrop。
  if (isSwitcherItem.value ? !ownsSwitcherScrim.value : stackView.value.isStacked && !stackView.value.ownsScrim) return;
  dialog.style.setProperty('--_sheet-scrim-opacity', String(opacity));
}

function handleCancel(event: Event): void {
  if (event.target !== event.currentTarget) return;
  if (isSwitcherItem.value) {
    if (!isInteractive.value) {
      event.preventDefault();
      return;
    }
    switcher?.onCancel(event);
  }
  if (event.defaultPrevented) return;
  event.preventDefault();
  if (shouldDismissOnCloseRequest()) dismissOnEscape();
}

function handleDialogClick(event: MouseEvent): void {
  if (hasScrim.value && event.target === event.currentTarget) {
    if (props.purpose === 'info') requestClose();
  }
}

defineExpose({
  /** 视觉面板元素（官方 ref 转发目标）。 */
  el: () => panelElement(),
  dialogEl,
});

useModalOutlet(dialogEl, () => isOpen.value && hasScrim.value, () => stackView.value.isTop, 'bottom-sheet');
</script>

<style>
@layer astryx-base {
  /* 官方 styles.dialog：dialog 铺满视口，只做面板的定位宿主 */
  .astryx-bottom-sheet__dialog {
    position: fixed;
    inset: 0;
    width: 100dvw;
    height: 100dvh;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    overflow: visible;
    display: none;
    outline: none;
  }

  .astryx-bottom-sheet__dialog--open {
    display: block;
  }

  .astryx-bottom-sheet__dialog--panel-host {
    display: flex;
    justify-content: center;
    align-items: flex-end;
  }

  .astryx-bottom-sheet__dialog--non-modal {
    pointer-events: none;
    width: 100%;
    height: 100%;
  }

  .astryx-bottom-sheet__dialog--non-modal .astryx-bottom-sheet {
    pointer-events: none;
  }

  .astryx-bottom-sheet__dialog--non-modal
    .astryx-bottom-sheet__positioner {
    pointer-events: none;
    width: 100%;
    height: 100%;
  }

  .astryx-bottom-sheet__dialog--non-modal.astryx-bottom-sheet__dialog--panel-host
    .astryx-bottom-sheet {
    pointer-events: auto;
  }

  .astryx-bottom-sheet__dialog--non-modal
    .astryx-bottom-sheet__positioner--top {
    z-index: 1;
  }

  /* 官方 styles.scrim / scrimSettled / scrimClosing */
  .astryx-bottom-sheet__dialog--scrim::backdrop {
    background-color: var(--color-overlay);
    opacity: var(--_sheet-scrim-opacity, 1);
    transition-property: opacity, display;
    transition-duration: var(--_sheet-scrim-duration, var(--duration-medium));
    transition-timing-function: var(--ease-standard);
    transition-behavior: allow-discrete;
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-bottom-sheet__dialog--scrim::backdrop {
      transition-duration: var(--_sheet-scrim-duration, 0.01s);
    }
  }

  @starting-style {
    .astryx-bottom-sheet__dialog--scrim-open::backdrop {
      opacity: 0;
    }
  }

  .astryx-bottom-sheet__dialog--scrim-settled::backdrop {
    transition-duration: 0.01s;
  }

  .astryx-bottom-sheet__dialog--scrim-closing::backdrop {
    transition-timing-function: var(--_sheet-scrim-easing, linear);
  }

  /* 官方 styles.positioner（switcher step） */
  .astryx-bottom-sheet__positioner {
    position: absolute;
    inset-inline: 0;
    inset-block-end: 0;
    display: flex;
    justify-content: center;
    pointer-events: none;
  }

  .astryx-bottom-sheet__positioner--aligning {
    transform: translateY(var(--_sheet-switcher-alignment, 0px));
    transition-property: transform;
    transition-duration: var(--duration-medium);
    transition-timing-function: var(--ease-standard);
  }

  .astryx-bottom-sheet__positioner[hidden] {
    display: none;
  }

  .astryx-bottom-sheet__positioner--top {
    z-index: 1;
  }

  .astryx-bottom-sheet__positioner--stack-motion {
    transform-origin: 50% 0;
    transition-property: transform;
    transition-duration: var(--duration-medium);
    transition-timing-function: var(--ease-standard);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-bottom-sheet__positioner--stack-motion {
      transition-duration: 0.01s;
    }
  }

  .astryx-bottom-sheet__positioner--receded-1 {
    transform: translateY(calc(-1 * var(--spacing-2))) scale(0.96);
  }

  .astryx-bottom-sheet__positioner--receded-2 {
    transform: translateY(calc(-2 * var(--spacing-2))) scale(0.92);
  }
}
</style>
