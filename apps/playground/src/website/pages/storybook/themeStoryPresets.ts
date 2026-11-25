// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {DefinedTheme} from '@syntrofic/core/theme';
import '../../data/themes';

// The built stylesheets supply component overrides. This subset also supplies
// concrete values for the tokens read programmatically in the Theme stories.
export const neutralTheme: DefinedTheme = {
  name: 'neutral',
  __built: true,
  tokens: {
    '--color-accent': 'light-dark(#1b1b1b, #f1f1f1)',
    '--color-success': 'light-dark(#198100, #64af4c)',
    '--color-warning': '#ffce2f',
    '--color-error': 'light-dark(#c9303a, #ff705d)',
    '--color-text-primary': 'light-dark(#000000, #ffffff)',
    '--color-text-secondary': 'light-dark(#474747, #9e9e9e)',
    '--color-background-surface': 'light-dark(#ffffff, #262626)',
    '--color-border': 'light-dark(#00000014, #ffffff1A)',
    '--color-border-emphasized': 'light-dark(#d4d4d4, #525252)',
    '--radius-element': '0.625rem',
  },
};

export const y2kTheme: DefinedTheme = {name: 'y2k', __built: true, tokens: {}};
