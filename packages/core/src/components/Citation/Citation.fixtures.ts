// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Citation.fixtures.ts
 * @output parity:dom 输入（官方 Citation vs Vue Citation，同一份 props）
 * @position 覆盖 label / number 两种 variant × 有无 URL × 有无 icon（src）分支。
 */

export interface CitationFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly CitationFixture[] = [
  {
    name: 'label-with-url',
    props: {source: {title: 'Example', url: 'https://example.com'}, number: 1},
  },
  {
    name: 'label-without-url',
    props: {source: {title: 'No URL'}, number: 2},
  },
  {
    name: 'number-with-url',
    props: {source: {title: 'Example', url: 'https://example.com'}, number: 3, variant: 'number'},
  },
  {
    name: 'number-without-url',
    props: {source: {title: 'No URL'}, number: 4, variant: 'number'},
  },
  {
    name: 'label-with-src',
    props: {source: {title: 'Favicon', url: 'https://example.com', src: '/favicon.png'}, number: 5},
  },
  {
    name: 'label-with-icon-string',
    props: {source: {title: 'Legacy', icon: '/favicon.png'}, number: 6},
  },
  {
    name: 'label-unsafe-url',
    props: {source: {title: 'Unsafe', url: 'javascript:alert(1)'}, number: 7},
  },
  {
    name: 'label-title-fallback',
    props: {source: {}, number: 8},
  },
  {
    name: 'caller-class',
    props: {source: {title: 'Cls'}, number: 9, className: 'caller-class'},
  },
];
