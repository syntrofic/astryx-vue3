// Copyright (c) Meta Platforms, Inc. and affiliates.
export function oklch([lightness, chroma, hue]: [number, number, number], alpha: number): string {
  return `oklch(${lightness} ${chroma} ${hue} / ${alpha})`;
}
