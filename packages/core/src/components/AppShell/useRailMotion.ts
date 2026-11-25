// Copyright (c) Meta Platforms, Inc. and affiliates.
// Ported from @astryxdesign/core@0.7.17 src/AppShell/AppShell.tsx.

import {onBeforeUnmount, ref, watch} from 'vue';
import {animatorFor} from '../../motion/animator';
import {SETTLE_SPRING} from '../../motion/uikit/springs';
import {
  createAnimatedLayout,
  holdLayoutSwap,
  landLayoutGlide,
  layoutMotionFor,
  layoutStartFor,
  playLayoutFrames,
  playLayoutSwap,
  reportLayoutChange,
  type LayoutChange,
  type LayoutSwap,
} from '../../motion/animatedLayout';
import type {SideNavShell} from '../../utils/sideNavShellContext';

function columnOf(main: HTMLElement, rail: HTMLElement): HTMLElement {
  let column = main;
  while (column.parentElement != null && !column.parentElement.contains(rail)) {
    column = column.parentElement;
  }
  return column;
}

interface UseRailMotionOptions {
  readonly container: () => HTMLElement | null;
  readonly rail: () => HTMLElement | null;
  readonly main: () => HTMLElement | null;
  readonly backdrop: () => HTMLElement | null;
}

interface PendingContent {
  change: LayoutChange | null;
  swap: LayoutSwap | null;
  before: DOMRect;
  held: number;
  entering: number;
}

export function useRailMotion({container, rail, main, backdrop}: UseRailMotionOptions): SideNavShell {
  const animatedLayout = createAnimatedLayout(container);
  let pending: PendingContent | null = null;
  let lastSwap: {startedAt: number; held: number; entering: number} | null = null;
  let endSwap: (() => void) | null = null;
  const sideNavCount = ref(0);

  function column() {
    const content = main();
    const panel = rail();
    return content && panel ? columnOf(content, panel) : null;
  }

  // A custom slot without a SideNav has no collapse commit to report.
  // Keep the previous width observer only for that slot.
  watch([rail, column, sideNavCount], ([panel, target, count], _previous, onCleanup) => {
    if (!panel || !target || count !== 0 || typeof ResizeObserver === 'undefined') return;
    const animator = animatorFor(target);
    let lastWidth: number | null = null;
    let lastLeft: number | null = null;
    let endFallback: (() => void) | null = null;
    const observer = new ResizeObserver(() => {
      if (sideNavCount.value !== 0 || !panel.isConnected || !target.isConnected) return;
      const width = panel.getBoundingClientRect().width;
      const left = target.getBoundingClientRect().left - animator.get('x');
      const oldWidth = lastWidth;
      const oldLeft = lastLeft;
      lastWidth = width;
      lastLeft = left;
      if (oldWidth == null || oldLeft == null || Math.abs(width - oldWidth) < 0.5) return;
      const travel = oldLeft - left;
      if (Math.abs(travel) < 0.5) return;
      endFallback?.();
      const base = animator.get('x');
      animator.set({x: base + travel});
      const glide = animator.animate({x: base}, {spring: SETTLE_SPRING});
      endFallback = () => {
        glide.stop();
        animator.set({x: base});
      };
    });
    observer.observe(panel);
    onCleanup(() => {
      observer.disconnect();
      endFallback?.();
    });
  }, {flush: 'post', immediate: true});

  function landContent(target = column()): void {
    pending?.swap?.copy.remove();
    pending = null;
    lastSwap = null;
    endSwap?.();
    endSwap = null;
    if (target) landLayoutGlide(target);
  }

  watch([column, rail], ([current, panel], [previous, oldPanel]) => {
    if (previous && (previous !== current || panel !== oldPanel)) landContent(previous);
  }, {flush: 'post'});
  onBeforeUnmount(() => landContent());

  return {
    animatedLayout,
    attachSideNav() {
      sideNavCount.value += 1;
      return () => { sideNavCount.value -= 1; };
    },
    rail,
    column,
    landContent,
    beforeRailChange() {
      const content = main();
      if (!content) return;
      const motion = layoutMotionFor(container() ?? content);
      const change = motion.kind === 'glide' ? reportLayoutChange(animatedLayout, rail) : null;
      change?.measureBefore();

      let held = 1;
      let entering = 0;
      if (lastSwap && motion.kind === 'glide') {
        const elapsed = Math.max(0, layoutStartFor(content.ownerDocument) - lastSwap.startedAt);
        if (elapsed < motion.durationMs) {
          const progress = 1 - motion.remaining(elapsed);
          held = lastSwap.entering + (1 - lastSwap.entering) * progress;
          entering = lastSwap.held * (1 - progress);
        }
      }
      lastSwap = null;
      pending = {
        change,
        swap: holdLayoutSwap(animatedLayout, content, {isVisiblePart: true}),
        before: content.getBoundingClientRect(),
        held,
        entering,
      };
    },
    afterRailChange() {
      const previous = pending;
      pending = null;
      const content = main();
      const contentColumn = column();
      if (!previous || !content || !contentColumn) return () => {};

      // The rail and the content copy ride the glide registered in this commit.
      const after = content.getBoundingClientRect();
      previous.change?.animate();
      const view = content.ownerDocument.defaultView;
      const rtl = view?.getComputedStyle(content).direction === 'rtl';
      const travel = rtl ? previous.before.right - after.right : previous.before.left - after.left;
      const glides = layoutMotionFor(container() ?? content).kind === 'glide';
      const surface = backdrop() ?? content;
      const color = view?.getComputedStyle(surface).backgroundColor ?? 'transparent';
      const painted = !/^rgba\(.*,\s*0\)$|^transparent$/.test(color);
      const cover: {element: Element; frames: (progress: number) => Keyframe}[] = [];
      if ((rtl ? travel > 0 : travel < 0) && glides && painted) {
        cover.push({
          element: surface,
          frames: progress => ({boxShadow: `${-travel * (1 - progress)}px 0px 0px 0px ${color}`}),
        });
      }

      const {swap, held, entering} = previous;
      if (!swap || !contentColumn.parentElement) {
        endSwap = playLayoutFrames(animatedLayout, cover);
        return endSwap;
      }
      if (!glides && painted) swap.copy.style.backgroundColor = color;
      lastSwap = {startedAt: layoutStartFor(content.ownerDocument), held, entering};
      endSwap = playLayoutSwap(swap, {
        host: contentColumn.parentElement,
        copy: progress => ({opacity: held * (1 - progress)}),
        rideWith: {element: contentColumn, travel: {x: travel, y: 0}},
        incoming: [
          ...Array.from(content.children, element => ({
            element,
            frames: (progress: number) => ({opacity: entering + (1 - entering) * progress}),
          })),
          ...cover,
        ],
      });
      return endSwap;
    },
  };
}
