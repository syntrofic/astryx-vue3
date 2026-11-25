// Copyright (c) Meta Platforms, Inc. and affiliates.
import {LAYER_VIEWPORT_INSET} from '../Layer/layerPositioning';

const intrinsicWidths = new Set([
  'auto', 'available', 'contain', 'fit-content', 'inherit', 'initial',
  'max-content', 'min-content', 'revert', 'revert-layer', 'stretch', 'unset',
]);

type MenuWidth = {property: 'inlineSize' | 'minWidth'; value: string};

/**
 * CSS minimums win over maximums. Clamp length-based preferences before
 * applying them; the surface can cap intrinsic widths on its own.
 */
export function resolveMenuWidth(width: number | string): MenuWidth {
  const value = typeof width === 'number' ? `${width}px` : width.trim();
  const keyword = value.toLowerCase();
  if (intrinsicWidths.has(keyword) || keyword.startsWith('fit-content(')) {
    return {property: 'inlineSize', value};
  }
  return {property: 'minWidth', value: `min(${value}, ${LAYER_VIEWPORT_INSET.maxInlineSizeFallback})`};
}
