// Copyright (c) Meta Platforms, Inc. and affiliates.

import {onBeforeUnmount} from 'vue';
import {isCoarsePointer} from '../../composables/mediaQuery';
import {createPopoverSurfaceMotion, type PopoverSurfaceMotion} from './popoverSurfaceMotion';

export function usePopoverSurfaceMotion() {
  let motion: PopoverSurfaceMotion | null = null;
  let current: HTMLElement | null = null;
  let usesTouch = false;

  function release(): void {
    motion?.dispose();
    motion = null;
    current = null;
  }

  function present(surface: HTMLElement, source: Element | null): void {
    usesTouch = source != null && isCoarsePointer(surface.ownerDocument.defaultView);
    if (!usesTouch || !source) {
      release();
      return;
    }
    if (current !== surface) {
      release();
      current = surface;
      motion = createPopoverSurfaceMotion(surface, {entrance: surface});
    }
    motion?.enter(() => ({
      surface: surface.getBoundingClientRect(),
      source: source.getBoundingClientRect(),
    }));
  }

  function closeStart(): void {
    if (!usesTouch) return;
    usesTouch = false;
    motion?.exit();
  }

  onBeforeUnmount(release);
  return {present, closeStart};
}
