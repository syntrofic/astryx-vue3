// Copyright (c) Meta Platforms, Inc. and affiliates.
// OverflowList parity fixtures（parity-dom 输入）。子项用元素 schema（harness 两侧同一渲染）。

/** @file OverflowList.fixtures.ts — `parity-dom OverflowList` 的输入。 */
const items = {
  default: [
    {tag: 'span', slots: {default: 'a'}},
    {tag: 'span', slots: {default: 'b'}},
    {tag: 'span', slots: {default: 'c'}},
  ],
};

export const fixtures = [
  {name: 'default', props: {}, slots: items},
  {name: 'gap-1', props: {gap: 1}, slots: items},
  {name: 'gap-0', props: {gap: 0}, slots: {default: [{tag: 'span', slots: {default: 'a'}}]}},
  {name: 'collapse-from-start', props: {collapseFrom: 'start'}, slots: items},
  {name: 'min-visible-1', props: {minVisibleItems: 1}, slots: items},
  {name: 'max-visible-2', props: {maxVisibleItems: 2}, slots: items},
  {name: 'max-rows-2', props: {maxRows: 2}, slots: items},
  {name: 'observe-parent', props: {behavior: 'observeParent'}, slots: items},
] as const;
