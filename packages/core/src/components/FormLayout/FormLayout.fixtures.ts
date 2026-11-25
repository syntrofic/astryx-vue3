// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file FormLayout.fixtures.ts
 * @output `fixtures` —— parity:dom 的输入（React 官方 / Vue 版共用同一份）
 * @position L2 一致性校验数据：覆盖 direction 每个枚举值 + 默认值分支。
 *
 * 注意：fixtures 的插槽只能是普通元素（harness 只解释 intrinsic tag），因此
 * 这里用 `<div>` 子节点验证布局容器自身的 DOM；Field 组合分支在 Field.fixtures.ts
 * 与 FormLayout.test.ts 中覆盖。
 */

import type {FormLayoutDirection} from './FormLayoutContext';
import type {FormOptionality} from './FormLayoutContext';

/** 可 JSON 化的插槽节点 schema（与 parity harness 一致）。 */
export type FixtureNode =
  | string
  | {
      tag: string;
      attrs?: Record<string, string | number | boolean>;
      slots?: {default?: FixtureNode | FixtureNode[]};
    };

export interface FormLayoutFixture {
  name: string;
  props: {
    direction?: FormLayoutDirection;
    defaultOptionality?: FormOptionality;
  };
  slots?: {default?: FixtureNode | FixtureNode[]};
}

export const fixtures: readonly FormLayoutFixture[] = [
  {
    name: 'default',
    props: {},
    slots: {
      default: [
        {tag: 'div', slots: {default: 'First'}},
        {tag: 'div', slots: {default: 'Second'}},
      ],
    },
  },
  {
    name: 'vertical',
    props: {direction: 'vertical'},
    slots: {
      default: [
        {tag: 'div', slots: {default: 'A'}},
        {tag: 'div', slots: {default: 'B'}},
      ],
    },
  },
  {
    name: 'horizontal',
    props: {direction: 'horizontal'},
    slots: {
      default: [
        {tag: 'div', slots: {default: 'A'}},
        {tag: 'div', slots: {default: 'B'}},
      ],
    },
  },
  {
    name: 'horizontal-labels',
    props: {direction: 'horizontal-labels'},
    slots: {
      default: [
        {tag: 'div', slots: {default: 'A'}},
        {tag: 'div', slots: {default: 'B'}},
      ],
    },
  },
  {
    name: 'horizontal-labels-default-optionality-required',
    props: {direction: 'horizontal-labels', defaultOptionality: 'required'},
    slots: {default: {tag: 'div', slots: {default: 'A'}}},
  },
  {
    name: 'horizontal-labels-default-optionality-optional',
    props: {direction: 'horizontal-labels', defaultOptionality: 'optional'},
    slots: {default: {tag: 'div', slots: {default: 'A'}}},
  },
  {
    name: 'horizontal-default-optionality-required',
    props: {direction: 'horizontal', defaultOptionality: 'required'},
    slots: {
      default: [
        {tag: 'div', slots: {default: 'A'}},
        {tag: 'div', slots: {default: 'B'}},
      ],
    },
  },
  {
    name: 'empty',
    props: {},
  },
];
