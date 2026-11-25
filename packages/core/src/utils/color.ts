// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {RGBA} from '../theme/color';

export {parseHex, parseRgb, parseColor, formatHex, formatColor, type RGBA} from '../theme/color';

/** Normalize RGB to WebGL channels. Alpha is handled by the renderer. */
export function toGLFloats(color: RGBA | null): [number, number, number] {
  if (color === null || ![color.r, color.g, color.b].every(Number.isFinite)) {
    return [0.5, 0.5, 0.5];
  }
  const channel = (value: number) => Math.max(0, Math.min(255, value)) / 255;
  return [channel(color.r), channel(color.g), channel(color.b)];
}
