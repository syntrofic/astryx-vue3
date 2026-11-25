// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file InputGroup.fixtures.ts
 * @output `fixtures` —— parity:dom 的输入（React 官方 / Vue 版共用同一份）
 * @position L2 一致性校验数据：覆盖 size 枚举 / status / disabled / hidden /
 *   description / required/optional。
 *
 * fixtures 的 slot 只能是普通元素（harness 只解释 intrinsic tag），因此这里用
 * `<input>` 作为组成员；`InputGroupText` 组合分支由 InputGroup.test.ts 覆盖。
 */

import type {FixtureNode} from '../Field/Field.fixtures';
import type {InputGroupSize} from './InputGroup.types';
import type {InputStatus} from '../Field/types';

export interface InputGroupFixture {
  name: string;
  props: {
    label: string;
    isLabelHidden?: boolean;
    description?: string;
    isDisabled?: boolean;
    isOptional?: boolean;
    isRequired?: boolean;
    size?: InputGroupSize;
    status?: InputStatus;
  };
  slots?: {default?: FixtureNode | FixtureNode[]};
}

const input: FixtureNode = {tag: 'input', attrs: {type: 'text'}};

export const fixtures: readonly InputGroupFixture[] = [
  {
    name: 'default',
    props: {label: 'Price'},
    slots: {default: input},
  },
  {
    name: 'size-sm',
    props: {label: 'Price', size: 'sm'},
    slots: {default: input},
  },
  {
    name: 'size-lg',
    props: {label: 'Price', size: 'lg'},
    slots: {default: input},
  },
  {
    name: 'description',
    props: {label: 'Price', description: 'Including tax'},
    slots: {default: input},
  },
  {
    name: 'required',
    props: {label: 'Price', isRequired: true},
    slots: {default: input},
  },
  {
    name: 'optional',
    props: {label: 'Price', isOptional: true},
    slots: {default: input},
  },
  {
    name: 'disabled',
    props: {label: 'Price', isDisabled: true},
    slots: {default: input},
  },
  {
    name: 'label-hidden',
    props: {label: 'Price', isLabelHidden: true},
    slots: {default: input},
  },
  {
    name: 'status-error',
    props: {label: 'Price', status: {type: 'error', message: 'Must be positive'}},
    slots: {default: input},
  },
  {
    name: 'status-warning',
    props: {
      label: 'Price',
      status: {type: 'warning', message: 'Price is unusual'},
    },
    slots: {default: input},
  },
  {
    name: 'status-success',
    props: {label: 'Price', status: {type: 'success', message: 'Price is valid'}},
    slots: {default: input},
  },
  {
    name: 'status-without-message',
    props: {label: 'Price', status: {type: 'error'}},
    slots: {default: input},
  },
  {
    name: 'description-status',
    props: {
      label: 'Price',
      description: 'Including tax',
      status: {type: 'error', message: 'Must be positive'},
      isRequired: true,
    },
    slots: {default: input},
  },
];
