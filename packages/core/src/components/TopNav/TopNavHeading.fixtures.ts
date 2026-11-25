// Copyright (c) Meta Platforms, Inc. and affiliates.
// TopNavHeading parity fixtures（parity-dom 输入）。props 必须 JSON 可序列化。

/** @file TopNavHeading.fixtures.ts — `parity-dom TopNavHeading` 的输入。 */
export const fixtures = [
  {name: 'default', props: {heading: 'My App'}},
  {
    name: 'super-sub',
    props: {heading: 'Product', superheading: 'Suite', subheading: 'Account'},
  },
  {name: 'heading-href', props: {heading: 'Home', headingHref: '/'}},
  {
    name: 'independent-links',
    props: {
      heading: 'Product',
      headingHref: '/product',
      superheading: 'Suite',
      superheadingHref: '/suite',
      subheading: 'Account',
      subheadingHref: '/account',
    },
  },
  {
    name: 'heading-href-end-content',
    props: {heading: 'Home', headingHref: '/', headerEndContent: 'End'},
  },
  {name: 'logo-label', props: {heading: 'Home', logoLabel: 'Home logo'}},
] as const;
