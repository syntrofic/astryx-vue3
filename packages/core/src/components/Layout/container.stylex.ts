// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {CSSProperties} from 'vue';
import {spacingVars} from '../../theme/tokens.stylex';
import './containerAdapters.css';

const spacing = {
  spacing0: spacingVars['--spacing-0'],
  spacing0_5: spacingVars['--spacing-0-5'],
  spacing1: spacingVars['--spacing-1'],
  spacing1_5: spacingVars['--spacing-1-5'],
  spacing2: spacingVars['--spacing-2'],
  spacing3: spacingVars['--spacing-3'],
  spacing4: spacingVars['--spacing-4'],
  spacing5: spacingVars['--spacing-5'],
  spacing6: spacingVars['--spacing-6'],
  spacing7: spacingVars['--spacing-7'],
  spacing8: spacingVars['--spacing-8'],
  spacing9: spacingVars['--spacing-9'],
  spacing10: spacingVars['--spacing-10'],
  spacing11: spacingVars['--spacing-11'],
  spacing12: spacingVars['--spacing-12'],
};

export type SpacingToken = keyof typeof spacing;
export type ContainerComponent = 'card' | 'section' | 'dialog' | 'bottom-sheet' | 'drawer';

export interface ContainerOptions {
  padding?: SpacingToken;
  paddingOuterX?: SpacingToken;
  paddingOuterY?: SpacingToken;
  paddingInnerX?: SpacingToken;
  paddingInnerY?: SpacingToken;
  useThemeDefault?: ContainerComponent;
  maxHeight?: string;
}

function themePadding(component: ContainerComponent) {
  const prefix = `--astryx-${component}-padding`;
  const defaultPadding = `var(${prefix}, ${spacing.spacing4})`;
  const all = component === 'section'
    ? `var(--_section-padding-propagated, ${defaultPadding})`
    : defaultPadding;
  const inline = `var(${prefix}-inline, ${all})`;
  return {
    start: `var(${prefix}-inline-start, ${inline})`,
    end: `var(${prefix}-inline-end, ${inline})`,
    top: `var(${prefix}-block-start, ${all})`,
    bottom: `var(${prefix}-block-end, ${all})`,
  };
}

/** Returns Vue bindings, including the conditional corner bleed class. */
export function container({
  padding = 'spacing4',
  paddingOuterX = padding,
  paddingOuterY = padding,
  paddingInnerX = padding,
  paddingInnerY = padding,
  useThemeDefault,
  maxHeight,
}: ContainerOptions): {class: string; style: CSSProperties} {
  const {start, end, top, bottom} = useThemeDefault
    ? themePadding(useThemeDefault)
    : {
        start: spacing[paddingOuterX],
        end: spacing[paddingOuterX],
        top: spacing[paddingOuterY],
        bottom: spacing[paddingOuterY],
      };
  return {
    class: 'astryx-layout__container-style',
    style: {
      boxSizing: 'border-box',
      paddingInlineStart: 'var(--container-padding-inline-start)',
      paddingInlineEnd: 'var(--container-padding-inline-end)',
      paddingBlockStart: 'var(--container-padding-block-start)',
      paddingBlockEnd: 'var(--container-padding-block-end)',
      '--container-padding-inline-start': start,
      '--container-padding-inline-end': end,
      '--container-padding-block-start': useThemeDefault === 'bottom-sheet'
        ? `max(calc(${top} - ${spacing.spacing6}), 0px)`
        : top,
      '--container-padding-block-end': bottom,
      '--layout-padding-own-outer-x': 'initial',
      '--layout-padding-own-outer-y': 'initial',
      '--layout-padding-outer-x': start,
      '--layout-padding-outer-y': top,
      '--layout-padding-inner-x': useThemeDefault ? start : spacing[paddingInnerX],
      '--layout-padding-inner-y': useThemeDefault ? top : spacing[paddingInnerY],
      ...(maxHeight ? {'--container-max-height': maxHeight} : {}),
    },
  };
}
