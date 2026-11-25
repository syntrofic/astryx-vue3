// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {CSSProperties} from 'vue';

/** Expanded title panel covers its anchor and aligns the inner heading. */
export const headingPopoverOverlap: CSSProperties = {
  minWidth: 'calc(anchor-size(width) + 16px)',
  marginBlockStart: 'calc(-1 * anchor-size(height) - 8px)',
  marginInlineStart: '-8px',
};

/** The collapsed rail opens below its icon trigger. */
export const headingPopoverBelow: CSSProperties = {
  minWidth: 'anchor-size(width)',
  marginBlockStart: 'var(--spacing-1)',
};
