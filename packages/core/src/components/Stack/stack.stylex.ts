// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {CSSProperties} from 'vue';
import type {SpacingStep} from '../../utils/types';
import {spacingVars} from '../../theme/tokens.stylex';
import {spacingStepSuffix} from '../Layout/padding';
import type {StackCrossAlignment, StackDirection, StackMainAlignment, StackWrap} from './Stack.types';

export type {StackCrossAlignment, StackDirection, StackMainAlignment, StackWrap, SpacingStep};

export interface StackOptions {
  crossAlign?: StackCrossAlignment;
  direction: StackDirection;
  gap?: SpacingStep;
  mainAlign?: StackMainAlignment;
  wrap?: StackWrap;
}

const alignItems = {start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch'} as const;
const justifyContent = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
} as const;

/** Bind the returned style to a custom flex container. */
export function stack({crossAlign, direction, gap, mainAlign, wrap}: StackOptions): CSSProperties {
  const spacing = gap === undefined ? undefined : spacingVars[`--spacing-${spacingStepSuffix(gap)}` as keyof typeof spacingVars];
  return {
    display: 'flex',
    flexDirection: direction === 'horizontal' ? 'row' : 'column',
    ...(spacing !== undefined ? {columnGap: spacing, rowGap: spacing} : {}),
    ...(crossAlign !== undefined ? {alignItems: alignItems[crossAlign]} : {}),
    ...(mainAlign !== undefined ? {justifyContent: justifyContent[mainAlign]} : {}),
    ...(wrap !== undefined ? {flexWrap: wrap} : {}),
  };
}
