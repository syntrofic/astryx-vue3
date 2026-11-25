// Copyright (c) Meta Platforms, Inc. and affiliates.

import {iconSizeValues} from './Icon.types';

export type {IconSize} from './Icon.types';

function directSize<const Size extends string>(size: Size) {
  return {
    width: `var(--_icon-width, ${size})`,
    height: `var(--_icon-height, ${size})`,
  } as const;
}

function boxSize<const Size extends string>(size: Size) {
  return {width: size, height: size, fontSize: size} as const;
}

export const iconSizeStyles = {
  xsm: directSize(iconSizeValues.xsm),
  sm: directSize(iconSizeValues.sm),
  md: directSize(iconSizeValues.md),
  lg: directSize(iconSizeValues.lg),
} as const;

export const iconBoxSizeStyles = {
  xsm: boxSize(iconSizeValues.xsm),
  sm: boxSize(iconSizeValues.sm),
  md: boxSize(iconSizeValues.md),
  lg: boxSize(iconSizeValues.lg),
} as const;
