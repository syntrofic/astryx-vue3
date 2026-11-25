// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file SelectorOption.fixtures.ts
 * @output SelectorOption 的 parity:dom 输入
 * @position 覆盖 label / description / layout / endContent / icon 分支。
 */

export interface SelectorOptionFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly SelectorOptionFixture[] = [
  {name: 'label-only', props: {label: 'Owner'}},
  {
    name: 'label-description',
    props: {label: 'Owner', description: 'Can edit'},
  },
  {
    name: 'layout-inline',
    props: {label: 'Owner', description: 'Can edit', layout: 'inline'},
  },
  {
    name: 'layout-stacked',
    props: {label: 'Owner', description: 'Can edit', layout: 'stacked'},
  },
  {
    name: 'end-content',
    props: {label: 'Owner', endContent: '3'},
  },
  {
    name: 'icon-string',
    props: {icon: 'check', label: 'Owner'},
  },
  {
    name: 'full',
    props: {
      icon: 'check',
      label: 'Owner',
      description: 'Can edit',
      endContent: '3',
      layout: 'inline',
    },
  },
];
