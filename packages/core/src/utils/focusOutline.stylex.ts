// Copyright (c) Meta Platforms, Inc. and affiliates.

import {focusVars} from '../theme/tokens.stylex';

export {focusOutlineProps, focusOutlineStyles} from './focusOutline';

export const FOCUS_OUTLINE_PARTS = {
  outlineWidth: focusVars['--focus-outline-width'],
  outlineStyle: focusVars['--focus-outline-style'],
  outlineColor: focusVars['--focus-outline-color'],
  outlineOffset: focusVars['--focus-outline-offset'],
} as const;

export const FOCUS_OUTLINE = `${FOCUS_OUTLINE_PARTS.outlineWidth} ${FOCUS_OUTLINE_PARTS.outlineStyle} ${FOCUS_OUTLINE_PARTS.outlineColor}`;

export const FOCUS_OUTLINE_PARTS_NONE = {
  outlineWidth: '',
  outlineStyle: '',
  outlineColor: '',
  outlineOffset: '',
} as const;
