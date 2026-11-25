// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).

import {onBeforeUnmount, onMounted, ref, watch, type Ref} from 'vue';

let overlayID = 0;
const backEntries: {id: number; close: () => void; href: string}[] = [];

export function usePrototypePresence(open: () => boolean, close?: () => void, canDismiss = () => true) {
  const mounted = ref(open());
  const shown = ref(false);
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let entry: typeof backEntries[number] | undefined;

  function exited() {
    if (!open()) mounted.value = false;
  }

  function onBack() {
    if (!entry || location.href !== entry.href || backEntries.at(-1) !== entry || history.state?.prototypeOverlay === entry.id) return;
    if (canDismiss()) {
      close?.();
    } else {
      history.pushState({...history.state, prototypeOverlay: entry.id}, '');
    }
  }

  function removeBack() {
    if (!entry) return;
    window.removeEventListener('popstate', onBack);
    const index = backEntries.indexOf(entry);
    if (index >= 0) backEntries.splice(index, 1);
    if (history.state?.prototypeOverlay === entry.id) {
      if (location.href === entry.href) history.back();
      else {
        const state = {...history.state};
        delete state.prototypeOverlay;
        history.replaceState(state, '');
      }
    }
    entry = undefined;
  }

  function present(value: boolean) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    if (value) {
      mounted.value = true;
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => { shown.value = true; });
      });
      if (close && !entry) {
        entry = {id: ++overlayID, close, href: location.href};
        history.pushState({...history.state, prototypeOverlay: entry.id}, '');
        backEntries.push(entry);
        window.addEventListener('popstate', onBack);
      }
      return;
    }
    shown.value = false;
    timer = setTimeout(exited, 350);
    removeBack();
  }

  onMounted(() => { present(open()); });
  watch(open, present);
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    removeBack();
  });
  return {mounted, shown, exited};
}

export function observePrototypeSize(element: Ref<HTMLElement | null>, measure: (element: HTMLElement) => void) {
  watch(element, (target, _, onCleanup) => {
    if (!target) return;
    measure(target);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => { measure(target); });
    observer.observe(target);
    onCleanup(() => { observer.disconnect(); });
  }, {flush: 'post'});
}

export const dragSlop = 5;
export const projectionTime = 300;

export function createPrototypeDrag() {
  return {
    pointer: -1,
    active: false,
    x: 0,
    y: 0,
    last: 0,
    time: 0,
    speed: 0,
    start(event: PointerEvent, coordinate: number) {
      this.pointer = event.pointerId;
      this.active = false;
      this.x = event.clientX;
      this.y = event.clientY;
      this.last = coordinate;
      this.time = performance.now();
      this.speed = 0;
    },
    move(event: PointerEvent, coordinate: number) {
      if (!this.active) {
        this.active = true;
        (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
      }
      const now = performance.now();
      if (now > this.time) this.speed = (coordinate - this.last) / (now - this.time);
      this.last = coordinate;
      this.time = now;
    },
    end() {
      this.pointer = -1;
      const active = this.active;
      this.active = false;
      return active;
    },
  };
}
