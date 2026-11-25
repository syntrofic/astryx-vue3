// Copyright (c) Meta Platforms, Inc. and affiliates.
import {onBeforeUpdate, onScopeDispose, onUpdated, provide, type InjectionKey, type Ref} from 'vue';
import {playLayoutChange, reportLayoutChange, type AnimatedLayout, type LayoutChange} from '../../motion/animatedLayout';
import {inertClone, paintedBackground} from '../../motion/inertClone';
import {themeReducesMotion} from '../../motion/themeReducesMotion';

interface RowSnapshot {
  readonly element: HTMLElement;
  readonly rect: DOMRect;
  exitCopy?: HTMLElement | null;
  exitClip?: {left: number; right: number};
}

export const ListLayoutDetachContext: InjectionKey<(row: HTMLElement) => void> =
  Symbol('AstryxListLayoutDetach');

function clonePresentation(row: HTMLElement): HTMLElement | null {
  const animations = row.getAnimations?.({subtree: true}) ?? [];
  if (animations.length === 0) return inertClone(row);
  const parts = [row, ...row.querySelectorAll<HTMLElement | SVGElement>('*')];
  const styles = parts.map(part => part.getAttribute('style'));
  try {
    for (const animation of animations) {
      try {
        animation.commitStyles();
      } catch {
        // Pseudo-element and detached targets cannot commit inline styles.
      }
    }
    return inertClone(row);
  } finally {
    parts.forEach((part, index) => {
      const style = styles[index];
      if (part.getAttribute('style') === style) return;
      if (style == null) part.removeAttribute('style');
      else part.style.cssText = style;
    });
  }
}

function keyedRows(list: HTMLElement): Map<string, RowSnapshot> {
  const entries = new Map<string, RowSnapshot>();
  for (const child of list.children) {
    const key = child.getAttribute('data-astryx-item-key');
    if (child.tagName === 'LI' && key != null && !child.hasAttribute('data-astryx-leaving')) {
      entries.set(key, {element: child as HTMLElement, rect: child.getBoundingClientRect()});
    }
  }
  return entries;
}

/** Read keyed rows before the Vue patch and play their committed changes. */
export function useListLayoutMotion(
  list: Readonly<Ref<HTMLElement | null>>,
  getLayout: () => AnimatedLayout | undefined,
  isDragging: () => boolean,
) {
  let snapshot: Map<string, RowSnapshot> | undefined;
  let layoutChange: LayoutChange | undefined;
  const animations = new Map<HTMLElement, Animation>();
  const exits = new Set<HTMLElement>();

  provide(ListLayoutDetachContext, row => {
    if (row.parentElement !== list.value) return;
    const key = row.getAttribute('data-astryx-item-key');
    const entry = key == null ? undefined : snapshot?.get(key);
    if (entry?.element !== row) return;
    // Vue removes the original node and the swipe layer tears down its
    // animations. Capture the inert exit copy while both are still attached.
    const panels = row.querySelectorAll<HTMLElement>(':scope > [data-swipe-panel]');
    if (panels.length !== 0) {
      const rect = row.getBoundingClientRect();
      let left = 0;
      let right = 0;
      for (const panel of panels) {
        const box = panel.getBoundingClientRect();
        left = Math.min(left, box.left - rect.left);
        right = Math.min(right, rect.right - box.right);
      }
      entry.exitClip = {left, right};
    }
    entry.exitCopy = clonePresentation(row);
  });

  onBeforeUpdate(() => {
    const layout = getLayout();
    const element = list.value;
    if (!layout || !element || isDragging()) return;
    snapshot = keyedRows(element);
    layoutChange = reportLayoutChange(layout, () => list.value);
    layoutChange.measureBefore();
  });

  function play(element: HTMLElement, keyframes: Keyframe[], timing: KeyframeAnimationOptions) {
    if (typeof element.animate !== 'function') return undefined;
    animations.get(element)?.cancel();
    const animation = element.animate(keyframes, timing);
    animations.set(element, animation);
    const clear = () => {
      if (animations.get(element) === animation) animations.delete(element);
    };
    void animation.finished.then(clear, clear);
    return animation;
  }

  onUpdated(() => {
    const before = snapshot;
    snapshot = undefined;
    const change = layoutChange;
    layoutChange = undefined;
    const layout = getLayout();
    const element = list.value;
    if (!before || !element || !layout || isDragging()) return;
    const after = keyedRows(element);
    change?.animate();
    const window = element.ownerDocument.defaultView;
    const reduced = themeReducesMotion(element) ||
      window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    if (reduced) return;
    const css = window?.getComputedStyle(element);
    const durationToken = css?.getPropertyValue('--duration-medium').trim() ?? '';
    const parsed = Number.parseFloat(durationToken);
    const duration = Number.isFinite(parsed) ? parsed * (durationToken.endsWith('ms') ? 1 : 1000) : 410;
    const easing = css?.getPropertyValue('--ease-move').trim() || 'cubic-bezier(0.24, 1, 0.4, 1)';

    for (const [key, current] of after) {
      const previous = before.get(key);
      if (!previous) {
        playLayoutChange(layout, current.element);
        continue;
      }
      const delta = previous.rect.top - current.rect.top;
      if (Math.abs(delta) >= 0.5) {
        play(current.element, [{translate: `0px ${delta}px`}, {translate: '0px 0px'}], {duration, easing});
      }
    }

    for (const [key, previous] of before) {
      if (after.has(key) || !duration) continue;
      const clone = previous.exitCopy === undefined ? inertClone(previous.element) : previous.exitCopy;
      if (!clone) continue;
      const {top, left, width, height} = previous.rect;
      if (previous.exitClip) {
        // The fixed position already includes the row's presented translation.
        // Preserve its containing block and the captured panel-part offsets.
        clone.style.transform = 'translate3d(0px, 0px, 0px)';
        clone.style.translate = 'none';
      }
      Object.assign(clone.style, {
        position: 'fixed',
        margin: '0',
        top: `${top}px`,
        left: `${left}px`,
        width: `${width}px`,
        height: `${height}px`,
        backgroundColor: paintedBackground(element),
      });
      clone.setAttribute('data-astryx-leaving', '');
      element.append(clone);
      exits.add(clone);
      const remove = () => {
        exits.delete(clone);
        clone.remove();
      };
      const {left: clipLeft, right: clipRight} = previous.exitClip ?? {left: 0, right: 0};
      const animation = play(clone, [
        {clipPath: `inset(0 ${clipRight}px 0 ${clipLeft}px)`, opacity: 1},
        {clipPath: `inset(0 ${clipRight}px 100% ${clipLeft}px)`, opacity: 0},
      ], {duration, easing});
      if (animation) void animation.finished.then(remove, remove);
      else remove();
    }
  });

  onScopeDispose(() => {
    for (const animation of animations.values()) animation.cancel();
    for (const clone of exits) clone.remove();
  });
}
