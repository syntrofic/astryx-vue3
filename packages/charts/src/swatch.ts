// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {ChartSwatchVariant} from './chrome.types';

export function swatchVariantForType(type: string | undefined): ChartSwatchVariant {
  return type === 'bar' ? 'square' : 'line';
}
