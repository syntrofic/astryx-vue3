// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue xstyle projection of the typography reset used at a layer boundary.

import type {CSSProperties} from 'vue';

export const layerTextReset = {
  reset: {
    fontFamily: 'var(--font-family-body)',
    fontSize: 'var(--text-body-size)',
    fontWeight: 'var(--text-body-weight)',
    lineHeight: 'var(--text-body-leading)',
    fontStyle: 'normal',
    textAlign: 'start',
    textAlignLast: 'auto',
    textIndent: 0,
    textTransform: 'none',
    letterSpacing: 'normal',
    wordSpacing: 'normal',
    textShadow: 'none',
    whiteSpace: 'normal',
    wordBreak: 'normal',
    overflowWrap: 'normal',
    hyphens: 'manual',
  },
} satisfies {reset: CSSProperties};
