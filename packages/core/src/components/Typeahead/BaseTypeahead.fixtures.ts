// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file BaseTypeahead.fixtures.ts
 * @output BaseTypeahead 的 parity:dom 输入
 * @position 覆盖 placeholder / disabled / aria 连线 / inputTabIndex 分支。
 *   `searchSource` 用普通对象（SSR 关闭态不调用 search/bootstrap）。
 *   官方把未声明的 `label` / `source` 透传到 input；fixtures 依赖该行为对齐。
 */

export interface BaseTypeaheadFixture {
  name: string;
  props: Record<string, unknown>;
}

const source = {};

export const fixtures: readonly BaseTypeaheadFixture[] = [
  {name: 'default', props: {searchSource: source}},
  {name: 'placeholder', props: {searchSource: source, placeholder: 'Find people'}},
  {
    name: 'disabled',
    props: {searchSource: source, isDisabled: true},
  },
  {
    name: 'focusable-disabled',
    props: {searchSource: source, isDisabled: true, isFocusableDisabled: true},
  },
  {
    name: 'input-tab-index',
    props: {searchSource: source, inputTabIndex: -1},
  },
  {
    name: 'aria-labelledby',
    props: {searchSource: source, ariaLabelledBy: 'my-label'},
  },
  {
    name: 'aria-describedby',
    props: {searchSource: source, ariaDescribedBy: 'my-description'},
  },
  {
    name: 'label-attr-passthrough',
    props: {searchSource: source, label: 'Search'},
  },
];
