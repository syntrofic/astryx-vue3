// Copyright (c) Meta Platforms, Inc. and affiliates.

import './navItemStyles.css';

export type NavItemSize = 'sm' | 'md' | 'lg';

/** Shared Vue class bindings for custom navigation rows. */
export const navItemStyles = {
  item: 'astryx-nav-item__base',
  selected: 'astryx-nav-item--selected',
  disabled: 'astryx-nav-item--disabled',
  sm: 'astryx-nav-item--sm',
  md: 'astryx-nav-item--md',
  lg: 'astryx-nav-item--lg',
} as const;
