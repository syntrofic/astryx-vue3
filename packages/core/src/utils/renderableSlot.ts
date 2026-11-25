// Copyright (c) Meta Platforms, Inc. and affiliates.

import {Comment, Text, type FunctionalComponent, type Slot, type VNode} from 'vue';
import {isRenderable, isRenderableValue} from './isRenderable';

/** Resolve the slot once in the caller's render, including Vue's empty comment placeholders. */
export function resolveRenderableSlot(slot: Slot | undefined, fallback?: unknown): VNode[] | string | number | undefined {
  const nodes = slot?.();
  if (nodes?.some(node => node.type !== Comment && (node.type !== Text || isRenderableValue(node.children)))) {
    return nodes;
  }
  return typeof fallback === 'number' || (typeof fallback === 'string' && isRenderable(fallback))
    ? fallback
    : undefined;
}

/** Reuse the VNodes already resolved by the owning component's render. */
export const RenderSlotValue: FunctionalComponent<{value: ReturnType<typeof resolveRenderableSlot>}> =
  ({value}) => value;
RenderSlotValue.props = ['value'];
