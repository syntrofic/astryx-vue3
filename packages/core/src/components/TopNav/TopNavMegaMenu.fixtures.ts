// Copyright (c) Meta Platforms, Inc. and affiliates.
// TopNavMegaMenu parity fixtures（parity-dom 输入）。props 必须 JSON 可序列化。

/** @file TopNavMegaMenu.fixtures.ts — `parity-dom TopNavMegaMenu` 的输入。 */
export const fixtures = [
  {name: 'default', props: {label: 'Products'}},
  {name: 'with-content', props: {label: 'Products', items: 'Items', featured: 'Featured'}},
  {name: 'delays', props: {label: 'Products', delay: 0, hideDelay: 0}},
] as const;
