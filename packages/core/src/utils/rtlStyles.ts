// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties} from 'vue';

import './rtlStyles.css';

export const rtlStyles = {
  /** Bind as a class on directional artwork. */
  mirror: 'astryx-rtl-mirror',
  /** Bind as inline style. The physical anchor pairs with a physical translate. */
  centerInline(blockOffset: string): CSSProperties {
    return {left: '50%', transform: `translate(-50%, ${blockOffset})`};
  },
};
