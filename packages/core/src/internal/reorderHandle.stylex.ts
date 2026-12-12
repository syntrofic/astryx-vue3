// Copyright (c) Meta Platforms, Inc. and affiliates.
// Astryx 0.7.23 internal/reorderHandle.stylex.ts. The companion CSS in
// List and TransferList uses the same 24px minimum and 44px touch target.
export const reorderHandle = {
  grip: '1rem',
  targetReach: 'max(4px, (24px - 1rem) / 2)',
  touchReach: 'calc((44px - 1rem) / 2)',
} as const;
