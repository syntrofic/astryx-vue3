// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, nextTick, onScopeDispose, ref, watch} from 'vue';
import {isHTMLElement} from '../../composables/nodeType';
import {createMotionEngine, type MotionCurve, type MotionHandle} from '../../motion/animator';
import {mapProgress, mapRange} from '../../motion/progress';
import {readThemeTimingOrInstant} from '../../motion/themeTiming';
import {holdInput} from '../Layer/inputHold';

const ENTRANCE = {duration: '--duration-medium-max', easing: '--ease-entrance'} as const;
const EXIT = {duration: '--duration-exit', easing: '--ease-exit'} as const;
const PRESENT_SCALE_FROM = 1.2;
const EXIT_BACKSTOP_MS = 100;

function presentScaleFrom(element: HTMLElement): number {
  const width = element.offsetWidth;
  const viewport = element.ownerDocument.documentElement.clientWidth;
  return width > 0 && viewport > 0
    ? Math.max(1, Math.min(PRESENT_SCALE_FROM, viewport / width))
    : PRESENT_SCALE_FROM;
}

function between(progress: MotionCurve, from: number, to: number): MotionCurve {
  return mapProgress(progress, mapRange([0, 1], [from, to], {clamp: false}));
}

type Status = 'hidden' | 'open' | 'leaving';

export function useAlertMotion(
  isOpen: () => boolean,
  isEnabled: () => boolean,
  getElement: () => HTMLElement | null,
) {
  const isLeaving = ref(false);
  const isPresented = computed(() => isOpen() || isLeaving.value);
  const panel = createMotionEngine(null);
  const backdrop = createMotionEngine(null, {pseudoElement: '::backdrop', base: {opacity: 1}});
  let element: HTMLElement | null = null;
  let status: Status = 'hidden';
  let exit: MotionHandle | null = null;
  let backstop: ReturnType<typeof setTimeout> | undefined;
  let releaseHold: (() => void) | undefined;
  let blurred: HTMLElement | null = null;

  function clearExit(): void {
    exit = null;
    clearTimeout(backstop);
    backstop = undefined;
  }

  function clearHold(): void {
    releaseHold?.();
    releaseHold = undefined;
  }

  function hold(node: HTMLElement, handle: MotionHandle, scope: 'viewport' | 'layer'): void {
    clearHold();
    releaseHold = holdInput(node, {until: handle.finished, scope});
  }

  function fadeTo(opacity: number, progress: MotionCurve): MotionHandle {
    backdrop.play({opacity: between(progress, backdrop.get('opacity'), opacity)});
    return panel.play({opacity: between(progress, panel.get('opacity'), opacity)});
  }

  watch([isOpen, isEnabled], ([open, enabled], [wasOpen]) => {
    // Keep the Dialog presented in the same render that requests a touch close.
    if (open || !enabled) isLeaving.value = false;
    else if (wasOpen) isLeaving.value = true;
  }, {flush: 'sync'});

  function sync(node: HTMLElement | null, open: boolean, enabled: boolean, presented: boolean): void {
    const target = enabled ? node : null;
    if (panel.element != null && panel.element !== target) {
      panel.set({opacity: 1, scale: 1});
      backdrop.set({opacity: 1});
    }
    panel.attach(target);
    backdrop.attach(target);

    if (node !== element) {
      clearExit();
      clearHold();
      blurred = null;
      element = node;
      status = 'hidden';
    }
    const was = status;
    status = node == null || !presented ? 'hidden' : open ? 'open' : 'leaving';
    if (status === 'hidden' || !enabled || node == null) {
      clearExit();
      clearHold();
      blurred = null;
      if (node == null) isLeaving.value = false;
      return;
    }
    if (status === was) return;

    if (status === 'open') {
      const progress = readThemeTimingOrInstant(node, ENTRANCE);
      if (was === 'hidden') {
        const scale = presentScaleFrom(node);
        panel.set({opacity: 0, scale});
        backdrop.set({opacity: 0});
        const handle = panel.play({opacity: between(progress, 0, 1), scale: between(progress, scale, 1)});
        backdrop.play({opacity: between(progress, 0, 1)});
        hold(node, handle, 'viewport');
      } else {
        clearExit();
        hold(node, fadeTo(1, progress), 'viewport');
        const doc = node.ownerDocument;
        if (blurred?.isConnected && (doc.activeElement == null || doc.activeElement === doc.body)) {
          blurred.focus({preventScroll: true});
        }
        blurred = null;
      }
      return;
    }

    const progress = readThemeTimingOrInstant(node, EXIT);
    const handle = fadeTo(0, progress);
    const focused = node.ownerDocument.activeElement;
    blurred = isHTMLElement(focused) && focused !== node && node.contains(focused) ? focused : null;
    hold(node, handle, 'layer');
    exit = handle;
    function finishExit(): void {
      if (exit !== handle) return;
      clearExit();
      isLeaving.value = false;
    }
    backstop = setTimeout(finishExit, progress.duration * 1000 + EXIT_BACKSTOP_MS);
    void handle.finished.then(done => { if (done) finishExit(); });
  }

  watch([getElement, isOpen, isEnabled, isPresented], (state, _previous, onCleanup) => {
    let current = true;
    onCleanup(() => { current = false; });
    // Let the child Dialog call showModal and place focus before measuring it.
    void nextTick(() => { if (current) sync(...state); });
  }, {flush: 'post'});

  onScopeDispose(() => {
    clearExit();
    clearHold();
    panel.dispose();
    backdrop.dispose();
  });

  return {isPresented, isLeaving};
}
