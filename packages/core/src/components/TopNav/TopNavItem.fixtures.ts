// Copyright (c) Meta Platforms, Inc. and affiliates.
// TopNavItem parity fixtures（parity-dom 输入）。props 必须 JSON 可序列化。

/** @file TopNavItem.fixtures.ts — `parity-dom TopNavItem` 的输入。 */
export const fixtures = [
  {name: 'default', props: {label: 'Home'}},
  {name: 'href', props: {label: 'Home', href: '/home'}},
  {name: 'selected', props: {label: 'Home', href: '/', isSelected: true}},
  {name: 'disabled-link', props: {label: 'Home', href: '/home', isDisabled: true}},
  {name: 'icon-only', props: {label: 'Settings', isIconOnly: true}},
  {
    name: 'link-attrs',
    props: {
      label: 'Docs',
      href: 'https://example.com/docs',
      target: '_blank',
      rel: 'noopener',
      download: 'docs.pdf',
      referrerPolicy: 'no-referrer',
    },
  },
] as const;
