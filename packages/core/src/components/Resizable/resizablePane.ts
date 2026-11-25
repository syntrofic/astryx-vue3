// Copyright (c) Meta Platforms, Inc. and affiliates.
// DOM bridge for LayoutPanel, useResizable and ResizeHandle.

import {shallowRef} from 'vue';
import {animatorFor, type MotionHandle} from '../../motion/animator';
import {glideNextChange, type LayoutEdge, type LayoutEdgeMotion} from '../../motion/animatedLayout';
import {resolveMotion} from '../../motion/resolveMotion';
import {rubberBand, rubberBandInverse, rubberBandSlope} from '../../motion/rubberBand';
import {registerSpringsTable, springs} from '../../motion/uikit/springs';
import {sharedWeakMap} from '../../utils/sharedRealm';
import type {ResizableProps} from './Resizable.types';

interface Handle {
  readonly element: HTMLElement;
  readonly region: ResizableProps;
  readonly sign: () => number;
  readonly axis: () => 'x' | 'y';
}

const handleOfElement = sharedWeakMap<Element, Handle>('resizable/resizable-pane/handle-by-element', 1);
const handlesOfRegion = sharedWeakMap<ResizableProps, Set<Handle>>('resizable/resizable-pane/handles-by-region', 1);
const paneOfRegion = sharedWeakMap<ResizableProps, HTMLElement>('resizable/resizable-pane/pane-by-region', 1);
const pointerRegions = sharedWeakMap<ResizableProps, boolean>('resizable/resizable-pane/pointer-dragging', 1);
const registeredHandles = shallowRef(0);

export function registerResizableHandle(handle: Handle): () => void {
  const {element, region} = handle;
  const handles = handlesOfRegion.get(region) ?? new Set<Handle>();
  handlesOfRegion.set(region, handles);
  handles.add(handle);
  handleOfElement.set(element, handle);
  registeredHandles.value++;
  return () => {
    handles.delete(handle);
    if (handleOfElement.get(element) === handle) handleOfElement.delete(element);
    registeredHandles.value++;
  };
}

export function registerResizablePane(region: ResizableProps, pane: HTMLElement): () => void {
  paneOfRegion.set(region, pane);
  return () => {
    if (paneOfRegion.get(region) === pane) paneOfRegion.delete(region);
  };
}

export function resizeHandleBeside(pane: HTMLElement | null, area?: string | null): Handle | undefined {
  void registeredHandles.value;
  if (!pane) return undefined;
  const before = pane.previousElementSibling;
  const after = pane.nextElementSibling;
  const candidates = area === 'end' ? [before] : area === 'start' ? [after] : [after, before];
  for (const sibling of candidates) {
    if (!sibling) continue;
    const handle = handleOfElement.get(sibling);
    if (handle) return handle;
  }
  return undefined;
}

export function handleForResizablePane(pane: HTMLElement, region?: ResizableProps): Handle | undefined {
  const sibling = resizeHandleBeside(pane);
  if (!region || sibling?.region === region) return sibling;
  return Array.from(handlesOfRegion.get(region) ?? []).find(handle => handle.element.isConnected);
}

/** Read the visible extent from the gliding handle's drawn midpoint. */
export function shownSizeReader(
  pane: HTMLElement,
  handle: HTMLElement,
  edge: LayoutEdge,
  size: number,
): () => number {
  const inline = edge.startsWith('inline');
  const rtl = inline && pane.ownerDocument.defaultView?.getComputedStyle(pane).direction === 'rtl';
  const forward = edge.endsWith('end') !== rtl;
  const rect = pane.getBoundingClientRect();
  const far = inline ? (forward ? rect.left : rect.right) : (forward ? rect.top : rect.bottom);
  const sign = forward ? 1 : -1;
  const middle = () => {
    const box = handle.getBoundingClientRect();
    return inline ? box.left + box.width / 2 : box.top + box.height / 2;
  };
  const offset = sign * (middle() - far) - size;
  return () => Math.max(sign * (middle() - far) - offset, 0);
}

export function setResizablePointerDrag(region: ResizableProps, dragging: boolean): void {
  pointerRegions.set(region, dragging);
}

export function isResizablePointerDrag(region: ResizableProps | undefined): boolean {
  return !!region && pointerRegions.get(region) === true;
}

