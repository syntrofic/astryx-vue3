// Copyright (c) Meta Platforms, Inc. and affiliates.

import {spacingVars} from '../../theme/tokens.stylex';
import type {SpacingStep} from '../../utils/types';
import {SPACING_STEPS, spacingStepSuffix} from './padding';

export const spacingStepToToken: Record<SpacingStep, string> = {
  0: 'spacing0',
  0.5: 'spacing0_5',
  1: 'spacing1',
  1.5: 'spacing1_5',
  2: 'spacing2',
  3: 'spacing3',
  4: 'spacing4',
  5: 'spacing5',
  6: 'spacing6',
  8: 'spacing8',
  10: 'spacing10',
};

function spacingStyles<Property extends string>(...properties: Property[]) {
  return Object.fromEntries(SPACING_STEPS.map(step => {
    const value = spacingVars[`--spacing-${spacingStepSuffix(step)}` as keyof typeof spacingVars];
    return [step, Object.fromEntries(properties.map(property => [property, value]))];
  })) as Record<SpacingStep, Record<Property, string>>;
}

export const containerPaddingInlineVarStyles = spacingStyles('--container-padding-inline-start', '--container-padding-inline-end');
export const containerPaddingBlockStartVarStyles = spacingStyles('--container-padding-block-start');
export const containerPaddingBlockEndVarStyles = spacingStyles('--container-padding-block-end');
export const layoutPaddingOuterXVarStyles = spacingStyles('--layout-padding-own-outer-x');
export const layoutPaddingOuterYVarStyles = spacingStyles('--layout-padding-own-outer-y');
export const paddingInlineStyles = spacingStyles('paddingInlineStart', 'paddingInlineEnd');
export const paddingBlockStyles = spacingStyles('paddingBlockStart', 'paddingBlockEnd');
export const paddingInlineStartStyles = spacingStyles('paddingInlineStart');
export const paddingInlineEndStyles = spacingStyles('paddingInlineEnd');
export const containerPaddingInlineStartVarStyles = spacingStyles('--container-padding-inline-start');
export const containerPaddingInlineEndVarStyles = spacingStyles('--container-padding-inline-end');
export const paddingBlockStartStyles = spacingStyles('paddingBlockStart');
export const paddingBlockEndStyles = spacingStyles('paddingBlockEnd');
export const sectionPaddingPropagationStyles = spacingStyles('--_section-padding-propagated');
export const paddingStyles = spacingStyles('paddingInlineStart', 'paddingInlineEnd', 'paddingBlockStart', 'paddingBlockEnd');

export const overlayPaddingReset = {
  reset: {
    '--container-padding-inline-start': '0px',
    '--container-padding-inline-end': '0px',
    '--container-padding-block-start': '0px',
    '--container-padding-block-end': '0px',
    '--container-corner-start-start': '0px',
    '--container-corner-start-end': '0px',
    '--container-corner-end-start': '0px',
    '--container-corner-end-end': '0px',
    '--_container-bleed-block-start': '0px',
    '--_container-bleed-block-end': '0px',
    '--layout-padding-outer-x': 'initial',
    '--layout-padding-outer-y': 'initial',
    '--layout-padding-own-outer-x': 'initial',
    '--layout-padding-own-outer-y': 'initial',
    '--layout-padding-inner-x': 'initial',
    '--layout-padding-inner-y': 'initial',
    '--_section-padding-propagated': 'initial',
  },
} as const;
