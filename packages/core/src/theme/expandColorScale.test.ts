// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {expandColorScale, type ColorScaleConfig} from './expandColorScale';
import {themePalette} from './palette';
import {round} from './palette/mapping';

// Outputs from the published 0.7.23 theme and palette entries.
describe('form control borders', () => {
  const cases: Array<[ColorScaleConfig, string]> = [
    [{accent: '#0064E0'}, 'light-dark(#8A8A98, #666774)'],
    [{neutralStyle: 'warm'}, 'light-dark(#898A9C, #666778)'],
    [{accent: ['#0064E0', '#48CAE4']}, 'light-dark(#8A8A98, #586B70)'],
    [{accent: '#0064E0', contrast: 'high'}, 'light-dark(#757684, #757684)'],
  ];
  it.each(cases)('derives the surface and body contrast for %o', (input, expected) => {
    expect(expandColorScale(input)['--color-border-control']).toBe(expected);
  });

  it('uses neutral stops 55 and 50 only for a neutral palette', () => {
    expect(themePalette({neutral: '#6b6b70'}).tokens['--color-border-control']).toEqual([
      '#848489',
      '#78787c',
    ]);
    expect(themePalette({accent: '#3366cc'}).tokens['--color-border-control']).toBeUndefined();
  });

  it('does not round a failing contrast ratio up to the threshold', () => {
    expect(round(2.999)).toBe(2.99);
    expect(round(4.499)).toBe(4.49);
    expect(round(3.01)).toBe(3.01);
  });
});
