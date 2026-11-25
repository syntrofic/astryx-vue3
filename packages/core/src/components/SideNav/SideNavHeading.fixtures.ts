// Copyright (c) Meta Platforms, Inc. and affiliates.
// SideNavHeading parity fixtures（parity-dom 输入）。props 必须 JSON 可序列化。

/** @file SideNavHeading.fixtures.ts — `parity-dom SideNavHeading` 的输入。 */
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
] as const;
