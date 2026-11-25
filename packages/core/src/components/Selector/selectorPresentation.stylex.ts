// Copyright (c) Meta Platforms, Inc. and affiliates.

import {colorVars} from '../../theme/tokens.stylex';

export const selectorPresentationStyles = {
  pointerRestoredFocus: {
    borderColor: colorVars['--color-border-emphasized'],
    boxShadow: 'none',
    outlineWidth: '0',
    outlineStyle: 'none',
  },
} as const;
