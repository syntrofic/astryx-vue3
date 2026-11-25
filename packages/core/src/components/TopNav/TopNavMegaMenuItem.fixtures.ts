// Copyright (c) Meta Platforms, Inc. and affiliates.
// TopNavMegaMenuItem parity fixtures（parity-dom 输入）。props 必须 JSON 可序列化。

/** @file TopNavMegaMenuItem.fixtures.ts — `parity-dom TopNavMegaMenuItem` 的输入。 */
export const fixtures = [
  {name: 'default', props: {title: 'Analytics'}},
  {name: 'href', props: {title: 'Analytics', href: '/analytics'}},
  {name: 'description', props: {title: 'Analytics', description: 'Track behavior', href: '/a'}},
  {name: 'description-no-href', props: {title: 'Analytics', description: 'Track behavior'}},
] as const;
