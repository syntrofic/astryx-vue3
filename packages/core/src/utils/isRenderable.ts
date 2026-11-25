// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {VNodeChild} from 'vue';

export function isRenderableValue(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}

/** Shallow slot check: ignores nullish values, booleans and empty strings. */
export function isRenderable(node: VNodeChild): boolean {
  return isRenderableValue(node);
}