export function createPaneOvershoot(region: () => ResizableProps) {
  const dimension = 8;
  let drawn = 0;
  let previousHandle: Handle | undefined;
  let springing: MotionHandle | undefined;
  let caught = 0;

  function clear(): void {
    if (previousHandle && (drawn || springing)) {
      animatorFor(previousHandle.element).set({[previousHandle.axis()]: 0}, {promote: false});
    }
    drawn = caught = 0;
    springing = undefined;
    previousHandle = undefined;
  }

  return {
    clear,
    shown: () => drawn,
    catch(): number {
      if (!previousHandle || !springing) return 0;
      const {element, axis, sign} = previousHandle;
      const position = animatorFor(element).get(axis());
      caught = drawn = position * sign();
      springing = undefined;
      animatorFor(element).set({[axis()]: position});
      return caught;
    },
    draw(raw: number, min: number, max: number): void {
      const pane = paneOfRegion.get(region());
      const handle = pane && handleForResizablePane(pane, region());
      if (!handle) {
        clear();
        return;
      }
      const bound = raw < min ? min : raw > max ? max : raw;
      const excess = raw - bound;
      if (!excess) caught = 0;
      const held = Math.sign(caught) === Math.sign(excess) ? caught : 0;
      const amount = Math.abs(excess) <= Math.abs(held)
        ? excess
        : held + rubberBand(excess - held, Math.max(dimension - Math.abs(held), 0));
      const next = Math.max(bound + amount, 0) - bound;
      if (next === 0 && drawn === 0 && !springing) return;
      if (previousHandle !== handle) clear();
      previousHandle = handle;
      springing = undefined;
      drawn = next;
      animatorFor(handle.element).set({[handle.axis()]: handle.sign() * drawn});
    },
    release(velocity: number): void {
      const handle = previousHandle;
      if (!handle || !drawn) {
        clear();
        return;
      }
      const animator = animatorFor(handle.element);
      if (animator.reducedMotion() !== 'off') {
        clear();
        return;
      }
      const speed = velocity * rubberBandSlope(rubberBandInverse(drawn, dimension), dimension);
      const axis = handle.axis();
      drawn = caught = 0;
      registerSpringsTable();
      const motion = animator.animate({[axis]: 0}, {
        spring: springs.settle,
        velocity: {[axis]: handle.sign() * speed},
      });
      springing = motion;
      void motion.finished.then(() => {
        if (springing === motion) {
          springing = undefined;
          previousHandle = undefined;
        }
      });
    },
  };
}

interface ClosingSlide {
  shown(): number;
  hold(): boolean;
  moveTo(size: number): void;
  resume(): void;
  finish(): void;
}

const closingSlides = sharedWeakMap<ResizableProps, ClosingSlide>('resizable/resizable-pane/closing-slide', 1);

export function closingPaneSlide(region: ResizableProps): ClosingSlide | undefined {
  return closingSlides.get(region);
}

export function registerClosingPaneSlide(
  region: ResizableProps,
  motion: LayoutEdgeMotion,
  animations: readonly Animation[],
  readShown?: () => number,
): () => void {
  const clock = animations[0];
  const time = () => {
    const value = clock?.currentTime;
    return typeof value === 'number' ? value : undefined;
  };
  const slide: ClosingSlide = {
    shown() {
      if (readShown) return readShown();
      const elapsed = time();
      return elapsed === undefined ? motion.shown()?.extent ?? 0 : motion.sample(elapsed) ?? 0;
    },
    hold() {
      if (!clock || clock.playState === 'finished' || slide.shown() <= 0) return false;
      for (const animation of animations) animation.pause();
      return true;
    },
    moveTo(size) {
      let low = 0;
      let high = motion.durationMs;
      while (high - low > 0.05) {
        const middle = (low + high) / 2;
        if ((motion.sample(middle) ?? 0) > size) low = middle;
        else high = middle;
      }
      for (const animation of animations) animation.currentTime = (low + high) / 2;
    },
    resume() {
      for (const animation of animations) animation.play();
    },
    finish() {
      for (const animation of animations) {
        if (animation.playState !== 'idle' && animation.playState !== 'finished') animation.finish();
      }
    },
  };
  closingSlides.set(region, slide);
  return () => {
    if (closingSlides.get(region) === slide) closingSlides.delete(region);
    slide.finish();
  };
}

export function timePaneRelease(region: ResizableProps, velocity: number, distance: number): void {
  const pane = paneOfRegion.get(region);
  const row = pane?.parentElement;
  if (!row || !(distance > 0) || !Number.isFinite(velocity)) return;
  registerSpringsTable();
  glideNextChange(row, resolveMotion(row, springs.settle), velocity / distance);
}

interface PaneCloseRelease {
  readonly shown: number;
  measured(): void;
}

const paneCloseReleases = sharedWeakMap<ResizableProps, PaneCloseRelease>(
  'resizable/resizable-pane/close-release', 1,
);

export function paneCloseRelease(region: ResizableProps): PaneCloseRelease | undefined {
  return paneCloseReleases.get(region);
}

/** Carry the handle drawing through the closing pane's first layout read. */
export function preparePaneCloseRelease(
  region: ResizableProps,
  shown: number,
  velocity: number,
  drawing: {clear(): void; release(velocity: number): void},
): ((springBack: boolean) => void) | undefined {
  const view = paneOfRegion.get(region)?.ownerDocument.defaultView;
  if (!view) return undefined;
  let frame: number;
  const stop = (springBack: boolean) => {
    if (paneCloseReleases.get(region) !== pending) return;
    paneCloseReleases.delete(region);
    if (typeof view.cancelAnimationFrame === 'function') view.cancelAnimationFrame(frame);
    else view.clearTimeout(frame);
    if (springBack) drawing.release(velocity);
  };
  const pending: PaneCloseRelease = {
    shown,
    measured() {
      stop(false);
      timePaneRelease(region, -velocity, shown);
      drawing.clear();
    },
  };
  paneCloseReleases.set(region, pending);
  const reject = () => stop(true);
  frame = typeof view.requestAnimationFrame === 'function'
    ? view.requestAnimationFrame(reject)
    : view.setTimeout(reject, 16);
  return stop;
}
