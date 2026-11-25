// Copyright (c) Meta Platforms, Inc. and affiliates.
// TopNavMenu parity fixtures（parity-dom 输入）。props 必须 JSON 可序列化。

/** @file TopNavMenu.fixtures.ts — `parity-dom TopNavMenu` 的输入。 */
export const fixtures = [
  {name: 'default', props: {label: 'Products', items: []}},
  {
    name: 'with-items',
    props: {
      label: 'Products',
      items: [
        {title: 'Docs', href: '/docs'},
        {title: 'Blog', href: '/blog', description: 'News and updates'},
      ],
    },
  },
  {
    name: 'item-without-href',
    props: {
      label: 'More',
      items: [{title: 'Action', description: 'Does something'}],
    },
  },
  {
    name: 'delays',
    props: {label: 'Products', items: [{title: 'Docs'}], delay: 0, hideDelay: 0},
  },
] as const;
