// Copyright (c) Meta Platforms, Inc. and affiliates.

/** A fixed width or size in pixels. */
export interface PixelWidth {
  type: 'pixel';
  value: number;
}

export function pixel(value: number): PixelWidth {
  return {type: 'pixel', value};
}
