// Copyright (c) Meta Platforms, Inc. and affiliates.

import './containerAdapters.css';

export const EDGE_COMP_ATTR = 'data-astryx-edge-comp';

export const edgeCompSlot = {
  /** Bind to the slot wrapper. Its edge children opt in with EDGE_COMP_ATTR. */
  inset(amount: string) {
    return {
      class: 'astryx-layout__edge-comp-style',
      style: {'--_edge-comp-amount': amount},
    };
  },
} as const;
