// Copyright (c) Meta Platforms, Inc. and affiliates.
// TopNavMegaMenuFeaturedCard parity fixtures（parity-dom 输入）。

/** @file TopNavMegaMenuFeaturedCard.fixtures.ts — `parity-dom TopNavMegaMenuFeaturedCard` 的输入。 */
export const fixtures = [
  {name: 'title-only', props: {title: 'New in v4'}},
  {name: 'full', props: {title: 'New in v4', description: 'AI analytics'}},
  {
    name: 'image-decorative',
    props: {title: 'New in v4', image: '/promo.png'},
  },
  {
    name: 'image-with-alt',
    props: {title: 'New in v4', image: '/promo.png', imageAlt: 'Team collaboration'},
  },
  {
    name: 'with-link',
    props: {
      title: 'New in v4',
      description: 'AI analytics',
      image: '/promo.png',
      imageAlt: 'Team',
      linkLabel: 'Read the announcement',
      linkHref: '/blog/v4',
    },
  },
] as const;
