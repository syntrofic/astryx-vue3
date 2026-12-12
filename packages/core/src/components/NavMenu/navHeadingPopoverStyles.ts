// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {CSSProperties} from 'vue';

/** TopNav keeps a fixed 8px inset. SideNav uses its theme's heading spacing. */
export const headingPopoverOverlap: CSSProperties = {
  minWidth: 'calc(anchor-size(width) + 16px)',
  marginBlockStart: 'calc(-1 * anchor-size(height) - 8px)',
  marginInlineStart: '-8px',
};
